import { Info, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlightRecorderDock } from "./components/FlightRecorderDock";
import {
  FlowInspectorDrawer,
  type InspectorTab,
} from "./components/FlowInspectorDrawer";
import { ProcessArteriesTable } from "./components/ProcessArteriesTable";
import { ProtocolAnomalyPanel } from "./components/ProtocolAnomalyPanel";
import { TopTelemetryBar } from "./components/TopTelemetryBar";
import { WorldRadarMap } from "./components/WorldRadarMap";
import { useTelemetryEngine } from "./hooks/useTelemetryEngine";

export default function App() {
  const engine = useTelemetryEngine();
  const [selectedPid, setSelectedPid] = useState<number | null>(8842);
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("inspector");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProcess = useMemo(() => {
    if (selectedPid === null) return null;
    return (
      engine.snapshot.processes.find((p) => p.pid === selectedPid) ?? null
    );
  }, [engine.snapshot.processes, selectedPid]);

  const handleSelectPid = (pid: number) => {
    setSelectedPid(pid);
    setInspectorTab("inspector");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (e.key === "Escape") {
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

      if (inInput) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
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
  }, [engine, searchQuery]);

  return (
    <div className="min-h-[100dvh] md:h-[100dvh] md:overflow-hidden flex flex-col bg-[#09090b] text-[#f4f4f5]">
      <TopTelemetryBar
        snapshot={engine.snapshot}
        mode={engine.mode}
        onToggleMask={() => void engine.togglePrivacyMask()}
        onToggleSimulation={() => void engine.toggleSimulation()}
        onElevate={() => void engine.elevatePrivileges()}
        onOpenQuarantineTab={() => setInspectorTab("quarantine")}
      />

      {engine.statusMessage && (
        <div className="shrink-0 bg-[#161b22] border-b border-[#06b6d4]/40 px-3 py-1 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-[#f4f4f5]">
            <Info size={13} weight="regular" className="text-[#06b6d4] shrink-0" />
            <span className="metric-mono">{engine.statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={engine.clearStatus}
            aria-label="Dismiss status notice"
            className="text-[#94a3b8] hover:text-[#f4f4f5] cursor-pointer"
          >
            <X size={13} weight="regular" />
          </button>
        </div>
      )}

      {/* Upper Radar & Intelligence Split */}
      <div className="md:h-[38%] md:min-h-[220px] grid grid-cols-1 md:grid-cols-12 border-b border-white/[0.08]">
        <div className="md:col-span-7 min-h-[220px] md:min-h-0">
          <WorldRadarMap
            flows={engine.snapshot.flows}
            selectedPid={selectedPid}
            onSelectPid={handleSelectPid}
          />
        </div>
        <div className="md:col-span-5 min-h-[220px] md:min-h-0">
          <ProtocolAnomalyPanel
            protocolTotals={engine.snapshot.protocolTotals}
            alerts={engine.snapshot.alerts}
            onInspectPid={handleSelectPid}
            onQuarantine={(exePath, name) =>
              void engine.quarantineExe(exePath, name)
            }
          />
        </div>
      </div>

      {/* Lower Process Table & Deep Inspector Split */}
      <div className="md:flex-1 md:min-h-0 grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-8 min-h-[260px] md:min-h-0">
          <ProcessArteriesTable
            processes={engine.snapshot.processes}
            selectedPid={selectedPid}
            onSelectPid={handleSelectPid}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
          />
        </div>
        <div className="md:col-span-4 min-h-[260px] md:min-h-0">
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
            onClearAllQuarantines={() => void engine.clearAllQuarantineRules()}
          />
        </div>
      </div>

      <FlightRecorderDock
        timeline={engine.timeline}
        mode={engine.mode}
        activeSeq={engine.rewindSeq ?? engine.snapshot.seq}
        onScrubToSeq={(seq) => void engine.scrubToSeq(seq)}
        onReturnToLive={engine.returnToLive}
        onExportIncident={(seq) => void engine.exportIncident(seq)}
      />
    </div>
  );
}
