"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ScienceCosmosStage from "@/components/ScienceCosmosStage";
import StormArrivalRace from "@/components/StormArrivalRace";
import NoaaScalesExplorer from "@/components/NoaaScalesExplorer";
import ScienceSpectralLab from "@/components/ScienceSpectralLab";
import { fetchApiStatus, resolveKpVersionLabel } from "@/lib/api";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

const ENGINE_HANDOFF_COLUMNS = [
  {
    engine: "Flare v4.0.1",
    timing: "24h Ahead",
    role: "Models GOES X-ray trends and SDO magnetic shear before M+ and X-class eruptions.",
    benchmark: "0.8436 M+ AUC",
    accent: "text-amber-300",
  },
  {
    engine: "SEP v1.2",
    timing: "6h and 24h",
    role: "Scores high-energy polar radiation storms along connected Parker Spiral lanes.",
    benchmark: "0.9838 6h · 0.9249 24h AUC",
    accent: "text-purple-300",
  },
  {
    engine: "CME v1.2",
    timing: "24 to 72h Transit",
    role: "Couples ElEvo-DBM plasma drag physics with LightGBM to time CME shocks and storm Kp.",
    benchmark: "10.74h ETA · 1.41 Kp vs NASA ENLIL",
    accent: "text-orange-300",
  },
  {
    engine: "Kp v3.2",
    timing: "1h, 3h and 6h at L1",
    role: "Fuses L1 solar wind, GFZ Hp60, and sharp CME gates into calibrated P10–P90 and G1–G3 odds.",
    benchmark: "0.517 1h · 0.598 3h MAE",
    accent: "text-emerald-300",
  },
];

export default function ScienceShowcaseClient() {
  const [storyMode, setStoryMode] = useState<ScienceStoryMode>("quiet");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [kpVersionLabel, setKpVersionLabel] = useState("Kp v3.2");

  useEffect(() => {
    let active = true;
    void fetchApiStatus().then((st) => {
      if (!active) return;
      const ver = st?.model_versions?.kp;
      if (typeof ver === "string" && ver.trim()) {
        setKpVersionLabel(resolveKpVersionLabel(ver));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleWatchIn3D = (mode: ScienceStoryMode) => {
    setStoryMode(mode);
    const el = document.getElementById("cosmos-stage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050608] text-slate-100">
      {/* Section 1 — Hero 3D Sun-to-Earth Stage */}
      <ScienceCosmosStage
        storyMode={storyMode}
        onSelectStoryMode={setStoryMode}
        drawerOpenExternal={drawerOpen}
        onDrawerOpenChange={setDrawerOpen}
        kpVersionLabel={kpVersionLabel}
      />

      {/* Section 2 — Interactive 4-Lane Arrival Visualizer (Open Full-Width Editorial Band) */}
      <StormArrivalRace onWatchIn3D={handleWatchIn3D} kpVersionLabel={kpVersionLabel} />

      {/* Section 3 — Interactive Space-to-Ground Altitude NOAA Scales Explorer */}
      <NoaaScalesExplorer kpVersionLabel={kpVersionLabel} />

      {/* Section 4 — Elevated Live Solar Observatory (Single Technical Drawer Link) */}
      <ScienceSpectralLab onOpenDrawerExternal={() => setDrawerOpen(true)} />

      {/* Section 5 — Compact PRISM 4-Engine Handoff Footer Band (Between Two Hairlines) */}
      <section className="border-y border-white/10 bg-[#060911]/85">
        <div className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8">
          <div className="mb-8 font-mono text-[11px] tracking-[0.2em] text-slate-400 uppercase">
            PRISM 4-Engine Suite · Blind 2024–2026 Holdout Validation
          </div>

          {/* 4 Open Vertical Columns Separated Only by Vertical Hairlines on Desktop */}
          <div className="grid grid-cols-1 divide-y divide-white/10 md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {ENGINE_HANDOFF_COLUMNS.map((col) => (
              <div
                key={col.engine}
                className="flex flex-col justify-between py-5 md:px-6 lg:py-1 first:lg:pl-0 last:lg:pr-0"
              >
                <div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {col.timing}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-white">
                    {col.engine === "Kp v3.2" ? kpVersionLabel : col.engine}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {col.role}
                  </p>
                </div>

                <div
                  className={`mt-4 font-mono text-xs font-semibold tabular-nums ${col.accent}`}
                >
                  {col.benchmark}
                </div>
              </div>
            ))}
          </div>

          {/* Slim Bottom Architecture Caption + Open Live Console CTA */}
          <div className="mt-10 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
            <p className="font-mono text-[11px] text-slate-400">
              Zero-cost split-compute · Vercel · Render under 150 MB API · GitHub Actions 7 GB ML
            </p>
            <Link
              href="/dashboard"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
            >
              <span>Open Live Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
