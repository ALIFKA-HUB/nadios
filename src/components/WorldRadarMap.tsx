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
  type UiTheme,
} from "../utils/friendlyLabels";

interface WorldRadarMapProps {
  flows: ConnectionFlow[];
  selectedPid: number | null;
  onSelectPid: (pid: number) => void;
  captureMode?: CaptureMode;
  lang?: UiLanguage;
  theme?: UiTheme;
  embedded?: boolean;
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
  theme = "dark",
  embedded = false,
}: WorldRadarMapProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [ox, oy] = projectCoords(ORIGIN_LAT, ORIGIN_LON);
  const isLight = theme === "light";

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

  const graticuleColor = isLight
    ? "rgba(15, 23, 42, 0.06)"
    : "rgba(255, 255, 255, 0.05)";
  const continentFill = isLight ? "#d7e3ef" : "#172234";
  const continentStroke = isLight
    ? "rgba(15, 23, 42, 0.16)"
    : "rgba(255, 255, 255, 0.14)";
  const labelPrimary = isLight ? "#0f172a" : "#f4f4f5";
  const labelSecondary = isLight ? "#1e293b" : "#cbd5e1";
  const labelHalo = isLight ? "#eaf1f8" : "#0d131f";

  return (
    <section
      className={`relative h-full flex flex-col justify-between overflow-hidden ${
        embedded ? "" : "rounded-2xl surface-panel"
      }`}
    >
      {/* Friendly Header Strip */}
      {!embedded && (
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <GlobeHemisphereEast
              size={17}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <h2 className="text-[15px] font-semibold tracking-tight text-ink truncate">
              {lang === "id"
                ? "Peta Koneksi Internet Langsung"
                : "Live Internet Connection Map"}
            </h2>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-body shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span
                className={`w-3 border-t-2 border-dashed inline-block ${
                  isLight ? "border-[#0891b2]" : "border-[#06b6d4]"
                }`}
              />
              <span>{lang === "id" ? "Wajar" : "Normal"}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span
                className={`w-3 border-t-2 border-dashed inline-block ${
                  isLight ? "border-[#e11d48]" : "border-[#f43f5e]"
                }`}
              />
              <span>{lang === "id" ? "Perlu Dicek" : "Suspicious"}</span>
            </span>
            <span className="metric-mono badge-accent rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
              {lang === "id"
                ? `${countryCount} negara`
                : `${countryCount} countries`}
            </span>
          </div>
        </div>
      )}

      {/* Cartographic SVG Map Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-2.5">
        <div
          className={`relative w-full h-full rounded-xl border border-hairline flex items-center justify-center overflow-hidden ${
            isLight ? "bg-[#eaf1f8]" : "bg-[#0d131f]"
          }`}
        >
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
                stroke={graticuleColor}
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
                stroke={graticuleColor}
                strokeDasharray="2 4"
              />
            ))}

            {/* Continents */}
            {CONTINENT_PATHS.map((d, i) => (
              <path
                key={i}
                d={d}
                fill={continentFill}
                stroke={continentStroke}
                strokeWidth="1.15"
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
              const strokeColor = arc.isFlagged
                ? isLight
                  ? "#e11d48"
                  : "#f43f5e"
                : isLight
                  ? "#0891b2"
                  : "#06b6d4";
              const width =
                arc.rate > 500_000 ? 2.6 : arc.rate > 50_000 ? 1.95 : 1.5;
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
                    strokeOpacity={isSelected ? 0.98 : 0.72}
                    strokeWidth={isSelected ? width + 0.9 : width}
                    strokeDasharray="6 4"
                    className="radar-flow-arc"
                  />
                  <circle
                    cx={tx}
                    cy={ty}
                    r={isSelected ? 5.4 : 4.1}
                    fill={strokeColor}
                    fillOpacity={0.96}
                  />
                  <circle
                    cx={tx}
                    cy={ty}
                    r={isSelected ? 9.8 : 7}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={isSelected ? 0.55 : 0.34}
                    strokeWidth="1.2"
                  />
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={labelAnchor}
                    fill={isSelected ? labelPrimary : labelSecondary}
                    fontSize={isSelected ? "12.5" : "11.5"}
                    fontWeight={isSelected ? "600" : "500"}
                    fontFamily="Geist Sans, sans-serif"
                    paintOrder="stroke"
                    stroke={labelHalo}
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  >
                    {labelText}
                  </text>
                </g>
              );
            })}

            {/* Origin Host Marker (Your PC) */}
            <g>
              <circle cx={ox} cy={oy} r="4.8" fill={labelPrimary} />
              <circle
                cx={ox}
                cy={oy}
                r="9.2"
                fill="none"
                stroke={isLight ? "#0891b2" : "#06b6d4"}
                strokeOpacity="0.85"
                strokeWidth="1.4"
              />
              <text
                x={ox - 11}
                y={oy + 13}
                textAnchor="end"
                fill={labelPrimary}
                fontSize="12"
                fontWeight="600"
                fontFamily="Geist Sans, sans-serif"
                paintOrder="stroke"
                stroke={labelHalo}
                strokeWidth="3.8"
                strokeLinejoin="round"
              >
                {lang === "id" ? "Laptop Kamu" : "Your PC"}
              </text>
            </g>
          </svg>

          {/* Empty External Traffic Reassurance Overlay */}
          {publicArcs.length === 0 && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs rounded-xl surface-panel px-3.5 py-2.5 flex items-center gap-2.5 text-[12px] text-body">
              <ShieldCheck
                size={16}
                weight="regular"
                className="text-accent-safe shrink-0"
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
            <div className="pointer-events-none absolute top-2.5 left-2.5 max-w-xs rounded-xl surface-panel px-3.5 py-2.5 space-y-0.5 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-ink">
                  {describeProcess(focusedArc.processName, false, lang).displayName}
                </span>
                <span className="metric-mono text-accent-safe font-semibold">
                  {focusedArc.rate > 0
                    ? formatBytesPerSec(focusedArc.rate)
                    : lang === "id"
                      ? "Aktif"
                      : "Active"}
                </span>
              </div>
              <div className="text-body truncate">
                {friendlyCountryName(focusedArc.countryCode, lang)}:{" "}
                <span className="metric-mono">{focusedArc.domainOrIp}</span>
              </div>
              <div className="text-[11px] text-muted-safe">
                {lang === "id"
                  ? "Klik garis ini untuk membuka detail aplikasi"
                  : "Click this arc to inspect the application"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Human-Readable Story Bar */}
      <div className="px-4 py-2.5 border-t border-hairline flex items-center justify-between gap-2 text-[12.5px] shrink-0 min-w-0">
        {focusedArc ? (
          <button
            type="button"
            onClick={() => onSelectPid(focusedArc.pid)}
            className="flex items-center gap-2 text-left flex-1 min-w-0 rounded-xl cursor-pointer hover:text-accent-safe transition-colors"
          >
            <ArrowUpRight
              size={15}
              weight="regular"
              className={
                focusedArc.isFlagged
                  ? "text-danger-safe shrink-0"
                  : "text-accent-safe shrink-0"
              }
            />
            <span className="text-ink font-medium truncate">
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
          <span className="text-body text-[12px] truncate">
            {lang === "id"
              ? "Menunggu aplikasi membuka koneksi internet luar..."
              : "Waiting for an app to open an external internet connection..."}
          </span>
        )}

        <span
          className="text-[11px] metric-mono text-muted-safe shrink-0 whitespace-nowrap"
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
      </div>
    </section>
  );
}
