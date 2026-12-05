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
    --muted: #64748b !important;
    --line: rgba(255, 255, 255, 0.08) !important;
  }
  html, body {
    background: #0f1216 !important;
    margin: 0 !important;
    padding: ${compact ? "4px 6px" : "8px 10px"} !important;
    min-height: 0 !important;
    height: 100% !important;
    overflow: hidden !important;
  }
  main {
    max-width: 100% !important;
    width: 100% !important;
  }
  .plate {
    border-radius: 0 !important;
    border-color: rgba(255, 255, 255, 0.08) !important;
    background: #09090b !important;
  }
  [data-hairline] {
    --hl-hi: #06b6d4 !important;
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
