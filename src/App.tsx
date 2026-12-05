import {
  ArrowCounterClockwise,
  ArrowsOutSimple,
  ClockCounterClockwise,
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
  type DetailMode,
  type UiLanguage,
  type WorkspaceView,
} from "./utils/friendlyLabels";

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

function readStoredString<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw && (allowed as readonly string[]).includes(raw)) {
      return raw as T;
    }
  } catch {
    // Ignore storage restriction errors in sandboxed contexts
  }
  return fallback;
}

function readStoredBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // Ignore storage restriction errors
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
    readStoredString("nadios.lang", ["id", "en"] as const, "id")
  );
  const [detailMode, setDetailMode] = useState<DetailMode>(() =>
    readStoredString(
      "nadios.detailMode",
      ["simple", "technical"] as const,
      "simple"
    )
  );
  const [workspaceView, setWorkspaceView] =
    useState<WorkspaceView>("overview");
  const [welcomeDismissed, setWelcomeDismissed] = useState<boolean>(() =>
    readStoredBool("nadios.welcomeDismissed", false)
  );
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
    if (workspaceView === "radar") {
      setWorkspaceView("overview");
    }
  };

  const handleOpenQuarantineTab = () => {
    setInspectorTab("quarantine");
    if (workspaceView === "radar") {
      setWorkspaceView("overview");
    }
  };

  const handleToggleLang = () => {
    setLang((prev) => {
      const next: UiLanguage = prev === "id" ? "en" : "id";
      writeStored("nadios.lang", next);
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

  const handleDismissWelcome = () => {
    setWelcomeDismissed(true);
    writeStored("nadios.welcomeDismissed", "true");
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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
    <div className="min-h-[100dvh] md:h-[100dvh] md:overflow-hidden flex flex-col bg-[#09090b] text-[#f4f4f5]">
      <a
        href="#main-cockpit"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-1.5 focus:rounded-md focus:bg-[#06b6d4] focus:text-[#09090b] focus:text-[12px] focus:font-medium"
      >
        {lang === "id" ? "Langsung ke isi utama" : "Skip to main content"}
      </a>

      <TopTelemetryBar
        snapshot={engine.snapshot}
        mode={engine.mode}
        onToggleMask={() => void engine.togglePrivacyMask()}
        onToggleSimulation={() => void engine.toggleSimulation()}
        onElevate={() => void engine.elevatePrivileges()}
        onOpenQuarantineTab={handleOpenQuarantineTab}
        lang={lang}
        onToggleLang={handleToggleLang}
        detailMode={detailMode}
        onToggleDetailMode={handleToggleDetailMode}
        workspaceView={workspaceView}
        onChangeWorkspaceView={setWorkspaceView}
        onOpenGuide={() => setGuideOpen(true)}
      />

      {/* Rewind Mode Unmistakable Banner */}
      {engine.mode === "rewind" && (
        <div className="shrink-0 bg-[#f59e0b]/12 border-b border-[#f59e0b]/40 px-3.5 py-1 flex items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2 text-[#f4f4f5] min-w-0">
            <ClockCounterClockwise
              size={15}
              weight="regular"
              className="text-[#f59e0b] shrink-0"
            />
            <span className="truncate">
              {lang === "id" ? (
                <>
                  Sedang memutar rekaman masa lalu (
                  <strong className="metric-mono text-[#f59e0b]">
                    {formatRewindOffset(rewindSecondsBack)}
                  </strong>
                  ). Peta dan daftar aplikasi menampilkan detik tersebut.
                </>
              ) : (
                <>
                  Viewing historical snapshot (
                  <strong className="metric-mono text-[#f59e0b]">
                    {formatRewindOffset(rewindSecondsBack)}
                  </strong>
                  ). Map and app table reflect that exact moment.
                </>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={engine.returnToLive}
            className="h-6 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <ArrowCounterClockwise size={12} weight="regular" />
            <span>
              {lang === "id" ? "Kembali ke Live" : "Return to Live"}
            </span>
          </button>
        </div>
      )}

      {/* First-Time Quick-Start & Live Human Summary Banner */}
      {!welcomeDismissed && engine.mode === "live" && (
        <WelcomeQuickStartBanner
          lang={lang}
          headline={topHumanHeadline}
          hasAlerts={engine.snapshot.alerts.length > 0}
          isElevated={isElevated}
          onDismiss={handleDismissWelcome}
        />
      )}

      {/* Transient Action Feedback Toast Strip */}
      {engine.statusMessage && (
        <div
          className={`shrink-0 border-b px-3.5 py-1 flex items-center justify-between gap-2 text-[12px] ${
            engine.statusTone === "warning"
              ? "bg-[#f59e0b]/12 border-[#f59e0b]/45"
              : "bg-[#161b22] border-[#06b6d4]/40"
          }`}
        >
          <div className="flex items-center gap-2 text-[#f4f4f5] min-w-0">
            {engine.statusTone === "warning" ? (
              <WarningOctagon
                size={14}
                weight="regular"
                className="text-[#f59e0b] shrink-0"
              />
            ) : (
              <Info
                size={14}
                weight="regular"
                className="text-[#06b6d4] shrink-0"
              />
            )}
            <span className="truncate">{engine.statusMessage}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {engine.statusNeedsAdmin && !isElevated && (
              <button
                type="button"
                onClick={() => void engine.elevatePrivileges()}
                className="h-6 px-2.5 rounded-md bg-[#06b6d4] text-[#09090b] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#22d3ee] active:scale-[0.98] whitespace-nowrap"
              >
                <ArrowsOutSimple size={12} weight="regular" />
                <span>{lang === "id" ? "Mode Admin" : "Admin Mode"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={engine.clearStatus}
              aria-label={
                lang === "id" ? "Tutup pemberitahuan" : "Dismiss status notice"
              }
              className="h-6 w-6 rounded-md text-[#94a3b8] hover:text-[#f4f4f5] inline-flex items-center justify-center cursor-pointer"
            >
              <X size={14} weight="regular" />
            </button>
          </div>
        </div>
      )}

      {/* Adaptive Workspace Body */}
      <main
        id="main-cockpit"
        className="md:flex-1 md:min-h-0 flex flex-col min-h-0"
      >
        {workspaceView !== "apps" && (
          <div
            className={`${
              workspaceView === "radar"
                ? "md:flex-1 md:min-h-0"
                : "md:h-[42%] md:min-h-[196px] border-b border-white/[0.08]"
            } grid grid-cols-1 md:grid-cols-12`}
          >
            <div className="md:col-span-7 min-h-[220px] md:min-h-0">
              <WorldRadarMap
                flows={engine.snapshot.flows}
                selectedPid={effectiveSelectedPid}
                onSelectPid={handleSelectPid}
                captureMode={engine.snapshot.captureMode}
                lang={lang}
              />
            </div>
            <div className="md:col-span-5 min-h-[210px] md:min-h-0">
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
              />
            </div>
          </div>
        )}

        {workspaceView !== "radar" && (
          <div className="md:flex-1 md:min-h-0 grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-8 min-h-[240px] md:min-h-0">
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
            <div className="md:col-span-4 min-h-[240px] md:min-h-0">
              <FlowInspectorDrawer
                selectedProcess={selectedProcess}
                flows={engine.snapshot.flows}
                quarantines={engine.snapshot.quarantines}
                activeTab={inspectorTab}
                onTabChange={setInspectorTab}
                onKillProcess={(pid, name) => void engine.killProcess(pid, name)}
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
      />

      <OnboardingGuideModal
        open={guideOpen}
        lang={lang}
        simulationActive={engine.snapshot.simulationActive}
        onClose={() => setGuideOpen(false)}
        onToggleSimulation={() => void engine.toggleSimulation()}
      />
    </div>
  );
}
