"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { API_BASE } from "@/lib/siteConfig";
import NoaaScaleGlobe3D, {
  type NoaaScaleKind,
  type NoaaScaleLevel,
} from "@/components/NoaaScaleGlobe3D";
import type { FlareData, ForecastData, SepData } from "@/types";

interface ScaleTierSpec {
  level: NoaaScaleLevel;
  shortLabel: string;
  name: string;
  threshold: string;
  frequency: string;
  globeSummary: string;
  bullets: {
    skywatchers: string;
    gpsRadio: string;
    satellitesAviation: string;
    power: string;
  };
}

interface ScaleCatalog {
  kind: NoaaScaleKind;
  tabLabel: string;
  trackedBy: string;
  tiers: Record<NoaaScaleLevel, ScaleTierSpec>;
}

const SCALE_ACCENTS: Record<
  NoaaScaleLevel,
  {
    text: string;
    bar: string;
    activeStep: string;
  }
> = {
  1: {
    text: "text-emerald-300",
    bar: "bg-emerald-400",
    activeStep: "border-emerald-400/55 bg-emerald-500/20 text-emerald-100",
  },
  2: {
    text: "text-sky-300",
    bar: "bg-sky-400",
    activeStep: "border-sky-400/55 bg-sky-500/20 text-sky-100",
  },
  3: {
    text: "text-amber-300",
    bar: "bg-amber-400",
    activeStep: "border-amber-400/60 bg-amber-500/20 text-amber-100",
  },
  4: {
    text: "text-orange-300",
    bar: "bg-orange-400",
    activeStep: "border-orange-400/60 bg-orange-500/20 text-orange-100",
  },
  5: {
    text: "text-rose-300",
    bar: "bg-rose-500",
    activeStep: "border-rose-400/65 bg-rose-500/22 text-rose-100",
  },
};

const NOAA_SCALES: Record<NoaaScaleKind, ScaleCatalog> = {
  G: {
    kind: "G",
    tabLabel: "G · Geomagnetic",
    trackedBy: "Kp v2.1 · CME v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Geomagnetic Storm",
        threshold: "Kp 5",
        frequency: "~1,700 days / 11-yr cycle",
        globeSummary: "G1 · Shield ~10 Re · Aurora oval at ~65° (Iceland / Alaska)",
        bullets: {
          skywatchers: "Subtle green auroras shimmer near 65° latitude across Iceland, Alaska, and Norway.",
          gpsRadio: "Negligible timing noise; localized signal shimmer inside polar auroral boundaries.",
          satellitesAviation: "Minor upper-atmosphere density swell with routine drag corrections in LEO.",
          power: "Weak induced currents remain well within high-latitude grid tolerances.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Geomagnetic Storm",
        threshold: "Kp 6",
        frequency: "~600 days / 11-yr cycle",
        globeSummary: "G2 · Shield ~8.8 Re · Aurora oval at ~58° (Scotland / Canada)",
        bullets: {
          skywatchers: "Bright curtains descend toward 58° across Scotland, northern Minnesota, and southern Canada.",
          gpsRadio: "High-latitude HF skywave fading develops along transpolar corridors.",
          satellitesAviation: "Satellite attitude adjustments and closer orbit tracking after storm onset.",
          power: "High-latitude power transformers record minor thermal monitoring alarms.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Geomagnetic Storm",
        threshold: "Kp 7",
        frequency: "~200 days / 11-yr cycle",
        globeSummary: "G3 · Shield ~7.7 Re · Aurora oval at ~52° (N. Europe / US)",
        bullets: {
          skywatchers: "Vivid green and crimson displays reach ~52° across Northern Europe, New York, and Seattle.",
          gpsRadio: "Intermittent single-frequency GPS lock dropouts and low-frequency navigation glitches.",
          satellitesAviation: "Elevated low-orbit atmospheric drag and spacecraft surface charging cautions.",
          power: "Regional utilities issue voltage correction advisories across long high-voltage lines.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Geomagnetic Storm",
        threshold: "Kp 8 to 8+",
        frequency: "~100 days / 11-yr cycle",
        globeSummary: "G4 · Shield ~6.7 Re · Aurora oval at ~46° (France / N. States)",
        bullets: {
          skywatchers: "Auroral curtains push south to 46° across France, northern US states, and Hokkaido.",
          gpsRadio: "GNSS positioning accuracy degrades for hours; sporadic HF blackouts along polar lanes.",
          satellitesAviation: "Increased spacecraft orientation upsets and polar aviation HF radio diversions.",
          power: "Widespread voltage alarms; protective relays may trip on vulnerable transmission lines.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Geomagnetic Storm",
        threshold: "Kp 9",
        frequency: "~4 days / 11-yr cycle",
        globeSummary: "G5 · Shield ~6.0 Re (Inside GEO) · Aurora to ~40° Mid-Latitudes",
        bullets: {
          skywatchers: "Rare crimson displays expand to ~40° (Central US, Southern Europe, Japan) as shielding squeezes inside GEO.",
          gpsRadio: "Satellite navigation degraded for hours to days with complete HF polar radio blackout.",
          satellitesAviation: "Heavy satellite surface charging, star-tracker noise, and major LEO orbit drag anomalies.",
          power: "Sustained geomagnetically induced currents can stress or trip grid transformers without intervention.",
        },
      },
    },
  },
  R: {
    kind: "R",
    tabLabel: "R · Radio Blackouts",
    trackedBy: "Flare v4.0.1",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Radio Blackout",
        threshold: "M1 (10⁻⁵ W/m²)",
        frequency: "~2,000 events / 11-yr cycle",
        globeSummary: "R1 · Dayside Subsolar HF Fade · M1 Flare · 8 min onset",
        bullets: {
          skywatchers: "Completely invisible to the naked eye; nightside skies and consumer cellular remain normal.",
          gpsRadio: "Brief weak degradation of sunlit HF radio near the subsolar noon point.",
          satellitesAviation: "Momentary low-frequency coastal and oceanic navigation fade on daylight paths.",
          power: "No ground electrical current impact from X-ray flare emission alone.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radio Blackout",
        threshold: "M5 (5×10⁻⁵ W/m²)",
        frequency: "~350 events / 11-yr cycle",
        globeSummary: "R2 · Regional Dayside HF Attenuation · M5 Flare · 10+ min",
        bullets: {
          skywatchers: "Observed strictly in solar extreme-UV observatories rather than ground night skies.",
          gpsRadio: "Limited sunlit-hemisphere HF blackout lasting tens of minutes across daylight regions.",
          satellitesAviation: "Transoceanic daylight flights transition HF coordination onto satellite datalink backups.",
          power: "No direct effect on power transmission grids.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radio Blackout",
        threshold: "X1 (10⁻⁴ W/m²)",
        frequency: "~175 events / 11-yr cycle",
        globeSummary: "R3 · Wide Sunlit-Side HF Blackout · X1 Flare · ~1 hr",
        bullets: {
          skywatchers: "Often signals an active sunspot group capable of launching an Earth-directed CME days later.",
          gpsRadio: "Wide sunlit-side HF radio blackout lasting ~1 hour with low-frequency navigation fades.",
          satellitesAviation: "Air-traffic dispatch centers lose primary sunlit HF voice links over oceanic tracks.",
          power: "No direct grid impact unless followed days later by a CME geomagnetic impact.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radio Blackout",
        threshold: "X10 (10⁻³ W/m²)",
        frequency: "~8 events / 11-yr cycle",
        globeSummary: "R4 · Broad Daylight HF Loss · X10 Flare · 1–2 hrs",
        bullets: {
          skywatchers: "Major flare eruption photographed across ground solar telescopes worldwide.",
          gpsRadio: "1–2 hour broad daylight HF radio outage plus sunlit GNSS phase scintillation.",
          satellitesAviation: "Extended commercial airline HF loss across sunlit continents and solar sensor heating.",
          power: "No direct effect on electrical transmission infrastructure.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radio Blackout",
        threshold: "X20+ (≥2×10⁻³ W/m²)",
        frequency: "<1 event / 11-yr cycle",
        globeSummary: "R5 · Total Sunlit Hemisphere Blackout · X20+ · Multi-Hour",
        bullets: {
          skywatchers: "Rare historic super-flare emission strongly associated with fast halo CME launches.",
          gpsRadio: "Complete HF radio blackout spanning the entire sunlit Earth hemisphere for hours.",
          satellitesAviation: "Severe oceanic aviation/maritime radio outage with elevated follow-on proton storm odds.",
          power: "No direct grid currents from X-rays alone, though follow-on CME watch escalates.",
        },
      },
    },
  },
  S: {
    kind: "S",
    tabLabel: "S · Radiation Storms",
    trackedBy: "SEP v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Radiation Storm",
        threshold: "10¹ pfu (10 pfu)",
        frequency: "~50 events / 11-yr cycle",
        globeSummary: "S1 · Light Polar Cap Proton Glint · 10 pfu · LEO / GEO Nominal",
        bullets: {
          skywatchers: "Fully absorbed high in the upper atmosphere; ground surface radiation remains unchanged.",
          gpsRadio: "Subtle localized HF radio attenuation inside the high-latitude polar cap.",
          satellitesAviation: "Normal ISS astronaut schedules and standard polar airline routes.",
          power: "No impact on power grids.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radiation Storm",
        threshold: "10² pfu (100 pfu)",
        frequency: "~25 events / 11-yr cycle",
        globeSummary: "S2 · Polar Cap Ionization · 10² pfu · Minor LEO Upsets",
        bullets: {
          skywatchers: "Shielded safely at sea level by Earth's dense lower atmosphere.",
          gpsRadio: "Small HF skywave fading along high-latitude polar air routes.",
          satellitesAviation: "Occasional single-event memory upsets in satellite electronics and minor solar-panel wear.",
          power: "No impact on power grids.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radiation Storm",
        threshold: "10³ pfu (1,000 pfu)",
        frequency: "~10 events / 11-yr cycle",
        globeSummary: "S3 · Strong Polar Proton Storm · 10³ pfu · Star-Tracker Noise",
        bullets: {
          skywatchers: "Astronauts defer extravehicular spacewalks and use shielded orbital modules.",
          gpsRadio: "Degraded polar HF propagation and high-latitude navigation noise.",
          satellitesAviation: "Spacecraft star-tracker streaks, memory bit flips, and polar aviation radiation advisories.",
          power: "No impact on power grids.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radiation Storm",
        threshold: "10⁴ pfu (10,000 pfu)",
        frequency: "~3 events / 11-yr cycle",
        globeSummary: "S4 · Heavy Polar Radiation Funnel · 10⁴ pfu · Polar Reroutes",
        bullets: {
          skywatchers: "Crew exposure advisories tighten on high-altitude polar passenger flights.",
          gpsRadio: "Multi-day blackout of HF communication across both north and south polar caps.",
          satellitesAviation: "Noticeable solar-cell degradation and polar commercial flights routed lower in latitude.",
          power: "No impact on power grids.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radiation Storm",
        threshold: "10⁵ pfu (100,000 pfu)",
        frequency: "<1 event / 11-yr cycle",
        globeSummary: "S5 · Extreme LEO / GEO Proton Hazard · 10⁵ pfu · Polar Grounded",
        bullets: {
          skywatchers: "Orbital storm sheltering required; commercial polar routes remain completely suspended.",
          gpsRadio: "Complete polar cap HF blackout lasting several days across high latitudes.",
          satellitesAviation: "Acute risk of permanent satellite sensor upsets, solar-array loss, and orbital computer resets.",
          power: "No direct effect on terrestrial power grids.",
        },
      },
    },
  },
};

interface LiveScaleSummary {
  reachable: boolean;
  gText: string;
  rText: string;
  sText: string;
}

function formatGShort(kp: number): string {
  if (kp >= 9) return "G5";
  if (kp >= 8) return "G4";
  if (kp >= 7) return "G3";
  if (kp >= 6) return "G2";
  if (kp >= 5) return "G1";
  return "G0";
}

export default function NoaaScalesExplorer() {
  const [scale, setScale] = useState<NoaaScaleKind>("G");
  const [level, setLevel] = useState<NoaaScaleLevel>(3);
  const [live, setLive] = useState<LiveScaleSummary>({
    reachable: false,
    gText: "G0",
    rText: "R0",
    sText: "S0",
  });

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function loadLiveScales() {
      try {
        const [fRes, flRes, sRes] = await Promise.allSettled([
          fetch(`${API_BASE}/api/forecast`, { cache: "no-store", signal: controller.signal }),
          fetch(`${API_BASE}/api/flare`, { cache: "no-store", signal: controller.signal }),
          fetch(`${API_BASE}/api/sep`, { cache: "no-store", signal: controller.signal }),
        ]);

        let ok = false;
        let gText = "G0";
        let rText = "R0";
        let sText = "S0";

        if (fRes.status === "fulfilled" && fRes.value.ok) {
          ok = true;
          const fj = (await fRes.value.json()) as ForecastData;
          gText = formatGShort(Math.max(fj.kp_3h ?? 0, fj.kp_6h ?? 0));
        }
        if (flRes.status === "fulfilled" && flRes.value.ok) {
          ok = true;
          const fl = (await flRes.value.json()) as FlareData;
          const xProb = fl.x_prob_24h ?? 0;
          const mProb = fl.flare_probability ?? 0;
          rText = xProb >= 0.15 ? "R3" : mProb >= 0.45 ? "R1" : "R0";
        }
        if (sRes.status === "fulfilled" && sRes.value.ok) {
          ok = true;
          const sj = (await sRes.value.json()) as SepData;
          sText = sj.current_s_scale || "S0";
        }

        if (mounted && ok) {
          setLive({ reachable: true, gText, rText, sText });
        }
      } catch {
        // Offline fallback gracefully
      }
    }

    void loadLiveScales();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  const catalog = NOAA_SCALES[scale];
  const tier = catalog.tiers[level];
  const accent = SCALE_ACCENTS[level];

  const impactTiles = [
    { label: "Skywatchers & Auroras", copy: tier.bullets.skywatchers },
    { label: "GPS & Radio", copy: tier.bullets.gpsRadio },
    { label: "Satellites & Aviation", copy: tier.bullets.satellitesAviation },
    { label: "Power Grids", copy: tier.bullets.power },
  ];

  return (
    <section id="noaa-scales" className="scroll-mt-24 py-14 lg:py-16">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 p-6 backdrop-blur-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_20%_50%,rgba(56,189,248,0.09),transparent_70%)]"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left 5 Cols: Interactive 3D Earth Globe Simulator */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#04060B]/80 lg:col-span-5">
            <NoaaScaleGlobe3D
              scale={scale}
              level={level}
              hudSummary={tier.globeSummary}
            />
          </div>

          {/* Right 7 Cols: Interactive Scale Controls & 2x2 Impact Tiles */}
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.18em] text-sky-300/90 uppercase">
                  Interactive 3D Earth Simulator
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                  NOAA Space Weather Scales (G, R &amp; S)
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
                <Radio
                  className={`h-3.5 w-3.5 ${
                    live.reachable ? "text-emerald-400" : "text-slate-500"
                  }`}
                />
                <span className={live.reachable ? "text-emerald-300" : "text-slate-400"}>
                  Live Right Now:
                </span>
                <span>{live.gText}</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-200">{live.rText}</span>
                <span className="text-slate-600">·</span>
                <span className="text-sky-200">{live.sText}</span>
              </div>
            </div>

            {/* Category Selector + Tactile 1..5 Switcher */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div
                role="tablist"
                aria-label="NOAA scale categories"
                className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-slate-950/80 p-1"
              >
                {(["G", "R", "S"] as NoaaScaleKind[]).map((k) => {
                  const active = scale === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setScale(k)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-white/12 text-white shadow-sm"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {NOAA_SCALES[k].tabLabel}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Severity level 1 to 5"
                className="inline-flex flex-wrap items-center gap-1"
              >
                {([1, 2, 3, 4, 5] as NoaaScaleLevel[]).map((lvl) => {
                  const active = level === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLevel(lvl)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                        active
                          ? SCALE_ACCENTS[lvl].activeStep
                          : "border-white/10 bg-slate-950/70 text-slate-400 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {scale}
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Level Header + Color-Graded 5-Step Intensity Meter */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-white sm:text-xl">
                  <span className={`font-mono ${accent.text}`}>
                    {scale}
                    {level}
                  </span>{" "}
                  — {tier.name}
                </h3>
                <span className="font-mono text-xs text-slate-400">
                  {catalog.trackedBy}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-300 tabular-nums">
                <span>
                  Threshold:{" "}
                  <strong className="text-white">{tier.threshold}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-400">{tier.frequency}</span>
              </div>

              <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                {([1, 2, 3, 4, 5] as NoaaScaleLevel[]).map((seg) => (
                  <div
                    key={seg}
                    className={`h-1.5 rounded-full transition-colors ${
                      seg <= level ? accent.bar : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Balanced 2x2 Scannable Dark-Glass Impact Tiles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {impactTiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-xl border border-white/10 bg-slate-950/70 p-4"
                >
                  <div className="font-mono text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                    {tile.label}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {tile.copy}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
