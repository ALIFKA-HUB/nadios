use crate::models::{RecorderTickMeta, TelemetrySnapshot};
use std::collections::VecDeque;
use std::path::Path;

pub const DEFAULT_RECORDER_CAPACITY: usize = 900;
pub const MAX_SNAPSHOT_PROCESSES: usize = 40;
pub const MAX_SNAPSHOT_FLOWS: usize = 60;

/// Fixed-capacity in-memory circular Flight Recorder (`900` seconds = 15 minutes).
/// Enforces Top-40 process and Top-60 flow bounds per snapshot to keep total RAM under 15 MB.
pub struct FlightRecorder {
    capacity: usize,
    frames: VecDeque<TelemetrySnapshot>,
}

impl Default for FlightRecorder {
    fn default() -> Self {
        Self::new(DEFAULT_RECORDER_CAPACITY)
    }
}

impl FlightRecorder {
    pub fn new(capacity: usize) -> Self {
        let cap = capacity.max(1);
        Self {
            capacity: cap,
            frames: VecDeque::with_capacity(cap),
        }
    }

    pub fn len(&self) -> usize {
        self.frames.len()
    }

    pub fn is_empty(&self) -> bool {
        self.frames.is_empty()
    }

    pub fn capacity(&self) -> usize {
        self.capacity
    }

    /// Appends a snapshot, bounding stored processes/flows and evicting the oldest frame when full.
    pub fn push(&mut self, mut snapshot: TelemetrySnapshot) {
        if snapshot.processes.len() > MAX_SNAPSHOT_PROCESSES {
            snapshot.processes.sort_by(|a, b| {
                let net_a = a.net_up_bytes_per_sec + a.net_down_bytes_per_sec;
                let net_b = b.net_up_bytes_per_sec + b.net_down_bytes_per_sec;
                net_b
                    .cmp(&net_a)
                    .then_with(|| b.cpu_percent.total_cmp(&a.cpu_percent))
            });
            snapshot.processes.truncate(MAX_SNAPSHOT_PROCESSES);
        }

        if snapshot.flows.len() > MAX_SNAPSHOT_FLOWS {
            snapshot.flows.sort_by(|a, b| {
                let rate_a = a.bytes_up_per_sec + a.bytes_down_per_sec;
                let rate_b = b.bytes_up_per_sec + b.bytes_down_per_sec;
                rate_b
                    .cmp(&rate_a)
                    .then_with(|| b.total_bytes.cmp(&a.total_bytes))
            });
            snapshot.flows.truncate(MAX_SNAPSHOT_FLOWS);
        }

        if self.frames.len() >= self.capacity {
            self.frames.pop_front();
        }
        self.frames.push_back(snapshot);
    }

    /// Returns the most recent snapshot.
    pub fn latest(&self) -> Option<&TelemetrySnapshot> {
        self.frames.back()
    }

    /// O(1) sequence-number lookup across contiguous monotonic ticks in the ring buffer.
    pub fn get_by_seq(&self, seq: u64) -> Option<&TelemetrySnapshot> {
        let first = self.frames.front()?;
        let offset = seq.checked_sub(first.seq)? as usize;
        self.frames.get(offset)
    }

    /// Returns lightweight timeline metadata for the 900-tick Flight Recorder oscilloscope.
    pub fn timeline_meta(&self) -> Vec<RecorderTickMeta> {
        let mut out = Vec::with_capacity(self.frames.len());
        for frame in &self.frames {
            out.push(RecorderTickMeta {
                seq: frame.seq,
                timestamp_ms: frame.timestamp_ms,
                system_cpu_percent: frame.system_cpu_percent,
                total_net_bytes_per_sec: frame
                    .total_net_up_bytes_per_sec
                    .saturating_add(frame.total_net_down_bytes_per_sec),
                has_anomaly: !frame.alerts.is_empty(),
                alert_count: frame.alerts.len() as u32,
            });
        }
        out
    }

    /// Exports the requested snapshot (or latest if `seq == 0`) as pretty-printed JSON.
    pub fn export_json(&self, seq: u64, target_path: &Path) -> Result<String, String> {
        let snapshot = if seq == 0 {
            self.latest()
        } else {
            self.get_by_seq(seq)
        }
        .ok_or_else(|| format!("Snapshot sequence {seq} not found in flight recorder"))?;

        if let Some(parent) = target_path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)
                    .map_err(|err| format!("Failed to create export directory: {err}"))?;
            }
        }
        let json = serde_json::to_string_pretty(snapshot)
            .map_err(|err| format!("Failed to serialize incident snapshot: {err}"))?;
        std::fs::write(target_path, json)
            .map_err(|err| format!("Failed to write incident JSON: {err}"))?;
        Ok(target_path.to_string_lossy().into_owned())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{AppProtocol, ConnectionFlow, ProcessSummary};

    #[test]
    fn ring_buffer_evicts_oldest_past_900_and_supports_o1_seq_lookup() {
        let mut rec = FlightRecorder::new(DEFAULT_RECORDER_CAPACITY);
        for seq in 1..=905 {
            rec.push(TelemetrySnapshot::empty_for_test(seq));
        }
        assert_eq!(rec.len(), 900);
        assert!(rec.get_by_seq(5).is_none());
        assert_eq!(rec.get_by_seq(6).expect("seq 6").seq, 6);
        assert_eq!(rec.get_by_seq(905).expect("seq 905").seq, 905);
        assert_eq!(rec.timeline_meta().len(), 900);
    }

    #[test]
    fn truncates_processes_and_flows_to_budget_and_exports_json() {
        let mut rec = FlightRecorder::new(10);
        let mut snap = TelemetrySnapshot::empty_for_test(11);
        for i in 0..80u32 {
            snap.processes.push(ProcessSummary {
                pid: 1000 + i,
                name: format!("proc_{i}.exe"),
                exe_path: String::new(),
                cpu_percent: i as f32,
                memory_bytes: 1024,
                net_up_bytes_per_sec: i as u64 * 100,
                net_down_bytes_per_sec: 0,
                total_session_bytes: 0,
                active_sockets: 1,
                is_protected: false,
                is_quarantined: false,
                primary_domain: None,
                primary_country: None,
                protocol_breakdown: Vec::new(),
            });
        }
        for i in 0..100u16 {
            snap.flows.push(ConnectionFlow {
                flow_id: format!("flow-{i}"),
                pid: 1000,
                process_name: "proc.exe".to_string(),
                protocol: AppProtocol::Https,
                transport: "TCP".to_string(),
                local_addr: "127.0.0.1".to_string(),
                local_port: 40000 + i,
                remote_addr: "1.1.1.1".to_string(),
                remote_port: 443,
                domain: None,
                country_code: "AU".to_string(),
                country_name: "Australia".to_string(),
                lat: -33.8,
                lon: 151.2,
                is_private: false,
                bytes_up_per_sec: i as u64 * 50,
                bytes_down_per_sec: 0,
                total_bytes: i as u64 * 50,
                is_flagged: false,
            });
        }
        rec.push(snap);
        let stored = rec.get_by_seq(11).expect("stored seq 11");
        assert_eq!(stored.processes.len(), MAX_SNAPSHOT_PROCESSES);
        assert_eq!(stored.flows.len(), MAX_SNAPSHOT_FLOWS);
        // Top throughput process (i=79) should be retained first
        assert_eq!(stored.processes[0].pid, 1079);

        let export_path =
            std::env::temp_dir().join(format!("nadios_export_test_{}.json", std::process::id()));
        rec.export_json(11, &export_path).expect("export json");
        let raw = std::fs::read_to_string(&export_path).expect("read exported json");
        let parsed: TelemetrySnapshot = serde_json::from_str(&raw).expect("parse exported json");
        assert_eq!(parsed.seq, 11);
        let _ = std::fs::remove_file(&export_path);
    }
}

