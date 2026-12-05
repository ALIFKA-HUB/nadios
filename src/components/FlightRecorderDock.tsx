import {
  ArrowCounterClockwise,
  ClockCounterClockwise,
  Export,
  WarningOctagon,
  Waveform,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type PointerEvent,
} from "react";
import type { RecorderTickMeta } from "../types/telemetry";
import {
  clampScrubberIndex,
  formatBytesPerSec,
  formatDurationCompact,
  formatRewindOffset,
} from "../utils/formatters";
import type { UiLanguage } from "../utils/friendlyLabels";

interface FlightRecorderDockProps {
  timeline: RecorderTickMeta[];
  mode: "live" | "rewind";
  activeSeq: number;
  onScrubToSeq: (seq: number) => void;
  onReturnToLive: () => void;
  onExportIncident: (seq: number) => void;
  lang?: UiLanguage;
}

export function FlightRecorderDock({
  timeline,
  mode,
  activeSeq,
  onScrubToSeq,
  onReturnToLive,
  onExportIncident,
  lang = "id",
}: FlightRecorderDockProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverBadgeRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const latestSeq =
    timeline.length > 0 ? timeline[timeline.length - 1].seq : activeSeq;
  const secondsBack = Math.max(0, latestSeq - activeSeq);
  const activeTick =
    timeline.find((t) => t.seq === activeSeq) ??
    timeline[timeline.length - 1] ??
    null;

  const latestAnomalyTick = useMemo(() => {
    for (let i = timeline.length - 1; i >= 0; i--) {
      if (timeline[i].hasAnomaly) {
        return timeline[i];
      }
    }
    return null;
  }, [timeline]);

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

  const updateHoverBadge = useCallback(
    (clientX: number | null) => {
      const badge = hoverBadgeRef.current;
      const canvas = canvasRef.current;
      if (!badge || !canvas || clientX === null || timeline.length === 0) {
        if (badge) badge.style.opacity = "0";
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const idx = clampScrubberIndex(ratio, timeline.length);
      const tick = timeline[idx];
      const offsetSecs = Math.max(0, latestSeq - tick.seq);
      const timeLabel =
        offsetSecs === 0
          ? lang === "id"
            ? "Sekarang"
            : "Now"
          : formatRewindOffset(offsetSecs);
      const anomalySuffix = tick.hasAnomaly
        ? lang === "id"
          ? " | Ada Masalah!"
          : " | Alert!"
        : "";

      badge.textContent = `${timeLabel} | CPU ${tick.systemCpuPercent.toFixed(1)}% | Net ${formatBytesPerSec(tick.totalNetBytesPerSec)}${anomalySuffix}`;
      const halfWidth = Math.ceil(badge.offsetWidth / 2) + 6;
      const minLeft = Math.min(halfWidth, rect.width / 2);
      const maxLeft = Math.max(minLeft, rect.width - halfWidth);
      const clampedLeft = Math.min(
        Math.max(minLeft, ratio * rect.width),
        maxLeft
      );
      badge.style.transform = `translate3d(${Math.round(clampedLeft)}px, 0, 0) translateX(-50%)`;
      badge.style.opacity = "1";
    },
    [timeline, latestSeq, lang]
  );

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubAtClientX(e.clientX);
    updateHoverBadge(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    updateHoverBadge(e.clientX);
    if (!draggingRef.current) return;
    scrubAtClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerLeave = () => {
    if (!draggingRef.current) {
      updateHoverBadge(null);
    }
  };

  const handleStepBack = () => {
    if (timeline.length === 0) return;
    const curIdx = timeline.findIndex((t) => t.seq === activeSeq);
    const baseIdx = curIdx >= 0 ? curIdx : timeline.length - 1;
    const targetIdx = Math.max(0, baseIdx - 15);
    onScrubToSeq(timeline[targetIdx].seq);
  };

  const drawOscilloscope = useCallback(() => {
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
    [0.33, 0.66].forEach((frac) => {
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
      ctx.fillStyle = "rgba(244, 63, 94, 0.24)";
      ctx.fillRect(x - 2, 0, 4, height);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(x - 1, 0, 2, 7);
    }

    // Network throughput area + Signal Cyan stroke
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height - 4 - (tick.totalNetBytesPerSec / maxNet) * (height - 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = "rgba(6, 182, 212, 0.12)";
    ctx.fill();

    // System CPU % Slate trace
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height -
        4 -
        (Math.min(100, tick.systemCpuPercent) / 100) * (height - 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Active playhead marker + tactile slider thumb
    const activeIdx = timeline.findIndex((t) => t.seq === activeSeq);
    const playIdx = activeIdx >= 0 ? activeIdx : timeline.length - 1;
    const playX = Math.min(
      width - 4,
      Math.max(4, Math.round((playIdx / denom) * width) + 0.5)
    );
    const playheadColor = mode === "rewind" ? "#f59e0b" : "#06b6d4";

    ctx.strokeStyle = playheadColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();

    // Top thumb cap so new users recognize it as a draggable slider
    ctx.fillStyle = playheadColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(playX - 5, 1, 10, 8, 2);
    } else {
      ctx.rect(playX - 5, 1, 10, 8);
    }
    ctx.fill();
  }, [timeline, activeSeq, mode]);

  useEffect(() => {
    drawOscilloscope();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => drawOscilloscope());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawOscilloscope]);

  return (
    <footer className="shrink-0 surface-panel border-t border-white/[0.08] px-3.5 py-1.5 flex flex-col gap-1 select-none">
      {/* Friendly Header & Time-Travel Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Waveform
            size={15}
            weight="regular"
            className="text-[#06b6d4] shrink-0"
          />
          <span className="font-semibold text-[12px] tracking-tight text-[#f4f4f5] whitespace-nowrap">
            {lang === "id"
              ? "Mesin Waktu 15 Menit"
              : "15-Minute Time Machine"}
          </span>

          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium metric-mono whitespace-nowrap ${
              mode === "rewind"
                ? "bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/45"
                : "bg-[#06b6d4]/14 text-[#06b6d4] border border-[#06b6d4]/40"
            }`}
          >
            {mode === "rewind"
              ? lang === "id"
                ? `Mundur ${formatRewindOffset(secondsBack)}`
                : `Rewind ${formatRewindOffset(secondsBack)}`
              : lang === "id"
                ? "Rekam Langsung"
                : "Recording Live"}
          </span>

          {/* Plain Legend */}
          <div className="hidden lg:flex items-center gap-3 text-[11px] text-[#94a3b8] ml-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-[#06b6d4] inline-block" />
              <span>Internet</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-[#94a3b8] inline-block" />
              <span>CPU</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-[#f43f5e] inline-block" />
              <span>{lang === "id" ? "Titik Masalah" : "Alert Spike"}</span>
            </span>
          </div>

          {activeTick && (
            <span className="hidden xl:inline text-[11px] metric-mono text-[#94a3b8] whitespace-nowrap">
              | CPU {activeTick.systemCpuPercent.toFixed(1)}% | Net{" "}
              {formatBytesPerSec(activeTick.totalNetBytesPerSec)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {timeline.length > 5 && (
            <button
              type="button"
              onClick={handleStepBack}
              title={
                lang === "id"
                  ? "Lihat rekaman kondisi laptop 15 detik sebelumnya"
                  : "Step backward 15 seconds into recorded history"
              }
              className="h-6 px-2.5 rounded-md bg-[#161b22] border border-white/[0.14] text-[11px] text-[#f4f4f5] inline-flex items-center gap-1 cursor-pointer hover:border-[#06b6d4]/50 active:scale-[0.98] whitespace-nowrap"
            >
              <ClockCounterClockwise
                size={12}
                weight="regular"
                className="text-[#06b6d4]"
              />
              <span>{lang === "id" ? "Mundur 15d" : "Back 15s"}</span>
            </button>
          )}

          {latestAnomalyTick && activeSeq !== latestAnomalyTick.seq && (
            <button
              type="button"
              onClick={() => onScrubToSeq(latestAnomalyTick.seq)}
              title={
                lang === "id"
                  ? "Lompat langsung ke detik saat peringatan merah tercatat"
                  : "Jump straight to the latest recorded alert spike"
              }
              className="h-6 px-2.5 rounded-md bg-[#f43f5e]/15 border border-[#f43f5e]/45 text-[11px] font-medium text-[#f43f5e] inline-flex items-center gap-1 cursor-pointer hover:bg-[#f43f5e]/25 active:scale-[0.98] whitespace-nowrap"
            >
              <WarningOctagon size={12} weight="regular" />
              <span>
                {lang === "id" ? "Lompat ke Masalah" : "Jump to Issue"}
              </span>
            </button>
          )}

          {mode === "rewind" && (
            <button
              type="button"
              onClick={onReturnToLive}
              className="h-6 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
            >
              <ArrowCounterClockwise size={12} weight="regular" />
              <span>
                {lang === "id" ? "Kembali ke Live" : "Return to Live"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onExportIncident(activeSeq)}
            title={
              lang === "id"
                ? "Simpan rekaman data pada detik ini ke dalam file laporan JSON"
                : "Save this exact recorded second to a local JSON report"
            }
            className="h-6 px-2.5 rounded-md bg-[#161b22] border border-white/[0.14] text-[11px] text-[#f4f4f5] inline-flex items-center gap-1 cursor-pointer hover:border-[#06b6d4]/50 active:scale-[0.98] whitespace-nowrap"
          >
            <Export size={12} weight="regular" />
            <span>{lang === "id" ? "Simpan Bukti" : "Save Report"}</span>
          </button>
        </div>
      </div>

      {/* Dual-Trace Oscilloscope Canvas + Zero-Rerender Hover Readout */}
      <div className="relative h-10 w-full rounded-md border border-white/[0.10] bg-[#12161d] overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="w-full h-full block cursor-ew-resize"
          aria-label={
            lang === "id"
              ? "Grafik garis waktu 15 menit yang bisa digeser ke kiri untuk memutar ulang riwayat"
              : "15-minute timeline graph: drag left to rewind history"
          }
        />

        <div
          ref={hoverBadgeRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute top-1 left-0 px-2 py-0.5 rounded-md bg-[#09090b]/95 border border-white/[0.15] text-[10px] metric-mono text-[#f4f4f5] whitespace-nowrap transition-opacity duration-75"
        />
      </div>

      {/* Clear Time Axis Labels & Drag Hint */}
      <div className="flex items-center justify-between text-[10px] text-[#7c8ca1]">
        <span className="metric-mono">
          {timeline.length > 0
            ? lang === "id"
              ? `-${formatDurationCompact(timeline.length)} lalu`
              : `-${formatDurationCompact(timeline.length)} ago`
            : "00:00"}
        </span>
        <span className="hidden sm:inline text-[#94a3b8]">
          {mode === "rewind"
            ? lang === "id"
              ? "Kamu sedang melihat rekaman masa lalu (perekaman latar belakang tetap berjalan)"
              : "Inspecting historical snapshot (live recording continues in the background)"
            : lang === "id"
              ? "Klik atau geser grafik ke kiri untuk cek penyebab laptop ngelag tadi"
              : "Click or drag left on the graph to check what caused an earlier lag spike"}
        </span>
        <span className="metric-mono text-[#06b6d4] font-medium">
          {lang === "id" ? "SEKARANG (LIVE)" : "NOW (LIVE)"}
        </span>
      </div>
    </footer>
  );
}
