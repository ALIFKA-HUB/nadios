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

const PROTOCOL_BAR_TOKENS: Record<string, string> = {
  https: "var(--proto-https)",
  quic: "var(--proto-quic)",
  dns: "var(--proto-dns)",
  http: "var(--proto-http)",
  ssh: "var(--proto-ssh)",
  ntp: "var(--proto-ntp)",
  rawTcp: "var(--proto-raw-tcp)",
  rawUdp: "var(--proto-raw-udp)",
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
  return (
    <section
      className={
        embedded
          ? "flex flex-col"
          : "h-full flex flex-col min-h-0 overflow-hidden rounded-xl surface-panel"
      }
    >
      {/* Machined Header */}
      {!embedded && (
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Pulse
              size={17}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <h2 className="text-[14.5px] font-semibold tracking-tight text-ink truncate">
              {lang === "id"
                ? "Radar Keamanan & Jenis Koneksi"
                : "Security Radar & Traffic Types"}
            </h2>
          </div>

          <span
            className={`rounded-md px-2.5 h-6 inline-flex items-center text-[11px] font-semibold metric-mono shrink-0 ${
              alerts.length > 0 ? "pill-solid-crimson" : "badge-accent"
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

      {/* Traffic Share Breakdown (Collapsed in embedded mode when active alerts demand focus) */}
      {(!embedded || alerts.length === 0) && (
        <div className="px-4 py-2.5 border-b border-hairline shrink-0">
          <div className="h-2 w-full rounded-sm bg-paper border border-hairline flex overflow-hidden gap-px">
            {protocolTotals.length > 0 ? (
              protocolTotals.map((item) => {
                const info = friendlyProtocolInfo(item.protocol, lang);
                return (
                  <div
                    key={item.protocol}
                    style={{
                      width: `${Math.max(item.percent, 2)}%`,
                      backgroundColor:
                        PROTOCOL_BAR_TOKENS[item.protocol] ?? "var(--text-muted)",
                    }}
                    title={`${info.friendlyLabel}: ${item.percent.toFixed(1)}% - ${info.explanation}`}
                  />
                );
              })
            ) : (
              <div className="w-full surface-elevated" />
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px]">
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
                      className="inline-block w-2 h-2 rounded-xs shrink-0"
                      style={{
                        backgroundColor:
                          PROTOCOL_BAR_TOKENS[item.protocol] ??
                          "var(--text-muted)",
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

      {/* Body: Calm All-Clear + Hairline Instrument OR Hairline-Divided Alert Rows */}
      <div
        className={`flex-1 min-h-0 ${
          alerts.length === 0
            ? "flex flex-col overflow-hidden"
            : "overflow-y-auto cockpit-scroll"
        }`}
      >
        {alerts.length === 0 ? (
          <div className="flex-1 flex flex-col justify-between min-h-0">
            <div className="px-4 py-2.5 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck
                  size={16}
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
                  {lang === "id" ? "Geser Sensor" : "Move Pointer"}
                </span>
              )}
            </div>

            {compactSeismograph && (
              <div className="flex-1 min-h-[200px] lg:min-h-0 p-2">
                <HairlineSeismograph compact theme={theme} lang={lang} />
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {alerts.map((alert) => {
              const copy = friendlyAlertCopy(alert, lang);
              const procMeta = describeProcess(alert.processName, false, lang);
              const canBlockDirectly =
                isElevated || procMeta.category === "simulation";
              return (
                <div
                  key={alert.id}
                  className={`${
                    embedded ? "px-3.5 py-2.5 space-y-1.5" : "px-4 py-3.5 space-y-2"
                  } bg-[var(--danger-soft-bg)]`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <WarningOctagon
                        size={17}
                        weight="fill"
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
                      className={`rounded-md px-2 h-5 inline-flex items-center text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                        alert.severity === "critical"
                          ? "pill-solid-crimson"
                          : "pill-solid-warn"
                      }`}
                    >
                      {copy.severityLabel}
                    </span>
                  </div>

                  {!embedded && (
                    <p className="text-[12px] text-ink bg-plate rounded-lg border border-hairline px-3 py-2 leading-snug">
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
                      className="h-8 px-3 rounded-lg btn-secondary text-[12px] font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                          className="h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <ShieldSlash size={14} weight="bold" />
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
                            className="h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowsOutSimple size={13} weight="bold" />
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
