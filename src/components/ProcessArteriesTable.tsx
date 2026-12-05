import {
  ArrowDown,
  ArrowUp,
  ArrowsDownUp,
  Code,
  GearSix,
  Globe,
  Lightning,
  Lock,
  MagnifyingGlass,
  ShieldSlash,
  TerminalWindow,
  WarningOctagon,
} from "@phosphor-icons/react";
import { useDeferredValue, useMemo, useState, type RefObject } from "react";
import type { CaptureMode, ProcessSummary } from "../types/telemetry";
import { formatBytesPerSec, formatTotalBytes } from "../utils/formatters";
import {
  describeProcess,
  formatProcessActivitySummary,
  friendlyCountryName,
  type DetailMode,
  type UiLanguage,
} from "../utils/friendlyLabels";

export type SortField = "net" | "cpu" | "ram" | "quota";
export type QuickFilter = "all" | "online" | "myApps" | "attention";

interface ProcessArteriesTableProps {
  processes: ProcessSummary[];
  selectedPid: number | null;
  onSelectPid: (pid: number) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  captureMode?: CaptureMode;
  flaggedPids?: Set<number>;
  lang?: UiLanguage;
  detailMode?: DetailMode;
}

export function ProcessArteriesTable({
  processes,
  selectedPid,
  onSelectPid,
  searchQuery,
  onSearchChange,
  searchInputRef,
  captureMode = "rawSocketActive",
  flaggedPids,
  lang = "id",
  detailMode = "simple",
}: ProcessArteriesTableProps) {
  const [sortBy, setSortBy] = useState<SortField>("net");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const deferredQuery = useDeferredValue(searchQuery.trim().toLowerCase());

  const counts = useMemo(() => {
    let online = 0;
    let myApps = 0;
    let attention = 0;
    for (const p of processes) {
      const meta = describeProcess(p.name, p.isProtected, lang);
      if (
        p.activeSockets > 0 ||
        p.netUpBytesPerSec + p.netDownBytesPerSec > 0
      ) {
        online += 1;
      }
      if (!p.isProtected && meta.category !== "windowsCore") {
        myApps += 1;
      }
      if (p.isQuarantined || flaggedPids?.has(p.pid)) {
        attention += 1;
      }
    }
    return { online, myApps, attention };
  }, [processes, flaggedPids, lang]);

  const rows = useMemo(() => {
    const byCategory = processes.filter((p) => {
      if (quickFilter === "online") {
        return (
          p.activeSockets > 0 ||
          p.netUpBytesPerSec + p.netDownBytesPerSec > 0
        );
      }
      if (quickFilter === "myApps") {
        const meta = describeProcess(p.name, p.isProtected, lang);
        return !p.isProtected && meta.category !== "windowsCore";
      }
      if (quickFilter === "attention") {
        return p.isQuarantined || Boolean(flaggedPids?.has(p.pid));
      }
      return true;
    });

    const filtered = deferredQuery
      ? byCategory.filter((p) => {
          const meta = describeProcess(p.name, p.isProtected, lang);
          const countryName = friendlyCountryName(p.primaryCountry, lang);
          return (
            p.name.toLowerCase().includes(deferredQuery) ||
            meta.displayName.toLowerCase().includes(deferredQuery) ||
            meta.roleLabel.toLowerCase().includes(deferredQuery) ||
            String(p.pid).includes(deferredQuery) ||
            (p.primaryDomain ?? "").toLowerCase().includes(deferredQuery) ||
            (p.primaryCountry ?? "").toLowerCase().includes(deferredQuery) ||
            countryName.toLowerCase().includes(deferredQuery)
          );
        })
      : byCategory;

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "cpu":
          return b.cpuPercent - a.cpuPercent;
        case "ram":
          return b.memoryBytes - a.memoryBytes;
        case "quota":
          return b.totalSessionBytes - a.totalSessionBytes;
        case "net":
        default: {
          const netA = a.netUpBytesPerSec + a.netDownBytesPerSec;
          const netB = b.netUpBytesPerSec + b.netDownBytesPerSec;
          return (
            netB - netA ||
            b.activeSockets - a.activeSockets ||
            b.cpuPercent - a.cpuPercent
          );
        }
      }
    });
  }, [processes, quickFilter, deferredQuery, sortBy, flaggedPids, lang]);

  return (
    <section className="h-full bg-[#09090b] flex flex-col min-h-0">
      {/* Friendly Filter & Search Header */}
      <div className="px-3 py-1.5 border-b border-white/[0.08] surface-panel flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <TerminalWindow
            size={15}
            weight="regular"
            className="text-[#06b6d4] shrink-0"
          />
          <h2 className="text-[13px] font-semibold tracking-tight text-[#f4f4f5] whitespace-nowrap">
            {lang === "id" ? "Aplikasi Aktif" : "Running Apps"}
            <span className="hidden 2xl:inline">
              {lang === "id" ? " & Pemakaian Internet" : " & Internet Usage"}
            </span>
          </h2>

          {/* Beginner Quick Filter Buttons (Visible across desktop widths, rounded-md lock) */}
          <div className="hidden md:flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => setQuickFilter("all")}
              className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap active:scale-[0.98] ${
                quickFilter === "all"
                  ? "bg-[#06b6d4] text-[#09090b]"
                  : "bg-[#161b22] text-[#94a3b8] hover:text-[#f4f4f5] border border-white/[0.08]"
              }`}
            >
              {lang === "id"
                ? `Semua (${processes.length})`
                : `All (${processes.length})`}
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter("online")}
              className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap active:scale-[0.98] ${
                quickFilter === "online"
                  ? "bg-[#06b6d4] text-[#09090b]"
                  : "bg-[#161b22] text-[#94a3b8] hover:text-[#f4f4f5] border border-white/[0.08]"
              }`}
            >
              {`Online (${counts.online})`}
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter("myApps")}
              title={
                lang === "id"
                  ? "Sembunyikan komponen internal Windows agar fokus pada aplikasi yang kamu buka"
                  : "Hide internal Windows system services to focus on user apps"
              }
              className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap active:scale-[0.98] ${
                quickFilter === "myApps"
                  ? "bg-[#06b6d4] text-[#09090b]"
                  : "bg-[#161b22] text-[#94a3b8] hover:text-[#f4f4f5] border border-white/[0.08]"
              }`}
            >
              {lang === "id"
                ? `Aplikasi Saya (${counts.myApps})`
                : `My Apps (${counts.myApps})`}
            </button>
            {counts.attention > 0 && (
              <button
                type="button"
                onClick={() => setQuickFilter("attention")}
                className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap active:scale-[0.98] ${
                  quickFilter === "attention"
                    ? "bg-[#f43f5e] text-[#09090b]"
                    : "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/45"
                }`}
              >
                {lang === "id"
                  ? `Perlu Dicek (${counts.attention})`
                  : `Review (${counts.attention})`}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <label className="relative flex items-center">
            <MagnifyingGlass
              size={13}
              weight="regular"
              className="absolute left-2 text-[#7c8ca1] pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                lang === "id"
                  ? "Cari aplikasi, situs (/)"
                  : "Search app, site (/)"
              }
              aria-label={
                lang === "id"
                  ? "Cari aplikasi aktif"
                  : "Filter running applications"
              }
              className="h-7 w-36 xl:w-52 pl-6 pr-2 rounded-md bg-[#09090b] border border-white/[0.14] text-[11px] text-[#f4f4f5] placeholder:text-[#7c8ca1] focus:outline-none focus:border-[#06b6d4]"
            />
          </label>

          <div className="flex items-center gap-1 bg-[#09090b] border border-white/[0.14] rounded-md px-1.5 h-7">
            <ArrowsDownUp
              size={12}
              weight="regular"
              className="text-[#06b6d4] shrink-0"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              aria-label={
                lang === "id" ? "Urutkan aplikasi" : "Sort applications by"
              }
              className="bg-transparent text-[11px] text-[#f4f4f5] focus:outline-none cursor-pointer"
            >
              <option value="net" className="bg-[#0f1216]">
                {lang === "id" ? "Urut: Internet" : "Sort: Internet"}
              </option>
              <option value="cpu" className="bg-[#0f1216]">
                {lang === "id" ? "Urut: CPU" : "Sort: CPU"}
              </option>
              <option value="ram" className="bg-[#0f1216]">
                {lang === "id" ? "Urut: RAM" : "Sort: RAM"}
              </option>
              <option value="quota" className="bg-[#0f1216]">
                {lang === "id" ? "Urut: Kuota" : "Sort: Quota"}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Human-Readable Scrollable App Table */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead className="sticky top-0 z-10 bg-[#0f1216] border-b border-white/[0.08] text-[11px] text-[#94a3b8]">
            <tr>
              {detailMode === "technical" && (
                <th className="py-2 px-2.5 font-medium w-[62px] whitespace-nowrap">
                  PID
                </th>
              )}
              <th className="py-2 px-3 font-medium">
                {lang === "id"
                  ? "Aplikasi & Aktivitas Saat Ini"
                  : "Application & Current Activity"}
              </th>
              <th className="py-2 px-2 font-medium hidden xl:table-cell w-[124px] whitespace-nowrap">
                {lang === "id" ? "Tujuan" : "Location"}
              </th>
              <th className="py-2 px-2.5 font-medium text-right w-[108px] whitespace-nowrap">
                Internet
              </th>
              <th className="py-2 px-2 font-medium text-right w-[64px] whitespace-nowrap">
                CPU
              </th>
              <th className="py-2 px-3 font-medium text-right w-[84px] whitespace-nowrap">
                RAM
              </th>
              {detailMode === "technical" && (
                <th className="py-2 px-2.5 font-medium text-right w-[88px] hidden xl:table-cell whitespace-nowrap">
                  {lang === "id" ? "Kuota" : "Quota"}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((proc) => {
              const isSelected = proc.pid === selectedPid;
              const isFlagged = Boolean(flaggedPids?.has(proc.pid));
              const combinedRate =
                proc.netUpBytesPerSec + proc.netDownBytesPerSec;
              const isUploadingMostly =
                proc.netUpBytesPerSec > proc.netDownBytesPerSec * 1.25;
              const meta = describeProcess(proc.name, proc.isProtected, lang);
              const activityLine = formatProcessActivitySummary(
                proc,
                captureMode,
                lang
              );
              const countryLabel = friendlyCountryName(
                proc.primaryCountry,
                lang
              );

              const CategoryIcon =
                meta.category === "simulation"
                  ? Lightning
                  : meta.category === "windowsCore"
                    ? GearSix
                    : meta.category === "devTool"
                      ? Code
                      : Globe;

              return (
                <tr
                  key={proc.pid}
                  onClick={() => onSelectPid(proc.pid)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#06b6d4]/12 border-l-2 border-l-[#06b6d4]"
                      : isFlagged
                        ? "bg-[#f43f5e]/[0.07] hover:bg-[#f43f5e]/12"
                        : "hover:bg-[#161b22]"
                  }`}
                >
                  {detailMode === "technical" && (
                    <td className="py-2 px-2.5 metric-mono text-[11px] text-[#94a3b8] whitespace-nowrap">
                      {proc.pid}
                    </td>
                  )}

                  <td className="py-2 px-3 max-w-0 w-full">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`mt-0.5 h-6 w-6 rounded-md flex items-center justify-center shrink-0 border ${
                          isFlagged || meta.category === "simulation"
                            ? "bg-[#f43f5e]/15 border-[#f43f5e]/40 text-[#f43f5e]"
                            : meta.category === "windowsCore"
                              ? "bg-[#161b22] border-white/[0.10] text-[#94a3b8]"
                              : "bg-[#06b6d4]/12 border-[#06b6d4]/30 text-[#06b6d4]"
                        }`}
                      >
                        <CategoryIcon size={13} weight="regular" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-medium text-[#f4f4f5] truncate">
                            {meta.displayName}
                          </span>

                          {meta.displayName.toLowerCase() !==
                            proc.name.toLowerCase() && (
                            <span className="hidden sm:inline metric-mono text-[10px] text-[#7c8ca1] truncate max-w-[120px]">
                              {proc.name}
                            </span>
                          )}

                          {proc.isProtected && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 bg-[#161b22] border border-white/[0.12] text-[10px] text-[#94a3b8] shrink-0 whitespace-nowrap"
                              title={
                                lang === "id"
                                  ? "Komponen resmi Windows: dilindungi otomatis agar laptop tetap aman"
                                  : "Official Windows component: automatically protected from accidental termination"
                              }
                            >
                              <Lock size={10} weight="regular" />
                              <span>
                                {lang === "id"
                                  ? "Sistem Windows"
                                  : "Windows Core"}
                              </span>
                            </span>
                          )}

                          {proc.isQuarantined && (
                            <span className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 bg-[#f43f5e]/15 border border-[#f43f5e]/45 text-[10px] font-medium text-[#f43f5e] shrink-0 whitespace-nowrap">
                              <ShieldSlash size={10} weight="regular" />
                              <span>
                                {lang === "id"
                                  ? "Internet Diblokir"
                                  : "Blocked"}
                              </span>
                            </span>
                          )}

                          {isFlagged && !proc.isQuarantined && (
                            <span className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 bg-[#f43f5e]/15 border border-[#f43f5e]/45 text-[10px] font-medium text-[#f43f5e] shrink-0 whitespace-nowrap">
                              <WarningOctagon size={10} weight="regular" />
                              <span>
                                {lang === "id" ? "Perlu Dicek" : "Suspicious"}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-[#94a3b8] truncate mt-0.5">
                          {activityLine}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-2 px-2 text-[11px] text-[#94a3b8] hidden xl:table-cell truncate whitespace-nowrap">
                    {proc.activeSockets > 0 || combinedRate > 0 ? (
                      <span className="text-[#f4f4f5]">{countryLabel}</span>
                    ) : (
                      <span className="text-[#7c8ca1]">-</span>
                    )}
                  </td>

                  <td className="py-2 px-2.5 text-right whitespace-nowrap">
                    {combinedRate > 0 ? (
                      <span
                        className={`inline-flex items-center justify-end gap-1 metric-mono whitespace-nowrap ${
                          isFlagged
                            ? "text-[#f43f5e] font-medium"
                            : combinedRate > 250_000
                              ? "text-[#06b6d4] font-medium"
                              : "text-[#f4f4f5]"
                        }`}
                      >
                        {isUploadingMostly ? (
                          <ArrowUp
                            size={11}
                            weight="regular"
                            className={
                              isFlagged ? "text-[#f43f5e]" : "text-[#f59e0b]"
                            }
                          />
                        ) : (
                          <ArrowDown
                            size={11}
                            weight="regular"
                            className="text-[#06b6d4]"
                          />
                        )}
                        <span>{formatBytesPerSec(combinedRate)}</span>
                      </span>
                    ) : proc.activeSockets > 0 &&
                      captureMode === "socketTableOnly" ? (
                      <span
                        className="metric-mono text-[11px] text-[#06b6d4] whitespace-nowrap"
                        title={
                          lang === "id"
                            ? "Koneksi aktif terdeteksi. Aktifkan Mode Admin untuk melihat kecepatan KB/s."
                            : "Active network links detected. Switch to Admin Mode to measure KB/s."
                        }
                      >
                        {lang === "id"
                          ? `${proc.activeSockets} koneksi`
                          : `${proc.activeSockets} links`}
                      </span>
                    ) : (
                      <span className="metric-mono text-[11px] text-[#7c8ca1] whitespace-nowrap">
                        {detailMode === "technical"
                          ? "0 B/s"
                          : lang === "id"
                            ? "Diam"
                            : "Idle"}
                      </span>
                    )}
                  </td>

                  <td
                    className={`py-2 px-2 text-right metric-mono whitespace-nowrap ${
                      proc.cpuPercent > 50
                        ? "text-[#f43f5e] font-medium"
                        : "text-[#f4f4f5]"
                    }`}
                  >
                    {proc.cpuPercent.toFixed(1)}%
                  </td>

                  <td className="py-2 px-3 text-right metric-mono text-[#94a3b8] whitespace-nowrap">
                    {formatTotalBytes(proc.memoryBytes)}
                  </td>

                  {detailMode === "technical" && (
                    <td className="py-2 px-2.5 text-right metric-mono text-[#7c8ca1] hidden xl:table-cell whitespace-nowrap">
                      {formatTotalBytes(proc.totalSessionBytes)}
                    </td>
                  )}
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={detailMode === "technical" ? 7 : 5}
                  className="py-10 px-4 text-center space-y-2"
                >
                  <p className="text-[12px] text-[#94a3b8]">
                    {lang === "id"
                      ? "Tidak ada aplikasi yang cocok dengan pencarian atau filter saat ini."
                      : "No running apps match the current search or filter."}
                  </p>
                  {(quickFilter !== "all" || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickFilter("all");
                        onSearchChange("");
                      }}
                      className="h-7 px-3 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98]"
                    >
                      {lang === "id"
                        ? "Tampilkan Semua Aplikasi"
                        : "Show All Applications"}
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
