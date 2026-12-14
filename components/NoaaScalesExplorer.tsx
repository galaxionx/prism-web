"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/siteConfig";
import type { FlareData, ForecastData, SepData } from "@/types";

export type NoaaScaleKind = "G" | "R" | "S";
export type NoaaScaleLevel = 1 | 2 | 3 | 4 | 5;
type LayerPosture = "Nominal" | "Advisory" | "Disrupted" | "Severe";

interface AltitudeLayerState {
  posture: LayerPosture;
  metric: string;
}

interface ScaleTierSpec {
  level: NoaaScaleLevel;
  shortLabel: string;
  name: string;
  threshold: string;
  frequency: string;
  altitudeTitle: string;
  layers: {
    geo: AltitudeLayerState;
    leo: AltitudeLayerState;
    upperAtmo: AltitudeLayerState;
    surface: AltitudeLayerState;
  };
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

const POSTURE_STYLES: Record<
  LayerPosture,
  {
    text: string;
    bar: string;
    bgTint: string;
    dot: string;
  }
> = {
  Nominal: {
    text: "text-emerald-300",
    bar: "bg-emerald-400",
    bgTint: "bg-emerald-500/[0.04]",
    dot: "bg-emerald-400",
  },
  Advisory: {
    text: "text-amber-300",
    bar: "bg-amber-400",
    bgTint: "bg-amber-500/[0.06]",
    dot: "bg-amber-400",
  },
  Disrupted: {
    text: "text-orange-300",
    bar: "bg-orange-400",
    bgTint: "bg-orange-500/[0.07]",
    dot: "bg-orange-400",
  },
  Severe: {
    text: "text-rose-300",
    bar: "bg-rose-500",
    bgTint: "bg-rose-500/[0.09]",
    dot: "bg-rose-400",
  },
};

const LEVEL_ACCENTS: Record<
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
    activeStep: "border-emerald-400/55 bg-emerald-500/15 text-emerald-100",
  },
  2: {
    text: "text-sky-300",
    bar: "bg-sky-400",
    activeStep: "border-sky-400/55 bg-sky-500/15 text-sky-100",
  },
  3: {
    text: "text-amber-300",
    bar: "bg-amber-400",
    activeStep: "border-amber-400/60 bg-amber-500/15 text-amber-100",
  },
  4: {
    text: "text-orange-300",
    bar: "bg-orange-400",
    activeStep: "border-orange-400/60 bg-orange-500/18 text-orange-100",
  },
  5: {
    text: "text-rose-300",
    bar: "bg-rose-500",
    activeStep: "border-rose-400/65 bg-rose-500/20 text-rose-100",
  },
};

const ALTITUDE_BANDS = [
  {
    key: "geo" as const,
    name: "Deep Space & GEO Orbit",
    alt: "36,000 km",
    role: "GPS timing & communications satellites",
  },
  {
    key: "leo" as const,
    name: "Low-Earth Orbit",
    alt: "400 km",
    role: "Satellites, ISS & astronaut shielding",
  },
  {
    key: "upperAtmo" as const,
    name: "Upper Atmosphere",
    alt: "10 to 100 km",
    role: "Polar aviation routes, HF radio & aurora oval latitude",
  },
  {
    key: "surface" as const,
    name: "Earth Surface",
    alt: "0 km",
    role: "Power grids, pipelines & skywatcher aurora reach",
  },
];

const NOAA_SCALES: Record<NoaaScaleKind, ScaleCatalog> = {
  G: {
    kind: "G",
    tabLabel: "G · Geomagnetic Storms",
    trackedBy: "Kp v2.1 · CME v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Geomagnetic Storm",
        threshold: "Kp 5",
        frequency: "~1,700 days per 11-year cycle",
        altitudeTitle: "Magnetopause steady near 10 Re · High-latitude auroras",
        layers: {
          geo: { posture: "Nominal", metric: "Magnetopause ~10.0 Re · Shield outside GEO" },
          leo: { posture: "Nominal", metric: "Routine upper-atmosphere density swell" },
          upperAtmo: { posture: "Advisory", metric: "Aurora oval at 65° · Iceland and Alaska" },
          surface: { posture: "Nominal", metric: "Weak grid currents well within margins" },
        },
        bullets: {
          skywatchers: "Subtle green auroras shimmer near 65° latitude across Iceland, Alaska, and northern Scandinavia.",
          gpsRadio: "Negligible timing noise; minor signal shimmer confined inside polar auroral rings.",
          satellitesAviation: "Minor upper-atmosphere density expansion with routine orbital drag corrections.",
          power: "Weak induced currents remain well within high-latitude grid tolerances.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Geomagnetic Storm",
        threshold: "Kp 6",
        frequency: "~600 days per 11-year cycle",
        altitudeTitle: "Auroras push southward toward 58° latitude",
        layers: {
          geo: { posture: "Advisory", metric: "Magnetopause ~8.8 Re · Mild surface charging" },
          leo: { posture: "Advisory", metric: "Measurable orbital drag and attitude trims" },
          upperAtmo: { posture: "Advisory", metric: "Aurora down to 58° · Scotland and Canada" },
          surface: { posture: "Advisory", metric: "Minor transformer alarms on far-north grids" },
        },
        bullets: {
          skywatchers: "Bright displays descend toward 58° across Scotland, northern Minnesota, and southern Canada.",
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
        frequency: "~200 days per 11-year cycle",
        altitudeTitle: "Aurora oval reaches 52° · Shield pushed inward",
        layers: {
          geo: { posture: "Disrupted", metric: "Shield ~7.7 Re · Satellite charging advisories" },
          leo: { posture: "Disrupted", metric: "Elevated atmospheric drag across LEO constellations" },
          upperAtmo: { posture: "Disrupted", metric: "Aurora down to 52° · Northern Europe and Northern US" },
          surface: { posture: "Advisory", metric: "Regional utility voltage correction advisories" },
        },
        bullets: {
          skywatchers: "Vivid green and crimson displays reach 52° across Northern Europe, New York, and Seattle.",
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
        frequency: "~100 days per 11-year cycle",
        altitudeTitle: "Bow shock nears GEO altitude · Mid-latitude auroras",
        layers: {
          geo: { posture: "Severe", metric: "Shield ~6.7 Re · Grazing 6.6 Re GEO ring" },
          leo: { posture: "Disrupted", metric: "Frequent orientation upsets and drag spikes" },
          upperAtmo: { posture: "Severe", metric: "Aurora down to 46° · France and Northern US states" },
          surface: { posture: "Disrupted", metric: "Widespread voltage alarms and relay trips" },
        },
        bullets: {
          skywatchers: "Auroral curtains push south to 46° across France, northern US states, and Hokkaido.",
          gpsRadio: "GNSS positioning accuracy degrades for hours with sporadic HF blackouts along polar lanes.",
          satellitesAviation: "Increased spacecraft orientation upsets and polar aviation HF radio diversions.",
          power: "Widespread voltage alarms; protective relays may trip on vulnerable transmission lines.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Geomagnetic Storm",
        threshold: "Kp 9",
        frequency: "~4 days per 11-year cycle",
        altitudeTitle: "Dayside shield compressed inside GEO · Global grid alert",
        layers: {
          geo: { posture: "Severe", metric: "Shield ~6.0 Re · Compressed inside 6.6 Re GEO orbit" },
          leo: { posture: "Severe", metric: "Severe surface charging and major LEO orbit drag" },
          upperAtmo: { posture: "Severe", metric: "Aurora down to 40° · Central US and Southern Europe" },
          surface: { posture: "Severe", metric: "Strong geomagnetically induced transformer currents" },
        },
        bullets: {
          skywatchers: "Rare crimson displays expand toward 40° across Central US, Southern Europe, and Japan.",
          gpsRadio: "Satellite navigation degraded for hours to days alongside full HF polar radio blackout.",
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
        threshold: "M1 (10⁻⁵ W per m²)",
        frequency: "~2,000 events per 11-year cycle",
        altitudeTitle: "Sunlit D-layer briefly absorbs weak HF signals",
        layers: {
          geo: { posture: "Nominal", metric: "No orbital impact from soft X-ray burst" },
          leo: { posture: "Nominal", metric: "Nominal spacecraft telemetry and ISS operations" },
          upperAtmo: { posture: "Advisory", metric: "Brief subsolar daylight HF fade · M1 onset" },
          surface: { posture: "Nominal", metric: "Zero effect on ground power grids or skies" },
        },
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
        threshold: "M5 (5×10⁻⁵ W per m²)",
        frequency: "~350 events per 11-year cycle",
        altitudeTitle: "Regional sunlit HF radio attenuation for 10+ minutes",
        layers: {
          geo: { posture: "Nominal", metric: "Communications links at GEO operate normally" },
          leo: { posture: "Nominal", metric: "Nominal sunlit LEO satellite passes" },
          upperAtmo: { posture: "Advisory", metric: "Regional sunlit HF attenuation for ~10 minutes" },
          surface: { posture: "Nominal", metric: "No ground electrical infrastructure impact" },
        },
        bullets: {
          skywatchers: "Observed only in extreme-ultraviolet solar telescopes rather than ground night skies.",
          gpsRadio: "Limited sunlit-hemisphere HF blackout lasting tens of minutes across daylight regions.",
          satellitesAviation: "Transoceanic daylight flights transition HF coordination onto satellite datalink backups.",
          power: "No direct effect on power transmission grids.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radio Blackout",
        threshold: "X1 (10⁻⁴ W per m²)",
        frequency: "~175 events per 11-year cycle",
        altitudeTitle: "Wide sunlit D-layer absorption lasting ~1 hour",
        layers: {
          geo: { posture: "Nominal", metric: "Monitoring sunlit solar sensor background levels" },
          leo: { posture: "Nominal", metric: "Normal ISS and LEO cabin shielding" },
          upperAtmo: { posture: "Disrupted", metric: "Sunlit HF radio fade for ~1 hour · X1 flare" },
          surface: { posture: "Nominal", metric: "Power grids unaffected unless a CME follows" },
        },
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
        threshold: "X10 (10⁻³ W per m²)",
        frequency: "~8 events per 11-year cycle",
        altitudeTitle: "Broad daylight hemisphere HF outage for 1 to 2 hours",
        layers: {
          geo: { posture: "Advisory", metric: "Sunlit optical sensor thermal loading elevated" },
          leo: { posture: "Advisory", metric: "Elevated extreme-UV upper atmospheric heating" },
          upperAtmo: { posture: "Severe", metric: "Broad daylight HF outage for 1 to 2 hours · X10" },
          surface: { posture: "Nominal", metric: "No direct ground electrical currents" },
        },
        bullets: {
          skywatchers: "Major flare eruption imaged across solar observatories worldwide.",
          gpsRadio: "One to two hour broad daylight HF radio outage plus sunlit GNSS phase scintillation.",
          satellitesAviation: "Extended commercial airline HF loss across sunlit continents and solar sensor heating.",
          power: "No direct effect on electrical transmission infrastructure.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radio Blackout",
        threshold: "X20+ (≥2×10⁻³ W per m²)",
        frequency: "Under 1 event per 11-year cycle",
        altitudeTitle: "Total sunlit hemisphere HF radio blackout",
        layers: {
          geo: { posture: "Advisory", metric: "Optical trackers manage intense sunlit X-ray flux" },
          leo: { posture: "Advisory", metric: "Noticeable thermospheric UV expansion in LEO" },
          upperAtmo: { posture: "Severe", metric: "Complete sunlit hemisphere HF blackout · Multi-hour" },
          surface: { posture: "Nominal", metric: "Grid watch shifts toward potential follow-on CME" },
        },
        bullets: {
          skywatchers: "Historic super-flare class strongly correlated with fast full-halo CME eruptions.",
          gpsRadio: "Complete HF radio blackout spanning the entire sunlit Earth hemisphere for hours.",
          satellitesAviation: "Severe oceanic aviation and maritime radio outage with elevated follow-on proton watch.",
          power: "No direct grid currents from X-rays alone, though multi-day CME watch escalates.",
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
        frequency: "~50 events per 11-year cycle",
        altitudeTitle: "Subtle polar-cap proton drizzle above 10 MeV",
        layers: {
          geo: { posture: "Advisory", metric: "10 pfu flux · Light proton noise at GEO" },
          leo: { posture: "Nominal", metric: "Standard ISS crew shielding and LEO schedules" },
          upperAtmo: { posture: "Advisory", metric: "Minor high-latitude polar cap HF attenuation" },
          surface: { posture: "Nominal", metric: "Fully absorbed by lower atmosphere at 0 km" },
        },
        bullets: {
          skywatchers: "Completely absorbed high in the upper atmosphere; ground surface radiation stays unchanged.",
          gpsRadio: "Subtle localized HF radio attenuation inside the high-latitude polar cap.",
          satellitesAviation: "Normal ISS astronaut schedules and standard polar airline routes.",
          power: "No impact on terrestrial power grids.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radiation Storm",
        threshold: "10² pfu (100 pfu)",
        frequency: "~25 events per 11-year cycle",
        altitudeTitle: "Polar cap ionization and infrequent LEO bit flips",
        layers: {
          geo: { posture: "Advisory", metric: "100 pfu flux · Single-event upsets increase" },
          leo: { posture: "Advisory", metric: "Occasional memory upsets inside polar LEO passes" },
          upperAtmo: { posture: "Advisory", metric: "Small HF fading along high-latitude air routes" },
          surface: { posture: "Nominal", metric: "Surface protected completely by dense air column" },
        },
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
        frequency: "~10 events per 11-year cycle",
        altitudeTitle: "1,000 pfu polar proton funnel · Spacewalk restrictions",
        layers: {
          geo: { posture: "Disrupted", metric: "1,000 pfu · Star-tracker noise and memory resets" },
          leo: { posture: "Disrupted", metric: "ISS crew defers extravehicular spacewalks" },
          upperAtmo: { posture: "Disrupted", metric: "1,000 pfu polar proton flux · Flight advisories" },
          surface: { posture: "Nominal", metric: "Atmosphere blocks all solar protons at ground level" },
        },
        bullets: {
          skywatchers: "Astronauts defer extravehicular spacewalks and transition to shielded orbital modules.",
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
        frequency: "~3 events per 11-year cycle",
        altitudeTitle: "10,000 pfu proton hazard · Polar flights rerouted south",
        layers: {
          geo: { posture: "Severe", metric: "10,000 pfu · Noticeable solar-array degradation" },
          leo: { posture: "Severe", metric: "Heavy particle flux across unshielded polar LEO" },
          upperAtmo: { posture: "Severe", metric: "Multi-day polar HF blackout · Flights rerouted" },
          surface: { posture: "Nominal", metric: "Ground radiation levels remain within normal range" },
        },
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
        frequency: "Under 1 event per 11-year cycle",
        altitudeTitle: "100,000 pfu extreme flux · Polar aviation grounded",
        layers: {
          geo: { posture: "Severe", metric: "100,000 pfu · Acute spacecraft computer hazards" },
          leo: { posture: "Severe", metric: "Mandatory astronaut orbital storm sheltering" },
          upperAtmo: { posture: "Severe", metric: "Multi-day total polar HF blackout · Polar suspended" },
          surface: { posture: "Nominal", metric: "Safe at sea level beneath Earth's atmosphere" },
        },
        bullets: {
          skywatchers: "Orbital storm sheltering required; commercial polar flight corridors remain suspended.",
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
  gLabel: string;
  rLabel: string;
  sLabel: string;
}

function formatGStatus(kp: number): string {
  if (kp >= 9) return "G5 Extreme";
  if (kp >= 8) return "G4 Severe";
  if (kp >= 7) return "G3 Strong";
  if (kp >= 6) return "G2 Moderate";
  if (kp >= 5) return "G1 Minor";
  return "G0 Quiet";
}

function formatSStatus(sScale: string | undefined): string {
  const code = (sScale || "S0").toUpperCase();
  if (code.startsWith("S5")) return "S5 Extreme";
  if (code.startsWith("S4")) return "S4 Severe";
  if (code.startsWith("S3")) return "S3 Strong";
  if (code.startsWith("S2")) return "S2 Moderate";
  if (code.startsWith("S1")) return "S1 Minor";
  return "S0 Quiet";
}

export default function NoaaScalesExplorer() {
  const [scale, setScale] = useState<NoaaScaleKind>("G");
  const [level, setLevel] = useState<NoaaScaleLevel>(3);
  const [live, setLive] = useState<LiveScaleSummary>({
    reachable: false,
    gLabel: "G0 Quiet",
    rLabel: "R0 Quiet",
    sLabel: "S0 Quiet",
  });

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function loadLiveScales() {
      try {
        const [fRes, flRes, sRes] = await Promise.allSettled([
          fetch(`${API_BASE}/api/forecast`, {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch(`${API_BASE}/api/flare`, {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch(`${API_BASE}/api/sep`, {
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        let ok = false;
        let gLabel = "G0 Quiet";
        let rLabel = "R0 Quiet";
        let sLabel = "S0 Quiet";

        if (fRes.status === "fulfilled" && fRes.value.ok) {
          ok = true;
          const fj = (await fRes.value.json()) as ForecastData;
          gLabel = formatGStatus(Math.max(fj.kp_3h ?? 0, fj.kp_6h ?? 0));
        }
        if (flRes.status === "fulfilled" && flRes.value.ok) {
          ok = true;
          const fl = (await flRes.value.json()) as FlareData;
          const xProb = fl.x_prob_24h ?? 0;
          const mProb = fl.flare_probability ?? 0;
          rLabel =
            xProb >= 0.15 ? "R3 Strong" : mProb >= 0.45 ? "R1 Watch" : "R0 Quiet";
        }
        if (sRes.status === "fulfilled" && sRes.value.ok) {
          ok = true;
          const sj = (await sRes.value.json()) as SepData;
          sLabel = formatSStatus(sj.current_s_scale);
        }

        if (mounted && ok) {
          setLive({ reachable: true, gLabel, rLabel, sLabel });
        }
      } catch {
        // Fallback cleanly when offline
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
  const accent = LEVEL_ACCENTS[level];

  const impactRows = [
    { label: "Skywatchers and Auroras", copy: tier.bullets.skywatchers },
    { label: "GPS and Radio", copy: tier.bullets.gpsRadio },
    { label: "Satellites and Aviation", copy: tier.bullets.satellitesAviation },
    { label: "Power Grids", copy: tier.bullets.power },
  ];

  return (
    <section
      id="noaa-scales"
      className="relative scroll-mt-24 border-t border-white/10 bg-[#070A12]/65"
    >
      <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:py-24">
        {/* Open Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-sky-300/90 uppercase">
              How Space Weather Is Measured
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Measuring the Threat: NOAA Scales
            </h2>
            <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
              Every solar storm is graded from 1 to 5 across geomagnetic, radio, and radiation impact layers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                live.reachable ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
              }`}
            />
            <span className={live.reachable ? "text-emerald-300" : "text-slate-400"}>
              Live Right Now
            </span>
            <span className="text-slate-600">·</span>
            <span>{live.gLabel}</span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-200">{live.rLabel}</span>
            <span className="text-slate-600">·</span>
            <span className="text-sky-200">{live.sLabel}</span>
          </div>
        </div>

        {/* Clean Segmented Controls Row */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 py-5 lg:flex-row lg:items-center">
          <div
            role="tablist"
            aria-label="NOAA scale categories"
            className="flex flex-wrap items-center gap-6"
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
                  className={`cursor-pointer border-b-2 pb-1.5 text-xs font-medium transition sm:text-sm ${
                    active
                      ? "border-amber-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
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
            className="flex flex-wrap items-center gap-1.5"
          >
            {([1, 2, 3, 4, 5] as NoaaScaleLevel[]).map((lvl) => {
              const active = level === lvl;
              const shortLbl = catalog.tiers[lvl].shortLabel;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevel(lvl)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    active
                      ? LEVEL_ACCENTS[lvl].activeStep
                      : "border-white/10 bg-transparent text-slate-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {scale}
                  {lvl} · {shortLbl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric 12-Col Body */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left 5 Cols: Interactive Space-to-Ground Altitude Layer Stack */}
          <div className="relative lg:col-span-5">
            <div className="mb-3 flex items-baseline justify-between gap-2 font-mono text-[11px] text-slate-400">
              <span className="tracking-wider uppercase">
                Altitude Impact Stack
              </span>
              <span className={accent.text}>{tier.threshold}</span>
            </div>

            <div className="relative overflow-hidden border-y border-white/10 bg-[#05070B]/70">
              {/* Subtle atmospheric horizon arc SVG at the bottom surface edge */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 320"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              >
                <defs>
                  <linearGradient id="altRule" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(56,189,248,0.22)" />
                    <stop offset="65%" stopColor="rgba(251,191,36,0.18)" />
                    <stop offset="100%" stopColor="rgba(16,185,129,0.25)" />
                  </linearGradient>
                </defs>
                <line
                  x1="18"
                  y1="14"
                  x2="18"
                  y2="306"
                  stroke="url(#altRule)"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <path
                  d="M 0 308 Q 200 288 400 308"
                  fill="none"
                  stroke="rgba(56,189,248,0.25)"
                  strokeWidth="1"
                />
              </svg>

              <div className="relative divide-y divide-white/10 pl-7">
                {ALTITUDE_BANDS.map((band) => {
                  const state = tier.layers[band.key];
                  const style = POSTURE_STYLES[state.posture];
                  return (
                    <div
                      key={band.key}
                      className={`relative px-4 py-4 transition-colors duration-300 ${style.bgTint}`}
                    >
                      {/* Vertical altitude ruler node + active indicator bar */}
                      <span
                        aria-hidden="true"
                        className={`absolute top-6 -left-[13px] h-2.5 w-2.5 rounded-full ring-4 ring-[#05070B] ${style.dot}`}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-0.5 ${style.bar}`}
                      />

                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="text-xs font-semibold text-white sm:text-sm">
                          {band.name}
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="text-slate-400">{band.alt}</span>
                          <span className="text-slate-600">·</span>
                          <span className={`font-semibold uppercase ${style.text}`}>
                            {state.posture}
                          </span>
                        </div>
                      </div>

                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {band.role}
                      </div>

                      <div className={`mt-2 font-mono text-xs ${style.text}`}>
                        {state.metric}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-3 font-mono text-[11px] text-slate-400">
              {tier.altitudeTitle}
            </p>
          </div>

          {/* Right 7 Cols: Clean Plain-English Hairline Breakdown */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-bold text-white sm:text-2xl">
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

              <div className="grid grid-cols-5 gap-1.5 pt-1" aria-hidden="true">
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

            {/* 4 Open Hairline-Divided Impact Rows (Zero Nested Boxes) */}
            <div className="divide-y divide-white/10 border-y border-white/10">
              {impactRows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <div className="font-mono text-[11px] font-semibold tracking-wider text-sky-300 uppercase sm:col-span-4">
                    {row.label}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200 sm:col-span-8 sm:text-sm">
                    {row.copy}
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
