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
    ctx.fillStyle = isLight ? "#eaf0f7" : "#141c2b";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isLight
      ? "rgba(15, 23, 42, 0.06)"
      : "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    [0.5].forEach((frac) => {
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
      ctx.fillStyle = isLight
        ? "rgba(225, 29, 72, 0.18)"
        : "rgba(244, 63, 94, 0.24)";
      ctx.fillRect(x - 2, 0, 4, height);
      ctx.fillStyle = isLight ? "#e11d48" : "#f43f5e";
      ctx.fillRect(x - 1, 0, 2.5, 7);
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
    ctx.strokeStyle = isLight ? "#0891b2" : "#06b6d4";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = isLight
      ? "rgba(6, 182, 212, 0.15)"
      : "rgba(6, 182, 212, 0.13)";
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
    ctx.strokeStyle = isLight ? "#475569" : "#94a3b8";
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Active playhead marker + tactile slider thumb
    const activeIdx = timeline.findIndex((t) => t.seq === activeSeq);
    const playIdx = activeIdx >= 0 ? activeIdx : timeline.length - 1;
    const playX = Math.min(
      width - 5,
      Math.max(5, Math.round((playIdx / denom) * width) + 0.5)
    );
    const playheadColor =
      mode === "rewind"
        ? isLight
          ? "#d97706"
          : "#f59e0b"
        : isLight
          ? "#0891b2"
          : "#06b6d4";

    ctx.strokeStyle = playheadColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();

    ctx.fillStyle = playheadColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(playX - 6, 1, 12, 9, 4);
    } else {
      ctx.rect(playX - 6, 1, 12, 9);
    }
    ctx.fill();
  }, [timeline, activeSeq, mode, isLight]);

  useEffect(() => {
    drawOscilloscope();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => drawOscilloscope());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawOscilloscope]);

  return (
    <footer className="shrink-0 rounded-2xl surface-panel px-4 py-2.5 flex flex-col gap-1.5 select-none">
      {/* Friendly Header & Time-Travel Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Waveform
            size={16}
            weight="regular"
            className="text-accent-safe shrink-0"
          />
          <span className="font-semibold text-[13px] tracking-tight text-ink whitespace-nowrap">
            {lang === "id"
              ? "Mesin Waktu 15 Menit"
              : "15-Minute Time Machine"}
          </span>

          {mode === "rewind" ? (
            <button
              type="button"
              onClick={onReturnToLive}
              title={
                lang === "id"
                  ? "Klik untuk kembali ke pemantauan langsung (Live)"
                  : "Click to return to live monitoring"
              }
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold metric-mono whitespace-nowrap badge-warn cursor-pointer active:scale-[0.98]"
            >
              {lang === "id"
                ? `Mundur ${formatRewindOffset(secondsBack)}`
                : `Rewind ${formatRewindOffset(secondsBack)}`}
            </button>
          ) : (
            <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold metric-mono whitespace-nowrap badge-accent">
              {lang === "id" ? "Rekam Langsung" : "Recording Live"}
            </span>
          )}

          {/* Plain Legend */}
          <div className="hidden xl:flex items-center gap-3 text-[11.5px] text-body ml-1">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2.5 border-t-2 inline-block ${
                  isLight ? "border-[#0891b2]" : "border-[#06b6d4]"
                }`}
              />
              <span>Internet</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2.5 border-t-2 inline-block ${
                  isLight ? "border-[#475569]" : "border-[#94a3b8]"
                }`}
              />
              <span>CPU</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2.5 border-t-2 inline-block ${
                  isLight ? "border-[#e11d48]" : "border-[#f43f5e]"
                }`}
              />
              <span>{lang === "id" ? "Titik Masalah" : "Alert Spike"}</span>
            </span>
          </div>

          <span className="hidden lg:inline text-[11.5px] text-muted-safe truncate">
            {mode === "rewind"
              ? lang === "id"
                ? "Sedang melihat rekaman masa lalu"
                : "Inspecting historical snapshot"
              : lang === "id"
                ? "Geser grafik ke kiri jika laptop sempat ngelag tadi"
                : "Drag left on the timeline to inspect an earlier lag spike"}
          </span>

          {activeTick && mode === "rewind" && (
            <span className="hidden 2xl:inline text-[11.5px] metric-mono text-body whitespace-nowrap">
              (CPU {activeTick.systemCpuPercent.toFixed(1)}% ·{" "}
              {formatBytesPerSec(activeTick.totalNetBytesPerSec)})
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
              className="h-7 px-2.5 rounded-xl btn-secondary text-[11.5px] font-medium text-ink inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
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
              className="h-7 px-2.5 rounded-xl badge-danger text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <WarningOctagon size={13} weight="regular" />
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
            className="h-7 px-2.5 rounded-xl btn-secondary text-[11.5px] font-medium text-ink inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            <Export size={13} weight="regular" />
            <span>{lang === "id" ? "Simpan Bukti" : "Save Report"}</span>
          </button>
        </div>
      </div>

      {/* Rounded Interactive Scrubber Track */}
      <div className="flex items-center gap-2.5">
        <span className="hidden sm:inline text-[11px] metric-mono text-muted-safe shrink-0 whitespace-nowrap">
          {timeline.length > 0
            ? lang === "id"
              ? `-${formatDurationCompact(timeline.length)} lalu`
              : `-${formatDurationCompact(timeline.length)} ago`
            : "00:00"}
        </span>

        <div className="relative h-7 flex-1 rounded-xl border border-hairline overflow-hidden">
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
            className="pointer-events-none absolute top-0.5 left-0 px-2.5 py-0.5 rounded-xl surface-panel text-[11px] metric-mono font-medium text-ink whitespace-nowrap transition-opacity duration-75"
          />
        </div>

        <span className="hidden sm:inline text-[11px] metric-mono text-accent-safe font-semibold shrink-0 whitespace-nowrap">
          {lang === "id" ? "SEKARANG" : "LIVE"}
        </span>
      </div>
    </footer>
  );
}
