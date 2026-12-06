import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "../App";
import {
  applySnapshotPrivacyMask,
  createPreviewSnapshot,
  formatActionError,
} from "../hooks/useTelemetryEngine";
import type { TelemetrySnapshot } from "../types/telemetry";
import { FlightRecorderDock } from "./FlightRecorderDock";
import { FlowInspectorDrawer } from "./FlowInspectorDrawer";
import { HairlineSeismograph } from "./HairlineSeismograph";
import {
  OnboardingGuideModal,
  WelcomeQuickStartBanner,
} from "./OnboardingGuideModal";
import { ProcessArteriesTable } from "./ProcessArteriesTable";
import { ProtocolAnomalyPanel } from "./ProtocolAnomalyPanel";
import { TopTelemetryBar } from "./TopTelemetryBar";
import { WorldRadarMap } from "./WorldRadarMap";

function createMockSnapshot(
  overrides: Partial<TelemetrySnapshot> = {}
): TelemetrySnapshot {
  return {
    seq: 42,
    timestampMs: 1_700_000_000_000,
    privilegeTier: "standard",
    captureMode: "socketTableOnly",
    privacyMaskEnabled: false,
    simulationActive: false,
    systemCpuPercent: 14.2,
    memoryUsedBytes: 8.5 * 1024 * 1024 * 1024,
    memoryTotalBytes: 16 * 1024 * 1024 * 1024,
    userIdleSeconds: 12,
    nadiosCpuPercent: 0.5,
    nadiosMemoryBytes: 15 * 1024 * 1024,
    totalNetUpBytesPerSec: 0,
    totalNetDownBytesPerSec: 0,
    protocolTotals: [
      { protocol: "https", bytes: 800, percent: 80 },
      { protocol: "dns", bytes: 200, percent: 20 },
    ],
    processes: [
      {
        pid: 4120,
        name: "chrome.exe",
        exePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        cpuPercent: 5.4,
        memoryBytes: 620 * 1024 * 1024,
        netUpBytesPerSec: 0,
        netDownBytesPerSec: 0,
        totalSessionBytes: 0,
        activeSockets: 6,
        isProtected: false,
        isQuarantined: false,
        primaryDomain: null,
        primaryCountry: "US",
        protocolBreakdown: [],
      },
      {
        pid: 1044,
        name: "svchost.exe",
        exePath: "C:\\Windows\\System32\\svchost.exe",
        cpuPercent: 0.8,
        memoryBytes: 48 * 1024 * 1024,
        netUpBytesPerSec: 0,
        netDownBytesPerSec: 0,
        totalSessionBytes: 0,
        activeSockets: 2,
        isProtected: true,
        isQuarantined: false,
        primaryDomain: null,
        primaryCountry: "LAN",
        protocolBreakdown: [],
      },
    ],
    flows: [
      {
        flowId: "tcp-1",
        pid: 4120,
        processName: "chrome.exe",
        protocol: "https",
        transport: "TCP",
        localAddr: "192.168.1.10",
        localPort: 52100,
        remoteAddr: "142.250.190.46",
        remotePort: 443,
        domain: "clients4.google.com",
        countryCode: "US",
        countryName: "United States",
        lat: 37.422,
        lon: -122.0841,
        isPrivate: false,
        bytesUpPerSec: 0,
        bytesDownPerSec: 0,
        totalBytes: 0,
        isFlagged: false,
      },
    ],
    alerts: [],
    quarantines: [],
    ...overrides,
  };
}

const noop = () => {};

describe("NadiOS Redesigned Friendly Components SSR Verification", () => {
  it("renders TopTelemetryBar with Standard Mode Admin prompt, workspace switcher, and ID/EN toggle", () => {
    const snap = createMockSnapshot();
    const htmlId = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={snap}
        mode="live"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        lang="id"
        onToggleLang={noop}
        detailMode="simple"
        onToggleDetailMode={noop}
        workspaceView="overview"
        onChangeWorkspaceView={noop}
        onOpenGuide={noop}
      />
    );
    expect(htmlId).toContain("Ringkasan");
    expect(htmlId).toContain("Aman &amp; Aktif");
    expect(htmlId).toContain("Mode Admin");

    const htmlRewindEn = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={{ ...snap, privilegeTier: "elevated" }}
        mode="rewind"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        lang="en"
        workspaceView="apps"
        onChangeWorkspaceView={noop}
      />
    );
    expect(htmlRewindEn).toContain("Rewind View");
    expect(htmlRewindEn).not.toContain("Admin Mode");
  });

  it("renders ProcessArteriesTable hiding PID in Simple mode and showing connection counts instead of 0 B/s in Standard mode", () => {
    const snap = createMockSnapshot();
    const simpleHtml = renderToStaticMarkup(
      <ProcessArteriesTable
        processes={snap.processes}
        selectedPid={4120}
        onSelectPid={noop}
        searchQuery=""
        onSearchChange={noop}
        captureMode="socketTableOnly"
        lang="id"
        detailMode="simple"
      />
    );
    expect(simpleHtml).toContain("Google Chrome");
    expect(simpleHtml).toContain("Layanan Sistem Windows");
    expect(simpleHtml).toContain("Sistem Windows");
    expect(simpleHtml).toContain("6 koneksi");
    expect(simpleHtml).not.toContain(">PID<");

    const techHtml = renderToStaticMarkup(
      <ProcessArteriesTable
        processes={snap.processes}
        selectedPid={4120}
        onSelectPid={noop}
        searchQuery=""
        onSearchChange={noop}
        captureMode="rawSocketActive"
        lang="en"
        detailMode="technical"
      />
    );
    expect(techHtml).toContain(">PID<");
    expect(techHtml).toContain("4120");
  });

  it("renders FlowInspectorDrawer with protected Windows reassurance and inline Quarantine unblock button", () => {
    const snap = createMockSnapshot();
    const protectedHtml = renderToStaticMarkup(
      <FlowInspectorDrawer
        selectedProcess={snap.processes[1]}
        flows={snap.flows}
        quarantines={[]}
        activeTab="inspector"
        onTabChange={noop}
        onKillProcess={noop}
        onQuarantine={noop}
        onRemoveQuarantine={noop}
        onClearAllQuarantines={noop}
        lang="id"
      />
    );
    expect(protectedHtml).toContain("Aman &amp; Dikunci Otomatis");

    const quarantinedProc = { ...snap.processes[0], isQuarantined: true };
    const quarantinedHtml = renderToStaticMarkup(
      <FlowInspectorDrawer
        selectedProcess={quarantinedProc}
        flows={snap.flows}
        quarantines={[
          {
            ruleId: "r1",
            processName: "chrome.exe",
            exePath: quarantinedProc.exePath,
            createdAtMs: 1000,
            outboundRuleName: "NadiOS_Block_chrome_OUT",
            inboundRuleName: "NadiOS_Block_chrome_IN",
            isSimulated: false,
          },
        ]}
        activeTab="inspector"
        onTabChange={noop}
        onKillProcess={noop}
        onQuarantine={noop}
        onRemoveQuarantine={noop}
        onClearAllQuarantines={noop}
        lang="id"
      />
    );
    expect(quarantinedHtml).toContain("Buka Blokir");

    // Standard-mode real app prompts Mode Admin instead of throwing raw ElevationRequired
    const standardRealAppHtml = renderToStaticMarkup(
      <FlowInspectorDrawer
        selectedProcess={snap.processes[0]}
        flows={snap.flows}
        quarantines={[]}
        activeTab="inspector"
        onTabChange={noop}
        onKillProcess={noop}
        onQuarantine={noop}
        onRemoveQuarantine={noop}
        onClearAllQuarantines={noop}
        isElevated={false}
        onElevate={noop}
        lang="id"
      />
    );
    expect(standardRealAppHtml).toContain("Mode Admin");
    expect(standardRealAppHtml).not.toContain(">Blokir Internet<");

    // Standard-mode [SIM] process still allows direct safe Firewall practice
    const standardSimHtml = renderToStaticMarkup(
      <FlowInspectorDrawer
        selectedProcess={{
          ...snap.processes[0],
          pid: 99420,
          name: "[SIM] updater_telemetry.exe",
          exePath: "C:\\ProgramData\\NadiOS\\sim\\updater_telemetry.exe",
        }}
        flows={[]}
        quarantines={[]}
        activeTab="inspector"
        onTabChange={noop}
        onKillProcess={noop}
        onQuarantine={noop}
        onRemoveQuarantine={noop}
        onClearAllQuarantines={noop}
        isElevated={false}
        onElevate={noop}
        lang="id"
      />
    );
    expect(standardSimHtml).toContain("Blokir Internet");
  });

  it("renders WorldRadarMap, ProtocolAnomalyPanel, FlightRecorderDock, and OnboardingGuideModal cleanly across empty and active states", () => {
    const snap = createMockSnapshot();

    const mapHtml = renderToStaticMarkup(
      <WorldRadarMap
        flows={snap.flows}
        selectedPid={4120}
        onSelectPid={noop}
        captureMode="socketTableOnly"
        lang="id"
      />
    );
    expect(mapHtml).toContain("Laptop Kamu");
    expect(mapHtml).toContain("Amerika Serikat");

    const emptyMapHtml = renderToStaticMarkup(
      <WorldRadarMap
        flows={[]}
        selectedPid={null}
        onSelectPid={noop}
        lang="en"
      />
    );
    expect(emptyMapHtml).toContain("Quiet: no external internet connections");

    const alertPanelHtml = renderToStaticMarkup(
      <ProtocolAnomalyPanel
        protocolTotals={snap.protocolTotals}
        alerts={[
          {
            id: "sim-1",
            seq: 42,
            timestampMs: 1000,
            pid: 99420,
            processName: "[SIM] updater_telemetry.exe",
            exePath: "C:\\sim.exe",
            severity: "critical",
            kind: "idleExfiltration",
            title: "Sim",
            detail: "Detail",
            remoteAddr: "185.220.101.34",
            remotePort: 4444,
            countryCode: "DE",
          },
        ]}
        onInspectPid={noop}
        onQuarantine={noop}
        lang="id"
      />
    );
    expect(alertPanelHtml).toContain("Web Aman (HTTPS)");
    expect(alertPanelHtml).toContain("Blokir Internet");

    const dockHtml = renderToStaticMarkup(
      <FlightRecorderDock
        timeline={[
          {
            seq: 1,
            timestampMs: 1000,
            systemCpuPercent: 12,
            totalNetBytesPerSec: 5000,
            hasAnomaly: false,
            alertCount: 0,
          },
          {
            seq: 2,
            timestampMs: 2000,
            systemCpuPercent: 80,
            totalNetBytesPerSec: 900_000,
            hasAnomaly: true,
            alertCount: 1,
          },
          {
            seq: 3,
            timestampMs: 3000,
            systemCpuPercent: 14,
            totalNetBytesPerSec: 6000,
            hasAnomaly: false,
            alertCount: 0,
          },
        ]}
        mode="live"
        activeSeq={3}
        onScrubToSeq={noop}
        onReturnToLive={noop}
        onExportIncident={noop}
        lang="id"
      />
    );
    expect(dockHtml).toContain("Mesin Waktu 15 Menit");
    expect(dockHtml).toContain("Lompat ke Masalah");

    const bannerHtml = renderToStaticMarkup(
      <WelcomeQuickStartBanner
        lang="id"
        headline="Google Chrome sedang terhubung ke Amerika Serikat"
        hasAlerts={false}
        isElevated={false}
        onDismiss={noop}
      />
    );
    expect(bannerHtml).toContain("Ringkasan Langsung:");
    expect(bannerHtml).toContain("Mode Standar aktif");

    const modalHtml = renderToStaticMarkup(
      <OnboardingGuideModal
        open={true}
        lang="id"
        simulationActive={false}
        onClose={noop}
        onToggleSimulation={noop}
      />
    );
    expect(modalHtml).toContain("Cara Membaca NadiOS dalam 30 Detik");
    expect(modalHtml).toContain("Simulasi Aman");
  });

  it("masks historical rewind snapshots and translates backend elevation errors into plain language", () => {
    const snap = createMockSnapshot({
      alerts: [
        {
          id: "a1",
          seq: 42,
          timestampMs: 1000,
          pid: 4120,
          processName: "chrome.exe",
          exePath: "C:\\chrome.exe",
          severity: "high",
          kind: "uncommonPort",
          title: "Port",
          detail: "Connecting to 142.250.190.46:8443",
          remoteAddr: "142.250.190.46",
          remotePort: 8443,
          countryCode: "US",
        },
      ],
    });

    const masked = applySnapshotPrivacyMask(snap, true);
    expect(masked.privacyMaskEnabled).toBe(true);
    expect(masked.flows[0].localAddr).toBe("192.xxx.xxx.10");
    expect(masked.flows[0].remoteAddr).toBe("142.xxx.xxx.46");
    expect(masked.alerts[0].remoteAddr).toBe("142.xxx.xxx.46");
    expect(masked.alerts[0].detail).toContain("142.xxx.xxx.46");

    const unmaskedAgain = applySnapshotPrivacyMask(snap, false);
    expect(unmaskedAgain.privacyMaskEnabled).toBe(false);
    expect(unmaskedAgain.flows[0].remoteAddr).toBe("142.250.190.46");

    const idErr = formatActionError(
      "ElevationRequired: Relaunch NadiOS as Administrator to create Windows Firewall rules",
      "id"
    );
    expect(idErr.needsElevation).toBe(true);
    expect(idErr.text).toContain("Mode Admin");

    const enErr = formatActionError("OS error 5: Access is denied", "en");
    expect(enErr.needsElevation).toBe(true);
    expect(enErr.text).toContain("Admin Mode");
  });

  it("renders dual Light/Dark theme controls, friendly Simple App Cards without .exe noise, and Laptop Health Hero gauges", () => {
    const snap = createMockSnapshot();

    const lightBarHtml = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={snap}
        mode="live"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        lang="id"
        theme="light"
        onToggleTheme={noop}
      />
    );
    expect(lightBarHtml).toContain("Aktifkan mode gelap");

    const darkBarHtml = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={snap}
        mode="live"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        lang="en"
        theme="dark"
        onToggleTheme={noop}
      />
    );
    expect(darkBarHtml).toContain("Switch to light mode");

    // Simple mode renders approachable App Cards without raw .exe clutter or <table> headers
    const simpleCardsHtml = renderToStaticMarkup(
      <ProcessArteriesTable
        processes={snap.processes}
        selectedPid={4120}
        onSelectPid={noop}
        searchQuery=""
        onSearchChange={noop}
        captureMode="rawSocketActive"
        lang="id"
        detailMode="simple"
      />
    );
    expect(simpleCardsHtml).toContain("app-card-row-selected");
    expect(simpleCardsHtml).toContain("Browser Web");
    expect(simpleCardsHtml).not.toContain("<table");
    expect(simpleCardsHtml).not.toContain("chrome.exe");

    // Technical mode renders structured <table> with PID and raw binary name
    const proTableHtml = renderToStaticMarkup(
      <ProcessArteriesTable
        processes={snap.processes}
        selectedPid={4120}
        onSelectPid={noop}
        searchQuery=""
        onSearchChange={noop}
        captureMode="rawSocketActive"
        lang="id"
        detailMode="technical"
      />
    );
    expect(proTableHtml).toContain("<table");
    expect(proTableHtml).toContain("chrome.exe");
    expect(proTableHtml).toContain("4120");

    // WelcomeQuickStartBanner renders visual CPU/RAM/Internet health gauges when snapshot is supplied
    const heroHtml = renderToStaticMarkup(
      <WelcomeQuickStartBanner
        lang="id"
        headline="Discord mengunduh 480 KB/s dari server Singapura"
        hasAlerts={false}
        isElevated={true}
        snapshot={snap}
      />
    );
    expect(heroHtml).toContain("Laptop Kamu Aman &amp; Terpantau");
    expect(heroHtml).toContain("14.2%");
    expect(heroHtml).toContain("8.5/16.0 GB");
    expect(heroHtml).toContain("Ringan");
    expect(heroHtml).toContain("Lega");

    // WorldRadarMap adapts OKLCH landmass & ocean surface cleanly between Daylight and Deep Obsidian themes
    const lightMapHtml = renderToStaticMarkup(
      <WorldRadarMap
        flows={snap.flows}
        selectedPid={4120}
        onSelectPid={noop}
        lang="id"
        theme="light"
      />
    );
    const darkMapHtml = renderToStaticMarkup(
      <WorldRadarMap
        flows={snap.flows}
        selectedPid={4120}
        onSelectPid={noop}
        lang="id"
        theme="dark"
      />
    );
    expect(lightMapHtml).toContain("bg-map-ocean");
    expect(lightMapHtml).toContain("oklch(88.5% 0.015 232)");
    expect(darkMapHtml).toContain("bg-map-ocean");
    expect(darkMapHtml).toContain("oklch(21.5% 0.008 238)");
  });

  it("enforces preview quarantine/kill state parity, theme-locked HairlineSeismograph, and compact <1024px nav fallback", () => {
    // Blocking Discord in preview mode marks isQuarantined=true and cuts its outbound flow & throughput
    const discordExe =
      "C:\\Users\\Operator\\AppData\\Local\\Discord\\app-1.0.9168\\Discord.exe";
    const blockedSnap = createPreviewSnapshot(10, false, false, [
      {
        ruleId: "r-discord",
        processName: "discord.exe",
        exePath: discordExe,
        createdAtMs: 1000,
        outboundRuleName: "NadiOS_Block_discord_OUT",
        inboundRuleName: "NadiOS_Block_discord_IN",
        isSimulated: false,
      },
    ]);
    const discordProc = blockedSnap.processes.find((p) => p.pid === 8842);
    expect(discordProc?.isQuarantined).toBe(true);
    expect(discordProc?.netDownBytesPerSec).toBe(0);
    expect(discordProc?.activeSockets).toBe(0);
    expect(blockedSnap.flows.some((f) => f.pid === 8842)).toBe(false);

    // Stopping Chrome (PID 4120) removes it from active preview processes and flows
    const afterKillSnap = createPreviewSnapshot(
      11,
      false,
      false,
      [],
      new Set([4120])
    );
    expect(afterKillSnap.processes.some((p) => p.pid === 4120)).toBe(false);
    expect(afterKillSnap.flows.some((f) => f.pid === 4120)).toBe(false);

    // Simulation process card in Simple mode strips .exe noise
    const simSnap = createPreviewSnapshot(12, false, true, []);
    const simCardsHtml = renderToStaticMarkup(
      <ProcessArteriesTable
        processes={simSnap.processes}
        selectedPid={99420}
        onSelectPid={noop}
        searchQuery=""
        onSearchChange={noop}
        lang="id"
        detailMode="simple"
      />
    );
    expect(simCardsHtml).toContain("Simulasi Aman (Updater Telemetry)");
    expect(simCardsHtml).not.toContain("updater_telemetry.exe");

    // HairlineSeismograph hides raw English bench controls in both compact and full modes and honors reduced motion
    const seismoFullHtml = renderToStaticMarkup(
      <HairlineSeismograph compact={false} theme="light" lang="id" />
    );
    expect(seismoFullHtml).toContain(".controls, #means, #rules");
    expect(seismoFullHtml).toContain("prefers-reduced-motion: reduce");
    expect(seismoFullHtml).toContain("denyut nadi 12m");

    // TopTelemetryBar renders explicit <1024px compact workspace switcher fallback
    const barWithNavHtml = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={createMockSnapshot()}
        mode="live"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        workspaceView="overview"
        onChangeWorkspaceView={noop}
        lang="id"
      />
    );
    expect(barWithNavHtml).toContain("Mode tampilan layar ringkas");
  });

  it("defaults App and all themed components to Deep Obsidian dark mode when theme prop is omitted", () => {
    const snap = createMockSnapshot();

    // Full App SSR boots directly in Deep Obsidian dark mode with Brandkit Panel 3/8/9 anatomy
    const defaultAppHtml = renderToStaticMarkup(<App />);
    expect(defaultAppHtml).toContain("Laptop Kamu Aman &amp; Terpantau");
    expect(defaultAppHtml).toContain("Aktifkan mode terang");
    expect(defaultAppHtml).toContain("NadiOS Brand Mark");
    expect(defaultAppHtml).toContain("nadios-halftone-horizon");
    expect(defaultAppHtml).toContain("bg-map-ocean");
    expect(defaultAppHtml).toContain('data-theme="dark"');
    expect(defaultAppHtml).toContain("border-muted");

    // Omitted theme prop defaults to dark across TopTelemetryBar, WorldRadarMap, ProtocolAnomalyPanel, FlightRecorderDock, HairlineSeismograph
    const defaultBarHtml = renderToStaticMarkup(
      <TopTelemetryBar
        snapshot={snap}
        mode="live"
        onToggleMask={noop}
        onToggleSimulation={noop}
        onElevate={noop}
        onOpenQuarantineTab={noop}
        onToggleTheme={noop}
      />
    );
    expect(defaultBarHtml).toContain("Aktifkan mode terang");
    expect(defaultBarHtml).toContain("NadiOS Brand Mark");

    const defaultMapHtml = renderToStaticMarkup(
      <WorldRadarMap
        flows={snap.flows}
        selectedPid={4120}
        onSelectPid={noop}
      />
    );
    expect(defaultMapHtml).toContain("oklch(21.5% 0.008 238)");

    const defaultProtoHtml = renderToStaticMarkup(
      <ProtocolAnomalyPanel
        protocolTotals={snap.protocolTotals}
        alerts={[]}
        onInspectPid={noop}
        onQuarantine={noop}
      />
    );
    expect(defaultProtoHtml).toContain("var(--proto-https)");
    expect(defaultProtoHtml).toContain('data-theme=&quot;dark&quot;');

    const lightProtoHtml = renderToStaticMarkup(
      <ProtocolAnomalyPanel
        protocolTotals={snap.protocolTotals}
        alerts={[]}
        onInspectPid={noop}
        onQuarantine={noop}
        theme="light"
      />
    );
    expect(lightProtoHtml).toContain("var(--proto-https)");
    expect(lightProtoHtml).toContain('data-theme=&quot;light&quot;');

    const defaultDockHtml = renderToStaticMarkup(
      <FlightRecorderDock
        timeline={[
          {
            seq: 1,
            timestampMs: 1000,
            systemCpuPercent: 12,
            totalNetBytesPerSec: 5000,
            hasAnomaly: false,
            alertCount: 0,
          },
        ]}
        mode="live"
        activeSeq={1}
        onScrubToSeq={noop}
        onReturnToLive={noop}
        onExportIncident={noop}
      />
    );
    expect(defaultDockHtml).toContain("border-muted");
    expect(defaultDockHtml).toContain("bg-scrubber-bed");

    const defaultSeismoHtml = renderToStaticMarkup(<HairlineSeismograph />);
    expect(defaultSeismoHtml).toContain("data-theme=&quot;dark&quot;");
    expect(defaultSeismoHtml).toContain("#09090b");
    expect(defaultSeismoHtml).toContain("readEl.textContent !== liveText");

    // English-mode HairlineSeismograph guards MutationObserver against self-triggering on "live"
    const enSeismoHtml = renderToStaticMarkup(
      <HairlineSeismograph compact={false} theme="dark" lang="en" />
    );
    expect(enSeismoHtml).toContain("pulse trace 12m");
    expect(enSeismoHtml).toContain("readEl.textContent !== restText");
    expect(enSeismoHtml).toContain("readEl.textContent !== liveText");

    // Desktop 1024x680 flex wrappers allow HairlineSeismograph to shrink without overflow clipping
    expect(defaultProtoHtml).toContain("min-h-[200px] lg:min-h-0");
    const seismoDrawerHtml = renderToStaticMarkup(
      <FlowInspectorDrawer
        selectedProcess={snap.processes[0]}
        flows={snap.flows}
        quarantines={[]}
        activeTab="seismograph"
        onTabChange={noop}
        onKillProcess={noop}
        onQuarantine={noop}
        onRemoveQuarantine={noop}
        onClearAllQuarantines={noop}
      />
    );
    expect(seismoDrawerHtml).toContain("min-h-[210px] lg:min-h-0");
  });
});
