use crate::models::{AlertSeverity, AnomalyAlert, AnomalyKind, ConnectionFlow, ProcessSummary};
use std::collections::HashMap;

const COOLDOWN_MS: u64 = 60_000;
const CPU_THRESHOLD_PERCENT: f32 = 65.0;
const CPU_SUSTAINED_TICKS: u32 = 5;
const MEMORY_HIGH_WATERMARK_BYTES: u64 = 2_684_354_560; // 2.5 GiB
const MEMORY_SURGE_DELTA_BYTES: u64 = 536_870_912; // 512 MiB
const IDLE_THRESHOLD_SECS: u64 = 180;
const IDLE_EXFIL_BYTES_PER_SEC: u64 = 256_000; // 250 KiB/s

const COMMON_PORTS: &[u16] = &[80, 443, 53, 123, 22, 8080, 8443, 3478, 5228, 19302];
const HIGH_RISK_PORTS: &[u16] = &[4444, 1337, 6667, 31337, 5555, 9001];

/// Stateful heuristic anomaly detector with 60-second alert cooldown deduplication.
pub struct AnomalyDetector {
    cpu_streaks: HashMap<u32, u32>,
    baseline_memory: HashMap<u32, u64>,
    last_emitted_ms: HashMap<(u32, AnomalyKind), u64>,
}

impl Default for AnomalyDetector {
    fn default() -> Self {
        Self::new()
    }
}

impl AnomalyDetector {
    pub fn new() -> Self {
        Self {
            cpu_streaks: HashMap::with_capacity(64),
            baseline_memory: HashMap::with_capacity(128),
            last_emitted_ms: HashMap::with_capacity(64),
        }
    }

    pub fn cooldown_ms(&self) -> u64 {
        COOLDOWN_MS
    }

    pub fn evaluate(
        &mut self,
        seq: u64,
        now_ms: u64,
        idle_secs: u64,
        procs: &[ProcessSummary],
        flows: &[ConnectionFlow],
    ) -> Vec<AnomalyAlert> {
        let mut alerts = Vec::new();
        let mut proc_by_pid: HashMap<u32, &ProcessSummary> = HashMap::with_capacity(procs.len());
        for proc_item in procs {
            proc_by_pid.insert(proc_item.pid, proc_item);
        }

        // Prune dead PIDs from state maps to keep memory bounded
        self.cpu_streaks.retain(|pid, _| proc_by_pid.contains_key(pid));
        self.baseline_memory.retain(|pid, _| proc_by_pid.contains_key(pid));

        for proc_item in procs {
            if proc_item.is_protected {
                continue;
            }

            // 1. Sustained CPU Surge (> 65% for >= 5 ticks)
            let streak = self.cpu_streaks.entry(proc_item.pid).or_insert(0);
            if proc_item.cpu_percent > CPU_THRESHOLD_PERCENT {
                *streak = streak.saturating_add(1);
            } else {
                *streak = 0;
            }
            if *streak >= CPU_SUSTAINED_TICKS
                && Self::should_emit(&mut self.last_emitted_ms, proc_item.pid, AnomalyKind::CpuSpike, now_ms)
            {
                alerts.push(AnomalyAlert {
                    id: format!("cpu-{}-{}", proc_item.pid, seq),
                    seq,
                    timestamp_ms: now_ms,
                    pid: proc_item.pid,
                    process_name: proc_item.name.clone(),
                    exe_path: proc_item.exe_path.clone(),
                    severity: AlertSeverity::High,
                    kind: AnomalyKind::CpuSpike,
                    title: format!("Sustained CPU spike: {}", proc_item.name),
                    detail: format!(
                        "Process held {:.1}% CPU for {} consecutive cycles",
                        proc_item.cpu_percent, *streak
                    ),
                    remote_addr: None,
                    remote_port: None,
                    country_code: proc_item.primary_country.clone(),
                });
            }

            // 2. Memory Runaway (> 2.5 GiB or rapid +512 MiB jump)
            let baseline = self
                .baseline_memory
                .entry(proc_item.pid)
                .or_insert(proc_item.memory_bytes);
            let surged = proc_item.memory_bytes > MEMORY_HIGH_WATERMARK_BYTES
                && proc_item.memory_bytes.saturating_sub(*baseline) >= MEMORY_SURGE_DELTA_BYTES;
            if proc_item.memory_bytes < *baseline {
                *baseline = proc_item.memory_bytes;
            }
            if surged
                && Self::should_emit(&mut self.last_emitted_ms, proc_item.pid, AnomalyKind::MemorySurge, now_ms)
            {
                *baseline = proc_item.memory_bytes;
                let gb = proc_item.memory_bytes as f64 / (1024.0 * 1024.0 * 1024.0);
                alerts.push(AnomalyAlert {
                    id: format!("mem-{}-{}", proc_item.pid, seq),
                    seq,
                    timestamp_ms: now_ms,
                    pid: proc_item.pid,
                    process_name: proc_item.name.clone(),
                    exe_path: proc_item.exe_path.clone(),
                    severity: AlertSeverity::High,
                    kind: AnomalyKind::MemorySurge,
                    title: format!("Memory runaway: {}", proc_item.name),
                    detail: format!("Working set surged to {:.2} GB", gb),
                    remote_addr: None,
                    remote_port: None,
                    country_code: proc_item.primary_country.clone(),
                });
            }

            // 3. Idle Data Exfiltration (>= 180s user idle + > 250 KB/s upload)
            if idle_secs >= IDLE_THRESHOLD_SECS
                && proc_item.net_up_bytes_per_sec >= IDLE_EXFIL_BYTES_PER_SEC
                && Self::should_emit(
                    &mut self.last_emitted_ms,
                    proc_item.pid,
                    AnomalyKind::IdleExfiltration,
                    now_ms,
                )
            {
                let kbps = proc_item.net_up_bytes_per_sec / 1024;
                alerts.push(AnomalyAlert {
                    id: format!("exfil-{}-{}", proc_item.pid, seq),
                    seq,
                    timestamp_ms: now_ms,
                    pid: proc_item.pid,
                    process_name: proc_item.name.clone(),
                    exe_path: proc_item.exe_path.clone(),
                    severity: AlertSeverity::Critical,
                    kind: AnomalyKind::IdleExfiltration,
                    title: format!("Idle data exfiltration: {}", proc_item.name),
                    detail: format!(
                        "Transmitting {} KB/s outbound while user idle {}s",
                        kbps, idle_secs
                    ),
                    remote_addr: None,
                    remote_port: None,
                    country_code: proc_item.primary_country.clone(),
                });
            }
        }

        // 4. Uncommon Public Outbound Port
        for flow in flows {
            if flow.is_private || flow.remote_port == 0 {
                continue;
            }
            if COMMON_PORTS.contains(&flow.remote_port) {
                continue;
            }
            let is_protected = proc_by_pid
                .get(&flow.pid)
                .map(|p| p.is_protected)
                .unwrap_or(false);
            if is_protected {
                continue;
            }

            let is_high_risk = HIGH_RISK_PORTS.contains(&flow.remote_port);
            // Flag either known high-risk ports or active non-ephemeral traffic on uncommon ports
            if !is_high_risk && flow.bytes_up_per_sec + flow.bytes_down_per_sec == 0 {
                continue;
            }

            if Self::should_emit(
                &mut self.last_emitted_ms,
                flow.pid,
                AnomalyKind::UncommonPort,
                now_ms,
            ) {
                let exe_path = proc_by_pid
                    .get(&flow.pid)
                    .map(|p| p.exe_path.clone())
                    .unwrap_or_default();
                let severity = if is_high_risk {
                    AlertSeverity::Critical
                } else {
                    AlertSeverity::High
                };
                alerts.push(AnomalyAlert {
                    id: format!("port-{}-{}-{}", flow.pid, flow.remote_port, seq),
                    seq,
                    timestamp_ms: now_ms,
                    pid: flow.pid,
                    process_name: flow.process_name.clone(),
                    exe_path,
                    severity,
                    kind: AnomalyKind::UncommonPort,
                    title: format!(
                        "Uncommon outbound port :{}: {}",
                        flow.remote_port, flow.process_name
                    ),
                    detail: format!(
                        "Connected to {}:{} ({})",
                        flow.remote_addr, flow.remote_port, flow.country_code
                    ),
                    remote_addr: Some(flow.remote_addr.clone()),
                    remote_port: Some(flow.remote_port),
                    country_code: Some(flow.country_code.clone()),
                });
            }
        }

        alerts
    }

    fn should_emit(
        last_emitted_ms: &mut HashMap<(u32, AnomalyKind), u64>,
        pid: u32,
        kind: AnomalyKind,
        now_ms: u64,
    ) -> bool {
        let key = (pid, kind);
        if let Some(&prev) = last_emitted_ms.get(&key) {
            if now_ms.saturating_sub(prev) < COOLDOWN_MS {
                return false;
            }
        }
        last_emitted_ms.insert(key, now_ms);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::AppProtocol;

    fn sample_proc(pid: u32, cpu: f32, mem_mb: u64, up_bps: u64) -> ProcessSummary {
        ProcessSummary {
            pid,
            name: "worker_node.exe".to_string(),
            exe_path: r"C:\Tools\worker_node.exe".to_string(),
            cpu_percent: cpu,
            memory_bytes: mem_mb * 1024 * 1024,
            net_up_bytes_per_sec: up_bps,
            net_down_bytes_per_sec: 0,
            total_session_bytes: up_bps,
            active_sockets: 1,
            is_protected: false,
            is_quarantined: false,
            primary_domain: None,
            primary_country: Some("DE".to_string()),
            protocol_breakdown: Vec::new(),
        }
    }

    #[test]
    fn triggers_sustained_cpu_spike_memory_surge_and_idle_exfiltration() {
        let mut detector = AnomalyDetector::new();
        let high_cpu = vec![sample_proc(4100, 72.0, 200, 0)];

        for tick in 1..=4 {
            let alerts = detector.evaluate(tick, tick * 1_000, 0, &high_cpu, &[]);
            assert!(alerts.is_empty(), "CPU spike should require 5 sustained ticks");
        }
        let alerts_tick5 = detector.evaluate(5, 5_000, 0, &high_cpu, &[]);
        assert_eq!(alerts_tick5.len(), 1);
        assert_eq!(alerts_tick5[0].kind, AnomalyKind::CpuSpike);

        // Memory surge (> 2.5 GiB with >= 512 MiB jump)
        let surged_mem = vec![sample_proc(4100, 12.0, 2800, 0)];
        let mem_alerts = detector.evaluate(6, 6_000, 0, &surged_mem, &[]);
        assert!(mem_alerts.iter().any(|a| a.kind == AnomalyKind::MemorySurge));

        // Idle data exfiltration
        let exfil = vec![sample_proc(4200, 8.0, 120, 420_000)];
        let idle_alerts = detector.evaluate(7, 7_000, 185, &exfil, &[]);
        assert_eq!(idle_alerts.len(), 1);
        assert_eq!(idle_alerts[0].kind, AnomalyKind::IdleExfiltration);
        assert_eq!(idle_alerts[0].severity, AlertSeverity::Critical);
    }

    #[test]
    fn deduplicates_alerts_for_60_seconds_and_ignores_lan_ports() {
        let mut detector = AnomalyDetector::new();
        let proc_list = vec![sample_proc(5001, 5.0, 128, 300_000)];
        let lan_flow = ConnectionFlow {
            flow_id: "lan-1".to_string(),
            pid: 5001,
            process_name: "worker_node.exe".to_string(),
            protocol: AppProtocol::RawTcp,
            transport: "TCP".to_string(),
            local_addr: "192.168.1.10".to_string(),
            local_port: 51000,
            remote_addr: "192.168.1.50".to_string(),
            remote_port: 4444,
            domain: None,
            country_code: "LAN".to_string(),
            country_name: "Local Network".to_string(),
            lat: -6.2,
            lon: 106.8,
            is_private: true,
            bytes_up_per_sec: 50_000,
            bytes_down_per_sec: 0,
            total_bytes: 50_000,
            is_flagged: false,
        };
        let public_c2_flow = ConnectionFlow {
            flow_id: "pub-1".to_string(),
            remote_addr: "185.220.101.34".to_string(),
            country_code: "DE".to_string(),
            country_name: "Germany".to_string(),
            is_private: false,
            ..lan_flow.clone()
        };

        // LAN flow should not raise UncommonPort
        assert!(detector.evaluate(1, 1_000, 10, &proc_list, &[lan_flow]).is_empty());

        // Public flow raises UncommonPort at t = 1_000 ms
        let first = detector.evaluate(2, 1_000, 10, &proc_list, &[public_c2_flow.clone()]);
        assert_eq!(first.len(), 1);
        assert_eq!(first[0].kind, AnomalyKind::UncommonPort);
        assert_eq!(first[0].severity, AlertSeverity::Critical);

        // Suppressed within 60s window
        let suppressed = detector.evaluate(3, 45_000, 10, &proc_list, &[public_c2_flow.clone()]);
        assert!(suppressed.is_empty());

        // Emitted again after 60s cooldown expires
        let re_emitted = detector.evaluate(4, 61_001, 10, &proc_list, &[public_c2_flow]);
        assert_eq!(re_emitted.len(), 1);
    }
}

