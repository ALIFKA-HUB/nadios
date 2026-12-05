use crate::models::{
    AlertSeverity, AnomalyAlert, AnomalyKind, AppProtocol, ConnectionFlow, ProcessSummary,
    ProtocolShare, TelemetrySnapshot,
};

pub const SIM_PID: u32 = 99_420;
pub const SIM_PROCESS_NAME: &str = "[SIM] updater_telemetry.exe";
pub const SIM_EXE_PATH: &str = r"C:\ProgramData\NadiOS\sim\updater_telemetry.exe";

/// Deterministic IP redaction helper for Streamer Privacy Mask mode.
/// Converts `114.122.88.42` -> `114.xxx.xxx.42` and masks IPv6 middle hextets.
pub fn mask_ip_string(ip: &str, enabled: bool) -> String {
    if !enabled || ip.is_empty() || ip == "LAN" || ip == "*" {
        return ip.to_string();
    }
    if let Some((a, rest)) = ip.split_once('.') {
        let parts: Vec<&str> = rest.split('.').collect();
        if parts.len() == 3 {
            return format!("{a}.xxx.xxx.{}", parts[2]);
        }
    }
    if ip.contains(':') {
        let segs: Vec<&str> = ip.split(':').collect();
        if segs.len() >= 3 {
            return format!("{}:xxxx:xxxx:{}", segs[0], segs[segs.len() - 1]);
        }
    }
    ip.to_string()
}

/// Applies Streamer Privacy Mask redaction across all flows and alerts in a snapshot.
pub fn apply_privacy_mask(snapshot: &mut TelemetrySnapshot) {
    if !snapshot.privacy_mask_enabled {
        return;
    }
    for flow in &mut snapshot.flows {
        flow.local_addr = mask_ip_string(&flow.local_addr, true);
        flow.remote_addr = mask_ip_string(&flow.remote_addr, true);
    }
    for alert in &mut snapshot.alerts {
        if let Some(addr) = alert.remote_addr.as_mut() {
            *addr = mask_ip_string(addr, true);
        }
    }
}

/// Stateful controller for Privacy Mask and deterministic Incident Simulation.
#[derive(Debug, Default)]
pub struct SimulatorState {
    pub privacy_mask_enabled: bool,
    pub simulation_active: bool,
}

impl SimulatorState {
    pub fn new() -> Self {
        Self::default()
    }

    /// Injects a clearly labeled `[SIM]` threat burst when simulation mode is active.
    pub fn inject_if_active(&self, snapshot: &mut TelemetrySnapshot, is_sim_quarantined: bool) {
        snapshot.privacy_mask_enabled = self.privacy_mask_enabled;
        snapshot.simulation_active = self.simulation_active;

        if self.simulation_active {
            let up_bps = if is_sim_quarantined { 0 } else { 1_480_000 };
            let down_bps = if is_sim_quarantined { 0 } else { 42_000 };

            snapshot.processes.push(ProcessSummary {
                pid: SIM_PID,
                name: SIM_PROCESS_NAME.to_string(),
                exe_path: SIM_EXE_PATH.to_string(),
                cpu_percent: 74.5,
                memory_bytes: 512 * 1024 * 1024,
                net_up_bytes_per_sec: up_bps,
                net_down_bytes_per_sec: down_bps,
                total_session_bytes: 18_420_000,
                active_sockets: if is_sim_quarantined { 0 } else { 2 },
                is_protected: false,
                is_quarantined: is_sim_quarantined,
                primary_domain: Some("telemetry-sync.edge-node.net".to_string()),
                primary_country: Some("DE".to_string()),
                protocol_breakdown: vec![ProtocolShare {
                    protocol: AppProtocol::RawTcp,
                    bytes: 18_420_000,
                    percent: 100.0,
                }],
            });

            if !is_sim_quarantined {
                snapshot.flows.push(ConnectionFlow {
                    flow_id: "sim-flow-4444".to_string(),
                    pid: SIM_PID,
                    process_name: SIM_PROCESS_NAME.to_string(),
                    protocol: AppProtocol::RawTcp,
                    transport: "TCP".to_string(),
                    local_addr: "192.168.1.24".to_string(),
                    local_port: 58412,
                    remote_addr: "185.220.101.34".to_string(),
                    remote_port: 4444,
                    domain: Some("telemetry-sync.edge-node.net".to_string()),
                    country_code: "DE".to_string(),
                    country_name: "Germany".to_string(),
                    lat: 50.1109,
                    lon: 8.6821,
                    is_private: false,
                    bytes_up_per_sec: up_bps,
                    bytes_down_per_sec: down_bps,
                    total_bytes: 18_420_000,
                    is_flagged: true,
                });

                snapshot.total_net_up_bytes_per_sec =
                    snapshot.total_net_up_bytes_per_sec.saturating_add(up_bps);
                snapshot.total_net_down_bytes_per_sec =
                    snapshot.total_net_down_bytes_per_sec.saturating_add(down_bps);

                snapshot.alerts.push(AnomalyAlert {
                    id: format!("sim-alert-{}", snapshot.seq),
                    seq: snapshot.seq,
                    timestamp_ms: snapshot.timestamp_ms,
                    pid: SIM_PID,
                    process_name: SIM_PROCESS_NAME.to_string(),
                    exe_path: SIM_EXE_PATH.to_string(),
                    severity: AlertSeverity::Critical,
                    kind: AnomalyKind::IdleExfiltration,
                    title: "Simulated burst: [SIM] updater_telemetry.exe".to_string(),
                    detail: "Transmitting 1.41 MB/s to 185.220.101.34:4444 (DE) on uncommon port"
                        .to_string(),
                    remote_addr: Some("185.220.101.34".to_string()),
                    remote_port: Some(4444),
                    country_code: Some("DE".to_string()),
                });
            }
        }

        apply_privacy_mask(snapshot);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn masks_ipv4_and_ipv6_addresses_deterministically() {
        assert_eq!(mask_ip_string("114.122.88.42", true), "114.xxx.xxx.42");
        assert_eq!(mask_ip_string("114.122.88.42", false), "114.122.88.42");
        assert_eq!(
            mask_ip_string("2001:4860:4860::8888", true),
            "2001:xxxx:xxxx:8888"
        );
        assert_eq!(mask_ip_string("LAN", true), "LAN");
    }

    #[test]
    fn injects_synthetic_threat_burst_and_respects_quarantine_and_mask() {
        let mut sim = SimulatorState::new();
        sim.simulation_active = true;
        sim.privacy_mask_enabled = true;

        let mut snap = TelemetrySnapshot::empty_for_test(10);
        sim.inject_if_active(&mut snap, false);

        assert!(snap.simulation_active);
        assert!(snap.privacy_mask_enabled);
        assert!(snap.processes.iter().any(|p| p.pid == SIM_PID && p.name == SIM_PROCESS_NAME));
        assert_eq!(snap.flows.len(), 1);
        assert_eq!(snap.flows[0].remote_addr, "185.xxx.xxx.34");
        assert_eq!(snap.alerts.len(), 1);
        assert_eq!(snap.alerts[0].remote_addr.as_deref(), Some("185.xxx.xxx.34"));

        let mut quarantined_snap = TelemetrySnapshot::empty_for_test(11);
        sim.inject_if_active(&mut quarantined_snap, true);
        assert!(quarantined_snap.flows.is_empty());
        assert!(quarantined_snap.alerts.is_empty());
        assert!(quarantined_snap.processes[0].is_quarantined);
    }
}

