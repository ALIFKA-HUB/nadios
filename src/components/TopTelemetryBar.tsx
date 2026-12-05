import {
  ArrowsOutSimple,
  Eye,
  EyeSlash,
  GlobeHemisphereEast,
  Lightning,
  ListBullets,
  LockKey,
  Moon,
  Question,
  ShieldCheck,
  ShieldWarning,
  SlidersHorizontal,
  SquaresFour,
  Sun,
} from "@phosphor-icons/react";
import type { TelemetrySnapshot } from "../types/telemetry";
import { formatBytesPerSec } from "../utils/formatters";
import type {
  DetailMode,
  UiLanguage,
  UiTheme,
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
  theme?: UiTheme;
  onToggleTheme?: () => void;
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
  theme = "light",
  onToggleTheme,
}: TopTelemetryBarProps) {
  const isElevated = snapshot.privilegeTier === "elevated";
  const quarantineCount = snapshot.quarantines.length;
  const alertCount = snapshot.alerts.length;
  const totalNet =
    snapshot.totalNetUpBytesPerSec + snapshot.totalNetDownBytesPerSec;

  const navItems: {
    id: WorkspaceView;
    shortId: string;
    longId: string;
    shortEn: string;
    longEn: string;
    icon: typeof SquaresFour;
  }[] = [
    {
      id: "overview",
      shortId: "Ringkasan",
      longId: "Ringkasan",
      shortEn: "Overview",
      longEn: "Overview",
      icon: SquaresFour,
    },
    {
      id: "radar",
      shortId: "Peta",
      longId: "Peta Koneksi",
      shortEn: "Map",
      longEn: "Live Map",
      icon: GlobeHemisphereEast,
    },
    {
      id: "apps",
      shortId: "Aplikasi",
      longId: "Daftar Aplikasi",
      shortEn: "Apps",
      longEn: "Running Apps",
      icon: ListBullets,
    },
  ];

  return (
    <header className="shrink-0 surface-bar border-b select-none">
      <div className="h-[56px] lg:h-[60px] px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 lg:gap-3">
        {/* Left: Brand Identity + Friendly Health Status */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              aria-label="NadiOS Monogram"
              className="shrink-0"
            >
              <rect
                x="1"
                y="1"
                width="22"
                height="22"
                rx="6"
                fill="#0f172a"
                stroke="rgba(6, 182, 212, 0.45)"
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
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-ink whitespace-nowrap">
                NadiOS
              </span>
              <span className="hidden xl:block text-[11px] text-muted-safe whitespace-nowrap">
                {lang === "id"
                  ? "Keamanan & Internet Laptop"
                  : "PC Security & Network"}
              </span>
            </div>
          </div>

          {/* Friendly Live Status Pill */}
          {mode === "rewind" ? (
            <span
              className="hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium whitespace-nowrap badge-warn"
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
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1 text-[12px] font-semibold whitespace-nowrap badge-danger">
              <ShieldWarning size={14} weight="regular" />
              <span className="metric-mono">
                {lang === "id"
                  ? `${alertCount} Perlu Dicek`
                  : `${alertCount} Needs Review`}
              </span>
            </span>
          ) : (
            <span
              className="hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium whitespace-nowrap badge-accent"
              title={
                lang === "id"
                  ? "Pemantauan langsung berjalan setiap detik tanpa aktivitas mencurigakan"
                  : "Real-time monitoring active every second with zero suspicious alerts"
              }
            >
              <span
                className="w-2 h-2 rounded-full bg-[#06b6d4] live-pulse-dot"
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
                  ? "Mode Standar aktif. Klik untuk membuka ulang sebagai Administrator agar penghitung KB/s, nama situs lengkap, dan Firewall aktif penuh."
                  : "Standard Mode active. Relaunch as Administrator to unlock per-app KB/s speed meters, full domain names, and Firewall blocking."
              }
              className="hidden sm:inline-flex h-8 px-2.5 lg:px-3 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold items-center gap-1.5 whitespace-nowrap cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors"
            >
              <ArrowsOutSimple size={13} weight="regular" />
              <span>{lang === "id" ? "Mode Admin" : "Admin Mode"}</span>
            </button>
          )}

          {isElevated && detailMode === "technical" && (
            <span
              className="hidden 2xl:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] metric-mono badge-neutral whitespace-nowrap"
              title="Elevated Winsock2 raw packet capture active"
            >
              <ShieldCheck size={13} weight="regular" className="text-accent-safe" />
              <span>
                {totalNet > 0 ? formatBytesPerSec(totalNet) : "ADMIN"}
              </span>
            </span>
          )}
        </div>

        {/* Center (Desktop >=1024px): Spacious Segmented Workspace Navigation */}
        {onChangeWorkspaceView && (
          <nav
            aria-label={
              lang === "id" ? "Mode tampilan utama" : "Primary workspace view"
            }
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl surface-subtle shrink-0"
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
                  className={`h-8 px-2.5 xl:px-3 rounded-xl text-[12.5px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all active:scale-[0.98] ${
                    active
                      ? "surface-panel text-ink font-semibold"
                      : "text-body hover:text-ink font-medium border border-transparent"
                  }`}
                >
                  <IconComp
                    size={15}
                    weight="regular"
                    className={active ? "text-accent-safe" : "text-muted-safe"}
                  />
                  <span className="xl:hidden">
                    {lang === "id" ? item.shortId : item.shortEn}
                  </span>
                  <span className="hidden xl:inline">
                    {lang === "id" ? item.longId : item.longEn}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Calm Action Button + Unified Preferences Capsule */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSimulation}
            aria-pressed={snapshot.simulationActive}
            aria-label={
              snapshot.simulationActive
                ? lang === "id"
                  ? "Stop Simulasi"
                  : "Stop Demo"
                : lang === "id"
                  ? "Simulasi Aman"
                  : "Safe Demo"
            }
            title={
              lang === "id"
                ? "Simulasi aman 100%: buat contoh ancaman latihan untuk mencoba deteksi & blokir NadiOS"
                : "100% safe demo: inject a synthetic threat to test NadiOS alerts, map arcs, and firewall blocking"
            }
            className={`h-8 px-2.5 sm:px-3 rounded-xl text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
              snapshot.simulationActive ? "badge-danger font-semibold" : "btn-secondary"
            }`}
          >
            <Lightning
              size={14}
              weight="regular"
              className={
                snapshot.simulationActive ? "text-danger-safe" : "text-accent-safe"
              }
            />
            <span className="hidden sm:inline">
              {snapshot.simulationActive
                ? lang === "id"
                  ? "Stop Simulasi"
                  : "Stop Demo"
                : lang === "id"
                  ? "Simulasi Aman"
                  : "Safe Demo"}
            </span>
          </button>

          {quarantineCount > 0 && workspaceView === "radar" && (
            <button
              type="button"
              onClick={onOpenQuarantineTab}
              title={
                lang === "id"
                  ? "Lihat dan buka kembali aplikasi yang internetnya sedang diblokir oleh NadiOS"
                  : "View and unblock apps currently restricted in Windows Firewall"
              }
              className="h-8 px-2.5 rounded-xl text-[12px] badge-danger font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors"
            >
              <LockKey size={14} weight="regular" />
              <span className="metric-mono">
                {lang === "id"
                  ? `Blokir (${quarantineCount})`
                  : `Blocked (${quarantineCount})`}
              </span>
            </button>
          )}

          {/* Unified Secondary Utility Capsule */}
          <div className="h-8 sm:h-9 px-1 rounded-xl surface-subtle flex items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleMask}
              aria-pressed={snapshot.privacyMaskEnabled}
              aria-label={lang === "id" ? "Samarkan IP" : "Hide IP"}
              title={
                lang === "id"
                  ? "Samarkan IP: sembunyikan angka alamat IP rumahmu saat rekam layar atau screenshot"
                  : "Hide IP: mask your IP addresses so screenshots and livestreams stay private"
              }
              className={`h-7 px-1.5 sm:px-2 rounded-xl text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
                snapshot.privacyMaskEnabled
                  ? "badge-accent"
                  : "text-body hover:text-ink"
              }`}
            >
              {snapshot.privacyMaskEnabled ? (
                <EyeSlash size={14} weight="regular" />
              ) : (
                <Eye size={14} weight="regular" />
              )}
              <span className="hidden 2xl:inline">
                {lang === "id" ? "Samarkan IP" : "Hide IP"}
              </span>
            </button>

            {onToggleDetailMode && (
              <button
                type="button"
                onClick={onToggleDetailMode}
                aria-pressed={detailMode === "technical"}
                aria-label={
                  detailMode === "technical"
                    ? lang === "id"
                      ? "Mode Teknis aktif"
                      : "Pro mode active"
                    : lang === "id"
                      ? "Mode Ringkas aktif"
                      : "Simple mode active"
                }
                title={
                  lang === "id"
                    ? "Ganti antara tampilan Ringkas (kartu ramah pemula) atau Teknis (tabel PID, port, dan kuota detail)"
                    : "Switch between Simple mode (friendly cards) and Pro mode (table with PIDs, ports, and quotas)"
                }
                className={`h-7 px-1.5 sm:px-2 xl:px-2.5 rounded-xl text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
                  detailMode === "technical"
                    ? "badge-accent"
                    : "text-body hover:text-ink"
                }`}
              >
                <SlidersHorizontal size={13} weight="regular" />
                <span className="hidden xl:inline">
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

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  theme === "light"
                    ? lang === "id"
                      ? "Aktifkan mode gelap"
                      : "Switch to dark mode"
                    : lang === "id"
                      ? "Aktifkan mode terang"
                      : "Switch to light mode"
                }
                title={
                  theme === "light"
                    ? lang === "id"
                      ? "Ganti ke tampilan Gelap"
                      : "Switch to Dark theme"
                    : lang === "id"
                      ? "Ganti ke tampilan Terang"
                      : "Switch to Light theme"
                }
                className="h-7 w-7 rounded-xl text-body hover:text-ink inline-flex items-center justify-center cursor-pointer active:scale-[0.98] transition-colors"
              >
                {theme === "light" ? (
                  <Moon size={15} weight="regular" />
                ) : (
                  <Sun size={15} weight="regular" />
                )}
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
                className="h-7 px-1.5 sm:px-2 rounded-xl text-[11.5px] metric-mono font-semibold text-body hover:text-ink cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap"
              >
                {lang === "id" ? "ID" : "EN"}
              </button>
            )}

            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                aria-label={
                  lang === "id" ? "Buka panduan cepat" : "Open quick guide"
                }
                title={
                  lang === "id"
                    ? "Panduan 30 detik & kamus istilah (?)"
                    : "30-second guide & plain glossary (?)"
                }
                className="h-7 px-1.5 sm:px-2 rounded-xl text-[11.5px] font-medium text-accent-safe hover:text-ink inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap"
              >
                <Question size={15} weight="regular" />
                <span className="hidden xl:inline">
                  {lang === "id" ? "Panduan" : "Guide"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Compact/Mobile Workspace Switcher (<1024px: Win11 Half-Snap, Tablet, Mobile) */}
      {onChangeWorkspaceView && (
        <nav
          aria-label={
            lang === "id"
              ? "Mode tampilan layar ringkas"
              : "Compact workspace switcher"
          }
          className="lg:hidden border-t border-hairline px-3 py-1.5"
        >
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl surface-subtle">
            {navItems.map((item) => {
              const IconComp = item.icon;
              const active = workspaceView === item.id;
              return (
                <button
                  key={`compact-${item.id}`}
                  type="button"
                  onClick={() => onChangeWorkspaceView(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`h-8 px-2 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-all active:scale-[0.98] ${
                    active
                      ? "surface-panel text-ink font-semibold"
                      : "text-body hover:text-ink font-medium"
                  }`}
                >
                  <IconComp
                    size={14}
                    weight="regular"
                    className={
                      active
                        ? "text-accent-safe shrink-0"
                        : "text-muted-safe shrink-0"
                    }
                  />
                  <span className="truncate">
                    {lang === "id" ? item.shortId : item.shortEn}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
