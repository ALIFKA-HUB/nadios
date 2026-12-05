# NadiOS - Design System & Visual Identity Specification (`DESIGN.md`)

**Brand Name:** NadiOS  
**Brand Essence:** *Every pulse. Every packet.*  
**Visual Mode:** Dual-Mode Human-First Bento Workspace (`Midnight Slate` Dark Default + `Daylight Slate` Light Mode)  
**Primary Surface:** Windows Desktop App (Tauri v2 WebView2) + Interactive Hairline Instrument

---

## 1. Brand Identity & Metaphor (`brandkit`)

**NadiOS** mengambil nama dari kata *nadi* (denyut vital dan pembuluh arteri). Alih-alih menggunakan klise perisai antivirus murahan atau terminal matriks hitam yang mengintimidasi pengguna baru, NadiOS memadukan **presisi instrumen laboratorium modern dengan kenyamanan aplikasi harian bergaya Bento yang bersih, tenang, dan mudah dipahami siapa saja dalam 3 detik**.

![NadiOS Brandkit 3x3 Identity System](./assets/brandkit-nadios.jpg)

### Logika Simbol & Konstruksi Logo
- **Monogram + Product Action:** Huruf `N` geometris bertepi tegas yang dibelah secara presisi oleh gelombang lonjakan seismograf (*pulse spike*) pada ruang negatif di tengahnya, dibingkai dalam lencana persegi bersudut membulat terukur (`rx="6"`).
- **Skalabilitas:** Tetap terbaca tajam pada ukuran `16x16 px` di *Windows System Tray / Taskbar*, pada lencana header `30x30 px`, maupun pada sampul GitHub beresolusi tinggi.
- **Aturan Penggunaan:** Gunakan varian monokrom putih bersih (`#F4F4F5`) dengan gelombang **Signal Cyan (`#06B6D4`)** di dalam lencana gelap `#0F172A` agar kontras tinggi baik di Mode Terang maupun Mode Gelap. Dilarang menambahkan bayangan neon luar (*outer glow*) atau gradasi pelangi.

---

## 2. Design Engineering Configuration (`design-taste-frontend`)

> **Design Read:** Redesign-overhaul aplikasi keamanan & pemantau jaringan desktop Windows untuk pengguna laptop awam sekaligus engineer teknis, dengan bahasa visual *Midnight & Daylight Bento*: hadir secara bawaan dalam tampilan layar gelap **Midnight Slate (`data-theme="dark"`)** yang tenang namun tajam menggunakan kartu berjarak lega (`rounded-2xl`), kartu aplikasi ramah pemula tanpa kebisingan `.exe` pada mode `Ringkas`, tabel presisi pada mode `Teknis`, peta kartografi gelap/terang, serta sakelar tema `Gelap / Terang` (`Daylight Slate`) dan bahasa `ID / EN`.

### 2.1 The Three Dials
| Dial | Nilai | Alasan Kalibrasi |
| :--- | :--- | :--- |
| **`DESIGN_VARIANCE`** | `6 / 10` | Komposisi Bento asimetris terarah: kartu ringkasan kesehatan laptop di atas, daftar kartu aplikasi `7fr` berdampingan dengan panel kontekstual pintar `5fr` (`Peta & Keamanan` / `Detail Aplikasi`), tanpa membelah layar menjadi 4 kotak sempit bertumpuk. |
| **`MOTION_INTENSITY`** | `5 / 10` | Transisi CSS fluida (`cubic-bezier(0.16, 1, 0.3, 1)`), aliran busur koneksi peta aktif, denyut status *Aman & Aktif*, umpan tekan tombol `active:scale-[0.98]`, dan pegas interaktif *Hairline*. Seluruhnya menghormati `prefers-reduced-motion`. |
| **`VISUAL_DENSITY`** | `4 / 10` | **Spacious Consumer App + Pro Toggle.** Ukuran tipografi manusiawi (`13px - 16px`), jarak bernapas antar kartu (`gap-3.5`), penyembunyian path sistem & ekstensi `.exe` di balik *progressive disclosure* pada mode `Ringkas`, dan tabel penuh pada mode `Teknis`. |

### 2.2 Dual-Mode Semantic Color Tokens (`tokens.css`)
Seluruh antarmuka mematuhi **Page Theme Lock** (tidak ada kotak hitam terbalik di tengah halaman terang, begitu pula sebaliknya) dan **Color Consistency Lock** pada satu keluarga aksen **Signal Cyan**. Nilai hitam murni `#000000` dan putih murni `#ffffff` tidak digunakan agar kedalaman bidang tetap terjaga.

- **Midnight Slate (`:root`, `data-theme="dark"`, Default Dark Dashboard):**
  - `--bg-canvas: #0b0f17` | `--bg-panel: #121824` | `--bg-subtle: #172030`
  - `--text-primary: #f4f4f5` (`>16:1` AAA) | `--text-secondary: #cbd5e1` (`>11:1` AAA) | `--text-muted: #94a3b8` (`>=6.3:1` AA pada panel & `>=4.6:1` pada permukaan aksen bertumpuk ganda)
  - `--accent-signal: #06b6d4` | `--accent-ink: #22d3ee` (`>9.0:1` AAA pada permukaan gelap)
- **Daylight Slate (`data-theme="light"`, Mode Terang Opsional):**
  - `--bg-canvas: #f1f5f9` | `--bg-panel: #fcfdff` | `--bg-subtle: #eef3f8`
  - `--text-primary: #0f172a` (`>15:1` AAA) | `--text-secondary: #334155` (`>8:1` AAA) | `--text-muted: #475569` (`>5.4:1` AA)
  - `--accent-signal: #06b6d4` | `--accent-ink: #0c5c75` (`>=5.8:1` AA bahkan pada permukaan bertumpuk ganda)

### 2.3 Typography & Numeric Stability Rules
- **UI & Human Copy:** `Geist Sans` (`600` semibold untuk judul `15px - 17px` dan nama aplikasi `14px`, `400/500` untuk kalimat aktivitas `12.5px - 13px`). Tidak menggunakan `Inter` dan tidak menggunakan font *serif*.
- **Data, Metrics, IPs, Ports & Timestamps:** `Geist Mono` dengan aturan wajib:
  ```css
  .metric-mono {
    font-family: "Geist Mono", ui-monospace, SFMono-Regular, monospace;
    font-variant-numeric: tabular-nums slashed-zero;
  }
  ```

### 2.4 Shape, Border & Icon Discipline
- **Shape Consistency Lock:**
  - Kartu utama ruang kerja & jendela panduan: `rounded-2xl` (`16px`).
  - Tombol interaktif, segmen navigasi, kolom cari, dan kartu baris aplikasi: `rounded-xl` (`12px`).
  - Lencana status (`Aman & Aktif`, `Perlu Dicek`, `Rekam Langsung`): `rounded-full` (`9999px`).
- **Iconography:** Hanya memakai satu pustaka `@phosphor-icons/react` dengan `weight="regular"`. Dilarang menggambar ikon SVG manual dan dilarang memakai karakter emoji di seluruh antarmuka.
- **Button Contrast Lock:** Tombol aksi utama berlatar `#06b6d4` wajib memakai teks gelap `#09090b` (`8.21:1` AAA pada kedua tema).

---

## 3. Bento Workspace Spatial Architecture

Tata letak dirancang untuk jendela desktop `1366x768` / `1280x800` (minimum `1024x680`) dengan 3 mode ruang kerja yang bersih dan tidak saling menumpuk:

1. **Clean Single-Line App Header (`60px`):** Identitas NadiOS + pil status kesehatan di kiri, pengalih segmen utama (`Ringkasan`, `Peta Koneksi`, `Daftar Aplikasi`) di tengah, serta tombol `Simulasi Aman` dan kapsul preferensi terpadu (`Samarkan IP`, `Ringkas/Teknis`, `Terang/Gelap`, `ID/EN`, `Panduan`) di kanan.
2. **Mode `Ringkasan` (Beranda Ramah Pemula):**
   - **Atas:** Kartu Kesehatan Laptop (`Laptop Kamu Aman & Terpantau` + kalimat cerita langsung + 3 ubin indikator `CPU Ringan`, `RAM Lega`, `Internet Aktif`).
   - **Kiri (`7fr`):** Kartu Aplikasi Aktif (kartu interaktif ramah manusia pada mode `Ringkas`, atau tabel lengkap pada mode `Teknis`).
   - **Kanan (`5fr`):** Panel Kontekstual Pintar dengan peralihan mulus antara `Peta & Keamanan` dan `Detail Aplikasi` saat pengguna mengeklik salah satu aplikasi.
3. **Mode `Peta Koneksi` & `Daftar Aplikasi`:** Menyediakan tampilan fokus penuh tinggi layar untuk peta dunia + instrumen *Hairline Seismograph*, atau daftar aplikasi + panel rincian aplikasi & pengelola blokir Firewall.
4. **Bottom Time-Machine Player Card (`Mesin Waktu 15 Menit`):** Kartu pemutar ulang garis waktu 900 detik bertema adaptif untuk memeriksa penyebab *lag* beberapa menit sebelumnya.

---

## 4. Interactive Hairline Instrument (`hairline-create`)

NadiOS menyertakan figur isometrik satu-garis **`seismograph`** di atas engine `@lucasmarkes/hairline` (`assets/seismograph.js` dan `assets/hairline-seismograph.html`) yang tersinkronisasi penuh dengan tema bawaan **Midnight Slate** maupun **Daylight Slate**.

---

## 5. Anti-AI-Slop Pre-Flight Checklist

- [x] **Nol karakter Em-Dash maupun En-Dash** di seluruh kode UI, label, *tooltip*, dan dokumentasi (gunakan tanda hubung biasa `-` atau titik dua `:`).
- [x] **Nol efek Glow Ungu/Biru AI** dan nol teks bergradasi warna-warni.
- [x] **Nol latar hitam pekat `#000000`**; seluruh permukaan mematuhi token semantik terkalibrasi.
- [x] **Page Theme Lock & Dual-Mode Teruji:** Seluruh kartu, peta dunia, grafik *canvas*, dan instrumen *Hairline* selaras 100% baik di Mode Terang maupun Mode Gelap.
- [x] **Wajib `tabular-nums`** pada setiap elemen angka bergerak.
- [x] **Satu keluarga ikon (`@phosphor-icons/react`)** tanpa campuran pustaka lain, tanpa SVG gambar tangan, dan tanpa emoji.
- [x] **Kontras Tombol & Teks Teruji WCAG AA** di kedua mode tema.
