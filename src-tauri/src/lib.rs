pub mod dissector;
pub mod intelligence;
pub mod ipc;
pub mod models;
pub mod recorder;
pub mod remediation;
pub mod sniffer;
pub mod win32;

use ipc::commands::{
    clear_all_quarantines, export_incident_snapshot, get_latest_snapshot, get_recorder_timeline,
    get_snapshot_at, kill_process_guarded, list_quarantines, quarantine_executable,
    relaunch_as_admin, remove_quarantine, set_privacy_mask, start_telemetry_engine,
    trigger_incident_simulation, NadiosState,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let state = NadiosState::initialize();
    let engine_state = state.clone();

    tauri::Builder::default()
        .manage(state)
        .setup(move |app| {
            start_telemetry_engine(app.handle().clone(), engine_state.clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_latest_snapshot,
            get_recorder_timeline,
            get_snapshot_at,
            export_incident_snapshot,
            kill_process_guarded,
            quarantine_executable,
            remove_quarantine,
            clear_all_quarantines,
            list_quarantines,
            set_privacy_mask,
            trigger_incident_simulation,
            relaunch_as_admin,
        ])
        .run(tauri::generate_context!())
        .expect("error while running NadiOS tauri application");
}
