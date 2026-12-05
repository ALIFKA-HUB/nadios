import { useMemo } from "react";
import rawHairlineHtml from "../../assets/hairline-seismograph.html?raw";
import type { UiLanguage, UiTheme } from "../utils/friendlyLabels";

interface HairlineSeismographProps {
  compact?: boolean;
  theme?: UiTheme;
  lang?: UiLanguage;
}

export function HairlineSeismograph({
  compact = true,
  theme = "dark",
  lang = "id",
}: HairlineSeismographProps) {
  const srcDoc = useMemo(() => {
    const isLight = theme === "light";
    const ground = isLight ? "#fcfdff" : "#121824";
    const plateBg = isLight ? "#eef3f8" : "#0b0f17";
    const ink = isLight ? "#0f172a" : "#f4f4f5";
    const muted = isLight ? "#475569" : "#94a3b8";
    const line = isLight
      ? "rgba(15, 23, 42, 0.10)"
      : "rgba(255, 255, 255, 0.08)";
    const hi = isLight ? "#0891b2" : "#06b6d4";
    const edge = isLight ? "#475569" : "#94a3b8";
    const mid = isLight ? "#94a3b8" : "#475569";
    const lo = isLight ? "#cbd5e1" : "#273549";
    const nameLabel = lang === "id" ? "denyut nadi 12m" : "pulse trace 12m";
    const restLabel = lang === "id" ? "siaga" : "standby";
    const liveLabel = lang === "id" ? "sekarang" : "live";

    const cockpitOverride = `
<style>
  :root, :root[data-theme="${theme}"] {
    color-scheme: ${theme} !important;
    --ground: ${ground} !important;
    --ink: ${ink} !important;
    --muted: ${muted} !important;
    --line: ${line} !important;
    --hairline-plate: ${plateBg} !important;
    --hairline-hi: ${hi} !important;
    --hairline-edge: ${edge} !important;
    --hairline-mid: ${mid} !important;
    --hairline-lo: ${lo} !important;
  }
  html, body {
    background: ${ground} !important;
    margin: 0 !important;
    padding: ${compact ? "2px 4px" : "6px 8px"} !important;
    min-height: 0 !important;
    height: 100% !important;
    width: 100% !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
  }
  main {
    max-width: 100% !important;
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    display: flex !important;
    flex-direction: column !important;
  }
  .plate {
    border-radius: 12px !important;
    border-color: ${line} !important;
    background: ${plateBg} !important;
    flex: 1 1 0% !important;
    min-height: 0 !important;
    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  [data-hairline] {
    position: relative !important;
    display: block !important;
    height: 100% !important;
    width: auto !important;
    max-width: 100% !important;
    aspect-ratio: 5 / 4 !important;
    margin: 0 auto !important;
  }
  .controls, #means, #rules {
    display: none !important;
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: 0.01ms !important;
      animation: none !important;
    }
  }
</style>
`;

    const localeSync = `
<script>
  window.addEventListener("DOMContentLoaded", function () {
    var nameEl = document.getElementById("name");
    var readEl = document.getElementById("read");
    var restText = ${JSON.stringify(restLabel)};
    var liveText = ${JSON.stringify(liveLabel)};
    if (nameEl) nameEl.textContent = ${JSON.stringify(nameLabel)};
    function syncRead() {
      if (!readEl) return;
      if (readEl.textContent === "rest" && readEl.textContent !== restText) {
        readEl.textContent = restText;
      } else if (readEl.textContent === "live" && readEl.textContent !== liveText) {
        readEl.textContent = liveText;
      }
    }
    syncRead();
    if (readEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncRead).observe(readEl, { childList: true, characterData: true, subtree: true });
    }
  });
</script>
`;

    return rawHairlineHtml
      .replace('<html lang="en">', `<html lang="${lang}" data-theme="${theme}">`)
      .replace("</head>", `${cockpitOverride}</head>`)
      .replace("</body>", `${localeSync}</body>`);
  }, [compact, lang, theme]);

  return (
    <iframe
      title={
        lang === "id"
          ? "Instrumen Denyut Jaringan NadiOS"
          : "NadiOS Network Pulse Instrument"
      }
      srcDoc={srcDoc}
      sandbox="allow-scripts"
      className="w-full h-full border-0 bg-transparent block"
    />
  );
}
