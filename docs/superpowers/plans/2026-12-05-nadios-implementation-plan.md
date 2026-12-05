# NadiOS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build NadiOS, a low-overhead (`<1-2%` CPU) Windows 10/11 system telemetry cockpit, zero-driver raw packet dissector, offline GeoIP mapper, heuristic anomaly detector, 15-minute in-memory flight recorder, and guarded Windows Firewall quarantine desktop app in Rust + Tauri v2 + React/Tailwind v4.

**Architecture:** A multi-module Rust native engine (`src-tauri`) polls Win32 process/idle/socket tables at 1 Hz and runs an elevated Winsock2 `SIO_RCVALL` zero-copy byte dissector (DNS QNAME + TLS SNI) feeding atomic flow counters, an embedded binary-search GeoIP table, a 60s-deduplicated anomaly detector, and a 900-slot (`15m`) circular RAM ring buffer. The React 19 + Tailwind v4 WebView2 cockpit subscribes to 1 Hz aggregated snapshots and queries historical ring-buffer frames in `O(1)` when scrubbed.

**Tech Stack:** Rust 1.100+ (`x86_64-pc-windows-gnu` / `msvc`), `tauri` v2, `windows-sys` 0.59 (`Win32_NetworkManagement_IpHelper`, `Win32_Networking_WinSock`, `Win32_System_Threading`, `Win32_Security`, `Win32_UI_Input_KeyboardAndMouse`, `Win32_UI_Shell`), `sysinfo` 0.33, `serde` / `serde_json`, React 19, TypeScript 5, Vite 6, Tailwind CSS v4, `@phosphor-icons/react`, Vitest.

## Global Constraints

- Cargo binary path on host: `$env:USERPROFILE\.cargo\bin` must be prepended to `$env:PATH` in PowerShell commands.
- Zero external drivers: never link `wpcap.dll` or `pcap`; Standard Tier must launch without Administrator rights, Elevated Tier uses native `SIO_RCVALL` + `netsh advfirewall`.
- CPU & RAM budget: NadiOS steady-state self-CPU `< 2.0%`; Flight Recorder ring buffer capped at `900` snapshots (`Top 40` processes, `Top 60` flows per snapshot, `< 15 MB` RAM, `0 B/s` steady disk write).
- Safety invariant: `is_protected_process` must reject `PID 0`, `PID 4`, `std::process::id()`, and critical Windows binaries (`csrss.exe`, `lsass.exe`, `svchost.exe`, `wininit.exe`, `services.exe`, `smss.exe`, `winlogon.exe`, `dwm.exe`, `explorer.exe`) before any kill or firewall command runs.
- UI & Copy discipline (`DESIGN.md`): Deep Obsidian `#09090b` canvas, single primary accent `#06b6d4` (Signal Cyan), `@phosphor-icons/react` only, `tabular-nums` mandatory on all numeric metrics, and strictly **zero** em-dash or en-dash characters anywhere in UI code or strings.
- Git Contribution Workflow (`COMMIT_PLAN.md`): Execute on the designated milestone branches (`feat/rust-workspace-and-models`, `feat/packet-dissector-engine`, `feat/geoip-anomaly-and-recorder`, `feat/guarded-remediation-and-ipc`, `feat/cockpit-ui`, `chore/verification-and-showcase`) using atomic Conventional Commits and `git merge --no-ff` back into `main`.

---

## File Structure Lock

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`: Frontend build & Tauri v2 WebView entry.
- `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`: Rust crate manifest and Tauri v2 permissions.
- `src-tauri/src/lib.rs`, `src-tauri/src/main.rs`: Library root exposing testable modules and binary bootstrap.
- `src-tauri/src/models.rs`: Shared `PrivilegeTier`, `AppProtocol`, `ConnectionFlow`, `ProcessSummary`, `AnomalyAlert`, `QuarantineEntry`, and `TelemetrySnapshot` contracts.
- `src-tauri/src/win32/mod.rs`, `privilege.rs`, `idle.rs`, `process_collector.rs`, `socket_table.rs`: Native Windows OS probes.
- `src-tauri/src/dissector/mod.rs`, `ip_transport.rs`, `dns.rs`, `tls_sni.rs`: Pure, panic-free `&[u8]` protocol parsers.
- `src-tauri/src/sniffer/mod.rs`, `flow_tracker.rs`, `raw_capture.rs`: Atomic throughput counters, domain cache, and Winsock2 `SIO_RCVALL` listener.
- `src-tauri/src/intelligence/mod.rs`, `geoip.rs`, `anomaly.rs`, `simulator.rs`: Offline CIDR GeoIP, stateful anomaly rules, IP privacy redactor, and demo burst injector.
- `src-tauri/src/recorder/mod.rs`, `ring_buffer.rs`: 900-slot circular RAM flight recorder and JSON exporter.
- `src-tauri/src/remediation/mod.rs`, `allowlist.rs`, `process_kill.rs`, `firewall.rs`: Guarded kill and `NadiOS_Block_*` Windows Firewall controller.
- `src-tauri/src/ipc/mod.rs`, `commands.rs`: 1 Hz orchestrator loop and `#[tauri::command]` endpoints.
- `src/styles/tokens.css`: Obsidian surface variables, Signal Cyan accents, and `.metric-mono` (`tabular-nums`).
- `src/types/telemetry.ts`, `src/utils/formatters.ts`, `src/hooks/useTelemetryEngine.ts`: Strict TS contracts, byte/time formatters, and `LIVE <-> REWIND` state machine.
- `src/components/TopTelemetryBar.tsx`, `WorldRadarMap.tsx`, `ProtocolAnomalyPanel.tsx`, `ProcessArteriesTable.tsx`, `FlowInspectorDrawer.tsx`, `FlightRecorderDock.tsx`, `src/App.tsx`: 4-zone cockpit UI.

---

### Task 1: Scaffold Tauri v2 Workspace & Domain Contracts (`Milestone 3a`)

**Branch:** `feat/rust-workspace-and-models`

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`
- Create: `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`
- Create: `src-tauri/src/models.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/main.rs`

**Interfaces:**
- Produces: `nadios_lib::models::{PrivilegeTier, AppProtocol, AlertSeverity, AnomalyKind, ConnectionFlow, ProcessSummary, AnomalyAlert, QuarantineEntry, RecorderTickMeta, TelemetrySnapshot}` and `AppProtocol::from_port_and_transport(is_tcp: bool, port: u16) -> AppProtocol`.

- [ ] **Step 1: Create branch and scaffold Tauri v2 + Vite React TypeScript manifests**

Run:
```powershell
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
Set-Location "C:\Users\ASUS\.gemini\antigravity\scratch\nadios"
git checkout -b feat/rust-workspace-and-models
```
Create `src-tauri/Cargo.toml` with `tauri = { version = "2", features = [] }`, `serde = { version = "1", features = ["derive"] }`, `serde_json = "1"`, `sysinfo = "0.33"`, `windows-sys = { version = "0.59", features = ["Win32_Foundation", "Win32_Security", "Win32_System_Threading", "Win32_UI_Input_KeyboardAndMouse", "Win32_UI_Shell", "Win32_UI_WindowsAndMessaging", "Win32_NetworkManagement_IpHelper", "Win32_Networking_WinSock"] }`, plus minimal `src-tauri/tauri.conf.json` (`1280x820` dark window `"NadiOS"`), `package.json`, and `vite.config.ts`, then commit `chore(tauri): scaffold tauri v2 rust core and vite react typescript shell`.

- [ ] **Step 2: Write failing unit tests for domain models and port-to-protocol classification**

In `src-tauri/src/models.rs`:
```rust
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
    }

    #[test]
    fn snapshot_serializes_cleanly_to_camel_case_json() {
        let tier = PrivilegeTier::Standard;
        let json = serde_json::to_string(&tier).expect("serialize tier");
        assert_eq!(json, "\"standard\"");
    }
}
```

- [ ] **Step 3: Run `cargo test` to verify failure before implementation**

Run: `cargo test --manifest-path src-tauri/Cargo.toml models::tests`
Expected: FAIL (missing struct/enum definitions).

- [ ] **Step 4: Implement complete `models.rs` with `#[serde(rename_all = "camelCase")]`**

Implement `PrivilegeTier`, `AppProtocol`, `AlertSeverity`, `AnomalyKind`, `ConnectionFlow`, `ProcessSummary`, `AnomalyAlert`, `QuarantineEntry`, `RecorderTickMeta`, and `TelemetrySnapshot` in `src-tauri/src/models.rs`.

- [ ] **Step 5: Verify `cargo test` passes and commit**

Run: `cargo test --manifest-path src-tauri/Cargo.toml models::tests`
Expected: PASS (2 tests).
Commit `feat(models)` and `test(models)`.

---

### Task 2: Native Win32 Privilege, Idle, Process & Socket Table Collectors (`Milestone 3b`)

**Files:**
- Create: `src-tauri/src/win32/mod.rs`
- Create: `src-tauri/src/win32/privilege.rs`
- Create: `src-tauri/src/win32/idle.rs`
- Create: `src-tauri/src/win32/process_collector.rs`
- Create: `src-tauri/src/win32/socket_table.rs`

**Interfaces:**
- Consumes: `models::{PrivilegeTier, ProcessSummary, AppProtocol}`
- Produces:
  - `win32::privilege::detect_privilege_tier() -> PrivilegeTier`
  - `win32::privilege::relaunch_elevated() -> Result<(), String>`
  - `win32::idle::user_idle_seconds() -> u64`
  - `win32::process_collector::ProcessSampler::sample(&mut self) -> (f32, u64, u64, f32, Vec<ProcessSummary>)`
  - `win32::socket_table::SocketEntry` & `win32::socket_table::read_active_sockets() -> Vec<SocketEntry>`

- [ ] **Step 1: Write smoke tests for Win32 probes (`privilege`, `idle`, `process_collector`, `socket_table`)**

```rust
#[test]
fn detects_privilege_and_non_negative_idle_seconds() {
    let tier = detect_privilege_tier();
    assert!(matches!(tier, PrivilegeTier::Standard | PrivilegeTier::Elevated));
    let _idle = user_idle_seconds();
}

#[test]
fn reads_live_windows_socket_table_without_admin() {
    let sockets = read_active_sockets();
    assert!(!sockets.is_empty(), "active Windows host should expose listening or active sockets");
}
```

- [ ] **Step 2: Implement `privilege.rs`, `idle.rs`, `process_collector.rs`, and `socket_table.rs`**

Use `OpenProcessToken` + `GetTokenInformation(TokenElevation)` in `privilege.rs`, `GetLastInputInfo` + `GetTickCount64` in `idle.rs`, stateful `sysinfo::System` refreshing only CPU & memory deltas in `process_collector.rs` (computing exact `nadios_cpu_percent` divided by logical core count), and `GetExtendedTcpTable` / `GetExtendedUdpTable` (`AF_INET` + `AF_INET6`) in `socket_table.rs`.

- [ ] **Step 3: Run `cargo test` and land atomic commits + merge `Milestone 3`**

Run: `cargo test --manifest-path src-tauri/Cargo.toml win32`
Expected: PASS. Commit each module atomically (`feat(win32)` x4 + `test(win32)`) and merge `feat/rust-workspace-and-models` `--no-ff` into `main`.

---

### Task 3: Zero-Copy IP/Transport, DNS QNAME & TLS SNI Packet Dissectors (`Milestone 4`)

**Branch:** `feat/packet-dissector-engine`

**Files:**
- Create: `src-tauri/src/dissector/mod.rs`
- Create: `src-tauri/src/dissector/ip_transport.rs`
- Create: `src-tauri/src/dissector/dns.rs`
- Create: `src-tauri/src/dissector/tls_sni.rs`
- Create: `src-tauri/src/sniffer/mod.rs`
- Create: `src-tauri/src/sniffer/flow_tracker.rs`
- Create: `src-tauri/src/sniffer/raw_capture.rs`

**Interfaces:**
- Produces:
  - `dissector::ip_transport::parse_ipv4_packet(raw: &[u8]) -> Option<ParsedPacket<'_>>`
  - `dissector::dns::extract_dns_qname(payload: &[u8]) -> Option<String>`
  - `dissector::tls_sni::extract_tls_sni(payload: &[u8]) -> Option<String>`
  - `sniffer::flow_tracker::FlowTracker` (`record_packet`, `drain_rates_per_sec`, `lookup_domain`)
  - `sniffer::raw_capture::spawn_raw_sniffer(tracker: Arc<FlowTracker>, stop: Arc<AtomicBool>)`

- [ ] **Step 1: Write failing byte-level tests for IPv4/TCP/UDP, DNS compression loop guard, and TLS ClientHello SNI**

```rust
#[test]
fn extracts_dns_query_domain_and_rejects_self_pointer_loops() {
    let query = [
        0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0x07, b'd', b'i', b's', b'c', b'o', b'r', b'd', 0x02, b'g', b'g', 0x00,
        0x00, 0x01, 0x00, 0x01,
    ];
    assert_eq!(extract_dns_qname(&query).as_deref(), Some("discord.gg"));

    let malicious_loop = [
        0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
        0xC0, 0x0C,
    ];
    assert_eq!(extract_dns_qname(&malicious_loop), None);
}
```
Include synthetic TLS 1.2/1.3 `ClientHello` byte array asserting `extract_tls_sni(&client_hello) == Some("gateway.discord.gg".into())` and truncated-slice tests asserting `None` without panic.

- [ ] **Step 2: Implement panic-free `ip_transport.rs`, `dns.rs`, and `tls_sni.rs` using `.get(...)` bounds checks only**

Enforce maximum `8` pointer jumps in `dns.rs` and strict ASCII hostname character validation (`a-z`, `A-Z`, `0-9`, `-`, `.`) in both `dns.rs` and `tls_sni.rs`.

- [ ] **Step 3: Implement `flow_tracker.rs` and elevated Winsock2 `SIO_RCVALL` `raw_capture.rs`**

Bind `SOCK_RAW` (`IPPROTO_IP`) on the primary outbound local IPv4 address, invoke `WSAIoctl` with `SIO_RCVALL = 0x98000001` (`RCVALL_IPLEVEL = 3` fallback `RCVALL_ON = 1`), and gracefully park without panicking when running in `Standard` non-Admin mode.

- [ ] **Step 4: Run `cargo test` across `dissector` and `sniffer`, commit atomically, and merge `Milestone 4`**

Run: `cargo test --manifest-path src-tauri/Cargo.toml dissector`
Expected: PASS. Land atomic commits (`feat`/`test` per module) and `git merge --no-ff feat/packet-dissector-engine`.

---

### Task 4: Offline GeoIP, Heuristic Anomaly Engine, 15m Ring Buffer & Simulator (`Milestone 5`)

**Branch:** `feat/geoip-anomaly-and-recorder`

**Files:**
- Create: `src-tauri/src/intelligence/mod.rs`
- Create: `src-tauri/src/intelligence/geoip.rs`
- Create: `src-tauri/src/intelligence/anomaly.rs`
- Create: `src-tauri/src/intelligence/simulator.rs`
- Create: `src-tauri/src/recorder/mod.rs`
- Create: `src-tauri/src/recorder/ring_buffer.rs`

**Interfaces:**
- Produces:
  - `intelligence::geoip::lookup_ip(ip: Ipv4Addr) -> GeoMatch` (`country_code`, `country_name`, `lat`, `lon`, `is_private`)
  - `intelligence::anomaly::AnomalyDetector::evaluate(&mut self, now_ms: u64, idle_secs: u64, procs: &[ProcessSummary], flows: &[ConnectionFlow]) -> Vec<AnomalyAlert>`
  - `recorder::ring_buffer::FlightRecorder` (`push`, `get_by_seq`, `timeline_meta`, `export_json`)
  - `intelligence::simulator::SimulatorState` (`mask_ip`, `inject_if_active`)

- [ ] **Step 1: Write failing unit tests for GeoIP LAN filtering, 60s anomaly deduplication, and 900-slot ring buffer eviction**

```rust
#[test]
fn ring_buffer_evicts_oldest_past_900_and_supports_o1_seq_lookup() {
    let mut rec = FlightRecorder::new(900);
    for seq in 1..=905 {
        rec.push(TelemetrySnapshot::empty_for_test(seq));
    }
    assert_eq!(rec.len(), 900);
    assert!(rec.get_by_seq(5).is_none());
    assert_eq!(rec.get_by_seq(6).unwrap().seq, 6);
    assert_eq!(rec.get_by_seq(905).unwrap().seq, 905);
}
```

- [ ] **Step 2: Implement sorted CIDR `geoip.rs`, cooldown-aware `anomaly.rs`, `ring_buffer.rs`, and `simulator.rs`**

Ensure `FlightRecorder::push` truncates stored snapshot processes to Top `40` (sorted by CPU + Network activity) and flows to Top `60` (sorted by throughput) so memory stays bounded under `15 MB`.

- [ ] **Step 3: Run `cargo test`, commit each module + test atomically, and merge `Milestone 5`**

Run: `cargo test --manifest-path src-tauri/Cargo.toml`
Expected: PASS. Merge `feat/geoip-anomaly-and-recorder` `--no-ff` into `main`.

---

### Task 5: Guarded Process Kill, Firewall Quarantine Ledger & Tauri 1Hz IPC (`Milestone 6`)

**Branch:** `feat/guarded-remediation-and-ipc`

**Files:**
- Create: `src-tauri/src/remediation/mod.rs`
- Create: `src-tauri/src/remediation/allowlist.rs`
- Create: `src-tauri/src/remediation/process_kill.rs`
- Create: `src-tauri/src/remediation/firewall.rs`
- Create: `src-tauri/src/ipc/mod.rs`
- Create: `src-tauri/src/ipc/commands.rs`

**Interfaces:**
- Produces Tauri invoke commands:
  - `get_recorder_timeline() -> Vec<RecorderTickMeta>`
  - `get_snapshot_at(seq: u64) -> Option<TelemetrySnapshot>`
  - `export_incident_snapshot(seq: u64, target_path: Option<String>) -> Result<String, String>`
  - `kill_process_guarded(pid: u32, name: String) -> Result<(), String>`
  - `quarantine_executable(exe_path: String, process_name: String) -> Result<QuarantineEntry, String>`
  - `remove_quarantine(rule_id: String) -> Result<(), String>`
  - `clear_all_quarantines() -> Result<usize, String>`
  - `list_quarantines() -> Vec<QuarantineEntry>`
  - `set_privacy_mask(enabled: bool) -> bool`
  - `trigger_incident_simulation(active: bool) -> bool`
  - `relaunch_as_admin() -> Result<(), String>`

- [ ] **Step 1: Write unit tests for `allowlist.rs` and command-injection-safe firewall rule builder**

```rust
#[test]
fn blocks_killing_windows_critical_processes_and_self() {
    assert!(is_protected_process(0, "System Idle Process"));
    assert!(is_protected_process(4, "System"));
    assert!(is_protected_process(std::process::id(), "nadios.exe"));
    assert!(is_protected_process(612, "csrss.exe"));
    assert!(is_protected_process(880, "LSASS.EXE"));
    assert!(is_protected_process(1240, "svchost.exe"));
    assert!(!is_protected_process(4242, "updater_foreign.exe"));
}
```

- [ ] **Step 2: Implement `allowlist.rs`, `process_kill.rs`, `firewall.rs` (`CREATE_NO_WINDOW`), and 1Hz `ipc/commands.rs`**

- [ ] **Step 3: Run full `cargo test` & `cargo check`, commit atomically, and merge `Milestone 6`**

Run: `cargo test --manifest-path src-tauri/Cargo.toml`
Expected: PASS with 0 warnings. Merge `feat/guarded-remediation-and-ipc` `--no-ff` into `main`.

---

### Task 6: Tactical Dark Oscilloscope Cockpit UI (`Milestone 7`)

**Branch:** `feat/cockpit-ui`

**Files:**
- Create: `src/styles/tokens.css`
- Create: `src/types/telemetry.ts`
- Create: `src/utils/formatters.ts`
- Create: `src/hooks/useTelemetryEngine.ts`
- Create: `src/components/TopTelemetryBar.tsx`
- Create: `src/components/WorldRadarMap.tsx`
- Create: `src/components/ProtocolAnomalyPanel.tsx`
- Create: `src/components/ProcessArteriesTable.tsx`
- Create: `src/components/FlowInspectorDrawer.tsx`
- Create: `src/components/FlightRecorderDock.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `telemetry://tick` event stream and the 11 Tauri invoke commands from Task 5.
- Produces: Fixed-viewport `100dvh` 4-zone dark cockpit strictly conforming to `DESIGN.md` (`#09090b` obsidian, `#06b6d4` Signal Cyan, `@phosphor-icons/react`, `tabular-nums`, zero em-dashes, embedded interactive Hairline seismograph in calm/about view).

- [ ] **Step 1: Configure `tokens.css`, `telemetry.ts`, `formatters.ts`, and `useTelemetryEngine.ts` with browser preview fallback**

Ensure `useTelemetryEngine.ts` detects `window.__TAURI_INTERNALS__`: when running inside the native Tauri desktop binary it binds to real Rust events/commands, and when opened in Vitest or standalone Vite preview it seamlessly runs a deterministic preview stream so UI verification works in any harness.

- [ ] **Step 2: Implement the 6 modular Cockpit UI components and wire `App.tsx`**

Commit each UI surface separately (`style(tokens)`, `feat(ui-bridge)`, `feat(ui-topbar)`, `feat(ui-radar)`, `feat(ui-alerts)`, `feat(ui-table)`, `feat(ui-inspector)`, `feat(ui-scrubber)`, `feat(ui-shell)`).

- [ ] **Step 3: Verify `npm run build` compiles with strict TypeScript and merge `Milestone 7`**

Run: `npm run build`
Expected: PASS with 0 TypeScript or Vite errors. Merge `feat/cockpit-ui` `--no-ff` into `main`.

---

### Task 7: End-to-End Verification, Anti-Slop Audit & Studio README (`Milestone 8`)

**Branch:** `chore/verification-and-showcase`

**Files:**
- Create: `src/utils/formatters.test.ts`
- Create: `README.md`
- Modify: `src-tauri/tauri.conf.json`

- [ ] **Step 1: Write and run frontend Vitest suite + full Rust `cargo test` suite**

Run:
```powershell
npm test -- --run
cargo test --manifest-path src-tauri/Cargo.toml
```
Expected: 100% PASS across both Rust and TypeScript test suites.

- [ ] **Step 2: Execute mechanical Anti-AI-Slop Pre-Flight Check (`DESIGN.md` Section 5)**

Run PowerShell regex check verifying zero em-dash (`\u2014`) or en-dash (`\u2013`) characters across `src/`, `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `README.md`, single icon library `@phosphor-icons/react`, and `tabular-nums` on every numeric column.

- [ ] **Step 3: Author studio-grade `README.md` showcasing Brandkit, Architecture Diagram, Feature Matrix & Quickstart**

Commit atomically (`test(ui)`, `perf(core)`, `style(audit)`, `docs(readme)`, `chore(release)`) and merge `chore/verification-and-showcase` `--no-ff` into `main`.
