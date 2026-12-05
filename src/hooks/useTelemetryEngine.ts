import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ConnectionFlow,
  ProcessSummary,
  QuarantineEntry,
  RecorderTickMeta,
  TelemetrySnapshot,
} from "../types/telemetry";
import { maskIpForPrivacy } from "../utils/formatters";
import { describeProcess, type UiLanguage } from "../utils/friendlyLabels";

const SIM_PID = 99420;
const SIM_EXE = "C:\\ProgramData\\NadiOS\\sim\\updater_telemetry.exe";
const MAX_PREVIEW_FRAMES = 900;

function hasTauriInternals(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function createPreviewSnapshot(
  seq: number,
  privacyMask: boolean,
  simActive: boolean,
  quarantines: QuarantineEntry[],
  killedPids: ReadonlySet<number> = new Set()
): TelemetrySnapshot {
  const nowMs = Date.now();
  const wave = Math.sin(seq * 0.35);
  const isExeQuarantined = (exePath: string) =>
    quarantines.some((q) => q.exePath.toLowerCase() === exePath.toLowerCase());

  const simQuarantined = isExeQuarantined(SIM_EXE);
  const discordExe =
    "C:\\Users\\Operator\\AppData\\Local\\Discord\\app-1.0.9168\\Discord.exe";
  const chromeExe =
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const codeExe =
    "C:\\Users\\Operator\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe";

  const discordQuarantined = isExeQuarantined(discordExe);
  const chromeQuarantined = isExeQuarantined(chromeExe);
  const codeQuarantined = isExeQuarantined(codeExe);

  const discordDown = Math.round(360_000 + (wave + 1) * 95_000);
  const chromeDown = Math.round(
    120_000 + Math.abs(Math.cos(seq * 0.45)) * 80_000
  );
  const codeDown = Math.round(
    48_000 + Math.abs(Math.sin(seq * 0.2)) * 32_000
  );
  const simUp = simActive && !simQuarantined ? 1_480_000 : 0;

  const flows: ConnectionFlow[] = [];
  const processes: ProcessSummary[] = [];

  if (!killedPids.has(8842)) {
    if (!discordQuarantined) {
      flows.push({
        flowId: "preview-discord",
        pid: 8842,
        processName: "discord.exe",
        protocol: "https",
        transport: "TCP",
        localAddr: maskIpForPrivacy("192.168.1.24", privacyMask),
        localPort: 54120,
        remoteAddr: maskIpForPrivacy("162.159.130.232", privacyMask),
        remotePort: 443,
        domain: "gateway.discord.gg",
        countryCode: "SG",
        countryName: "Singapore",
        lat: 1.3521,
        lon: 103.8198,
        isPrivate: false,
        bytesUpPerSec: 42_000,
        bytesDownPerSec: discordDown,
        totalBytes: 42_800_000 + seq * 24_000,
        isFlagged: false,
      });
    }
    processes.push({
      pid: 8842,
      name: "discord.exe",
      exePath: discordExe,
      cpuPercent: discordQuarantined
        ? 0.9
        : Number((3.8 + Math.abs(wave) * 1.9).toFixed(1)),
      memoryBytes: 388 * 1024 * 1024,
      netUpBytesPerSec: discordQuarantined ? 0 : 42_000,
      netDownBytesPerSec: discordQuarantined ? 0 : discordDown,
      totalSessionBytes: 42_800_000 + seq * 24_000,
      activeSockets: discordQuarantined ? 0 : 4,
      isProtected: false,
      isQuarantined: discordQuarantined,
      primaryDomain: "gateway.discord.gg",
      primaryCountry: "SG",
      protocolBreakdown: discordQuarantined
        ? []
        : [
            { protocol: "https", bytes: 38_000_000, percent: 88.8 },
            { protocol: "dns", bytes: 4_800_000, percent: 11.2 },
          ],
    });
  }

  if (!killedPids.has(4120)) {
    if (!chromeQuarantined) {
      flows.push({
        flowId: "preview-chrome",
        pid: 4120,
        processName: "chrome.exe",
        protocol: "quic",
        transport: "UDP",
        localAddr: maskIpForPrivacy("192.168.1.24", privacyMask),
        localPort: 58012,
        remoteAddr: maskIpForPrivacy("142.250.190.46", privacyMask),
        remotePort: 443,
        domain: "clients4.google.com",
        countryCode: "US",
        countryName: "United States",
        lat: 37.422,
        lon: -122.0841,
        isPrivate: false,
        bytesUpPerSec: 18_500,
        bytesDownPerSec: chromeDown,
        totalBytes: 19_400_000 + seq * 14_000,
        isFlagged: false,
      });
    }
    processes.push({
      pid: 4120,
      name: "chrome.exe",
      exePath: chromeExe,
      cpuPercent: chromeQuarantined
        ? 1.4
        : Number((6.4 + Math.abs(Math.cos(seq * 0.25)) * 3.1).toFixed(1)),
      memoryBytes: 1_180 * 1024 * 1024,
      netUpBytesPerSec: chromeQuarantined ? 0 : 18_500,
      netDownBytesPerSec: chromeQuarantined ? 0 : chromeDown,
      totalSessionBytes: 19_400_000 + seq * 14_000,
      activeSockets: chromeQuarantined ? 0 : 9,
      isProtected: false,
      isQuarantined: chromeQuarantined,
      primaryDomain: "clients4.google.com",
      primaryCountry: "US",
      protocolBreakdown: chromeQuarantined
        ? []
        : [
            { protocol: "quic", bytes: 12_400_000, percent: 63.9 },
            { protocol: "https", bytes: 6_200_000, percent: 32.0 },
            { protocol: "dns", bytes: 800_000, percent: 4.1 },
          ],
    });
  }

  if (!killedPids.has(6304)) {
    if (!codeQuarantined) {
      flows.push({
        flowId: "preview-code",
        pid: 6304,
        processName: "Code.exe",
        protocol: "https",
        transport: "TCP",
        localAddr: maskIpForPrivacy("192.168.1.24", privacyMask),
        localPort: 60190,
        remoteAddr: maskIpForPrivacy("140.82.114.21", privacyMask),
        remotePort: 443,
        domain: "api.github.com",
        countryCode: "JP",
        countryName: "Japan",
        lat: 35.6762,
        lon: 139.6503,
        isPrivate: false,
        bytesUpPerSec: 12_200,
        bytesDownPerSec: codeDown,
        totalBytes: 8_200_000 + seq * 8_000,
        isFlagged: false,
      });
    }
    processes.push({
      pid: 6304,
      name: "Code.exe",
      exePath: codeExe,
      cpuPercent: codeQuarantined
        ? 0.8
        : Number((2.2 + Math.abs(wave) * 0.9).toFixed(1)),
      memoryBytes: 640 * 1024 * 1024,
      netUpBytesPerSec: codeQuarantined ? 0 : 12_200,
      netDownBytesPerSec: codeQuarantined ? 0 : codeDown,
      totalSessionBytes: 8_200_000 + seq * 8_000,
      activeSockets: codeQuarantined ? 0 : 3,
      isProtected: false,
      isQuarantined: codeQuarantined,
      primaryDomain: "api.github.com",
      primaryCountry: "JP",
      protocolBreakdown: codeQuarantined
        ? []
        : [{ protocol: "https", bytes: 8_200_000, percent: 100 }],
    });
  }

  processes.push({
    pid: 1044,
    name: "svchost.exe",
    exePath: "C:\\Windows\\System32\\svchost.exe",
    cpuPercent: 0.9,
    memoryBytes: 62 * 1024 * 1024,
    netUpBytesPerSec: 640,
    netDownBytesPerSec: 1_280,
    totalSessionBytes: 1_100_000,
    activeSockets: 2,
    isProtected: true,
    isQuarantined: false,
    primaryDomain: null,
    primaryCountry: "LAN",
    protocolBreakdown: [{ protocol: "dns", bytes: 1_100_000, percent: 100 }],
  });

  const alerts = [];
  if (simActive && !simQuarantined) {
    flows.push({
      flowId: "sim-flow-4444",
      pid: SIM_PID,
      processName: "[SIM] updater_telemetry.exe",
      protocol: "rawTcp",
      transport: "TCP",
      localAddr: maskIpForPrivacy("192.168.1.24", privacyMask),
      localPort: 58412,
      remoteAddr: maskIpForPrivacy("185.220.101.34", privacyMask),
      remotePort: 4444,
      domain: "telemetry-sync.edge-node.net",
      countryCode: "DE",
      countryName: "Germany",
      lat: 50.1109,
      lon: 8.6821,
      isPrivate: false,
      bytesUpPerSec: simUp,
      bytesDownPerSec: 42_000,
      totalBytes: 18_420_000,
      isFlagged: true,
    });
    processes.unshift({
      pid: SIM_PID,
      name: "[SIM] updater_telemetry.exe",
      exePath: SIM_EXE,
      cpuPercent: 74.5,
      memoryBytes: 512 * 1024 * 1024,
      netUpBytesPerSec: simUp,
      netDownBytesPerSec: 42_000,
      totalSessionBytes: 18_420_000,
      activeSockets: 2,
      isProtected: false,
      isQuarantined: false,
      primaryDomain: "telemetry-sync.edge-node.net",
      primaryCountry: "DE",
      protocolBreakdown: [{ protocol: "rawTcp", bytes: 18_420_000, percent: 100 }],
    });
    alerts.push({
      id: `sim-alert-${seq}`,
      seq,
      timestampMs: nowMs,
      pid: SIM_PID,
      processName: "[SIM] updater_telemetry.exe",
      exePath: SIM_EXE,
      severity: "critical" as const,
      kind: "idleExfiltration" as const,
      title: "Simulated burst: [SIM] updater_telemetry.exe",
      detail: `Transmitting 1.41 MB/s to ${maskIpForPrivacy("185.220.101.34", privacyMask)}:4444 (DE)`,
      remoteAddr: maskIpForPrivacy("185.220.101.34", privacyMask),
      remotePort: 4444,
      countryCode: "DE",
    });
  } else if (simActive && simQuarantined) {
    processes.unshift({
      pid: SIM_PID,
      name: "[SIM] updater_telemetry.exe",
      exePath: SIM_EXE,
      cpuPercent: 2.1,
      memoryBytes: 94 * 1024 * 1024,
      netUpBytesPerSec: 0,
      netDownBytesPerSec: 0,
      totalSessionBytes: 18_420_000,
      activeSockets: 0,
      isProtected: false,
      isQuarantined: true,
      primaryDomain: "telemetry-sync.edge-node.net",
      primaryCountry: "DE",
      protocolBreakdown: [],
    });
  }

  const totalNetUpBytesPerSec = processes.reduce(
    (sum, p) => sum + p.netUpBytesPerSec,
    0
  );
  const totalNetDownBytesPerSec = processes.reduce(
    (sum, p) => sum + p.netDownBytesPerSec,
    0
  );

  return {
    seq,
    timestampMs: nowMs,
    privilegeTier: "elevated",
    captureMode: "rawSocketActive",
    privacyMaskEnabled: privacyMask,
    simulationActive: simActive,
    systemCpuPercent: Number(
      (
        12.8 +
        Math.abs(wave) * 4.5 +
        (simActive && !simQuarantined ? 32 : 0)
      ).toFixed(1)
    ),
    memoryUsedBytes: 9.4 * 1024 * 1024 * 1024,
    memoryTotalBytes: 16.0 * 1024 * 1024 * 1024,
    userIdleSeconds: simActive ? 210 : 4,
    nadiosCpuPercent: 0.6,
    nadiosMemoryBytes: 14.2 * 1024 * 1024,
    totalNetUpBytesPerSec,
    totalNetDownBytesPerSec,
    protocolTotals: [
      { protocol: "https", bytes: 46_200_000, percent: 64.5 },
      { protocol: "quic", bytes: 12_400_000, percent: 17.3 },
      { protocol: "dns", bytes: 6_700_000, percent: 9.4 },
      { protocol: "rawTcp", bytes: 6_300_000, percent: 8.8 },
    ],
    processes,
    flows,
    alerts,
    quarantines,
  };
}

const IPV4_IN_TEXT = /\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g;

export function applySnapshotPrivacyMask(
  snapshot: TelemetrySnapshot,
  enabled: boolean
): TelemetrySnapshot {
  if (!enabled) {
    return snapshot.privacyMaskEnabled
      ? { ...snapshot, privacyMaskEnabled: false }
      : snapshot;
  }
  return {
    ...snapshot,
    privacyMaskEnabled: true,
    flows: snapshot.flows.map((flow) => ({
      ...flow,
      localAddr: maskIpForPrivacy(flow.localAddr, true),
      remoteAddr: maskIpForPrivacy(flow.remoteAddr, true),
    })),
    alerts: snapshot.alerts.map((alert) => ({
      ...alert,
      remoteAddr: alert.remoteAddr
        ? maskIpForPrivacy(alert.remoteAddr, true)
        : null,
      detail: alert.detail.replace(IPV4_IN_TEXT, "$1.xxx.xxx.$4"),
    })),
  };
}

export function formatActionError(
  err: unknown,
  lang: UiLanguage
): { text: string; needsElevation: boolean } {
  const raw = String(err ?? "").trim();
  if (/elevationrequired|administrator/i.test(raw)) {
    return {
      text:
        lang === "id"
          ? "Aturan Windows Firewall memerlukan izin Administrator. Klik Mode Admin untuk membuka fitur ini."
          : "Windows Firewall rules require Administrator access. Click Admin Mode to unlock this action.",
      needsElevation: true,
    };
  }
  if (/protected windows|protected system|allowlist/i.test(raw)) {
    return {
      text:
        lang === "id"
          ? "Komponen inti Windows dilindungi otomatis agar sistem tetap stabil."
          : "Core Windows components are protected automatically to keep your PC stable.",
      needsElevation: false,
    };
  }
  if (/access is denied|os error 5/i.test(raw)) {
    return {
      text:
        lang === "id"
          ? "Windows menolak izin untuk aplikasi ini. Aktifkan Mode Admin jika ingin mengaturnya."
          : "Windows denied permission for this process. Switch to Admin Mode to manage it.",
      needsElevation: true,
    };
  }
  return {
    text:
      raw ||
      (lang === "id"
        ? "Tindakan tidak dapat dijalankan saat ini."
        : "Action could not be completed right now."),
    needsElevation: false,
  };
}

export interface TelemetryEngineState {
  snapshot: TelemetrySnapshot;
  timeline: RecorderTickMeta[];
  mode: "live" | "rewind";
  rewindSeq: number | null;
  statusMessage: string | null;
  statusTone: "info" | "warning";
  statusNeedsAdmin: boolean;
  isTauriRuntime: boolean;
  scrubToSeq: (seq: number) => Promise<void>;
  returnToLive: () => void;
  togglePrivacyMask: () => Promise<void>;
  toggleSimulation: () => Promise<void>;
  elevatePrivileges: () => Promise<void>;
  killProcess: (pid: number, name: string) => Promise<void>;
  quarantineExe: (exePath: string, processName: string) => Promise<void>;
  removeQuarantineRule: (ruleId: string) => Promise<void>;
  clearAllQuarantineRules: () => Promise<void>;
  exportIncident: (seq: number) => Promise<void>;
  clearStatus: () => void;
}

export function useTelemetryEngine(lang: UiLanguage = "id"): TelemetryEngineState {
  const isTauri = hasTauriInternals();
  const previewSeqRef = useRef(36);
  const previewFramesRef = useRef<TelemetrySnapshot[]>([]);
  const previewMaskRef = useRef(false);
  const previewSimRef = useRef(false);
  const previewQuarantinesRef = useRef<QuarantineEntry[]>([]);
  const previewKilledPidsRef = useRef<Set<number>>(new Set());

  if (!isTauri && previewFramesRef.current.length === 0) {
    const seeded: TelemetrySnapshot[] = [];
    for (let s = 1; s <= 36; s++) {
      seeded.push(createPreviewSnapshot(s, false, false, []));
    }
    previewFramesRef.current = seeded;
  }

  const [liveSnapshot, setLiveSnapshot] = useState<TelemetrySnapshot>(() =>
    isTauri
      ? createPreviewSnapshot(0, false, false, [])
      : previewFramesRef.current[previewFramesRef.current.length - 1]
  );
  const [rewindSnapshot, setRewindSnapshot] = useState<TelemetrySnapshot | null>(null);
  const [timeline, setTimeline] = useState<RecorderTickMeta[]>(() =>
    isTauri
      ? []
      : previewFramesRef.current.map((f) => ({
          seq: f.seq,
          timestampMs: f.timestampMs,
          systemCpuPercent: f.systemCpuPercent,
          totalNetBytesPerSec: f.totalNetUpBytesPerSec + f.totalNetDownBytesPerSec,
          hasAnomaly: f.alerts.length > 0,
          alertCount: f.alerts.length,
        }))
  );
  const [mode, setMode] = useState<"live" | "rewind">("live");
  const [rewindSeq, setRewindSeq] = useState<number | null>(null);
  const [privacyMaskState, setPrivacyMaskState] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"info" | "warning">("info");
  const [statusNeedsAdmin, setStatusNeedsAdmin] = useState(false);

  const showInfoStatus = useCallback((text: string) => {
    setStatusTone("info");
    setStatusNeedsAdmin(false);
    setStatusMessage(text);
  }, []);

  const showErrorStatus = useCallback(
    (err: unknown) => {
      const formatted = formatActionError(err, lang);
      setStatusTone("warning");
      setStatusNeedsAdmin(formatted.needsElevation);
      setStatusMessage(formatted.text);
    },
    [lang]
  );

  useEffect(() => {
    if (isTauri) {
      let unlisten: (() => void) | null = null;
      let cancelled = false;

      (async () => {
        const [{ listen }, { invoke }] = await Promise.all([
          import("@tauri-apps/api/event"),
          import("@tauri-apps/api/core"),
        ]);
        if (cancelled) return;

        const initial = await invoke<TelemetrySnapshot | null>("get_latest_snapshot");
        if (initial && !cancelled) {
          setLiveSnapshot(initial);
          setPrivacyMaskState(initial.privacyMaskEnabled);
        }
        const initialMeta = await invoke<RecorderTickMeta[]>("get_recorder_timeline");
        if (!cancelled) {
          setTimeline(initialMeta);
        }

        unlisten = await listen<TelemetrySnapshot>("telemetry://tick", async (event) => {
          if (cancelled) return;
          const snap = event.payload;
          setLiveSnapshot(snap);
          setPrivacyMaskState(snap.privacyMaskEnabled);
          setTimeline((prev) => {
            const next = [
              ...prev,
              {
                seq: snap.seq,
                timestampMs: snap.timestampMs,
                systemCpuPercent: snap.systemCpuPercent,
                totalNetBytesPerSec:
                  snap.totalNetUpBytesPerSec + snap.totalNetDownBytesPerSec,
                hasAnomaly: snap.alerts.length > 0,
                alertCount: snap.alerts.length,
              },
            ];
            return next.length > MAX_PREVIEW_FRAMES
              ? next.slice(next.length - MAX_PREVIEW_FRAMES)
              : next;
          });
        });
      })();

      return () => {
        cancelled = true;
        if (unlisten) unlisten();
      };
    }

    const timer = window.setInterval(() => {
      previewSeqRef.current += 1;
      const unmaskedNext = createPreviewSnapshot(
        previewSeqRef.current,
        false,
        previewSimRef.current,
        previewQuarantinesRef.current,
        previewKilledPidsRef.current
      );
      const frames = [...previewFramesRef.current, unmaskedNext];
      previewFramesRef.current =
        frames.length > MAX_PREVIEW_FRAMES
          ? frames.slice(frames.length - MAX_PREVIEW_FRAMES)
          : frames;
      setLiveSnapshot(
        applySnapshotPrivacyMask(unmaskedNext, previewMaskRef.current)
      );
      setTimeline(
        previewFramesRef.current.map((f) => ({
          seq: f.seq,
          timestampMs: f.timestampMs,
          systemCpuPercent: f.systemCpuPercent,
          totalNetBytesPerSec: f.totalNetUpBytesPerSec + f.totalNetDownBytesPerSec,
          hasAnomaly: f.alerts.length > 0,
          alertCount: f.alerts.length,
        }))
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isTauri]);

  const scrubToSeq = useCallback(
    async (seq: number) => {
      setMode("rewind");
      setRewindSeq(seq);
      if (isTauri) {
        const { invoke } = await import("@tauri-apps/api/core");
        const snap = await invoke<TelemetrySnapshot | null>("get_snapshot_at", { seq });
        if (snap) {
          setRewindSnapshot(snap);
        }
      } else {
        const found = previewFramesRef.current.find((f) => f.seq === seq) ?? null;
        if (found) {
          setRewindSnapshot(
            applySnapshotPrivacyMask(found, previewMaskRef.current)
          );
        }
      }
    },
    [isTauri]
  );

  const returnToLive = useCallback(() => {
    setMode("live");
    setRewindSeq(null);
    setRewindSnapshot(null);
  }, []);

  const rawActiveSnapshot =
    mode === "rewind" && rewindSnapshot ? rewindSnapshot : liveSnapshot;
  const effectiveMask =
    privacyMaskState ?? rawActiveSnapshot.privacyMaskEnabled;

  const togglePrivacyMask = useCallback(async () => {
    const next = !effectiveMask;
    setPrivacyMaskState(next);
    if (isTauri) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke<boolean>("set_privacy_mask", { enabled: next });
      if (mode === "rewind" && rewindSeq !== null) {
        const refreshed = await invoke<TelemetrySnapshot | null>(
          "get_snapshot_at",
          { seq: rewindSeq }
        );
        if (refreshed) {
          setRewindSnapshot(applySnapshotPrivacyMask(refreshed, next));
        }
      }
    } else {
      previewMaskRef.current = next;
      const latestRaw =
        previewFramesRef.current[previewFramesRef.current.length - 1] ??
        createPreviewSnapshot(
          previewSeqRef.current,
          false,
          previewSimRef.current,
          previewQuarantinesRef.current,
          previewKilledPidsRef.current
        );
      setLiveSnapshot(applySnapshotPrivacyMask(latestRaw, next));
      if (mode === "rewind" && rewindSeq !== null) {
        const found = previewFramesRef.current.find((f) => f.seq === rewindSeq);
        if (found) {
          setRewindSnapshot(applySnapshotPrivacyMask(found, next));
        }
      }
    }
    showInfoStatus(
      next
        ? lang === "id"
          ? "Alamat IP disamarkan agar aman saat rekam layar atau screenshot"
          : "IP addresses masked for safe screen sharing"
        : lang === "id"
          ? "Penyamaran alamat IP dimatikan"
          : "Privacy IP mask disabled"
    );
  }, [effectiveMask, isTauri, lang, mode, rewindSeq, showInfoStatus]);

  const toggleSimulation = useCallback(async () => {
    const next = !liveSnapshot.simulationActive;
    if (isTauri) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke<boolean>("trigger_incident_simulation", { active: next });
    } else {
      previewSimRef.current = next;
      if (next) {
        previewKilledPidsRef.current.delete(SIM_PID);
      }
      previewSeqRef.current += 1;
      const unmasked = createPreviewSnapshot(
        previewSeqRef.current,
        false,
        next,
        previewQuarantinesRef.current,
        previewKilledPidsRef.current
      );
      const frames = [...previewFramesRef.current, unmasked];
      previewFramesRef.current =
        frames.length > MAX_PREVIEW_FRAMES
          ? frames.slice(frames.length - MAX_PREVIEW_FRAMES)
          : frames;
      setLiveSnapshot(applySnapshotPrivacyMask(unmasked, previewMaskRef.current));
      setTimeline(
        previewFramesRef.current.map((f) => ({
          seq: f.seq,
          timestampMs: f.timestampMs,
          systemCpuPercent: f.systemCpuPercent,
          totalNetBytesPerSec: f.totalNetUpBytesPerSec + f.totalNetDownBytesPerSec,
          hasAnomaly: f.alerts.length > 0,
          alertCount: f.alerts.length,
        }))
      );
    }
    if (next && mode === "rewind") {
      setMode("live");
      setRewindSeq(null);
      setRewindSnapshot(null);
    }
    showInfoStatus(
      next
        ? lang === "id"
          ? "Simulasi latihan aktif (100% aman, bukan ancaman sungguhan)"
          : "Safe demo simulation started (synthetic traffic)"
        : lang === "id"
          ? "Simulasi latihan dihentikan"
          : "Demo simulation stopped"
    );
  }, [isTauri, lang, liveSnapshot.simulationActive, mode, showInfoStatus]);

  const elevatePrivileges = useCallback(async () => {
    if (!isTauri) {
      showInfoStatus(
        lang === "id"
          ? "Mode pratinjau sudah menjalankan simulasi fitur lengkap Administrator"
          : "Preview mode already simulates full Administrator packet features"
      );
      return;
    }
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke<void>("relaunch_as_admin");
    } catch (err) {
      showErrorStatus(err);
    }
  }, [isTauri, lang, showErrorStatus, showInfoStatus]);

  const killProcess = useCallback(
    async (pid: number, name: string) => {
      try {
        if (isTauri) {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke<void>("kill_process_guarded", { pid, name });
        } else {
          if (pid === 1044) {
            throw new Error("Protected Windows system process");
          }
          if (pid === SIM_PID) {
            previewSimRef.current = false;
          } else {
            previewKilledPidsRef.current = new Set([
              ...previewKilledPidsRef.current,
              pid,
            ]);
          }
          const unmasked = createPreviewSnapshot(
            previewSeqRef.current,
            false,
            previewSimRef.current,
            previewQuarantinesRef.current,
            previewKilledPidsRef.current
          );
          setLiveSnapshot(
            applySnapshotPrivacyMask(unmasked, previewMaskRef.current)
          );
        }
        const friendlyName = describeProcess(name, false, lang).displayName;
        showInfoStatus(
          lang === "id"
            ? `${friendlyName} berhasil dihentikan`
            : `Stopped ${friendlyName}`
        );
      } catch (err) {
        showErrorStatus(err);
      }
    },
    [isTauri, lang, showErrorStatus, showInfoStatus]
  );

  const quarantineExe = useCallback(
    async (exePath: string, processName: string) => {
      try {
        const friendlyName = describeProcess(processName, false, lang).displayName;
        if (isTauri) {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke<QuarantineEntry>("quarantine_executable", {
            exePath,
            processName,
          });
          showInfoStatus(
            lang === "id"
              ? `Internet ${friendlyName} berhasil diblokir lewat Firewall`
              : `Blocked internet access for ${friendlyName}`
          );
        } else {
          const alreadyExists = previewQuarantinesRef.current.some(
            (q) => q.exePath.toLowerCase() === exePath.toLowerCase()
          );
          if (!alreadyExists) {
            const entry: QuarantineEntry = {
              ruleId: `preview_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              processName,
              exePath,
              createdAtMs: Date.now(),
              outboundRuleName: `NadiOS_Block_${processName.replace(/[^a-zA-Z0-9]/g, "_")}_OUT`,
              inboundRuleName: `NadiOS_Block_${processName.replace(/[^a-zA-Z0-9]/g, "_")}_IN`,
              isSimulated: exePath === SIM_EXE,
            };
            previewQuarantinesRef.current = [
              ...previewQuarantinesRef.current,
              entry,
            ];
          }
          setLiveSnapshot(
            applySnapshotPrivacyMask(
              createPreviewSnapshot(
                previewSeqRef.current,
                false,
                previewSimRef.current,
                previewQuarantinesRef.current,
                previewKilledPidsRef.current
              ),
              previewMaskRef.current
            )
          );
          showInfoStatus(
            lang === "id"
              ? `Internet ${friendlyName} berhasil diblokir lewat Firewall`
              : `Blocked internet access for ${friendlyName}`
          );
        }
      } catch (err) {
        showErrorStatus(err);
      }
    },
    [isTauri, lang, showErrorStatus, showInfoStatus]
  );

  const removeQuarantineRule = useCallback(
    async (ruleId: string) => {
      try {
        if (isTauri) {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke<void>("remove_quarantine", { ruleId });
        } else {
          previewQuarantinesRef.current = previewQuarantinesRef.current.filter(
            (q) => q.ruleId !== ruleId
          );
          setLiveSnapshot(
            applySnapshotPrivacyMask(
              createPreviewSnapshot(
                previewSeqRef.current,
                false,
                previewSimRef.current,
                previewQuarantinesRef.current,
                previewKilledPidsRef.current
              ),
              previewMaskRef.current
            )
          );
        }
        showInfoStatus(
          lang === "id"
            ? "Akses internet aplikasi telah dibuka kembali"
            : "Restored internet access for application"
        );
      } catch (err) {
        showErrorStatus(err);
      }
    },
    [isTauri, lang, showErrorStatus, showInfoStatus]
  );

  const clearAllQuarantineRules = useCallback(async () => {
    try {
      if (isTauri) {
        const { invoke } = await import("@tauri-apps/api/core");
        const count = await invoke<number>("clear_all_quarantines");
        showInfoStatus(
          lang === "id"
            ? `Semua aturan blokir (${count}) telah dibuka kembali`
            : `Restored all (${count}) firewall quarantine rules`
        );
      } else {
        const count = previewQuarantinesRef.current.length;
        previewQuarantinesRef.current = [];
        setLiveSnapshot(
          applySnapshotPrivacyMask(
            createPreviewSnapshot(
              previewSeqRef.current,
              false,
              previewSimRef.current,
              [],
              previewKilledPidsRef.current
            ),
            previewMaskRef.current
          )
        );
        showInfoStatus(
          lang === "id"
            ? `Semua aturan blokir (${count}) telah dibuka kembali`
            : `Restored all (${count}) firewall quarantine rules`
        );
      }
    } catch (err) {
      showErrorStatus(err);
    }
  }, [isTauri, lang, showErrorStatus, showInfoStatus]);

  const exportIncident = useCallback(
    async (seq: number) => {
      try {
        if (isTauri) {
          const { invoke } = await import("@tauri-apps/api/core");
          const savedPath = await invoke<string>("export_incident_snapshot", {
            seq,
            targetPath: null,
          });
          showInfoStatus(
            lang === "id"
              ? `Bukti rekaman berhasil disimpan di ${savedPath}`
              : `Saved incident JSON report to ${savedPath}`
          );
        } else {
          const active = applySnapshotPrivacyMask(rawActiveSnapshot, effectiveMask);
          const blob = new Blob([JSON.stringify(active, null, 2)], {
            type: "application/json",
          });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `nadios-incident-seq-${active.seq}.json`;
          link.click();
          URL.revokeObjectURL(url);
          showInfoStatus(
            lang === "id"
              ? `Laporan nadios-incident-seq-${active.seq}.json berhasil diunduh`
              : `Downloaded nadios-incident-seq-${active.seq}.json`
          );
        }
      } catch (err) {
        showErrorStatus(err);
      }
    },
    [effectiveMask, isTauri, lang, rawActiveSnapshot, showErrorStatus, showInfoStatus]
  );

  const snapshot = applySnapshotPrivacyMask(rawActiveSnapshot, effectiveMask);

  return {
    snapshot,
    timeline,
    mode,
    rewindSeq,
    statusMessage,
    statusTone,
    statusNeedsAdmin,
    isTauriRuntime: isTauri,
    scrubToSeq,
    returnToLive,
    togglePrivacyMask,
    toggleSimulation,
    elevatePrivileges,
    killProcess,
    quarantineExe,
    removeQuarantineRule,
    clearAllQuarantineRules,
    exportIncident,
    clearStatus: () => {
      setStatusMessage(null);
      setStatusNeedsAdmin(false);
    },
  };
}
