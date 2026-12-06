import {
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
import type { UiLanguage, UiTheme } from "../utils/friendlyLabels";

interface FlightRecorderDockProps {
  timeline: RecorderTickMeta[];
  mode: "live" | "rewind";
  activeSeq: number;
  onScrubToSeq: (seq: number) => void;
  onReturnToLive: () => void;
  onExportIncident: (seq: number) => void;
  lang?: UiLanguage;
  theme?: UiTheme;
}

export function FlightRecorderDock({
  timeline,
  mode,
  activeSeq,
  onScrubToSeq,
  onReturnToLive,
  onExportIncident,
  lang = "id",
  theme = "dark",
}: FlightRecorderDockProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverBadgeRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const isLight = theme === "light";

  const latestSeq =
    timeline.length > 0 ? timeline[timeline.length - 1].seq : activeSeq;
  const secondsBack = Math.max(0, latestSeq - activeSeq);
  const activeTick =
    timeline.find((t) => t.seq === activeSeq) ??
    timeline[timeline.length - 1] ??
    null;

  const activeIdx = useMemo(() => {
    const idx = timeline.findIndex((t) => t.seq === activeSeq);
    return idx >= 0 ? idx : Math.max(0, timeline.length - 1);
  }, [timeline, activeSeq]);

  const playheadRatio =
    timeline.length > 1 ? activeIdx / (timeline.length - 1) : 1;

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
          ? " | Masalah"
          : " | Alert"
        : "";

      badge.textContent = `${timeLabel} | CPU ${tick.systemCpuPercent.toFixed(1)}% | Net ${formatBytesPerSec(tick.totalNetBytesPerSec)}${anomalySuffix}`;
      const halfWidth = Math.ceil(badge.offsetWidth / 2) + 8;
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
    ctx.fillStyle = isLight ? "#e6ecf3" : "#0d0f14";
    ctx.fillRect(0, 0, width, height);

    // Brandkit Panel 9 Machined Ruler Ticks (Major & Minor Vertical Calibration Marks)
    const tickSpacing = 22;
    const tickCount = Math.floor(width / tickSpacing);
    for (let i = 1; i < tickCount; i++) {
      const x = Math.round(i * tickSpacing) + 0.5;
      const isMajor = i % 5 === 0;
      const tickH = isMajor ? height * 0.58 : height * 0.34;
      const top = (height - tickH) / 2;
      ctx.strokeStyle = isLight
        ? isMajor
          ? "rgba(15, 23, 42, 0.22)"
          : "rgba(15, 23, 42, 0.11)"
        : isMajor
          ? "rgba(244, 244, 245, 0.20)"
          : "rgba(244, 244, 245, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + tickH);
      ctx.stroke();
    }

    if (timeline.length === 0) return;

    const maxNet = Math.max(
      256_000,
      ...timeline.map((t) => t.totalNetBytesPerSec)
    );
    const denom = Math.max(1, timeline.length - 1);

    // Alert Crimson vertical incident bars
    for (let i = 0; i < timeline.length; i++) {
      if (!timeline[i].hasAnomaly) continue;
      const x = (i / denom) * width;
      ctx.fillStyle = isLight
        ? "rgba(225, 29, 72, 0.22)"
        : "rgba(244, 63, 94, 0.26)";
      ctx.fillRect(x - 2, 0, 4, height);
      ctx.fillStyle = isLight ? "#e11d48" : "#f43f5e";
      ctx.fillRect(x - 1, 0, 2, 8);
    }

    // Signal Cyan Network Throughput Trace
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height - 5 - (tick.totalNetBytesPerSec / maxNet) * (height - 14);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isLight ? "#0891b2" : "#06b6d4";
    ctx.lineWidth = 1.75;
    ctx.stroke();

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = isLight
      ? "rgba(8, 145, 178, 0.13)"
      : "rgba(6, 182, 212, 0.12)";
    ctx.fill();

    // Tactical Slate CPU Trace
    ctx.beginPath();
    timeline.forEach((tick, i) => {
      const x = (i / denom) * width;
      const y =
        height -
        5 -
        (Math.min(100, tick.systemCpuPercent) / 100) * (height - 14);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isLight ? "#475569" : "#94a3b8";
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Brandkit Panel 9 Luminous Vertical Glass Playhead Needle
    const playX = Math.min(
      width - 5,
      Math.max(5, Math.round(playheadRatio * width) + 0.5)
    );
    const playheadColor =
      mode === "rewind"
        ? isLight
          ? "#d97706"
          : "#f59e0b"
        : isLight
          ? "#0891b2"
          : "#06b6d4";

    // Subtle localized needle halo strictly on the needle inside canvas
    const grad = ctx.createLinearGradient(playX - 10, 0, playX + 10, 0);
    grad.addColorStop(0, "rgba(6, 182, 212, 0)");
    grad.addColorStop(
      0.5,
      mode === "rewind"
        ? "rgba(245, 158, 11, 0.28)"
        : "rgba(6, 182, 212, 0.30)"
    );
    grad.addColorStop(1, "rgba(6, 182, 212, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(playX - 10, 0, 20, height);

    ctx.strokeStyle = playheadColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();

    // Top needle cap
    ctx.fillStyle = playheadColor;
    ctx.fillRect(playX - 4, 0, 8, 3);
  }, [timeline, playheadRatio, mode, isLight]);

  useEffect(() => {
    drawOscilloscope();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => drawOscilloscope());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawOscilloscope]);

  const readoutPillText =
    mode === "rewind"
      ? formatRewindOffset(secondsBack)
      : lang === "id"
        ? "LIVE 1Hz"
        : "LIVE 1Hz";

  return (
    <footer className="shrink-0 rounded-xl surface-panel px-4 py-2.5 flex flex-col gap-2 select-none">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Waveform
            size={15}
            weight="regular"
            className="text-accent-safe shrink-0"
          />
          <span className="font-semibold text-[13px] tracking-tight text-ink whitespace-nowrap">
            {lang === "id"
              ? "Mesin Waktu 15 Menit"
              : "15-Minute Time Machine"}
          </span>

          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold metric-mono whitespace-nowrap ${
              mode === "rewind" ? "pill-solid-warn" : "badge-accent"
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

          {/* Clean Legend using Token Classes (Zero Literal Hex) */}
          <div className="hidden lg:flex items-center gap-3 text-[11.5px] text-body ml-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-accent inline-block" />
              <span>Internet</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-muted inline-block" />
              <span>CPU</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 border-t-2 border-danger inline-block" />
              <span>{lang === "id" ? "Titik Masalah" : "Alert Spike"}</span>
            </span>
          </div>

          {activeTick && (
            <span className="hidden 2xl:inline text-[11.5px] metric-mono text-muted-safe whitespace-nowrap">
              CPU {activeTick.systemCpuPercent.toFixed(1)}% &nbsp; Net{" "}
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
              className="h-7 px-2.5 rounded-lg btn-secondary text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ClockCounterClockwise
                size={13}
                weight="regular"
                className="text-accent-safe"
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
              className="h-7 px-2.5 rounded-lg pill-solid-crimson text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90 whitespace-nowrap transition-opacity"
            >
              <WarningOctagon size={13} weight="bold" />
              <span>
                {lang === "id" ? "Lompat ke Masalah" : "Jump to Issue"}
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
            className="h-7 px-2.5 rounded-lg btn-secondary text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Export size={13} weight="regular" />
            <span>{lang === "id" ? "Simpan Bukti" : "Save Report"}</span>
          </button>
        </div>
      </div>

      {/* Brandkit Panel 9 Machined Ruler Scrubber Track */}
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] metric-mono text-muted-safe whitespace-nowrap shrink-0">
          {timeline.length > 0
            ? lang === "id"
              ? `-${formatDurationCompact(timeline.length)} lalu`
              : `-${formatDurationCompact(timeline.length)} ago`
            : "00:00"}
        </span>

        <div className="relative flex-1 h-10 rounded-lg border border-strong-safe bg-scrubber-bed overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            className="w-full h-full block cursor-ew-resize"
            aria-label={
              lang === "id"
                ? "Penggaris garis waktu 15 menit yang bisa digeser ke kiri untuk memutar ulang riwayat"
                : "15-minute timeline ruler: drag left to rewind history"
            }
          />

          <div
            ref={hoverBadgeRef}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute top-1 left-0 px-2 py-0.5 rounded-md surface-modal text-[10.5px] metric-mono text-ink whitespace-nowrap transition-opacity"
          />
        </div>

        {/* Panel 9 Recessed Monospace Readout Capsule (Click when rewound to snap back to live) */}
        <button
          type="button"
          onClick={onReturnToLive}
          title={
            mode === "rewind"
              ? lang === "id"
                ? "Klik untuk melompat ke pemantauan langsung (LIVE 1Hz)"
                : "Click to snap back to live 1Hz telemetry"
              : lang === "id"
                ? "Rekaman berjalan langsung setiap 1 detik"
                : "Recording live at 1Hz"
          }
          className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold metric-mono inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            mode === "rewind"
              ? "badge-warn hover:brightness-110"
              : "surface-subtle text-accent-safe"
          }`}
        >
          {readoutPillText}
        </button>
      </div>
    </footer>
  );
}
