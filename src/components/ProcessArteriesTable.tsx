import {
  ArrowDown,
  ArrowUp,
  ArrowsDownUp,
  CaretRight,
  Code,
  GearSix,
  Globe,
  Lightning,
  Lock,
  MagnifyingGlass,
  ShieldSlash,
  SquaresFour,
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

  const { rows, maxRate } = useMemo(() => {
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

    const sorted = [...filtered].sort((a, b) => {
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

    const peak = Math.max(
      1,
      ...sorted.map((p) => p.netUpBytesPerSec + p.netDownBytesPerSec)
    );
    return { rows: sorted, maxRate: peak };
  }, [processes, quickFilter, deferredQuery, sortBy, flaggedPids, lang]);

  return (
    <section className="h-full rounded-xl surface-panel flex flex-col min-h-0 overflow-hidden">
      {/* Header: Title + Search/Sort + Filter Rail */}
      <div className="px-4 py-3 border-b border-hairline space-y-2.5 shrink-0">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <SquaresFour
              size={16}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <h2 className="text-[14.5px] font-semibold tracking-tight text-ink truncate">
              {lang === "id" ? "Aplikasi Aktif" : "Running Apps"}
            </h2>
          </div>

          <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto sm:shrink-0">
            <label className="relative flex items-center flex-1 sm:flex-initial min-w-0">
              <MagnifyingGlass
                size={14}
                weight="regular"
                className="absolute left-2.5 text-muted-safe pointer-events-none"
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
                className="h-8 w-full sm:w-44 xl:w-52 pl-8 pr-2.5 rounded-lg surface-subtle text-[12px] text-ink placeholder:text-muted-safe transition-colors"
              />
            </label>

            <div className="flex items-center gap-1.5 surface-subtle rounded-lg px-2.5 h-8 shrink-0">
              <ArrowsDownUp
                size={13}
                weight="regular"
                className="text-accent-safe shrink-0"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortField)}
                aria-label={
                  lang === "id" ? "Urutkan aplikasi" : "Sort applications by"
                }
                className="bg-transparent text-[12px] text-ink font-medium cursor-pointer"
              >
                <option value="net" className="bg-plate text-ink">
                  {lang === "id" ? "Urut: Internet" : "Sort: Internet"}
                </option>
                <option value="cpu" className="bg-plate text-ink">
                  {lang === "id" ? "Urut: CPU" : "Sort: CPU"}
                </option>
                <option value="ram" className="bg-plate text-ink">
                  {lang === "id" ? "Urut: RAM" : "Sort: RAM"}
                </option>
                <option value="quota" className="bg-plate text-ink">
                  {lang === "id" ? "Urut: Kuota" : "Sort: Quota"}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Clean Filter Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQuickFilter("all")}
              className={`h-7 px-2.5 rounded-md text-[12px] cursor-pointer transition-colors whitespace-nowrap ${
                quickFilter === "all"
                  ? "pill-solid-cyan font-semibold"
                  : "btn-secondary font-medium"
              }`}
            >
              {lang === "id"
                ? `Semua (${processes.length})`
                : `All (${processes.length})`}
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter("online")}
              className={`h-7 px-2.5 rounded-md text-[12px] cursor-pointer transition-colors whitespace-nowrap ${
                quickFilter === "online"
                  ? "pill-solid-cyan font-semibold"
                  : "btn-secondary font-medium"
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
              className={`h-7 px-2.5 rounded-md text-[12px] cursor-pointer transition-colors whitespace-nowrap ${
                quickFilter === "myApps"
                  ? "pill-solid-cyan font-semibold"
                  : "btn-secondary font-medium"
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
                className={`h-7 px-2.5 rounded-md text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  quickFilter === "attention"
                    ? "pill-solid-crimson"
                    : "badge-danger"
                }`}
              >
                {lang === "id"
                  ? `Perlu Dicek (${counts.attention})`
                  : `Review (${counts.attention})`}
              </button>
            )}
          </div>

          <span className="hidden xl:inline text-[11.5px] text-muted-safe whitespace-nowrap">
            {lang === "id"
              ? "Klik baris untuk lihat detail"
              : "Select row to inspect"}
          </span>
        </div>
      </div>

      {/* Scrollable Body: Full-Bleed Surface-Ladder Instrument Rows (Zero Nested Cards) vs Precision Table */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        {detailMode === "simple" ? (
          <div className="divide-y divide-[var(--border-subtle)]">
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
              const sharePct =
                combinedRate > 0
                  ? Math.max(4, Math.min(100, Math.round((combinedRate / maxRate) * 100)))
                  : 0;

              const CategoryIcon =
                meta.category === "simulation"
                  ? Lightning
                  : meta.category === "windowsCore"
                    ? GearSix
                    : meta.category === "devTool"
                      ? Code
                      : Globe;

              return (
                <div
                  key={proc.pid}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectPid(proc.pid)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectPid(proc.pid);
                    }
                  }}
                  className={`px-4 py-3 flex items-center justify-between gap-4 cursor-pointer ${
                    isSelected
                      ? "app-card-row-selected"
                      : isFlagged
                        ? "app-card-row-flagged"
                        : "app-card-row"
                  }`}
                >
                  {/* Left: Inline Category Glyph + Name + Activity + Proportional Signal Bar */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <CategoryIcon
                      size={18}
                      weight={isSelected ? "fill" : "regular"}
                      className={`mt-0.5 shrink-0 ${
                        isFlagged || meta.category === "simulation"
                          ? "text-danger-safe"
                          : meta.category === "windowsCore"
                            ? "text-muted-safe"
                            : "text-accent-safe"
                      }`}
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-[14px] font-semibold text-ink truncate max-w-full min-w-0">
                          {meta.displayName}
                        </span>

                        {proc.isProtected ? (
                          <span
                            className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted-safe shrink-0 whitespace-nowrap"
                            title={
                              lang === "id"
                                ? "Komponen resmi Windows: dilindungi otomatis agar laptop tetap aman"
                                : "Official Windows component: automatically protected from accidental termination"
                            }
                          >
                            <Lock size={11} weight="regular" />
                            <span>
                              {lang === "id"
                                ? "Sistem Windows"
                                : "Windows Core"}
                            </span>
                          </span>
                        ) : (
                          <span className="hidden md:inline-flex text-[11px] text-muted-safe shrink-0 whitespace-nowrap">
                            {meta.roleLabel}
                          </span>
                        )}

                        {proc.isQuarantined && (
                          <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 pill-solid-crimson text-[10.5px] font-semibold shrink-0 whitespace-nowrap">
                            <ShieldSlash size={11} weight="bold" />
                            <span>
                              {lang === "id" ? "Internet Diblokir" : "Blocked"}
                            </span>
                          </span>
                        )}

                        {isFlagged && !proc.isQuarantined && (
                          <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 pill-solid-crimson text-[10.5px] font-semibold shrink-0 whitespace-nowrap">
                            <WarningOctagon size={11} weight="bold" />
                            <span>
                              {lang === "id" ? "Perlu Dicek" : "Suspicious"}
                            </span>
                          </span>
                        )}
                      </div>

                      <p className="text-[12.5px] text-body truncate">
                        {activityLine}
                      </p>

                      {/* Proportional Live Bandwidth Rail */}
                      {sharePct > 0 && (
                        <div className="h-[3px] w-full max-w-[260px] rounded-full bg-well overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isFlagged ? "bg-danger" : "bg-accent"
                            }`}
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: High-Contrast Tabular Speed Readout + Separate CPU & RAM Spans (Zero Middle-Dot) */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right space-y-0.5">
                      {combinedRate > 0 ? (
                        <span
                          className={`inline-flex items-center justify-end gap-1 text-[13.5px] font-semibold metric-mono whitespace-nowrap ${
                            isFlagged ? "text-danger-safe" : "text-accent-safe"
                          }`}
                        >
                          {isUploadingMostly ? (
                            <ArrowUp size={13} weight="bold" />
                          ) : (
                            <ArrowDown size={13} weight="bold" />
                          )}
                          <span>{formatBytesPerSec(combinedRate)}</span>
                        </span>
                      ) : proc.activeSockets > 0 &&
                        captureMode === "socketTableOnly" ? (
                        <span
                          className="text-[12.5px] font-medium metric-mono text-accent-safe whitespace-nowrap"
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
                        <span className="text-[12px] metric-mono text-muted-safe whitespace-nowrap">
                          {lang === "id" ? "Diam" : "Idle"}
                        </span>
                      )}

                      <div className="flex items-center justify-end gap-3 text-[11px] metric-mono text-muted-safe whitespace-nowrap">
                        <span>CPU {proc.cpuPercent.toFixed(1)}%</span>
                        <span>{formatTotalBytes(proc.memoryBytes)}</span>
                      </div>
                    </div>

                    <CaretRight
                      size={14}
                      weight="regular"
                      className={
                        isSelected
                          ? "text-accent-safe shrink-0"
                          : "text-muted-safe shrink-0"
                      }
                    />
                  </div>
                </div>
              );
            })}

            {rows.length === 0 && (
              <div className="py-12 px-4 text-center space-y-2.5">
                <p className="text-[13px] text-body">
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
                    className="h-8 px-3.5 rounded-lg btn-primary text-[12px] font-semibold cursor-pointer"
                  >
                    {lang === "id"
                      ? "Tampilkan Semua Aplikasi"
                      : "Show All Applications"}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-[12px]">
            <thead className="sticky top-0 z-10 bg-plate border-b border-hairline text-[11.5px] text-muted-safe">
              <tr>
                <th className="py-2.5 px-3 font-medium w-[64px] whitespace-nowrap">
                  PID
                </th>
                <th className="py-2.5 px-3 font-medium">
                  {lang === "id"
                    ? "Aplikasi & Aktivitas Saat Ini"
                    : "Application & Current Activity"}
                </th>
                <th className="py-2.5 px-2.5 font-medium hidden xl:table-cell w-[124px] whitespace-nowrap">
                  {lang === "id" ? "Tujuan" : "Location"}
                </th>
                <th className="py-2.5 px-2.5 font-medium text-right w-[108px] whitespace-nowrap">
                  Internet
                </th>
                <th className="py-2.5 px-2 font-medium text-right w-[64px] whitespace-nowrap">
                  CPU
                </th>
                <th className="py-2.5 px-3 font-medium text-right w-[84px] whitespace-nowrap">
                  RAM
                </th>
                <th className="py-2.5 px-3 font-medium text-right w-[88px] hidden xl:table-cell whitespace-nowrap">
                  {lang === "id" ? "Kuota" : "Quota"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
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

                return (
                  <tr
                    key={proc.pid}
                    onClick={() => onSelectPid(proc.pid)}
                    className={`cursor-pointer ${
                      isSelected
                        ? "app-card-row-selected"
                        : isFlagged
                          ? "app-card-row-flagged"
                          : "app-card-row"
                    }`}
                  >
                    <td className="py-2.5 px-3 metric-mono text-[11px] text-muted-safe whitespace-nowrap">
                      {proc.pid}
                    </td>

                    <td className="py-2.5 px-3 max-w-0 w-full">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-ink truncate">
                            {meta.displayName}
                          </span>
                          <span className="hidden sm:inline metric-mono text-[10.5px] text-muted-safe truncate max-w-[130px]">
                            {proc.name}
                          </span>
                          {proc.isQuarantined && (
                            <span className="inline-flex items-center rounded-md px-1.5 py-0.5 pill-solid-crimson text-[10px] font-semibold shrink-0 whitespace-nowrap">
                              {lang === "id" ? "Diblokir" : "Blocked"}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-body truncate mt-0.5">
                          {activityLine}
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-2.5 text-[11.5px] text-body hidden xl:table-cell truncate whitespace-nowrap">
                      {proc.activeSockets > 0 || combinedRate > 0 ? (
                        <span className="text-ink">{countryLabel}</span>
                      ) : (
                        <span className="text-muted-safe">-</span>
                      )}
                    </td>

                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      {combinedRate > 0 ? (
                        <span
                          className={`inline-flex items-center justify-end gap-1 metric-mono whitespace-nowrap ${
                            isFlagged
                              ? "text-danger-safe font-semibold"
                              : combinedRate > 250_000
                                ? "text-accent-safe font-semibold"
                                : "text-ink"
                          }`}
                        >
                          {isUploadingMostly ? (
                            <ArrowUp
                              size={11}
                              weight="bold"
                              className={
                                isFlagged
                                  ? "text-danger-safe"
                                  : "text-warn-safe"
                              }
                            />
                          ) : (
                            <ArrowDown
                              size={11}
                              weight="bold"
                              className="text-accent-safe"
                            />
                          )}
                          <span>{formatBytesPerSec(combinedRate)}</span>
                        </span>
                      ) : proc.activeSockets > 0 &&
                        captureMode === "socketTableOnly" ? (
                        <span className="metric-mono text-[11px] text-accent-safe whitespace-nowrap">
                          {lang === "id"
                            ? `${proc.activeSockets} koneksi`
                            : `${proc.activeSockets} links`}
                        </span>
                      ) : (
                        <span className="metric-mono text-[11px] text-muted-safe whitespace-nowrap">
                          0 B/s
                        </span>
                      )}
                    </td>

                    <td
                      className={`py-2.5 px-2 text-right metric-mono whitespace-nowrap ${
                        proc.cpuPercent > 50
                          ? "text-danger-safe font-semibold"
                          : "text-ink"
                      }`}
                    >
                      {proc.cpuPercent.toFixed(1)}%
                    </td>

                    <td className="py-2.5 px-3 text-right metric-mono text-body whitespace-nowrap">
                      {formatTotalBytes(proc.memoryBytes)}
                    </td>

                    <td className="py-2.5 px-3 text-right metric-mono text-muted-safe hidden xl:table-cell whitespace-nowrap">
                      {formatTotalBytes(proc.totalSessionBytes)}
                    </td>
                  </tr>
                );
              })}

              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center space-y-2">
                    <p className="text-[12.5px] text-body">
                      {lang === "id"
                        ? "Tidak ada aplikasi yang cocok dengan pencarian atau filter saat ini."
                        : "No running apps match the current search or filter."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
