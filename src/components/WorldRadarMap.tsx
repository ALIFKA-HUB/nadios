import { ArrowUpRight, GlobeHemisphereEast } from "@phosphor-icons/react";
import { useMemo } from "react";
import type { ConnectionFlow } from "../types/telemetry";
import { formatBytesPerSec } from "../utils/formatters";

interface WorldRadarMapProps {
  flows: ConnectionFlow[];
  selectedPid: number | null;
  onSelectPid: (pid: number) => void;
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

export function WorldRadarMap({
  flows,
  selectedPid,
  onSelectPid,
}: WorldRadarMapProps) {
  const [ox, oy] = projectCoords(ORIGIN_LAT, ORIGIN_LON);

  const { publicArcs, lanCount, tickerFlow } = useMemo(() => {
    let lan = 0;
    const grouped = new Map<
      string,
      {
        key: string;
        pid: number;
        processName: string;
        domainOrIp: string;
        countryCode: string;
        countryName: string;
        lat: number;
        lon: number;
        rate: number;
        isFlagged: boolean;
      }
    >();

    for (const flow of flows) {
      if (flow.isPrivate) {
        lan += 1;
        continue;
      }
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
          rate: flowRate,
          isFlagged: flow.isFlagged,
        });
      } else {
        prev.rate += flowRate;
        prev.isFlagged = prev.isFlagged || flow.isFlagged;
        if (flow.domain) {
          prev.domainOrIp = flow.domain;
        }
      }
    }

    const sorted = Array.from(grouped.values())
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 14);

    return {
      publicArcs: sorted,
      lanCount: lan,
      tickerFlow: sorted[0] ?? null,
    };
  }, [flows]);

  return (
    <section className="relative h-full bg-[#09090b] flex flex-col justify-between overflow-hidden">
      {/* Header strip */}
      <div className="px-3 py-2 border-b border-white/[0.08] bg-[#0f1216] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <GlobeHemisphereEast size={15} weight="regular" className="text-[#06b6d4]" />
          <h2 className="text-[12px] font-medium tracking-wide uppercase text-[#f4f4f5]">
            World Connection Radar
          </h2>
        </div>
        <div className="flex items-center gap-3 text-[11px] metric-mono text-[#94a3b8]">
          <span>{publicArcs.length} GLOBAL ARCS</span>
          <span className="text-[#64748b]">{lanCount} LAN FILTERED</span>
        </div>
      </div>

      {/* Equirectangular SVG Radar */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-2">
        <svg
          viewBox="0 0 800 380"
          className="w-full h-full max-h-full"
          role="img"
          aria-label="Global outbound connection vector radar"
        >
          {/* Coordinate graticule */}
          {[95, 190, 285].map((y) => (
            <line
              key={`lat-${y}`}
              x1={0}
              y1={y}
              x2={800}
              y2={y}
              stroke="rgba(255,255,255,0.04)"
              strokeDasharray="2 4"
            />
          ))}
          {[160, 320, 480, 640].map((x) => (
            <line
              key={`lon-${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={380}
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
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          ))}

          {/* Outbound Bezier Traffic Arcs */}
          {publicArcs.map((arc) => {
            const [tx, ty] = projectCoords(arc.lat, arc.lon);
            const mx = (ox + tx) / 2;
            const dist = Math.hypot(tx - ox, ty - oy);
            const my = Math.min(oy, ty) - Math.min(95, Math.max(24, dist * 0.25));
            const isSelected = selectedPid === arc.pid;
            const strokeColor = arc.isFlagged ? "#f43f5e" : "#06b6d4";
            const width = arc.rate > 500_000 ? 2.2 : arc.rate > 50_000 ? 1.5 : 1.1;

            return (
              <g
                key={arc.key}
                onClick={() => onSelectPid(arc.pid)}
                className="cursor-pointer"
              >
                <path
                  d={`M ${ox} ${oy} Q ${mx} ${my} ${tx} ${ty}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 0.95 : 0.55}
                  strokeWidth={isSelected ? width + 0.8 : width}
                  strokeDasharray="6 4"
                  className="radar-flow-arc"
                />
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 5 : 3.5}
                  fill={strokeColor}
                  fillOpacity={0.9}
                />
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 9 : 6.5}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={0.35}
                  strokeWidth="1"
                />
                <text
                  x={tx + 8}
                  y={ty + 3}
                  fill="#f4f4f5"
                  fontSize="10"
                  fontFamily="Geist Mono, monospace"
                >
                  {arc.countryCode}
                </text>
              </g>
            );
          })}

          {/* Origin Host Marker */}
          <circle cx={ox} cy={oy} r="4.5" fill="#f4f4f5" />
          <circle
            cx={ox}
            cy={oy}
            r="9"
            fill="none"
            stroke="#06b6d4"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Live Human-Readable Ticker */}
      <div className="px-3 py-1.5 border-t border-white/[0.08] bg-[#0f1216] flex items-center justify-between gap-2 text-[11px] shrink-0">
        {tickerFlow ? (
          <button
            type="button"
            onClick={() => onSelectPid(tickerFlow.pid)}
            className="flex items-center gap-1.5 text-left truncate cursor-pointer hover:text-[#06b6d4] transition-colors"
          >
            <ArrowUpRight
              size={13}
              weight="regular"
              className={
                tickerFlow.isFlagged ? "text-[#f43f5e]" : "text-[#06b6d4]"
              }
            />
            <span className="metric-mono text-[#f4f4f5] font-medium">
              {tickerFlow.processName}
            </span>
            <span className="text-[#64748b]">to</span>
            <span className="metric-mono text-[#94a3b8] truncate">
              {tickerFlow.domainOrIp} ({tickerFlow.countryName})
            </span>
            <span className="metric-mono text-[#06b6d4] shrink-0">
              {formatBytesPerSec(tickerFlow.rate)}
            </span>
          </button>
        ) : (
          <span className="text-[#64748b] metric-mono">
            Awaiting active external network arteries
          </span>
        )}
        <span className="text-[10px] metric-mono text-[#64748b] shrink-0">
          OFFLINE GEOIP
        </span>
      </div>
    </section>
  );
}
