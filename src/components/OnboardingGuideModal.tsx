import {
  ClockCounterClockwise,
  Cpu,
  GlobeHemisphereEast,
  HardDrive,
  Lightning,
  ShieldCheck,
  ShieldWarning,
  WifiHigh,
  X,
} from "@phosphor-icons/react";
import { useEffect } from "react";
import type { TelemetrySnapshot } from "../types/telemetry";
import { formatBytesPerSec, formatGigabytes } from "../utils/formatters";
import type { UiLanguage } from "../utils/friendlyLabels";

interface WelcomeQuickStartBannerProps {
  lang: UiLanguage;
  headline: string;
  hasAlerts: boolean;
  isElevated: boolean;
  onDismiss?: () => void;
  snapshot?: TelemetrySnapshot;
  compact?: boolean;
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

  return (
    <section
      aria-label={
        lang === "id"
          ? "Ringkasan kesehatan laptop dan jaringan"
          : "PC and network health summary"
      }
      className={`shrink-0 rounded-2xl surface-panel ${
        compact ? "px-4 py-2.5" : "px-4 py-3 lg:px-5 lg:py-3.5"
      } ${
        hasAlerts
          ? "border-[var(--danger-soft-border)]"
          : "border-[var(--border-subtle)]"
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Human Headline & Plain Story */}
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
              hasAlerts ? "badge-danger" : "badge-accent"
            }`}
          >
            {hasAlerts ? (
              <ShieldWarning size={20} weight="regular" />
            ) : (
              <ShieldCheck size={20} weight="regular" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[15px] lg:text-[16px] font-semibold tracking-tight text-ink">
                {hasAlerts
                  ? lang === "id"
                    ? "Ada Aktivitas yang Perlu Kamu Periksa"
                    : "Activity Needs Your Attention"
                  : lang === "id"
                    ? "Laptop Kamu Aman & Terpantau"
                    : "Your PC is Safe & Monitored"}
              </h1>
              {!isElevated && (
                <span className="text-[11.5px] text-muted-safe">
                  {lang === "id"
                    ? "(Mode Standar aktif: klik Mode Admin di atas untuk kecepatan KB/s & Firewall)"
                    : "(Standard Mode active: click Admin Mode above for KB/s meters & Firewall)"}
                </span>
              )}
            </div>

            <p className="text-[13px] text-body truncate mt-0.5">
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
        </div>

        {/* 3 Friendly Visual Health Mini-Tiles */}
        <div className="flex items-center gap-2 min-w-0 w-full lg:w-auto lg:shrink-0">
          {snapshot && (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 flex-1 lg:flex-initial min-w-0">
              <div
                className="rounded-xl surface-subtle px-2.5 sm:px-3 py-1.5 min-w-0 sm:min-w-[104px]"
                title={
                  lang === "id"
                    ? "Pemakaian tenaga prosesor (CPU) laptop saat ini"
                    : "Current laptop processor (CPU) load"
                }
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] text-muted-safe">
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <Cpu size={12} weight="regular" className="text-accent-safe" />
                    <span>CPU</span>
                  </span>
                  <span className="truncate">{cpuWord}</span>
                </div>
                <div className="metric-mono text-[12.5px] sm:text-[14px] font-semibold text-ink mt-0.5 truncate">
                  {cpuVal.toFixed(1)}%
                </div>
              </div>

              <div
                className="rounded-xl surface-subtle px-2.5 sm:px-3 py-1.5 min-w-0 sm:min-w-[114px]"
                title={
                  lang === "id"
                    ? "Memori RAM yang sedang dipakai aplikasi dari kapasitas total"
                    : "Active system memory (RAM) used out of total capacity"
                }
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] text-muted-safe">
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <HardDrive
                      size={12}
                      weight="regular"
                      className="text-accent-safe"
                    />
                    <span>RAM</span>
                  </span>
                  <span className="truncate">{ramWord}</span>
                </div>
                <div className="metric-mono text-[12.5px] sm:text-[14px] font-semibold text-ink mt-0.5 truncate">
                  {ramUsed}/{ramTotal} GB
                </div>
              </div>

              <div
                className="rounded-xl surface-subtle px-2.5 sm:px-3 py-1.5 min-w-0 sm:min-w-[114px]"
                title={
                  lang === "id"
                    ? "Total kecepatan lalu lintas internet masuk dan keluar"
                    : "Combined download and upload internet speed"
                }
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] text-muted-safe">
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <WifiHigh
                      size={12}
                      weight="regular"
                      className="text-accent-safe"
                    />
                    <span className="truncate">Internet</span>
                  </span>
                  <span className="hidden sm:inline truncate">
                    {externalCount > 0
                      ? lang === "id"
                        ? "Aktif"
                        : "Active"
                      : lang === "id"
                        ? "Tenang"
                        : "Idle"}
                  </span>
                </div>
                <div className="metric-mono text-[12.5px] sm:text-[14px] font-semibold text-accent-safe mt-0.5 truncate">
                  {totalNet > 0
                    ? formatBytesPerSec(totalNet)
                    : snapshot.captureMode === "socketTableOnly"
                      ? `${externalCount} ${
                          lang === "id" ? "koneksi" : "links"
                        }`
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
              title={
                lang === "id"
                  ? "Sembunyikan ringkasan atas"
                  : "Collapse top summary card"
              }
              className="h-8 w-8 rounded-xl btn-secondary inline-flex items-center justify-center cursor-pointer shrink-0"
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
            title: "Lihat Aplikasi Ngobrol ke Mana",
            body: "Klik salah satu kartu aplikasi atau garis di Peta Koneksi untuk tahu ke negara dan situs mana laptopmu terhubung dalam bahasa sehari-hari.",
          },
          {
            icon: ShieldWarning,
            title: "Kenali Peringatan Otomatis",
            body: "NadiOS memberi tahu jika ada program yang diam-diam mengirim data besar saat laptop ditinggal atau memakai jalur port asing.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Putar Waktu Saat Laptop Ngelag",
            body: "Geser grafik Mesin Waktu 15 Menit di bawah ke arah kiri untuk memeriksa aplikasi apa yang membuat laptop lambat beberapa menit lalu.",
          },
          {
            icon: ShieldCheck,
            title: "Blokir Aman Tanpa Takut Rusak",
            body: "Komponen penting Windows dikunci otomatis agar tidak salah matikan. Blokir internet aplikasi lewat Firewall bisa dibuka kembali 1 klik.",
          },
        ]
      : [
          {
            icon: GlobeHemisphereEast,
            title: "See Which App Talks Where",
            body: "Click any app card or blue arc on the Live Map to see the exact website and country your PC is talking to in plain words.",
          },
          {
            icon: ShieldWarning,
            title: "Catch Suspicious Behavior Early",
            body: "NadiOS automatically flags apps that upload heavy data while you step away from your PC or connect to unusual foreign ports.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Rewind 15 Minutes After a Lag Spike",
            body: "Drag the bottom Time Machine bar to the left (or click Jump to Issue) to inspect what slowed down your PC minutes ago.",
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
            term: "Mode Standar vs Mode Admin",
            desc: "Mode Standar langsung berjalan tanpa izin khusus. Mode Admin mengaktifkan penghitung kecepatan KB/s akurat dan nama situs lengkap.",
          },
          {
            term: "Web Aman (HTTPS / QUIC)",
            desc: "Jalur komunikasi terenkripsi resmi yang dipakai browser, Discord, Spotify, dan YouTube. Sangat wajar dan aman.",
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
      className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nadios-guide-title"
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl surface-modal text-ink overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="nadios-guide-title"
              className="text-[16px] sm:text-[17px] font-semibold tracking-tight text-ink"
            >
              {lang === "id"
                ? "Cara Membaca NadiOS dalam 30 Detik"
                : "Understand NadiOS in 30 Seconds"}
            </h2>
            <p className="text-[12.5px] text-body mt-0.5">
              {lang === "id"
                ? "Dirancang agar siapa pun bisa memantau kesehatan laptop dan keamanan internet tanpa pusing istilah teknis."
                : "Built so anyone can check PC health and internet activity without needing network engineering jargon."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "id" ? "Tutup panduan" : "Close guide"}
            className="h-9 w-9 rounded-xl btn-secondary inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={16} weight="regular" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto cockpit-scroll flex-1 min-h-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cards.map((card) => {
              const IconComp = card.icon;
              return (
                <div
                  key={card.title}
                  className="p-3.5 rounded-xl surface-subtle space-y-1.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-xl badge-accent flex items-center justify-center shrink-0">
                      <IconComp size={15} weight="regular" />
                    </div>
                    <h3 className="text-[13.5px] font-semibold text-ink">
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-[12px] leading-snug text-body">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl surface-subtle p-3.5 space-y-2">
            <h3 className="text-[13px] font-semibold text-ink">
              {lang === "id"
                ? "Kamus Singkat Istilah di Layar"
                : "Plain-Language Mini Glossary"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
              {glossary.map((item) => (
                <div key={item.term} className="space-y-0.5">
                  <div className="font-semibold text-accent-safe">
                    {item.term}
                  </div>
                  <p className="text-body leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11.5px] text-muted-safe">
            {lang === "id"
              ? "Pintasan keyboard: [/] Cari aplikasi  [Spasi] Jeda/Putar waktu  [Panah Kiri/Kanan] Mundur 1 detik"
              : "Shortcuts: [/] Search apps  [Space] Pause/Live timeline  [Left/Right] Step 1 second"}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-hairline surface-subtle flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleSimulation();
              onClose();
            }}
            className="h-9 px-4 rounded-xl bg-[#06b6d4] text-[#09090b] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            <Lightning size={15} weight="regular" />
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
            className="h-9 px-4 rounded-xl btn-secondary text-[13px] font-medium text-ink cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            {lang === "id"
              ? "Mengerti, Mulai Pantau"
              : "Got It, Start Monitoring"}
          </button>
        </div>
      </div>
    </div>
  );
}
