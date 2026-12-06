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
  ShieldWarning,
  SlidersHorizontal,
  SquaresFour,
  Sun,
} from "@phosphor-icons/react";
import type { TelemetrySnapshot } from "../types/telemetry";
import type {
  DetailMode,
  UiLanguage,
  UiTheme,
  WorkspaceView,
} from "../utils/friendlyLabels";
import { BrandMark } from "./BrandMark";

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
  theme = "dark",
  onToggleTheme,
}: TopTelemetryBarProps) {
  const isElevated = snapshot.privilegeTier === "elevated";
  const quarantineCount = snapshot.quarantines.length;
  const alertCount = snapshot.alerts.length;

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
      <div className="h-[58px] px-3 sm:px-4 lg:px-5 max-w-[1520px] w-full mx-auto flex items-center justify-between gap-2 lg:gap-4">
        {/* Left: Brandkit Panel 3 Hardware Dock (White-Tile Mark + Solid Telemetry Pill + Self-CPU) */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandMark size={28} />
            <div className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-ink whitespace-nowrap">
                NadiOS
              </span>
              <span className="hidden 2xl:block text-[11px] text-muted-safe whitespace-nowrap">
                Every pulse. Every packet.
              </span>
            </div>
          </div>

          <span
            className="hidden md:block h-4 w-px bg-rule shrink-0"
            aria-hidden="true"
          />

          {/* Solid High-Impact Brandkit Status Pill + Self-CPU Readout (Panel 3 DNA) */}
          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            {mode === "rewind" ? (
              <span
                role="status"
                className="inline-flex items-center rounded-md px-2.5 h-6 text-[11px] font-semibold metric-mono whitespace-nowrap pill-solid-warn"
                title={
                  lang === "id"
                    ? "Sedang melihat rekaman masa lalu"
                    : "Viewing past recorded state"
                }
              >
                {lang === "id" ? "Rekaman Lalu" : "Rewind View"}
              </span>
            ) : alertCount > 0 ? (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-md px-2.5 h-6 text-[11px] font-semibold metric-mono whitespace-nowrap pill-solid-crimson"
              >
                <ShieldWarning size={13} weight="bold" />
                <span>
                  {lang === "id"
                    ? `${alertCount} Perlu Dicek`
                    : `${alertCount} Needs Review`}
                </span>
              </span>
            ) : (
              <span
                role="status"
                className="inline-flex items-center rounded-md px-2.5 h-6 text-[11px] font-semibold whitespace-nowrap pill-solid-cyan"
                title={
                  lang === "id"
                    ? "Pemantauan langsung berjalan setiap detik tanpa aktivitas mencurigakan"
                    : "Real-time monitoring active every second with zero suspicious alerts"
                }
              >
                {lang === "id" ? "Aman & Aktif" : "Safe & Live"}
              </span>
            )}

            <span
              className="hidden xl:inline-flex items-center h-6 px-2 rounded-md surface-subtle text-[11px] metric-mono text-body whitespace-nowrap"
              title={
                lang === "id"
                  ? "Beban CPU aplikasi NadiOS sendiri (sangat ringan)"
                  : "NadiOS own low-overhead CPU footprint"
              }
            >
              {snapshot.nadiosCpuPercent.toFixed(1)}% CPU
            </span>
          </div>

          {!isElevated && (
            <button
              type="button"
              onClick={onElevate}
              title={
                lang === "id"
                  ? "Mode Standar aktif. Klik untuk membuka ulang sebagai Administrator agar penghitung KB/s, nama situs lengkap, dan Firewall aktif penuh."
                  : "Standard Mode active. Relaunch as Administrator to unlock per-app KB/s speed meters, full domain names, and Firewall blocking."
              }
              className="hidden sm:inline-flex h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowsOutSimple size={13} weight="bold" />
              <span>{lang === "id" ? "Mode Admin" : "Admin Mode"}</span>
            </button>
          )}
        </div>

        {/* Center (Desktop >=1024px): Architectural Tab Rail with Crisp Signal Underline */}
        {onChangeWorkspaceView && (
          <nav
            aria-label={
              lang === "id" ? "Mode tampilan utama" : "Primary workspace view"
            }
            className="hidden lg:flex items-center h-full gap-1 shrink-0"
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
                  className={`relative h-full px-3 text-[13px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? "text-ink font-semibold"
                      : "text-body hover:text-ink font-medium"
                  }`}
                >
                  <IconComp
                    size={15}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-accent-safe" : "text-muted-safe"}
                  />
                  <span className="xl:hidden">
                    {lang === "id" ? item.shortId : item.shortEn}
                  </span>
                  <span className="hidden xl:inline">
                    {lang === "id" ? item.longId : item.longEn}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Safe Demo Trigger + Machined Preferences Rail */}
        <div className="flex items-center gap-2 shrink-0">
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
            className={`h-8 px-3 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              snapshot.simulationActive
                ? "pill-solid-crimson font-semibold"
                : "btn-secondary"
            }`}
          >
            <Lightning
              size={14}
              weight={snapshot.simulationActive ? "fill" : "regular"}
              className={
                snapshot.simulationActive ? "" : "text-accent-safe"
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
              className="h-8 px-2.5 rounded-lg text-[12px] pill-solid-crimson font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90"
            >
              <LockKey size={14} weight="bold" />
              <span className="metric-mono">
                {lang === "id"
                  ? `Blokir (${quarantineCount})`
                  : `Blocked (${quarantineCount})`}
              </span>
            </button>
          )}

          {/* Unified Secondary Controls Strip */}
          <div className="flex items-center gap-0.5 pl-2 border-l border-hairline">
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
              className={`h-8 px-2 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                snapshot.privacyMaskEnabled
                  ? "badge-accent"
                  : "text-body hover:text-ink hover:bg-well"
              }`}
            >
              {snapshot.privacyMaskEnabled ? (
                <EyeSlash size={15} weight="regular" />
              ) : (
                <Eye size={15} weight="regular" />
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
                    ? "Ganti antara tampilan Ringkas (ramah pemula) atau Teknis (tabel PID, port, dan kuota detail)"
                    : "Switch between Simple mode (clean overview) and Pro mode (table with PIDs, ports, and quotas)"
                }
                className={`h-8 px-2 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  detailMode === "technical"
                    ? "badge-accent"
                    : "text-body hover:text-ink hover:bg-well"
                }`}
              >
                <SlidersHorizontal size={14} weight="regular" />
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
                className="h-8 w-8 rounded-lg text-body hover:text-ink hover:bg-well inline-flex items-center justify-center cursor-pointer transition-colors"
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
                className="h-8 px-2 rounded-lg text-[12px] metric-mono font-semibold text-body hover:text-ink hover:bg-well cursor-pointer transition-colors whitespace-nowrap"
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
                className="h-8 px-2 rounded-lg text-[12px] font-medium text-accent-safe hover:text-ink hover:bg-well inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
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

      {/* Explicit Compact Workspace Switcher (<1024px: Win11 Half-Snap, Tablet, Mobile) */}
      {onChangeWorkspaceView && (
        <nav
          aria-label={
            lang === "id"
              ? "Mode tampilan layar ringkas"
              : "Compact workspace switcher"
          }
          className="lg:hidden border-t border-hairline px-3"
        >
          <div className="grid grid-cols-3">
            {navItems.map((item) => {
              const IconComp = item.icon;
              const active = workspaceView === item.id;
              return (
                <button
                  key={`compact-${item.id}`}
                  type="button"
                  onClick={() => onChangeWorkspaceView(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative h-9 px-2 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
                    active
                      ? "text-ink font-semibold"
                      : "text-body hover:text-ink font-medium"
                  }`}
                >
                  <IconComp
                    size={14}
                    weight={active ? "fill" : "regular"}
                    className={
                      active
                        ? "text-accent-safe shrink-0"
                        : "text-muted-safe shrink-0"
                    }
                  />
                  <span className="truncate">
                    {lang === "id" ? item.shortId : item.shortEn}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-3 right-3 h-[2px] bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
