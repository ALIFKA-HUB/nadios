import {
  ArrowDown,
  ArrowsOutSimple,
  ArrowUp,
  Check,
  Crosshair,
  FolderSimple,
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

  return (
    <aside className="h-full surface-panel border-l border-white/[0.08] flex flex-col min-h-0">
      {/* Friendly 3-Column Tab Header (Fits 341px at 1024px without clipping) */}
      <div className="px-2 py-1.5 border-b border-white/[0.08] grid grid-cols-3 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("inspector")}
          className={`h-7 px-1.5 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate transition-colors active:scale-[0.98] ${
            activeTab === "inspector"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5] border border-transparent"
          }`}
        >
          <Crosshair size={12} weight="regular" className="text-[#06b6d4] shrink-0" />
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
          className={`h-7 px-1.5 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate transition-colors active:scale-[0.98] ${
            activeTab === "quarantine"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5] border border-transparent"
          }`}
        >
          <ShieldSlash
            size={12}
            weight="regular"
            className={
              quarantines.length > 0
                ? "text-[#f43f5e] shrink-0"
                : "text-[#94a3b8] shrink-0"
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
          className={`h-7 px-1.5 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap truncate transition-colors active:scale-[0.98] ${
            activeTab === "seismograph"
              ? "bg-[#161b22] text-[#f4f4f5] border border-white/[0.15]"
              : "text-[#94a3b8] hover:text-[#f4f4f5] border border-transparent"
          }`}
        >
          <Pulse size={12} weight="regular" className="text-[#06b6d4] shrink-0" />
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

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {activeTab === "seismograph" && (
          <div className="h-full min-h-[200px] flex flex-col">
            <div className="px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between text-[11px]">
              <span className="text-[#94a3b8]">
                {lang === "id"
                  ? "Instrumen Denyut Jaringan Interaktif"
                  : "Interactive Network Pulse Instrument"}
              </span>
              <span className="metric-mono text-[#06b6d4]">
                {lang === "id" ? "GERAKKAN KURSOR" : "HOVER / SCRUB"}
              </span>
            </div>
            <div className="flex-1 min-h-0">
              <HairlineSeismograph compact={false} />
            </div>
          </div>
        )}

        {activeTab === "quarantine" && (
          <div className="p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-semibold text-[#f4f4f5]">
                  {lang === "id"
                    ? "Aplikasi yang Diblokir Internetnya"
                    : "Firewall Quarantined Apps"}
                </h3>
                <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                  {lang === "id"
                    ? "Daftar aturan Windows Firewall buatan NadiOS. Klik Buka Blokir kapan saja untuk mengembalikan internet aplikasi."
                    : "Windows Firewall rules created by NadiOS. Click Unblock anytime to restore internet access."}
                </p>
              </div>
              {quarantines.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAllQuarantines}
                  className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Trash size={12} weight="regular" />
                  <span>
                    {lang === "id" ? "Buka Semua" : "Restore All"}
                  </span>
                </button>
              )}
            </div>

            {quarantines.length === 0 ? (
              <div className="p-4 rounded-md border border-white/[0.08] bg-[#09090b] text-[12px] text-[#94a3b8]">
                {lang === "id"
                  ? "Belum ada aplikasi yang diblokir. Jika menemukan aplikasi mencurigakan, kamu bisa memutus internetnya dari panel Detail Aplikasi."
                  : "No apps are currently blocked. Select any app in the table to block its internet access via Windows Firewall."}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[#09090b]">
                {quarantines.map((entry) => {
                  const meta = describeProcess(entry.processName, false, lang);
                  return (
                    <div key={entry.ruleId} className="p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-[#f4f4f5] truncate">
                            {meta.displayName}
                          </div>
                          <div className="text-[10px] metric-mono text-[#7c8ca1] truncate">
                            {entry.processName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveQuarantine(entry.ruleId)}
                          className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap shrink-0"
                        >
                          <LockKeyOpen size={12} weight="regular" />
                          <span>
                            {lang === "id" ? "Buka Blokir" : "Unblock"}
                          </span>
                        </button>
                      </div>
                      <div className="text-[10px] metric-mono text-[#7c8ca1] break-all">
                        {entry.exePath}
                      </div>
                      {detailMode === "technical" && (
                        <div className="text-[10px] metric-mono text-[#f43f5e]">
                          {entry.outboundRuleName}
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
          <div className="p-3 space-y-2.5">
            {!selectedProcess || !procMeta ? (
              <div className="p-4 rounded-md border border-white/[0.08] bg-[#09090b] space-y-2.5">
                <p className="text-[13px] text-[#f4f4f5] font-semibold">
                  {lang === "id"
                    ? "Klik salah satu aplikasi di kiri"
                    : "Click any application on the left"}
                </p>
                <p className="text-[12px] text-[#94a3b8] leading-relaxed">
                  {lang === "id"
                    ? "Kamu akan melihat penjelasan fungsi aplikasi tersebut, daftar server negara yang dihubungi, serta tombol aman untuk memutus internetnya."
                    : "See a plain-language explanation of what the app does, every server it contacts, and safe one-click controls."}
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange("seismograph")}
                  className="h-7 px-3 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                >
                  {lang === "id"
                    ? "Lihat Sensor Denyut Jaringan"
                    : "Open Network Pulse Sensor"}
                </button>
              </div>
            ) : (
              <>
                {/* App Identity & Plain Explanation Card */}
                <div className="rounded-md border border-white/[0.08] bg-[#09090b] p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-semibold text-[#f4f4f5] truncate">
                        {procMeta.displayName}
                      </h3>
                      <div className="text-[11px] metric-mono text-[#7c8ca1] truncate">
                        {selectedProcess.name}
                        {detailMode === "technical"
                          ? ` | PID ${selectedProcess.pid}`
                          : ""}
                      </div>
                    </div>
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-[#161b22] border border-white/[0.12] text-[#06b6d4] shrink-0">
                      {procMeta.roleLabel}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                    {procMeta.plainExplanation}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.08] text-[11px]">
                    <div>
                      <span className="block text-[10px] text-[#7c8ca1]">
                        CPU
                      </span>
                      <span className="metric-mono text-[#f4f4f5] font-medium">
                        {selectedProcess.cpuPercent.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#7c8ca1]">
                        RAM
                      </span>
                      <span className="metric-mono text-[#f4f4f5] font-medium">
                        {formatTotalBytes(selectedProcess.memoryBytes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#7c8ca1]">
                        {selectedProcess.totalSessionBytes > 0 ||
                        captureMode === "rawSocketActive"
                          ? lang === "id"
                            ? "Total Kuota"
                            : "Quota"
                          : lang === "id"
                            ? "Jalur Aktif"
                            : "Links"}
                      </span>
                      <span className="metric-mono text-[#06b6d4] font-medium">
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
                  <div className="p-3 rounded-md border border-white/[0.12] bg-[#161b22]/80 flex items-start gap-2.5 text-[11px] text-[#94a3b8]">
                    <Lock
                      size={15}
                      weight="regular"
                      className="text-[#06b6d4] shrink-0 mt-0.5"
                    />
                    <span className="leading-relaxed">
                      {lang === "id"
                        ? "Aman & Dikunci Otomatis: Ini adalah komponen resmi Windows. Tombol hentikan dan blokir sengaja dikunci agar sistem laptop tidak terganggu."
                        : "Protected Automatically: This is a core Windows component. Stop and Firewall buttons are locked so you cannot accidentally crash Windows."}
                    </span>
                  </div>
                ) : selectedProcess.isQuarantined || matchedQuarantine ? (
                  <div className="p-3 rounded-md border border-[#f43f5e]/40 bg-[#f43f5e]/10 space-y-2">
                    <div className="text-[11px] text-[#f4f4f5] font-medium">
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
                        className="h-7 px-3 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                      >
                        <LockKeyOpen size={13} weight="regular" />
                        <span>
                          {lang === "id" ? "Buka Blokir" : "Unblock"}
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-md border border-white/[0.08] bg-[#09090b] p-3 space-y-2">
                    {confirmKillPid === selectedProcess.pid ? (
                      <div className="space-y-2">
                        <p className="text-[11px] text-[#f59e0b] leading-snug">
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
                            className="h-7 px-2.5 rounded-md bg-[#f43f5e] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
                          >
                            <Check size={12} weight="regular" />
                            <span>
                              {lang === "id"
                                ? "Ya, Hentikan"
                                : "Yes, Stop App"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmKillPid(null)}
                            className="h-7 px-2.5 rounded-md bg-[#161b22] border border-white/[0.15] text-[11px] text-[#f4f4f5] cursor-pointer whitespace-nowrap"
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
                                className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                              >
                                <ShieldSlash size={13} weight="regular" />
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
                                  className="h-7 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
                                >
                                  <ArrowsOutSimple size={12} weight="regular" />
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
                            className="h-7 px-2.5 rounded-md bg-[#161b22] border border-[#f43f5e]/45 text-[#f43f5e] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#f43f5e]/15 active:scale-[0.98] whitespace-nowrap"
                          >
                            <Skull size={13} weight="regular" />
                            <span>
                              {lang === "id"
                                ? "Hentikan Aplikasi"
                                : "Stop App"}
                            </span>
                          </button>
                        </div>
                        <p className="text-[10px] text-[#7c8ca1] leading-snug">
                          {canBlockDirectly
                            ? lang === "id"
                              ? "Blokir Internet memutus jaringan aplikasi ini saja dan bisa dibuka kembali 1 klik di tab Blokir."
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
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#f4f4f5]">
                      {lang === "id"
                        ? "Server Tujuan yang Dihubungi"
                        : "Connected Destination Servers"}
                    </span>
                    <span className="metric-mono text-[#94a3b8]">
                      {lang === "id"
                        ? `${procFlows.length} koneksi`
                        : `${procFlows.length} links`}
                    </span>
                  </div>

                  {procFlows.length === 0 ? (
                    <div className="p-3 rounded-md border border-white/[0.08] bg-[#09090b] text-[11px] text-[#94a3b8]">
                      {lang === "id"
                        ? "Aplikasi ini sedang tidak membuka sambungan internet keluar pada detik ini."
                        : "This application has no active external connections on this second."}
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[#09090b]">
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
                            className="p-2.5 space-y-1 text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="metric-mono text-[#f4f4f5] font-medium truncate">
                                {flow.domain ?? flow.remoteAddr}
                              </span>
                              <span
                                className="text-[10px] text-[#06b6d4] shrink-0"
                                title={proto.explanation}
                              >
                                {detailMode === "simple"
                                  ? proto.friendlyLabel
                                  : proto.shortLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#94a3b8]">
                              <span className="truncate">
                                {country}
                                {detailMode === "technical"
                                  ? ` (${flow.remoteAddr}:${flow.remotePort})`
                                  : ""}
                              </span>

                              {combined > 0 ? (
                                <span className="inline-flex items-center gap-2 metric-mono text-[10px] text-[#f4f4f5] shrink-0">
                                  <span className="inline-flex items-center gap-0.5 text-[#06b6d4]">
                                    <ArrowDown size={10} weight="regular" />
                                    {formatBytesPerSec(flow.bytesDownPerSec)}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 text-[#94a3b8]">
                                    <ArrowUp size={10} weight="regular" />
                                    {formatBytesPerSec(flow.bytesUpPerSec)}
                                  </span>
                                </span>
                              ) : (
                                <span className="metric-mono text-[10px] text-[#7c8ca1] shrink-0">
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

                {/* Executable File Path at Bottom */}
                <div className="rounded-md border border-white/[0.06] bg-[#09090b] px-2.5 py-2 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#7c8ca1]">
                    <FolderSimple size={12} weight="regular" />
                    <span>
                      {lang === "id"
                        ? "Lokasi File Program"
                        : "Program File Path"}
                    </span>
                  </div>
                  <div className="text-[10px] metric-mono text-[#94a3b8] break-all">
                    {selectedProcess.exePath ||
                      (lang === "id"
                        ? "Lokasi sistem tertutup (proses kernel)"
                        : "Kernel or restricted system path")}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
