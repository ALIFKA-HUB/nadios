import {
  Cpu,
  Eye,
  EyeSlash,
  Lightning,
  LockKey,
  ShieldCheck,
  ShieldWarning,
} from "@phosphor-icons/react";
import type { TelemetrySnapshot } from "../types/telemetry";
import { formatDurationCompact, formatGigabytes } from "../utils/formatters";

interface TopTelemetryBarProps {
  snapshot: TelemetrySnapshot;
  mode: "live" | "rewind";
  onToggleMask: () => void;
  onToggleSimulation: () => void;
  onElevate: () => void;
  onOpenQuarantineTab: () => void;
}

export function TopTelemetryBar({
  snapshot,
  mode,
  onToggleMask,
  onToggleSimulation,
  onElevate,
  onOpenQuarantineTab,
}: TopTelemetryBarProps) {
  const isElevated = snapshot.privilegeTier === "elevated";
  const ramUsed = formatGigabytes(snapshot.memoryUsedBytes);
  const ramTotal = formatGigabytes(snapshot.memoryTotalBytes);
  const quarantineCount = snapshot.quarantines.length;

  return (
    <header className="h-11 shrink-0 bg-[#0f1216] border-b border-white/[0.08] px-3 flex items-center justify-between gap-3 select-none">
      {/* Brand + Privilege Tier */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2">
          <svg
            width="22"
            height="22"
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
              stroke="rgba(255,255,255,0.15)"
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

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
            isElevated
              ? "bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/40"
              : "bg-[#f59e0b]/14 text-[#f59e0b] border border-[#f59e0b]/40"
          }`}
        >
          {isElevated ? (
            <ShieldCheck size={13} weight="regular" />
          ) : (
            <ShieldWarning size={13} weight="regular" />
          )}
          <span className="metric-mono uppercase">
            {isElevated ? "ELEVATED" : "STANDARD"}
          </span>
        </span>

        {!isElevated && (
          <button
            type="button"
            onClick={onElevate}
            className="h-6 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium whitespace-nowrap cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors"
          >
            Elevate to Admin
          </button>
        )}

        <span className="hidden xl:inline-flex items-center text-[11px] metric-mono text-[#64748b] whitespace-nowrap">
          {snapshot.captureMode === "rawSocketActive"
            ? "SIO_RCVALL ACTIVE"
            : "SOCKET TABLE"}
        </span>
      </div>

      {/* Live / Rewind OS Gauges */}
      <div className="hidden md:flex items-center gap-4 text-[11px] text-[#94a3b8]">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[#64748b]">CPU</span>
          <span className="metric-mono text-[#f4f4f5] w-[46px] text-right">
            {snapshot.systemCpuPercent.toFixed(1)}%
          </span>
        </div>
        <span className="h-3 w-px bg-white/[0.08]" aria-hidden="true" />
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[#64748b]">RAM</span>
          <span className="metric-mono text-[#f4f4f5]">
            {ramUsed}/{ramTotal} GB
          </span>
        </div>
        <span className="h-3 w-px bg-white/[0.08]" aria-hidden="true" />
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[#64748b]">IDLE</span>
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
        <span className="h-3 w-px bg-white/[0.08]" aria-hidden="true" />
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium metric-mono whitespace-nowrap ${
            mode === "live"
              ? "bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/40"
              : "bg-[#f59e0b]/14 text-[#f59e0b] border border-[#f59e0b]/40"
          }`}
        >
          {mode === "live" ? "LIVE 1HZ" : "REWIND"}
        </span>
      </div>

      {/* Operator Controls + Self CPU */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleMask}
          aria-pressed={snapshot.privacyMaskEnabled}
          className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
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
          <span>Mask IP</span>
        </button>

        <button
          type="button"
          onClick={onToggleSimulation}
          aria-pressed={snapshot.simulationActive}
          className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
            snapshot.simulationActive
              ? "bg-[#f43f5e]/15 border-[#f43f5e]/50 text-[#f43f5e]"
              : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <Lightning size={13} weight="regular" />
          <span>{snapshot.simulationActive ? "Stop Sim" : "Simulate Burst"}</span>
        </button>

        <button
          type="button"
          onClick={onOpenQuarantineTab}
          className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.98] transition-colors ${
            quarantineCount > 0
              ? "bg-[#f43f5e]/15 border-[#f43f5e]/50 text-[#f43f5e]"
              : "bg-[#161b22] border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5]"
          }`}
        >
          <LockKey size={13} weight="regular" />
          <span className="metric-mono">Quarantine ({quarantineCount})</span>
        </button>

        <div
          className="hidden sm:flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#09090b] border border-white/[0.08] text-[11px] whitespace-nowrap"
          title="NadiOS Self CPU Overhead"
        >
          <Cpu size={13} weight="regular" className="text-[#06b6d4]" />
          <span className="text-[#64748b]">SELF</span>
          <span className="metric-mono text-[#06b6d4]">
            {snapshot.nadiosCpuPercent.toFixed(1)}%
          </span>
        </div>
      </div>
    </header>
  );
}
