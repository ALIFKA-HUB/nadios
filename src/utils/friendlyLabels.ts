import type {
  AnomalyAlert,
  AppProtocol,
  CaptureMode,
  ConnectionFlow,
  ProcessSummary,
} from "../types/telemetry";
import { formatBytesPerSec } from "./formatters";

export type UiLanguage = "id" | "en";
export type UiTheme = "dark" | "light";
export type DetailMode = "simple" | "technical";
export type WorkspaceView = "overview" | "radar" | "apps";

export type ProcessCategory = "userApp" | "windowsCore" | "devTool" | "simulation";

export interface FriendlyProcessMeta {
  displayName: string;
  rawName: string;
  category: ProcessCategory;
  roleLabel: string;
  plainExplanation: string;
}

interface KnownBinaryEntry {
  nameId: string;
  nameEn: string;
  category: ProcessCategory;
  roleId: string;
  roleEn: string;
  explainId: string;
  explainEn: string;
}

const KNOWN_BINARIES: Record<string, KnownBinaryEntry> = {
  "chrome.exe": {
    nameId: "Google Chrome",
    nameEn: "Google Chrome",
    category: "userApp",
    roleId: "Browser Web",
    roleEn: "Web Browser",
    explainId:
      "Browser internet utama untuk membuka situs web, video, dan layanan Google.",
    explainEn:
      "Web browser used to load websites, media streams, and Google sync services.",
  },
  "msedge.exe": {
    nameId: "Microsoft Edge",
    nameEn: "Microsoft Edge",
    category: "userApp",
    roleId: "Browser Web",
    roleEn: "Web Browser",
    explainId: "Browser bawaan Windows untuk menjelajah internet.",
    explainEn: "Built-in Windows web browser for internet navigation.",
  },
  "msedgewebview2.exe": {
    nameId: "Mesin Tampilan Aplikasi (WebView2)",
    nameEn: "Windows App WebView2 Engine",
    category: "windowsCore",
    roleId: "Komponen Tampilan",
    roleEn: "UI WebView Runtime",
    explainId:
      "Dipakai aplikasi modern di Windows (termasuk widget dan NadiOS) untuk menampilkan antarmuka.",
    explainEn:
      "Used by modern desktop apps (including widgets and NadiOS) to render their interface.",
  },
  "firefox.exe": {
    nameId: "Mozilla Firefox",
    nameEn: "Mozilla Firefox",
    category: "userApp",
    roleId: "Browser Web",
    roleEn: "Web Browser",
    explainId: "Browser internet untuk membuka halaman web dan unduhan.",
    explainEn: "Web browser handling open tabs and downloads.",
  },
  "brave.exe": {
    nameId: "Brave Browser",
    nameEn: "Brave Browser",
    category: "userApp",
    roleId: "Browser Web",
    roleEn: "Web Browser",
    explainId: "Browser internet berfokus privasi.",
    explainEn: "Privacy-focused web browser.",
  },
  "opera.exe": {
    nameId: "Opera Browser",
    nameEn: "Opera Browser",
    category: "userApp",
    roleId: "Browser Web",
    roleEn: "Web Browser",
    explainId: "Browser internet untuk membuka situs dan media.",
    explainEn: "Web browser for sites and media.",
  },
  "discord.exe": {
    nameId: "Discord",
    nameEn: "Discord",
    category: "userApp",
    roleId: "Obrolan & Suara",
    roleEn: "Voice & Chat",
    explainId:
      "Aplikasi obrolan suara, pesan komunitas, dan berbagi layar secara langsung.",
    explainEn:
      "Voice chat, messaging, and screen-sharing app keeping a live server connection.",
  },
  "spotify.exe": {
    nameId: "Spotify",
    nameEn: "Spotify",
    category: "userApp",
    roleId: "Musik Streaming",
    roleEn: "Music Streaming",
    explainId: "Pemutar musik yang mengunduh lagu dari server streaming.",
    explainEn: "Music player streaming audio tracks from online servers.",
  },
  "whatsapp.exe": {
    nameId: "WhatsApp Desktop",
    nameEn: "WhatsApp Desktop",
    category: "userApp",
    roleId: "Pesan Instan",
    roleEn: "Messaging",
    explainId: "Aplikasi pesan dan panggilan sinkronisasi WhatsApp.",
    explainEn: "Instant messaging and call companion app.",
  },
  "telegram.exe": {
    nameId: "Telegram Desktop",
    nameEn: "Telegram Desktop",
    category: "userApp",
    roleId: "Pesan Instan",
    roleEn: "Messaging",
    explainId: "Aplikasi pesan awan untuk obrolan dan unduhan media.",
    explainEn: "Cloud messenger for chats and media downloads.",
  },
  "steam.exe": {
    nameId: "Steam",
    nameEn: "Steam",
    category: "userApp",
    roleId: "Platform Game",
    roleEn: "Game Launcher",
    explainId: "Layanan game PC untuk pembaruan game dan daftar teman online.",
    explainEn: "PC gaming client handling game updates and online presence.",
  },
  "steamwebhelper.exe": {
    nameId: "Tampilan Toko Steam",
    nameEn: "Steam Store Helper",
    category: "userApp",
    roleId: "Komponen Steam",
    roleEn: "Steam Component",
    explainId: "Menampilkan halaman toko dan komunitas di dalam aplikasi Steam.",
    explainEn: "Renders store and community pages inside the Steam client.",
  },
  "obs64.exe": {
    nameId: "OBS Studio",
    nameEn: "OBS Studio",
    category: "userApp",
    roleId: "Perekam & Siaran",
    roleEn: "Streaming & Recording",
    explainId: "Aplikasi perekam layar dan siaran langsung.",
    explainEn: "Video recording and live-streaming studio.",
  },
  "code.exe": {
    nameId: "Visual Studio Code",
    nameEn: "Visual Studio Code",
    category: "devTool",
    roleId: "Editor Kode",
    roleEn: "Code Editor",
    explainId:
      "Editor pemrograman yang terhubung ke ekstensi, GitHub, atau layanan pengembangan.",
    explainEn:
      "Code editor connecting to extensions, GitHub, and developer services.",
  },
  "node.exe": {
    nameId: "Node.js",
    nameEn: "Node.js Runtime",
    category: "devTool",
    roleId: "Server Pengembangan",
    roleEn: "Dev Runtime",
    explainId: "Menjalankan skrip JavaScript atau server pengembangan lokal.",
    explainEn: "Runs local JavaScript tooling or development servers.",
  },
  "cargo.exe": {
    nameId: "Rust Cargo",
    nameEn: "Rust Cargo",
    category: "devTool",
    roleId: "Alat Kompilasi",
    roleEn: "Build Tool",
    explainId: "Pengelola paket dan kompilator proyek bahasa Rust.",
    explainEn: "Package manager and build tool for Rust projects.",
  },
  "rustc.exe": {
    nameId: "Kompilator Rust",
    nameEn: "Rust Compiler",
    category: "devTool",
    roleId: "Alat Kompilasi",
    roleEn: "Compiler",
    explainId: "Sedang menyusun kode program Rust menjadi aplikasi.",
    explainEn: "Compiling Rust source code into native binaries.",
  },
  "git.exe": {
    nameId: "Git",
    nameEn: "Git Version Control",
    category: "devTool",
    roleId: "Sinkronisasi Kode",
    roleEn: "Version Control",
    explainId: "Mengirim atau mengambil pembaruan kode dari repositori seperti GitHub.",
    explainEn: "Syncing source code commits with remote repositories.",
  },
  "powershell.exe": {
    nameId: "Windows PowerShell",
    nameEn: "Windows PowerShell",
    category: "devTool",
    roleId: "Terminal Perintah",
    roleEn: "Command Shell",
    explainId: "Jendela baris perintah otomatisasi Windows.",
    explainEn: "Windows command-line shell and scripting host.",
  },
  "pwsh.exe": {
    nameId: "PowerShell 7",
    nameEn: "PowerShell 7",
    category: "devTool",
    roleId: "Terminal Perintah",
    roleEn: "Command Shell",
    explainId: "Jendela terminal perintah modern.",
    explainEn: "Modern cross-platform PowerShell session.",
  },
  "cmd.exe": {
    nameId: "Command Prompt",
    nameEn: "Command Prompt",
    category: "devTool",
    roleId: "Terminal Perintah",
    roleEn: "Command Shell",
    explainId: "Terminal perintah klasik Windows.",
    explainEn: "Classic Windows command prompt.",
  },
  "windowsterminal.exe": {
    nameId: "Windows Terminal",
    nameEn: "Windows Terminal",
    category: "devTool",
    roleId: "Aplikasi Terminal",
    roleEn: "Terminal App",
    explainId: "Aplikasi jendela terminal tempat menjalankan perintah.",
    explainEn: "Multi-tabbed Windows terminal host.",
  },
  "nadios.exe": {
    nameId: "NadiOS (Aplikasi Ini)",
    nameEn: "NadiOS (This App)",
    category: "windowsCore",
    roleId: "Pemantau Sistem",
    roleEn: "System Monitor",
    explainId:
      "Aplikasi pemantau keamanan dan jaringan yang sedang kamu buka saat ini.",
    explainEn:
      "The NadiOS telemetry monitor you are currently viewing.",
  },
  "svchost.exe": {
    nameId: "Layanan Sistem Windows",
    nameEn: "Windows System Services",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Windows Core",
    explainId:
      "Wadah resmi Windows untuk menjalankan fungsi dasar seperti Wi-Fi, jam otomatis, dan Windows Update. Wajar jika ada banyak.",
    explainEn:
      "Official Windows host running essential services like Wi-Fi, DNS cache, and Windows Update.",
  },
  "explorer.exe": {
    nameId: "Tampilan Desktop & File Explorer",
    nameEn: "Windows Desktop & Explorer",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Windows Shell",
    explainId:
      "Mengatur taskbar bawah, menu Start, dan jendela folder Windows kamu.",
    explainEn:
      "Powers your Windows taskbar, Start menu, and folder windows.",
  },
  "dwm.exe": {
    nameId: "Pengelola Layar Windows",
    nameEn: "Desktop Window Manager",
    category: "windowsCore",
    roleId: "Grafis Windows",
    roleEn: "Display Compositor",
    explainId: "Menggambar semua jendela aplikasi di layar laptop secara mulus.",
    explainEn: "Renders and composites all application windows on screen.",
  },
  "lsass.exe": {
    nameId: "Keamanan Login Windows",
    nameEn: "Windows Security Authority",
    category: "windowsCore",
    roleId: "Keamanan Inti",
    roleEn: "System Security",
    explainId:
      "Komponen resmi Windows yang memverifikasi kata sandi dan izin pengguna.",
    explainEn:
      "Core Windows security process verifying user logins and permissions.",
  },
  "csrss.exe": {
    nameId: "Subsistem Inti Windows",
    nameEn: "Windows Client Server Runtime",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Kernel Subsystem",
    explainId: "Proses vital sistem operasi Windows yang tidak boleh dimatikan.",
    explainEn: "Critical Windows operating system runtime process.",
  },
  "services.exe": {
    nameId: "Pengatur Layanan Windows",
    nameEn: "Windows Service Controller",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Service Manager",
    explainId: "Mengelola hidup-matinya layanan latar belakang resmi Windows.",
    explainEn: "Starts and stops background Windows system services.",
  },
  "winlogon.exe": {
    nameId: "Pengelola Sesi Masuk Windows",
    nameEn: "Windows Logon Manager",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Session Manager",
    explainId: "Menangani layar kunci dan sesi pengguna Windows.",
    explainEn: "Handles Windows lock screen and user sign-in sessions.",
  },
  "smss.exe": {
    nameId: "Manajer Sesi Windows",
    nameEn: "Windows Session Manager",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Session Manager",
    explainId: "Komponen awal saat Windows pertama kali menyala.",
    explainEn: "Core session initializer started during Windows boot.",
  },
  "wininit.exe": {
    nameId: "Inisialisasi Sistem Windows",
    nameEn: "Windows Start-Up Process",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "Boot Core",
    explainId: "Proses dasar peluncur layanan inti Windows.",
    explainEn: "Core background initialization process for Windows.",
  },
  "system": {
    nameId: "Kernel Sistem Windows",
    nameEn: "Windows System Kernel",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "OS Kernel",
    explainId: "Jantung utama sistem operasi Windows dan driver perangkat keras.",
    explainEn: "Core Windows kernel and hardware driver host.",
  },
  "registry": {
    nameId: "Penyimpanan Konfigurasi Windows",
    nameEn: "Windows System Registry",
    category: "windowsCore",
    roleId: "Inti Windows",
    roleEn: "OS Registry",
    explainId: "Basis data pengaturan internal sistem operasi Windows.",
    explainEn: "Internal configuration database for Windows.",
  },
  "searchhost.exe": {
    nameId: "Pencarian Menu Start",
    nameEn: "Windows Start Search",
    category: "windowsCore",
    roleId: "Fitur Windows",
    roleEn: "Windows Feature",
    explainId: "Fitur pencarian cepat pada menu Start Windows.",
    explainEn: "Powers file and web search inside the Windows Start menu.",
  },
  "runtimebroker.exe": {
    nameId: "Penjaga Izin Aplikasi Windows",
    nameEn: "Windows Runtime Broker",
    category: "windowsCore",
    roleId: "Fitur Windows",
    roleEn: "Permission Broker",
    explainId: "Mengawasi izin kamera, lokasi, dan folder untuk aplikasi Microsoft Store.",
    explainEn: "Manages permissions for Windows Store applications.",
  },
  "onedrive.exe": {
    nameId: "Microsoft OneDrive",
    nameEn: "Microsoft OneDrive",
    category: "userApp",
    roleId: "Penyimpanan Awan",
    roleEn: "Cloud Sync",
    explainId: "Menyinkronkan dokumen dan cadangan folder ke awan Microsoft.",
    explainEn: "Syncs local folders with Microsoft OneDrive cloud storage.",
  },
};

const COUNTRY_NAMES_ID: Record<string, string> = {
  ID: "Indonesia",
  SG: "Singapura",
  US: "Amerika Serikat",
  JP: "Jepang",
  DE: "Jerman",
  NL: "Belanda",
  GB: "Inggris",
  AU: "Australia",
  FR: "Prancis",
  KR: "Korea Selatan",
  HK: "Hong Kong",
  IN: "India",
  CA: "Kanada",
  BR: "Brasil",
  IE: "Irlandia",
  SE: "Swedia",
  FI: "Finlandia",
  CH: "Swiss",
  TW: "Taiwan",
  MY: "Malaysia",
  LAN: "Jaringan Lokal",
  LOCAL: "Perangkat Lokal",
};

const COUNTRY_NAMES_EN: Record<string, string> = {
  ID: "Indonesia",
  SG: "Singapore",
  US: "United States",
  JP: "Japan",
  DE: "Germany",
  NL: "Netherlands",
  GB: "United Kingdom",
  AU: "Australia",
  FR: "France",
  KR: "South Korea",
  HK: "Hong Kong",
  IN: "India",
  CA: "Canada",
  BR: "Brazil",
  IE: "Ireland",
  SE: "Sweden",
  FI: "Finland",
  CH: "Switzerland",
  TW: "Taiwan",
  MY: "Malaysia",
  LAN: "Local Network",
  LOCAL: "Local Device",
};

function prettifyUnknownExe(rawName: string): string {
  const leaf = rawName.split(/[\\/]/).pop() ?? rawName;
  const withoutExt = leaf.replace(/\.(exe|bin|com|bat|cmd|service)$/i, "");
  const cleaned = withoutExt.replace(/[_.-]+/g, " ").trim();
  if (!cleaned) return rawName || "Unknown Process";
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 3 && word === word.toUpperCase()) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function describeProcess(
  rawName: string,
  isProtected: boolean,
  lang: UiLanguage = "id"
): FriendlyProcessMeta {
  const trimmed = (rawName || "").trim();
  const normalized = (trimmed.split(/[\\/]/).pop() ?? trimmed).toLowerCase();

  if (normalized.startsWith("[sim]") || trimmed.toLowerCase().includes("[sim]")) {
    const rawSim = trimmed.replace(/^\[sim\]\s*/i, "");
    const cleanSim = rawSim ? prettifyUnknownExe(rawSim) : "";
    return {
      displayName:
        lang === "id"
          ? `Simulasi Aman (${cleanSim || "Updater Telemetry"})`
          : `Demo Threat Sim (${cleanSim || "Updater Telemetry"})`,
      rawName: trimmed,
      category: "simulation",
      roleLabel: lang === "id" ? "Latihan Simulasi Aman" : "Safe Demo Simulation",
      plainExplanation:
        lang === "id"
          ? "Ini bukan virus sungguhan. Proses latihan buatan NadiOS agar kamu bisa mencoba fitur deteksi ancaman dan blokir Firewall dengan aman."
          : "Safe synthetic test traffic generated by NadiOS so you can practice inspecting and blocking suspicious activity.",
    };
  }

  const known = KNOWN_BINARIES[normalized];
  if (known) {
    return {
      displayName: lang === "id" ? known.nameId : known.nameEn,
      rawName: trimmed,
      category: isProtected ? "windowsCore" : known.category,
      roleLabel: lang === "id" ? known.roleId : known.roleEn,
      plainExplanation: lang === "id" ? known.explainId : known.explainEn,
    };
  }

  const pretty = prettifyUnknownExe(trimmed);
  if (isProtected) {
    return {
      displayName: pretty,
      rawName: trimmed,
      category: "windowsCore",
      roleLabel: lang === "id" ? "Komponen Windows" : "Windows Component",
      plainExplanation:
        lang === "id"
          ? "Proses bawaan sistem operasi Windows yang dilindungi otomatis agar laptop tetap stabil."
          : "Protected Windows operating system process kept safe automatically.",
    };
  }

  return {
    displayName: pretty,
    rawName: trimmed,
    category: "userApp",
    roleLabel: lang === "id" ? "Aplikasi Aktif" : "Running App",
    plainExplanation:
      lang === "id"
        ? `Program ${trimmed || pretty} yang sedang berjalan di laptop kamu.`
        : `Program ${trimmed || pretty} currently running on your PC.`,
  };
}

export function friendlyCountryName(
  codeOrName: string | null | undefined,
  lang: UiLanguage = "id"
): string {
  if (!codeOrName) {
    return lang === "id" ? "Jaringan Lokal" : "Local Network";
  }
  const upper = codeOrName.trim().toUpperCase();
  const dict = lang === "id" ? COUNTRY_NAMES_ID : COUNTRY_NAMES_EN;
  if (dict[upper]) {
    return dict[upper];
  }
  if (lang === "id") {
    const matchEntry = Object.entries(COUNTRY_NAMES_EN).find(
      ([, enName]) => enName.toLowerCase() === codeOrName.trim().toLowerCase()
    );
    if (matchEntry && COUNTRY_NAMES_ID[matchEntry[0]]) {
      return COUNTRY_NAMES_ID[matchEntry[0]];
    }
  }
  return codeOrName;
}

export interface FriendlyProtocolMeta {
  shortLabel: string;
  friendlyLabel: string;
  explanation: string;
}

export function friendlyProtocolInfo(
  protocol: AppProtocol,
  lang: UiLanguage = "id"
): FriendlyProtocolMeta {
  switch (protocol) {
    case "https":
      return {
        shortLabel: "HTTPS",
        friendlyLabel: lang === "id" ? "Web Aman (HTTPS)" : "Secure Web (HTTPS)",
        explanation:
          lang === "id"
            ? "Jalur terenkripsi standar saat membuka situs web atau aplikasi modern."
            : "Encrypted standard connection used by modern websites and apps.",
      };
    case "quic":
      return {
        shortLabel: "QUIC",
        friendlyLabel: lang === "id" ? "Web Cepat (QUIC)" : "Fast Stream (QUIC)",
        explanation:
          lang === "id"
            ? "Jalur modern berkecepatan tinggi yang sering dipakai YouTube, Google, dan Cloudflare."
            : "High-speed encrypted UDP transport used by Google, YouTube, and Cloudflare.",
      };
    case "dns":
      return {
        shortLabel: "DNS",
        friendlyLabel: lang === "id" ? "Pencari Alamat (DNS)" : "Address Lookup (DNS)",
        explanation:
          lang === "id"
            ? "Menerjemahkan nama situs (seperti google.com) menjadi alamat server tujuan."
            : "Translates website names into server IP addresses.",
      };
    case "http":
      return {
        shortLabel: "HTTP",
        friendlyLabel: lang === "id" ? "Web Terbuka (HTTP)" : "Unencrypted Web (HTTP)",
        explanation:
          lang === "id"
            ? "Koneksi situs lama tanpa gembok enkripsi HTTPS."
            : "Plain web traffic without HTTPS encryption.",
      };
    case "ssh":
      return {
        shortLabel: "SSH",
        friendlyLabel: lang === "id" ? "Kendali Server (SSH)" : "Remote Shell (SSH)",
        explanation:
          lang === "id"
            ? "Koneksi administrasi jarak jauh terenkripsi ke server."
            : "Encrypted remote administration session to a server.",
      };
    case "ntp":
      return {
        shortLabel: "NTP",
        friendlyLabel: lang === "id" ? "Sinkronisasi Jam" : "Clock Sync (NTP)",
        explanation:
          lang === "id"
            ? "Menyesuaikan jam otomatis Windows dengan waktu internet."
            : "Synchronizes your system clock with internet time servers.",
      };
    case "rawTcp":
      return {
        shortLabel: "TCP Khusus",
        friendlyLabel: lang === "id" ? "Jalur Khusus (TCP)" : "Custom Port (TCP)",
        explanation:
          lang === "id"
            ? "Koneksi langsung di luar port web biasa (dipakai game, aplikasi khusus, atau perlu dicek jika asing)."
            : "Direct TCP connection on a non-web port (games, custom apps, or worth checking if unfamiliar).",
      };
    case "rawUdp":
      return {
        shortLabel: "UDP Khusus",
        friendlyLabel: lang === "id" ? "Jalur Suara/Game (UDP)" : "Direct Stream (UDP)",
        explanation:
          lang === "id"
            ? "Jalur langsung cepat yang biasa dipakai panggilan suara, video, atau game online."
            : "Fast direct UDP packets commonly used for voice calls, video, or online games.",
      };
  }
}

export function formatHumanFlowStory(
  flow: {
    processName: string;
    domainOrIp: string;
    countryCode: string;
    countryName: string;
    bytesUpPerSec: number;
    bytesDownPerSec: number;
    isFlagged?: boolean;
  },
  captureMode: CaptureMode,
  lang: UiLanguage = "id"
): string {
  const proc = describeProcess(flow.processName, false, lang);
  const country = friendlyCountryName(
    flow.countryCode || flow.countryName,
    lang
  );
  const totalRate = flow.bytesUpPerSec + flow.bytesDownPerSec;
  const hostPart = flow.domainOrIp ? ` (${flow.domainOrIp})` : "";

  if (totalRate > 0) {
    const isSendingMostly = flow.bytesUpPerSec > flow.bytesDownPerSec * 1.25;
    const rateText = formatBytesPerSec(totalRate);
    if (lang === "id") {
      return isSendingMostly
        ? `${proc.displayName} mengirim ${rateText} ke server ${country}${hostPart}`
        : `${proc.displayName} mengunduh ${rateText} dari server ${country}${hostPart}`;
    }
    return isSendingMostly
      ? `${proc.displayName} is sending ${rateText} to ${country}${hostPart}`
      : `${proc.displayName} is downloading ${rateText} from ${country}${hostPart}`;
  }

  if (captureMode === "socketTableOnly") {
    return lang === "id"
      ? `${proc.displayName} sedang terhubung ke server ${country}${hostPart}`
      : `${proc.displayName} is connected to ${country}${hostPart}`;
  }

  return lang === "id"
    ? `${proc.displayName} siaga terhubung ke ${country}${hostPart}`
    : `${proc.displayName} has an open standby link to ${country}${hostPart}`;
}

export function formatProcessActivitySummary(
  proc: ProcessSummary,
  captureMode: CaptureMode,
  lang: UiLanguage = "id"
): string {
  if (proc.isQuarantined) {
    return lang === "id"
      ? "Akses internet aplikasi ini sedang diblokir oleh Firewall NadiOS"
      : "Internet access is currently blocked by NadiOS Firewall";
  }

  const totalRate = proc.netUpBytesPerSec + proc.netDownBytesPerSec;
  const hasPublicCountry =
    Boolean(proc.primaryCountry) && proc.primaryCountry !== "LAN";
  const country = hasPublicCountry
    ? friendlyCountryName(proc.primaryCountry, lang)
    : null;

  if (totalRate > 0) {
    const isUploading = proc.netUpBytesPerSec > proc.netDownBytesPerSec * 1.25;
    const rateStr = formatBytesPerSec(totalRate);
    const dest = proc.primaryDomain
      ? country
        ? `${proc.primaryDomain} (${country})`
        : proc.primaryDomain
      : country ?? (lang === "id" ? "jaringan lokal" : "local network");

    if (lang === "id") {
      return isUploading
        ? `Mengirim ${rateStr} ke ${dest}`
        : `Mengunduh ${rateStr} dari ${dest}`;
    }
    return isUploading
      ? `Sending ${rateStr} to ${dest}`
      : `Downloading ${rateStr} from ${dest}`;
  }

  if (proc.activeSockets > 0) {
    if (country) {
      if (captureMode === "socketTableOnly") {
        return lang === "id"
          ? `Terhubung ke ${country} (${proc.activeSockets} jalur aktif)`
          : `Connected to ${country} (${proc.activeSockets} active links)`;
      }
      return lang === "id"
        ? `Siaga ke ${proc.primaryDomain ?? country} (${proc.activeSockets} jalur)`
        : `Standby link to ${proc.primaryDomain ?? country} (${proc.activeSockets} sockets)`;
    }
    return lang === "id"
      ? `Komunikasi lokal internal (${proc.activeSockets} jalur)`
      : `Local internal communication (${proc.activeSockets} links)`;
  }

  return lang === "id"
    ? "Tidak sedang memakai internet"
    : "Not using the internet right now";
}

export interface FriendlyAlertExplanation {
  headline: string;
  whyFlagged: string;
  recommendation: string;
  severityLabel: string;
}

export function friendlyAlertCopy(
  alert: AnomalyAlert,
  lang: UiLanguage = "id"
): FriendlyAlertExplanation {
  const proc = describeProcess(alert.processName, false, lang);
  const country = alert.countryCode
    ? friendlyCountryName(alert.countryCode, lang)
    : lang === "id"
      ? "server luar"
      : "external server";

  const severityLabel =
    alert.severity === "critical"
      ? lang === "id"
        ? "Perlu Dicek Segera"
        : "Check Immediately"
      : alert.severity === "high"
        ? lang === "id"
          ? "Waspada"
          : "High Priority"
        : lang === "id"
          ? "Info"
          : "Notice";

  switch (alert.kind) {
    case "idleExfiltration":
      return {
        headline:
          lang === "id"
            ? `${proc.displayName} mengirim data besar saat laptop ditinggal`
            : `${proc.displayName} sent heavy data while PC was idle`,
        whyFlagged:
          lang === "id"
            ? `Mouse dan keyboard tidak disentuh selama beberapa menit, tetapi program ini aktif mengirim data keluar ke ${country}.`
            : `Your mouse and keyboard were idle, yet this app actively uploaded data to ${country}.`,
        recommendation:
          lang === "id"
            ? "Jika kamu tidak sedang mengunggah file atau mencadangkan data, klik Blokir Internet untuk memutus koneksinya."
            : "If you are not running a backup or upload, click Block Internet to cut its connection.",
        severityLabel,
      };
    case "uncommonPort":
      return {
        headline:
          lang === "id"
            ? `${proc.displayName} memakai jalur port tidak lazim ke ${country}`
            : `${proc.displayName} opened an unusual port to ${country}`,
        whyFlagged:
          lang === "id"
            ? `Program menghubungi port ${alert.remotePort ?? "khusus"} di luar jalur web normal (HTTPS/443).`
            : `Connected to remote port ${alert.remotePort ?? "custom"} outside standard web ports.`,
        recommendation:
          lang === "id"
            ? "Periksa detail aplikasinya. Jika bukan game atau alat kerja yang kamu kenal, blokir internetnya."
            : "Inspect the app details. If it is not a familiar game or work tool, block its internet access.",
        severityLabel,
      };
    case "cpuSpike":
      return {
        headline:
          lang === "id"
            ? `${proc.displayName} menguras tenaga prosesor (CPU) terus-menerus`
            : `${proc.displayName} is sustaining heavy CPU load`,
        whyFlagged:
          lang === "id"
            ? "Pemakaian CPU tinggi secara beruntun dapat membuat laptop cepat panas dan terasa ngelag."
            : "Continuous high CPU usage can cause fan noise, heat, and system stutter.",
        recommendation:
          lang === "id"
            ? "Jika aplikasi ini macet dan tidak sedang dipakai kerja berat, kamu bisa menghentikannya."
            : "If the app is frozen or unexpected, you can safely stop it from the details panel.",
        severityLabel,
      };
    case "memorySurge":
      return {
        headline:
          lang === "id"
            ? `${proc.displayName} memakai memori RAM sangat besar`
            : `${proc.displayName} is consuming unusually high RAM`,
        whyFlagged:
          lang === "id"
            ? "Lonjakan pemakaian RAM berisiko membuat aplikasi lain melambat atau tertutup paksa."
            : "Rapid memory growth may slow down or freeze other open applications.",
        recommendation:
          lang === "id"
            ? "Simpan pekerjaanmu terlebih dahulu, lalu tutup atau mulai ulang aplikasi tersebut bila perlu."
            : "Save any open work first, then restart or close the application if needed.",
        severityLabel,
      };
  }
}

export function buildTopHumanHeadline(
  flows: ConnectionFlow[],
  alerts: AnomalyAlert[],
  captureMode: CaptureMode,
  lang: UiLanguage = "id"
): string {
  if (alerts.length > 0) {
    return friendlyAlertCopy(alerts[0], lang).headline;
  }

  const publicFlows = flows.filter((f) => !f.isPrivate);
  if (publicFlows.length === 0) {
    return lang === "id"
      ? "Tenang: Belum ada aplikasi yang mengirim data ke luar jaringan lokal saat ini."
      : "All quiet: No apps are sending traffic outside your local network right now.";
  }

  const top = [...publicFlows].sort(
    (a, b) =>
      b.bytesUpPerSec +
      b.bytesDownPerSec -
      (a.bytesUpPerSec + a.bytesDownPerSec)
  )[0];

  return formatHumanFlowStory(
    {
      processName: top.processName,
      domainOrIp: top.domain ?? top.remoteAddr,
      countryCode: top.countryCode,
      countryName: top.countryName,
      bytesUpPerSec: top.bytesUpPerSec,
      bytesDownPerSec: top.bytesDownPerSec,
      isFlagged: top.isFlagged,
    },
    captureMode,
    lang
  );
}
