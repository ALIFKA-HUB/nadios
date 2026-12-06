import {
  ClockCounterClockwise,
  GlobeHemisphereEast,
  Lightning,
  ShieldCheck,
  ShieldWarning,
  X,
} from "@phosphor-icons/react";
import { useEffect, useMemo } from "react";
import type { TelemetrySnapshot } from "../types/telemetry";
import { formatBytesPerSec, formatGigabytes } from "../utils/formatters";
import type { UiLanguage } from "../utils/friendlyLabels";
import { BrandMark, CornerCrosshairs } from "./BrandMark";

interface WelcomeQuickStartBannerProps {
  lang: UiLanguage;
  headline: string;
  hasAlerts: boolean;
  isElevated: boolean;
  onDismiss?: () => void;
  snapshot?: TelemetrySnapshot;
  compact?: boolean;
}

/**
 * Generates the Brandkit Panel 8 seismograph horizon waveform path driven by live load & seq.
 */
function buildPulseHorizonPath(
  seq: number,
  cpuPercent: number,
  totalNetBytes: number,
  hasAlerts: boolean
): string {
  const width = 480;
  const midY = 34;
  const netFactor = Math.min(1, totalNetBytes / 900_000);
  const cpuFactor = Math.min(1, cpuPercent / 85);
  const energy = hasAlerts
    ? 1
    : Math.max(0.24, netFactor * 0.65 + cpuFactor * 0.35);

  const pts: string[] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(t * width);
    // Gaussian envelope centered near 52% to echo Brandkit Panel 8 pulse signature
    const env = Math.exp(-Math.pow((t - 0.52) / 0.2, 2));
    const phase = seq * 0.55;
    const wave =
      Math.sin(t * 42 + phase) * 0.65 +
      Math.cos(t * 76 - phase * 1.3) * 0.35;
    const amp = env * (12 + energy * 18);
    const y = (midY - wave * amp).toFixed(1);
    pts.push(`${i === 0 ? "M" : "L"} ${x} ${y}`);
  }
  return pts.join(" ");
}

export function WelcomeQuickStartBanner({
  lang,
  headline,
  hasAlerts,
  isElevated,
  onDismiss,
  snapshot,
  compact = false,
}: WelcomeQuickStartBannerProps) {
  const cpuVal = snapshot?.systemCpuPercent ?? 0;
  const ramUsed = snapshot ? formatGigabytes(snapshot.memoryUsedBytes) : "0.0";
  const ramTotal = snapshot ? formatGigabytes(snapshot.memoryTotalBytes) : "0.0";
  const ramPercent =
    snapshot && snapshot.memoryTotalBytes > 0
      ? Math.round((snapshot.memoryUsedBytes / snapshot.memoryTotalBytes) * 100)
      : 0;
  const totalNet = snapshot
    ? snapshot.totalNetUpBytesPerSec + snapshot.totalNetDownBytesPerSec
    : 0;
  const externalCount = snapshot
    ? snapshot.flows.filter((f) => !f.isPrivate).length
    : 0;

  const cpuWord =
    cpuVal >= 70
      ? lang === "id"
        ? "Sibuk"
        : "Heavy"
      : cpuVal >= 35
        ? lang === "id"
          ? "Normal"
          : "Moderate"
        : lang === "id"
          ? "Ringan"
          : "Light";

  const ramWord =
    ramPercent >= 85
      ? lang === "id"
        ? "Hampir Penuh"
        : "High"
      : lang === "id"
        ? "Lega"
        : "Healthy";

  const wavePath = useMemo(
    () =>
      buildPulseHorizonPath(
        snapshot?.seq ?? 1,
        cpuVal,
        totalNet,
        hasAlerts
      ),
    [snapshot?.seq, cpuVal, totalNet, hasAlerts]
  );

  return (
    <section
      aria-label={
        lang === "id"
          ? "Ringkasan kesehatan laptop dan jaringan"
          : "PC and network health summary"
      }
      className={`shrink-0 rounded-xl surface-panel nadios-halftone-horizon ${
        hasAlerts
          ? "nadios-halftone-horizon--alert border-danger"
          : ""
      } ${compact ? "px-4 py-2.5" : "px-4 py-3 lg:px-5 lg:py-3.5"}`}
    >
      <CornerCrosshairs />

      {/* Brandkit Panel 8 Live Oscilloscope Pulse Trace across the Horizon */}
      <svg
        viewBox="0 0 480 68"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-[62%] h-full opacity-35 z-0"
      >
        <line
          x1="0"
          y1="34"
          x2="480"
          y2="34"
          style={{ stroke: "var(--border-subtle)" }}
          strokeWidth="1"
        />
        <path
          d={wavePath}
          fill="none"
          style={{
            stroke: hasAlerts ? "var(--status-critical)" : "var(--accent-signal)",
          }}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Left: Crisp Architectural Status Headline & Plain Live Story */}
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            {hasAlerts ? (
              <ShieldWarning
                size={18}
                weight="fill"
                className="text-danger-safe shrink-0"
              />
            ) : (
              <ShieldCheck
                size={18}
                weight="fill"
                className="text-accent-safe shrink-0"
              />
            )}
            <h1 className="text-[16px] lg:text-[18px] font-semibold tracking-tight text-ink">
              {hasAlerts
                ? lang === "id"
                  ? "Ada Aktivitas yang Perlu Kamu Periksa"
                  : "Activity Needs Your Attention"
                : lang === "id"
                  ? "Laptop Kamu Aman & Terpantau"
                  : "Your PC is Safe & Monitored"}
            </h1>
            {!isElevated && (
              <span className="text-[12px] text-muted-safe">
                {lang === "id"
                  ? "(Mode Standar aktif: klik Mode Admin di atas untuk kecepatan KB/s & Firewall)"
                  : "(Standard Mode active: click Admin Mode above for KB/s meters & Firewall)"}
              </span>
            )}
          </div>

          <p className="text-[13px] text-body truncate">
            <span className="font-semibold text-ink mr-1.5">
              {hasAlerts
                ? lang === "id"
                  ? "Perhatian Keamanan:"
                  : "Security Notice:"
                : lang === "id"
                  ? "Ringkasan Langsung:"
                  : "Live Summary:"}
            </span>
            <span>{headline}</span>
          </p>
        </div>

        {/* Right: Unboxed Hairline-Separated Architectural Stat Columns (Zero Card-in-Card) */}
        <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto lg:shrink-0">
          {snapshot && (
            <div className="grid grid-cols-3 flex-1 lg:flex-initial min-w-0 border-t lg:border-t-0 border-hairline pt-2 lg:pt-0">
              <div
                className="pr-3 lg:px-4 lg:border-l border-hairline min-w-0"
                title={
                  lang === "id"
                    ? "Total tenaga prosesor (CPU) laptop saat ini"
                    : "Total processor (CPU) load right now"
                }
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-safe">CPU</span>
                  <span
                    className={`font-medium ${
                      cpuVal >= 70 ? "text-danger-safe" : "text-body"
                    }`}
                  >
                    {cpuWord}
                  </span>
                </div>
                <div className="mt-0.5 text-[18px] lg:text-[20px] leading-tight font-semibold metric-mono text-ink whitespace-nowrap">
                  {cpuVal.toFixed(1)}%
                </div>
              </div>

              <div
                className="px-3 lg:px-4 border-l border-hairline min-w-0"
                title={
                  lang === "id"
                    ? "Memori RAM yang sedang terpakai dari total kapasitas laptop"
                    : "Used system RAM out of total capacity"
                }
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-safe">RAM</span>
                  <span
                    className={`font-medium ${
                      ramPercent >= 85 ? "text-warn-safe" : "text-body"
                    }`}
                  >
                    {ramWord}
                  </span>
                </div>
                <div className="mt-0.5 text-[18px] lg:text-[20px] leading-tight font-semibold metric-mono text-ink whitespace-nowrap">
                  {ramUsed}/{ramTotal} GB
                </div>
              </div>

              <div
                className="pl-3 lg:pl-4 border-l border-hairline min-w-0"
                title={
                  lang === "id"
                    ? "Total lalu lintas internet keluar dan masuk detik ini"
                    : "Combined upload and download traffic right now"
                }
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-safe">Internet</span>
                  <span className="text-accent-safe font-medium">
                    {totalNet > 0 || externalCount > 0
                      ? lang === "id"
                        ? "Aktif"
                        : "Active"
                      : lang === "id"
                        ? "Hening"
                        : "Quiet"}
                  </span>
                </div>
                <div className="mt-0.5 text-[18px] lg:text-[20px] leading-tight font-semibold metric-mono text-accent-safe whitespace-nowrap">
                  {totalNet > 0
                    ? formatBytesPerSec(totalNet)
                    : snapshot.captureMode === "socketTableOnly"
                      ? `${externalCount} ${lang === "id" ? "koneksi" : "links"}`
                      : "0 B/s"}
                </div>
              </div>
            </div>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={
                lang === "id"
                  ? "Sembunyikan bilah sambutan"
                  : "Hide welcome bar"
              }
              className="h-8 w-8 rounded-lg btn-secondary inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X size={14} weight="regular" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

interface OnboardingGuideModalProps {
  open: boolean;
  lang: UiLanguage;
  simulationActive: boolean;
  onClose: () => void;
  onToggleSimulation: () => void;
}

export function OnboardingGuideModal({
  open,
  lang,
  simulationActive,
  onClose,
  onToggleSimulation,
}: OnboardingGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const cards =
    lang === "id"
      ? [
          {
            icon: GlobeHemisphereEast,
            title: "Lacak Siapa Ngobrol ke Mana",
            body: "Klik salah satu baris aplikasi di kiri atau garis pada Peta Koneksi untuk tahu ke situs dan negara mana laptopmu mengirim data.",
          },
          {
            icon: ShieldWarning,
            title: "Kenali Peringatan Otomatis",
            body: "NadiOS memberi tahu jika ada program mengirim data besar saat laptop ditinggal atau membuka jalur port asing.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Putar Waktu Saat Laptop Ngelag",
            body: "Geser penggaris Mesin Waktu 15 Menit di bawah layar ke arah kiri untuk melihat aplikasi penyebab lag beberapa menit lalu.",
          },
          {
            icon: ShieldCheck,
            title: "Blokir Aman Tanpa Takut Error",
            body: "Komponen resmi Windows dikunci otomatis agar tidak salah matikan. Blokir internet aplikasi lain lewat Firewall bisa dibuka kembali 1 klik.",
          },
        ]
      : [
          {
            icon: GlobeHemisphereEast,
            title: "See Which App Talks Where",
            body: "Click any app row on the left or any arc on the World Map to see the exact website and country your PC contacts.",
          },
          {
            icon: ShieldWarning,
            title: "Catch Suspicious Behavior Early",
            body: "NadiOS automatically flags apps that upload heavy data while you step away from your PC or connect to unusual foreign ports.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Rewind 15 Minutes After a Lag Spike",
            body: "Drag the bottom Time Machine ruler to the left to inspect what slowed down your PC minutes ago.",
          },
          {
            icon: ShieldCheck,
            title: "Take Safe Action Without Risk",
            body: "Essential Windows files are locked automatically so you cannot break your OS. Any Firewall block can be undone in a single click.",
          },
        ];

  const glossary =
    lang === "id"
      ? [
          {
            term: "Mode Standar vs Admin",
            desc: "Mode Standar langsung jalan tanpa izin khusus. Mode Admin membuka kecepatan KB/s akurat, nama situs (SNI), dan Firewall.",
          },
          {
            term: "Web Aman (HTTPS / QUIC)",
            desc: "Jalur terenkripsi resmi yang dipakai browser, Discord, Spotify, dan YouTube. Sangat wajar.",
          },
          {
            term: "Pencari Alamat (DNS)",
            desc: "Proses menerjemahkan nama situs (misal github.com) menjadi alamat server tujuan.",
          },
          {
            term: "Samarkan IP",
            desc: "Menyembunyikan angka alamat IP pribadimu menjadi xxx agar aman saat rekam layar atau berbagi tangkapan layar.",
          },
        ]
      : [
          {
            term: "Standard vs Admin Mode",
            desc: "Standard Mode works immediately with zero prompts. Admin Mode unlocks live KB/s packet counters and exact website hostnames.",
          },
          {
            term: "Secure Web (HTTPS / QUIC)",
            desc: "Encrypted web traffic used by browsers, Discord, Spotify, and YouTube. Completely normal.",
          },
          {
            term: "Address Lookup (DNS)",
            desc: "Looks up the numeric server address behind a domain name like github.com.",
          },
          {
            term: "Hide IP (Privacy Mask)",
            desc: "Replaces middle digits of your IP address with xxx so you can safely share screenshots or stream.",
          },
        ];

  return (
    <div
      className="fixed inset-0 z-40 modal-scrim flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nadios-guide-title"
    >
      <div
        className="w-full max-w-2xl rounded-xl surface-modal text-ink overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark size={30} />
            <div className="min-w-0">
              <h2
                id="nadios-guide-title"
                className="text-[16px] font-semibold tracking-tight text-ink"
              >
                {lang === "id"
                  ? "Cara Membaca NadiOS dalam 30 Detik"
                  : "Understand NadiOS in 30 Seconds"}
              </h2>
              <p className="text-[12px] text-body mt-0.5">
                {lang === "id"
                  ? "Every pulse. Every packet. Awasi kesehatan laptop dan keamanan internet tanpa pusing istilah teknis."
                  : "Every pulse. Every packet. Check PC health and internet activity without network jargon."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "id" ? "Tutup panduan" : "Close guide"}
            className="h-8 w-8 rounded-lg btn-secondary inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={15} weight="regular" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] max-h-[78dvh] overflow-y-auto cockpit-scroll">
          {/* Hairline-divided 2x2 Feature Guide (Zero Nested Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-[var(--border-subtle)]">
            {cards.map((card, idx) => {
              const IconComp = card.icon;
              return (
                <div
                  key={card.title}
                  className={`p-4 space-y-1.5 ${
                    idx % 2 === 1 ? "sm:border-l border-hairline" : ""
                  } ${idx >= 2 ? "sm:border-t border-hairline" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <IconComp
                      size={16}
                      weight="regular"
                      className="text-accent-safe shrink-0"
                    />
                    <h3 className="text-[13.5px] font-semibold text-ink">
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-[12px] leading-relaxed text-body">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-4 space-y-2.5 bg-well">
            <h3 className="text-[12.5px] font-semibold text-ink">
              {lang === "id"
                ? "Kamus Singkat Istilah di Layar"
                : "Plain-Language Mini Glossary"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-[11.5px]">
              {glossary.map((item) => (
                <div key={item.term} className="space-y-0.5">
                  <div className="font-semibold text-accent-safe">
                    {item.term}
                  </div>
                  <p className="text-body leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
            <div className="pt-1 text-[11px] text-muted-safe">
              {lang === "id"
                ? "Pintasan keyboard: [/] Cari aplikasi, [Spasi] Jeda atau Putar waktu, [Panah Kiri/Kanan] Mundur 1 detik"
                : "Shortcuts: [/] Search apps, [Space] Pause or Live timeline, [Left/Right] Step 1 second"}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onToggleSimulation();
              onClose();
            }}
            className="h-9 px-4 rounded-lg btn-primary text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Lightning size={15} weight="bold" />
            <span>
              {simulationActive
                ? lang === "id"
                  ? "Stop Simulasi"
                  : "Stop Demo"
                : lang === "id"
                  ? "Simulasi Aman"
                  : "Safe Demo"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg btn-secondary text-[12.5px] font-medium cursor-pointer whitespace-nowrap"
          >
            {lang === "id" ? "Mengerti, Mulai Pantau" : "Got It, Start Monitoring"}
          </button>
        </div>
      </div>
    </div>
  );
}
