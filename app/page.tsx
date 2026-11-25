"use client";

import { useState } from "react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { useSpaceWeatherData } from "@/hooks/useSpaceWeatherData";
import { MetricKey } from "@/types";
import Header from "@/components/Header";
import MissionPulseBar from "@/components/MissionPulseBar";
import DualThreatHero from "@/components/DualThreatHero";
import TelemetryGrid from "@/components/TelemetryGrid";
import TelemetryChart from "@/components/TelemetryChart";
import SolarObservatory from "@/components/SolarObservatory";

export default function SpaceWeatherOps() {
  const {
    alertData,
    telemetry,
    history,
    forecast,
    flare,
    systemStatus,
    loading,
    refreshing,
    error,
    lastSynced,
    imgVersion,
    autoPoll,
    setAutoPoll,
    pollIntervalSec,
    setPollIntervalSec,
    scenarioMode,
    setScenarioMode,
    refetch,
  } = useSpaceWeatherData();

  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("bz_gse");

  return (
    <main className="mx-auto min-h-screen max-w-[1440px] px-4 py-5 font-sans antialiased sm:px-6 lg:px-8">
      <Header
        systemStatus={systemStatus}
        telemetryTime={telemetry?.time}
        lastSynced={lastSynced}
        refreshing={refreshing}
        autoPoll={autoPoll}
        onToggleAutoPoll={() => setAutoPoll((v) => !v)}
        pollIntervalSec={pollIntervalSec}
        onChangePollInterval={setPollIntervalSec}
        scenarioMode={scenarioMode}
        onChangeScenarioMode={setScenarioMode}
        onRefresh={refetch}
      />

      {scenarioMode !== "live" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-100">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
            <span>
              Viewing{" "}
              <strong className="uppercase">
                {scenarioMode === "severe"
                  ? "G4 Severe Storm and X-Class Flare"
                  : "G2 Geomagnetic Watch"}
              </strong>{" "}
              scenario preview. Live telemetry polling is paused.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setScenarioMode("live")}
            className="rounded-lg border border-sky-400/40 bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-sky-500/30"
          >
            Return to Live Feed
          </button>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>
            {error} Start the backend with{" "}
            <code className="rounded bg-black/40 px-1.5 py-0.5 text-rose-100">
              uvicorn api:app --reload
            </code>
          </span>
        </div>
      )}

      {loading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="ops-panel h-11 animate-pulse rounded-xl lg:col-span-12" />
          <div className="ops-panel h-60 animate-pulse rounded-2xl lg:col-span-4" />
          <div className="ops-panel h-60 animate-pulse rounded-2xl lg:col-span-4" />
          <div className="ops-panel h-60 animate-pulse rounded-2xl lg:col-span-4" />
          <div className="ops-panel h-[460px] animate-pulse rounded-2xl lg:col-span-8" />
          <div className="ops-panel h-[460px] animate-pulse rounded-2xl lg:col-span-4" />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <MissionPulseBar
            alertData={alertData}
            telemetry={telemetry}
            forecast={forecast}
            flare={flare}
          />

          <DualThreatHero
            alertData={alertData}
            forecast={forecast}
            flare={flare}
            telemetry={telemetry}
          />

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex h-full flex-col gap-4 lg:col-span-8">
              <TelemetryGrid
                telemetry={telemetry}
                history={history}
                selectedMetric={selectedMetric}
                onSelectMetric={setSelectedMetric}
              />
              <TelemetryChart
                history={history}
                selectedMetric={selectedMetric}
                onSelectMetric={setSelectedMetric}
              />
            </div>

            <div className="lg:col-span-4">
              <SolarObservatory flare={flare} imgVersion={imgVersion} />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
