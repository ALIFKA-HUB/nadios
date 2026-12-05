# NadiOS - Canonical Design Specification (`2026-12-05-nadios-design.md`)

## 1. Intent & Why
**NadiOS** adalah instrumen pemantau proses level rendah Windows, penyadap lalu lintas paket jaringan *real-time*, pelacak lokasi negara *offline*, pendeteksi anomali, dan perekam riwayat 15 menit ke belakang (*Flight Recorder*) yang dibangun menggunakan **Rust + Tauri v2 + React/Tailwind v4**. Proyek ini dirancang untuk berfungsi penuh sebagai alat diagnostik harian di laptop Windows sekaligus menjadi portofolio rekayasa sistem berdaya tarik visual tinggi di GitHub.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  1. Pemantauan proses (CPU, RAM, PID, path `.exe`) dan pemetaan koneksi jaringan aktif (`TCP`/`UDP`) ke lokasi negara *offline* dengan konsumsi CPU aplikasi sendiri `< 1-2%`.
  2. Arsitektur **Native Dual-Tier tanpa Npcap**: langsung berjalan di *Standard Tier* (non-Admin) via `iphlpapi` Win32 dan otomatis membuka *Elevated Tier* (Winsock Raw Socket `SIO_RCVALL` untuk throughput byte akurat, DNS query snooping, TLS ClientHello SNI domain extraction, serta kontrol Windows Firewall) saat dijalankan sebagai Administrator.
  3. **15-Minute Flight Recorder** berbasis *Circular Ring Buffer* 900 slot di RAM (`< 15 MB`, `0 B/s` gesekan tulis SSD) dengan kemampuan *rewind* instan `0 ms` dan ekspor bukti insiden `.json`.
  4. **Anomaly Alert Engine** yang mendeteksi lonjakan CPU/RAM, port asing, dan pengiriman data besar saat laptop tidak disentuh (`GetLastInputInfo`).
  5. **Guarded Remediation** berupa *Kill Process* dan blokir Windows Firewall ber-prefix `NadiOS_Block_*` yang dilindungi *Protected System Allowlist* (anti-BSOD) serta laci **Quarantine Ledger** untuk pemulihan 1-klik.
  6. **Streamer Privacy Mask & Incident Simulator** agar perekaman demo GIF GitHub aman dari kebocoran IP pribadi dan dapat mendemokan lonjakan insiden secara deterministik.
- **Non-Goals:** Dekripsi payload HTTPS via sertifikat MITM, penyimpanan riwayat permanen multi-hari di database disk, dukungan Linux/macOS pada v1, atau website promosi terpisah.
- **Anti-Goals:** Konsumsi CPU `> 2%`, ketergantungan wajib pada installer eksternal Npcap, kemampuan mematikan proses inti kernel Windows, serta estetika *AI-slop* (gradasi ungu neon, karakter *em-dash*, kartu tebal boros ruang, angka tabel bergoyang tanpa `tabular-nums`).

## 3. Approaches Considered & Trade-off Decision
1. **Tauri v2 (Rust System Core + WebView2 Cockpit UI) [Selected]:** Menggabungkan kecepatan dan akses Win32/Raw Socket murni di Rust (`<1%` CPU dengan agregasi 1 Hz) bersama ketajaman tipografi `Geist`/`Geist Mono`, peta dunia vektor interaktif, osiloskop Canvas, dan instrumen `hairline` di antarmuka.
2. **Pure Native Rust GUI (`egui` / `iced`) [Rejected]:** Satu binary tanpa lapisan web, namun membatasi presisi tata letak *cockpit*, animasi kurva peta, serta integrasi langsung aset sistem desain `design-taste-frontend` dan `hairline`.
3. **Npcap Layer-2 Packet Capture (`pcap` crate) [Rejected]:** Mewajibkan instalasi driver `wpcap.dll` eksternal yang belum terpasang secara bawaan di Windows dan menghambat kemudahan uji coba oleh perekrut. Digantikan oleh kombinasi **Win32 Extended Socket Tables + Winsock2 `SIO_RCVALL`**.

## 4. Key Architectural & Visual Decisions Locked
- **Brand & Metaphor:** `NadiOS` (*"Every pulse. Every packet."*), divisualisasikan pada papan `assets/brandkit-nadios.jpg` dan instrumen isometrik interaktif `assets/hairline-seismograph.html`.
- **Visual System (`DESIGN.md`):** Dials `5 / 5 / 9` (*Cockpit Mode*), permukaan *Deep Obsidian* `#09090b` -> `#0f1216`, aksen terkunci **Signal Cyan `#06b6d4`**, warna semantik bahaya `#f43f5e` dan peringatan `#f59e0b`, ikon `@phosphor-icons/react`, wajib `tabular-nums`, dan nol karakter *em-dash* di seluruh antarmuka.
- **Technical Blueprint (`ARCHITECTURE.md`):** Pemisahan tegas antara modul murni teruji (`dissector::ip_transport`, `dissector::dns`, `dissector::tls_sni`, `intelligence::geoip`, `intelligence::anomaly`, `recorder::ring_buffer`, `remediation::allowlist`) dengan adaptor sistem operasi Windows (`win32::privilege`, `win32::idle`, `win32::socket_table`, `sniffer::raw_capture`, `remediation::firewall`) dan jembatan Tauri IPC (`1 Hz` stream + `O(1)` rewind queries).
- **GitHub Contribution Strategy (`COMMIT_PLAN.md`):** Eksekusi terstruktur dalam **8 cabang milestone** yang di-*merge* menggunakan `--no-ff` ke `main` dengan **52 *atomic Conventional Commits*** menggunakan identitas Git `ALIFKA-HUB`.

## 5. Builder Calls (Settled Technical Details)
- Ukuran *Ring Buffer* dikunci pada `900` detik (Top-40 proses & Top-60 aliran koneksi aktif per detik) agar pemakaian RAM tetap stabil di bawah `15 MB`.
- Deduplikasi *Anomaly Alert* menerapkan masa tenang (*cooldown*) `60 detik` untuk pasangan `(pid, anomaly_kind)` yang sama agar panel peringatan tidak dibanjiri notifikasi berulang setiap detik.
- Aturan Firewall Windows dieksekusi memakai `std::process::Command::new("netsh")` dengan argumen array terpisah dan flag `CREATE_NO_WINDOW` (`0x08000000`) demi mencegah celah *command injection* maupun kedipan jendela CMD.
