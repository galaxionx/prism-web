"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/siteConfig";
import type { FlareData, ForecastData, SepData } from "@/types";

type ScaleKind = "G" | "R" | "S";
type ScaleLevel = 1 | 2 | 3 | 4 | 5;

interface ScaleTierSpec {
  level: ScaleLevel;
  shortLabel: string;
  name: string;
  threshold: string;
  frequency: string;
  auroraLat?: number;
  magnetopauseRe?: number;
  bullets: {
    skywatchers: string;
    gpsRadio: string;
    satellitesAviation: string;
    power: string;
  };
}

interface ScaleCatalog {
  kind: ScaleKind;
  tabLabel: string;
  subtitle: string;
  trackedBy: string;
  tiers: Record<ScaleLevel, ScaleTierSpec>;
}

const SCALE_ACCENTS: Record<
  ScaleLevel,
  {
    text: string;
    bar: string;
    hex: string;
    activeStep: string;
  }
> = {
  1: {
    text: "text-emerald-300",
    bar: "bg-emerald-400",
    hex: "#34d399",
    activeStep: "bg-emerald-400/15 text-emerald-200 border-emerald-400/50",
  },
  2: {
    text: "text-sky-300",
    bar: "bg-sky-400",
    hex: "#38bdf8",
    activeStep: "bg-sky-400/15 text-sky-200 border-sky-400/50",
  },
  3: {
    text: "text-amber-300",
    bar: "bg-amber-400",
    hex: "#fbbf24",
    activeStep: "bg-amber-400/15 text-amber-200 border-amber-400/50",
  },
  4: {
    text: "text-orange-300",
    bar: "bg-orange-400",
    hex: "#fb923c",
    activeStep: "bg-orange-400/15 text-orange-200 border-orange-400/50",
  },
  5: {
    text: "text-rose-300",
    bar: "bg-rose-500",
    hex: "#f43f5e",
    activeStep: "bg-rose-500/15 text-rose-200 border-rose-400/60",
  },
};

const NOAA_SCALES: Record<ScaleKind, ScaleCatalog> = {
  G: {
    kind: "G",
    tabLabel: "G · Geomagnetic Storms",
    subtitle: "Earthward magnetopause compression and auroral oval expansion calibrated by planetary Kp.",
    trackedBy: "Kp v2.1 · CME v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Geomagnetic Storm",
        threshold: "Kp 5",
        frequency: "~1,700 days per 11-year cycle",
        auroraLat: 60,
        magnetopauseRe: 9.8,
        bullets: {
          skywatchers: "Aurora stays confined near high northern latitudes around 60° (Iceland, Alaska, northern Scandinavia).",
          gpsRadio: "Negligible GPS timing impact; weak localized phase shimmer inside the polar oval.",
          satellitesAviation: "Minor upper-atmosphere density swell with routine drag corrections in low Earth orbit.",
          power: "Weak induced currents remain well within standard high-latitude grid tolerances.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Geomagnetic Storm",
        threshold: "Kp 6",
        frequency: "~600 days per 11-year cycle",
        auroraLat: 55,
        magnetopauseRe: 8.8,
        bullets: {
          skywatchers: "Bright curtains descend toward 55° magnetic latitude across Scotland, northern Minnesota, and southern Canada.",
          gpsRadio: "High-latitude HF skywave fading emerges along transpolar corridors.",
          satellitesAviation: "Flight attitude adjustments and closer orbit tracking after prolonged storm onset.",
          power: "High-latitude transformers experience measurable thermal monitoring alarms.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Geomagnetic Storm",
        threshold: "Kp 7",
        frequency: "~200 days per 11-year cycle",
        auroraLat: 50,
        magnetopauseRe: 7.7,
        bullets: {
          skywatchers: "Vivid green and crimson displays reach 50° across Northern Europe, New York, Seattle, and the UK.",
          gpsRadio: "Intermittent single-frequency GPS lock dropouts and low-frequency radio degradation.",
          satellitesAviation: "Noticeable low-orbit drag elevation plus surface charging cautions on high-altitude spacecraft.",
          power: "Regional utilities issue voltage correction advisories across long high-voltage lines.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Geomagnetic Storm",
        threshold: "Kp 8 to 8+",
        frequency: "~100 days per 11-year cycle",
        auroraLat: 45,
        magnetopauseRe: 6.7,
        bullets: {
          skywatchers: "Auroral arcs expand south to 45° across France, northern US states, and Hokkaido under clear skies.",
          gpsRadio: "Satellite navigation precision degrades for hours; sporadic HF blackout along polar routes.",
          satellitesAviation: "Increased spacecraft orientation errors and aviation HF dispatch diversions away from the poles.",
          power: "Widespread voltage control alarms; protective relays may trip on key transmission corridors.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Geomagnetic Storm",
        threshold: "Kp 9",
        frequency: "~4 days per 11-year cycle",
        auroraLat: 40,
        magnetopauseRe: 6.0,
        bullets: {
          skywatchers: "Rare crimson glow reaches 40° (Central US, Southern Europe, northern Mediterranean) as dayside shielding pushes inside GEO.",
          gpsRadio: "GNSS positioning interrupted for hours to days; complete HF blackout across polar caps.",
          satellitesAviation: "Heavy satellite surface charging, star-tracker noise, and major LEO orbit-decay anomalies.",
          power: "Sustained geomagnetically induced currents can overload transformers and grid stability if unmitigated.",
        },
      },
    },
  },
  R: {
    kind: "R",
    tabLabel: "R · Radio Blackouts",
    subtitle: "Dayside D-region ionospheric HF absorption driven immediately by solar X-ray flare flux.",
    trackedBy: "Flare v4.0.1",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Radio Blackout",
        threshold: "M1 (10⁻⁵ W/m²)",
        frequency: "~2,000 events per 11-year cycle",
        bullets: {
          skywatchers: "Entirely invisible to the human eye; nightside and ground cellular networks remain unaffected.",
          gpsRadio: "Brief weak HF radio fading near the sunlit subsolar point for a few minutes.",
          satellitesAviation: "Momentary low-frequency marine and coastal navigation fade on daylight paths.",
          power: "Zero ground geoelectric current impact from electromagnetic flare radiation alone.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radio Blackout",
        threshold: "M5 (5×10⁻⁵ W/m²)",
        frequency: "~350 events per 11-year cycle",
        bullets: {
          skywatchers: "Tracked in extreme-UV solar disk telescopes rather than ground-level night skies.",
          gpsRadio: "Limited sunlit-hemisphere HF blackout lasting tens of minutes across daylight longitudes.",
          satellitesAviation: "Transoceanic daylight flights transition HF voice coordination onto satellite datalink backups.",
          power: "No direct effect on electrical transmission infrastructure.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radio Blackout",
        threshold: "X1 (10⁻⁴ W/m²)",
        frequency: "~175 events per 11-year cycle",
        bullets: {
          skywatchers: "Often signals an unstable magnetic active region capable of launching an Earth-directed CME days later.",
          gpsRadio: "Wide sunlit-side HF radio blackout lasting roughly one hour with low-frequency navigation fades.",
          satellitesAviation: "Air-traffic dispatch centers lose primary sunlit HF channels and reroute oceanic radio relays.",
          power: "No direct grid impact unless followed 24–72 hours later by an associated CME impact.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radio Blackout",
        threshold: "X10 (10⁻³ W/m²)",
        frequency: "~8 events per 11-year cycle",
        bullets: {
          skywatchers: "Major solar flare eruption visible in H-alpha amateur solar scopes worldwide.",
          gpsRadio: "1–2 hours of wide daylight HF blackout plus measurable sunlit GNSS phase scintillation.",
          satellitesAviation: "Extended commercial airline HF outage across sunlit continents and elevated solar-sensor saturation.",
          power: "No direct effect on electrical power grids.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radio Blackout",
        threshold: "X20+ (≥2×10⁻³ W/m²)",
        frequency: "<1 event per 11-year cycle",
        bullets: {
          skywatchers: "Historic white-light solar flare emission frequently paired with fast halo CMEs.",
          gpsRadio: "Multi-hour total HF radio blackout spanning the entire sunlit Earth hemisphere.",
          satellitesAviation: "Severe oceanic aviation/maritime radio outage with high follow-on SEP and CME hazard likelihood.",
          power: "No direct grid current impact from X-rays alone, though follow-on storm risk rises sharply.",
        },
      },
    },
  },
  S: {
    kind: "S",
    tabLabel: "S · Radiation Storms",
    subtitle: "High-energy solar proton flux (≥10 MeV) spiraling into open polar magnetic field funnels.",
    trackedBy: "SEP v1.2",
    tiers: {
      1: {
        level: 1,
        shortLabel: "Minor",
        name: "Minor Radiation Storm",
        threshold: "10¹ pfu (10 pfu)",
        frequency: "~50 events per 11-year cycle",
        bullets: {
          skywatchers: "Completely absorbed high in the atmosphere; ground observers receive zero additional radiation.",
          gpsRadio: "Subtle localized HF attenuation strictly inside the high-latitude polar cap.",
          satellitesAviation: "Normal ISS crew schedules and commercial polar flight altitudes require no adjustments.",
          power: "No impact on power infrastructure.",
        },
      },
      2: {
        level: 2,
        shortLabel: "Moderate",
        name: "Moderate Radiation Storm",
        threshold: "10² pfu (100 pfu)",
        frequency: "~25 events per 11-year cycle",
        bullets: {
          skywatchers: "Shielded safely at sea level by Earth's dense atmosphere and lower magnetic shielding.",
          gpsRadio: "Mild polar cap HF radio fading along transpolar airways.",
          satellitesAviation: "Occasional single-event memory upsets on spacecraft electronics and minor solar-array wear.",
          power: "No impact on power infrastructure.",
        },
      },
      3: {
        level: 3,
        shortLabel: "Strong",
        name: "Strong Radiation Storm",
        threshold: "10³ pfu (1,000 pfu)",
        frequency: "~10 events per 11-year cycle",
        bullets: {
          skywatchers: "Astronauts postpone extravehicular spacewalks and shelter inside shielded station modules.",
          gpsRadio: "Degraded polar HF propagation and timing noise for high-latitude navigation receivers.",
          satellitesAviation: "Spacecraft star-tracker streaks, frequent memory bit flips, and polar aviation radiation advisories.",
          power: "No impact on power infrastructure.",
        },
      },
      4: {
        level: 4,
        shortLabel: "Severe",
        name: "Severe Radiation Storm",
        threshold: "10⁴ pfu (10,000 pfu)",
        frequency: "~3 events per 11-year cycle",
        bullets: {
          skywatchers: "Crew exposure advisories tighten for high-altitude polar passenger flights.",
          gpsRadio: "Sustained blackout of HF radio communication across both polar caps lasting multiple days.",
          satellitesAviation: "Noticeable solar-cell degradation, star-tracker disruption, and polar flights routed lower in latitude.",
          power: "No impact on power infrastructure.",
        },
      },
      5: {
        level: 5,
        shortLabel: "Extreme",
        name: "Extreme Radiation Storm",
        threshold: "10⁵ pfu (100,000 pfu)",
        frequency: "<1 event per 11-year cycle",
        bullets: {
          skywatchers: "Astronaut storm sheltering required; commercial polar flight corridors remain suspended.",
          gpsRadio: "Complete polar cap HF blackout enduring several days with severe high-latitude signal disruption.",
          satellitesAviation: "Acute risk of permanent satellite sensor loss, solar-array damage, and orbital computer upsets.",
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
  if (kp >= 9) return "G5 Extreme";
  if (kp >= 8) return "G4 Severe";
  if (kp >= 7) return "G3 Strong";
  if (kp >= 6) return "G2 Moderate";
  if (kp >= 5) return "G1 Minor";
  return "G0 Quiet";
}

function ScientificScaleSvg({
  scale,
  level,
  accentHex,
}: {
  scale: ScaleKind;
  level: ScaleLevel;
  accentHex: string;
}) {
  if (scale === "G") {
    // Sunward Magnetopause Bow Compression: 10.2 Re -> 6.0 Re vs Earth center (x=166, y=138)
    // Scale: 1 Re = 12.5px leftward along sunward axis (zero tick label collisions)
    const magnetopauseRe = NOAA_SCALES.G.tiers[level].magnetopauseRe ?? 7.7;
    const cxEarth = 166;
    const pxPerRe = 12.5;
    const bowNoseX = cxEarth - magnetopauseRe * pxPerRe;
    const auroraLat = NOAA_SCALES.G.tiers[level].auroraLat ?? 50;
    const auroraRx = 18 + (70 - auroraLat) * 0.88;
    const auroraCy = 90 + (70 - auroraLat) * 0.42;

    const latMarkers = [
      { lat: 60, y: 101, ty: 88, city: "60° · Iceland / Alaska" },
      { lat: 50, y: 112, ty: 112, city: "50° · N. Europe / Canada" },
      { lat: 40, y: 123, ty: 136, city: "40° · Central US / Med." },
    ];

    const ticks = [
      { re: 10, label: "10 Re", above: true },
      { re: 8, label: "8 Re", above: false },
      { re: 6.6, label: "6.6 GEO", above: true },
      { re: 6, label: "6 Re", above: false },
    ];

    return (
      <svg
        viewBox="0 0 420 280"
        className="w-full select-none"
        role="img"
        aria-label={`Geomagnetic G${level} cross-section showing ${magnetopauseRe} Re standoff and ${auroraLat} degree aurora oval`}
      >
        <defs>
          <radialGradient id="obsEarthG" cx="35%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="65%" stopColor="#0b1426" />
            <stop offset="100%" stopColor="#04070d" />
          </radialGradient>
          <radialGradient id="auroraGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.45" />
            <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Calibration Header inside Instrument Frame */}
        <text x="16" y="22" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
          MAGNETOPAUSE COMPRESSION &amp; AURORAL LATITUDE
        </text>
        <line x1="16" y1="30" x2="404" y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {/* Radial Distance Scale Ticks (Alternating above/below for zero overlap) */}
        <line x1="28" y1="138" x2={cxEarth} y2="138" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        {ticks.map((tick) => {
          const tx = cxEarth - tick.re * pxPerRe;
          return (
            <g key={tick.re}>
              <line x1={tx} y1="133" x2={tx} y2="143" stroke="rgba(148,163,184,0.48)" strokeWidth="1" />
              <text
                x={tx}
                y={tick.above ? "125" : "157"}
                textAnchor="middle"
                fill={tick.re === 6.6 ? "#7dd3fc" : "#64748b"}
                fontSize="8.5"
                fontFamily="monospace"
              >
                {tick.label}
              </text>
            </g>
          );
        })}

        {/* Geostationary Orbit 6.6 Re dashed reference arc */}
        <path
          d={`M ${cxEarth} 55.5 A 82.5 82.5 0 0 0 ${cxEarth - 82.5} 138 A 82.5 82.5 0 0 0 ${cxEarth} 220.5`}
          fill="none"
          stroke="rgba(56,189,248,0.22)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Incoming Solar Wind Flow Lines */}
        {[92, 138, 184].map((wy) => (
          <line
            key={wy}
            x1="12"
            y1={wy}
            x2={Math.max(20, bowNoseX - 9)}
            y2={wy}
            stroke={accentHex}
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.55"
          />
        ))}

        {/* Dynamic Magnetopause Bow Curve compressing inward with G1->G5 */}
        <path
          d={`M 238 44 Q ${bowNoseX - (cxEarth - bowNoseX) * 0.42} 138 238 232`}
          fill="none"
          stroke={accentHex}
          strokeWidth="2.2"
          opacity="0.92"
        />
        <circle cx={bowNoseX} cy="138" r="3" fill={accentHex} />
        <text
          x={bowNoseX}
          y="64"
          textAnchor="middle"
          fill={accentHex}
          fontSize="9.5"
          fontFamily="monospace"
          fontWeight="600"
        >
          {magnetopauseRe.toFixed(1)} Re
        </text>

        {/* Earth Sphere with Latitude Parallels (70, 60, 50, 40 deg) */}
        <circle cx={cxEarth} cy="138" r="44" fill="url(#obsEarthG)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <path d={`M ${cxEarth - 44} 138 L ${cxEarth + 44} 138`} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
        {[
          { deg: "70°", y: 98, rx: 18 },
          { deg: "60°", y: 105, rx: 27 },
          { deg: "50°", y: 113, rx: 34 },
          { deg: "40°", y: 122, rx: 40 },
        ].map((p) => (
          <ellipse
            key={p.deg}
            cx={cxEarth}
            cy={p.y}
            rx={p.rx}
            ry="3"
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="0.8"
          />
        ))}

        {/* Dynamic Glowing Auroral Oval expanding Equatorward */}
        <ellipse cx={cxEarth} cy={auroraCy} rx={auroraRx + 6} ry="12" fill="url(#auroraGlow)" />
        <ellipse
          cx={cxEarth}
          cy={auroraCy}
          rx={auroraRx}
          ry={5.2 + level * 0.85}
          fill="none"
          stroke={accentHex}
          strokeWidth="2.2"
          opacity="0.95"
        />
        <ellipse
          cx={cxEarth}
          cy={276 - auroraCy}
          rx={auroraRx * 0.9}
          ry={4.2 + level * 0.75}
          fill="none"
          stroke="#34d399"
          strokeWidth="1.6"
          opacity="0.7"
        />

        {/* Geographic Latitude Markers + Active Leader Line */}
        {latMarkers.map((m) => {
          const isActive = auroraLat <= m.lat;
          return (
            <g key={m.lat}>
              <line
                x1={cxEarth + 39}
                y1={m.y}
                x2="246"
                y2={m.ty}
                stroke={isActive ? accentHex : "rgba(148,163,184,0.22)"}
                strokeWidth={isActive ? "1.2" : "0.8"}
              />
              <circle
                cx="248"
                cy={m.ty}
                r={isActive ? "2.8" : "2"}
                fill={isActive ? accentHex : "#475569"}
              />
              <text
                x="256"
                y={m.ty + 3}
                fill={isActive ? "#f8fafc" : "#64748b"}
                fontSize="10"
                fontFamily="monospace"
                fontWeight={isActive ? "600" : "400"}
              >
                {m.city}
              </text>
            </g>
          );
        })}

        {/* Bottom Status Footer inside SVG */}
        <line x1="16" y1="248" x2="404" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <text x="16" y="265" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
          ACTIVE OVAL LIMIT: ~{auroraLat}° GEOMAGNETIC LATITUDE
        </text>
        <text x="404" y="265" textAnchor="end" fill={accentHex} fontSize="9.5" fontFamily="monospace" fontWeight="600">
          G{level} / {NOAA_SCALES.G.tiers[level].threshold}
        </text>
      </svg>
    );
  }

  if (scale === "R") {
    // Concentric D-layer ionospheric absorption expanding across sunlit hemisphere
    const ringScales = [0.32, 0.56, 0.82];
    const coveragePct = level * 20;
    const maxRadius = 24 + level * 9.5;
    const blackoutCaptions = [
      "Localized Subsolar HF Fade",
      "Mid-Daylight Coastal Fade (10+ min)",
      "Sunlit Hemisphere Blackout (~1 hr)",
      "Broad Daylight Comms Loss (1–2 hr)",
      "Total Sunlit-Side HF Outage (Multi-Hr)",
    ];

    return (
      <svg
        viewBox="0 0 420 280"
        className="w-full select-none"
        role="img"
        aria-label={`Radio blackout R${level} diagram showing D-layer HF absorption on Earth's sunlit hemisphere`}
      >
        <defs>
          <radialGradient id="subsolarBloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentHex} stopOpacity={0.35 + level * 0.08} />
            <stop offset="65%" stopColor={accentHex} stopOpacity="0.12" />
            <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
          </radialGradient>
          <clipPath id="sunlitHalfClip">
            <rect x="130" y="68" width="64" height="140" />
          </clipPath>
        </defs>

        <text x="16" y="22" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
          DAYSIDE D-LAYER IONOSPHERIC HF ABSORPTION
        </text>
        <line x1="16" y1="30" x2="404" y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {/* Solar X-Ray Source + 1-8 A Wavefronts */}
        <circle cx="40" cy="138" r="14" fill="#fbbf24" opacity="0.92" />
        <circle cx="40" cy="138" r="24" fill="#fbbf24" opacity="0.16" />
        <text x="40" y="176" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">
          X-RAY 1–8Å
        </text>
        {[114, 138, 162].map((ry) => (
          <line
            key={ry}
            x1="68"
            y1={ry}
            x2="134"
            y2={ry}
            stroke="#fde047"
            strokeWidth={1 + level * 0.25}
            strokeDasharray="4 3"
            opacity="0.72"
          />
        ))}

        {/* Earth Terminator Disk (Day Left / Night Right) */}
        <circle cx="194" cy="138" r="64" fill="#070a12" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        {/* Sunlit Hemisphere Fill */}
        <path
          d="M 194 74 A 64 64 0 0 0 194 202 Z"
          fill="#10243d"
          opacity="0.85"
        />
        {/* Crisp Terminator Meridian Line */}
        <line x1="194" y1="74" x2="194" y2="202" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="3 3" />

        {/* Concentric Ionospheric HF Blackout Rings clipped to Sunlit Hemisphere */}
        <g clipPath="url(#sunlitHalfClip)">
          <circle cx="152" cy="138" r={maxRadius * 1.15} fill="url(#subsolarBloom)" />
          {ringScales.map((frac, idx) => (
            <circle
              key={frac}
              cx="152"
              cy="138"
              r={maxRadius * frac}
              fill="none"
              stroke={accentHex}
              strokeWidth={1.6 - idx * 0.25}
              opacity={0.9 - idx * 0.22}
              strokeDasharray={idx === 2 ? "4 3" : undefined}
            />
          ))}
        </g>

        <text x="158" y="64" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
          DAYSIDE
        </text>
        <text x="230" y="64" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
          NIGHTSIDE
        </text>

        {/* Right Annotation Callouts */}
        <line x1="158" y1="138" x2="282" y2="112" stroke={accentHex} strokeWidth="1" opacity="0.75" />
        <circle cx="158" cy="138" r="2.8" fill={accentHex} />
        <text x="288" y="109" fill="#f8fafc" fontSize="10" fontFamily="monospace" fontWeight="600">
          D-Layer Absorption
        </text>
        <text x="288" y="124" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
          {coveragePct}% sunlit footprint
        </text>

        <line x1="194" y1="176" x2="282" y2="176" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
        <text x="288" y="173" fill="#cbd5e1" fontSize="10" fontFamily="monospace">
          HF Band: 3–30 MHz
        </text>
        <text x="288" y="188" fill="#64748b" fontSize="9.5" fontFamily="monospace">
          8 min light-speed onset
        </text>

        <line x1="16" y1="248" x2="404" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <text x="16" y="265" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
          {blackoutCaptions[level - 1].toUpperCase()}
        </text>
        <text x="404" y="265" textAnchor="end" fill={accentHex} fontSize="9.5" fontFamily="monospace" fontWeight="600">
          R{level} / {NOAA_SCALES.R.tiers[level].threshold}
        </text>
      </svg>
    );
  }

  // S-Scale: Polar-Cap Funnel Cross-Section + Logarithmic 10^1 -> 10^5 pfu Meter
  const meterTopY = 66;
  const meterBottomY = 216;
  const stepFraction = (5 - level) / 4; // level 5 -> top (y=66), level 1 -> bottom (y=216)
  const pointerY = meterTopY + stepFraction * (meterBottomY - meterTopY);

  return (
    <svg
      viewBox="0 0 420 280"
      className="w-full select-none"
      role="img"
      aria-label={`Solar radiation storm S${level} polar cap funnel and logarithmic 10^${level} pfu meter`}
    >
      <defs>
        <radialGradient id="polarFunnel" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accentHex} stopOpacity={0.35 + level * 0.1} />
          <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
        </radialGradient>
      </defs>

      <text x="16" y="22" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
        POLAR CAP PROTON FUNNEL &amp; ≥10 MEV FLUX SCALE
      </text>
      <line x1="16" y1="30" x2="404" y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

      {/* Closed Inner Van Allen / Equatorial Dipole Loops (Shielded Low Latitudes) */}
      <ellipse cx="142" cy="140" rx="76" ry="38" fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="1.1" />
      <ellipse cx="142" cy="140" rx="56" ry="26" fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1.1" />

      {/* Open Polar Field Lines Funneling Protons to Both Polar Caps */}
      <path d="M 122 104 Q 98 76 62 56" fill="none" stroke={accentHex} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />
      <path d="M 162 104 Q 184 76 218 56" fill="none" stroke={accentHex} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />
      <path d="M 122 176 Q 98 204 62 224" fill="none" stroke={accentHex} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />
      <path d="M 162 176 Q 184 204 218 224" fill="none" stroke={accentHex} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />

      {/* Glowing North & South Polar Cap Entry Zones */}
      <ellipse cx="142" cy="96" rx={14 + level * 3.5} ry={9 + level * 1.4} fill="url(#polarFunnel)" />
      <ellipse cx="142" cy="184" rx={14 + level * 3.5} ry={9 + level * 1.4} fill="url(#polarFunnel)" />

      {/* Earth Sphere */}
      <circle cx="142" cy="140" r="36" fill="#0b1426" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
      {/* Polar Cap Arcs */}
      <ellipse cx="142" cy="108" rx="18" ry="4" fill="none" stroke={accentHex} strokeWidth="1.8" />
      <ellipse cx="142" cy="172" rx="18" ry="4" fill="none" stroke={accentHex} strokeWidth="1.8" />

      {/* Altitude & Regime Reference Markers */}
      <circle cx="218" cy="140" r="3.5" fill="#7dd3fc" />
      <text x="228" y="138" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
        GEO Satellites
      </text>
      <text x="228" y="150" fill="#64748b" fontSize="8.5" fontFamily="monospace">
        35,786 km (Unshielded)
      </text>

      <text x="28" y="102" fill="#94a3b8" fontSize="9" fontFamily="monospace">
        LEO / ISS ~400 km
      </text>
      <text x="142" y="64" textAnchor="middle" fill={accentHex} fontSize="9" fontFamily="monospace" fontWeight="600">
        Polar Aviation · 35,000 ft
      </text>

      {/* Right-Hand Logarithmic 10^1 -> 10^5 pfu Gauge */}
      <line x1="340" y1={meterTopY} x2="340" y2={meterBottomY} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      {[5, 4, 3, 2, 1].map((exp) => {
        const y = meterTopY + ((5 - exp) / 4) * (meterBottomY - meterTopY);
        const activeTick = level === exp;
        return (
          <g key={exp}>
            <line
              x1="334"
              y1={y}
              x2="346"
              y2={y}
              stroke={activeTick ? accentHex : "rgba(148,163,184,0.45)"}
              strokeWidth={activeTick ? "2" : "1"}
            />
            <text
              x="354"
              y={y + 3}
              fill={activeTick ? "#ffffff" : "#64748b"}
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight={activeTick ? "700" : "400"}
            >
              10^{exp} (S{exp})
            </text>
          </g>
        );
      })}
      {/* Active Flux Needle */}
      <polygon points={`322,${pointerY - 4} 332,${pointerY} 322,${pointerY + 4}`} fill={accentHex} />

      <line x1="16" y1="248" x2="404" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <text x="16" y="265" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
        OPEN POLAR CAP FLUX ENTRY (PARKER SPIRAL)
      </text>
      <text x="404" y="265" textAnchor="end" fill={accentHex} fontSize="9.5" fontFamily="monospace" fontWeight="600">
        S{level} / {NOAA_SCALES.S.tiers[level].threshold}
      </text>
    </svg>
  );
}

export default function NoaaScalesExplorer() {
  const [scale, setScale] = useState<ScaleKind>("G");
  const [level, setLevel] = useState<ScaleLevel>(3);
  const [live, setLive] = useState<LiveScaleSummary>({
    reachable: false,
    gText: "G0 Quiet",
    rText: "R0 Quiet",
    sText: "S0 Quiet",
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
        let gText = "G0 Quiet";
        let rText = "R0 Quiet";
        let sText = "S0 Quiet";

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
          rText = xProb >= 0.15 ? "R3 Watch" : mProb >= 0.45 ? "R1 Watch" : "R0 Quiet";
        }
        if (sRes.status === "fulfilled" && sRes.value.ok) {
          ok = true;
          const sj = (await sRes.value.json()) as SepData;
          sText = `${sj.current_s_scale || "S0"} ${sj.current_s_scale && sj.current_s_scale !== "S0" ? "Active" : "Quiet"}`;
        }

        if (mounted && ok) {
          setLive({ reachable: true, gText, rText, sText });
        }
      } catch {
        // Offline fallback stays graceful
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

  const domainRows = [
    { label: "Skywatchers & Auroras", copy: tier.bullets.skywatchers },
    { label: "GPS & Radio", copy: tier.bullets.gpsRadio },
    { label: "Satellites & Aviation", copy: tier.bullets.satellitesAviation },
    { label: "Power Infrastructure", copy: tier.bullets.power },
  ];

  return (
    <section className="border-t border-white/10 py-20 sm:py-24">
      {/* Editorial Instrument Header */}
      <div className="flex flex-col justify-between gap-4 pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400 uppercase">
            Operational Hazard Scales
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How Space Weather Is Measured
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            NOAA standard G, R, and S scales quantify storm intensity, radio attenuation, and solar proton flux from level 1 (Minor) through 5 (Extreme).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
          <span className={live.reachable ? "text-emerald-300" : "text-slate-500"}>
            {live.reachable ? "Live Now" : "Live Standby"}
          </span>
          <span className="text-slate-600">·</span>
          <span>{live.gText}</span>
          <span className="text-slate-600">·</span>
          <span>{live.rText}</span>
          <span className="text-slate-600">·</span>
          <span>{live.sText}</span>
        </div>
      </div>

      {/* Hairline Controls Row: Underline Scale Tabs Left + Sharp 1..5 Segmented Selector Right */}
      <div className="flex flex-col justify-between gap-4 border-y border-white/10 lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="NOAA space weather scale categories"
          className="flex flex-wrap items-center gap-6 sm:gap-8"
        >
          {(["G", "R", "S"] as ScaleKind[]).map((k) => {
            const active = scale === k;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScale(k)}
                className={`cursor-pointer border-b-2 py-3.5 text-xs font-medium tracking-wide transition ${
                  active
                    ? "border-amber-400 text-white"
                    : "border-transparent text-slate-400 hover:text-slate-100"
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
          className="inline-flex flex-wrap divide-x divide-white/10 border border-white/15 bg-[#07090F] lg:my-2"
        >
          {([1, 2, 3, 4, 5] as ScaleLevel[]).map((lvl) => {
            const active = level === lvl;
            const short = catalog.tiers[lvl].shortLabel;
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={active}
                onClick={() => setLevel(lvl)}
                className={`cursor-pointer px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                  active
                    ? SCALE_ACCENTS[lvl].activeStep
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-white"
                }`}
              >
                {lvl} {short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Asymmetric 2-Column Instrument Body */}
      <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left 5 Cols: Custom Scientific Observatory SVG Diagram */}
        <div className="border border-white/10 bg-[#07090F] p-4 sm:p-5 lg:col-span-5">
          <ScientificScaleSvg
            scale={scale}
            level={level}
            accentHex={accent.hex}
          />
        </div>

        {/* Right 7 Cols: Precision Impact Ledger */}
        <div className="lg:col-span-7">
          {/* Top Metric & Razor-Thin 5-Segment Intensity Meter */}
          <div className="border-b border-white/10 pb-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-semibold tracking-tight text-white">
                <span className={`font-mono ${accent.text}`}>
                  {scale}
                  {level}
                </span>{" "}
                — {tier.name}
              </h3>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {catalog.trackedBy}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-400 tabular-nums">
              <span>
                Threshold:{" "}
                <strong className="font-medium text-slate-100">
                  {tier.threshold}
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                Frequency:{" "}
                <strong className="font-medium text-slate-100">
                  {tier.frequency}
                </strong>
              </span>
            </div>

            {/* Razor-thin 5-segment intensity meter */}
            <div className="mt-4 grid grid-cols-5 gap-1.5" aria-hidden="true">
              {([1, 2, 3, 4, 5] as ScaleLevel[]).map((seg) => (
                <div
                  key={seg}
                  className={`h-[3px] transition-colors ${
                    seg <= level ? accent.bar : "bg-white/10"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 4 Hairline-Separated Real-World Domains */}
          <div className="divide-y divide-white/10 border-b border-white/10">
            {domainRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-6"
              >
                <div className="w-44 shrink-0 font-mono text-xs text-slate-400">
                  {row.label}
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {row.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
