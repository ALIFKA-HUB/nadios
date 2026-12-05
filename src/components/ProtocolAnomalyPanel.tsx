import { Pulse, ShieldSlash, WarningOctagon } from "@phosphor-icons/react";
import type { AnomalyAlert, ProtocolShare } from "../types/telemetry";
import { protocolDisplayLabel } from "../utils/formatters";
import { HairlineSeismograph } from "./HairlineSeismograph";

interface ProtocolAnomalyPanelProps {
  protocolTotals: ProtocolShare[];
  alerts: AnomalyAlert[];
  onInspectPid: (pid: number) => void;
  onQuarantine: (exePath: string, processName: string) => void;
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
}: ProtocolAnomalyPanelProps) {
  return (
    <section className="h-full bg-[#0f1216] border-l border-white/[0.08] flex flex-col min-h-0">
      {/* Protocol Composition Header */}
      <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Pulse size={15} weight="regular" className="text-[#06b6d4]" />
          <h2 className="text-[12px] font-medium tracking-wide uppercase text-[#f4f4f5]">
            Protocol & Anomaly Feed
          </h2>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] metric-mono ${
            alerts.length > 0
              ? "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45"
              : "bg-[#161b22] text-[#94a3b8] border border-white/[0.08]"
          }`}
        >
          {alerts.length > 0 ? `${alerts.length} ALERTS` : "NOMINAL"}
        </span>
      </div>

      {/* Protocol Share Stacked Strip */}
      <div className="px-3 py-2 border-b border-white/[0.08] shrink-0">
        <div className="h-1.5 w-full bg-[#09090b] flex overflow-hidden">
          {protocolTotals.length > 0 ? (
            protocolTotals.map((item) => (
              <div
                key={item.protocol}
                style={{
                  width: `${Math.max(item.percent, 2)}%`,
                  backgroundColor: PROTOCOL_BAR_COLORS[item.protocol] ?? "#64748b",
                }}
                title={`${protocolDisplayLabel(item.protocol)}: ${item.percent.toFixed(1)}%`}
              />
            ))
          ) : (
            <div className="w-full bg-[#161b22]" />
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {protocolTotals.slice(0, 4).map((item) => (
            <div key={item.protocol} className="flex items-center gap-1.5">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{
                  backgroundColor: PROTOCOL_BAR_COLORS[item.protocol] ?? "#64748b",
                }}
              />
              <span className="text-[#94a3b8]">
                {protocolDisplayLabel(item.protocol)}
              </span>
              <span className="metric-mono text-[#f4f4f5]">
                {item.percent.toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Anomaly Alert Feed or Calm Hairline Seismograph Instrument */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {alerts.length === 0 ? (
          <div className="h-full flex flex-col justify-between p-2">
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-[11px] text-[#94a3b8]">
                Zero active threats. Move pointer across seismograph bed.
              </span>
              <span className="text-[10px] metric-mono text-[#06b6d4]">
                HAIRLINE BED
              </span>
            </div>
            <div className="flex-1 min-h-[150px]">
              <HairlineSeismograph compact />
            </div>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 bg-[#161b22]/50 hover:bg-[#161b22] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <WarningOctagon
                      size={15}
                      weight="regular"
                      className={
                        alert.severity === "critical"
                          ? "text-[#f43f5e] shrink-0"
                          : "text-[#f59e0b] shrink-0"
                      }
                    />
                    <span className="text-[12px] font-medium text-[#f4f4f5] truncate">
                      {alert.title}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] metric-mono uppercase shrink-0 ${
                      alert.severity === "critical"
                        ? "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45"
                        : "bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/45"
                    }`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#94a3b8] metric-mono">
                  {alert.detail}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectPid(alert.pid)}
                    className="h-6 px-2.5 rounded-md bg-[#09090b] border border-white/[0.12] text-[11px] text-[#f4f4f5] hover:border-[#06b6d4]/50 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                  >
                    Inspect Flow
                  </button>
                  {alert.exePath && (
                    <button
                      type="button"
                      onClick={() => onQuarantine(alert.exePath, alert.processName)}
                      className="h-6 px-2.5 rounded-md bg-[#f43f5e] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#fb7185] active:scale-[0.98] whitespace-nowrap"
                    >
                      <ShieldSlash size={12} weight="regular" />
                      <span>Quarantine Firewall</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
