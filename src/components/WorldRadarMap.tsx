import {
  ArrowUpRight,
  GlobeHemisphereEast,
  Pause,
  Play,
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
import { CornerCrosshairs } from "./BrandMark";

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

// High-craft equirectangular cartographic coastlines (projected on 800 x 380 world grid)
const CONTINENT_PATHS: string[] = [
  // North & Central America
  "M 58 66 L 84 48 L 118 46 L 154 44 L 188 52 L 216 62 L 228 76 L 246 84 L 242 98 L 226 112 L 214 128 L 204 146 L 192 152 L 184 146 L 176 158 L 186 174 L 198 182 L 186 186 L 166 172 L 148 158 L 136 138 L 118 118 L 106 94 L 84 82 L 62 78 Z",
  // Greenland
  "M 244 26 L 284 22 L 314 34 L 306 58 L 284 72 L 264 62 L 248 44 Z",
  // South America
  "M 206 188 L 228 188 L 254 202 L 278 218 L 286 238 L 274 266 L 256 292 L 240 318 L 226 340 L 214 338 L 208 310 L 202 276 L 194 242 L 192 214 Z",
  // UK & Ireland
  "M 378 66 L 388 64 L 392 78 L 382 84 L 376 76 Z",
  // Scandinavia
  "M 404 38 L 432 32 L 452 44 L 444 64 L 428 68 L 418 56 L 406 54 Z",
  // Mainland Europe
  "M 376 92 L 396 84 L 418 76 L 444 74 L 464 82 L 458 100 L 440 112 L 422 108 L 412 118 L 398 112 L 384 114 L 372 106 Z",
  // Africa
  "M 372 124 L 404 118 L 436 122 L 462 132 L 478 154 L 494 176 L 484 202 L 468 232 L 456 266 L 438 286 L 420 282 L 408 250 L 398 216 L 384 196 L 362 178 L 354 156 L 360 136 Z",
  // Madagascar
  "M 494 236 L 502 234 L 500 258 L 490 256 Z",
  // Middle East & Arabian Peninsula
  "M 464 116 L 498 114 L 516 126 L 526 146 L 504 162 L 484 156 L 470 136 Z",
  // Russia, Central & East Asia
  "M 454 50 L 506 38 L 574 36 L 642 42 L 704 50 L 728 66 L 706 86 L 682 102 L 664 116 L 644 134 L 622 146 L 604 148 L 588 134 L 574 144 L 558 168 L 544 166 L 532 140 L 516 122 L 496 112 L 468 106 L 458 84 Z",
  // Japan Archipelago
  "M 692 98 L 704 92 L 712 104 L 702 118 L 690 124 L 684 116 Z",
  // Southeast Asia Mainland (Indochina & Malay Peninsula)
  "M 602 148 L 626 150 L 636 168 L 624 182 L 614 188 L 606 174 Z",
  // Philippines
  "M 656 154 L 664 156 L 668 174 L 658 176 Z",
  // Indonesia: Sumatra, Java, Kalimantan, Sulawesi, Papua
  "M 600 184 L 616 196 L 624 206 L 616 210 L 602 198 Z",
  "M 624 210 L 652 213 L 654 219 L 624 216 Z",
  "M 632 184 L 650 182 L 654 198 L 638 202 L 630 194 Z",
  "M 658 190 L 668 188 L 666 204 L 656 202 Z",
  "M 678 198 L 708 202 L 716 214 L 692 214 L 676 206 Z",
  // Australia
  "M 642 232 L 672 224 L 702 230 L 720 250 L 716 278 L 694 294 L 664 286 L 640 272 L 634 250 Z",
  // New Zealand
  "M 738 290 L 748 286 L 746 308 L 734 314 Z",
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
  const [motionPaused, setMotionPaused] = useState(false);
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

  const mapColors = isLight
    ? {
        landFill: "oklch(88.5% 0.015 232)",
        landStroke: "oklch(62% 0.022 234)",
        grid: "oklch(25% 0.015 238 / 0.08)",
        arcNormal: "oklch(54% 0.125 215)",
        arcDanger: "oklch(56.5% 0.215 16)",
        label: "oklch(28% 0.02 240)",
        labelActive: "oklch(16% 0.014 240)",
        labelHalo: "oklch(94.8% 0.008 232)",
        originCore: "oklch(16% 0.014 240)",
        originRing: "oklch(54% 0.125 215)",
      }
    : {
        landFill: "oklch(21.5% 0.008 238)",
        landStroke: "oklch(44% 0.020 225 / 0.48)",
        grid: "oklch(96% 0.005 240 / 0.055)",
        arcNormal: "oklch(75% 0.145 213)",
        arcDanger: "oklch(66% 0.215 16)",
        label: "oklch(84% 0.016 242)",
        labelActive: "oklch(97% 0.004 240)",
        labelHalo: "oklch(13.8% 0.005 240)",
        originCore: "oklch(97% 0.004 240)",
        originRing: "oklch(71.5% 0.143 215)",
      };

  return (
    <section
      data-paused={motionPaused || Boolean(hoveredKey) ? "true" : "false"}
      className={`relative h-full flex flex-col justify-between overflow-hidden ${
        embedded ? "bg-plate" : "rounded-xl surface-panel"
      }`}
    >
      {/* Header Strip */}
      <div className="px-4 py-2.5 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <GlobeHemisphereEast
            size={16}
            weight="regular"
            className="text-accent-safe shrink-0"
          />
          <h2 className="text-[14px] font-semibold tracking-tight text-ink truncate">
            {embedded
              ? lang === "id"
                ? "Peta Koneksi"
                : "Connection Map"
              : lang === "id"
                ? "Peta Koneksi Internet Langsung"
                : "Live Internet Connection Map"}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 text-[11.5px] text-body shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-accent inline-block" />
            <span>{lang === "id" ? "Wajar" : "Normal"}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-danger inline-block" />
            <span>{lang === "id" ? "Perlu Dicek" : "Suspicious"}</span>
          </span>
          <span className="metric-mono badge-neutral rounded-full px-2.5 py-0.5 text-[11px] font-medium">
            {lang === "id"
              ? `${countryCount} negara`
              : `${countryCount} countries`}
          </span>
          <button
            type="button"
            onClick={() => setMotionPaused((prev) => !prev)}
            aria-pressed={motionPaused}
            aria-label={
              motionPaused
                ? lang === "id"
                  ? "Putar animasi peta"
                  : "Resume map animation"
                : lang === "id"
                  ? "Jeda animasi peta"
                  : "Pause map animation"
            }
            title={
              motionPaused
                ? lang === "id"
                  ? "Lanjutkan animasi alur peta"
                  : "Resume arc flow motion"
                : lang === "id"
                  ? "Jeda animasi alur peta"
                  : "Pause arc flow motion"
            }
            className="h-6 w-6 rounded-md btn-secondary inline-flex items-center justify-center cursor-pointer"
          >
            {motionPaused ? (
              <Play size={11} weight="fill" />
            ) : (
              <Pause size={11} weight="fill" />
            )}
          </button>
        </div>
      </div>

      {/* Cartographic World Radar Canvas */}
      <div className="relative flex-1 min-h-0 bg-map-ocean flex items-center justify-center overflow-hidden">
        <CornerCrosshairs />

        <svg
          viewBox="46 16 710 330"
          className="w-full h-full max-h-full relative z-[2]"
          role="img"
          aria-label={
            lang === "id"
              ? "Peta dunia tujuan koneksi internet aplikasi"
              : "World map of active outbound application connections"
          }
        >
          <defs>
            <pattern
              id="nadios-radar-dots"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="6"
                cy="6"
                r="0.7"
                fill={mapColors.grid}
              />
            </pattern>
          </defs>

          {/* Subtle dot-matrix ocean coordinate field */}
          <rect x="46" y="16" width="710" height="330" fill="url(#nadios-radar-dots)" />

          {/* Clean Equatorial & Meridian Hairlines */}
          {[95, 190, 285].map((y) => (
            <line
              key={`lat-${y}`}
              x1={46}
              y1={y}
              x2={756}
              y2={y}
              stroke={mapColors.grid}
              strokeWidth="1"
            />
          ))}
          {[160, 320, 480, 640].map((x) => (
            <line
              key={`lon-${x}`}
              x1={x}
              y1={16}
              x2={x}
              y2={346}
              stroke={mapColors.grid}
              strokeWidth="1"
            />
          ))}

          {/* Detailed Geographic Continents & Archipelago */}
          {CONTINENT_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill={mapColors.landFill}
              stroke={mapColors.landStroke}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          ))}

          {/* Outbound Telemetry Arcs */}
          {publicArcs.map((arc, index) => {
            const [tx, ty] = projectCoords(arc.lat, arc.lon);
            const mx = (ox + tx) / 2;
            const dist = Math.hypot(tx - ox, ty - oy);
            const my =
              Math.min(oy, ty) - Math.min(92, Math.max(26, dist * 0.25));
            const isSelected =
              selectedPid === arc.pid || hoveredKey === arc.key;
            const strokeColor = arc.isFlagged
              ? mapColors.arcDanger
              : mapColors.arcNormal;
            const width =
              arc.rate > 500_000 ? 2.4 : arc.rate > 50_000 ? 1.85 : 1.4;
            const dPath = `M ${ox} ${oy} Q ${mx} ${my} ${tx} ${ty}`;
            const labelText =
              isSelected || index < 4
                ? friendlyCountryName(arc.countryCode, lang)
                : arc.countryCode;

            const nearOrigin =
              Math.abs(tx - ox) < 46 && Math.abs(ty - oy) < 32;
            const nearEastEdge = tx > 684;
            const labelX = nearEastEdge ? tx - 10 : tx + 10;
            const labelY = nearOrigin ? ty - 8 : ty + 4;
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
                {/* Faint solid trajectory guide */}
                <path
                  d={dPath}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 0.34 : 0.18}
                  strokeWidth={isSelected ? width + 0.6 : width}
                />
                {/* Animated telemetry pulse dashes */}
                <path
                  d={dPath}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 1 : 0.78}
                  strokeWidth={isSelected ? width + 0.75 : width}
                  strokeDasharray="6 6"
                  className="radar-flow-arc"
                />
                <circle cx={tx} cy={ty} r={isSelected ? 4.8 : 3.6} fill={strokeColor} />
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 9.5 : 6.8}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={isSelected ? 0.65 : 0.36}
                  strokeWidth="1.2"
                />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={labelAnchor}
                  fill={isSelected ? mapColors.labelActive : mapColors.label}
                  fontSize={isSelected ? "12.5" : "11.5"}
                  fontWeight={isSelected ? "600" : "500"}
                  fontFamily="Geist Sans, sans-serif"
                  paintOrder="stroke"
                  stroke={mapColors.labelHalo}
                  strokeWidth="3.8"
                  strokeLinejoin="round"
                >
                  {labelText}
                </text>
              </g>
            );
          })}

          {/* Origin Host Marker (Jakarta - Your PC) */}
          <g>
            <circle cx={ox} cy={oy} r="4.5" fill={mapColors.originCore} />
            <circle
              cx={ox}
              cy={oy}
              r="9.2"
              fill="none"
              stroke={mapColors.originRing}
              strokeOpacity="0.88"
              strokeWidth="1.35"
            />
            <text
              x={ox - 11}
              y={oy + 14}
              textAnchor="end"
              fill={mapColors.originCore}
              fontSize="12"
              fontWeight="600"
              fontFamily="Geist Sans, sans-serif"
              paintOrder="stroke"
              stroke={mapColors.labelHalo}
              strokeWidth="4"
              strokeLinejoin="round"
            >
              {lang === "id" ? "Laptop Kamu" : "Your PC"}
            </text>
          </g>
        </svg>

        {/* Empty External Traffic Reassurance Overlay */}
        {publicArcs.length === 0 && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs z-10 rounded-lg surface-panel px-3 py-2 flex items-center gap-2 text-[12px] text-body">
            <ShieldCheck
              size={15}
              weight="regular"
              className="text-accent-safe shrink-0"
            />
            <span>
              {lang === "id"
                ? `Hening: tidak ada aplikasi terhubung ke luar negeri (${lanCount} koneksi lokal).`
                : `Quiet: no external internet connections right now (${lanCount} local links).`}
            </span>
          </div>
        )}

        {/* Hovered Arc Floating Detail Plate */}
        {hoveredKey && focusedArc && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-xs rounded-lg surface-modal px-3 py-2 space-y-0.5 text-[11.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-ink">
                {describeProcess(focusedArc.processName, false, lang).displayName}
              </span>
              <span className="metric-mono font-semibold text-accent-safe">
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
          </div>
        )}
      </div>

      {/* Live Human-Readable Story Footer */}
      <div className="px-4 py-2 border-t border-hairline flex items-center justify-between gap-2 text-[12.5px] shrink-0 min-w-0">
        {focusedArc ? (
          <button
            type="button"
            onClick={() => onSelectPid(focusedArc.pid)}
            className="flex items-center gap-1.5 text-left flex-1 min-w-0 rounded-md cursor-pointer text-ink hover:text-accent-safe transition-colors"
          >
            <ArrowUpRight
              size={14}
              weight="regular"
              className={
                focusedArc.isFlagged
                  ? "text-danger-safe shrink-0"
                  : "text-accent-safe shrink-0"
              }
            />
            <span className="truncate font-medium">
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
          <span className="text-muted-safe text-[12px] truncate">
            {lang === "id"
              ? "Menunggu aplikasi membuka koneksi internet luar..."
              : "Waiting for an app to open an external internet connection..."}
          </span>
        )}

        <span className="text-[11px] metric-mono text-muted-safe shrink-0 whitespace-nowrap">
          {lang === "id"
            ? `${lanCount} lokal disaring`
            : `${lanCount} LAN filtered`}
        </span>
      </div>
    </section>
  );
}
