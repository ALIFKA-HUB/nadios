# NadiOS - Design System & Visual Identity Specification (`DESIGN.md`)

**Brand Name:** NadiOS  
**Brand Essence:** *Every pulse. Every packet.*  
**Visual Mode:** Dark Security / Tactical System Oscilloscope  
**Primary Surface:** Windows Desktop Cockpit (Tauri v2 WebView2) + Interactive Hairline Instrument

---

## 1. Brand Identity & Metaphor (`brandkit`)

**NadiOS** mengambil nama dari kata *nadi* (denyut vital dan pembuluh arteri). Alih-alih menggunakan klise perisai antivirus murahan atau latar matriks hijau neon, identitas visual NadiOS berangkat dari **instrumen laboratorium presisi: osiloskop digital dan drum seismograf perekam getaran**.

![NadiOS Brandkit 3x3 Identity System](./assets/brandkit-nadios.jpg)

### Logika Simbol & Konstruksi Logo
- **Monogram + Product Action:** Huruf `N` geometris bertepi tegas yang dibelah secara presisi oleh gelombang lonjakan seismograf (*pulse spike*) pada ruang negatif di tengahnya, dibingkai dalam bidang persegi bersudut membulat terukur.
- **Skalabilitas:** Tetap terbaca tajam pada ukuran `16x16 px` di *Windows System Tray / Taskbar*, pada lencana header `24x24 px`, maupun pada papan sampul GitHub beresolusi tinggi.
- **Aturan Penggunaan:** Gunakan hanya varian monokrom putih bersih (`#F4F4F5`) di atas permukaan obsidian gelap (`#09090B`) atau aksen tunggal **Signal Cyan (`#06B6D4`)** untuk indikator status aktif. Dilarang menambahkan bayangan luar (*outer neon glow*) atau gradasi pelangi pada logo.

---

## 2. Design Engineering Configuration (`design-taste-frontend`)

> **Design Read:** Redesign-preserve instrumen keamanan & pemantau jaringan desktop Windows untuk pengguna laptop harian sekaligus perekrut teknis, dengan bahasa visual *Human-First Tactical Obsidian*: menerjemahkan soket dan paket mentah menjadi kalimat cerita manusiawi, mendukung pengungkapan bertahap (*Progressive Disclosure*: mode `Ringkas` untuk pemula vs `Teknis` untuk engineer), serta dwibahasa instan (`ID / EN`).

### 2.1 The Three Dials
| Dial | Nilai | Alasan Kalibrasi |
| :--- | :--- | :--- |
| **`DESIGN_VARIANCE`** | `6 / 10` | Struktur asimetris terarah (peta dunia `7fr` berdampingan dengan panel keamanan `5fr`, tabel aplikasi `8fr` berdampingan dengan laci penjelasan manusiawi `4fr`, ditambah pengalih ruang kerja fokus `Ringkasan / Peta / Aplikasi`). |
| **`MOTION_INTENSITY`** | `5 / 10` | Gerakan bermakna: aliran busur koneksi aktif, indikator denyut status *Aman & Aktif*, pembacaan pratinjau *hover* tanpa *re-render* React pada garis waktu, serta pegas *Hairline*. Menghormati `prefers-reduced-motion`. |
| **`VISUAL_DENSITY`** | `5 / 10` | **Human-Friendly Daily App + Pro Toggle.** Menggantikan kepadatan kotak kode `10px` yang mengintimidasi pengguna baru dengan nama aplikasi ramah manusia (*Google Chrome*, *Layanan Sistem Windows*), kalimat ringkasan aktivitas sehari-hari, bilah panduan cepat, serta sakelar `Ringkas / Teknis` bila detail `PID` dan `Port` dibutuhkan. |

### 2.2 Locked Color Tokens (CSS Variables)
Seluruh aplikasi dikunci pada **satu tema gelap konsisten** (*Page Theme Lock*) dan **satu warna aksen utama** (*Color Consistency Lock*). Penggunaan warna hitam murni `#000000` dilarang karena mematikan kedalaman lapisan.

```css
:root {
  /* Base & Elevation Surfaces */
  --bg-canvas: #09090b;          /* Deep Obsidian (zinc-950) */
  --bg-panel: #0f1216;           /* Primary Instrument Panel */
  --bg-elevated: #161b22;        /* Hover Row / Active Drawer / Modal */
  --bg-scrubber-track: #12161d;  /* Flight Recorder Timeline Bed */

  /* Structural Hairline Borders */
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --border-accent: rgba(6, 182, 212, 0.45);

  /* Primary Brand Accent (Locked Across Whole App) */
  --accent-signal: #06b6d4;      /* Signal Cyan - Live flows, active controls, playhead */
  --accent-signal-dim: rgba(6, 182, 212, 0.14);

  /* Semantic Telemetry States ONLY */
  --status-critical: #f43f5e;    /* Alert Crimson - Anomaly spike, Kill, Quarantined */
  --status-critical-dim: rgba(244, 63, 94, 0.14);
  --status-warning: #f59e0b;     /* Tactical Amber - Standard Tier notice, uncommon port */
  --status-nominal: #94a3b8;     /* Tactical Slate - Idle / background nominal state */

  /* Typography Hierarchy (WCAG AA/AAA Verified) */
  --text-primary: #f4f4f5;       /* Contrast > 17:1 on #09090b */
  --text-secondary: #94a3b8;     /* Contrast > 6.7:1 across #09090b..#161b22 */
  --text-muted: #7c8ca1;         /* Contrast >= 5.0:1 WCAG AA across #09090b..#161b22 */
}
```

### 2.3 Typography & Numeric Stability Rules
- **UI & Section Labels:** `Geist` (`500` medium untuk judul panel `13px`, `400` regular untuk teks deskriptif). Tidak menggunakan `Inter` dan tidak menggunakan font *serif*.
- **Data, Metrics, IPs, Ports & Timestamps:** `Geist Mono` dengan aturan wajib:
  ```css
  .metric-mono {
    font-family: "Geist Mono", ui-monospace, SFMono-Regular, monospace;
    font-variant-numeric: tabular-nums slashed-zero;
  }
  ```
  Tanpa `tabular-nums`, perubahan angka dari `9.8 KB/s` menjadi `104.1 KB/s` setiap detik akan membuat seluruh tabel bergetar dan merusak keterbacaan.

### 2.4 Shape, Border & Icon Discipline
- **Shape Consistency Lock:**
  - Panel utama *cockpit*: `border-radius: 0px` (menyatu dalam kisi garis `1px` penuh jendela layaknya ruang kendali perangkat keras).
  - Tombol interaktif, *input search*, dan *modal*: `rounded-md` (`6px`).
  - Lencana status (*tier chip*, `QUARANTINED`, `LIVE`, `REWIND`): `rounded-full` (`9999px`).
- **Iconography:** Hanya memakai satu pustaka `@phosphor-icons/react` dengan `weight="regular"` (setara garis `1.5px`). Dilarang menggambar ikon SVG manual dan dilarang memakai karakter emoji di mana pun pada antarmuka.
- **Tactile Feedback:** Seluruh tombol aksi menerapkan `active:scale-[0.98]` dan pemeriksaan kontras minimum `4.5:1` (teks gelap `#09090b` di atas tombol utama `#06b6d4`, bukan teks putih di atas cyan terang).

---

## 3. Desktop Cockpit Spatial Architecture

Tata letak dirancang khusus untuk jendela desktop `1280x800` (minimum `1024x680`) tanpa *vertical page scroll* pada kanvas luar; hanya daftar tabel internal yang dapat digulir (*independent virtualized scroll*).

```
+--------------------------------------------------------------------------------------------------+
| [N] NadiOS   [ELEVATED TIER]  CPU 14.2% | RAM 9.4/16.0 GB | IDLE 00:04   [MASK IP] [SIM] [0.6%]  | <- 44px Top Telemetry Strip
+---------------------------------------------------------+----------------------------------------+
| WORLD CONNECTION RADAR (7 cols)                         | PROTOCOL & ANOMALY FEED (5 cols)       |
|                                                         | [Protocol Share: HTTPS 78% | DNS 8%..] |
|      * Jakarta (Origin) =======> * Singapore (480 KB/s) | -------------------------------------- |
|                         \======> * San Francisco        | [CRITICAL] updater.exe -> 185.x.x.x    |
|                                                         | Sending 1.4 MB/s while laptop idle 4m  |
|  Live Feed: discord.exe -> gateway.discord.gg (SG)      | [Quarantine Firewall]   [Inspect Flow] |
+---------------------------------------------------------+----------------------------------------+
| ACTIVE PROCESSES & NETWORK ARTERIES (8 cols)            | INSPECTOR / QUARANTINE DRAWER (4 cols) |
| [Search process, domain, country...] [Sort: Net Down v] | Selected: discord.exe (PID 8842)       |
| PID    PROCESS          DEST / SNI         COUNTRY  NET | Path: C:\Users\...\Discord.exe         |
| 8842   discord.exe      gateway.discord.gg SG   480 KB/s| TLS SNI: gateway.discord.gg (:443)     |
| 4120   chrome.exe       cloudflare-dns.com US    64 KB/s| Session Quota: 42.8 MB                 |
| 1044   svchost.exe      [PROTECTED]        LAN    0 KB/s| [Kill Process]  [Block via Firewall]   |
+---------------------------------------------------------+----------------------------------------+
| FLIGHT RECORDER (15m Ring Buffer)   Mode: [REWIND -04m 12s] [Return to Live] [Export Incident]   | <- 96px Bottom Scrubber
| [===================|!|===========*====================================================]         |
| -15m               Spike          Playhead (-04m 12s)                                 LIVE       |
+--------------------------------------------------------------------------------------------------+
```

### Hierarki 4 Zona Utama
1. **Top Telemetry Strip (`44px`):** Identitas brand, lencana hak akses (`STANDARD` kuning dengan tombol *Elevate*, atau `ELEVATED` cyan), ringkasan CPU/RAM/Idle OS, sakelar **Privacy Mask**, pemicu **Incident Simulator**, laci **Quarantine (`N` active blocks)**, serta meter transparan **Self CPU (`0.6%`)**.
2. **Upper Radar & Intelligence Split (`38%` tinggi ruang kerja):**
   - **Kiri (`7fr`):** Peta dunia vektor redup bertitik koordinat presisi dengan busur kurva Bezier beranimasi halus yang ketebalannya proporsional terhadap `bytes_per_sec`, dilengkapi baris *Live Human-Readable Ticker* di bagian bawah peta.
   - **Kanan (`5fr`):** Bilah komposisi protokol (`HTTPS`, `DNS`, `QUIC`, `Raw TCP/UDP`) dan umpan *Anomaly Alerts* terurut waktu. Saat belum ada anomali (*Zero-Alert State*), panel ini menampilkan instrumen interaktif **Hairline Seismograph** dalam keadaan tenang.
3. **Lower Process Table & Inspector Split (`48%` tinggi ruang kerja):**
   - **Kiri (`8fr`):** Tabel proses & koneksi gabungan dengan filter instan. Proses inti Windows diberi lencana terkunci `SYSTEM PROTECTED`.
   - **Kanan (`4fr`):** Panel inspeksi mendalam untuk proses/aliran terpilih (path `.exe`, daftar soket terbuka, domain DNS/SNI yang tersadap, tindakan *Kill* / *Firewall Block*, serta daftar **Quarantine Ledger** untuk mencabut blokir satu-klik).
4. **Bottom Flight Recorder Dock (`96px`):** Grafik garis ganda berkecepatan tinggi di atas `<canvas>` (CPU + Network Throughput selama 900 detik terakhir), lengkap dengan penanda vertikal merah pada tiap detik anomali dan jarum *scrubber* yang dapat diseret mundur tanpa jeda.

---

## 4. Interactive Hairline Instrument (`hairline-create`)

Untuk memberikan sentuhan rekayasa taktil yang langka pada aplikasi pemantau sistem, NadiOS menyertakan figur isometrik satu-garis **`seismograph`** yang dibangun di atas engine `@lucasmarkes/hairline` dan telah lulus validasi penuh (`validate.mjs` & `look.mjs`).

- **Berkas Sumber:** `assets/seismograph.js`
- **Berkas Mandiri Tervalidasi:** `assets/hairline-seismograph.html`
- **Metafora Fisik:** Meja perekam *flight-recorder* berisi 12 bilah jejak denyut di antara pembatas belakang dan rel *stylus* depan. Pada posisi diam (`rest`), jejak rekaman menampilkan lonjakan tajam di slot `-04m` dengan kereta jarum *stylus* terparkir tepat di puncaknya. Saat kursor digerakkan melintasi meja perekam, kereta *stylus* meluncur mengikuti kursor di atas pegas dan memperbesar bilah getaran di sekitarnya.
- **Aturan Hairline yang Ditegakkan:**
  - **Rule 01 (Static Hit Plane):** Pengujian posisi kursor dilakukan terhadap bidang alas tetap (`z = 10.5`), bebas *flicker loop* (`still` dalam `<1.8s`).
  - **Rule 03 (Clamped Reach):** Perbesaran bilah jatuh secara terukur berdasarkan jarak dari jarum *stylus* dan tetap utuh di dalam *viewBox* `400x320` pada intensitas `0` hingga `1`.
  - **Rule 05 (Composed Rest):** Posisi diam langsung membentuk komposisi gelombang asimetris yang terbaca jelas bahkan pada lebar `240px`.
  - **Rule 09 & 10 (Rounded Solids & Quiet):** Setiap bagian dibangun sebagai *prism* bersudut tumpul tanpa garis sudut vertikal dan tanpa satu huruf pun di dalam gambar SVG (label waktu `-11m` hingga `live` murni tampil di pojok *read-out*).

---

## 5. Anti-AI-Slop Pre-Flight Checklist

Sebelum satu pun komponen antarmuka di-*merge* ke `main`, daftar periksa ini wajib terpenuhi 100%:

- [ ] **Nol karakter Em-Dash maupun En-Dash** di seluruh kode UI, label tombol, *tooltip*, *alert*, dan dokumentasi antarmuka (gunakan tanda hubung biasa `-` atau titik dua `:`).
- [ ] **Nol efek Glow Ungu/Biru AI** dan nol teks bergradasi warna-warni.
- [ ] **Nol latar hitam pekat `#000000`**; seluruh permukaan mematuhi tangga warna `#09090b` -> `#0f1216` -> `#161b22`.
- [ ] **Satu aksen utama terkunci (`#06b6d4`)**; warna merah dan kuning hanya muncul saat benar-benar merepresentasikan status peringatan/bahaya semantik.
- [ ] **Wajib `tabular-nums`** pada setiap elemen angka bergerak (CPU, RAM, PID, Port, KB/s, hitungan mundur *scrubber*).
- [ ] **Satu keluarga ikon (`@phosphor-icons/react`)** tanpa campuran pustaka lain, tanpa SVG gambar tangan, dan tanpa emoji.
- [ ] **Kontras Tombol Teruji WCAG AA:** Tombol utama berlatar `#06b6d4` wajib memakai teks gelap `#09090b` (`font-medium`), dan label tombol tidak boleh terlipat menjadi 2 baris pada ukuran layar desktop.
