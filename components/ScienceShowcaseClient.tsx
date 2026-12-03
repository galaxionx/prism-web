"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ScienceCosmosStage from "@/components/ScienceCosmosStage";
import PhenomenonLab3D from "@/components/PhenomenonLab3D";
import NoaaScalesExplorer from "@/components/NoaaScalesExplorer";
import ScienceSpectralLab from "@/components/ScienceSpectralLab";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

const FORECASTING_CHAIN = [
  {
    timing: "24h Ahead",
    engine: "Flare v4.0.1",
    role: "Models GOES X-ray dynamics and SDO active-region magnetic shear ahead of M+ and X flares.",
    benchmark: "0.8436 AUC",
    accent: "text-amber-300",
  },
  {
    timing: "+6h / +24h",
    engine: "SEP v1.2",
    role: "Scores ≥10 MeV polar radiation storms and Parker Spiral connectivity without Keras overhead.",
    benchmark: "0.9838 / 0.9249 AUC",
    accent: "text-purple-300",
  },
  {
    timing: "24–72h Transit",
    engine: "CME v1.2",
    role: "Couples ElEvo-DBM drag physics with LightGBM to time CME shocks and resulting storm Kp.",
    benchmark: "10.74h ETA & 1.41 Kp vs NASA ENLIL",
    accent: "text-orange-300",
  },
  {
    timing: "+3h / +6h L1",
    engine: "Kp v2.1",
    role: "Blends live DSCOVR/ACE solar wind measurements into calibrated conformal P10–P90 storm bands.",
    benchmark: "0.624 Kp MAE",
    accent: "text-emerald-300",
  },
];

export default function ScienceShowcaseClient() {
  const [storyMode, setStoryMode] = useState<ScienceStoryMode>("quiet");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLaunchInFull3D = (mode: ScienceStoryMode) => {
    setStoryMode(mode);
    const el = document.getElementById("cosmos-stage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#05070B] text-slate-100">
      {/* Section 1 — Hero 3D Sun-to-Earth Stage */}
      <ScienceCosmosStage
        storyMode={storyMode}
        onSelectStoryMode={setStoryMode}
        drawerOpenExternal={drawerOpen}
        onDrawerOpenChange={setDrawerOpen}
      />

      <main className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Section 2 — Interactive 3D Phenomenon Lab */}
        <PhenomenonLab3D onLaunchInFull3D={handleLaunchInFull3D} />

        {/* Section 3 — Interactive 3D Earth NOAA Scales Simulator */}
        <NoaaScalesExplorer />

        {/* Section 4 — PRISM Sun-to-Earth Forecasting Chain */}
        <section className="py-14 lg:py-16">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 p-6 backdrop-blur-md sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgba(56,189,248,0.08),transparent_70%)]"
            />

            <div className="relative">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] tracking-[0.18em] text-sky-300/90 uppercase">
                  Blind 2024–2026 Holdout Suite
                </p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                  PRISM Sun-to-Earth Forecasting Chain
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  Four synchronized engines cover every link from magnetic tension on the Sun to shock impact upstream at L1.
                </p>
              </div>

              {/* Connected Glowing Sun-to-Earth Progress Rail */}
              <div
                aria-hidden="true"
                className="relative mt-7 mb-5 hidden h-px w-full bg-gradient-to-r from-amber-400/50 via-orange-400/50 to-emerald-400/50 lg:block"
              >
                <div className="grid grid-cols-4 gap-4">
                  {[0, 1, 2, 3].map((dot) => (
                    <div key={dot} className="relative">
                      <span className="absolute -top-[3px] left-4 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Balanced Obsidian-Glass Engine Panels */}
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-0 lg:grid-cols-4">
                {FORECASTING_CHAIN.map((node) => (
                  <div
                    key={node.engine}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/75 p-5"
                  >
                    <div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {node.timing}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-white">
                        {node.engine}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {node.role}
                      </p>
                    </div>

                    <div
                      className={`mt-4 border-t border-white/10 pt-3 font-mono text-xs font-semibold tabular-nums ${node.accent}`}
                    >
                      {node.benchmark}
                    </div>
                  </div>
                ))}
              </div>

              {/* Integrated Split-Compute Architecture Footer Bar */}
              <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#04060B]/80 px-5 py-3.5 sm:flex-row sm:items-center">
                <p className="font-mono text-[11px] text-slate-300">
                  $0/month Split-Compute Stack · Vercel · Render &lt;150 MB API · GitHub Actions 7 GB ML
                </p>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs font-semibold text-amber-300 transition hover:text-amber-200"
                >
                  <span>Inspect Technical Architecture</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5 — Live Solar Observatory */}
        <ScienceSpectralLab onOpenDrawerExternal={() => setDrawerOpen(true)} />

        {/* Quiet Operational CTA */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-white/10 py-10 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-white">
              Inspect live spacecraft streams and geomagnetic advisories
            </div>
            <p className="text-slate-400">
              Open the operational console or meet the Pixel Pilgrims collective.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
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
