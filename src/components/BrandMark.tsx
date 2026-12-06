interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Exact Brandkit White-Tile Pulse-N Emblem (Panels 1, 3, and 7 of brandkit-nadios.jpg):
 * Solid rounded off-white plate with a bold geometric obsidian N bisected by a seismograph spike.
 */
export function BrandMark({ size = 28, className = "shrink-0" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-label="NadiOS Brand Mark"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7.5"
        style={{ fill: "var(--text-primary)" }}
      />
      {/* Heavy geometric N letterform */}
      <path
        d="M8.5 24V8H12.2L19.8 19.2V8H23.5V24H19.8L12.2 12.8V24H8.5Z"
        style={{ fill: "var(--bg-canvas)" }}
      />
      {/* Negative-space pulse waveform bisecting the N */}
      <path
        d="M4.5 16H10.8L13.1 10.6L16.3 22.2L19.1 13.4L21.1 16H27.5"
        style={{ stroke: "var(--text-primary)" }}
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner crisp seismograph incision line */}
      <path
        d="M4.8 16H10.8L13.1 10.6L16.3 22.2L19.1 13.4L21.1 16H27.2"
        style={{ stroke: "var(--bg-canvas)" }}
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Precision registration crosshair marks from Brandkit Panel 2 (Logo Construction).
 */
export function CornerCrosshairs() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1]"
    >
      {[
        "top-2 left-2",
        "top-2 right-2",
        "bottom-2 left-2",
        "bottom-2 right-2",
      ].map((pos) => (
        <svg
          key={pos}
          width="9"
          height="9"
          viewBox="0 0 9 9"
          fill="none"
          className={`absolute ${pos}`}
        >
          <path
            d="M4.5 0V9M0 4.5H9"
            style={{ stroke: "var(--crosshair-ink)" }}
            strokeWidth="1"
          />
        </svg>
      ))}
    </div>
  );
}
