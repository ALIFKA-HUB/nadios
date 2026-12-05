use crate::dissector::dns::{extract_dns_ipv4_answers, extract_dns_qname};
use crate::dissector::ip_transport::{parse_ip_packet, TransportProto};
use crate::dissector::tls_sni::extract_tls_sni;
use std::collections::{HashMap, VecDeque};
use std::net::{IpAddr, Ipv4Addr};
use std::sync::Mutex;

const MAX_DOMAIN_CACHE_ENTRIES: usize = 2048;

/// Normalized 5-tuple key oriented as (is_tcp, local_ip, local_port, remote_ip, remote_port).
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct FlowKey {
    pub is_tcp: bool,
    pub local_ip: IpAddr,
    pub local_port: u16,
    pub remote_ip: IpAddr,
    pub remote_port: u16,
}

#[derive(Debug, Clone, Copy, Default)]
pub struct FlowRateSnapshot {
    pub bytes_up_per_sec: u64,
    pub bytes_down_per_sec: u64,
    pub total_bytes: u64,
}

#[derive(Debug, Default)]
struct CounterEntry {
    interval_up: u64,
    interval_down: u64,
    total_bytes: u64,
}

struct DomainCache {
    map: HashMap<IpAddr, String>,
    order: VecDeque<IpAddr>,
    capacity: usize,
}

impl DomainCache {
    fn new(capacity: usize) -> Self {
        Self {
            map: HashMap::with_capacity(capacity.min(256)),
            order: VecDeque::with_capacity(capacity.min(256)),
            capacity: capacity.max(1),
        }
    }

    fn insert(&mut self, ip: IpAddr, domain: String) {
        if self.map.contains_key(&ip) {
            self.map.insert(ip, domain);
            return;
        }
        while self.map.len() >= self.capacity {
            if let Some(oldest) = self.order.pop_front() {
                self.map.remove(&oldest);
            } else {
                break;
            }
        }
        self.order.push_back(ip);
        self.map.insert(ip, domain);
    }

    fn get(&self, ip: &IpAddr) -> Option<String> {
        self.map.get(ip).cloned()
    }
}

struct TrackerInner {
    local_ipv4: IpAddr,
    flows: HashMap<FlowKey, CounterEntry>,
    domains: DomainCache,
    last_dns_qname: Option<String>,
}

/// Thread-safe hot-path packet counter and bounded IP-to-domain attribution cache.
pub struct FlowTracker {
    inner: Mutex<TrackerInner>,
}

impl FlowTracker {
    pub fn new(local_ipv4: Ipv4Addr) -> Self {
        Self {
            inner: Mutex::new(TrackerInner {
                local_ipv4: IpAddr::V4(local_ipv4),
                flows: HashMap::with_capacity(256),
                domains: DomainCache::new(MAX_DOMAIN_CACHE_ENTRIES),
                last_dns_qname: None,
            }),
        }
    }

    /// Updates the local primary IPv4 address if the host network interface changes.
    pub fn set_local_ipv4(&self, local_ipv4: Ipv4Addr) {
        if let Ok(mut guard) = self.inner.lock() {
            guard.local_ipv4 = IpAddr::V4(local_ipv4);
        }
    }

    /// Parses a raw IP packet without heap-heavy formatting on hot counters and attributes bytes & domains.
    pub fn record_raw_packet(&self, raw: &[u8]) {
        let Some(pkt) = parse_ip_packet(raw) else {
            return;
        };
        let is_tcp = match pkt.proto {
            TransportProto::Tcp => true,
            TransportProto::Udp => false,
            TransportProto::Other(_) => return,
        };

        let mut guard = match self.inner.lock() {
            Ok(g) => g,
            Err(_) => return,
        };

        let is_outbound = pkt.src_ip == guard.local_ipv4 || !is_private_or_loopback(pkt.dst_ip);
        let (local_ip, local_port, remote_ip, remote_port, outbound) = if pkt.src_ip == guard.local_ipv4 {
            (pkt.src_ip, pkt.src_port, pkt.dst_ip, pkt.dst_port, true)
        } else if pkt.dst_ip == guard.local_ipv4 {
            (pkt.dst_ip, pkt.dst_port, pkt.src_ip, pkt.src_port, false)
        } else if is_outbound {
            (pkt.src_ip, pkt.src_port, pkt.dst_ip, pkt.dst_port, true)
        } else {
            (pkt.dst_ip, pkt.dst_port, pkt.src_ip, pkt.src_port, false)
        };

        let key = FlowKey {
            is_tcp,
            local_ip,
            local_port,
            remote_ip,
            remote_port,
        };

        let len_u64 = pkt.total_len as u64;
        let entry = guard.flows.entry(key).or_default();
        if outbound {
            entry.interval_up = entry.interval_up.saturating_add(len_u64);
        } else {
            entry.interval_down = entry.interval_down.saturating_add(len_u64);
        }
        entry.total_bytes = entry.total_bytes.saturating_add(len_u64);

        // Selective application-layer inspection (DNS and TLS ClientHello SNI)
        if remote_port == 53 || local_port == 53 {
            if let Some((qname, ips)) = extract_dns_ipv4_answers(pkt.payload) {
                for ip in ips {
                    guard.domains.insert(IpAddr::V4(ip), qname.clone());
                }
            } else if let Some(qname) = extract_dns_qname(pkt.payload) {
                guard.last_dns_qname = Some(qname);
            }
        } else if is_tcp && remote_port == 443 && !pkt.payload.is_empty() {
            if let Some(sni) = extract_tls_sni(pkt.payload) {
                guard.domains.insert(remote_ip, sni);
            }
        }
    }

    pub fn record_domain(&self, ip: IpAddr, domain: String) {
        if let Ok(mut guard) = self.inner.lock() {
            guard.domains.insert(ip, domain);
        }
    }

    pub fn lookup_domain(&self, ip: &IpAddr) -> Option<String> {
        self.inner.lock().ok().and_then(|g| g.domains.get(ip))
    }

    pub fn last_dns_query(&self) -> Option<String> {
        self.inner.lock().ok().and_then(|g| g.last_dns_qname.clone())
    }

    /// Drains interval counters once per 1 Hz tick, preserving cumulative session totals.
    pub fn drain_rates_per_sec(&self) -> HashMap<FlowKey, FlowRateSnapshot> {
        let mut guard = match self.inner.lock() {
            Ok(g) => g,
            Err(_) => return HashMap::new(),
        };
        let mut out = HashMap::with_capacity(guard.flows.len());
        for (k, v) in guard.flows.iter_mut() {
            out.insert(
                k.clone(),
                FlowRateSnapshot {
                    bytes_up_per_sec: v.interval_up,
                    bytes_down_per_sec: v.interval_down,
                    total_bytes: v.total_bytes,
                },
            );
            v.interval_up = 0;
            v.interval_down = 0;
        }
        out
    }
}

#[inline]
fn is_private_or_loopback(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => v4.is_private() || v4.is_loopback() || v4.is_link_local(),
        IpAddr::V6(v6) => v6.is_loopback(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn build_ipv4_tcp_packet(
        src: [u8; 4],
        dst: [u8; 4],
        sport: u16,
        dport: u16,
        payload: &[u8],
    ) -> Vec<u8> {
        let total_len = 40 + payload.len();
        let mut pkt = vec![0u8; total_len];
        pkt[0] = 0x45;
        pkt[2..4].copy_from_slice(&(total_len as u16).to_be_bytes());
        pkt[9] = 6;
        pkt[12..16].copy_from_slice(&src);
        pkt[16..20].copy_from_slice(&dst);
        pkt[20..22].copy_from_slice(&sport.to_be_bytes());
        pkt[22..24].copy_from_slice(&dport.to_be_bytes());
        pkt[32] = 0x50;
        pkt[40..].copy_from_slice(payload);
        pkt
    }

    #[test]
    fn aggregates_flow_rates_and_drains_per_tick() {
        let local = Ipv4Addr::new(192, 168, 1, 10);
        let remote = Ipv4Addr::new(162, 159, 130, 232);
        let tracker = FlowTracker::new(local);

        let out_pkt = build_ipv4_tcp_packet([192, 168, 1, 10], [162, 159, 130, 232], 55100, 443, &[1; 100]);
        let in_pkt = build_ipv4_tcp_packet([162, 159, 130, 232], [192, 168, 1, 10], 443, 55100, &[2; 260]);
        tracker.record_raw_packet(&out_pkt);
        tracker.record_raw_packet(&in_pkt);

        let rates = tracker.drain_rates_per_sec();
        let key = FlowKey {
            is_tcp: true,
            local_ip: IpAddr::V4(local),
            local_port: 55100,
            remote_ip: IpAddr::V4(remote),
            remote_port: 443,
        };
        let stat = rates.get(&key).expect("flow key present");
        assert_eq!(stat.bytes_up_per_sec, 140);
        assert_eq!(stat.bytes_down_per_sec, 300);
        assert_eq!(stat.total_bytes, 440);

        let rates_next = tracker.drain_rates_per_sec();
        let stat_next = rates_next.get(&key).expect("flow key persists");
        assert_eq!(stat_next.bytes_up_per_sec, 0);
        assert_eq!(stat_next.bytes_down_per_sec, 0);
        assert_eq!(stat_next.total_bytes, 440);
    }

    #[test]
    fn evicts_oldest_domain_cache_entries_when_bounded_capacity_exceeded() {
        let tracker = FlowTracker::new(Ipv4Addr::new(10, 0, 0, 5));
        for idx in 0..(MAX_DOMAIN_CACHE_ENTRIES + 5) {
            let ip = IpAddr::V4(Ipv4Addr::from(((100u32 << 24) | idx as u32).to_be_bytes()));
            tracker.record_domain(ip, format!("host-{idx}.example"));
        }
        let first_evicted = IpAddr::V4(Ipv4Addr::from((100u32 << 24).to_be_bytes()));
        let last_kept = IpAddr::V4(Ipv4Addr::from(
            ((100u32 << 24) | (MAX_DOMAIN_CACHE_ENTRIES as u32 + 4)).to_be_bytes(),
        ));
        assert!(tracker.lookup_domain(&first_evicted).is_none());
        assert_eq!(
            tracker.lookup_domain(&last_kept).as_deref(),
            Some("host-2052.example")
        );
    }
}
