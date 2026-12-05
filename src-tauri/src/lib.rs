pub mod dissector;
pub mod intelligence;
pub mod models;
pub mod recorder;
pub mod remediation;
pub mod sniffer;
pub mod win32;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running NadiOS tauri application");
}
