import {
  ArrowsOutSimple,
  Cpu,
  Eye,
  EyeSlash,
  GlobeHemisphereEast,
  Lightning,
  ListBullets,
  LockKey,
  Question,
  ShieldCheck,
  ShieldWarning,
  SlidersHorizontal,
  SquaresFour,
} from "@phosphor-icons/react";
import type { TelemetrySnapshot } from "../types/telemetry";
import {
  formatBytesPerSec,
  formatDurationCompact,
  formatGigabytes,
} from "../utils/formatters";
import type {
  DetailMode,
  UiLanguage,
  WorkspaceView,
} from "../utils/friendlyLabels";

interface TopTelemetryBarProps {
  snapshot: TelemetrySnapshot;
  mode: "live" | "rewind";
  onToggleMask: () => void;
  onToggleSimulation: () => void;
  onElevate: () => void;
  onOpenQuarantineTab: () => void;
  lang?: UiLanguage;
  onToggleLang?: () => void;
  detailMode?: DetailMode;
  onToggleDetailMode?: () => void;
  workspaceView?: WorkspaceView;
  onChangeWorkspaceView?: (view: WorkspaceView) => void;
  onOpenGuide?: () => void;
}

export function TopTelemetryBar({
  snapshot,
  mode,
  onToggleMask,
  onToggleSimulation,
  onElevate,
  onOpenQuarantineTab,
  lang = "id",
  onToggleLang,
  detailMode = "simple",
  onToggleDetailMode,
  workspaceView = "overview",
  onChangeWorkspaceView,
  onOpenGuide,
}: TopTelemetryBarProps) {
  const isElevated = snapshot.privilegeTier === "elevated";
  const ramUsed = formatGigabytes(snapshot.memoryUsedBytes);
  const ramTotal = formatGigabytes(snapshot.memoryTotalBytes);
  const quarantineCount = snapshot.quarantines.length;
  const alertCount = snapshot.alerts.length;
  const totalNet =
    snapshot.totalNetUpBytesPerSec + snapshot.totalNetDownBytesPerSec;

  const navItems: {
    id: WorkspaceView;
    labelId: string;
    labelEn: string;
    icon: typeof SquaresFour;
  }[] = [
    {
      id: "overview",
      labelId: "Ringkasan",
      labelEn: "Overview",
      icon: SquaresFour,
    },
    {
      id: "radar",
      labelId: "Peta",
      labelEn: "Map",
      icon: GlobeHemisphereEast,
    },
    {
      id: "apps",
      labelId: "Aplikasi",
      labelEn: "Apps",
      icon: ListBullets,
    },
  ];

  return (
    <header className="h-[48px] shrink-0 surface-panel border-b border-white/[0.08] px-3 flex items-center justify-between gap-2 select-none overflow-hidden">
      {/* Brand + Workspace View Switcher + Health Pill */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-label="NadiOS Monogram"
            className="shrink-0"
          >
            <rect
              x="1.5"
              y="1.5"
              width="21"
              height="21"
              rx="4"
              fill="#09090b"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.2"
            />
            <path
              d="M6.5 17.5V6.5L17.5 17.5V6.5"
              stroke="#f4f4f5"
              strokeWidth="2.1"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <path
              d="M3.5 12H8.5L10.5 8.2L13.2 15.8L15.2 12H20.5"
              stroke="#06b6d4"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[13px] font-semibold tracking-tight text-[#f4f4f5] whitespace-nowrap">
            NadiOS
          </span>
        </div>

        {/* Workspace Switcher */}
        {onChangeWorkspaceView && (
          <nav
            aria-label={
              lang === "id" ? "Mode tampilan utama" : "Primary workspace view"
            }
            className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-md bg-[#09090b] border border-white/[0.08]"
          >
            {navItems.map((item) => {
              const IconComp = item.icon;
              const active = workspaceView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeWorkspaceView(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors active:scale-[0.98] ${
                    active
                      ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.14]"
                      : "text-[#94a3b8] hover:text-[#f4f4f5] border border-transparent"
                  }`}
                >
                  <IconComp
                    size={13}
                    weight="regular"
                    className={active ? "text-[#06b6d4]" : "text-[#7c8ca1]"}
                  />
                  <span>{lang === "id" ? item.labelId : item.labelEn}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Instant Human Health Pill */}
        {mode === "rewind" ? (
          <span
            className="hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/45"
            title={
              lang === "id"
                ? "Sedang melihat rekaman masa lalu"
                : "Viewing past recorded state"
            }
          >
            <span className="metric-mono">
              {lang === "id" ? "Rekaman Lalu" : "Rewind View"}
            </span>
          </span>
        ) : alertCount > 0 ? (
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45">
            <ShieldWarning size={13} weight="regular" />
            <span className="metric-mono">
              {lang === "id"
                ? `${alertCount} Perlu Dicek`
                : `${alertCount} Needs Review`}
            </span>
          </span>
        ) : (
          <span
            className="hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/40"
            title={
              lang === "id"
                ? "Pemantauan langsung berjalan setiap 1 detik tanpa aktivitas mencurigakan"
                : "Real-time monitoring active every second with zero suspicious alerts"
            }
          >
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#06b6d4] live-pulse-dot"
              aria-hidden="true"
            />
            <span>{lang === "id" ? "Aman & Aktif" : "Safe & Live"}</span>
          </span>
        )}

        {!isElevated && (
          <button
            type="button"
            onClick={onElevate}
            title={
              lang === "id"
                ? "Mode Standar aktif. Klik untuk membuka ulang sebagai Administrator agar kecepatan KB/s tiap aplikasi, nama situs, dan Firewall aktif penuh."
                : "Standard Mode active. Relaunch as Administrator to unlock per-app KB/s speed meters, full domain names, and Firewall blocking."
            }
            className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors"
          >
            <ArrowsOutSimple size={12} weight="regular" />
            <span>{lang === "id" ? "Mode Admin" : "Admin Mode"}</span>
          </button>
        )}

        {isElevated && detailMode === "technical" && (
          <span
            className="hidden 2xl:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] metric-mono bg-[#161b22] text-[#94a3b8] border border-white/[0.10] whitespace-nowrap"
            title="Elevated Winsock2 raw packet capture active"
          >
            <ShieldCheck size={12} weight="regular" className="text-[#06b6d4]" />
            <span>ADMIN PACKET</span>
          </span>
        )}
      </div>

      {/* Friendly System Gauges (Shown from xl 1280px+ so 1024px never collides) */}
      <div className="hidden xl:flex items-center gap-2.5 text-[11px] text-[#94a3b8] min-w-0 overflow-hidden">
        <div
          className="flex items-center gap-1.5 whitespace-nowrap"
          title={
            lang === "id"
              ? "Total pemakaian prosesor (CPU) laptop saat ini"
              : "Total PC processor (CPU) load right now"
          }
        >
          <span className="text-[#7c8ca1]">CPU</span>
          <span className="metric-mono text-[#f4f4f5] font-medium w-[42px] text-right">
            {snapshot.systemCpuPercent.toFixed(1)}%
          </span>
        </div>

        <span className="h-3 w-px bg-white/[0.08] shrink-0" aria-hidden="true" />

        <div
          className="flex items-center gap-1.5 whitespace-nowrap"
          title={
            lang === "id"
              ? "Memori RAM yang sedang terpakai dari total kapasitas laptop"
              : "Used system RAM out of total installed memory"
          }
        >
          <span className="text-[#7c8ca1]">RAM</span>
          <span className="metric-mono text-[#f4f4f5] font-medium">
            {ramUsed}/{ramTotal} GB
          </span>
        </div>

        <span className="h-3 w-px bg-white/[0.08] shrink-0" aria-hidden="true" />

        <div
          className="flex items-center gap-1.5 whitespace-nowrap"
          title={
            lang === "id"
              ? "Total lalu lintas internet masuk dan keluar saat ini"
              : "Combined active download and upload throughput"
          }
        >
          <span className="text-[#7c8ca1]">Internet</span>
          <span className="metric-mono text-[#06b6d4] font-medium">
            {totalNet > 0
              ? formatBytesPerSec(totalNet)
              : snapshot.captureMode === "socketTableOnly"
                ? `${snapshot.flows.filter((f) => !f.isPrivate).length} ${
                    lang === "id" ? "koneksi" : "links"
                  }`
                : "0 B/s"}
          </span>
        </div>

        {detailMode === "technical" && (
          <>
            <span
              className="hidden 2xl:inline-block h-3 w-px bg-white/[0.08] shrink-0"
              aria-hidden="true"
            />
            <div
              className="hidden 2xl:flex items-center gap-1.5 whitespace-nowrap"
              title={
                lang === "id"
                  ? "Durasi mouse & keyboard tidak disentuh (dipakai detektor pencurian data saat laptop ditinggal)"
                  : "Keyboard & mouse idle duration used by idle exfiltration detector"
              }
            >
              <span className="text-[#7c8ca1]">Diam</span>
              <span
                className={`metric-mono ${
                  snapshot.userIdleSeconds >= 180
                    ? "text-[#f59e0b]"
                    : "text-[#f4f4f5]"
                }`}
              >
                {formatDurationCompact(snapshot.userIdleSeconds)}
              </span>
            </div>
          </>
        )}

        <div
          className="hidden 2xl:flex items-center gap-1 h-6 px-2 rounded-md bg-[#09090b] border border-white/[0.08] text-[10px] whitespace-nowrap"
          title={
            lang === "id"
              ? "Beban CPU yang dipakai aplikasi NadiOS sendiri (sangat ringan & hemat baterai)"
              : "NadiOS's own tiny CPU footprint"
          }
        >
          <Cpu size={12} weight="regular" className="text-[#06b6d4]" />
          <span className="text-[#7c8ca1]">
            {lang === "id" ? "Beban App" : "App CPU"}
          </span>
          <span className="metric-mono text-[#06b6d4]">
            {snapshot.nadiosCpuPercent.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Right Friendly Action Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleMask}
          aria-pressed={snapshot.privacyMaskEnabled}
          title={
            lang === "id"
              ? "Sembunyikan angka alamat IP rumahmu agar aman saat rekam layar atau screenshot"
              : "Mask your IP addresses so screenshots and livestreams stay private"
          }
          className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
            snapshot.privacyMaskEnabled
              ? "bg-[#06b6d4]/14 border-[#06b6d4]/45 text-[#06b6d4]"
              : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          {snapshot.privacyMaskEnabled ? (
            <EyeSlash size={13} weight="regular" />
          ) : (
            <Eye size={13} weight="regular" />
          )}
          <span className="hidden md:inline">
            {lang === "id" ? "Samarkan IP" : "Hide IP"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSimulation}
          aria-pressed={snapshot.simulationActive}
          title={
            lang === "id"
              ? "Simulasi aman 100%: buat contoh ancaman palsu untuk mencoba fitur deteksi & blokir NadiOS"
              : "100% safe demo: inject a fake threat to test NadiOS alerts, map arcs, and firewall blocking"
          }
          className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
            snapshot.simulationActive
              ? "bg-[#f43f5e]/15 border-[#f43f5e]/50 text-[#f43f5e]"
              : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <Lightning size={13} weight="regular" />
          <span>
            {snapshot.simulationActive
              ? lang === "id"
                ? "Stop Simulasi"
                : "Stop Demo"
              : lang === "id"
                ? "Simulasi Aman"
                : "Safe Demo"}
          </span>
        </button>

        {(quarantineCount > 0 || workspaceView === "radar") && (
          <button
            type="button"
            onClick={onOpenQuarantineTab}
            title={
              lang === "id"
                ? "Lihat dan buka kembali aplikasi yang internetnya sedang diblokir oleh NadiOS"
                : "View and unblock apps currently restricted in Windows Firewall"
            }
            className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
              quarantineCount > 0
                ? "bg-[#f43f5e]/15 border-[#f43f5e]/50 text-[#f43f5e]"
                : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
            }`}
          >
            <LockKey size={13} weight="regular" />
            <span className="metric-mono">
              {lang === "id"
                ? `Blokir (${quarantineCount})`
                : `Blocked (${quarantineCount})`}
            </span>
          </button>
        )}

        {onToggleDetailMode && (
          <button
            type="button"
            onClick={onToggleDetailMode}
            aria-pressed={detailMode === "technical"}
            title={
              lang === "id"
                ? "Ganti antara tampilan Ringkas (ramah pemula) atau Teknis (tampilkan PID, port, dan kuota detail)"
                : "Switch between Simple mode (clean overview) and Pro mode (show PIDs, ports, and protocol details)"
            }
            className={`h-7 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
              detailMode === "technical"
                ? "bg-[#06b6d4]/14 border-[#06b6d4]/45 text-[#06b6d4]"
                : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
            }`}
          >
            <SlidersHorizontal size={13} weight="regular" />
            <span className="hidden lg:inline">
              {detailMode === "technical"
                ? lang === "id"
                  ? "Teknis"
                  : "Pro"
                : lang === "id"
                  ? "Ringkas"
                  : "Simple"}
            </span>
          </button>
        )}

        {onToggleLang && (
          <button
            type="button"
            onClick={onToggleLang}
            title={
              lang === "id"
                ? "Switch interface language to English"
                : "Ganti bahasa antarmuka ke Bahasa Indonesia"
            }
            className="h-7 px-2 rounded-md bg-[#09090b] border border-white/[0.12] text-[11px] metric-mono font-medium text-[#f4f4f5] hover:border-[#06b6d4]/50 cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            {lang === "id" ? "ID" : "EN"}
          </button>
        )}

        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label={lang === "id" ? "Buka panduan cepat" : "Open quick guide"}
            title={
              lang === "id"
                ? "Buka panduan cara pakai NadiOS & kamus istilah (?)"
                : "Open 30-second NadiOS guide & plain glossary (?)"
            }
            className="h-7 px-2 rounded-md bg-[#161b22] border border-white/[0.12] text-[#06b6d4] hover:border-[#06b6d4]/55 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            <Question size={14} weight="regular" />
            <span className="hidden lg:inline text-[#f4f4f5]">
              {lang === "id" ? "Panduan" : "Guide"}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
