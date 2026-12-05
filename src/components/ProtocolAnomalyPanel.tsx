import {
  Lightning,
  MagnifyingGlass,
  Pulse,
  ShieldCheck,
  ShieldSlash,
  WarningOctagon,
} from "@phosphor-icons/react";
import type { AnomalyAlert, ProtocolShare } from "../types/telemetry";
import {
  friendlyAlertCopy,
  friendlyProtocolInfo,
  type DetailMode,
  type UiLanguage,
} from "../utils/friendlyLabels";
import { HairlineSeismograph } from "./HairlineSeismograph";

interface ProtocolAnomalyPanelProps {
  protocolTotals: ProtocolShare[];
  alerts: AnomalyAlert[];
  onInspectPid: (pid: number) => void;
  onQuarantine: (exePath: string, processName: string) => void;
  onToggleSimulation?: () => void;
  simulationActive?: boolean;
  lang?: UiLanguage;
  detailMode?: DetailMode;
}

const PROTOCOL_BAR_COLORS: Record<string, string> = {
  https: "#06b6d4",
  quic: "#38bdf8",
  dns: "#94a3b8",
  http: "#f59e0b",
  ssh: "#22d3ee",
  ntp: "#64748b",
  rawTcp: "#f43f5e",
  rawUdp: "#fb7185",
};

export function ProtocolAnomalyPanel({
  protocolTotals,
  alerts,
  onInspectPid,
  onQuarantine,
  onToggleSimulation,
  simulationActive = false,
  lang = "id",
  detailMode = "simple",
}: ProtocolAnomalyPanelProps) {
  return (
    <section className="h-full surface-panel border-l border-white/[0.08] flex flex-col min-h-0">
      {/* Header */}
      <div className="px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Pulse size={16} weight="regular" className="text-[#06b6d4] shrink-0" />
          <h2 className="text-[13px] font-semibold tracking-tight text-[#f4f4f5] truncate">
            {lang === "id"
              ? "Radar Keamanan & Jenis Koneksi"
              : "Security Radar & Traffic Types"}
          </h2>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium metric-mono shrink-0 ${
            alerts.length > 0
              ? "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45"
              : "bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/35"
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

      {/* Friendly Traffic Share Breakdown */}
      <div className="px-3.5 py-2 border-b border-white/[0.08] shrink-0">
        <div className="h-2 w-full rounded-[3px] bg-[#09090b] flex overflow-hidden border border-white/[0.06]">
          {protocolTotals.length > 0 ? (
            protocolTotals.map((item) => {
              const info = friendlyProtocolInfo(item.protocol, lang);
              return (
                <div
                  key={item.protocol}
                  style={{
                    width: `${Math.max(item.percent, 2)}%`,
                    backgroundColor:
                      PROTOCOL_BAR_COLORS[item.protocol] ?? "#64748b",
                  }}
                  title={`${info.friendlyLabel}: ${item.percent.toFixed(1)}% - ${info.explanation}`}
                />
              );
            })
          ) : (
            <div className="w-full bg-[#161b22]" />
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {protocolTotals.length === 0 ? (
            <span className="text-[#64748b]">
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
                    className="inline-block w-2 h-2 rounded-[2px] shrink-0"
                    style={{
                      backgroundColor:
                        PROTOCOL_BAR_COLORS[item.protocol] ?? "#64748b",
                    }}
                  />
                  <span className="text-[#94a3b8]">
                    {detailMode === "simple" ? info.friendlyLabel : info.shortLabel}
                  </span>
                  <span className="metric-mono text-[#f4f4f5] font-medium">
                    {item.percent.toFixed(0)}%
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Body: Calm All-Clear + Hairline Instrument OR Plain-Language Alert Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {alerts.length === 0 ? (
          <div className="h-full flex flex-col justify-between p-2.5 gap-2">
            <div className="rounded-md bg-[#09090b] border border-white/[0.08] px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <ShieldCheck
                  size={16}
                  weight="regular"
                  className="text-[#06b6d4] shrink-0 mt-0.5"
                />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[#f4f4f5]">
                    {lang === "id"
                      ? "Tidak ada aktivitas mencurigakan"
                      : "No suspicious behavior detected"}
                  </div>
                  <p className="text-[11px] text-[#94a3b8] leading-snug">
                    {lang === "id"
                      ? "Semua aplikasi berjalan wajar. Sensor di bawah merespons gerakan kursor kamu."
                      : "All apps look normal. Move your pointer across the pulse sensor below."}
                  </p>
                </div>
              </div>

              {onToggleSimulation && !simulationActive && (
                <button
                  type="button"
                  onClick={onToggleSimulation}
                  title={
                    lang === "id"
                      ? "Coba lihat contoh peringatan ancaman palsu yang 100% aman"
                      : "Trigger a 100% safe demo alert to see how NadiOS responds"
                  }
                  className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors shrink-0 whitespace-nowrap"
                >
                  <Lightning size={12} weight="regular" />
                  <span>{lang === "id" ? "Uji Detektor" : "Test Alert"}</span>
                </button>
              )}
            </div>

            <div className="flex-1 min-h-[130px] flex flex-col">
              <div className="flex items-center justify-between px-1 pb-1 text-[10px]">
                <span className="text-[#64748b]">
                  {lang === "id"
                    ? "Sensor Denyut Jaringan Interaktif"
                    : "Interactive Network Pulse Sensor"}
                </span>
                <span className="metric-mono text-[#06b6d4]">
                  {lang === "id" ? "ARAHKAN KURSOR" : "MOVE POINTER"}
                </span>
              </div>
              <div className="flex-1 min-h-0">
                <HairlineSeismograph compact />
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {alerts.map((alert) => {
              const copy = friendlyAlertCopy(alert, lang);
              return (
                <div
                  key={alert.id}
                  className="p-3.5 bg-[#161b22]/55 hover:bg-[#161b22] transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <WarningOctagon
                        size={16}
                        weight="regular"
                        className={
                          alert.severity === "critical"
                            ? "text-[#f43f5e] shrink-0 mt-0.5"
                            : "text-[#f59e0b] shrink-0 mt-0.5"
                        }
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[#f4f4f5] leading-snug">
                          {copy.headline}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#94a3b8] leading-relaxed">
                          {copy.whyFlagged}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shrink-0 ${
                        alert.severity === "critical"
                          ? "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45"
                          : "bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/45"
                      }`}
                    >
                      {copy.severityLabel}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#f4f4f5]/90 bg-[#09090b] border border-white/[0.08] rounded-md px-2.5 py-1.5">
                    {copy.recommendation}
                  </p>

                  {detailMode === "technical" && (
                    <div className="text-[10px] metric-mono text-[#64748b]">
                      PID {alert.pid} | {alert.detail}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onInspectPid(alert.pid)}
                      className="h-7 px-2.5 rounded-md bg-[#09090b] border border-white/[0.14] text-[11px] font-medium text-[#f4f4f5] hover:border-[#06b6d4]/55 inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                    >
                      <MagnifyingGlass size={12} weight="regular" />
                      <span>
                        {lang === "id" ? "Periksa Aplikasi" : "Inspect App"}
                      </span>
                    </button>
                    {alert.exePath && (
                      <button
                        type="button"
                        onClick={() =>
                          onQuarantine(alert.exePath, alert.processName)
                        }
                        className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                      >
                        <ShieldSlash size={13} weight="regular" />
                        <span>
                          {lang === "id"
                            ? "Blokir Internetnya"
                            : "Block Internet"}
                        </span>
                      </button>
                    )}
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
