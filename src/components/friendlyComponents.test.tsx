import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TelemetrySnapshot } from "../types/telemetry";
import { FlightRecorderDock } from "./FlightRecorderDock";
import { FlowInspectorDrawer } from "./FlowInspectorDrawer";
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
    expect(quarantinedHtml).toContain("Izinkan Kembali Internetnya");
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
    expect(alertPanelHtml).toContain("Blokir Internetnya");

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
        simulationActive={false}
        isElevated={false}
        onToggleSimulation={noop}
        onOpenGuide={noop}
        onElevate={noop}
        onDismiss={noop}
      />
    );
    expect(bannerHtml).toContain("Coba Simulasi Aman");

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
  });
});
