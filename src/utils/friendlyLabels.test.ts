import { describe, expect, it } from "vitest";
import type {
  AnomalyAlert,
  AppProtocol,
  ConnectionFlow,
  ProcessSummary,
} from "../types/telemetry";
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

    const chromeUpper = describeProcess(
      "C:\\Program Files\\Google\\Chrome\\Application\\CHROME.EXE",
      false,
      "en"
    );
    expect(chromeUpper.displayName).toBe("Google Chrome");

    const svchost = describeProcess(
      "C:\\Windows\\System32\\svchost.exe",
      true,
      "id"
    );
    expect(svchost.displayName).toBe("Layanan Sistem Windows");
    expect(svchost.category).toBe("windowsCore");

    const sim = describeProcess("[SIM] updater_telemetry.exe", false, "en");
    expect(sim.category).toBe("simulation");
    expect(sim.displayName).toContain("Demo Threat Sim");
  });

  it("prettifies unknown executable names gracefully without crashing on empty or weird input", () => {
    const custom = describeProcess("my_game-launcher.exe", false, "id");
    expect(custom.displayName).toBe("My Game Launcher");
    expect(custom.category).toBe("userApp");

    const acronym = describeProcess("OBS_helper.exe", false, "en");
    expect(acronym.displayName).toBe("OBS Helper");

    const empty = describeProcess("   ", true, "en");
    expect(empty.category).toBe("windowsCore");
    expect(empty.displayName.length).toBeGreaterThan(0);

    const extOnly = describeProcess(".exe", false, "id");
    expect(extOnly.displayName).toBe(".exe");
  });

  it("maps ISO country codes and English country names to localized names", () => {
    expect(friendlyCountryName("SG", "id")).toBe("Singapura");
    expect(friendlyCountryName("Singapore", "id")).toBe("Singapura");
    expect(friendlyCountryName("US", "id")).toBe("Amerika Serikat");
    expect(friendlyCountryName("DE", "en")).toBe("Germany");
    expect(friendlyCountryName("LAN", "id")).toBe("Jaringan Lokal");
    expect(friendlyCountryName(null, "en")).toBe("Local Network");
    expect(friendlyCountryName("ZZ", "id")).toBe("ZZ");
  });

  it("formats live human connection stories across upload, download, standby, and Standard modes", () => {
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
    expect(elevatedDownload).toContain(
      "Discord mengunduh 480 KB/s dari server Singapura"
    );

    const elevatedUpload = formatHumanFlowStory(
      {
        processName: "[SIM] updater_telemetry.exe",
        domainOrIp: "telemetry-sync.edge-node.net",
        countryCode: "DE",
        countryName: "Germany",
        bytesUpPerSec: 1_500_000,
        bytesDownPerSec: 10_000,
      },
      "rawSocketActive",
      "en"
    );
    expect(elevatedUpload).toContain("is sending");
    expect(elevatedUpload).toContain("Germany");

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
    expect(standardSocketOnly).toContain(
      "Google Chrome sedang terhubung ke server Amerika Serikat"
    );
    expect(standardSocketOnly).not.toContain("0 B/s");

    const elevatedStandby = formatHumanFlowStory(
      {
        processName: "Code.exe",
        domainOrIp: "api.github.com",
        countryCode: "JP",
        countryName: "Japan",
        bytesUpPerSec: 0,
        bytesDownPerSec: 0,
      },
      "rawSocketActive",
      "id"
    );
    expect(elevatedStandby).toContain("siaga terhubung ke Jepang");
  });

  it("summarizes process activity without misleading 0 B/s in Standard Tier or LAN-only apps", () => {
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

    expect(
      formatProcessActivitySummary(baseProc, "socketTableOnly", "id")
    ).toBe("Terhubung ke Amerika Serikat (5 jalur aktif)");

    expect(
      formatProcessActivitySummary(
        { ...baseProc, primaryCountry: "LAN" },
        "socketTableOnly",
        "id"
      )
    ).toBe("Komunikasi lokal internal (5 jalur)");

    expect(
      formatProcessActivitySummary(
        { ...baseProc, activeSockets: 0 },
        "rawSocketActive",
        "id"
      )
    ).toBe("Tidak sedang memakai internet");

    expect(
      formatProcessActivitySummary(
        { ...baseProc, isQuarantined: true },
        "rawSocketActive",
        "en"
      )
    ).toContain("blocked by NadiOS Firewall");
  });

  it("covers all 8 protocols and all 4 anomaly kinds in both Indonesian and English", () => {
    const protocols: AppProtocol[] = [
      "https",
      "http",
      "dns",
      "quic",
      "ssh",
      "ntp",
      "rawTcp",
      "rawUdp",
    ];
    for (const proto of protocols) {
      expect(friendlyProtocolInfo(proto, "id").friendlyLabel.length).toBeGreaterThan(2);
      expect(friendlyProtocolInfo(proto, "en").friendlyLabel.length).toBeGreaterThan(2);
    }

    const kinds: AnomalyAlert["kind"][] = [
      "idleExfiltration",
      "uncommonPort",
      "cpuSpike",
      "memorySurge",
    ];
    for (const kind of kinds) {
      const alert: AnomalyAlert = {
        id: `a-${kind}`,
        seq: 12,
        timestampMs: 12000,
        pid: 99420,
        processName: "[SIM] updater_telemetry.exe",
        exePath: "C:\\ProgramData\\NadiOS\\sim\\updater_telemetry.exe",
        severity: kind === "idleExfiltration" ? "critical" : "high",
        kind,
        title: "Alert",
        detail: "Detail",
        remoteAddr: "185.220.101.34",
        remotePort: 4444,
        countryCode: "DE",
      };
      expect(friendlyAlertCopy(alert, "id").headline.length).toBeGreaterThan(10);
      expect(friendlyAlertCopy(alert, "en").headline.length).toBeGreaterThan(10);
    }
  });

  it("builds top human headline prioritizing active alerts, then highest-rate public flow, then quiet state", () => {
    expect(buildTopHumanHeadline([], [], "rawSocketActive", "id")).toContain(
      "Tenang:"
    );

    const lanOnly: ConnectionFlow = {
      flowId: "lan-1",
      pid: 1044,
      processName: "svchost.exe",
      protocol: "dns",
      transport: "UDP",
      localAddr: "192.168.1.24",
      localPort: 51000,
      remoteAddr: "192.168.1.1",
      remotePort: 53,
      domain: null,
      countryCode: "LAN",
      countryName: "Local Network",
      lat: 0,
      lon: 0,
      isPrivate: true,
      bytesUpPerSec: 500,
      bytesDownPerSec: 500,
      totalBytes: 2000,
      isFlagged: false,
    };
    expect(
      buildTopHumanHeadline([lanOnly], [], "rawSocketActive", "en")
    ).toContain("All quiet:");

    const slowFlow: ConnectionFlow = {
      ...lanOnly,
      flowId: "pub-slow",
      processName: "Code.exe",
      countryCode: "JP",
      countryName: "Japan",
      domain: "api.github.com",
      isPrivate: false,
      bytesUpPerSec: 1_000,
      bytesDownPerSec: 4_000,
    };
    const fastFlow: ConnectionFlow = {
      ...lanOnly,
      flowId: "pub-fast",
      processName: "discord.exe",
      countryCode: "SG",
      countryName: "Singapore",
      domain: "gateway.discord.gg",
      isPrivate: false,
      bytesUpPerSec: 10_000,
      bytesDownPerSec: 480_000,
    };
    expect(
      buildTopHumanHeadline([slowFlow, fastFlow], [], "rawSocketActive", "id")
    ).toContain("Discord");
  });
});
