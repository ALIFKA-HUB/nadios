import {
  ArrowsOutSimple,
  MagnifyingGlass,
  Pulse,
  ShieldCheck,
  ShieldSlash,
  WarningOctagon,
} from "@phosphor-icons/react";
import type { AnomalyAlert, ProtocolShare } from "../types/telemetry";
import {
  describeProcess,
  friendlyAlertCopy,
  friendlyProtocolInfo,
  type DetailMode,
  type UiLanguage,
  type UiTheme,
} from "../utils/friendlyLabels";
import { HairlineSeismograph } from "./HairlineSeismograph";

interface ProtocolAnomalyPanelProps {
  protocolTotals: ProtocolShare[];
  alerts: AnomalyAlert[];
  onInspectPid: (pid: number) => void;
  onQuarantine: (exePath: string, processName: string) => void;
  isElevated?: boolean;
  onElevate?: () => void;
  lang?: UiLanguage;
  detailMode?: DetailMode;
  theme?: UiTheme;
  embedded?: boolean;
  compactSeismograph?: boolean;
}

const PROTOCOL_BAR_COLORS_DARK: Record<string, string> = {
  https: "#06b6d4",
  quic: "#22d3ee",
  dns: "#94a3b8",
  http: "#f59e0b",
  ssh: "#0891b2",
  ntp: "#cbd5e1",
  rawTcp: "#f43f5e",
  rawUdp: "#fb7185",
};

const PROTOCOL_BAR_COLORS_LIGHT: Record<string, string> = {
  https: "#0891b2",
  quic: "#06b6d4",
  dns: "#475569",
  http: "#d97706",
  ssh: "#0e7490",
  ntp: "#334155",
  rawTcp: "#e11d48",
  rawUdp: "#be123c",
};

export function ProtocolAnomalyPanel({
  protocolTotals,
  alerts,
  onInspectPid,
  onQuarantine,
  isElevated = true,
  onElevate,
  lang = "id",
  detailMode = "simple",
  theme = "dark",
  embedded = false,
  compactSeismograph = true,
}: ProtocolAnomalyPanelProps) {
  const barPalette =
    theme === "light" ? PROTOCOL_BAR_COLORS_LIGHT : PROTOCOL_BAR_COLORS_DARK;
  const fallbackBarColor = theme === "light" ? "#475569" : "#94a3b8";
  return (
    <section
      className={
        embedded
          ? "flex flex-col"
          : "h-full flex flex-col min-h-0 overflow-hidden rounded-2xl surface-panel"
      }
    >
      {/* Header */}
      {!embedded && (
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Pulse
              size={17}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <h2 className="text-[15px] font-semibold tracking-tight text-ink truncate">
              {lang === "id"
                ? "Radar Keamanan & Jenis Koneksi"
                : "Security Radar & Traffic Types"}
            </h2>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold metric-mono shrink-0 ${
              alerts.length > 0 ? "badge-danger" : "badge-accent"
            }`}
          >
            {alerts.length > 0
              ? lang === "id"
                ? `${alerts.length} Peringatan`
                : `${alerts.length} Alerts`
              : lang === "id"
                ? "Aman Terkendali"
                : "All Clear"}
          </span>
        </div>
      )}

      {/* Friendly Traffic Share Breakdown (Collapsed in embedded mode when active alerts demand focus) */}
      {(!embedded || alerts.length === 0) && (
        <div className="px-4 py-2.5 border-b border-hairline shrink-0">
          <div className="h-2.5 w-full rounded-full surface-subtle flex overflow-hidden">
            {protocolTotals.length > 0 ? (
              protocolTotals.map((item) => {
                const info = friendlyProtocolInfo(item.protocol, lang);
                return (
                  <div
                    key={item.protocol}
                    style={{
                      width: `${Math.max(item.percent, 2)}%`,
                      backgroundColor:
                        barPalette[item.protocol] ?? fallbackBarColor,
                    }}
                    title={`${info.friendlyLabel}: ${item.percent.toFixed(1)}% - ${info.explanation}`}
                  />
                );
              })
            ) : (
              <div className="w-full surface-elevated" />
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px]">
            {protocolTotals.length === 0 ? (
              <span className="text-muted-safe">
                {lang === "id"
                  ? "Menghitung komposisi jenis lalu lintas internet..."
                  : "Measuring active traffic composition..."}
              </span>
            ) : (
              protocolTotals.slice(0, 4).map((item) => {
                const info = friendlyProtocolInfo(item.protocol, lang);
                return (
                  <div
                    key={item.protocol}
                    className="flex items-center gap-1.5 cursor-help"
                    title={info.explanation}
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          barPalette[item.protocol] ?? fallbackBarColor,
                      }}
                    />
                    <span className="text-body">
                      {detailMode === "simple"
                        ? info.friendlyLabel
                        : info.shortLabel}
                    </span>
                    <span className="metric-mono text-ink font-semibold">
                      {item.percent.toFixed(0)}%
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Body: Calm All-Clear + Hairline Instrument OR Plain-Language Alert Cards */}
      <div
        className={`flex-1 min-h-0 ${
          alerts.length === 0
            ? "flex flex-col overflow-hidden"
            : "overflow-y-auto cockpit-scroll"
        }`}
      >
        {alerts.length === 0 ? (
          <div className="flex-1 flex flex-col justify-between p-3 gap-2.5 min-h-0">
            <div className="rounded-xl surface-subtle px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck
                  size={17}
                  weight="regular"
                  className="text-accent-safe shrink-0"
                />
                <span className="text-[12.5px] font-medium text-ink truncate">
                  {lang === "id"
                    ? "Tidak ada aktivitas mencurigakan"
                    : "No suspicious behavior detected"}
                </span>
              </div>
              {compactSeismograph && (
                <span className="metric-mono text-[10.5px] text-accent-safe font-semibold shrink-0 whitespace-nowrap">
                  {lang === "id" ? "GESER SENSOR" : "MOVE POINTER"}
                </span>
              )}
            </div>

            {compactSeismograph && (
              <div className="flex-1 min-h-[200px] lg:min-h-0">
                <HairlineSeismograph compact theme={theme} lang={lang} />
              </div>
            )}
          </div>
        ) : (
          <div className={embedded ? "p-2.5 space-y-2" : "p-3 space-y-2.5"}>
            {alerts.map((alert) => {
              const copy = friendlyAlertCopy(alert, lang);
              const procMeta = describeProcess(alert.processName, false, lang);
              const canBlockDirectly =
                isElevated || procMeta.category === "simulation";
              return (
                <div
                  key={alert.id}
                  className={`${
                    embedded ? "p-2.5 space-y-1.5" : "p-3 space-y-2"
                  } rounded-xl badge-danger`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <WarningOctagon
                        size={18}
                        weight="regular"
                        className="text-danger-safe shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-ink leading-snug break-words">
                          {copy.headline}
                        </div>
                        <p
                          className={`mt-0.5 text-[12px] text-body leading-snug break-words ${
                            embedded ? "line-clamp-2" : ""
                          }`}
                        >
                          {copy.whyFlagged}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                        alert.severity === "critical"
                          ? "badge-danger"
                          : "badge-warn"
                      }`}
                    >
                      {copy.severityLabel}
                    </span>
                  </div>

                  {!embedded && (
                    <p className="text-[12px] text-ink surface-panel rounded-xl px-3 py-2">
                      {copy.recommendation}
                    </p>
                  )}

                  {detailMode === "technical" && (
                    <div className="text-[11px] metric-mono text-muted-safe">
                      PID {alert.pid} | {alert.detail}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onInspectPid(alert.pid)}
                      className="h-8 px-3 rounded-xl surface-panel text-[12px] font-medium text-ink hover:border-[#06b6d4] inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                    >
                      <MagnifyingGlass size={13} weight="regular" />
                      <span>
                        {lang === "id" ? "Periksa Aplikasi" : "Inspect App"}
                      </span>
                    </button>
                    {alert.exePath &&
                      (canBlockDirectly ? (
                        <button
                          type="button"
                          onClick={() =>
                            onQuarantine(alert.exePath, alert.processName)
                          }
                          className="h-8 px-3 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                        >
                          <ShieldSlash size={14} weight="regular" />
                          <span>
                            {lang === "id"
                              ? "Blokir Internet"
                              : "Block Internet"}
                          </span>
                        </button>
                      ) : (
                        onElevate && (
                          <button
                            type="button"
                            onClick={onElevate}
                            className="h-8 px-3 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                          >
                            <ArrowsOutSimple size={13} weight="regular" />
                            <span>
                              {lang === "id" ? "Mode Admin" : "Admin Mode"}
                            </span>
                          </button>
                        )
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
