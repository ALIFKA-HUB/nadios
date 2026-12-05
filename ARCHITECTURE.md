# NadiOS - System Architecture & Low-Level Engineering Specification (`ARCHITECTURE.md`)

**Status:** Approved Technical Spec v1.0  
**Target OS:** Windows 10 / Windows 11 (`x86_64-pc-windows-gnu` & `x86_64-pc-windows-msvc`)  
**Core Performance Invariant:** Self CPU `< 1.0% - 2.0%`, Flight Recorder RAM `< 15 MB`, Steady Disk Write `0 B/s`

---

## 1. Architectural Philosophy (`andrej-karpathy`)

1. **Zero External Kernel Driver:** Banyak proyek pemantau jaringan gagal dijalankan perekrut karena memaksa instalasi driver *Npcap* (`wpcap.dll`). NadiOS murni memakai antarmuka resmi Windows (`iphlpapi`, `ntdll`/`sysinfo`, `user32`, dan *Winsock2 Raw Socket* `SIO_RCVALL`).
2. **Decoupled Hot Path vs UI Path:** Jalur panas penyadapan paket jaringan (*thousands of packets/sec*) dilarang keras menyentuh serialisasi JSON atau WebView IPC. Thread penyadap hanya membedah slice byte `&[u8]` tanpa alokasi berlebih dan memperbarui tabel agregasi di memori. Pengiriman ke antarmuka React dibatasi ketat pada detak **1 Hz (1 kali per detik)**.
3. **Pure Byte Parsers for Deterministic Testing:** Seluruh logika pembedah paket IPv4, TCP/UDP, DNS QNAME, TLS ClientHello SNI, GeoIP, *Ring Buffer*, dan deteksi anomali dipisahkan sebagai fungsi Rust murni (*pure functions*) sehingga dapat diuji 100% melalui `cargo test` bahkan tanpa hak akses Administrator.

---

## 2. Repository & Module Topology

```text
nadios/
├── PRD.md                                 # Product Requirements & GitHub GIF Storyboard
├── DESIGN.md                              # Cockpit Design System, Tokens & Anti-Slop Rules
├── ARCHITECTURE.md                        # Low-level Rust & Win32 Technical Blueprint
├── COMMIT_PLAN.md                         # 8-Branch, 52-Commit Green GitHub Roadmap
├── assets/
│   ├── brandkit-nadios.jpg                # 3x3 Studio Brand Identity Board
│   ├── seismograph.js                     # Hairline Isometric Figure Source
│   └── hairline-seismograph.html          # Validated Standalone Interactive Figure
├── docs/superpowers/
│   ├── specs/2026-12-05-nadios-design.md  # Canonical Design Specification
│   └── plans/2026-12-05-nadios-plan.md    # Step-by-Step TDD Implementation Plan
├── src/                                   # React 19 + TypeScript + Tailwind v4 Cockpit UI
│   ├── styles/tokens.css                  # Locked CSS Variables & tabular-nums utilities
│   ├── types/telemetry.ts                 # Strict TypeScript mirror of Rust IPC structs
│   ├── hooks/useTelemetryEngine.ts        # LIVE <-> REWIND state machine & Tauri IPC bridge
│   ├── components/
│   │   ├── TopTelemetryBar.tsx            # Privilege badge, OS gauges, Privacy Mask, Self-CPU
│   │   ├── WorldRadarMap.tsx              # Equirectangular SVG world map + animated Bezier arcs
│   │   ├── ProtocolAnomalyPanel.tsx       # Protocol share bars + Alert feed + Hairline empty state
│   │   ├── ProcessArteriesTable.tsx       # Sortable/filterable process & socket table
│   │   ├── FlowInspectorDrawer.tsx        # Deep SNI/DNS detail + Guarded Kill + Quarantine Ledger
│   │   └── FlightRecorderDock.tsx         # 900-tick Canvas dual oscilloscope + instant scrubber
│   └── App.tsx                            # Fixed-viewport 4-zone cockpit shell
└── src-tauri/                             # Rust Native Core
    ├── Cargo.toml
    └── src/
        ├── lib.rs                         # Module exports for unit & integration tests
        ├── main.rs                        # Tauri v2 bootstrap & background engine spawn
        ├── models.rs                      # Serializable domain contracts
        ├── win32/
        │   ├── privilege.rs               # TokenElevation check & ShellExecuteW("runas")
        │   ├── idle.rs                    # GetLastInputInfo user inactivity tracker
        │   └── socket_table.rs            # GetExtendedTcpTable & GetExtendedUdpTable (PID map)
        ├── dissector/
        │   ├── ip_transport.rs            # Zero-copy IPv4/IPv6 + TCP/UDP slice parser
        │   ├── dns.rs                     # Safe RFC 1035 DNS query QNAME extractor
        │   └── tls_sni.rs                 # Safe RFC 6066 TLS ClientHello SNI extractor
        ├── sniffer/
        │   ├── flow_tracker.rs            # Concurrent byte counters & IP->Domain LRU cache
        │   └── raw_capture.rs             # Elevated Winsock2 SOCK_RAW + SIO_RCVALL loop
        ├── intelligence/
        │   ├── geoip.rs                   # Embedded sorted CIDR GeoIP lookup + LAN filter
        │   ├── anomaly.rs                 # Stateful rolling baselines & 60s alert deduplication
        │   └── simulator.rs               # Streamer IP redactor & synthetic threat injector
        ├── recorder/
        │   └── ring_buffer.rs             # 900-slot O(1) Circular Flight Recorder + JSON export
        ├── remediation/
        │   ├── allowlist.rs               # Critical Windows process protection (anti-BSOD)
        │   └── firewall.rs                # NadiOS_Block_* netsh controller & ledger sync
        └── ipc/
            └── commands.rs                # Tauri #[tauri::command] handlers & 1Hz emitter
```

---

## 3. Deep-Dive: Windows Subsystem & Packet Pipeline

### 3.1 Dual-Tier Privilege Detection (`win32::privilege`)
Saat `nadios.exe` dijalankan, Rust memeriksa token keamanan proses saat ini menggunakan `OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, ...)` diikuti `GetTokenInformation(..., TokenElevation, ...)`:
- **`PrivilegeTier::Standard` (Non-Admin):** Mengaktifkan `ProcessCollector`, `SocketTableMapper`, `OfflineGeoIP`, `AnomalyDetector` (CPU/RAM/Port), `FlightRecorder`, dan `GuardedKill` (untuk proses milik user yang sama).
- **`PrivilegeTier::Elevated` (Admin):** Menyalakan thread `RawSocketCapture` (`SIO_RCVALL`) dan membuka fitur `FirewallQuarantine`.
- **On-Demand Elevation:** Jika pengguna menekan tombol **Elevate** di UI, `relaunch_as_admin` memanggil `ShellExecuteW` dengan verb `"runas"` terhadap path executable saat ini lalu menutup instance lama dengan bersih.

### 3.2 Socket-to-PID Attribution (`win32::socket_table`)
Windows menyimpan pemetaan otoritatif antara port jaringan dan `PID` aplikasi di kernel. Setiap siklus `1s`, NadiOS memanggil:
- `GetExtendedTcpTable(..., AF_INET, TCP_TABLE_OWNER_PID_ALL)` dan `AF_INET6`
- `GetExtendedUdpTable(..., AF_INET, UDP_TABLE_OWNER_PID)` dan `AF_INET6`

Panggilan pola dua-tahap (*query buffer size* -> reuse buffer `Vec<u8>` yang sudah dialokasikan sebelumnya) menghindari *heap thrashing* setiap detik. Hasilnya membentuk peta kunci 5-tuple `(Protocol, LocalIp, LocalPort, RemoteIp, RemotePort) -> PID`.

### 3.3 Raw Socket Capture & Zero-Copy Dissection (`sniffer` + `dissector`)
Pada `Elevated Tier`, NadiOS menentukan alamat IPv4 lokal utama (melalui soket UDP *connect* nir-trafik ke `1.1.1.1:80` lalu membaca `local_addr()`), mengikat `SOCKET` bertipe `SOCK_RAW` / `IPPROTO_IP`, dan mengaktifkan mode *promiscuous IP* via `WSAIoctl(..., SIO_RCVALL, &RCVALL_IPLEVEL)`.

Setiap paket yang masuk ke buffer `65536` byte diproses dalam urutan ketat `< 2 mikrodetik`:
1. **`ip_transport::parse_ipv4`:** Memvalidasi versi `4`, panjang header `ihl = (b[0] & 0x0f) * 4 >= 20`, total panjang paket, protokol (`6` TCP, `17` UDP, `1` ICMP), alamat sumber & tujuan.
2. **Akumulasi Byte Atomik:** Menambahkan panjang paket ke `FlowStats` (`bytes_up` jika sumber == IP lokal, `bytes_down` jika tujuan == IP lokal).
3. **Inspeksi Selektif Lapisan Aplikasi (Hanya Paket Awal/Relevan):**
   - **DNS (`port == 53`):** Jika paket merupakan kueri standar (`QR == 0`, `QDCOUNT >= 1`), `dns::extract_qname` membaca label panjang-terawalan (`[len][bytes]...`) dengan batas lompatan kompresi maksimal `8` kali (mencegah eksploitasi paket jahat *infinite compression loop*).
   - **TLS SNI (`TCP dst_port == 443`):** Jika payload diawali byte `0x16` (*Handshake*), versi TLS `0x03 0x01..0x04`, dan tipe jabat tangan `0x01` (*ClientHello*), `tls_sni::extract_sni` melompati *Random (32B)*, *Session ID*, *Cipher Suites*, dan *Compression Methods* secara aman menggunakan pemeriksaan batas `.get(...)` (tanpa indeks `[]` telanjang yang bisa memicu `panic!`) hingga menemukan ekstensi `0x0000` (*server_name*) dan mengambil string domain ASCII yang valid.
   - Domain yang ditemukan dicatat pada cache `DomainCache` (`RemoteIp -> DomainName`) sehingga aliran koneksi langsung menampilkan nama seperti `gateway.discord.gg` atau `api.github.com`.

### 3.4 100% Offline Embedded GeoIP (`intelligence::geoip`)
- Alamat IP diperiksa terlebih dahulu terhadap rentang privat/khusus (`is_private`, `is_loopback`, `is_link_local`, `is_multicast`). Jika cocok, dikembalikan sebagai `GeoLocation::LocalLan` (tidak digambar melintasi samudra di peta).
- Untuk IP publik, NadiOS melakukan `binary_search` (`O(log N)`) di atas tabel blok rentang IPv4 terurut yang dikompilasi ke dalam binary Rust, memetakan blok jaringan CDN, cloud global, ISP regional Asia/Eropa/Amerika, dan alokasi RIR ke `(country_code, country_name, lat, lon)`.

---

## 4. Memory Budget Proof: 15-Minute Flight Recorder (`recorder::ring_buffer`)

Untuk menjamin aplikasi tidak membengkak di RAM selama pemakaian berjam-jam:
- Kapasitas dikunci pada konstanta `MAX_SNAPSHOTS: usize = 900` (`15 menit * 60 detik`).
- Setiap `TelemetrySnapshot` di dalam *Ring Buffer* menyimpan:
  - Header skalar sistem: `~64 bytes`
  - Top `40` proses aktif (`ProcessSummary` ~`140 bytes` x 40): `~5.6 KB`
  - Top `60` aliran koneksi aktif (`ConnectionFlow` ~`160 bytes` x 60): `~9.6 KB`
  - Event anomali aktif pada detik tersebut: `~0.5 KB`
- **Ukuran per Snapshot:** `~15.8 KB`
- **Total Memori Maksimum 900 Detik:** `900 * 15.8 KB = ~14.2 MB` (stabil selamanya karena elemen ke-901 langsung menggusur elemen tertua `pop_front` pada `VecDeque` yang sudah di-*pre-allocate* dengan `VecDeque::with_capacity(900)`).

---

## 5. Security & Safety Invariants (`remediation`)

### 5.1 Protected System Process Allowlist (Anti-BSOD)
Fungsi `is_protected_process(pid: u32, name: &str) -> bool` selalu mengembalikan `true` (menolak *Kill* maupun *Firewall Block*) jika:
- `pid == 0` (*System Idle*), `pid == 4` (*System*), atau `pid == std::process::id()` (proses NadiOS sendiri).
- Nama proses (tanpa membedakan huruf besar/kecil) berada di dalam daftar inti Windows:
  `system`, `registry`, `memcompression`, `smss.exe`, `csrss.exe`, `wininit.exe`, `services.exe`, `lsass.exe`, `lsm.exe`, `svchost.exe`, `fontdrvhost.exe`, `winlogon.exe`, `dwm.exe`, `sihost.exe`, `taskhostw.exe`, `explorer.exe`, `ctfmon.exe`, `audiodg.exe`, `spoolsv.exe`, `msmpeng.exe`, `securityhealthservice.exe`.

### 5.2 Command-Injection-Safe Windows Firewall Execution
Saat memblokir aplikasi di `Elevated Tier`:
1. Path `.exe` divalidasi benar-benar ada di sistem berkas (`Path::new(&exe_path).is_file()`), menolak karakter kutip ganda `"` atau karakter kontrol, dan diverifikasi bukan berada di direktori inti `\Windows\System32\` untuk binari sistem yang dilindungi.
2. Pemanggilan `std::process::Command::new("netsh")` menggunakan argumen terpisah (`.args([...])`, **tidak pernah** lewat `cmd /c` string concatenation) dengan flag `CREATE_NO_WINDOW` (`0x08000000`) agar jendela hitam konsol tidak berkedip di layar pengguna:
   - `netsh advfirewall firewall add rule name=NadiOS_Block_<slug>_OUT dir=out action=block program=<exe_path> enable=yes`
   - `netsh advfirewall firewall add rule name=NadiOS_Block_<slug>_IN dir=in action=block program=<exe_path> enable=yes`
3. Setiap aturan dicatat ke berkas status ringan `%LOCALAPPDATA%\NadiOS\quarantine-ledger.json` dan disinkronkan saat startup agar pengguna selalu bisa memulihkan koneksi dengan tombol **Unblock** atau **Clear All Quarantine**.

---

## 6. Error Handling & Resilience Matrix

| Komponen | Kegagalan Potensial | Penanganan Deterministik di Rust |
| :--- | :--- | :--- |
| `RawSocketCapture` | Gagal `bind` / `SIO_RCVALL` ditolak karena non-Admin atau perubahan WiFi | Menurunkan status capture ke `SocketTableOnly` tanpa *crash*, mengirim status ke UI, dan mencoba *re-bind* otomatis jika antarmuka jaringan berganti. |
| `dns` / `tls_sni` | Paket terpotong (*truncated MTU*) atau payload acak menyerupai TLS | Seluruh pembacaan memakai `.get(start..end)` yang mengembalikan `None` dengan aman; tidak ada `unwrap()` atau indeks slice langsung. |
| `ProcessCollector` | Proses sudah mati tepat saat path `.exe` dibaca (`ERROR_ACCESS_DENIED` / `ESRCH`) | Mengisi `exe_path` dengan string kosong secara aman dan tetap menampilkan nama proses dari snapshot kernel tanpa membatalkan siklus. |
| `FirewallController` | Dijalankan pada `Standard Tier` | Mengembalikan `Err(NadiError::ElevationRequired)` bertipe jelas sehingga UI menampilkan tombol *Elevate to Admin*. |
