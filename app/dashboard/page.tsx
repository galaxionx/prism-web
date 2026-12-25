"use client";

import { useState } from "react";
import { AlertTriangle, Sparkles, Bell, KeyRound, ShieldAlert, X } from "lucide-react";
import { useSpaceWeatherData } from "@/hooks/useSpaceWeatherData";
import { useAlertNotifications } from "@/hooks/useAlertNotifications";
import { MetricKey } from "@/types";
import Header from "@/components/Header";
import MissionPulseBar from "@/components/MissionPulseBar";
import DualThreatHero from "@/components/DualThreatHero";
import CmeArrivalPanel from "@/components/CmeArrivalPanel";
import TelemetryGrid from "@/components/TelemetryGrid";
import TelemetryChart from "@/components/TelemetryChart";
import SolarObservatory from "@/components/SolarObservatory";
import KpComparisonChart from "@/components/KpComparisonChart";
import FlareEventsDrawer from "@/components/FlareEventsDrawer";
import MobileDashboardView from "@/components/MobileDashboardView";
import SiteFooter from "@/components/SiteFooter";
import { resolveKpVersionLabel } from "@/lib/api";
import "./dashboard-carbon.css";

export default function DashboardPage() {
  const {
    alertData,
    telemetry,
    history,
    forecast,
    flare,
    sep,
    cme,
    kpComparison,
    flareDetails,
    syncProgress,
    syncNotice,
    dismissSyncNotice,
    syncAuthRequired,
    syncToken,
    setSyncToken,
    systemStatus,
    kpModelVersion,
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
    unlockAndSync,
  } = useSpaceWeatherData();

  const { alertsEnabled, toggleAlerts, visibleToast, dismissToast } =
    useAlertNotifications(alertData, flare, sep, cme);

  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("bz_gse");
  const [tokenInput, setTokenInput] = useState(syncToken);
  const kpVersionLabel = resolveKpVersionLabel(kpModelVersion, forecast);

  return (
    <main className="dashboard-carbon mx-auto min-h-screen max-w-[1440px] bg-[#050608] px-4 pt-0 pb-0 font-sans antialiased sm:px-6 md:py-5 lg:px-8">
      {/* Dedicated Pocket Mission Console strictly on < 768px */}
      <div className="md:hidden">
        <MobileDashboardView
          alertData={alertData}
          telemetry={telemetry}
          history={history}
          forecast={forecast}
          flare={flare}
          sep={sep}
          cme={cme}
          kpComparison={kpComparison}
          flareDetails={flareDetails}
          syncProgress={syncProgress}
          syncNotice={syncNotice}
          onDismissSyncNotice={dismissSyncNotice}
          syncAuthRequired={syncAuthRequired}
          syncToken={tokenInput}
          onChangeSyncToken={setTokenInput}
          onUnlockAndSync={(tok) => {
            setSyncToken(tok);
            return unlockAndSync(tok);
          }}
          systemStatus={systemStatus}
          kpModelVersion={kpModelVersion}
          loading={loading}
          refreshing={refreshing}
          error={error}
          imgVersion={imgVersion}
          scenarioMode={scenarioMode}
          onChangeScenarioMode={setScenarioMode}
          onRefresh={refetch}
          visibleToast={visibleToast}
          onDismissToast={dismissToast}
        />
      </div>

      {/* Desktop Operations Console strictly frozen on >= 768px */}
      <div className="hidden md:block">
      <Header
        systemStatus={systemStatus}
        telemetryTime={telemetry?.time}
        lastSynced={lastSynced}
        refreshing={refreshing}
        syncProgress={syncProgress}
        autoPoll={autoPoll}
        onToggleAutoPoll={() => setAutoPoll((v) => !v)}
        pollIntervalSec={pollIntervalSec}
        onChangePollInterval={setPollIntervalSec}
        scenarioMode={scenarioMode}
        onChangeScenarioMode={setScenarioMode}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={toggleAlerts}
        onRefresh={refetch}
      />

      {syncProgress && syncProgress.running && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2 text-xs text-sky-100">
          <span>
            Running live pipeline step{" "}
            <strong className="tabular-nums">
              {syncProgress.step} of {syncProgress.total_steps}
            </strong>{" "}
            <span className="text-sky-300">{syncProgress.current_step}</span>
          </span>
          <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#1B1F27]">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (syncProgress.step / Math.max(1, syncProgress.total_steps)) *
                      100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {(syncNotice || syncAuthRequired) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{syncNotice || "Operator sync key required in protected mode."}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {syncAuthRequired && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSyncToken(tokenInput);
                  void unlockAndSync(tokenInput);
                }}
                className="flex items-center gap-1.5"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Operator sync token"
                  autoComplete="off"
                  aria-label="Operator sync token"
                  className="rounded-lg border border-white/[0.12] bg-[#111318] px-2.5 py-1 text-[11px] text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500/90 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-400"
                >
                  Unlock &amp; Sync
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={dismissSyncNotice}
              className="rounded p-1 opacity-70 transition hover:opacity-100"
              aria-label="Dismiss sync notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {alertsEnabled && visibleToast && (
        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
            visibleToast.severity === "severe"
              ? "border-rose-500/45 bg-rose-500/15 text-rose-100"
              : visibleToast.severity === "warning"
              ? "border-orange-500/45 bg-orange-500/15 text-orange-100"
              : "border-amber-500/45 bg-amber-500/15 text-amber-100"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0" />
            <div>
              <strong className="mr-2">{visibleToast.title}</strong>
              <span className="opacity-90">{visibleToast.message}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="rounded p-1 opacity-70 transition hover:opacity-100"
            title="Dismiss alert"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {scenarioMode !== "live" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-100">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
            <span>
              Viewing{" "}
              <strong className="uppercase">
                {scenarioMode === "severe"
                  ? "G4 / R3 / S3 Severe Storm & CME Chain"
                  : "G2 / R1 / S1 Watch & CME Transit"}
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
          <span>{error}</span>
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
            sep={sep}
            cme={cme}
            kpModelVersion={kpModelVersion}
          />

          <DualThreatHero
            alertData={alertData}
            forecast={forecast}
            flare={flare}
            sep={sep}
            telemetry={telemetry}
            kpModelVersion={kpModelVersion}
          />

          <CmeArrivalPanel cme={cme} />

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

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <KpComparisonChart
                comparison={kpComparison}
                telemetryTime={telemetry?.time}
                kpVersion={kpVersionLabel}
              />
            </div>
            <div className="lg:col-span-5">
              <FlareEventsDrawer details={flareDetails} />
            </div>
          </section>
        </div>
      )}

      <SiteFooter compact />
      </div>
    </main>
  );
}
