import {
  ArrowDown,
  ArrowsOutSimple,
  ArrowUp,
  Check,
  Code,
  Crosshair,
  FolderSimple,
  GearSix,
  Globe,
  Lightning,
  Lock,
  LockKeyOpen,
  Pulse,
  ShieldSlash,
  Skull,
  Trash,
} from "@phosphor-icons/react";
import { useState } from "react";
import type {
  CaptureMode,
  ConnectionFlow,
  ProcessSummary,
  QuarantineEntry,
} from "../types/telemetry";
import { formatBytesPerSec, formatTotalBytes } from "../utils/formatters";
import {
  describeProcess,
  friendlyCountryName,
  friendlyProtocolInfo,
  type DetailMode,
  type UiLanguage,
  type UiTheme,
} from "../utils/friendlyLabels";
import { BrandMark } from "./BrandMark";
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
  isElevated?: boolean;
  onElevate?: () => void;
  captureMode?: CaptureMode;
  lang?: UiLanguage;
  detailMode?: DetailMode;
  theme?: UiTheme;
  embedded?: boolean;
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
  isElevated = true,
  onElevate,
  captureMode = "rawSocketActive",
  lang = "id",
  detailMode = "simple",
  theme = "dark",
  embedded = false,
}: FlowInspectorDrawerProps) {
  const [confirmKillPid, setConfirmKillPid] = useState<number | null>(null);

  const procFlows = selectedProcess
    ? flows.filter((f) => f.pid === selectedProcess.pid)
    : [];

  const matchedQuarantine = selectedProcess?.exePath
    ? quarantines.find(
        (q) =>
          q.exePath.toLowerCase() === selectedProcess.exePath.toLowerCase()
      ) ?? null
    : null;

  const procMeta = selectedProcess
    ? describeProcess(selectedProcess.name, selectedProcess.isProtected, lang)
    : null;

  const canBlockDirectly =
    isElevated || procMeta?.category === "simulation";

  const CategoryIcon =
    procMeta?.category === "simulation"
      ? Lightning
      : procMeta?.category === "windowsCore"
        ? GearSix
        : procMeta?.category === "devTool"
          ? Code
          : Globe;

  return (
    <aside
      className={`h-full flex flex-col min-h-0 overflow-hidden ${
        embedded ? "" : "rounded-xl surface-panel"
      }`}
    >
      {/* Architectural Underline Tab Rail (Zero Pill-in-Pill Nesting) */}
      <div className="border-b border-hairline shrink-0 px-2">
        <div className="grid grid-cols-3">
          <button
            type="button"
            onClick={() => onTabChange("inspector")}
            className={`relative h-10 px-2 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
              activeTab === "inspector"
                ? "text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <Crosshair
              size={13}
              weight={activeTab === "inspector" ? "fill" : "regular"}
              className={
                activeTab === "inspector"
                  ? "text-accent-safe shrink-0"
                  : "text-muted-safe shrink-0"
              }
            />
            <span className="truncate">
              <span className="xl:hidden">
                {lang === "id" ? "Detail" : "Details"}
              </span>
              <span className="hidden xl:inline">
                {lang === "id" ? "Detail Aplikasi" : "App Details"}
              </span>
            </span>
            {activeTab === "inspector" && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange("quarantine")}
            className={`relative h-10 px-2 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
              activeTab === "quarantine"
                ? "text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <ShieldSlash
              size={13}
              weight={activeTab === "quarantine" ? "fill" : "regular"}
              className={
                quarantines.length > 0
                  ? "text-danger-safe shrink-0"
                  : "text-muted-safe shrink-0"
              }
            />
            <span className="metric-mono truncate">
              {lang === "id"
                ? `Blokir (${quarantines.length})`
                : `Blocked (${quarantines.length})`}
            </span>
            {activeTab === "quarantine" && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange("seismograph")}
            className={`relative h-10 px-2 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
              activeTab === "seismograph"
                ? "text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <Pulse
              size={13}
              weight={activeTab === "seismograph" ? "fill" : "regular"}
              className={
                activeTab === "seismograph"
                  ? "text-accent-safe shrink-0"
                  : "text-muted-safe shrink-0"
              }
            />
            <span className="truncate">
              <span className="xl:hidden">
                {lang === "id" ? "Sensor" : "Pulse"}
              </span>
              <span className="hidden xl:inline">
                {lang === "id" ? "Sensor Nadi" : "Pulse Sensor"}
              </span>
            </span>
            {activeTab === "seismograph" && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent"
              />
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Drawer Body */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {activeTab === "seismograph" && (
          <div className="h-full min-h-[240px] lg:min-h-0 flex flex-col">
            <div className="px-4 py-2.5 border-b border-hairline flex items-center justify-between text-[12px] shrink-0">
              <span className="text-body font-medium">
                {lang === "id"
                  ? "Instrumen Denyut Jaringan Interaktif"
                  : "Interactive Network Pulse Instrument"}
              </span>
              <span className="metric-mono text-[11px] text-accent-safe font-semibold">
                {lang === "id" ? "Gerakkan Kursor" : "Hover / Scrub"}
              </span>
            </div>
            <div className="flex-1 min-h-[210px] lg:min-h-0 p-2">
              <HairlineSeismograph compact={false} theme={theme} lang={lang} />
            </div>
            <div className="px-4 py-2.5 border-t border-hairline text-[12px] text-body shrink-0">
              {lang === "id"
                ? "Arahkan kursor melintasi 12 bilah rekaman untuk memperbesar jejak lonjakan aktivitas jaringan."
                : "Move your pointer across the 12 recorded pulse slices to magnify past network spikes."}
            </div>
          </div>
        )}

        {activeTab === "quarantine" && (
          <div className="divide-y divide-[var(--border-subtle)]">
            <div className="px-4 py-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[14.5px] font-semibold text-ink">
                      {lang === "id"
                        ? "Aplikasi yang Diblokir Internetnya"
                        : "Firewall Quarantined Apps"}
                    </h3>
                    {quarantines.length > 0 && (
                      <span className="inline-flex items-center rounded-md px-2 h-5 text-[10.5px] font-semibold metric-mono pill-solid-crimson shrink-0">
                        {lang === "id" ? "DIBLOKIR" : "QUARANTINED"}
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-body leading-relaxed mt-1">
                    {lang === "id"
                      ? "Daftar aturan Windows Firewall buatan NadiOS. Klik Buka Blokir kapan saja untuk mengembalikan internet aplikasi."
                      : "Windows Firewall rules created by NadiOS. Click Unblock anytime to restore internet access."}
                  </p>
                </div>
                {quarantines.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAllQuarantines}
                    className="h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash size={13} weight="bold" />
                    <span>{lang === "id" ? "Buka Semua" : "Restore All"}</span>
                  </button>
                )}
              </div>
            </div>

            {quarantines.length === 0 ? (
              <div className="px-4 py-6 text-[13px] text-body leading-relaxed">
                {lang === "id"
                  ? "Belum ada aplikasi yang diblokir. Jika menemukan aplikasi mencurigakan, kamu bisa memutus internetnya dengan aman dari tab Detail Aplikasi."
                  : "No apps are currently blocked. Select any app in the list to restrict its internet access via Windows Firewall."}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {quarantines.map((entry) => {
                  const meta = describeProcess(entry.processName, false, lang);
                  return (
                    <div
                      key={entry.ruleId}
                      className="px-4 py-3 bg-[var(--danger-soft-bg)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BrandMark size={22} />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-ink truncate">
                              {meta.displayName}
                            </div>
                            <div className="text-[11px] metric-mono text-muted-safe truncate">
                              {entry.processName}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveQuarantine(entry.ruleId)}
                          className="h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <LockKeyOpen size={13} weight="bold" />
                          <span>
                            {lang === "id" ? "Buka Blokir" : "Unblock"}
                          </span>
                        </button>
                      </div>
                      {detailMode === "technical" && (
                        <div className="text-[11px] metric-mono text-muted-safe break-all">
                          {entry.exePath} ({entry.outboundRuleName})
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "inspector" && (
          <div>
            {!selectedProcess || !procMeta ? (
              <div className="p-5 space-y-3">
                <p className="text-[15px] text-ink font-semibold">
                  {lang === "id"
                    ? "Pilih salah satu aplikasi di sebelah kiri"
                    : "Select any application on the left"}
                </p>
                <p className="text-[13px] text-body leading-relaxed">
                  {lang === "id"
                    ? "Kamu akan melihat penjelasan fungsi aplikasi dalam bahasa sehari-hari, daftar negara tujuan koneksi, serta tombol aman untuk mengatur internetnya."
                    : "See a plain-language explanation of what the app does, every country it contacts, and safe one-click controls."}
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("seismograph")}
                  className="h-8 px-3.5 rounded-lg btn-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  {lang === "id"
                    ? "Lihat Sensor Denyut Jaringan"
                    : "Open Network Pulse Sensor"}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {/* Section 1: App Identity & Plain-Language Explanation */}
                <div className="px-4 py-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                          procMeta.category === "simulation"
                            ? "badge-danger"
                            : procMeta.category === "windowsCore"
                              ? "badge-neutral"
                              : "badge-accent"
                        }`}
                      >
                        <CategoryIcon size={20} weight="regular" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15.5px] font-semibold text-ink truncate">
                          {procMeta.displayName}
                        </h3>
                        <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium badge-accent mt-0.5 max-w-full truncate">
                          {procMeta.roleLabel}
                        </span>
                      </div>
                    </div>

                    {detailMode === "technical" && (
                      <span className="metric-mono text-[11px] text-muted-safe shrink-0">
                        PID {selectedProcess.pid}
                      </span>
                    )}
                  </div>

                  <p className="text-[12.5px] text-body leading-relaxed">
                    {procMeta.plainExplanation}
                  </p>
                </div>

                {/* Section 2: Hairline-Divided 3-Column Resource Strip (Zero Nested Boxes) */}
                <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] bg-paper">
                  <div className="px-3.5 py-2.5">
                    <span className="block text-[11px] text-muted-safe">
                      CPU
                    </span>
                    <span className="metric-mono text-[14px] text-ink font-semibold">
                      {selectedProcess.cpuPercent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <span className="block text-[11px] text-muted-safe">
                      RAM
                    </span>
                    <span className="metric-mono text-[14px] text-ink font-semibold">
                      {formatTotalBytes(selectedProcess.memoryBytes)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <span className="block text-[11px] text-muted-safe truncate">
                      {selectedProcess.totalSessionBytes > 0 ||
                      captureMode === "rawSocketActive"
                        ? lang === "id"
                          ? "Total Kuota"
                          : "Quota"
                        : lang === "id"
                          ? "Jalur Aktif"
                          : "Links"}
                    </span>
                    <span className="metric-mono text-[14px] text-accent-safe font-semibold">
                      {selectedProcess.totalSessionBytes > 0 ||
                      captureMode === "rawSocketActive"
                        ? formatTotalBytes(selectedProcess.totalSessionBytes)
                        : `${selectedProcess.activeSockets}`}
                    </span>
                  </div>
                </div>

                {/* Section 3: Guarded Remediation Controls & Brandkit Panel 7 Quarantine Seal */}
                <div className="px-4 py-3.5">
                  {selectedProcess.isProtected ? (
                    <div className="p-3 rounded-lg badge-accent flex items-start gap-2.5 text-[12.5px]">
                      <Lock
                        size={16}
                        weight="regular"
                        className="text-accent-safe shrink-0 mt-0.5"
                      />
                      <span className="leading-relaxed text-ink">
                        {lang === "id"
                          ? "Aman & Dikunci Otomatis: Ini adalah komponen resmi Windows. Tombol hentikan dan blokir sengaja dikunci agar sistem laptop tidak terganggu."
                          : "Protected Automatically: This is a core Windows component. Stop and Firewall buttons are locked so you cannot accidentally crash Windows."}
                      </span>
                    </div>
                  ) : selectedProcess.isQuarantined || matchedQuarantine ? (
                    /* Brandkit Panel 7 Machined Quarantine Capsule */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg bg-paper border border-strong-safe">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BrandMark size={24} />
                          <span className="inline-flex items-center rounded-md px-2.5 h-6 text-[11px] font-semibold metric-mono pill-solid-crimson shrink-0">
                            {lang === "id" ? "DIBLOKIR" : "QUARANTINED"}
                          </span>
                        </div>
                        {matchedQuarantine && (
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveQuarantine(matchedQuarantine.ruleId)
                            }
                            className="h-7 px-2.5 rounded-md btn-primary text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <LockKeyOpen size={13} weight="bold" />
                            <span>
                              {lang === "id" ? "Buka Blokir" : "Unblock"}
                            </span>
                          </button>
                        )}
                      </div>
                      <p className="text-[12.5px] text-body leading-relaxed">
                        {lang === "id"
                          ? "Internet aplikasi ini sedang diputus oleh Firewall NadiOS."
                          : "This app's internet access is currently blocked by NadiOS."}
                      </p>
                    </div>
                  ) : confirmKillPid === selectedProcess.pid ? (
                    <div className="space-y-2.5 p-3 rounded-lg badge-warn">
                      <p className="text-[12.5px] text-warn-safe font-medium leading-snug">
                        {lang === "id"
                          ? `Yakin ingin menghentikan paksa ${procMeta.displayName}? Pekerjaan yang belum disimpan di dalam aplikasi itu bisa hilang.`
                          : `Force-stop ${procMeta.displayName}? Unsaved work inside that application may be lost.`}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onKillProcess(
                              selectedProcess.pid,
                              selectedProcess.name
                            );
                            setConfirmKillPid(null);
                          }}
                          className="h-8 px-3 rounded-lg btn-danger-solid text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Check size={13} weight="bold" />
                          <span>
                            {lang === "id"
                              ? "Ya, Hentikan"
                              : "Yes, Stop App"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmKillPid(null)}
                          className="h-8 px-3 rounded-lg btn-secondary text-[12px] font-medium text-ink cursor-pointer whitespace-nowrap"
                        >
                          {lang === "id" ? "Batal" : "Cancel"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedProcess.exePath &&
                          (canBlockDirectly ? (
                            <button
                              type="button"
                              onClick={() =>
                                onQuarantine(
                                  selectedProcess.exePath,
                                  selectedProcess.name
                                )
                              }
                              className="h-8 px-3.5 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <ShieldSlash size={14} weight="bold" />
                              <span>
                                {lang === "id"
                                  ? "Blokir Internet"
                                  : "Block Internet"}
                              </span>
                            </button>
                          ) : (
                            onElevate && (
                              <button
                                type="button"
                                onClick={onElevate}
                                title={
                                  lang === "id"
                                    ? "Aturan Windows Firewall memerlukan izin Administrator"
                                    : "Windows Firewall rules require Administrator mode"
                                }
                                className="h-8 px-3.5 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <ArrowsOutSimple size={13} weight="bold" />
                                <span>
                                  {lang === "id" ? "Mode Admin" : "Admin Mode"}
                                </span>
                              </button>
                            )
                          ))}

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmKillPid(selectedProcess.pid)
                          }
                          className="h-8 px-3 rounded-lg badge-danger text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                        >
                          <Skull size={14} weight="regular" />
                          <span>
                            {lang === "id"
                              ? "Hentikan Aplikasi"
                              : "Stop App"}
                          </span>
                        </button>
                      </div>
                      <p className="text-[11.5px] text-muted-safe leading-snug">
                        {canBlockDirectly
                          ? lang === "id"
                            ? "Blokir Internet hanya memutus jaringan aplikasi ini dan bisa dibuka kembali 1 klik di tab Blokir."
                            : "Block Internet restricts network access only and can be undone anytime in the Blocked tab."
                          : lang === "id"
                            ? "Aktifkan Mode Admin jika ingin memblokir internet aplikasi asli lewat Windows Firewall."
                            : "Switch to Admin Mode to block real apps in Windows Firewall."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Section 4: Open Connections Breakdown (Hairline-Divided Rows) */}
                <div>
                  <div className="px-4 py-2.5 flex items-center justify-between text-[12.5px] border-b border-hairline">
                    <span className="font-semibold text-ink">
                      {lang === "id"
                        ? "Server Tujuan yang Dihubungi"
                        : "Connected Destination Servers"}
                    </span>
                    <span className="metric-mono text-[11.5px] text-muted-safe">
                      {lang === "id"
                        ? `${procFlows.length} koneksi`
                        : `${procFlows.length} links`}
                    </span>
                  </div>

                  {procFlows.length === 0 ? (
                    <div className="px-4 py-4 text-[12.5px] text-body leading-relaxed">
                      {lang === "id"
                        ? "Aplikasi ini sedang tidak membuka sambungan internet keluar pada detik ini."
                        : "This application has no active external connections on this second."}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {procFlows.map((flow) => {
                        const proto = friendlyProtocolInfo(flow.protocol, lang);
                        const country = friendlyCountryName(
                          flow.countryCode,
                          lang
                        );
                        const combined =
                          flow.bytesUpPerSec + flow.bytesDownPerSec;
                        return (
                          <div
                            key={flow.flowId}
                            className="px-4 py-2.5 space-y-1 text-[12px] hover:bg-well transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="metric-mono text-ink font-semibold truncate">
                                {flow.domain ?? flow.remoteAddr}
                              </span>
                              <span
                                className="rounded-md px-2 py-0.5 text-[10.5px] font-medium badge-accent shrink-0"
                                title={proto.explanation}
                              >
                                {detailMode === "simple"
                                  ? proto.friendlyLabel
                                  : proto.shortLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[12px] text-body">
                              <span className="truncate">
                                {country}
                                {detailMode === "technical"
                                  ? ` (${flow.remoteAddr}:${flow.remotePort})`
                                  : ""}
                              </span>

                              {combined > 0 ? (
                                <span className="inline-flex items-center gap-2 metric-mono text-[11px] text-ink shrink-0">
                                  <span className="inline-flex items-center gap-0.5 text-accent-safe font-medium">
                                    <ArrowDown size={11} weight="regular" />
                                    {formatBytesPerSec(flow.bytesDownPerSec)}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 text-muted-safe">
                                    <ArrowUp size={11} weight="regular" />
                                    {formatBytesPerSec(flow.bytesUpPerSec)}
                                  </span>
                                </span>
                              ) : (
                                <span className="metric-mono text-[11px] text-muted-safe shrink-0">
                                  {lang === "id" ? "Terhubung" : "Connected"}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Section 5: Progressive Disclosure for Raw Executable & File Path */}
                <details
                  open={detailMode === "technical"}
                  className="px-4 py-3 text-[12px]"
                >
                  <summary className="cursor-pointer font-medium text-muted-safe hover:text-ink flex items-center gap-1.5 select-none">
                    <FolderSimple size={14} weight="regular" />
                    <span>
                      {lang === "id"
                        ? "Info Teknis & Lokasi File Program"
                        : "Technical Info & Program File Path"}
                    </span>
                  </summary>
                  <div className="mt-2.5 pt-2.5 border-t border-hairline space-y-1 text-[11px] metric-mono text-body break-all">
                    <div>
                      {selectedProcess.name} (PID {selectedProcess.pid})
                    </div>
                    <div className="text-muted-safe">
                      {selectedProcess.exePath ||
                        (lang === "id"
                          ? "Lokasi sistem tertutup (proses kernel)"
                          : "Kernel or restricted system path")}
                    </div>
                  </div>
                </details>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
