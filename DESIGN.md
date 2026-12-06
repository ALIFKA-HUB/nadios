# NadiOS - Design System & Visual Identity Specification (`DESIGN.md`)

**Brand Name:** NadiOS  
**Brand Essence:** *Every pulse. Every packet.*  
**Visual Mode:** Dual-Mode Machined Instrument Workspace (`Deep Obsidian` Dark Default + `Calibrated Daylight` Light Mode)  
**Primary Surface:** Windows Desktop App (Tauri v2 WebView2) + Interactive Hairline Instrument

---

## 1. Brand Identity & Metaphor (`brandkit`)

**NadiOS** mengambil nama dari kata *nadi* (denyut vital dan pembuluh arteri). Mengacu langsung pada papan identitas 3x3 **Brandkit NadiOS**, antarmuka ini meninggalkan tampilan kartu generik polos dan menerapkan bahasa **instrumen observasi jaringan presisi** berlapis **Deep Obsidian (`#09090B` anchor dalam OKLCH)** dengan kontras tinggi, garis struktural tajam, latar titik *halftone* terukur, dan penggaris garis waktu mesin yang tetap ramah dipahami pengguna baru dalam 3 detik.

![NadiOS Brandkit 3x3 Identity System](./assets/brandkit-nadios.jpg)

### Logika Simbol & Konstruksi Logo (Panel 1, 2, 3, 7)
- **White-Tile Pulse-N Emblem (`BrandMark`):** Pelat persegi bersudut membulat presisi (`rx="7.5"`) berlatar putih bersih (`--text-primary`) dengan huruf geometris `N` gelap (`--bg-canvas`) yang dibelah tajam oleh lonjakan seismograf (*pulse wave*). Di mode terang, polaritas pelat dibalik secara otomatis agar tetap tegas.
- **Registration Crosshairs (`CornerCrosshairs`):** Tanda bidik `+` halus (`--crosshair-ink`) pada empat sudut panel utama (Panel 2) seperti instrumen kalibrasi laboratorium, mengikat komposisi *Pulse Horizon* dan *World Radar*.
- **Solid Status Seals (Panel 3 & Panel 7):** Pil status aktif memakai aksen padat **Signal Cyan** (`Aman & Aktif`) atau **Alert Crimson** (`DIBLOKIR` / `QUARANTINED`, `Perlu Dicek`) berdampingan dengan lencana `0.6% CPU` monospace cekung.

---

## 2. Design Engineering & Hallmark Floor (`hallmark` + `design-taste-frontend`)

> **Design Read:** Redesign penuh berbasis Hallmark untuk aplikasi pemantau sistem & jaringan Windows desktop: hadir bawaan dalam **Deep Obsidian (`data-theme="dark"`)** dengan permukaan berlapis presisi tanpa kartu-dalam-kartu (*zero card-in-card*), header tab arsitektural bergaris bawah Signal Cyan, panel *Pulse Horizon* bertekstur *halftone dot-screen* (Panel 8), peta dunia kartografi 20-kontur dengan tombol jeda animasi, daftar aplikasi baris datar berpenunjuk beban pita langsung, serta penggaris kalibrasi *Flight Recorder* berjarum vertikal bercahaya (Panel 9).

### 2.1 The Three Dials
| Dial | Nilai | Alasan Kalibrasi |
| :--- | :--- | :--- |
| **`DESIGN_VARIANCE`** | `7 / 10` | Hirarki instrumen terarah: tahap *Pulse Horizon* dengan 3 kolom statistik tanpa kotak di atas, daftar aplikasi datar `7fr` berdampingan dengan panel kontekstual `5fr` (`Peta & Keamanan` / `Detail Aplikasi`), dan penggaris *Mesin Waktu* penuh lebar di bawah. |
| **`MOTION_INTENSITY`** | `4 / 10` | Transisi eksplisit per properti (`background-color`, `border-color`, `transform`; nol `transition-all`), busur peta mengalir yang bisa dijeda langsung dengan tombol `Pause / Play`, pegas *Hairline*, serta kepatuhan penuh pada `prefers-reduced-motion`. |
| **`VISUAL_DENSITY`** | `5 / 10` | **Machined Instrument + Beginner Clarity.** Mode bawaan `Ringkas` menyembunyikan kebisingan `.exe` dan PID ke dalam *progressive disclosure*, sementara mode `Teknis` membuka tabel penuh dengan PID, port, dan kuota sesi. |

### 2.2 Dual-Mode Semantic OKLCH Tokens (`src/styles/tokens.css` & `base.css`)
Seluruh warna dan font terkunci dalam blok token OKLCH (`@theme static`, `:root`, `:root[data-theme="light"]`). Tidak ada literal warna hex di kelas JSX (`bg-[#...]`, `border-[#...]`), tidak ada hitam murni `#000000`, dan tidak ada putih murni `#ffffff`.

- **`Deep Obsidian` Dark Default (`:root`, `data-theme="dark"`):**
  - `--bg-canvas: oklch(13.8% 0.005 240)` (jangkar `#09090B`) | `--bg-panel: oklch(17.1% 0.006 240)` | `--bg-subtle: oklch(20.6% 0.008 240)`
  - `--text-primary: oklch(96.5% 0.004 240)` | `--text-secondary: oklch(85.5% 0.014 245)` | `--text-muted: oklch(70.5% 0.025 245)` (`>= 6.4:1` WCAG AA)
  - `--accent-signal: oklch(71.5% 0.143 215)` (`#06B6D4`) | `--status-critical: oklch(64.5% 0.215 16)` (`#F43F5E`) | `--status-warning: oklch(76.9% 0.168 70)`
- **`Calibrated Daylight` Light Mode (`data-theme="light"`):**
  - `--bg-canvas: oklch(94.8% 0.008 232)` | `--bg-panel: oklch(98.4% 0.004 232)` | `--bg-subtle: oklch(92.4% 0.011 232)`
  - `--text-primary: oklch(19.5% 0.014 240)` | `--text-secondary: oklch(34.5% 0.022 242)` | `--text-muted: oklch(45.5% 0.024 242)` (`>= 5.6:1` WCAG AA)
  - `--accent-signal: oklch(71.5% 0.143 215)` | `--accent-ink: oklch(43.5% 0.096 218)` | `--status-critical: oklch(52.5% 0.215 16)`

### 2.3 Typography & Numeric Stability Rules
- **UI & Human Copy:** `Geist Sans` (`600` semibold untuk judul & nama aplikasi, `400/500` untuk penjelasan ramah pengguna). Tanpa `Inter` dan tanpa font *serif*.
- **Data, Metrics, IPs, Ports & Timestamps:** `Geist Mono` via utilitas `@utility metric-mono`:
  ```css
  @utility metric-mono {
    font-family: var(--font-mono-data);
    font-variant-numeric: tabular-nums slashed-zero;
  }
  ```

### 2.4 Shape, Border & Interaction Discipline
- **Shape Consistency Lock:**
  - Pelat instrumen utama & modal: `rounded-xl` (`12px`).
  - Tombol, kolom cari, kapsul pembacaan monospace: `rounded-lg` (`8px`) atau `rounded-md` (`6px`).
  - Lencana pill terbatas hanya untuk indikator ringkas (`rounded-full`).
- **Iconography:** Hanya `@phosphor-icons/react` (tanpa campuran pustaka lain dan tanpa emoji).
- **8-State Floor (`base.css` + `tokens.css`):** `overflow-x: clip` pada `html, body`, `:focus-visible` instan beroutline 2px, `:disabled` 3-saluran (isi, teks, kursor `not-allowed`), `::selection` & `caret-color` bertoken Signal Cyan, serta kepatuhan `prefers-reduced-motion`.

---

## 3. Spatial Architecture (Brandkit-Aligned Cockpit)

Tata letak dirancang presisi untuk desktop `1280x800` dan `1024x680` (`max-w-[1520px]`) dengan 3 tampilan utama:

1. **Machined Header (`58px`, Panel 3 DNA):** `BrandMark` putih-obsidian + pil padat Signal Cyan (`Aman & Aktif`) / Alert Crimson (`Perlu Dicek`) + lencana cekung `0.6% CPU` di kiri; rel tab arsitektural bergaris bawah (`Ringkasan`, `Peta Koneksi`, `Daftar Aplikasi`) di tengah; tombol `Simulasi Aman` dan bar preferensi terpadu (`Samarkan IP`, `Ringkas/Teknis`, `Gelap/Terang`, `ID/EN`, `Panduan`) di kanan.
2. **Pulse Horizon Stage (Panel 8 DNA):** Latar titik *halftone* terukur (`nadios-halftone-horizon`) + `CornerCrosshairs` + gelombang seismograf SVG langsung + 3 kolom statistik tanpa kotak (`CPU`, `RAM`, `Internet`).
3. **Daftar Aplikasi & Panel Kontekstual (`7fr` / `5fr`):**
   - Baris aplikasi datar berlapis tanpa kartu bertumpuk, dilengkapi rel proporsional konsumsi pita langsung.
   - Peta kartografi dunia 20-kontur berlatar matriks titik dengan tombol jeda animasi (*Pause/Play*).
   - Drawer inspektor dengan segel karantina **Panel 7 (`BrandMark` + `DIBLOKIR` Crimson)**, pemisah garis tipis, dan tab `Sensor Nadi`.
4. **Flight Recorder Machined Ruler (Panel 9 DNA):** Kanvas gelap `#0d0f14` dengan guratan penggaris kalibrasi mayor/minor, jejak Signal Cyan + Tactical Slate + lonjakan Alert Crimson, jarum vertikal bercahaya, dan kapsul pembacaan monospace klik-kembali (`LIVE 1Hz` / `-04m 12s`).

---

## 4. Interactive Hairline Instrument (`hairline-create`)

NadiOS menyertakan figur isometrik satu-garis **`seismograph`** di atas engine `@lucasmarkes/hairline` (`assets/seismograph.js` dan `assets/hairline-seismograph.html`) yang diselaraskan langsung dengan palet **Deep Obsidian (`#09090b` / `#101216`)** maupun **Calibrated Daylight**.

---

## 5. Anti-AI-Slop & Hallmark Pre-Flight Checklist

- [x] **Nol karakter Em-Dash maupun En-Dash** di seluruh kode UI, label, *tooltip*, dan dokumentasi.
- [x] **Nol literal warna hex di kelas JSX** (Hallmark Gate 48) dan nol `transition-all` (Hallmark Gate 10a).
- [x] **Nol kartu-dalam-kartu dan nol garis samping 3px** (Hallmark Gate 3 & 4).
- [x] **Nol latar hitam pekat `#000000`**; seluruh permukaan memakai token OKLCH terkalibrasi.
- [x] **Page Theme Lock & Dual-Mode Teruji:** Seluruh pelat, peta kartografi, kanvas *Flight Recorder*, dan instrumen *Hairline* selaras 100% di Mode Gelap maupun Mode Terang.
- [x] **Wajib `tabular-nums`** pada setiap elemen angka bergerak.
- [x] **Satu keluarga ikon (`@phosphor-icons/react`)** tanpa campuran pustaka lain dan tanpa emoji.
- [x] **Hallmark `sloplint --scope app --kept`:** `0 FAIL, 0 REFLEX, 0 WARN`, 100% handler dan tautan terjaga.
