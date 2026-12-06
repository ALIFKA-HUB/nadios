import {
  ArrowCounterClockwise,
  ArrowsOutSimple,
  ClockCounterClockwise,
  Crosshair,
  GlobeHemisphereEast,
  Info,
  WarningOctagon,
  X,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlightRecorderDock } from "./components/FlightRecorderDock";
import {
  FlowInspectorDrawer,
  type InspectorTab,
} from "./components/FlowInspectorDrawer";
import {
  OnboardingGuideModal,
  WelcomeQuickStartBanner,
} from "./components/OnboardingGuideModal";
import { ProcessArteriesTable } from "./components/ProcessArteriesTable";
import { ProtocolAnomalyPanel } from "./components/ProtocolAnomalyPanel";
import { TopTelemetryBar } from "./components/TopTelemetryBar";
import { WorldRadarMap } from "./components/WorldRadarMap";
import { useTelemetryEngine } from "./hooks/useTelemetryEngine";
import type { ProcessSummary } from "./types/telemetry";
import { formatRewindOffset } from "./utils/formatters";
import {
  buildTopHumanHeadline,
  describeProcess,
  type DetailMode,
  type UiLanguage,
  type UiTheme,
  type WorkspaceView,
} from "./utils/friendlyLabels";

type OverviewRightPane = "radarSummary" | "appInspector";

function pickDefaultProcess(
  procs: ProcessSummary[],
  flaggedPids: Set<number>
): ProcessSummary | null {
  if (procs.length === 0) return null;
  const flagged = procs.find((p) => flaggedPids.has(p.pid));
  if (flagged) return flagged;

  const topActive = [...procs]
    .filter((p) => p.name.toLowerCase() !== "nadios.exe")
    .sort((a, b) => {
      const netA = a.netUpBytesPerSec + a.netDownBytesPerSec;
      const netB = b.netUpBytesPerSec + b.netDownBytesPerSec;
      return (
        netB - netA ||
        b.activeSockets - a.activeSockets ||
        b.cpuPercent - a.cpuPercent
      );
    })[0];

  return topActive ?? procs[0];
}

function readInitialChoice<T extends string>(
  paramName: string,
  storageKey: string | null,
  allowed: readonly T[],
  fallback: T
): T {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get(paramName);
    if (fromUrl && (allowed as readonly string[]).includes(fromUrl)) {
      return fromUrl as T;
    }
    if (storageKey) {
      const raw = window.localStorage.getItem(storageKey);
      if (raw && (allowed as readonly string[]).includes(raw)) {
        return raw as T;
      }
    }
  } catch {
    // Ignore storage or URL restriction errors in sandboxed contexts
  }
  return fallback;
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage restriction errors
  }
}

export default function App() {
  const [lang, setLang] = useState<UiLanguage>(() =>
    readInitialChoice("lang", "nadios.lang", ["id", "en"] as const, "id")
  );
  const [theme, setTheme] = useState<UiTheme>(() =>
    readInitialChoice("theme", "nadios.theme", ["dark", "light"] as const, "dark")
  );
  const [detailMode, setDetailMode] = useState<DetailMode>(() =>
    readInitialChoice(
      "detail",
      "nadios.detailMode",
      ["simple", "technical"] as const,
      "simple"
    )
  );
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>(() =>
    readInitialChoice(
      "view",
      null,
      ["overview", "radar", "apps"] as const,
      "overview"
    )
  );
  const [overviewRightPane, setOverviewRightPane] =
    useState<OverviewRightPane>("radarSummary");
  const [guideOpen, setGuideOpen] = useState(false);

  const engine = useTelemetryEngine(lang);
  const [selectedPid, setSelectedPid] = useState<number | null>(null);
  const userPickedPidRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("inspector");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const isElevated = engine.snapshot.privilegeTier === "elevated";

  const flaggedPids = useMemo(() => {
    return new Set(engine.snapshot.alerts.map((a) => a.pid));
  }, [engine.snapshot.alerts]);

  // Stabilize auto-selection so the Inspector drawer never flickers between 1 Hz ticks
  useEffect(() => {
    const procs = engine.snapshot.processes;
    if (procs.length === 0) return;

    if (!userPickedPidRef.current && flaggedPids.size > 0) {
      const flagged = procs.find((p) => flaggedPids.has(p.pid));
      if (flagged && flagged.pid !== selectedPid) {
        setSelectedPid(flagged.pid);
        return;
      }
    }

    const stillExists =
      selectedPid !== null && procs.some((p) => p.pid === selectedPid);
    if (!stillExists) {
      const fallback = pickDefaultProcess(procs, flaggedPids);
      if (fallback) {
        setSelectedPid(fallback.pid);
      }
    }
  }, [engine.snapshot.processes, flaggedPids, selectedPid]);

  const selectedProcess = useMemo(() => {
    const procs = engine.snapshot.processes;
    if (procs.length === 0) return null;
    if (selectedPid !== null) {
      const explicit = procs.find((p) => p.pid === selectedPid);
      if (explicit) return explicit;
    }
    return pickDefaultProcess(procs, flaggedPids);
  }, [engine.snapshot.processes, selectedPid, flaggedPids]);

  const effectiveSelectedPid = selectedProcess?.pid ?? null;
  const selectedAppName = selectedProcess
    ? describeProcess(selectedProcess.name, selectedProcess.isProtected, lang)
        .displayName
    : null;

  const topHumanHeadline = useMemo(() => {
    return buildTopHumanHeadline(
      engine.snapshot.flows,
      engine.snapshot.alerts,
      engine.snapshot.captureMode,
      lang
    );
  }, [
    engine.snapshot.flows,
    engine.snapshot.alerts,
    engine.snapshot.captureMode,
    lang,
  ]);

  const latestSeq =
    engine.timeline.length > 0
      ? engine.timeline[engine.timeline.length - 1].seq
      : engine.snapshot.seq;
  const activeSeq = engine.rewindSeq ?? engine.snapshot.seq;
  const rewindSecondsBack = Math.max(0, latestSeq - activeSeq);

  const handleSelectPid = (pid: number) => {
    userPickedPidRef.current = true;
    setSelectedPid(pid);
    setInspectorTab("inspector");
    if (workspaceView === "overview") {
      setOverviewRightPane("appInspector");
    } else if (workspaceView === "radar") {
      setWorkspaceView("apps");
    }
  };

  const handleOpenQuarantineTab = () => {
    setInspectorTab("quarantine");
    if (workspaceView === "overview") {
      setOverviewRightPane("appInspector");
    } else if (workspaceView === "radar") {
      setWorkspaceView("apps");
    }
  };

  const handleToggleLang = () => {
    setLang((prev) => {
      const next: UiLanguage = prev === "id" ? "en" : "id";
      writeStored("nadios.lang", next);
      return next;
    });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next: UiTheme = prev === "dark" ? "light" : "dark";
      writeStored("nadios.theme", next);
      return next;
    });
  };

  const handleToggleDetailMode = () => {
    setDetailMode((prev) => {
      const next: DetailMode = prev === "simple" ? "technical" : "simple";
      writeStored("nadios.detailMode", next);
      return next;
    });
  };

  const handleToggleSimulation = () => {
    const turningOn = !engine.snapshot.simulationActive;
    if (turningOn) {
      userPickedPidRef.current = false;
      if (workspaceView === "overview") {
        setOverviewRightPane("radarSummary");
      }
    }
    void engine.toggleSimulation();
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (e.key === "Escape") {
        if (guideOpen) {
          setGuideOpen(false);
          return;
        }
        if (inInput) {
          (target as HTMLElement).blur();
          return;
        }
        if (searchQuery) {
          setSearchQuery("");
          return;
        }
        if (engine.statusMessage) {
          engine.clearStatus();
          return;
        }
        if (engine.mode === "rewind") {
          engine.returnToLive();
        }
        return;
      }

      if (inInput || guideOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        if (workspaceView === "radar") {
          setWorkspaceView("overview");
          window.setTimeout(() => searchInputRef.current?.focus(), 30);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setGuideOpen((prev) => !prev);
      } else if (e.key === " ") {
        e.preventDefault();
        if (engine.mode === "rewind") {
          engine.returnToLive();
        } else if (engine.timeline.length > 0) {
          const last = engine.timeline[engine.timeline.length - 1];
          void engine.scrubToSeq(last.seq);
        }
      } else if (e.key === "ArrowLeft" && engine.timeline.length > 0) {
        e.preventDefault();
        const curSeq = engine.rewindSeq ?? engine.snapshot.seq;
        const idx = engine.timeline.findIndex((t) => t.seq === curSeq);
        const prevIdx =
          idx > 0 ? idx - 1 : Math.max(0, engine.timeline.length - 2);
        void engine.scrubToSeq(engine.timeline[prevIdx].seq);
      } else if (e.key === "ArrowRight" && engine.timeline.length > 0) {
        e.preventDefault();
        const curSeq = engine.rewindSeq ?? engine.snapshot.seq;
        const idx = engine.timeline.findIndex((t) => t.seq === curSeq);
        if (idx >= 0 && idx < engine.timeline.length - 1) {
          void engine.scrubToSeq(engine.timeline[idx + 1].seq);
        } else if (engine.mode === "rewind") {
          engine.returnToLive();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [engine, guideOpen, searchQuery, workspaceView]);

  return (
    <div
      data-theme={theme}
      className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col surface-canvas"
    >
      <a
        href="#main-cockpit"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3.5 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-ink focus:text-[12px] focus:font-semibold"
      >
        {lang === "id" ? "Langsung ke isi utama" : "Skip to main content"}
      </a>

      <TopTelemetryBar
        snapshot={engine.snapshot}
        mode={engine.mode}
        onToggleMask={() => void engine.togglePrivacyMask()}
        onToggleSimulation={handleToggleSimulation}
        onElevate={() => void engine.elevatePrivileges()}
        onOpenQuarantineTab={handleOpenQuarantineTab}
        lang={lang}
        onToggleLang={handleToggleLang}
        detailMode={detailMode}
        onToggleDetailMode={handleToggleDetailMode}
        workspaceView={workspaceView}
        onChangeWorkspaceView={setWorkspaceView}
        onOpenGuide={() => setGuideOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Machined Brandkit Obsidian Workspace */}
      <div className="lg:flex-1 lg:min-h-0 flex flex-col gap-3 px-3 sm:px-4 lg:px-5 py-3 max-w-[1520px] w-full mx-auto">
        {/* Rewind Mode Unmistakable Banner */}
        {engine.mode === "rewind" && (
          <div className="shrink-0 rounded-xl badge-warn px-4 py-2.5 flex items-center justify-between gap-2 text-[13px]">
            <div className="flex items-center gap-2 text-ink min-w-0">
              <ClockCounterClockwise
                size={17}
                weight="regular"
                className="text-warn-safe shrink-0"
              />
              <span className="truncate">
                {lang === "id" ? (
                  <>
                    Sedang memutar rekaman masa lalu (
                    <strong className="metric-mono text-warn-safe">
                      {formatRewindOffset(rewindSecondsBack)}
                    </strong>
                    ). Peta dan daftar aplikasi menampilkan detik tersebut.
                  </>
                ) : (
                  <>
                    Viewing historical snapshot (
                    <strong className="metric-mono text-warn-safe">
                      {formatRewindOffset(rewindSecondsBack)}
                    </strong>
                    ). Map and app list reflect that exact moment.
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={engine.returnToLive}
              className="h-8 px-3 rounded-lg btn-primary text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowCounterClockwise size={13} weight="bold" />
              <span>
                {lang === "id" ? "Kembali ke Live" : "Return to Live"}
              </span>
            </button>
          </div>
        )}

        {/* Friendly Laptop Health & Live Story Hero Card (Shown on Overview) */}
        {workspaceView === "overview" && engine.mode === "live" && (
          <WelcomeQuickStartBanner
            lang={lang}
            headline={topHumanHeadline}
            hasAlerts={engine.snapshot.alerts.length > 0}
            isElevated={isElevated}
            snapshot={engine.snapshot}
          />
        )}

        {/* Transient Action Feedback Toast Strip */}
        {engine.statusMessage && (
          <div
            className={`shrink-0 rounded-xl px-4 py-2 flex items-center justify-between gap-2 text-[12.5px] ${
              engine.statusTone === "warning" ? "badge-warn" : "badge-accent"
            }`}
          >
            <div className="flex items-center gap-2 text-ink min-w-0">
              {engine.statusTone === "warning" ? (
                <WarningOctagon
                  size={16}
                  weight="regular"
                  className="text-warn-safe shrink-0"
                />
              ) : (
                <Info
                  size={16}
                  weight="regular"
                  className="text-accent-safe shrink-0"
                />
              )}
              <span className="truncate font-medium">
                {engine.statusMessage}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {engine.statusNeedsAdmin && !isElevated && (
                <button
                  type="button"
                  onClick={() => void engine.elevatePrivileges()}
                  className="h-7 px-3 rounded-lg btn-primary text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowsOutSimple size={12} weight="bold" />
                  <span>{lang === "id" ? "Mode Admin" : "Admin Mode"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={engine.clearStatus}
                aria-label={
                  lang === "id"
                    ? "Tutup pemberitahuan"
                    : "Dismiss status notice"
                }
                className="h-7 w-7 rounded-lg text-body hover:text-ink hover:bg-well inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={14} weight="regular" />
              </button>
            </div>
          </div>
        )}

        {/* Adaptive Main Bento Workspace */}
        <main
          id="main-cockpit"
          className="lg:flex-1 lg:min-h-0 flex flex-col min-h-0"
        >
          {/* VIEW 1: RINGKASAN (Beginner Home: Friendly App Cards + Smart Map/Inspector Panel) */}
          {workspaceView === "overview" && (
            <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-7 min-h-[320px] lg:min-h-0">
                <ProcessArteriesTable
                  processes={engine.snapshot.processes}
                  selectedPid={effectiveSelectedPid}
                  onSelectPid={handleSelectPid}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchInputRef={searchInputRef}
                  captureMode={engine.snapshot.captureMode}
                  flaggedPids={flaggedPids}
                  lang={lang}
                  detailMode={detailMode}
                />
              </div>

              <div className="lg:col-span-5 min-h-[320px] lg:min-h-0 rounded-xl surface-panel flex flex-col overflow-hidden">
                {/* Architectural Right-Pane Tab Rail (Zero Pill-in-Pill Nesting) */}
                <div className="border-b border-hairline px-2 shrink-0">
                  <div className="grid grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setOverviewRightPane("radarSummary")}
                      className={`relative h-10 px-2.5 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
                        overviewRightPane === "radarSummary"
                          ? "text-ink font-semibold"
                          : "text-body hover:text-ink font-medium"
                      }`}
                    >
                      <GlobeHemisphereEast
                        size={14}
                        weight={
                          overviewRightPane === "radarSummary"
                            ? "fill"
                            : "regular"
                        }
                        className={
                          overviewRightPane === "radarSummary"
                            ? "text-accent-safe shrink-0"
                            : "text-muted-safe shrink-0"
                        }
                      />
                      <span className="truncate">
                        {lang === "id" ? "Peta & Keamanan" : "Map & Security"}
                      </span>
                      {engine.snapshot.alerts.length > 0 && (
                        <span className="rounded-md px-1.5 h-4 inline-flex items-center pill-solid-crimson text-[10px] metric-mono font-semibold shrink-0">
                          {engine.snapshot.alerts.length}
                        </span>
                      )}
                      {overviewRightPane === "radarSummary" && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-3 right-3 h-[2px] bg-accent"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setOverviewRightPane("appInspector")}
                      className={`relative h-10 px-2.5 text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap truncate transition-colors ${
                        overviewRightPane === "appInspector"
                          ? "text-ink font-semibold"
                          : "text-body hover:text-ink font-medium"
                      }`}
                    >
                      <Crosshair
                        size={14}
                        weight={
                          overviewRightPane === "appInspector"
                            ? "fill"
                            : "regular"
                        }
                        className={
                          overviewRightPane === "appInspector"
                            ? "text-accent-safe shrink-0"
                            : "text-muted-safe shrink-0"
                        }
                      />
                      <span className="truncate">
                        {selectedAppName
                          ? `${lang === "id" ? "Detail:" : "App:"} ${selectedAppName}`
                          : lang === "id"
                            ? "Detail Aplikasi"
                            : "App Details"}
                      </span>
                      {overviewRightPane === "appInspector" && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-3 right-3 h-[2px] bg-accent"
                        />
                      )}
                    </button>
                  </div>
                </div>

                {overviewRightPane === "radarSummary" ? (
                  <div className="flex-1 min-h-0 flex flex-col">
                    {engine.snapshot.alerts.length > 0 ? (
                      <>
                        <div className="shrink-0 max-h-[68%] overflow-y-auto cockpit-scroll border-b border-hairline">
                          <ProtocolAnomalyPanel
                            protocolTotals={engine.snapshot.protocolTotals}
                            alerts={engine.snapshot.alerts}
                            onInspectPid={handleSelectPid}
                            onQuarantine={(exePath, name) =>
                              void engine.quarantineExe(exePath, name)
                            }
                            isElevated={isElevated}
                            onElevate={() => void engine.elevatePrivileges()}
                            lang={lang}
                            detailMode={detailMode}
                            theme={theme}
                            embedded
                            compactSeismograph={false}
                          />
                        </div>
                        <div className="flex-1 min-h-[96px] lg:min-h-0">
                          <WorldRadarMap
                            flows={engine.snapshot.flows}
                            selectedPid={effectiveSelectedPid}
                            onSelectPid={handleSelectPid}
                            captureMode={engine.snapshot.captureMode}
                            lang={lang}
                            theme={theme}
                            embedded
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex-1 min-h-[160px] lg:min-h-0">
                          <WorldRadarMap
                            flows={engine.snapshot.flows}
                            selectedPid={effectiveSelectedPid}
                            onSelectPid={handleSelectPid}
                            captureMode={engine.snapshot.captureMode}
                            lang={lang}
                            theme={theme}
                            embedded
                          />
                        </div>
                        <div className="shrink-0 border-t border-hairline max-h-[45%] overflow-y-auto cockpit-scroll">
                          <ProtocolAnomalyPanel
                            protocolTotals={engine.snapshot.protocolTotals}
                            alerts={engine.snapshot.alerts}
                            onInspectPid={handleSelectPid}
                            onQuarantine={(exePath, name) =>
                              void engine.quarantineExe(exePath, name)
                            }
                            isElevated={isElevated}
                            onElevate={() => void engine.elevatePrivileges()}
                            lang={lang}
                            detailMode={detailMode}
                            theme={theme}
                            embedded
                            compactSeismograph={false}
                          />
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0">
                    <FlowInspectorDrawer
                      selectedProcess={selectedProcess}
                      flows={engine.snapshot.flows}
                      quarantines={engine.snapshot.quarantines}
                      activeTab={inspectorTab}
                      onTabChange={setInspectorTab}
                      onKillProcess={(pid, name) =>
                        void engine.killProcess(pid, name)
                      }
                      onQuarantine={(exePath, name) =>
                        void engine.quarantineExe(exePath, name)
                      }
                      onRemoveQuarantine={(ruleId) =>
                        void engine.removeQuarantineRule(ruleId)
                      }
                      onClearAllQuarantines={() =>
                        void engine.clearAllQuarantineRules()
                      }
                      isElevated={isElevated}
                      onElevate={() => void engine.elevatePrivileges()}
                      captureMode={engine.snapshot.captureMode}
                      lang={lang}
                      detailMode={detailMode}
                      theme={theme}
                      embedded
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2: PETA KONEKSI (Full World Radar + Full Security & Seismograph) */}
          {workspaceView === "radar" && (
            <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-7 min-h-[300px] lg:min-h-0">
                <WorldRadarMap
                  flows={engine.snapshot.flows}
                  selectedPid={effectiveSelectedPid}
                  onSelectPid={handleSelectPid}
                  captureMode={engine.snapshot.captureMode}
                  lang={lang}
                  theme={theme}
                />
              </div>
              <div className="lg:col-span-5 min-h-[300px] lg:min-h-0">
                <ProtocolAnomalyPanel
                  protocolTotals={engine.snapshot.protocolTotals}
                  alerts={engine.snapshot.alerts}
                  onInspectPid={handleSelectPid}
                  onQuarantine={(exePath, name) =>
                    void engine.quarantineExe(exePath, name)
                  }
                  isElevated={isElevated}
                  onElevate={() => void engine.elevatePrivileges()}
                  lang={lang}
                  detailMode={detailMode}
                  theme={theme}
                />
              </div>
            </div>
          )}

          {/* VIEW 3: DAFTAR APLIKASI (Full Spacious App Cards + Dedicated App Story Drawer) */}
          {workspaceView === "apps" && (
            <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-7 min-h-[320px] lg:min-h-0">
                <ProcessArteriesTable
                  processes={engine.snapshot.processes}
                  selectedPid={effectiveSelectedPid}
                  onSelectPid={handleSelectPid}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchInputRef={searchInputRef}
                  captureMode={engine.snapshot.captureMode}
                  flaggedPids={flaggedPids}
                  lang={lang}
                  detailMode={detailMode}
                />
              </div>
              <div className="lg:col-span-5 min-h-[320px] lg:min-h-0">
                <FlowInspectorDrawer
                  selectedProcess={selectedProcess}
                  flows={engine.snapshot.flows}
                  quarantines={engine.snapshot.quarantines}
                  activeTab={inspectorTab}
                  onTabChange={setInspectorTab}
                  onKillProcess={(pid, name) =>
                    void engine.killProcess(pid, name)
                  }
                  onQuarantine={(exePath, name) =>
                    void engine.quarantineExe(exePath, name)
                  }
                  onRemoveQuarantine={(ruleId) =>
                    void engine.removeQuarantineRule(ruleId)
                  }
                  onClearAllQuarantines={() =>
                    void engine.clearAllQuarantineRules()
                  }
                  isElevated={isElevated}
                  onElevate={() => void engine.elevatePrivileges()}
                  captureMode={engine.snapshot.captureMode}
                  lang={lang}
                  detailMode={detailMode}
                  theme={theme}
                />
              </div>
            </div>
          )}
        </main>

        <FlightRecorderDock
          timeline={engine.timeline}
          mode={engine.mode}
          activeSeq={activeSeq}
          onScrubToSeq={(seq) => void engine.scrubToSeq(seq)}
          onReturnToLive={engine.returnToLive}
          onExportIncident={(seq) => void engine.exportIncident(seq)}
          lang={lang}
          theme={theme}
        />
      </div>

      <OnboardingGuideModal
        open={guideOpen}
        lang={lang}
        simulationActive={engine.snapshot.simulationActive}
        onClose={() => setGuideOpen(false)}
        onToggleSimulation={handleToggleSimulation}
      />
    </div>
  );
}
