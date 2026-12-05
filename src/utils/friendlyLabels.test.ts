import { describe, expect, it } from "vitest";
import type { AnomalyAlert, ConnectionFlow, ProcessSummary } from "../types/telemetry";
import {
  buildTopHumanHeadline,
  describeProcess,
  formatHumanFlowStory,
  formatProcessActivitySummary,
  friendlyAlertCopy,
  friendlyCountryName,
  friendlyProtocolInfo,
} from "./friendlyLabels";

describe("friendlyLabels human-first telemetry translator", () => {
  it("translates known Windows and user binaries into clear friendly names", () => {
    const discord = describeProcess("discord.exe", false, "id");
    expect(discord.displayName).toBe("Discord");
    expect(discord.category).toBe("userApp");

    const svchost = describeProcess("C:\\Windows\\System32\\svchost.exe", true, "id");
    expect(svchost.displayName).toBe("Layanan Sistem Windows");
    expect(svchost.category).toBe("windowsCore");

    const sim = describeProcess("[SIM] updater_telemetry.exe", false, "en");
    expect(sim.category).toBe("simulation");
    expect(sim.displayName).toContain("Demo Threat Sim");
  });

  it("prettifies unknown executable names gracefully without crashing on empty input", () => {
    const custom = describeProcess("my_game-launcher.exe", false, "id");
    expect(custom.displayName).toBe("My Game Launcher");
    expect(custom.category).toBe("userApp");

    const empty = describeProcess("", true, "en");
    expect(empty.category).toBe("windowsCore");
    expect(empty.displayName.length).toBeGreaterThan(0);
  });

  it("maps ISO country codes to localized human country names", () => {
    expect(friendlyCountryName("SG", "id")).toBe("Singapura");
    expect(friendlyCountryName("US", "id")).toBe("Amerika Serikat");
    expect(friendlyCountryName("DE", "en")).toBe("Germany");
    expect(friendlyCountryName("LAN", "id")).toBe("Jaringan Lokal");
    expect(friendlyCountryName(null, "en")).toBe("Local Network");
  });

  it("formats live human connection stories for both Elevated and Standard capture modes", () => {
    const elevatedDownload = formatHumanFlowStory(
      {
        processName: "discord.exe",
        domainOrIp: "gateway.discord.gg",
        countryCode: "SG",
        countryName: "Singapore",
        bytesUpPerSec: 20_000,
        bytesDownPerSec: 471_520,
      },
      "rawSocketActive",
      "id"
    );
    expect(elevatedDownload).toContain("Discord mengunduh 480 KB/s dari server Singapura");

    const standardSocketOnly = formatHumanFlowStory(
      {
        processName: "chrome.exe",
        domainOrIp: "142.250.190.46",
        countryCode: "US",
        countryName: "United States",
        bytesUpPerSec: 0,
        bytesDownPerSec: 0,
      },
      "socketTableOnly",
      "id"
    );
    expect(standardSocketOnly).toContain("Google Chrome sedang terhubung ke server Amerika Serikat");
    expect(standardSocketOnly).not.toContain("0 B/s");
  });

  it("summarizes process activity without misleading 0 B/s in Standard Tier", () => {
    const baseProc: ProcessSummary = {
      pid: 4120,
      name: "chrome.exe",
      exePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      cpuPercent: 4.2,
      memoryBytes: 500_000_000,
      netUpBytesPerSec: 0,
      netDownBytesPerSec: 0,
      totalSessionBytes: 0,
      activeSockets: 5,
      isProtected: false,
      isQuarantined: false,
      primaryDomain: null,
      primaryCountry: "US",
      protocolBreakdown: [],
    };

    const stdSummary = formatProcessActivitySummary(baseProc, "socketTableOnly", "id");
    expect(stdSummary).toBe("Terhubung ke Amerika Serikat (5 jalur aktif)");

    const quarantinedSummary = formatProcessActivitySummary(
      { ...baseProc, isQuarantined: true },
      "rawSocketActive",
      "en"
    );
    expect(quarantinedSummary).toContain("blocked by NadiOS Firewall");
  });

  it("translates protocols and anomaly alerts into calm actionable explanations", () => {
    expect(friendlyProtocolInfo("https", "id").friendlyLabel).toBe("Web Aman (HTTPS)");
    expect(friendlyProtocolInfo("quic", "en").friendlyLabel).toBe("Fast Stream (QUIC)");

    const alert: AnomalyAlert = {
      id: "a1",
      seq: 12,
      timestampMs: 12000,
      pid: 99420,
      processName: "[SIM] updater_telemetry.exe",
      exePath: "C:\\ProgramData\\NadiOS\\sim\\updater_telemetry.exe",
      severity: "critical",
      kind: "idleExfiltration",
      title: "Simulated burst",
      detail: "1.4 MB/s",
      remoteAddr: "185.220.101.34",
      remotePort: 4444,
      countryCode: "DE",
    };

    const copy = friendlyAlertCopy(alert, "id");
    expect(copy.headline).toContain("mengirim data besar saat laptop ditinggal");
    expect(copy.recommendation).toContain("Blokir Internet");

    const flows: ConnectionFlow[] = [];
    expect(buildTopHumanHeadline(flows, [alert], "rawSocketActive", "id")).toBe(
      copy.headline
    );
  });
});
