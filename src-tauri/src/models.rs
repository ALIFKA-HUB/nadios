use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PrivilegeTier {
    Standard,
    Elevated,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CaptureMode {
    SocketTableOnly,
    RawSocketActive,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AppProtocol {
    Https,
    Http,
    Dns,
    Quic,
    Ssh,
    Ntp,
    RawTcp,
    RawUdp,
}

impl AppProtocol {
    pub fn from_port_and_transport(is_tcp: bool, port: u16) -> Self {
        match (is_tcp, port) {
            (true, 443) | (true, 8443) => Self::Https,
            (false, 443) | (false, 8443) => Self::Quic,
            (true, 80) | (true, 8080) => Self::Http,
            (_, 53) => Self::Dns,
            (true, 22) => Self::Ssh,
            (false, 123) => Self::Ntp,
            (true, _) => Self::RawTcp,
            (false, _) => Self::RawUdp,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Self::Https => "HTTPS",
            Self::Http => "HTTP",
            Self::Dns => "DNS",
            Self::Quic => "QUIC",
            Self::Ssh => "SSH",
            Self::Ntp => "NTP",
            Self::RawTcp => "Raw TCP",
            Self::RawUdp => "Raw UDP",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AlertSeverity {
    Info,
    High,
    Critical,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AnomalyKind {
    CpuSpike,
    MemorySurge,
    UncommonPort,
    IdleExfiltration,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProtocolShare {
    pub protocol: AppProtocol,
    pub bytes: u64,
    pub percent: f32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionFlow {
    pub flow_id: String,
    pub pid: u32,
    pub process_name: String,
    pub protocol: AppProtocol,
    pub transport: String,
    pub local_addr: String,
    pub local_port: u16,
    pub remote_addr: String,
    pub remote_port: u16,
    pub domain: Option<String>,
    pub country_code: String,
    pub country_name: String,
    pub lat: f64,
    pub lon: f64,
    pub is_private: bool,
    pub bytes_up_per_sec: u64,
    pub bytes_down_per_sec: u64,
    pub total_bytes: u64,
    pub is_flagged: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessSummary {
    pub pid: u32,
    pub name: String,
    pub exe_path: String,
    pub cpu_percent: f32,
    pub memory_bytes: u64,
    pub net_up_bytes_per_sec: u64,
    pub net_down_bytes_per_sec: u64,
    pub total_session_bytes: u64,
    pub active_sockets: u32,
    pub is_protected: bool,
    pub is_quarantined: bool,
    pub primary_domain: Option<String>,
    pub primary_country: Option<String>,
    pub protocol_breakdown: Vec<ProtocolShare>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnomalyAlert {
    pub id: String,
    pub seq: u64,
    pub timestamp_ms: u64,
    pub pid: u32,
    pub process_name: String,
    pub exe_path: String,
    pub severity: AlertSeverity,
    pub kind: AnomalyKind,
    pub title: String,
    pub detail: String,
    pub remote_addr: Option<String>,
    pub remote_port: Option<u16>,
    pub country_code: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuarantineEntry {
    pub rule_id: String,
    pub process_name: String,
    pub exe_path: String,
    pub created_at_ms: u64,
    pub outbound_rule_name: String,
    pub inbound_rule_name: String,
    pub is_simulated: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecorderTickMeta {
    pub seq: u64,
    pub timestamp_ms: u64,
    pub system_cpu_percent: f32,
    pub total_net_bytes_per_sec: u64,
    pub has_anomaly: bool,
    pub alert_count: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TelemetrySnapshot {
    pub seq: u64,
    pub timestamp_ms: u64,
    pub privilege_tier: PrivilegeTier,
    pub capture_mode: CaptureMode,
    pub privacy_mask_enabled: bool,
    pub simulation_active: bool,
    pub system_cpu_percent: f32,
    pub memory_used_bytes: u64,
    pub memory_total_bytes: u64,
    pub user_idle_seconds: u64,
    pub nadios_cpu_percent: f32,
    pub nadios_memory_bytes: u64,
    pub total_net_up_bytes_per_sec: u64,
    pub total_net_down_bytes_per_sec: u64,
    pub protocol_totals: Vec<ProtocolShare>,
    pub processes: Vec<ProcessSummary>,
    pub flows: Vec<ConnectionFlow>,
    pub alerts: Vec<AnomalyAlert>,
    pub quarantines: Vec<QuarantineEntry>,
}

impl TelemetrySnapshot {
    pub fn empty_for_test(seq: u64) -> Self {
        Self {
            seq,
            timestamp_ms: seq * 1_000,
            privilege_tier: PrivilegeTier::Standard,
            capture_mode: CaptureMode::SocketTableOnly,
            privacy_mask_enabled: false,
            simulation_active: false,
            system_cpu_percent: 0.0,
            memory_used_bytes: 0,
            memory_total_bytes: 16 * 1024 * 1024 * 1024,
            user_idle_seconds: 0,
            nadios_cpu_percent: 0.4,
            nadios_memory_bytes: 18 * 1024 * 1024,
            total_net_up_bytes_per_sec: 0,
            total_net_down_bytes_per_sec: 0,
            protocol_totals: Vec::new(),
            processes: Vec::new(),
            flows: Vec::new(),
            alerts: Vec::new(),
            quarantines: Vec::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_known_ports_by_transport() {
        assert_eq!(AppProtocol::from_port_and_transport(true, 443), AppProtocol::Https);
        assert_eq!(AppProtocol::from_port_and_transport(false, 443), AppProtocol::Quic);
        assert_eq!(AppProtocol::from_port_and_transport(false, 53), AppProtocol::Dns);
        assert_eq!(AppProtocol::from_port_and_transport(true, 22), AppProtocol::Ssh);
        assert_eq!(AppProtocol::from_port_and_transport(true, 9999), AppProtocol::RawTcp);
        assert_eq!(AppProtocol::from_port_and_transport(false, 9999), AppProtocol::RawUdp);
    }

    #[test]
    fn snapshot_serializes_cleanly_to_camel_case_json() {
        let tier = PrivilegeTier::Standard;
        let json = serde_json::to_string(&tier).expect("serialize tier");
        assert_eq!(json, "\"standard\"");

        let mut snap = TelemetrySnapshot::empty_for_test(42);
        snap.privilege_tier = PrivilegeTier::Elevated;
        snap.capture_mode = CaptureMode::RawSocketActive;
        let encoded = serde_json::to_string(&snap).expect("serialize snapshot");
        assert!(encoded.contains("\"privilegeTier\":\"elevated\""));
        assert!(encoded.contains("\"captureMode\":\"rawSocketActive\""));
        let decoded: TelemetrySnapshot =
            serde_json::from_str(&encoded).expect("deserialize snapshot");
        assert_eq!(decoded, snap);
    }
}


