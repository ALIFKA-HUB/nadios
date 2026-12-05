import { useMemo } from "react";
import rawHairlineHtml from "../../assets/hairline-seismograph.html?raw";

interface HairlineSeismographProps {
  compact?: boolean;
}

export function HairlineSeismograph({ compact = true }: HairlineSeismographProps) {
  const srcDoc = useMemo(() => {
    const cockpitOverride = `
<style>
  :root, :root[data-theme="dark"] {
    --ground: #0f1216 !important;
    --ink: #e4e4e7 !important;
    --muted: #7c8ca1 !important;
    --line: rgba(255, 255, 255, 0.08) !important;
  }
  html, body {
    background: #0f1216 !important;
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
    border-radius: 6px !important;
    border-color: rgba(255, 255, 255, 0.08) !important;
    background: #09090b !important;
    flex: 1 1 0% !important;
    min-height: 0 !important;
    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  [data-hairline] {
    --hl-hi: #06b6d4 !important;
    height: 100% !important;
    width: auto !important;
    max-width: 100% !important;
    aspect-ratio: 5 / 4 !important;
    margin: 0 auto !important;
  }
  ${compact ? ".controls, #means, #rules { display: none !important; }" : ""}
</style>
`;
    return rawHairlineHtml
      .replace('<html lang="en">', '<html lang="en" data-theme="dark">')
      .replace("</head>", `${cockpitOverride}</head>`);
  }, [compact]);

  return (
    <iframe
      title="Hairline Seismograph Flight Recorder Instrument"
      srcDoc={srcDoc}
      sandbox="allow-scripts"
      className="w-full h-full border-0 bg-[#0f1216] block"
    />
  );
}
