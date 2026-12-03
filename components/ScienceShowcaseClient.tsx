"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, Flame, ShieldAlert, Sun, Zap } from "lucide-react";
import ScienceCosmosStage from "@/components/ScienceCosmosStage";
import ScienceSpectralLab from "@/components/ScienceSpectralLab";
import NoaaScalesExplorer from "@/components/NoaaScalesExplorer";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

interface PhenomenonCard {
  id: string;
  mode: ScienceStoryMode;
  title: string;
  analogyHeadline: string;
  analogy: string;
  travelTime: string;
  impactSummary: string;
  engine: string;
  tone: string;
  Icon: typeof Sun;
}

const PHENOMENA: PhenomenonCard[] = [
  {
    id: "flares",
    mode: "flare",
    title: "Solar Flares",
    analogyHeadline: "A sudden flash of X-ray light",
    analogy:
      "Think of a giant camera flash going off on the Sun's surface. It sends intense X-ray and ultraviolet radiation screaming outward at light speed—reaching Earth in 8 minutes.",
    travelTime: "8 Minutes",
    impactSummary:
      "Heats Earth's upper atmosphere on the sunlit side, scrambling long-range aviation and maritime high-frequency radio.",
    engine: "Flare v4.0.1",
    tone: "border-amber-400/35 bg-amber-500/12 text-amber-300",
    Icon: Sun,
  },
  {
    id: "sep",
    mode: "sep",
    title: "Radiation Storms (SEPs)",
    analogyHeadline: "Near-light-speed subatomic bullets",
    analogy:
      "Flares and shocks sometimes accelerate tiny protons to extreme speeds. Instead of going straight, they ride the curved magnetic field highway ('Parker Spiral') right toward Earth's poles.",
    travelTime: "15 Min – Hours",
    impactSummary:
      "Poses radiation and bit-flip hazards for spacecraft electronics, astronauts, and high-altitude polar airline flights.",
    engine: "SEP v1.2",
    tone: "border-purple-400/35 bg-purple-500/12 text-purple-300",
    Icon: Zap,
  },
  {
    id: "cme",
    mode: "cme",
    title: "Coronal Mass Ejections (CMEs)",
    analogyHeadline: "A billion-ton magnetized plasma cloud",
    analogy:
      "Unlike a weightless flash of light, a CME is a massive physical tsunami of solar gas. Fast CMEs can even catch up and slam into slower earlier clouds like a cosmic highway pile-up.",
    travelTime: "1 – 3 Days",
    impactSummary:
      "Carries twisted magnetic fields across 150 million km of space before slamming into Earth's shield and sparking major storms.",
    engine: "CME v1.2",
    tone: "border-orange-400/35 bg-orange-500/12 text-orange-300",
    Icon: Flame,
  },
  {
    id: "geomagnetic",
    mode: "g5",
    title: "Geomagnetic Storms & Kp",
    analogyHeadline: "Earth's magnetic shield getting rattled",
    analogy:
      "Normally Earth's magnetic field acts like an umbrella. When incoming solar wind magnetic fields point south (Southward IMF Bz), they unlock Earth's umbrella and shake our magnetosphere.",
    travelTime: "30–60 Min After L1",
    impactSummary:
      "Ignites bright auroras down toward mid-latitudes, increases satellite drag, introduces GPS timing drift, and stresses power grids.",
    engine: "Kp v2.1",
    tone: "border-rose-400/35 bg-rose-500/12 text-rose-300",
    Icon: ShieldAlert,
  },
];

const DEFENSE_CHAIN = [
  {
    step: "01",
    timing: "Before Eruption · 24h Ahead",
    engine: "Flare v4.0.1",
    metric: "0.8436 M+ ROC-AUC",
    desc: "Watches NASA SDO EUV/magnetic sunspot maps + GOES X-ray buildup to warn before an eruption snaps.",
  },
  {
    step: "02",
    timing: "Minutes After Eruption · +6h/+24h",
    engine: "SEP v1.2",
    metric: "0.9838 (+6h) / 0.9249 (+24h) AUC",
    desc: "Scores proton flood odds along western Parker Spiral links within minutes of major solar activity.",
  },
  {
    step: "03",
    timing: "Crossing Space · 24–72h",
    engine: "CME v1.2 (ElEvo-DBM + ML)",
    metric: "10.74h ETA & 1.41 Kp MAE",
    desc: "Tracks Earth-directed plasma clouds across space—beating NASA WSA-ENLIL baselines in 634 KB.",
  },
  {
    step: "04",
    timing: "Final Arrival at L1 · +3h/+6h",
    engine: "Kp v2.1 Regime Ensemble",
    metric: "0.624 Kp MAE · Conformal P10–P90",
    desc: "Combines live DSCOVR/ACE solar wind & IMF Bz at the L1 buoy into calibrated geomagnetic storm bands.",
  },
];

const OUTCOME_METRICS = [
  {
    value: "24–72h",
    label: "CME Early Warning",
    note: "0.9742 impact ROC-AUC across DONKI events",
  },
  {
    value: "10.74h",
    label: "ETA vs NASA 10.90h",
    note: "1.41 Kp vs NASA 1.62 Kp on 2024–2026 holdouts",
  },
  {
    value: "0.624 Kp",
    label: "Short-Lead MAE",
    note: "Regime-stacked +3h/+6h with P10–P90 bounds",
  },
  {
    value: "$0 / mo",
    label: "Split-Compute",
    note: "Vercel + Render (<150 MB) + 7 GB GitHub CI",
  },
];

export default function ScienceShowcaseClient() {
  const [storyMode, setStoryMode] = useState<ScienceStoryMode>("quiet");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSeeIn3D = (mode: ScienceStoryMode) => {
    setStoryMode(mode);
    const el = document.getElementById("cosmos-stage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#02050d] text-slate-100">
      {/* Section A — Interactive 3D Sun-to-Earth Lab */}
      <ScienceCosmosStage
        storyMode={storyMode}
        onSelectStoryMode={setStoryMode}
        drawerOpenExternal={drawerOpen}
        onDrawerOpenChange={setDrawerOpen}
      />

      <main className="mx-auto max-w-[1320px] space-y-16 px-5 py-14 sm:px-8 sm:py-16">
        {/* Section B — Space Weather Explained Simply */}
        <section id="explained-simply" className="scroll-mt-24 space-y-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-semibold tracking-widest text-amber-400 uppercase">
              Zero Jargon Primer
            </span>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Space Weather Explained Simply
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Every solar storm follows four distinct physical stages between the Sun and Earth. Click{" "}
              <strong className="text-white">See this in 3D ↑</strong> on any card to watch that exact stage animate live above.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {PHENOMENA.map((card) => (
              <article
                key={card.id}
                className="ops-panel flex flex-col justify-between rounded-3xl p-6"
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${card.tone}`}
                      >
                        <card.Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-base font-bold text-white">
                          {card.title}
                        </h2>
                        <p className="text-xs font-medium text-amber-200/90">
                          {card.analogyHeadline}
                        </p>
                      </div>
                    </div>

                    <span className="ops-inset rounded-lg px-2.5 py-1 font-mono text-[11px] text-sky-300 tabular-nums">
                      {card.travelTime}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-200">
                    {card.analogy}
                  </p>

                  <p className="text-xs leading-relaxed text-slate-400">
                    <strong className="text-slate-200">Why it matters: </strong>
                    {card.impactSummary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                  <span className="rounded-md border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                    Tracked by {card.engine}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleSeeIn3D(card.mode)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-500/25 hover:text-white"
                  >
                    <span>See this in 3D</span>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section C — Interactive NOAA Scales Explorer */}
        <section>
          <NoaaScalesExplorer />
        </section>

        {/* Section D — How PRISM Protects Earth (4-Engine Sun-to-Earth Defense Timeline) */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <span className="text-[11px] font-semibold tracking-widest text-sky-400 uppercase">
              Chronological Early-Warning Pipeline
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              How PRISM Watches Every Link from Sun to Earth
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Four specialized machine-learning engines hand off warnings from initial magnetic stress on the Sun all the way to shock impact at L1.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {DEFENSE_CHAIN.map((stage) => (
              <div
                key={stage.step}
                className="ops-panel flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-amber-300">
                      STEP {stage.step}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {stage.timing}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-white">
                    {stage.engine}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {stage.desc}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-800/80 pt-3 font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                  {stage.metric}
                </div>
              </div>
            ))}
          </div>

          {/* 4-Metric Outcome Strip */}
          <div className="grid grid-cols-2 gap-6 border-y border-slate-800/80 py-6 lg:grid-cols-4 lg:gap-8">
            {OUTCOME_METRICS.map((item) => (
              <div key={item.label}>
                <div className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
                  {item.value}
                </div>
                <div className="mt-1 text-xs font-semibold text-amber-300">
                  {item.label}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{item.note}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Section E — Live Solar Telescope Lab & Technical Drawer Trigger */}
        <section id="solar-vision" className="scroll-mt-24">
          <ScienceSpectralLab
            onOpenDrawerExternal={() => setDrawerOpen(true)}
          />
        </section>

        {/* Bottom Navigation CTA */}
        <section className="ops-panel flex flex-col items-start justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-white sm:text-xl">
              Ready to watch these 4 engines in real time?
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              Open the PRISM Operations Console for live G/R/S/CME forecasting or meet the collective behind the models.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/about"
              className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white"
            >
              Meet Pixel Pilgrims
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs font-semibold text-slate-950 shadow-[0_10px_28px_-10px_rgba(245,158,11,0.55)] transition hover:brightness-110"
            >
              <span>Open Live Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
