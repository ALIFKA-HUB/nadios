# Product Requirements Document (PRD): NadiOS

**Nama Proyek:** NadiOS  
**Tagline:** *Every pulse. Every packet.*  
**Platform Target:** Windows 10 / Windows 11 (x86_64)  
**Tech Stack Inti:** Rust (Win32 API, Winsock2 Raw Sockets, Tauri v2 Core) + React 19, TypeScript, Tailwind CSS v4 (WebView2 Cockpit)  
**Status Dokumen:** Approved Baseline v1.0  
**Tanggal:** 2026-12-05

---

## 1. Visi Produk & Nilai Portofolio

**NadiOS** adalah instrumen pemantau proses level rendah (*task telemetry*), penyadap lalu lintas paket jaringan *real-time*, radar tujuan koneksi global *offline*, pendeteksi anomali keamanan, serta perekam riwayat 15 menit ke belakang (*Flight Recorder* / "Kotak Hitam") dalam satu layar *dark cockpit* berefisiensi tinggi.

### Masalah yang Diselesaikan
1. **Kebutaan Aktivitas Latar Belakang:** Pengguna laptop Windows sering mengalami penurunan performa mendadak atau kuota tersedot tanpa tahu proses `.exe` mana yang diam-diam mengirim data ke server luar negeri.
2. **Task Manager Terlalu Dangkal, Wireshark Terlalu Rumit:** Task Manager bawaan Windows tidak menampilkan negara tujuan, nama domain *live*, ataupun riwayat 10 menit yang lalu saat laptop sempat *freeze*. Sebaliknya, Wireshark membanjiri layar dengan jutaan baris heksadesimal tanpa mengaitkan paket langsung ke nama aplikasi `.exe` dan wajib menginstal driver tambahan Npcap.
3. **Ketidakmampuan Memutar Waktu (*Post-Lag Blindness*):** Ketika laptop sempat *ngelag* parah 8 menit yang lalu, saat pengguna membuka Task Manager lonjakannya sudah hilang dan penyebab aslinya tidak pernah ketahuan.

### Daya Tarik Utama di Mata Perekrut Engineering (CV & GitHub Value)
- **Systems Programming Nyata di Rust:** Berinteraksi langsung dengan antarmuka Win32 (`GetExtendedTcpTable`, `GetExtendedUdpTable`, `GetLastInputInfo`, proses sistem) serta penyadapan paket mentah Winsock `SIO_RCVALL` tanpa ketergantungan driver pihak ketiga (0 Npcap), menjaga beban CPU aplikasi sendiri tetap di bawah **1-2%**.
- **Pembedahan Protokol Byte-Level (*Zero-Copy Dissection*):** Mengupas header IPv4/IPv6, TCP/UDP, mengekstrak kueri domain dari paket DNS serta nama host dari *TLS ClientHello SNI* secara *plaintext* tanpa membajak sertifikat HTTPS.
- **Struktur Data Memori Terukur:** *Circular Ring Buffer* 900 slot di RAM (`<15 MB`, `0%` gesekan tulis SSD) yang memungkinkan *scrubbing* mundur instan `0 ms`.
- **Visual Studio-Grade di GitHub:** Menggabungkan peta koneksi dunia bergerak, osiloskop *Flight Recorder*, papan identitas *Brandkit*, dan figur isometrik interaktif *Hairline* yang langsung memikat perhatian dalam 5 detik pertama video/GIF README.

---

## 2. Target Pengguna (User Personas)

| Persona | Kebutuhan Utama | Ukuran Sukses di NadiOS |
| :--- | :--- | :--- |
| **1. Power User / Developer Harian** | Mencari biang kerok laptop tiba-tiba panas/lag 10 menit lalu dan memastikan aplikasi latar belakang tidak boros jaringan. | Menggeser *scrubber* Flight Recorder ke titik lonjakan merah dan menemukan proses penyebabnya dalam `<5 detik`. |
| **2. Security-Conscious Operator** | Melihat proses asing yang membuka koneksi ke luar negeri atau aktif mengirim data saat laptop ditinggal (*idle*). | Menerima peringatan *Idle Exfiltration*, mengecek negara & domain tujuan, lalu memutus koneksi via Firewall dalam 1 klik. |
| **3. Technical Recruiter / Senior Reviewer** | Menilai kualitas kode Rust, keamanan sistem, dan selera desain kandidat tanpa repot instalasi driver tambahan. | Menjalankan binary langsung (*Standard Mode*) atau melihat demo simulasi insiden dengan aman dan terverifikasi lewat unit tests. |

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### FR-01: Pemantau Proses & Sumber Daya Presisi ("Isi Perut" OS)
- Menampilkan metrik global secara *real-time* (1 Hz): CPU sistem (%), RAM terpakai/total (GB), status *User Idle Time* (detik/menit), status hak akses (`Standard Tier` vs `Elevated Tier`), serta **Self-CPU Meter** milik NadiOS sendiri secara transparan di bilah status.
- Menampilkan daftar proses aktif beserta `PID`, nama `.exe`, lokasi berkas, pemakaian CPU (%), pemakaian RAM (MB), kecepatan unggah/unduh jaringan (`KB/s` atau `MB/s`), total kuota sesi, dan jumlah soket aktif.
- Mendukung pengurutan instan berdasarkan CPU, RAM, Kecepatan Jaringan, atau Total Kuota, serta kolom pencarian cepat nama proses/domain/negara.

### FR-02: Pelacak Koneksi Aplikasi-ke-Dunia ("Lacak Siapa Ngobrol ke Mana")
- Memetakan setiap koneksi aktif `TCP` dan `UDP` ke `PID` dan nama `.exe` pemiliknya menggunakan tabel kernel Windows (`iphlpapi`).
- Menerjemahkan alamat IP publik tujuan ke **Kode Negara, Nama Negara, dan Koordinat Peta Dunia** menggunakan basis data **Offline GeoIP** internal (`<0.1 ms` per pencarian, 100% lokal tanpa mengirim IP pengguna ke API internet).
- Menyaring alamat lokal/privat (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `::1`, `fe80::/10`) sebagai trafik `LAN / LOOPBACK` agar peta koneksi global hanya menggambar busur lintas negara yang valid.
- Menampilkan umpan kalimat aktivitas manusiawi secara *live*, contoh: `discord.exe mengirim 480 KB/s ke Singapore (162.159.x.x - gateway.discord.gg)`.

### FR-03: Pembongkar Paket Jaringan Dual-Tier ("Bedah Paket Mentah")
- **Standard Tier (Non-Administrator):** Berjalan langsung tanpa prompt UAC; mengklasifikasikan jalur komunikasi dari tabel soket dan port standar (`HTTPS/443`, `HTTP/80`, `DNS/53`, `QUIC/443-UDP`, `SSH/22`, `Custom TCP/UDP`) serta menyediakan tombol 1-klik **Elevate to Admin**.
- **Elevated Tier (Administrator - Tanpa Npcap):** Membuka *Winsock Raw Socket* (`SIO_RCVALL`) untuk menangkap paket IP yang melintas di antarmuka jaringan utama:
  - Menghitung byte masuk dan keluar per alur soket secara akurat per detik dan akumulasi kuota per aplikasi.
  - Mengekstrak nama domain asli dari paket **DNS Query** (`UDP/TCP 53`) dan ekstensi **Server Name Indication (SNI)** pada jabat tangan **TLS ClientHello** (`TCP 443`), lalu menyimpannya di *Domain Attribution Cache* sehingga koneksi HTTPS menampilkan nama domain tujuan sebenarnya.
  - Menyediakan panel **Protocol & Quota Breakdown** per aplikasi (persentase rasio `HTTPS`, `DNS`, `QUIC`, `Raw TCP/UDP`).

### FR-04: Detektor Tingkah Mencurigakan (Anomaly Alert Engine)
Sistem aturan heuristik di Rust mengevaluasi setiap siklus telemetri dan membangkitkan *Anomaly Alert* berlevel (`Info`, `High`, `Critical`) untuk empat pola:
1. **CPU Surge (`CpuSpike`):** Satu proses non-sistem melampaui ambang CPU tinggi (misal `>65%`) secara terus-menerus selama `>= 5 detik`.
2. **Memory Runaway (`MemorySurge`):** Lonjakan konsumsi RAM satu proses secara drastis atau melewati batas wajar (`>2.5 GB` dengan laju pertumbuhan cepat).
3. **Uncommon Port / Foreign Endpoint (`UncommonPort`):** Proses membuka koneksi keluar pada port non-standar mencurigakan (di luar `80, 443, 53, 123, 22, 8080, 8443` dan bukan port *ephemeral* lokal standar) ke server publik asing.
4. **Idle Data Exfiltration (`IdleExfiltration`):** Menggunakan Win32 `GetLastInputInfo`, bila mouse dan keyboard tidak disentuh selama `>= 180 detik` namun sebuah proses aktif mengirim data keluar melebihi ambang (`>250 KB/s`), sistem langsung menandai peringatan kritis pengiriman data saat laptop ditinggal.

### FR-05: Kotak Hitam Perekam Riwayat (15-Minute Flight Recorder)
- Menyimpan hingga **900 snapshot berurutan (15 menit pada interval 1 detik)** di dalam *Circular Ring Buffer* di memori Rust.
- Menampilkan grafik osiloskop ganda (CPU Sistem + Throughput Jaringan Total) di bagian bawah layar lengkap dengan titik penanda merah (*Incident Markers*) pada detik terjadinya *Anomaly Alert*.
- Menggeser *playhead* ke masa lalu langsung mengubah status antarmuka dari `LIVE` ke `REWIND (-MM:SS)`: peta dunia, tabel proses, daftar koneksi, dan rincian protokol seluruhnya menampilkan keadaan persis pada detik historis tersebut dengan latensi `0 ms` (sementara perekaman latar belakang tetap berjalan tanpa putus!).
- Menyediakan tombol **Return to Live** dan **Export Incident JSON** untuk menyimpan bukti rekaman detik kejadian ke berkas lokal.

### FR-06: Tindakan Cepat Berpengaman (Guarded Kill & Firewall Quarantine)
- **Protected System Allowlist:** Proses inti Windows (`System`, `Registry`, `smss.exe`, `csrss.exe`, `wininit.exe`, `services.exe`, `lsass.exe`, `svchost.exe`, `winlogon.exe`, `dwm.exe`, `explorer.exe`, serta proses `nadios.exe` sendiri) dikunci secara keras di level Rust agar tidak dapat di-*kill* atau diblokir.
- **Guarded Process Kill:** Mematikan proses bandel dengan konfirmasi ringkas yang menampilkan nama proses, `PID`, dan path lengkap `.exe`.
- **Managed Firewall Quarantine (`Elevated Tier`):** Memutus akses internet aplikasi tertentu dengan membuat aturan keluar (*Outbound*) dan masuk (*Inbound*) di Windows Defender Firewall ber-prefix `NadiOS_Block_<slug>`.
- **Quarantine Ledger Drawer:** Menampilkan daftar seluruh aplikasi yang sedang dikarantina oleh NadiOS lengkap dengan tombol **Unblock** satuan dan **Restore All Rules** agar tidak pernah meninggalkan aturan Firewall tersembunyi di sistem pengguna.

### FR-07: Streamer Privacy Mask & Incident Simulator (GitHub Demo Mode)
- **Privacy Mask Toggle:** Saat diaktifkan, oktet sensitif pada alamat IP lokal dan IP publik rumah pengguna disamarkan secara konsisten (misal `114.122.x.x` -> `114.xxx.xxx.42`) agar aman saat merekam layar untuk YouTube/GitHub.
- **Deterministic Incident Simulator:** Tombol penguji terkendali (*Simulate Threat Burst*) yang menyuntikkan skenario proses sintetis terlabel jelas (`[SIM] updater_telemetry.exe` mengirim trafik tinggi ke luar negeri + lonjakan CPU) untuk memverifikasi fungsi *Anomaly Alert*, busur peta dunia, dan *Flight Recorder Rewind* kapan saja saat demo.

---

## 4. Kebutuhan Non-Fungsional & Target Performa

| Kategori | Target Terukur | Metode Verifikasi |
| :--- | :--- | :--- |
| **Beban CPU NadiOS** | `< 1.0% - 2.0%` rata-rata pada laptop modern saat memantau *live* | Diukur sendiri via `nadios_cpu_percent` dan dicek silang dengan Windows Task Manager. |
| **Jejak Memori Rust Core** | `< 35 MB` untuk engine Rust termasuk 900 slot *Flight Recorder* | Pembatasan jumlah Top-N proses & aliran per snapshot di *Ring Buffer* + unit test ukuran memori. |
| **Beban Tulis SSD (Disk I/O)** | `0 B/s` selama pemantauan normal | Seluruh *Flight Recorder* murni hidup di RAM; penulisan ke disk hanya terjadi saat pengguna menekan *Export JSON*. |
| **Ketergantungan Eksternal** | `0` installer driver tambahan | Menggunakan API Win32/Winsock bawaan Windows 10/11 (tanpa Npcap/WinPcap). |
| **Stabilitas Layout Angka** | `0 px` pergeseran kolom saat angka berubah tiap detik | Seluruh elemen angka wajib memakai `Geist Mono` dengan `font-variant-numeric: tabular-nums`. |

---

## 5. Skenario Storyboard GIF GitHub (Durasi 25 Detik)

1. **Detik 0-6 (The Live Radar):** Jendela NadiOS terbuka dengan kanvas gelap `#09090b`, busur **Signal Cyan (`#06b6d4`)** bergerak dari Indonesia ke Singapura, AS, dan Jepang; tabel bawah memperlihatkan nama aplikasi `.exe`, domain SNI, dan kecepatan `KB/s` sementara lencana pojok kanan atas menunjukkan `SELF CPU: 0.6%`.
2. **Detik 6-12 (Anomaly Trigger):** Lencana merah **Alert Crimson (`#f43f5e`)** muncul menandai proses mencurigakan yang mengirim data besar ke luar negeri; garis vertikal merah tercatat otomatis pada pita osiloskop di bawah layar.
3. **Detik 12-19 (Flight Recorder Rewind):** Kursor menyeret jarum *scrubber* mundur ke `-04m 12s`; mode berubah menjadi `REWIND`, peta dan tabel seketika memutar ulang detik kejadian beserta bukti lonjakan kuotanya.
4. **Detik 19-25 (One-Click Quarantine):** Pengguna membuka detail proses tersebut, menekan **Quarantine (Firewall Block)**, status berubah menjadi `QUARANTINED`, lalu memperlihatkan figur isometrik *Seismograph* yang merespons gerakan kursor dengan halus.
