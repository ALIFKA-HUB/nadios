import { ArrowCounterClockwise, Export, Waveform } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import type { RecorderTickMeta } from "../types/telemetry";
import {
  clampScrubberIndex,
  formatBytesPerSec,
  formatRewindOffset,
} from "../utils/formatters";

interface FlightRecorderDockProps {
  timeline: RecorderTickMeta[];
  mode: "live" | "rewind";
  activeSeq: number;
  onScrubToSeq: (seq: number) => void;
  onReturnToLive: () => void;
  onExportIncident: (seq: number) => void;
}

export function FlightRecorderDock({
  timeline,
  mode,
  activeSeq,
  onScrubToSeq,
  onReturnToLive,
  onExportIncident,
}: FlightRecorderDockProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);

  const latestSeq =
    timeline.length > 0 ? timeline[timeline.length - 1].seq : activeSeq;
  const secondsBack = Math.max(0, latestSeq - activeSeq);
  const activeTick =
    timeline.find((t) => t.seq === activeSeq) ??
    timeline[timeline.length - 1] ??
    null;

  const scrubAtClientX = useCallback(
    (clientX: number) => {
      const canvas = canvasRef.current;
      if (!canvas || timeline.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = (clientX - rect.left) / rect.width;
      const idx = clampScrubberIndex(ratio, timeline.length);
      onScrubToSeq(timeline[idx].seq);
    },
    [timeline, onScrubToSeq]
  );

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubAtClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    scrubAtClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#12161d";
    ctx.fillRect(0, 0, width, height);

    // Subtle baseline gridlines
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((frac) => {
      const y = Math.round(height * frac) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    });

    if (timeline.length === 0) return;

    const maxNet = Math.max(
      256_000,
      ...timeline.map((t) => t.totalNetBytesPerSec)
    );
    const denom = Math.max(1, timeline.length - 1);

    // Anomaly vertical incident markers
    for (let i = 0; i < timeline.length; i++) {
      if (!timeline[i].hasAnomaly) continue;
      const x = (i / denom) * width;
      ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
      ctx.fillRect(x - 1.5, 0, 3, height);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(x - 0.5, 0, 1.5, 6);
    }

    // Network throughput area + Signal Cyan stroke
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height - 4 - (tick.totalNetBytesPerSec / maxNet) * (height - 10);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = "rgba(6, 182, 212, 0.10)";
    ctx.fill();

    // System CPU % Slate trace
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height - 4 - (Math.min(100, tick.systemCpuPercent) / 100) * (height - 10);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Active playhead marker
    const activeIdx = timeline.findIndex((t) => t.seq === activeSeq);
    const playIdx = activeIdx >= 0 ? activeIdx : timeline.length - 1;
    const playX = Math.round((playIdx / denom) * width) + 0.5;
    ctx.strokeStyle = mode === "rewind" ? "#f59e0b" : "#f4f4f5";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();
  }, [timeline, activeSeq, mode]);

  return (
    <footer className="h-24 shrink-0 bg-[#0f1216] border-t border-white/[0.08] px-3 py-1.5 flex flex-col justify-between select-none">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <Waveform size={14} weight="regular" className="text-[#06b6d4] shrink-0" />
          <span className="font-medium uppercase tracking-wide text-[#f4f4f5] whitespace-nowrap">
            Flight Recorder
          </span>
          <span className="text-[#64748b] metric-mono hidden sm:inline whitespace-nowrap">
            {timeline.length}/900s RING
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] metric-mono whitespace-nowrap ${
              mode === "rewind"
                ? "bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/45"
                : "bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/40"
            }`}
          >
            {mode === "rewind" ? `REWIND ${formatRewindOffset(secondsBack)}` : "LIVE"}
          </span>
          {activeTick && (
            <span className="hidden md:inline text-[11px] metric-mono text-[#94a3b8] whitespace-nowrap">
              CPU {activeTick.systemCpuPercent.toFixed(1)}% | NET{" "}
              {formatBytesPerSec(activeTick.totalNetBytesPerSec)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === "rewind" && (
            <button
              type="button"
              onClick={onReturnToLive}
              className="h-6 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
            >
              <ArrowCounterClockwise size={12} weight="regular" />
              <span>Return to Live</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onExportIncident(activeSeq)}
            className="h-6 px-2.5 rounded-md bg-[#161b22] border border-white/[0.15] text-[11px] text-[#f4f4f5] inline-flex items-center gap-1 cursor-pointer hover:border-[#06b6d4]/50 active:scale-[0.98] whitespace-nowrap"
          >
            <Export size={12} weight="regular" />
            <span>Export Incident</span>
          </button>
        </div>
      </div>

      {/* Dual-Trace Oscilloscope Canvas */}
      <div className="relative h-12 w-full border border-white/[0.08] bg-[#12161d]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-full block cursor-ew-resize"
          aria-label="Flight recorder dual trace oscilloscope scrubber"
        />
      </div>
    </footer>
  );
}
