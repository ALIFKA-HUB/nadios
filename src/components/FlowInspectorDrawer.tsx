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
        embedded ? "" : "rounded-2xl surface-panel"
      }`}
    >
      {/* Clean Segmented Tab Switcher */}
      <div className="px-3.5 py-2.5 border-b border-hairline shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl surface-subtle">
          <button
            type="button"
            onClick={() => onTabChange("inspector")}
            className={`h-8 px-2 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-all active:scale-[0.98] ${
              activeTab === "inspector"
                ? "surface-panel text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <Crosshair
              size={13}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <span className="truncate">
              <span className="xl:hidden">
                {lang === "id" ? "Detail" : "Details"}
              </span>
              <span className="hidden xl:inline">
                {lang === "id" ? "Detail Aplikasi" : "App Details"}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange("quarantine")}
            className={`h-8 px-2 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-all active:scale-[0.98] ${
              activeTab === "quarantine"
                ? "surface-panel text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <ShieldSlash
              size={13}
              weight="regular"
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
          </button>

          <button
            type="button"
            onClick={() => onTabChange("seismograph")}
            className={`h-8 px-2 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-all active:scale-[0.98] ${
              activeTab === "seismograph"
                ? "surface-panel text-ink font-semibold"
                : "text-body hover:text-ink font-medium"
            }`}
          >
            <Pulse
              size={13}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <span className="truncate">
              <span className="xl:hidden">
                {lang === "id" ? "Sensor" : "Pulse"}
              </span>
              <span className="hidden xl:inline">
                {lang === "id" ? "Sensor Nadi" : "Pulse Sensor"}
              </span>
            </span>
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
                {lang === "id" ? "GERAKKAN KURSOR" : "HOVER / SCRUB"}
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
          <div className="p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">
                  {lang === "id"
                    ? "Aplikasi yang Diblokir Internetnya"
                    : "Firewall Quarantined Apps"}
                </h3>
                <p className="text-[12.5px] text-body leading-relaxed mt-0.5">
                  {lang === "id"
                    ? "Daftar aturan Windows Firewall buatan NadiOS. Klik Buka Blokir kapan saja untuk mengembalikan internet aplikasi."
                    : "Windows Firewall rules created by NadiOS. Click Unblock anytime to restore internet access."}
                </p>
              </div>
              {quarantines.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAllQuarantines}
                  className="h-8 px-3 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Trash size={13} weight="regular" />
                  <span>{lang === "id" ? "Buka Semua" : "Restore All"}</span>
                </button>
              )}
            </div>

            {quarantines.length === 0 ? (
              <div className="p-4 rounded-xl surface-subtle text-[13px] text-body leading-relaxed">
                {lang === "id"
                  ? "Belum ada aplikasi yang diblokir. Jika menemukan aplikasi mencurigakan, kamu bisa memutus internetnya dengan aman dari tab Detail Aplikasi."
                  : "No apps are currently blocked. Select any app in the list to restrict its internet access via Windows Firewall."}
              </div>
            ) : (
              <div className="space-y-2.5">
                {quarantines.map((entry) => {
                  const meta = describeProcess(entry.processName, false, lang);
                  return (
                    <div
                      key={entry.ruleId}
                      className="p-3.5 rounded-xl surface-subtle space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-ink truncate">
                            {meta.displayName}
                          </div>
                          <div className="text-[11px] metric-mono text-muted-safe truncate">
                            {entry.processName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveQuarantine(entry.ruleId)}
                          className="h-8 px-3 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap shrink-0"
                        >
                          <LockKeyOpen size={13} weight="regular" />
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
          <div className="p-4 space-y-3.5">
            {!selectedProcess || !procMeta ? (
              <div className="p-5 rounded-xl surface-subtle space-y-3">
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
                  className="h-8 px-3.5 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                >
                  {lang === "id"
                    ? "Lihat Sensor Denyut Jaringan"
                    : "Open Network Pulse Sensor"}
                </button>
              </div>
            ) : (
              <>
                {/* App Identity & Friendly Explanation */}
                <div className="rounded-xl surface-subtle p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                          procMeta.category === "simulation"
                            ? "badge-danger"
                            : procMeta.category === "windowsCore"
                              ? "badge-neutral"
                              : "badge-accent"
                        }`}
                      >
                        <CategoryIcon size={21} weight="regular" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[16px] font-semibold text-ink truncate">
                          {procMeta.displayName}
                        </h3>
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium badge-accent mt-0.5 max-w-full truncate">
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

                  <p className="text-[13px] text-body leading-relaxed">
                    {procMeta.plainExplanation}
                  </p>

                  {/* 3 Scannable Resource Tiles */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-xl surface-panel px-3 py-2">
                      <span className="block text-[11px] text-muted-safe">
                        CPU
                      </span>
                      <span className="metric-mono text-[14px] text-ink font-semibold">
                        {selectedProcess.cpuPercent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="rounded-xl surface-panel px-3 py-2">
                      <span className="block text-[11px] text-muted-safe">
                        RAM
                      </span>
                      <span className="metric-mono text-[14px] text-ink font-semibold">
                        {formatTotalBytes(selectedProcess.memoryBytes)}
                      </span>
                    </div>
                    <div className="rounded-xl surface-panel px-3 py-2">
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
                </div>

                {/* Guarded Remediation Controls */}
                {selectedProcess.isProtected ? (
                  <div className="p-3.5 rounded-xl badge-accent flex items-start gap-2.5 text-[12.5px]">
                    <Lock
                      size={17}
                      weight="regular"
                      className="shrink-0 mt-0.5"
                    />
                    <span className="leading-relaxed text-ink">
                      {lang === "id"
                        ? "Aman & Dikunci Otomatis: Ini adalah komponen resmi Windows. Tombol hentikan dan blokir sengaja dikunci agar sistem laptop tidak terganggu."
                        : "Protected Automatically: This is a core Windows component. Stop and Firewall buttons are locked so you cannot accidentally crash Windows."}
                    </span>
                  </div>
                ) : selectedProcess.isQuarantined || matchedQuarantine ? (
                  <div className="p-3.5 rounded-xl badge-danger space-y-2.5">
                    <div className="text-[13px] text-ink font-semibold">
                      {lang === "id"
                        ? "Internet aplikasi ini sedang diputus oleh Firewall NadiOS."
                        : "This app's internet access is currently blocked by NadiOS."}
                    </div>
                    {matchedQuarantine && (
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveQuarantine(matchedQuarantine.ruleId)
                        }
                        className="h-8 px-3.5 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                      >
                        <LockKeyOpen size={14} weight="regular" />
                        <span>
                          {lang === "id" ? "Buka Blokir" : "Unblock"}
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl surface-subtle p-3.5 space-y-2.5">
                    {confirmKillPid === selectedProcess.pid ? (
                      <div className="space-y-2.5">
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
                            className="h-8 px-3 rounded-xl bg-[#f43f5e] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                          >
                            <Check size={13} weight="regular" />
                            <span>
                              {lang === "id"
                                ? "Ya, Hentikan"
                                : "Yes, Stop App"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmKillPid(null)}
                            className="h-8 px-3 rounded-xl btn-secondary text-[12px] font-medium text-ink cursor-pointer whitespace-nowrap"
                          >
                            {lang === "id" ? "Batal" : "Cancel"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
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
                                className="h-8 px-3.5 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                              >
                                <ShieldSlash size={14} weight="regular" />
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
                                  className="h-8 px-3.5 rounded-xl bg-[#06b6d4] text-[#09090b] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                                >
                                  <ArrowsOutSimple size={13} weight="regular" />
                                  <span>
                                    {lang === "id"
                                      ? "Mode Admin"
                                      : "Admin Mode"}
                                  </span>
                                </button>
                              )
                            ))}

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmKillPid(selectedProcess.pid)
                            }
                            className="h-8 px-3 rounded-xl badge-danger text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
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
                      </>
                    )}
                  </div>
                )}

                {/* Open Connections Breakdown */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12.5px]">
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
                    <div className="p-3.5 rounded-xl surface-subtle text-[12.5px] text-body leading-relaxed">
                      {lang === "id"
                        ? "Aplikasi ini sedang tidak membuka sambungan internet keluar pada detik ini."
                        : "This application has no active external connections on this second."}
                    </div>
                  ) : (
                    <div className="space-y-2">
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
                            className="p-3 rounded-xl surface-subtle space-y-1.5 text-[12px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="metric-mono text-ink font-semibold truncate">
                                {flow.domain ?? flow.remoteAddr}
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 text-[10.5px] font-medium badge-accent shrink-0"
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

                {/* Progressive Disclosure for Raw Executable & File Path */}
                <details
                  open={detailMode === "technical"}
                  className="rounded-xl surface-subtle px-3.5 py-2.5 text-[12px]"
                >
                  <summary className="cursor-pointer font-medium text-muted-safe hover:text-ink flex items-center gap-1.5 select-none">
                    <FolderSimple size={14} weight="regular" />
                    <span>
                      {lang === "id"
                        ? "Info Teknis & Lokasi File Program"
                        : "Technical Info & Program File Path"}
                    </span>
                  </summary>
                  <div className="mt-2 pt-2 border-t border-hairline space-y-1 text-[11px] metric-mono text-body break-all">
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
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
