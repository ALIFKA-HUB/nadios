use crate::intelligence::anomaly::AnomalyDetector;
use crate::intelligence::geoip::lookup_ip;
use crate::intelligence::simulator::{SimulatorState, SIM_EXE_PATH};
use crate::models::{
    AppProtocol, CaptureMode, ConnectionFlow, PrivilegeTier, ProtocolShare,
    QuarantineEntry, RecorderTickMeta, TelemetrySnapshot,
};
use crate::recorder::ring_buffer::{FlightRecorder, DEFAULT_RECORDER_CAPACITY};
use crate::remediation::allowlist::is_protected_process;
use crate::remediation::firewall::QuarantineLedger;
use crate::remediation::process_kill;
use crate::sniffer::flow_tracker::{FlowKey, FlowRateSnapshot, FlowTracker};
use crate::sniffer::raw_capture::{discover_primary_ipv4, spawn_raw_sniffer};
use crate::win32::idle::user_idle_seconds;
use crate::win32::privilege::{detect_privilege_tier, relaunch_elevated};
use crate::win32::process_collector::ProcessSampler;
use crate::win32::socket_table::SocketTableMapper;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, State};

/// Shared runtime state managed by Tauri v2 and queried by IPC commands.
pub struct NadiosState {
    pub privilege_tier: PrivilegeTier,
    pub raw_active: Arc<AtomicBool>,
    pub stop_flag: Arc<AtomicBool>,
    pub recorder: Arc<Mutex<FlightRecorder>>,
    pub simulator: Arc<Mutex<SimulatorState>>,
    pub ledger: Arc<Mutex<QuarantineLedger>>,
}

impl NadiosState {
    pub fn initialize() -> Arc<Self> {
        Arc::new(Self {
            privilege_tier: detect_privilege_tier(),
            raw_active: Arc::new(AtomicBool::new(false)),
            stop_flag: Arc::new(AtomicBool::new(false)),
            recorder: Arc::new(Mutex::new(FlightRecorder::new(DEFAULT_RECORDER_CAPACITY))),
            simulator: Arc::new(Mutex::new(SimulatorState::new())),
            ledger: Arc::new(Mutex::new(QuarantineLedger::load_default())),
        })
    }
}

fn current_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn build_protocol_shares(counts: &HashMap<AppProtocol, u64>) -> Vec<ProtocolShare> {
    let total: u64 = counts.values().sum();
    let mut shares: Vec<ProtocolShare> = counts
        .iter()
        .map(|(&protocol, &bytes)| {
            let percent = if total > 0 {
                (bytes as f64 / total as f64 * 100.0) as f32
            } else {
                0.0
            };
            ProtocolShare {
                protocol,
                bytes,
                percent,
            }
        })
        .collect();
    shares.sort_by(|a, b| b.bytes.cmp(&a.bytes));
    shares
}

/// Starts the background Winsock2 raw sniffer (when elevated) and the 1 Hz telemetry aggregator.
pub fn start_telemetry_engine(app_handle: AppHandle, state: Arc<NadiosState>) {
    let primary_ip = discover_primary_ipv4();
    let tracker = Arc::new(FlowTracker::new(primary_ip));

    if state.privilege_tier == PrivilegeTier::Elevated {
        let _raw_handle = spawn_raw_sniffer(
            tracker.clone(),
            state.stop_flag.clone(),
            state.raw_active.clone(),
        );
    }

    thread::Builder::new()
        .name("nadios-telemetry-1hz".to_string())
        .spawn(move || {
            let mut sampler = ProcessSampler::new();
            let mut socket_mapper = SocketTableMapper::new();
            let mut anomaly_detector = AnomalyDetector::new();
            let mut seq: u64 = 0;

            while !state.stop_flag.load(Ordering::Relaxed) {
                seq = seq.saturating_add(1);
                let now_ms = current_epoch_ms();
                let idle_secs = user_idle_seconds();
                let (
                    system_cpu_percent,
                    memory_used_bytes,
                    memory_total_bytes,
                    nadios_cpu_percent,
                    nadios_memory_bytes,
                    mut processes,
                ) = sampler.sample();

                let sockets = socket_mapper.read_all();
                let rates = tracker.drain_rates_per_sec();

                let quarantined_list = state
                    .ledger
                    .lock()
                    .map(|l| l.list())
                    .unwrap_or_default();

                let mut proc_index_by_pid: HashMap<u32, usize> =
                    HashMap::with_capacity(processes.len());
                for (idx, proc_item) in processes.iter_mut().enumerate() {
                    proc_item.is_protected = is_protected_process(proc_item.pid, &proc_item.name);
                    proc_item.is_quarantined = !proc_item.exe_path.is_empty()
                        && quarantined_list
                            .iter()
                            .any(|q| q.exe_path.eq_ignore_ascii_case(&proc_item.exe_path));
                    proc_index_by_pid.insert(proc_item.pid, idx);
                }

                let mut flows = Vec::with_capacity(sockets.len().min(256));
                let mut global_proto_bytes: HashMap<AppProtocol, u64> = HashMap::with_capacity(8);
                let mut proc_proto_bytes: HashMap<u32, HashMap<AppProtocol, u64>> =
                    HashMap::with_capacity(64);

                let mut total_up: u64 = 0;
                let mut total_down: u64 = 0;

                for sock in sockets {
                    if sock.remote_port == 0 && sock.remote_addr.is_unspecified() {
                        continue;
                    }

                    let Some(&p_idx) = proc_index_by_pid.get(&sock.pid) else {
                        continue;
                    };
                    let proc_name = processes[p_idx].name.clone();
                    processes[p_idx].active_sockets =
                        processes[p_idx].active_sockets.saturating_add(1);

                    let lookup_key = FlowKey {
                        is_tcp: sock.is_tcp,
                        local_ip: sock.local_addr,
                        local_port: sock.local_port,
                        remote_ip: sock.remote_addr,
                        remote_port: sock.remote_port,
                    };
                    let rate: FlowRateSnapshot =
                        rates.get(&lookup_key).copied().unwrap_or_default();

                    let port_for_proto = if sock.remote_port != 0 {
                        sock.remote_port
                    } else {
                        sock.local_port
                    };
                    let protocol = AppProtocol::from_port_and_transport(sock.is_tcp, port_for_proto);
                    let geo = lookup_ip(sock.remote_addr);
                    let domain = tracker.lookup_domain(&sock.remote_addr);

                    let weight = rate.total_bytes.max(1);
                    *global_proto_bytes.entry(protocol).or_insert(0) += weight;
                    *proc_proto_bytes
                        .entry(sock.pid)
                        .or_default()
                        .entry(protocol)
                        .or_insert(0) += weight;

                    total_up = total_up.saturating_add(rate.bytes_up_per_sec);
                    total_down = total_down.saturating_add(rate.bytes_down_per_sec);

                    processes[p_idx].net_up_bytes_per_sec = processes[p_idx]
                        .net_up_bytes_per_sec
                        .saturating_add(rate.bytes_up_per_sec);
                    processes[p_idx].net_down_bytes_per_sec = processes[p_idx]
                        .net_down_bytes_per_sec
                        .saturating_add(rate.bytes_down_per_sec);
                    processes[p_idx].total_session_bytes = processes[p_idx]
                        .total_session_bytes
                        .saturating_add(rate.total_bytes);

                    if processes[p_idx].primary_domain.is_none() && domain.is_some() {
                        processes[p_idx].primary_domain = domain.clone();
                    }
                    if processes[p_idx].primary_country.is_none() && !geo.is_private {
                        processes[p_idx].primary_country = Some(geo.country_code.to_string());
                    }

                    flows.push(ConnectionFlow {
                        flow_id: format!(
                            "{}-{}:{}-{}:{}",
                            if sock.is_tcp { "tcp" } else { "udp" },
                            sock.local_addr,
                            sock.local_port,
                            sock.remote_addr,
                            sock.remote_port
                        ),
                        pid: sock.pid,
                        process_name: proc_name,
                        protocol,
                        transport: if sock.is_tcp {
                            "TCP".to_string()
                        } else {
                            "UDP".to_string()
                        },
                        local_addr: sock.local_addr.to_string(),
                        local_port: sock.local_port,
                        remote_addr: sock.remote_addr.to_string(),
                        remote_port: sock.remote_port,
                        domain,
                        country_code: geo.country_code.to_string(),
                        country_name: geo.country_name.to_string(),
                        lat: geo.lat,
                        lon: geo.lon,
                        is_private: geo.is_private,
                        bytes_up_per_sec: rate.bytes_up_per_sec,
                        bytes_down_per_sec: rate.bytes_down_per_sec,
                        total_bytes: rate.total_bytes,
                        is_flagged: false,
                    });
                }

                for proc_item in &mut processes {
                    if let Some(map) = proc_proto_bytes.get(&proc_item.pid) {
                        proc_item.protocol_breakdown = build_protocol_shares(map);
                    }
                }

                let alerts = anomaly_detector.evaluate(
                    seq,
                    now_ms,
                    idle_secs,
                    &processes,
                    &flows,
                );
                for flow in &mut flows {
                    if alerts.iter().any(|a| a.pid == flow.pid) {
                        flow.is_flagged = true;
                    }
                }

                let capture_mode = if state.raw_active.load(Ordering::Relaxed) {
                    CaptureMode::RawSocketActive
                } else {
                    CaptureMode::SocketTableOnly
                };

                let mut snapshot = TelemetrySnapshot {
                    seq,
                    timestamp_ms: now_ms,
                    privilege_tier: state.privilege_tier,
                    capture_mode,
                    privacy_mask_enabled: false,
                    simulation_active: false,
                    system_cpu_percent,
                    memory_used_bytes,
                    memory_total_bytes,
                    user_idle_seconds: idle_secs,
                    nadios_cpu_percent,
                    nadios_memory_bytes,
                    total_net_up_bytes_per_sec: total_up,
                    total_net_down_bytes_per_sec: total_down,
                    protocol_totals: build_protocol_shares(&global_proto_bytes),
                    processes,
                    flows,
                    alerts,
                    quarantines: quarantined_list.clone(),
                };

                let is_sim_quarantined = quarantined_list
                    .iter()
                    .any(|q| q.exe_path.eq_ignore_ascii_case(SIM_EXE_PATH));
                if let Ok(sim) = state.simulator.lock() {
                    sim.inject_if_active(&mut snapshot, is_sim_quarantined);
                }

                if let Ok(mut recorder) = state.recorder.lock() {
                    recorder.push(snapshot.clone());
                    if let Some(bounded) = recorder.latest() {
                        let _ = app_handle.emit("telemetry://tick", bounded);
                    }
                }

                thread::sleep(Duration::from_millis(1000));
            }
        })
        .expect("spawn nadios-telemetry-1hz thread");
}

#[tauri::command]
pub fn get_latest_snapshot(state: State<'_, Arc<NadiosState>>) -> Option<TelemetrySnapshot> {
    let mut snap = state
        .recorder
        .lock()
        .ok()
        .and_then(|rec| rec.latest().cloned())?;
    if let Ok(sim) = state.simulator.lock() {
        if sim.privacy_mask_enabled {
            snap.privacy_mask_enabled = true;
            crate::intelligence::simulator::apply_privacy_mask(&mut snap);
        }
    }
    Some(snap)
}

#[tauri::command]
pub fn get_recorder_timeline(state: State<'_, Arc<NadiosState>>) -> Vec<RecorderTickMeta> {
    state
        .recorder
        .lock()
        .map(|rec| rec.timeline_meta())
        .unwrap_or_default()
}

#[tauri::command]
pub fn get_snapshot_at(state: State<'_, Arc<NadiosState>>, seq: u64) -> Option<TelemetrySnapshot> {
    let mut snap = state
        .recorder
        .lock()
        .ok()
        .and_then(|rec| rec.get_by_seq(seq).cloned())?;
    if let Ok(sim) = state.simulator.lock() {
        if sim.privacy_mask_enabled {
            snap.privacy_mask_enabled = true;
            crate::intelligence::simulator::apply_privacy_mask(&mut snap);
        }
    }
    Some(snap)
}

#[tauri::command]
pub fn export_incident_snapshot(
    state: State<'_, Arc<NadiosState>>,
    seq: u64,
    target_path: Option<String>,
) -> Result<String, String> {
    let path = match target_path {
        Some(p) if !p.trim().is_empty() => PathBuf::from(p),
        _ => {
            let base = std::env::var_os("LOCALAPPDATA")
                .map(PathBuf::from)
                .unwrap_or_else(std::env::temp_dir);
            base.join("NadiOS")
                .join("incidents")
                .join(format!("nadios-incident-seq-{seq}.json"))
        }
    };
    let mask_ips = state
        .simulator
        .lock()
        .map(|s| s.privacy_mask_enabled)
        .unwrap_or(false);
    let recorder = state
        .recorder
        .lock()
        .map_err(|_| "Recorder lock poisoned".to_string())?;
    recorder.export_json_masked(seq, &path, mask_ips)
}

#[tauri::command]
pub fn kill_process_guarded(
    state: State<'_, Arc<NadiosState>>,
    pid: u32,
    name: String,
) -> Result<(), String> {
    let was_sim = process_kill::kill_process_guarded(pid, &name)?;
    if was_sim {
        if let Ok(mut sim) = state.simulator.lock() {
            sim.simulation_active = false;
        }
    }
    Ok(())
}

#[tauri::command]
pub fn quarantine_executable(
    state: State<'_, Arc<NadiosState>>,
    exe_path: String,
    process_name: String,
) -> Result<QuarantineEntry, String> {
    let mut ledger = state
        .ledger
        .lock()
        .map_err(|_| "Quarantine ledger lock poisoned".to_string())?;
    ledger.quarantine(
        &exe_path,
        &process_name,
        state.privilege_tier,
        current_epoch_ms(),
    )
}

#[tauri::command]
pub fn remove_quarantine(state: State<'_, Arc<NadiosState>>, rule_id: String) -> Result<(), String> {
    let mut ledger = state
        .ledger
        .lock()
        .map_err(|_| "Quarantine ledger lock poisoned".to_string())?;
    ledger.remove(&rule_id, state.privilege_tier)
}

#[tauri::command]
pub fn clear_all_quarantines(state: State<'_, Arc<NadiosState>>) -> Result<usize, String> {
    let mut ledger = state
        .ledger
        .lock()
        .map_err(|_| "Quarantine ledger lock poisoned".to_string())?;
    ledger.clear_all(state.privilege_tier)
}

#[tauri::command]
pub fn list_quarantines(state: State<'_, Arc<NadiosState>>) -> Vec<QuarantineEntry> {
    state
        .ledger
        .lock()
        .map(|l| l.list())
        .unwrap_or_default()
}

#[tauri::command]
pub fn set_privacy_mask(state: State<'_, Arc<NadiosState>>, enabled: bool) -> bool {
    if let Ok(mut sim) = state.simulator.lock() {
        sim.privacy_mask_enabled = enabled;
        return sim.privacy_mask_enabled;
    }
    false
}

#[tauri::command]
pub fn trigger_incident_simulation(state: State<'_, Arc<NadiosState>>, active: bool) -> bool {
    if let Ok(mut sim) = state.simulator.lock() {
        sim.simulation_active = active;
        return sim.simulation_active;
    }
    false
}

#[tauri::command]
pub fn relaunch_as_admin(app_handle: AppHandle) -> Result<(), String> {
    relaunch_elevated()?;
    app_handle.exit(0);
    Ok(())
}
