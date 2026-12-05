import {
  ArrowUpRight,
  GlobeHemisphereEast,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import type { CaptureMode, ConnectionFlow } from "../types/telemetry";
import { formatBytesPerSec } from "../utils/formatters";
import {
  describeProcess,
  formatHumanFlowStory,
  friendlyCountryName,
  type UiLanguage,
} from "../utils/friendlyLabels";

interface WorldRadarMapProps {
  flows: ConnectionFlow[];
  selectedPid: number | null;
  onSelectPid: (pid: number) => void;
  captureMode?: CaptureMode;
  lang?: UiLanguage;
}

const ORIGIN_LAT = -6.2088;
const ORIGIN_LON = 106.8456;

const CONTINENT_PATHS: string[] = [
  // North America
  "M 76 62 L 154 52 L 222 66 L 238 96 L 208 134 L 182 152 L 166 184 L 146 176 L 130 144 L 94 114 Z",
  // Greenland
  "M 244 30 L 298 26 L 308 56 L 266 64 Z",
  // South America
  "M 186 196 L 224 198 L 258 232 L 244 278 L 214 334 L 194 328 L 188 264 L 174 222 Z",
  // Europe
  "M 358 64 L 424 54 L 448 78 L 434 110 L 386 118 L 354 106 Z",
  // Africa
  "M 356 130 L 428 128 L 464 166 L 452 224 L 424 282 L 392 276 L 382 214 L 348 176 Z",
  // Asia
  "M 442 56 L 564 46 L 674 68 L 692 108 L 642 154 L 584 176 L 538 172 L 496 144 L 452 126 Z",
  // Japan / East Archipelago
  "M 668 108 L 684 102 L 688 126 L 672 134 Z",
  // Southeast Asia / Indonesia
  "M 576 182 L 634 188 L 646 206 L 584 206 Z",
  // Australia
  "M 618 228 L 688 226 L 704 268 L 674 294 L 622 282 Z",
];

function projectCoords(lat: number, lon: number): [number, number] {
  const x = ((lon + 180) / 360) * 800;
  const y = ((90 - lat) / 180) * 380;
  return [x, y];
}

interface GroupedArc {
  key: string;
  pid: number;
  processName: string;
  domainOrIp: string;
  countryCode: string;
  countryName: string;
  lat: number;
  lon: number;
  bytesUpPerSec: number;
  bytesDownPerSec: number;
  rate: number;
  isFlagged: boolean;
}

export function WorldRadarMap({
  flows,
  selectedPid,
  onSelectPid,
  captureMode = "rawSocketActive",
  lang = "id",
}: WorldRadarMapProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [ox, oy] = projectCoords(ORIGIN_LAT, ORIGIN_LON);

  const { publicArcs, lanCount, countryCount } = useMemo(() => {
    let lan = 0;
    const countries = new Set<string>();
    const grouped = new Map<string, GroupedArc>();

    for (const flow of flows) {
      if (flow.isPrivate) {
        lan += 1;
        continue;
      }
      countries.add(flow.countryCode);
      const key = `${flow.countryCode}-${flow.pid}`;
      const flowRate = flow.bytesUpPerSec + flow.bytesDownPerSec;
      const prev = grouped.get(key);
      if (!prev) {
        grouped.set(key, {
          key,
          pid: flow.pid,
          processName: flow.processName,
          domainOrIp: flow.domain ?? flow.remoteAddr,
          countryCode: flow.countryCode,
          countryName: flow.countryName,
          lat: flow.lat,
          lon: flow.lon,
          bytesUpPerSec: flow.bytesUpPerSec,
          bytesDownPerSec: flow.bytesDownPerSec,
          rate: flowRate,
          isFlagged: flow.isFlagged,
        });
      } else {
        prev.bytesUpPerSec += flow.bytesUpPerSec;
        prev.bytesDownPerSec += flow.bytesDownPerSec;
        prev.rate += flowRate;
        prev.isFlagged = prev.isFlagged || flow.isFlagged;
        if (flow.domain) {
          prev.domainOrIp = flow.domain;
        }
      }
    }

    const sorted = Array.from(grouped.values())
      .sort(
        (a, b) =>
          Number(b.isFlagged) - Number(a.isFlagged) || b.rate - a.rate
      )
      .slice(0, 14);

    return {
      publicArcs: sorted,
      lanCount: lan,
      countryCount: countries.size,
    };
  }, [flows]);

  const focusedArc = useMemo(() => {
    if (hoveredKey) {
      const hovered = publicArcs.find((a) => a.key === hoveredKey);
      if (hovered) return hovered;
    }
    if (selectedPid !== null) {
      const selected = publicArcs.find((a) => a.pid === selectedPid);
      if (selected) return selected;
    }
    return publicArcs[0] ?? null;
  }, [hoveredKey, publicArcs, selectedPid]);

  return (
    <section className="relative h-full bg-[#09090b] flex flex-col justify-between overflow-hidden">
      {/* Friendly Header Strip */}
      <div className="px-3.5 py-2 border-b border-white/[0.08] surface-panel flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <GlobeHemisphereEast
            size={16}
            weight="regular"
            className="text-[#06b6d4] shrink-0"
          />
          <h2 className="text-[13px] font-semibold tracking-tight text-[#f4f4f5] truncate">
            {lang === "id"
              ? "Peta Koneksi Internet Langsung"
              : "Live Internet Connection Map"}
          </h2>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#94a3b8] shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-[#06b6d4] inline-block" />
            <span>{lang === "id" ? "Wajar" : "Normal"}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-[#f43f5e] inline-block" />
            <span>{lang === "id" ? "Perlu Dicek" : "Suspicious"}</span>
          </span>
          <span className="metric-mono text-[#f4f4f5] bg-[#161b22] border border-white/[0.10] rounded-full px-2 py-0.5 text-[10px]">
            {lang === "id"
              ? `${countryCount} negara`
              : `${countryCount} countries`}
          </span>
        </div>
      </div>

      {/* Equirectangular SVG Radar */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center px-2 py-1">
        <svg
          viewBox="56 18 676 326"
          className="w-full h-full max-h-full"
          role="img"
          aria-label={
            lang === "id"
              ? "Peta dunia tujuan koneksi internet aplikasi"
              : "World map of active outbound application connections"
          }
        >
          {/* Coordinate graticule */}
          {[95, 190, 285].map((y) => (
            <line
              key={`lat-${y}`}
              x1={56}
              y1={y}
              x2={732}
              y2={y}
              stroke="rgba(255,255,255,0.04)"
              strokeDasharray="2 4"
            />
          ))}
          {[160, 320, 480, 640].map((x) => (
            <line
              key={`lon-${x}`}
              x1={x}
              y1={18}
              x2={x}
              y2={344}
              stroke="rgba(255,255,255,0.04)"
              strokeDasharray="2 4"
            />
          ))}

          {/* Continents */}
          {CONTINENT_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="#0f1216"
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          ))}

          {/* Outbound Bezier Traffic Arcs */}
          {publicArcs.map((arc, index) => {
            const [tx, ty] = projectCoords(arc.lat, arc.lon);
            const mx = (ox + tx) / 2;
            const dist = Math.hypot(tx - ox, ty - oy);
            const my =
              Math.min(oy, ty) - Math.min(90, Math.max(24, dist * 0.24));
            const isSelected =
              selectedPid === arc.pid || hoveredKey === arc.key;
            const strokeColor = arc.isFlagged ? "#f43f5e" : "#06b6d4";
            const width =
              arc.rate > 500_000 ? 2.5 : arc.rate > 50_000 ? 1.8 : 1.35;
            const dPath = `M ${ox} ${oy} Q ${mx} ${my} ${tx} ${ty}`;
            const labelText =
              isSelected || index < 4
                ? friendlyCountryName(arc.countryCode, lang)
                : arc.countryCode;

            const nearOrigin =
              Math.abs(tx - ox) < 44 && Math.abs(ty - oy) < 30;
            const nearEastEdge = tx > 672;
            const labelX = nearEastEdge ? tx - 10 : tx + 10;
            const labelY = nearOrigin ? ty - 7 : ty + 4;
            const labelAnchor = nearEastEdge ? "end" : "start";

            return (
              <g
                key={arc.key}
                onClick={() => onSelectPid(arc.pid)}
                onMouseEnter={() => setHoveredKey(arc.key)}
                onMouseLeave={() =>
                  setHoveredKey((prev) => (prev === arc.key ? null : prev))
                }
                className="cursor-pointer"
              >
                {/* Wide transparent hit target so thin arcs are easy to click */}
                <path
                  d={dPath}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                />
                <path
                  d={dPath}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 0.98 : 0.64}
                  strokeWidth={isSelected ? width + 0.9 : width}
                  strokeDasharray="6 4"
                  className="radar-flow-arc"
                />
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 5.2 : 3.8}
                  fill={strokeColor}
                  fillOpacity={0.95}
                />
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 9.5 : 6.8}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 0.55 : 0.32}
                  strokeWidth="1.1"
                />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={labelAnchor}
                  fill={isSelected ? "#f4f4f5" : "#cbd5e1"}
                  fontSize={isSelected ? "12.5" : "11.5"}
                  fontWeight={isSelected ? "600" : "500"}
                  fontFamily="Geist Sans, sans-serif"
                  paintOrder="stroke"
                  stroke="#09090b"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                >
                  {labelText}
                </text>
              </g>
            );
          })}

          {/* Origin Host Marker (Your PC - placed below-left to never collide with SG) */}
          <g>
            <circle cx={ox} cy={oy} r="4.6" fill="#f4f4f5" />
            <circle
              cx={ox}
              cy={oy}
              r="9"
              fill="none"
              stroke="#06b6d4"
              strokeOpacity="0.8"
              strokeWidth="1.3"
            />
            <text
              x={ox - 11}
              y={oy + 13}
              textAnchor="end"
              fill="#f4f4f5"
              fontSize="12"
              fontWeight="600"
              fontFamily="Geist Sans, sans-serif"
              paintOrder="stroke"
              stroke="#09090b"
              strokeWidth="3.5"
              strokeLinejoin="round"
            >
              {lang === "id" ? "Laptop Kamu" : "Your PC"}
            </text>
          </g>
        </svg>

        {/* Empty External Traffic Reassurance Overlay */}
        {publicArcs.length === 0 && (
          <div className="absolute bottom-2.5 left-3 right-3 sm:right-auto sm:max-w-xs rounded-md bg-[#0f1216]/95 border border-white/[0.10] px-3 py-2 flex items-center gap-2 text-[11px] text-[#94a3b8]">
            <ShieldCheck
              size={15}
              weight="regular"
              className="text-[#06b6d4] shrink-0"
            />
            <span>
              {lang === "id"
                ? `Hening: tidak ada aplikasi yang terhubung ke luar negeri saat ini (${lanCount} koneksi lokal).`
                : `Quiet: no external internet connections right now (${lanCount} local links).`}
            </span>
          </div>
        )}

        {/* Hovered Arc Floating Card */}
        {hoveredKey && focusedArc && (
          <div className="pointer-events-none absolute top-2 left-2.5 max-w-xs rounded-md bg-[#0f1216]/95 border border-[#06b6d4]/40 px-3 py-2 space-y-0.5 text-[11px]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-[#f4f4f5]">
                {describeProcess(focusedArc.processName, false, lang).displayName}
              </span>
              <span className="metric-mono text-[#06b6d4]">
                {focusedArc.rate > 0
                  ? formatBytesPerSec(focusedArc.rate)
                  : lang === "id"
                    ? "Aktif"
                    : "Active"}
              </span>
            </div>
            <div className="text-[#94a3b8] truncate">
              {friendlyCountryName(focusedArc.countryCode, lang)}:{" "}
              <span className="metric-mono">{focusedArc.domainOrIp}</span>
            </div>
            <div className="text-[10px] text-[#7c8ca1]">
              {lang === "id"
                ? "Klik garis ini untuk melihat detail lengkap aplikasi"
                : "Click this arc to inspect the application"}
            </div>
          </div>
        )}
      </div>

      {/* Live Human-Readable Story Bar + Quick App Chips (Single-line on desktop) */}
      <div className="px-3.5 py-1.5 border-t border-white/[0.08] surface-panel flex items-center justify-between gap-2 text-[12px] shrink-0 min-w-0">
        {focusedArc ? (
          <button
            type="button"
            onClick={() => onSelectPid(focusedArc.pid)}
            className="flex items-center gap-1.5 text-left flex-1 min-w-0 rounded-md cursor-pointer hover:text-[#06b6d4] transition-colors"
          >
            <ArrowUpRight
              size={14}
              weight="regular"
              className={
                focusedArc.isFlagged
                  ? "text-[#f43f5e] shrink-0"
                  : "text-[#06b6d4] shrink-0"
              }
            />
            <span className="text-[#f4f4f5] truncate">
              {formatHumanFlowStory(
                {
                  processName: focusedArc.processName,
                  domainOrIp: focusedArc.domainOrIp,
                  countryCode: focusedArc.countryCode,
                  countryName: focusedArc.countryName,
                  bytesUpPerSec: focusedArc.bytesUpPerSec,
                  bytesDownPerSec: focusedArc.bytesDownPerSec,
                  isFlagged: focusedArc.isFlagged,
                },
                captureMode,
                lang
              )}
            </span>
          </button>
        ) : (
          <span className="text-[#94a3b8] text-[11px] truncate">
            {lang === "id"
              ? "Menunggu aplikasi membuka koneksi internet luar..."
              : "Waiting for an app to open an external internet connection..."}
          </span>
        )}

        {publicArcs.length > 1 ? (
          <div className="hidden 2xl:flex items-center gap-1 shrink-0">
            {publicArcs.slice(0, 2).map((arc) => {
              const proc = describeProcess(arc.processName, false, lang);
              const active = focusedArc?.key === arc.key;
              return (
                <button
                  key={arc.key}
                  type="button"
                  onClick={() => onSelectPid(arc.pid)}
                  className={`h-6 px-2 rounded-md text-[10px] font-medium cursor-pointer transition-colors whitespace-nowrap active:scale-[0.98] ${
                    active
                      ? "bg-[#06b6d4]/15 text-[#06b6d4] border border-[#06b6d4]/45"
                      : "bg-[#161b22] text-[#94a3b8] hover:text-[#f4f4f5] border border-white/[0.10]"
                  }`}
                >
                  {proc.displayName} ({arc.countryCode})
                </button>
              );
            })}
          </div>
        ) : (
          <span
            className="text-[10px] metric-mono text-[#7c8ca1] shrink-0 whitespace-nowrap"
            title={
              lang === "id"
                ? `${lanCount} koneksi lokal di dalam Wi-Fi rumah disaring agar peta tetap bersih`
                : `${lanCount} local LAN sockets filtered out for clarity`
            }
          >
            {lang === "id"
              ? `${lanCount} lokal disaring`
              : `${lanCount} LAN filtered`}
          </span>
        )}
      </div>
    </section>
  );
}
