"use client";

import { AlertTriangle } from "lucide-react";
import { useSpaceWeatherData } from "@/hooks/useSpaceWeatherData";
import Header from "@/components/Header";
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
    refetch,
  } = useSpaceWeatherData();

  return (
    <main className="mx-auto min-h-screen max-w-[1440px] px-4 py-6 font-sans antialiased sm:px-6 lg:px-8">
      <Header
        systemStatus={systemStatus}
        telemetryTime={telemetry?.time}
        lastSynced={lastSynced}
        refreshing={refreshing}
        onRefresh={refetch}
      />

      {error && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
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
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="ops-panel h-52 animate-pulse rounded-xl lg:col-span-6" />
          <div className="ops-panel h-52 animate-pulse rounded-xl lg:col-span-6" />
          <div className="ops-panel h-[460px] animate-pulse rounded-xl lg:col-span-8" />
          <div className="ops-panel h-[460px] animate-pulse rounded-xl lg:col-span-4" />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <DualThreatHero
            alertData={alertData}
            forecast={forecast}
            flare={flare}
          />

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="flex h-full flex-col gap-5 lg:col-span-8">
              <TelemetryGrid telemetry={telemetry} history={history} />
              <TelemetryChart history={history} />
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