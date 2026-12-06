# NadiOS

**Every pulse. Every packet.**

Low-overhead Windows 10/11 system telemetry cockpit, zero-driver raw packet dissector, offline GeoIP radar, heuristic anomaly engine, 15-minute circular Flight Recorder, and guarded Windows Defender Firewall quarantine instrument built with **Rust**, **Tauri v2**, **React 19**, and **Tailwind CSS v4**.

*Instrumen telemetri sistem Windows 10/11 berefisiensi tinggi, pembedah paket jaringan mentah tanpa driver tambahan (0 Npcap), radar GeoIP 100% offline, pendeteksi anomali heuristik, perekam riwayat 15 menit (Flight Recorder), serta kontrol karantina Firewall berpengaman.*

![NadiOS Brandkit Identity Board](./assets/brandkit-nadios.jpg)

---

## Why NadiOS Exists (Engineering Value)

| Problem | NadiOS Architecture |
| :--- | :--- |
| **Post-Lag Blindness** | **900-Slot In-Memory Flight Recorder:** Captures 15 minutes at 1 Hz in a bounded `VecDeque` (`< 15 MB` RAM, `0 B/s` steady SSD write). Scrubbing back switches instantly from `LIVE` to `REWIND -MM:SS` in `O(1)` while live recording continues uninterrupted. |
| **Driver Friction (Npcap)** | **Native Dual-Tier Win32 + Winsock2:** Runs immediately without Admin rights using `GetExtendedTcpTable` and `GetExtendedUdpTable` (`Standard Tier`), and unlocks Winsock2 `SOCK_RAW` + `SIO_RCVALL` (`0x98000001`) + DNS QNAME + TLS ClientHello SNI extraction in `Elevated Tier` with zero `wpcap.dll` dependency. |
| **Opaque Network Traffic** | **Zero-Copy Protocol Dissector & Offline GeoIP:** Pure panic-free `&[u8]` parsers extract DNS queries (8-jump compression loop cap) and TLS SNI hostnames, paired with an embedded sorted-CIDR binary-search GeoIP table (`< 0.1 ms` lookup, 100% offline). |
| **Unsafe Remediation** | **Anti-BSOD Allowlist & Injection-Safe Firewall:** Locks critical Windows PIDs (`0`, `4`, self PID, `csrss.exe`, `lsass.exe`, `svchost.exe`, `explorer.exe`) and invokes `netsh advfirewall firewall` via argument arrays with `CREATE_NO_WINDOW`. |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Win32["Windows Kernel & Winsock2"]
    PROC["sysinfo + GetLastInputInfo"]
    SOCK["iphlpapi Extended TCP/UDP Tables"]
    RAW["Winsock2 SOCK_RAW (SIO_RCVALL)"]
  end

  subgraph Core["Rust Native Core (src-tauri)"]
    DISS["Zero-Copy Dissector (IPv4/v6, DNS, TLS SNI)"]
    TRACK["FlowTracker + Bounded 2048 Domain Cache"]
    GEO["Offline CIDR GeoIP + LAN Filter"]
    ANOM["Stateful Anomaly Engine (60s Cooldown)"]
    RING["900-Slot Circular Flight Recorder (<15 MB)"]
    REM["Anti-BSOD Allowlist + NadiOS_Block_* Ledger"]
  end

  subgraph UI["WebView2 Dark Cockpit (React 19 + Tailwind v4)"]
    TOP["Top Telemetry Strip + Self-CPU"]
    RADAR["Equirectangular World Radar"]
    ALERT["Protocol Matrix + Anomaly Feed + Hairline"]
    TBL["Sortable Arteries Table + SNI Inspector"]
    DOCK["900-Tick Dual Canvas Scrubber"]
  end

  RAW --> DISS --> TRACK
  PROC --> ANOM
  SOCK --> TRACK --> GEO --> ANOM --> RING
  RING -->|"1 Hz telemetry://tick"| UI
  UI -->|"Guarded IPC Commands"| REM
```

---

## Native Dual-Tier Capabilities

| Capability | Standard Tier (No Admin) | Elevated Tier (Administrator) |
| :--- | :---: | :---: |
| Process CPU, RAM, PID & Self-CPU Meter | Yes | Yes |
| `GetLastInputInfo` User Idle Probe | Yes | Yes |
| IPv4 / IPv6 TCP & UDP Socket-to-PID Mapping | Yes | Yes |
| Offline CIDR GeoIP & RFC1918 LAN Filtering | Yes | Yes |
| 15-Minute Circular Flight Recorder & JSON Export | Yes | Yes |
| Streamer IP Privacy Mask & `[SIM]` Threat Burst | Yes | Yes |
| Guarded Kill (`OpenProcess` + `TerminateProcess`) | User Processes | All Non-Protected Processes |
| Winsock2 `SIO_RCVALL` Live Byte Throughput | - | Yes |
| Live DNS QNAME & TLS ClientHello SNI Attribution | - | Yes |
| `NadiOS_Block_*` Windows Defender Firewall Quarantine | Sim Mode | Full OS Enforcement |

---

## Midnight Bento Dashboard & Interactive Hairline Instrument

The workspace UI follows `DESIGN.md` with default **Midnight Slate** dark surfaces (`#0b0f17` -> `#121824` -> `#172030`) plus a one-click **Daylight Slate** light theme toggle, single locked accent **Signal Cyan (`#06b6d4`)**, bundled **Geist Sans** + **Geist Mono** (`tabular-nums slashed-zero` on every counter), and `@phosphor-icons/react` iconography.

When zero anomalies are active (or via the **Seismograph** tab in the Inspector Drawer), NadiOS embeds the interactive isometric single-line instrument [assets/hairline-seismograph.html](./assets/hairline-seismograph.html) built on `@lucasmarkes/hairline`. Moving the pointer slides the spring-mounted stylus carriage across the 12 recorded pulse slices.

### Keyboard Shortcuts & Friendly Controls
- **Workspace Views (`Ringkasan | Peta | Aplikasi`):** View the spacious Bento home summary, or expand the World Connection Map or Application Monitor to full comfortable window height
- **Detail Toggle (`Ringkas / Teknis`):** Default beginner-friendly view renders human-readable app cards without `.exe` clutter; switching to `Teknis` (`Pro`) reveals `PID`, remote ports, raw protocol tags, and cumulative session quotas
- **Theme Switch (`Gelap / Terang`):** Launches in Midnight Slate dark mode by default with instant one-click switching to Daylight Slate light mode
- **Language Switch (`ID / EN`):** Instant one-click switch between Bahasa Indonesia and English
- `?`: Open or close the 30-second visual Quick Guide & plain-language glossary
- `/`: Focus the application, website, and country search input
- `Space`: Toggle between `LIVE` and `REWIND` pause at the current frame
- `ArrowLeft` / `ArrowRight`: Step 1 second backward or forward across the 15-minute Time Machine ring buffer
- `Escape`: Close guide modal, clear active search filter, dismiss status notice, or return to `LIVE`

---

## Quickstart & Verification

### Prerequisites
- Windows 10 / Windows 11 (`x86_64`)
- Rust toolchain (`stable-x86_64-pc-windows-gnu` or `msvc`)
- Node.js 20+ and npm

### Build & Run Tests
```powershell
# 1. Install frontend packages
npm install

# 2. Run Rust unit and Win32 smoke tests (30 tests)
cargo test --manifest-path src-tauri/Cargo.toml

# 3. Verify Rust compilation with zero warnings
cargo check --manifest-path src-tauri/Cargo.toml

# 4. Run frontend Vitest unit + Anti-AI-Slop audit suites (27 tests)
npm test -- --run

# 5. Build production frontend bundle
npm run build

# 6. Launch full Tauri v2 desktop cockpit (dev mode)
npm run tauri dev
```

---

## Repository Blueprint

- [PRD.md](./PRD.md): Functional requirements and 25-second demo storyboard
- [DESIGN.md](./DESIGN.md): Midnight & Daylight Slate Bento tokens, typography rules, and Anti-Slop checklist
- [ARCHITECTURE.md](./ARCHITECTURE.md): Win32 subsystem, zero-copy dissector, and memory budget proof
- [COMMIT_PLAN.md](./COMMIT_PLAN.md): 8-branch milestone and 52-commit engineering roadmap
