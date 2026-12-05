import {
  ClockCounterClockwise,
  GlobeHemisphereEast,
  Info,
  Lightning,
  Question,
  ShieldCheck,
  ShieldWarning,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { useEffect } from "react";
import type { UiLanguage } from "../utils/friendlyLabels";

interface WelcomeQuickStartBannerProps {
  lang: UiLanguage;
  headline: string;
  hasAlerts: boolean;
  simulationActive: boolean;
  isElevated: boolean;
  onToggleSimulation: () => void;
  onOpenGuide: () => void;
  onElevate: () => void;
  onDismiss: () => void;
}

export function WelcomeQuickStartBanner({
  lang,
  headline,
  hasAlerts,
  simulationActive,
  isElevated,
  onToggleSimulation,
  onOpenGuide,
  onElevate,
  onDismiss,
}: WelcomeQuickStartBannerProps) {
  return (
    <div
      className={`shrink-0 border-b px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-[12px] ${
        hasAlerts
          ? "bg-[#f43f5e]/10 border-b-[#f43f5e]/35 border-l-2 border-l-[#f43f5e]"
          : "bg-[#0f1216] border-b-white/[0.08] border-l-2 border-l-[#06b6d4]"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {hasAlerts ? (
          <ShieldWarning
            size={16}
            weight="regular"
            className="text-[#f43f5e] shrink-0"
          />
        ) : (
          <Sparkle
            size={16}
            weight="regular"
            className="text-[#06b6d4] shrink-0"
          />
        )}
        <div className="min-w-0">
          <span className="font-medium text-[#f4f4f5] mr-2">
            {hasAlerts
              ? lang === "id"
                ? "Perhatian Keamanan:"
                : "Security Notice:"
              : lang === "id"
                ? "Ringkasan Langsung:"
                : "Live Summary:"}
          </span>
          <span className="text-[#94a3b8]">{headline}</span>
          {!isElevated && !simulationActive && (
            <span className="hidden xl:inline text-[#64748b] ml-2">
              {lang === "id"
                ? "(Mode Standar aktif: klik Mode Admin di atas jika ingin melihat angka KB/s tiap aplikasi)"
                : "(Standard Mode active: click Admin Mode above for per-app KB/s speed meters)"}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleSimulation}
          className={`h-7 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap ${
            simulationActive
              ? "bg-[#f43f5e] text-[#09090b] hover:bg-[#fb7185]"
              : "bg-[#06b6d4] text-[#09090b] hover:bg-[#22d3ee]"
          }`}
        >
          <Lightning size={13} weight="regular" />
          <span>
            {simulationActive
              ? lang === "id"
                ? "Matikan Simulasi"
                : "Stop Demo Sim"
              : lang === "id"
                ? "Coba Simulasi Aman"
                : "Try Safe Demo"}
          </span>
        </button>

        {!isElevated && (
          <button
            type="button"
            onClick={onElevate}
            className="hidden sm:inline-flex h-7 px-2.5 rounded-md bg-[#161b22] border border-[#f59e0b]/40 text-[#f59e0b] text-[11px] font-medium items-center gap-1.5 cursor-pointer hover:bg-[#f59e0b]/12 active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            <Info size={13} weight="regular" />
            <span>
              {lang === "id" ? "Buka Detail Admin" : "Enable Admin Detail"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenGuide}
          className="h-7 px-2.5 rounded-md bg-[#161b22] border border-white/[0.14] text-[#f4f4f5] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:border-[#06b6d4]/50 active:scale-[0.98] transition-colors whitespace-nowrap"
        >
          <Question size={13} weight="regular" className="text-[#06b6d4]" />
          <span>{lang === "id" ? "Cara Pakai" : "Quick Guide"}</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={
            lang === "id" ? "Sembunyikan bilah sambutan" : "Hide welcome bar"
          }
          title={
            lang === "id"
              ? "Sembunyikan (bisa dibuka lagi lewat tombol Panduan)"
              : "Hide banner (reopen anytime via Guide)"
          }
          className="h-7 w-7 rounded-md bg-transparent text-[#94a3b8] hover:text-[#f4f4f5] hover:bg-[#161b22] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <X size={14} weight="regular" />
        </button>
      </div>
    </div>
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
            body: "Lihat garis biru pada Peta Koneksi atau klik nama aplikasi di tabel bawah untuk tahu ke negara dan situs mana laptopmu mengirim data.",
          },
          {
            icon: ShieldWarning,
            title: "Kenali Peringatan Otomatis",
            body: "NadiOS memberi tahu jika ada program yang diam-diam mengirim data besar saat laptop ditinggal atau membuka jalur port asing.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Putar Waktu Saat Laptop Ngelag",
            body: "Geser grafik Mesin Waktu 15 Menit di bagian paling bawah ke arah kiri untuk melihat aplikasi penyebab lag beberapa menit lalu.",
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
            body: "Click any blue arc on the World Map or any app row below to see the exact website and country your PC is talking to in plain words.",
          },
          {
            icon: ShieldWarning,
            title: "Catch Suspicious Behavior Early",
            body: "NadiOS automatically flags apps that upload heavy data while you step away from your PC or connect to unusual foreign ports.",
          },
          {
            icon: ClockCounterClockwise,
            title: "Rewind 15 Minutes After a Lag Spike",
            body: "Drag the bottom Time Machine graph to the left (or click Jump to Issue) to inspect what slowed down your PC minutes ago.",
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
            desc: "Mode Standar langsung berjalan tanpa izin khusus. Mode Admin mengaktifkan penghitung kecepatan KB/s akurat dan pembaca nama situs (SNI).",
          },
          {
            term: "Web Aman (HTTPS / QUIC)",
            desc: "Jalur komunikasi terenkripsi resmi yang dipakai browser, Discord, Spotify, dan YouTube. Sangat wajar.",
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
      className="fixed inset-0 z-40 bg-[#09090b]/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nadios-guide-title"
    >
      <div
        className="w-full max-w-2xl rounded-md border border-white/[0.15] surface-modal text-[#f4f4f5] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2
              id="nadios-guide-title"
              className="text-[15px] font-semibold tracking-tight text-[#f4f4f5]"
            >
              {lang === "id"
                ? "Cara Membaca NadiOS dalam 30 Detik"
                : "Understand NadiOS in 30 Seconds"}
            </h2>
            <p className="text-[12px] text-[#94a3b8]">
              {lang === "id"
                ? "Dirancang agar siapa pun bisa mengawasi kesehatan laptop dan keamanan internet tanpa pusing istilah teknis."
                : "Built so anyone can check PC health and internet activity without needing network engineering jargon."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "id" ? "Tutup panduan" : "Close guide"}
            className="h-8 w-8 rounded-md bg-[#161b22] border border-white/[0.12] text-[#94a3b8] hover:text-[#f4f4f5] inline-flex items-center justify-center cursor-pointer"
          >
            <X size={15} weight="regular" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75dvh] overflow-y-auto cockpit-scroll">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cards.map((card) => {
              const IconComp = card.icon;
              return (
                <div
                  key={card.title}
                  className="p-3.5 rounded-md bg-[#09090b] border border-white/[0.08] space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-md bg-[#06b6d4]/14 border border-[#06b6d4]/35 flex items-center justify-center shrink-0">
                      <IconComp
                        size={15}
                        weight="regular"
                        className="text-[#06b6d4]"
                      />
                    </div>
                    <h3 className="text-[13px] font-semibold text-[#f4f4f5]">
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#94a3b8]">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-md bg-[#09090b] border border-white/[0.08] p-3.5 space-y-2.5">
            <h3 className="text-[12px] font-semibold text-[#f4f4f5]">
              {lang === "id"
                ? "Kamus Singkat Istilah di Layar"
                : "Plain-Language Mini Glossary"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              {glossary.map((item) => (
                <div key={item.term} className="space-y-0.5">
                  <div className="font-medium text-[#06b6d4]">{item.term}</div>
                  <p className="text-[#94a3b8] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b]">
            <span>
              {lang === "id"
                ? "Pintasan keyboard: [/] Cari aplikasi  [Spasi] Jeda/Putar waktu  [Panah Kiri/Kanan] Mundur 1 detik"
                : "Shortcuts: [/] Search apps  [Space] Pause/Live timeline  [Left/Right] Step 1 second"}
            </span>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/[0.08] bg-[#161b22]/60 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onToggleSimulation();
              onClose();
            }}
            className="h-8 px-3.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            <Lightning size={14} weight="regular" />
            <span>
              {simulationActive
                ? lang === "id"
                  ? "Matikan Simulasi Latihan"
                  : "Stop Safe Simulation"
                : lang === "id"
                  ? "Praktikkan dengan Simulasi Aman"
                  : "Practice with Safe Demo"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-md bg-[#09090b] border border-white/[0.15] text-[12px] font-medium text-[#f4f4f5] hover:border-[#06b6d4]/50 cursor-pointer active:scale-[0.98] transition-colors whitespace-nowrap"
          >
            {lang === "id" ? "Mengerti, Mulai Pantau" : "Got It, Start Monitoring"}
          </button>
        </div>
      </div>
    </div>
  );
}
