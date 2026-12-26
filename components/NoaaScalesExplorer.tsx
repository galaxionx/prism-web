"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/siteConfig";
import AltitudeAtmosphereCanvas, {
  type AltitudeHudStatuses,
  type AtmosphereScaleKind,
  type AtmosphereScaleLevel,
} from "@/components/AltitudeAtmosphereCanvas";
import type { FlareData, ForecastData, SepData } from "@/types";

export type NoaaScaleKind = AtmosphereScaleKind;
export type NoaaScaleLevel = AtmosphereScaleLevel;

interface ScaleTierSpec {
  level: NoaaScaleLevel;
  shortLabel: string;
  name: string;
  threshold: string;
  frequency: string;
  statuses: AltitudeHudStatuses;
  bullets: {
    auroras: string;
    gpsRadio: string;
    satellites: string;
    power: string;
  };
}

interface ScaleCatalog {
  kind: NoaaScaleKind;
  tabLabel: string;
  trackedBy: string;
  tiers: Record<NoaaScaleLevel, ScaleTierSpec>;
}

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

const NOAA_SCALES: Record<NoaaScaleKind, ScaleCatalog> = {
  G: {
    kind: "G",
    tabLabel: "G · Geomagnetic Storms",
    trackedBy: "Kp v3.2 · CME v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Geomagnetic Storm",
        threshold: "Kp 5",
        frequency: "~1,700 days per 11-year cycle",
        statuses: {
          geo: "Nominal",
          leo: "Nominal",
          upperAtmo: "Advisory",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Faint green glow near 65° across Iceland, Alaska, and Scandinavia.",
          gpsRadio: "Normal worldwide, with tiny shimmer near the poles.",
          satellites: "Slight drag bump handled by routine orbit trims.",
          power: "Weak ground currents well within safety margins.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Geomagnetic Storm",
        threshold: "Kp 6",
        frequency: "~600 days per 11-year cycle",
        statuses: {
          geo: "Advisory",
          leo: "Advisory",
          upperAtmo: "Advisory",
          surface: "Advisory",
        },
        bullets: {
          auroras: "Bright curtains drop to 58° over Scotland and northern Minnesota.",
          gpsRadio: "Occasional high-frequency radio fade along polar routes.",
          satellites: "Minor drag increases require routine attitude corrections.",
          power: "Mild transformer heat alarms possible in far-north grids.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Geomagnetic Storm",
        threshold: "Kp 7",
        frequency: "~200 days per 11-year cycle",
        statuses: {
          geo: "Disrupted",
          leo: "Disrupted",
          upperAtmo: "Disrupted",
          surface: "Advisory",
        },
        bullets: {
          auroras: "Vivid displays reach 52° across Northern Europe and Seattle.",
          gpsRadio: "Intermittent GPS accuracy drops and polar radio glitches.",
          satellites: "Elevated orbital drag and surface charging advisories issued.",
          power: "Regional utilities apply voltage corrections on long lines.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Geomagnetic Storm",
        threshold: "Kp 8 to 8+",
        frequency: "~100 days per 11-year cycle",
        statuses: {
          geo: "Severe",
          leo: "Disrupted",
          upperAtmo: "Severe",
          surface: "Disrupted",
        },
        bullets: {
          auroras: "Bright skies drop to 46° across France and Northern US.",
          gpsRadio: "Hours of degraded GPS lock and sporadic polar radio blackouts.",
          satellites: "Surface charging causes attitude upsets and drag spikes.",
          power: "Widespread voltage alarms and possible protective relay trips.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Geomagnetic Storm",
        threshold: "Kp 9",
        frequency: "~4 days per 11-year cycle",
        statuses: {
          geo: "Severe",
          leo: "Severe",
          upperAtmo: "Severe",
          surface: "Severe",
        },
        bullets: {
          auroras: "Vivid crimson and green skies visible down to 40° latitude.",
          gpsRadio: "Hours of GPS lock loss and widespread HF radio blackout.",
          satellites: "Heavy orbital drag, surface charging, and tracking drift.",
          power: "Widespread voltage alarms and high-voltage transformer risk.",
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
        statuses: {
          geo: "Nominal",
          leo: "Nominal",
          upperAtmo: "Advisory",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Invisible from Earth; flare X-rays cause no aurora.",
          gpsRadio: "Brief high-frequency radio fade on the sunlit side.",
          satellites: "Spacecraft operations and low-orbit passes stay normal.",
          power: "Zero effect on ground power lines or transformers.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radio Blackout",
        threshold: "M5 (5×10⁻⁵ W per m²)",
        frequency: "~350 events per 11-year cycle",
        statuses: {
          geo: "Nominal",
          leo: "Nominal",
          upperAtmo: "Advisory",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Seen only in space telescopes, not ground night skies.",
          gpsRadio: "Ten-minute regional HF radio blackout across daylight zones.",
          satellites: "Daylight flights switch briefly to satellite datalink backup.",
          power: "Zero electrical impact from flare radiation alone.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radio Blackout",
        threshold: "X1 (10⁻⁴ W per m²)",
        frequency: "~175 events per 11-year cycle",
        statuses: {
          geo: "Nominal",
          leo: "Nominal",
          upperAtmo: "Disrupted",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Marks an active sunspot that may launch a later CME.",
          gpsRadio: "Wide sunlit HF radio blackout lasting roughly one hour.",
          satellites: "Air traffic loses sunlit oceanic HF voice links temporarily.",
          power: "Grids stay steady unless an Earth-bound CME follows.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radio Blackout",
        threshold: "X10 (10⁻³ W per m²)",
        frequency: "~8 events per 11-year cycle",
        statuses: {
          geo: "Advisory",
          leo: "Advisory",
          upperAtmo: "Severe",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Major solar flash with heightened multi-day storm watch.",
          gpsRadio: "One to two hour daylight HF blackout and GPS scintillation.",
          satellites: "Extended airline radio loss across sunlit ocean corridors.",
          power: "No direct ground electrical currents from X-ray burst.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radio Blackout",
        threshold: "X20+ (≥2×10⁻³ W per m²)",
        frequency: "Under 1 event per 11-year cycle",
        statuses: {
          geo: "Advisory",
          leo: "Advisory",
          upperAtmo: "Severe",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Rare super-flare strongly linked with fast Earth-bound CMEs.",
          gpsRadio: "Complete HF radio blackout spanning the entire sunlit Earth.",
          satellites: "Hours of sunlit aviation radio outage and sensor heating.",
          power: "Safe from X-rays directly, while multi-day CME watch rises.",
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
        statuses: {
          geo: "Advisory",
          leo: "Nominal",
          upperAtmo: "Advisory",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Blocked completely by air above; ground radiation stays normal.",
          gpsRadio: "Tiny high-frequency radio fade near Earth's magnetic poles.",
          satellites: "Normal astronaut schedules and routine polar flight lanes.",
          power: "Zero effect on ground electrical equipment.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radiation Storm",
        threshold: "10² pfu (100 pfu)",
        frequency: "~25 events per 11-year cycle",
        statuses: {
          geo: "Advisory",
          leo: "Advisory",
          upperAtmo: "Advisory",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Absorbed high overhead without changing sea-level radiation.",
          gpsRadio: "Small high-frequency radio fades along polar air routes.",
          satellites: "Occasional single-bit memory glitches in polar orbit electronics.",
          power: "No impact on power grids anywhere.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radiation Storm",
        threshold: "10³ pfu (1,000 pfu)",
        frequency: "~10 events per 11-year cycle",
        statuses: {
          geo: "Disrupted",
          leo: "Disrupted",
          upperAtmo: "Disrupted",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Upper-atmosphere proton drizzle fades polar skywave links.",
          gpsRadio: "Degraded polar HF radio and high-latitude navigation noise.",
          satellites: "Spacewalks deferred; polar flights get radiation advisories.",
          power: "Ground power systems remain unaffected.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radiation Storm",
        threshold: "10⁴ pfu (10,000 pfu)",
        frequency: "~3 events per 11-year cycle",
        statuses: {
          geo: "Severe",
          leo: "Severe",
          upperAtmo: "Severe",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Dense polar proton storm safely shielded above Earth's surface.",
          gpsRadio: "Multi-day HF radio blackout across north and south poles.",
          satellites: "Minor solar-panel wear and polar airlines routed farther south.",
          power: "Zero ground current risk to electrical grids.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radiation Storm",
        threshold: "10⁵ pfu (100,000 pfu)",
        frequency: "Under 1 event per 11-year cycle",
        statuses: {
          geo: "Severe",
          leo: "Severe",
          upperAtmo: "Severe",
          surface: "Nominal",
        },
        bullets: {
          auroras: "Intense high-altitude flux safely stopped before reaching ground.",
          gpsRadio: "Full polar HF radio blackout lasting several days.",
          satellites: "Astronauts shelter inside station; polar flights suspended.",
          power: "No direct impact on power distribution networks.",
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

export default function NoaaScalesExplorer({
  kpVersionLabel = "Kp v3.2",
}: {
  kpVersionLabel?: string;
} = {}) {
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
    { label: "Auroras", copy: tier.bullets.auroras },
    { label: "GPS and Radio", copy: tier.bullets.gpsRadio },
    { label: "Satellites", copy: tier.bullets.satellites },
    { label: "Power Grids", copy: tier.bullets.power },
  ];

  return (
    <section
      id="noaa-scales"
      className="relative scroll-mt-24 border-t border-white/[0.08] bg-[#0B0D11]/70"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-12 md:px-8 md:py-20 lg:py-24">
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
              Each event is graded from 1 to 5 across three official international scales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                live.reachable ? "animate-pulse bg-emerald-400" : "bg-slate-600"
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
        <div className="flex flex-col justify-between gap-3.5 border-b border-white/10 py-4 md:gap-4 md:py-5 lg:flex-row lg:items-center">
          <div
            role="tablist"
            aria-label="NOAA scale categories"
            className="grid grid-cols-3 gap-2 md:flex md:flex-wrap md:items-center md:gap-6"
          >
            {(["G", "R", "S"] as NoaaScaleKind[]).map((k) => {
              const active = scale === k;
              const mobileShort =
                k === "G" ? "G · Storm" : k === "R" ? "R · Radio" : "S · Proton";
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScale(k)}
                  className={`cursor-pointer border-b-2 pb-1.5 text-center text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] md:text-left md:text-sm ${
                    active
                      ? "border-amber-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span className="md:hidden">{mobileShort}</span>
                  <span className="hidden md:inline">{NOAA_SCALES[k].tabLabel}</span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Severity level 1 to 5"
            className="grid grid-cols-5 gap-1.5 md:flex md:flex-wrap md:items-center"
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
                  className={`cursor-pointer rounded-lg border px-1.5 py-2 text-center font-mono text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] md:px-3 md:py-1.5 ${
                    active
                      ? LEVEL_ACCENTS[lvl].activeStep
                      : "border-white/[0.08] bg-[#111318] text-slate-400 hover:border-white/[0.16] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="md:hidden">
                    {scale}
                    {lvl}
                  </span>
                  <span className="hidden md:inline">
                    {scale}
                    {lvl} · {shortLbl}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric 12-Col Body */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:mt-10 md:gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left 5 Cols: Realistic Space-to-Earth Atmospheric Cross-Section Canvas */}
          <div className="lg:col-span-5">
            <AltitudeAtmosphereCanvas
              scale={scale}
              level={level}
              statuses={tier.statuses}
            />
          </div>

          {/* Right 7 Cols: Concise Plain-English Hairline Breakdown */}
          <div
            key={`${scale}-${level}`}
            className="prism-panel-enter space-y-6 lg:col-span-7"
          >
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
                  {scale === "G" ? `${kpVersionLabel} · CME v1.2` : catalog.trackedBy}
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

            {/* 4 Hairline-Divided 1-Line Impact Rows */}
            <div className="divide-y divide-white/10 border-y border-white/10">
              {impactRows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <div className="font-mono text-[11px] font-semibold tracking-wider text-sky-300 uppercase sm:col-span-3">
                    {row.label}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200 sm:col-span-9 sm:text-sm">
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
