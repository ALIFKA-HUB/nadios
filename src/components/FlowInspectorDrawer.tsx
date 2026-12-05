import {
  Check,
  Crosshair,
  Lock,
  LockKeyOpen,
  Pulse,
  ShieldSlash,
  Skull,
  Trash,
} from "@phosphor-icons/react";
import { useState } from "react";
import type {
  ConnectionFlow,
  ProcessSummary,
  QuarantineEntry,
} from "../types/telemetry";
import {
  formatBytesPerSec,
  formatTotalBytes,
  protocolDisplayLabel,
} from "../utils/formatters";
import { HairlineSeismograph } from "./HairlineSeismograph";

export type InspectorTab = "inspector" | "quarantine" | "seismograph";

interface FlowInspectorDrawerProps {
  selectedProcess: ProcessSummary | null;
  flows: ConnectionFlow[];
  quarantines: QuarantineEntry[];
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  onKillProcess: (pid: number, name: string) => void;
  onQuarantine: (exePath: string, processName: string) => void;
  onRemoveQuarantine: (ruleId: string) => void;
  onClearAllQuarantines: () => void;
}

export function FlowInspectorDrawer({
  selectedProcess,
  flows,
  quarantines,
  activeTab,
  onTabChange,
  onKillProcess,
  onQuarantine,
  onRemoveQuarantine,
  onClearAllQuarantines,
}: FlowInspectorDrawerProps) {
  const [confirmKillPid, setConfirmKillPid] = useState<number | null>(null);

  const procFlows = selectedProcess
    ? flows.filter((f) => f.pid === selectedProcess.pid)
    : [];

  return (
    <aside className="h-full bg-[#0f1216] border-l border-white/[0.08] flex flex-col min-h-0">
      {/* Tab Header */}
      <div className="px-2 py-1.5 border-b border-white/[0.08] flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("inspector")}
          className={`h-7 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === "inspector"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <Crosshair size={13} weight="regular" className="text-[#06b6d4]" />
          <span>Inspector</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("quarantine")}
          className={`h-7 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === "quarantine"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <ShieldSlash
            size={13}
            weight="regular"
            className={quarantines.length > 0 ? "text-[#f43f5e]" : "text-[#94a3b8]"}
          />
          <span className="metric-mono">Ledger ({quarantines.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("seismograph")}
          className={`h-7 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === "seismograph"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <Pulse size={13} weight="regular" className="text-[#06b6d4]" />
          <span>Seismograph</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {activeTab === "seismograph" && (
          <div className="h-full min-h-[220px] flex flex-col">
            <div className="px-3 py-1.5 border-b border-white/[0.08] flex items-center justify-between text-[11px]">
              <span className="text-[#94a3b8]">
                Interactive Hairline Instrument
              </span>
              <span className="metric-mono text-[#06b6d4]">HOVER / SCRUB</span>
            </div>
            <div className="flex-1 min-h-0">
              <HairlineSeismograph compact={false} />
            </div>
          </div>
        )}

        {activeTab === "quarantine" && (
          <div className="p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[12px] font-medium text-[#f4f4f5]">
                  Firewall Quarantine Ledger
                </h3>
                <p className="text-[11px] text-[#64748b]">
                  Managed NadiOS_Block_* Windows Defender rules.
                </p>
              </div>
              {quarantines.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAllQuarantines}
                  className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                >
                  <Trash size={12} weight="regular" />
                  <span>Restore All Rules</span>
                </button>
              )}
            </div>

            {quarantines.length === 0 ? (
              <div className="p-4 border border-white/[0.08] bg-[#09090b] text-[11px] text-[#64748b]">
                No applications are currently quarantined by NadiOS.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#09090b]">
                {quarantines.map((entry) => (
                  <div key={entry.ruleId} className="p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-medium text-[#f4f4f5] truncate">
                        {entry.processName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveQuarantine(entry.ruleId)}
                        className="h-6 px-2 rounded-md bg-[#161b22] border border-white/[0.15] text-[11px] text-[#f4f4f5] hover:border-[#06b6d4]/50 inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                      >
                        <LockKeyOpen size={12} weight="regular" />
                        <span>Unblock</span>
                      </button>
                    </div>
                    <div className="text-[10px] metric-mono text-[#64748b] break-all">
                      {entry.exePath}
                    </div>
                    <div className="text-[10px] metric-mono text-[#f43f5e]">
                      {entry.outboundRuleName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "inspector" && (
          <div className="p-3 space-y-3">
            {!selectedProcess ? (
              <div className="p-4 border border-white/[0.08] bg-[#09090b] space-y-2">
                <p className="text-[12px] text-[#f4f4f5] font-medium">
                  Select a process or radar arc
                </p>
                <p className="text-[11px] text-[#94a3b8]">
                  Inspect executable paths, TLS SNI hostnames, DNS resolutions, or apply guarded remediation.
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("seismograph")}
                  className="h-7 px-3 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                >
                  Open Hairline Seismograph
                </button>
              </div>
            ) : (
              <>
                <div className="border border-white/[0.08] bg-[#09090b] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#f4f4f5] truncate">
                      {selectedProcess.name}
                    </span>
                    <span className="metric-mono text-[11px] text-[#06b6d4] shrink-0">
                      PID {selectedProcess.pid}
                    </span>
                  </div>
                  <div className="text-[10px] metric-mono text-[#94a3b8] break-all">
                    {selectedProcess.exePath || "Executable path unavailable"}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/[0.08] text-[11px]">
                    <div>
                      <span className="block text-[10px] text-[#64748b]">CPU</span>
                      <span className="metric-mono text-[#f4f4f5]">
                        {selectedProcess.cpuPercent.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#64748b]">RAM</span>
                      <span className="metric-mono text-[#f4f4f5]">
                        {formatTotalBytes(selectedProcess.memoryBytes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#64748b]">QUOTA</span>
                      <span className="metric-mono text-[#06b6d4]">
                        {formatTotalBytes(selectedProcess.totalSessionBytes)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Guarded Remediation Controls */}
                {selectedProcess.isProtected ? (
                  <div className="p-2.5 border border-white/[0.12] bg-[#161b22] flex items-center gap-2 text-[11px] text-[#94a3b8]">
                    <Lock size={14} weight="regular" className="text-[#f59e0b] shrink-0" />
                    <span>
                      Protected Windows system binary. Kill and firewall block are locked.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {confirmKillPid === selectedProcess.pid ? (
                      <div className="flex items-center gap-1.5 w-full">
                        <button
                          type="button"
                          onClick={() => {
                            onKillProcess(selectedProcess.pid, selectedProcess.name);
                            setConfirmKillPid(null);
                          }}
                          className="h-7 px-2.5 rounded-md bg-[#f43f5e] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                        >
                          <Check size={12} weight="regular" />
                          <span>Confirm Kill PID {selectedProcess.pid}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmKillPid(null)}
                          className="h-7 px-2.5 rounded-md bg-[#161b22] border border-white/[0.15] text-[11px] text-[#94a3b8] cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmKillPid(selectedProcess.pid)}
                          className="h-7 px-2.5 rounded-md bg-[#161b22] border border-[#f43f5e]/45 text-[#f43f5e] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#f43f5e]/15 active:scale-[0.98] whitespace-nowrap"
                        >
                          <Skull size={13} weight="regular" />
                          <span>Kill Process</span>
                        </button>

                        {selectedProcess.exePath && !selectedProcess.isQuarantined && (
                          <button
                            type="button"
                            onClick={() =>
                              onQuarantine(
                                selectedProcess.exePath,
                                selectedProcess.name
                              )
                            }
                            className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                          >
                            <ShieldSlash size={13} weight="regular" />
                            <span>Block via Firewall</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Open Socket & SNI Breakdown */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="uppercase tracking-wider text-[#64748b]">
                      Active Flows & SNI
                    </span>
                    <span className="metric-mono text-[#94a3b8]">
                      {procFlows.length} flows
                    </span>
                  </div>
                  {procFlows.length === 0 ? (
                    <div className="p-2.5 border border-white/[0.08] bg-[#09090b] text-[11px] text-[#64748b]">
                      No external socket flows recorded on this tick.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#09090b]">
                      {procFlows.map((flow) => (
                        <div key={flow.flowId} className="p-2 space-y-0.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="metric-mono text-[#f4f4f5] truncate">
                              {flow.domain ?? flow.remoteAddr}
                            </span>
                            <span className="metric-mono text-[#06b6d4] shrink-0">
                              {protocolDisplayLabel(flow.protocol)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] metric-mono text-[#94a3b8]">
                            <span>
                              {flow.remoteAddr}:{flow.remotePort} ({flow.countryCode})
                            </span>
                            <span>
                              {formatBytesPerSec(
                                flow.bytesUpPerSec + flow.bytesDownPerSec
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
