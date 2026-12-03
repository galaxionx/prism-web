"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp } from "lucide-react";
import ScienceCosmosStage from "@/components/ScienceCosmosStage";
import ScienceSpectralLab from "@/components/ScienceSpectralLab";
import NoaaScalesExplorer from "@/components/NoaaScalesExplorer";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

interface StormStageRow {
  numeral: string;
  transit: string;
  title: string;
  descriptor: string;
  prose: string;
  engine: string;
  mode: ScienceStoryMode;
}

const STORM_STAGES: StormStageRow[] = [
  {
    numeral: "01",
    transit: "8 minutes",
    title: "Solar Flares",
    descriptor: "X-ray & EUV burst",
    prose:
      "Sudden magnetic reconnection on active sunspots unleashes intense X-ray and ultraviolet light at the speed of light. Arriving in just eight minutes, it ionizes Earth's sunlit upper atmosphere and disrupts long-range aviation and maritime HF radio.",
    engine: "Flare v4.0.1",
    mode: "flare",
  },
  {
    numeral: "02",
    transit: "15 min – hours",
    title: "Radiation Storms",
    descriptor: "Relativistic solar protons",
    prose:
      "Eruptions and coronal shocks accelerate subatomic protons to near light speed along curved interplanetary magnetic field lines. Those charged particles funnel into Earth's open polar caps, raising radiation exposure for spacecraft and high-latitude flights.",
    engine: "SEP v1.2",
    mode: "sep",
  },
  {
    numeral: "03",
    transit: "1 – 3 days",
    title: "Coronal Mass Ejections",
    descriptor: "Magnetized plasma cloud",
    prose:
      "Vast billion-ton clouds of magnetized solar gas cross interplanetary space over one to three days, decelerating against ambient wind or overtaking slower earlier eruptions. When Earth sits inside the arrival cone, shockwaves sweep over L1 satellites first.",
    engine: "CME v1.2",
    mode: "cme",
  },
  {
    numeral: "04",
    transit: "30 – 60 min post-L1",
    title: "Geomagnetic Storms",
    descriptor: "Magnetospheric coupling",
    prose:
      "Incoming solar wind carrying strong southward IMF Bz interconnects with Earth's protective magnetic field and pumps energy inward. The compressed shield drives bright mid-latitude auroras, GNSS phase scintillation, satellite drag, and ground currents.",
    engine: "Kp v2.1",
    mode: "g5",
  },
];

const FORECASTING_CHAIN = [
  {
    timing: "24h Before Eruption",
    engine: "Flare v4.0.1",
    summary:
      "Models GOES X-ray buildup and flux-gated SDO active-region shear ahead of M- and X-class flares.",
    score: "0.8436 M+ AUC",
  },
  {
    timing: "Minutes After",
    engine: "SEP v1.2",
    summary:
      "Evaluates ≥10 MeV proton intensity excess and western limb magnetic connectivity over +6h and +24h.",
    score: "0.9838 / 0.9249 AUC",
  },
  {
    timing: "24–72h Transit",
    engine: "CME v1.2",
    summary:
      "Pairs an analytical ElEvo-DBM drag solver with LightGBM heads to time interplanetary arrivals.",
    score: "10.74h ETA & 1.41 Kp vs NASA ENLIL",
  },
  {
    timing: "L1 Final Warning",
    engine: "Kp v2.1",
    summary:
      "Generates regime-stacked +3h and +6h Kp forecasts with calibrated conformal P10–P90 uncertainty.",
    score: "0.624 Kp MAE",
  },
];

export default function ScienceShowcaseClient() {
  const [storyMode, setStoryMode] = useState<ScienceStoryMode>("quiet");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleViewIn3D = (mode: ScienceStoryMode) => {
    setStoryMode(mode);
    const el = document.getElementById("cosmos-stage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#05070B] text-slate-100">
      {/* Section A — Interactive 3D Sun-to-Earth Stage */}
      <ScienceCosmosStage
        storyMode={storyMode}
        onSelectStoryMode={setStoryMode}
        drawerOpenExternal={drawerOpen}
        onDrawerOpenChange={setDrawerOpen}
      />

      <main className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Section B — Four Stages of a Solar Storm (Editorial Dossier Ledger) */}
        <section id="four-stages" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400 uppercase">
              Physical Anatomy
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Four Stages of a Solar Storm
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Solar activity reaches Earth across distinct physical timescales, from eight-minute light flashes to multi-day plasma arrivals.
            </p>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {STORM_STAGES.map((row) => (
              <article
                key={row.numeral}
                className="grid grid-cols-1 gap-4 py-8 transition-colors hover:bg-white/[0.02] lg:grid-cols-12 lg:items-baseline lg:gap-6"
              >
                {/* Cols 1-2: Oversized Monospaced Index + Transit */}
                <div className="lg:col-span-2">
                  <div className="font-mono text-2xl font-light text-slate-400 tabular-nums sm:text-3xl">
                    {row.numeral}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                    {row.transit}
                  </div>
                </div>

                {/* Cols 3-5: Strong Title + 4-word Physical Descriptor */}
                <div className="lg:col-span-3">
                  <h2 className="text-lg font-semibold tracking-tight text-white">
                    {row.title}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-amber-300/90">
                    {row.descriptor}
                  </p>
                </div>

                {/* Cols 6-10: Flowing Plain-English Prose */}
                <p className="text-sm leading-relaxed text-slate-300 lg:col-span-5">
                  {row.prose}
                </p>

                {/* Cols 11-12: Right-Aligned Engine Readout + View in 3D Link */}
                <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-2 lg:flex-col lg:items-end lg:text-right">
                  <span className="font-mono text-xs text-slate-400">
                    {row.engine}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleViewIn3D(row.mode)}
                    className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium text-sky-300 transition hover:text-sky-200"
                  >
                    <span>View in 3D</span>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section C — Precision NOAA Scales Instrument */}
        <NoaaScalesExplorer />

        {/* Section D — From Sun to Warning: The PRISM Forecasting Chain */}
        <section className="border-t border-white/10 py-20 sm:py-28">
          <div className="mb-12 max-w-2xl">
            <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400 uppercase">
              Blind 2024–2026 Holdout Suite
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              From Sun to Warning: The PRISM Forecasting Chain
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Four specialized engines cover every temporal link from solar active-region buildup to shockwave arrival upstream at L1.
            </p>
          </div>

          {/* Connected Architectural Timeline */}
          <div className="relative">
            {/* Horizontal Track Line */}
            <div
              aria-hidden="true"
              className="hidden h-px w-full bg-white/15 lg:block"
            />

            <div className="grid grid-cols-1 divide-y divide-white/10 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
              {FORECASTING_CHAIN.map((node) => (
                <div
                  key={node.engine}
                  className="relative flex flex-col justify-between py-6 lg:px-6 lg:py-8 lg:first:pl-0 lg:last:pr-0"
                >
                  {/* Precision Track Tick */}
                  <span
                    aria-hidden="true"
                    className="hidden lg:absolute lg:-top-[3.5px] lg:left-6 lg:block lg:h-2 lg:w-2 lg:bg-amber-400"
                  />

                  <div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {node.timing}
                    </div>
                    <h3 className="mt-2 text-base font-semibold tracking-tight text-white">
                      {node.engine}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {node.summary}
                    </p>
                  </div>

                  <div className="mt-6 font-mono text-xs font-medium text-emerald-300 tabular-nums">
                    {node.score}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Single-Row Architectural Footnote Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-4 text-xs">
            <p className="font-mono text-[11px] text-slate-400">
              $0/month split-compute architecture · Vercel + Render &lt;150 MB API + GitHub Actions 7 GB ML worker
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="cursor-pointer font-mono text-xs font-medium text-sky-300 transition hover:text-sky-200"
            >
              Inspect Full Model Specs →
            </button>
          </div>
        </section>

        {/* Section E — Live Solar Observatory */}
        <ScienceSpectralLab onOpenDrawerExternal={() => setDrawerOpen(true)} />

        {/* Quiet Editorial Closing Row */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-white/10 py-14 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-white">
              Inspect live spacecraft streams and geomagnetic advisories
            </div>
            <p className="text-slate-400">
              Open the operational command console or read about the Pixel Pilgrims engineering collective.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/about"
              className="font-medium text-slate-300 transition hover:text-white"
            >
              About Pixel Pilgrims
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 font-semibold text-slate-950 transition hover:brightness-110"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
