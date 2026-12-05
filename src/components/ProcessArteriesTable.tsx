import {
  ArrowsDownUp,
  Lock,
  MagnifyingGlass,
  ShieldSlash,
  TerminalWindow,
} from "@phosphor-icons/react";
import { useDeferredValue, useMemo, useState, type RefObject } from "react";
import type { ProcessSummary } from "../types/telemetry";
import { formatBytesPerSec, formatTotalBytes } from "../utils/formatters";

export type SortField = "net" | "cpu" | "ram" | "quota";

interface ProcessArteriesTableProps {
  processes: ProcessSummary[];
  selectedPid: number | null;
  onSelectPid: (pid: number) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
}

export function ProcessArteriesTable({
  processes,
  selectedPid,
  onSelectPid,
  searchQuery,
  onSearchChange,
  searchInputRef,
}: ProcessArteriesTableProps) {
  const [sortBy, setSortBy] = useState<SortField>("net");
  const deferredQuery = useDeferredValue(searchQuery.trim().toLowerCase());

  const rows = useMemo(() => {
    const filtered = deferredQuery
      ? processes.filter((p) => {
          return (
            p.name.toLowerCase().includes(deferredQuery) ||
            String(p.pid).includes(deferredQuery) ||
            (p.primaryDomain ?? "").toLowerCase().includes(deferredQuery) ||
            (p.primaryCountry ?? "").toLowerCase().includes(deferredQuery)
          );
        })
      : processes;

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
          return netB - netA || b.cpuPercent - a.cpuPercent;
        }
      }
    });
  }, [processes, deferredQuery, sortBy]);

  return (
    <section className="h-full bg-[#09090b] flex flex-col min-h-0">
      {/* Filter & Sort Toolbar */}
      <div className="px-3 py-2 border-b border-white/[0.08] bg-[#0f1216] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <TerminalWindow size={15} weight="regular" className="text-[#06b6d4]" />
          <h2 className="text-[12px] font-medium tracking-wide uppercase text-[#f4f4f5] whitespace-nowrap">
            Active Processes & Network Arteries
          </h2>
          <span className="text-[11px] metric-mono text-[#64748b]">
            ({rows.length})
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <label className="relative flex items-center">
            <MagnifyingGlass
              size={13}
              weight="regular"
              className="absolute left-2.5 text-[#64748b] pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter process, PID, domain, country (/)"
              aria-label="Filter active processes"
              className="h-7 w-56 lg:w-64 pl-7 pr-2 rounded-md bg-[#09090b] border border-white/[0.12] text-[11px] text-[#f4f4f5] placeholder:text-[#64748b] focus:outline-none focus:border-[#06b6d4]"
            />
          </label>

          <div className="flex items-center gap-1 bg-[#09090b] border border-white/[0.12] rounded-md px-1.5 h-7">
            <ArrowsDownUp size={12} weight="regular" className="text-[#64748b]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              aria-label="Sort processes by"
              className="bg-transparent text-[11px] text-[#f4f4f5] focus:outline-none cursor-pointer"
            >
              <option value="net" className="bg-[#0f1216]">
                Sort: Net Rate
              </option>
              <option value="cpu" className="bg-[#0f1216]">
                Sort: CPU %
              </option>
              <option value="ram" className="bg-[#0f1216]">
                Sort: RAM
              </option>
              <option value="quota" className="bg-[#0f1216]">
                Sort: Quota
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Virtualized-feel Scrollable Telemetry Table */}
      <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead className="sticky top-0 z-10 bg-[#0f1216] border-b border-white/[0.08] text-[10px] uppercase tracking-wider text-[#64748b]">
            <tr>
              <th className="py-1.5 px-3 font-medium w-[72px]">PID</th>
              <th className="py-1.5 px-2 font-medium">Process</th>
              <th className="py-1.5 px-2 font-medium hidden lg:table-cell">
                Destination / SNI
              </th>
              <th className="py-1.5 px-2 font-medium w-[64px]">Geo</th>
              <th className="py-1.5 px-2 font-medium text-right w-[72px]">CPU</th>
              <th className="py-1.5 px-2 font-medium text-right w-[82px]">RAM</th>
              <th className="py-1.5 px-2 font-medium text-right w-[108px]">
                Net Rate
              </th>
              <th className="py-1.5 px-3 font-medium text-right w-[90px] hidden xl:table-cell">
                Quota
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((proc) => {
              const isSelected = proc.pid === selectedPid;
              const combinedRate =
                proc.netUpBytesPerSec + proc.netDownBytesPerSec;

              return (
                <tr
                  key={proc.pid}
                  onClick={() => onSelectPid(proc.pid)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#06b6d4]/12 border-l-2 border-l-[#06b6d4]"
                      : "hover:bg-[#161b22]"
                  }`}
                >
                  <td className="py-1.5 px-3 metric-mono text-[#94a3b8]">
                    {proc.pid}
                  </td>
                  <td className="py-1.5 px-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-medium text-[#f4f4f5] truncate max-w-[170px]">
                        {proc.name}
                      </span>
                      {proc.isProtected && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.2 bg-[#161b22] border border-white/[0.12] text-[9px] metric-mono text-[#94a3b8] shrink-0"
                          title="Protected Windows Core Process"
                        >
                          <Lock size={9} weight="regular" />
                          <span>PROTECTED</span>
                        </span>
                      )}
                      {proc.isQuarantined && (
                        <span className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.2 bg-[#f43f5e]/15 border border-[#f43f5e]/45 text-[9px] metric-mono text-[#f43f5e] shrink-0">
                          <ShieldSlash size={9} weight="regular" />
                          <span>QUARANTINED</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 px-2 metric-mono text-[11px] text-[#94a3b8] hidden lg:table-cell truncate max-w-[200px]">
                    {proc.primaryDomain ?? (proc.activeSockets > 0 ? `${proc.activeSockets} sockets` : "-")}
                  </td>
                  <td className="py-1.5 px-2 metric-mono text-[11px] text-[#94a3b8]">
                    {proc.primaryCountry ?? "LAN"}
                  </td>
                  <td
                    className={`py-1.5 px-2 text-right metric-mono ${
                      proc.cpuPercent > 50 ? "text-[#f43f5e]" : "text-[#f4f4f5]"
                    }`}
                  >
                    {proc.cpuPercent.toFixed(1)}%
                  </td>
                  <td className="py-1.5 px-2 text-right metric-mono text-[#94a3b8]">
                    {formatTotalBytes(proc.memoryBytes)}
                  </td>
                  <td
                    className={`py-1.5 px-2 text-right metric-mono ${
                      combinedRate > 500_000
                        ? "text-[#06b6d4] font-medium"
                        : "text-[#f4f4f5]"
                    }`}
                  >
                    {formatBytesPerSec(combinedRate)}
                  </td>
                  <td className="py-1.5 px-3 text-right metric-mono text-[#64748b] hidden xl:table-cell">
                    {formatTotalBytes(proc.totalSessionBytes)}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="py-8 text-center text-[12px] text-[#64748b]"
                >
                  No processes match current filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
