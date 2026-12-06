import { describe, expect, it } from "vitest";

const srcFiles = import.meta.glob<string>(
  ["../**/*.ts", "../**/*.tsx"],
  { query: "?raw", import: "default", eager: true }
);

const rootDocs = import.meta.glob<string>(
  [
    "../../index.html",
    "../../PRD.md",
    "../../DESIGN.md",
    "../../ARCHITECTURE.md",
    "../../COMMIT_PLAN.md",
    "../../README.md",
  ],
  { query: "?raw", import: "default", eager: true }
);

const FORBIDDEN_DASHES = new RegExp(
  `[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`,
  "g"
);
const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}]/u;

describe("NadiOS Anti-AI-Slop Pre-Flight Audit (DESIGN.md Section 5)", () => {
  it("contains zero em-dash or en-dash characters across source code and docs", () => {
    const allEntries = { ...srcFiles, ...rootDocs };
    expect(Object.keys(allEntries).length).toBeGreaterThan(10);

    for (const [filePath, content] of Object.entries(allEntries)) {
      const matches = content.match(FORBIDDEN_DASHES);
      expect(
        matches,
        `Found forbidden em-dash/en-dash in ${filePath}`
      ).toBeNull();
    }
  });

  it("uses zero pure black (#000000), zero lucide-react, zero h-screen, and zero emojis in UI", () => {
    for (const [filePath, content] of Object.entries({
      ...srcFiles,
      "../../index.html": rootDocs["../../index.html"] ?? "",
    })) {
      if (filePath.endsWith("antiSlopAudit.test.ts")) continue;

      expect(
        content.toLowerCase().includes("#000000"),
        `Pure black #000000 forbidden in ${filePath}`
      ).toBe(false);
      expect(
        content.includes("lucide-react"),
        `Forbidden icon library lucide-react in ${filePath}`
      ).toBe(false);
      expect(
        /\bh-screen\b/.test(content),
        `Unstable viewport unit h-screen forbidden in ${filePath}; use min-h-[100dvh]`
      ).toBe(false);
      expect(
        content.includes('addEventListener("scroll"'),
        `Raw scroll listener forbidden in ${filePath}`
      ).toBe(false);
      expect(
        EMOJI_PATTERN.test(content),
        `Emoji character forbidden in ${filePath}`
      ).toBe(false);
    }
  });

  it("enforces metric-mono tabular-nums and WCAG AA dark text on Signal Cyan CTAs", () => {
    const numericComponents = [
      "../components/TopTelemetryBar.tsx",
      "../components/WorldRadarMap.tsx",
      "../components/ProtocolAnomalyPanel.tsx",
      "../components/ProcessArteriesTable.tsx",
      "../components/FlowInspectorDrawer.tsx",
      "../components/FlightRecorderDock.tsx",
    ];

    for (const key of numericComponents) {
      const code = srcFiles[key];
      expect(code, `Missing component ${key}`).toBeDefined();
      expect(code, `${key} must use .metric-mono for tabular-nums`).toContain(
        "metric-mono"
      );
    }

    const ctaSurfaces = [
      ...numericComponents,
      "../components/OnboardingGuideModal.tsx",
      "../App.tsx",
    ];

    for (const key of ctaSurfaces) {
      const code = srcFiles[key];
      expect(code, `Missing surface ${key}`).toBeDefined();
      if (/bg-\[#06b6d4\](?!\/)/.test(code)) {
        expect(
          code,
          `${key} must pair solid Signal Cyan CTA with dark #09090b text`
        ).toContain("text-[#09090b]");
      }
    }
  });

  it("enforces WCAG AA >= 4.5:1 muted contrast, Shape Consistency Lock, and unified CTA labels", () => {
    const uiSurfaces = Object.entries(srcFiles).filter(
      ([filePath]) => !filePath.endsWith(".test.ts") && !filePath.endsWith(".test.tsx")
    );

    const arbitraryRadiusPattern = /\brounded-\[(?:2|3|4|5)px\]\b/;
    const bannedConflictingLabels = [
      "Simulasi Uji",
      "Coba Simulasi Aman",
      "Uji Detektor",
      "Praktikkan dengan Simulasi Aman",
      "Buka Detail Admin",
      "Kembali ke Live Sekarang",
      "Blokir Internetnya",
      "Izinkan Kembali Internetnya",
    ];

    for (const [filePath, code] of uiSurfaces) {
      expect(
        code.toLowerCase().includes("#64748b"),
        `Sub-4.5:1 contrast color #64748b forbidden in ${filePath}; use #7c8ca1`
      ).toBe(false);

      expect(
        arbitraryRadiusPattern.test(code),
        `Arbitrary border-radius forbidden by Shape Consistency Lock in ${filePath}`
      ).toBe(false);

      for (const badLabel of bannedConflictingLabels) {
        expect(
          code.includes(badLabel),
          `Conflicting duplicate CTA label "${badLabel}" forbidden in ${filePath}`
        ).toBe(false);
      }
    }

    // FlightRecorderDock must not duplicate the primary "Kembali ke Live" CTA shown in App.tsx Rewind banner
    const dockCode = srcFiles["../components/FlightRecorderDock.tsx"] ?? "";
    expect(dockCode.includes("Kembali ke Live")).toBe(false);
    expect(dockCode.includes("Return to Live")).toBe(false);
  });

  it("enforces Deep Obsidian (dark) OKLCH tokens, zero JSX hex color literals, and Hallmark base floor", async () => {
    const indexHtml = rootDocs["../../index.html"] ?? "";
    expect(indexHtml).toContain('data-theme="dark"');
    expect(indexHtml).toContain('class="dark"');
    expect(indexHtml).toContain('s === "light" ? "light" : "dark"');

    const fsModuleName = "node:" + "fs";
    const { readFileSync } = (await import(/* @vite-ignore */ fsModuleName)) as {
      readFileSync: (path: URL, encoding: string) => string;
    };
    const tokensCss = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
    const darkRootMatch = tokensCss.search(
      /:root,\s*:root\[data-theme=["']?dark["']?\]/
    );
    const lightRootMatch = tokensCss.search(
      /:root\[data-theme=["']?light["']?\]/
    );
    expect(darkRootMatch).toBeGreaterThanOrEqual(0);
    expect(lightRootMatch).toBeGreaterThan(darkRootMatch);
    expect(tokensCss.toLowerCase()).toMatch(
      /--bg-canvas:\s*oklch\(13\.8%\s+0\.005\s+240\)/
    );
    expect(tokensCss.toLowerCase()).toMatch(
      /--text-muted:\s*oklch\(70\.5%\s+0\.025\s+245\)/
    );

    const appCode = srcFiles["../App.tsx"] ?? "";
    expect(appCode).toContain(
      'readInitialChoice("theme", "nadios.theme", ["dark", "light"] as const, "dark")'
    );

    const designDoc = rootDocs["../../DESIGN.md"] ?? "";
    expect(designDoc).toContain("`Deep Obsidian` Dark Default");

    // Hallmark Floor Gate 48 & 10a: zero literal hex Tailwind classes or transition-all across UI components
    const literalHexClassPattern =
      /\b(?:bg|text|border|ring|fill|stroke)-\[#[0-9a-fA-F]{3,8}/;
    for (const [filePath, code] of Object.entries(srcFiles)) {
      if (filePath.endsWith(".test.ts") || filePath.endsWith(".test.tsx")) {
        continue;
      }
      expect(
        literalHexClassPattern.test(code),
        `Literal hex utility class forbidden in ${filePath}; use @theme static token utility`
      ).toBe(false);
      expect(
        /\btransition-all\b/.test(code),
        `transition-all forbidden in ${filePath}; transition explicit properties only`
      ).toBe(false);
    }
  });

  it("registers semantic token utilities with Tailwind v4 @utility and layers composite surfaces in @layer components", async () => {
    const fsModuleName = "node:" + "fs";
    const { readFileSync } = (await import(/* @vite-ignore */ fsModuleName)) as {
      readFileSync: (path: URL, encoding: string) => string;
    };
    const tokensCss = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
    const baseCss = readFileSync(new URL("./base.css", import.meta.url), "utf8");

    expect(tokensCss).toContain('@import "./base.css" layer(base);');
    expect(tokensCss).toContain("@layer components {");
    expect(baseCss).toContain("input::placeholder");
    expect(baseCss).toContain("overflow-x: clip;");
    expect(baseCss).toContain("button:disabled");
    for (const utilName of [
      "metric-mono",
      "border-hairline",
      "border-strong-safe",
      "text-muted-safe",
      "text-body",
      "text-ink",
      "text-accent-safe",
      "text-danger-safe",
      "text-warn-safe",
    ]) {
      expect(
        tokensCss,
        `Missing @utility ${utilName} needed for Tailwind v4 variant prefixes`
      ).toContain(`@utility ${utilName}`);
    }
  });
});
