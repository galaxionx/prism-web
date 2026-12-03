"use client";

import { useEffect, useState } from "react";
import { Radio, Shield, Sun, Zap } from "lucide-react";
import { API_BASE } from "@/lib/siteConfig";
import type { FlareData, ForecastData, SepData } from "@/types";

type ScaleKind = "G" | "R" | "S";
type ScaleLevel = 1 | 2 | 3 | 4 | 5;

interface ScaleTierSpec {
  level: ScaleLevel;
  name: string;
  threshold: string;
  frequency: string;
  visualHeadline: string;
  auroraLat?: number;
  bullets: {
    everyday: string;
    gpsRadio: string;
    satellitesAviation: string;
    grids: string;
  };
}

interface ScaleCatalog {
  kind: ScaleKind;
  tabLabel: string;
  subtitle: string;
  trackedBy: string;
  tiers: Record<ScaleLevel, ScaleTierSpec>;
}

const SCALE_COLORS: Record<
  ScaleLevel,
  {
    badge: string;
    bar: string;
    accentHex: string;
    activeBtn: string;
  }
> = {
  1: {
    badge: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
    bar: "bg-emerald-400",
    accentHex: "#34d399",
    activeBtn: "border-emerald-400/60 bg-emerald-500/20 text-emerald-100",
  },
  2: {
    badge: "border-sky-400/45 bg-sky-500/15 text-sky-200",
    bar: "bg-sky-400",
    accentHex: "#38bdf8",
    activeBtn: "border-sky-400/60 bg-sky-500/20 text-sky-100",
  },
  3: {
    badge: "border-amber-400/50 bg-amber-500/18 text-amber-200",
    bar: "bg-amber-400",
    accentHex: "#fbbf24",
    activeBtn: "border-amber-400/65 bg-amber-500/22 text-amber-100",
  },
  4: {
    badge: "border-orange-400/55 bg-orange-500/20 text-orange-200",
    bar: "bg-orange-400",
    accentHex: "#fb923c",
    activeBtn: "border-orange-400/65 bg-orange-500/22 text-orange-100",
  },
  5: {
    badge: "border-rose-400/60 bg-rose-500/22 text-rose-200",
    bar: "bg-rose-500",
    accentHex: "#f43f5e",
    activeBtn: "border-rose-400/70 bg-rose-500/25 text-rose-100",
  },
};

const NOAA_SCALES: Record<ScaleKind, ScaleCatalog> = {
  G: {
    kind: "G",
    tabLabel: "G-Scale · Geomagnetic (Kp)",
    subtitle: "Shaking of Earth's magnetic field driven by CMEs & fast solar wind.",
    trackedBy: "Kp v2.1 (+3h/+6h) & CME v1.2 (24–72h)",
    tiers: {
      1: {
        level: 1,
        name: "Minor Geomagnetic Storm",
        threshold: "Kp = 5",
        frequency: "~1,700 days / 11-yr cycle (~900 storms)",
        visualHeadline: "Aurora visible near ~60° geomagnetic latitude (Iceland, N. Norway, Alaska)",
        auroraLat: 60,
        bullets: {
          everyday: "Subtle green auroras shimmer in the far north under dark clear skies.",
          gpsRadio: "High-precision GPS users near poles may see tiny centimeter drift.",
          satellitesAviation: "Migratory animals notice slight magnetic shifts; minor orbit drag bump.",
          grids: "Weak power-grid current fluctuations are possible in northern latitudes.",
        },
      },
      2: {
        level: 2,
        name: "Moderate Geomagnetic Storm",
        threshold: "Kp = 6",
        frequency: "~600 days / 11-yr cycle (~360 storms)",
        visualHeadline: "Aurora pushes south to ~55° (Scotland, Southern Scandinavia, N. US border)",
        auroraLat: 55,
        bullets: {
          everyday: "Bright overhead green & pink auroral pillars reach northern-tier regions.",
          gpsRadio: "High-latitude HF radio propagation begins to fade or flutter.",
          satellitesAviation: "Ground operators may adjust satellite attitude control after long storms.",
          grids: "High-latitude power transformers experience minor heating alerts.",
        },
      },
      3: {
        level: 3,
        name: "Strong Geomagnetic Storm",
        threshold: "Kp = 7",
        frequency: "~200 days / 11-yr cycle (~130 storms)",
        visualHeadline: "Aurora descends to ~50° (Northern Europe, New York, Washington, Seattle)",
        auroraLat: 50,
        bullets: {
          everyday: "Vivid auroras become visible to millions at mid-northern latitudes.",
          gpsRadio: "Intermittent single-frequency GPS dropouts and low-frequency navigation glitches.",
          satellitesAviation: "Increased atmospheric drag requires orbit corrections on LEO satellites.",
          grids: "Voltage corrections may be needed on regional high-voltage grid lines.",
        },
      },
      4: {
        level: 4,
        name: "Severe Geomagnetic Storm",
        threshold: "Kp = 8 to 8+",
        frequency: "~100 days / 11-yr cycle (~60 storms)",
        visualHeadline: "Aurora expands deep to ~45° (France, Northern US, Northern Japan)",
        auroraLat: 45,
        bullets: {
          everyday: "Rare crimson & violet curtains appear overhead far from polar regions.",
          gpsRadio: "Satellite navigation degraded for hours; HF radio sporadic over wide areas.",
          satellitesAviation: "Heavy spacecraft surface charging risk & polar aviation communication reroutes.",
          grids: "Widespread voltage control alarms; protective relays may trip on key lines.",
        },
      },
      5: {
        level: 5,
        name: "Extreme Geomagnetic Storm",
        threshold: "Kp = 9",
        frequency: "~4 days / 11-yr cycle (~4 storms)",
        visualHeadline: "Aurora reaches ~40° or lower (Southern Europe, California, Texas, Northern India skies)",
        auroraLat: 40,
        bullets: {
          everyday: "Historic once-in-a-decade sky glow visible toward low mid-latitudes.",
          gpsRadio: "Satellite navigation signals degraded for days; HF radio blacked out across poles.",
          satellitesAviation: "Major satellite drag, tracking loss, and uplink disruptions in orbit.",
          grids: "Severe geomagnetically induced currents can stress or damage grid transformers.",
        },
      },
    },
  },
  R: {
    kind: "R",
    tabLabel: "R-Scale · Radio Blackouts (Flares)",
    subtitle: "Instant X-ray bursts disrupting high-frequency radio across the sunlit side of Earth.",
    trackedBy: "Flare v4.0.1 (24h M+ & X-Class)",
    tiers: {
      1: {
        level: 1,
        name: "Minor Radio Blackout",
        threshold: "M1 Flare (10⁻⁵ W/m²)",
        frequency: "~2,000 events / 11-yr cycle",
        visualHeadline: "Brief weak HF fading near the subsolar noon point",
        bullets: {
          everyday: "Totally unnoticeable in everyday life; cellular & internet unaffected.",
          gpsRadio: "Weak minor degradation of HF (3–30 MHz) radio on Earth's sunlit side.",
          satellitesAviation: "Brief low-frequency marine/aviation navigation signal fade.",
          grids: "No impact on power grids.",
        },
      },
      2: {
        level: 2,
        name: "Moderate Radio Blackout",
        threshold: "M5 Flare (5×10⁻⁵ W/m²)",
        frequency: "~350 events / 11-yr cycle",
        visualHeadline: "Tens of minutes of sunlit-side HF radio attenuation",
        bullets: {
          everyday: "Invisible to the naked eye; mobile phones & Wi-Fi work normally.",
          gpsRadio: "Limited HF radio contact loss for tens of minutes across sunlit continents.",
          satellitesAviation: "Transoceanic flights on sunlit routes switch to satellite datalink backup.",
          grids: "No impact on power grids.",
        },
      },
      3: {
        level: 3,
        name: "Strong Radio Blackout",
        threshold: "X1 Flare (10⁻⁴ W/m²)",
        frequency: "~175 events / 11-yr cycle",
        visualHeadline: "Wide sunlit-hemisphere HF radio blackout for ~1 hour",
        bullets: {
          everyday: "Often the opening warning sign that an active sunspot may soon launch a CME.",
          gpsRadio: "Hour-long HF radio fadeout on sunlit side; low-frequency navigation fades.",
          satellitesAviation: "Aviation air-traffic HF dispatch must reroute comms over oceans.",
          grids: "No direct grid impact (unless followed days later by a CME storm).",
        },
      },
      4: {
        level: 4,
        name: "Severe Radio Blackout",
        threshold: "X10 Flare (10⁻³ W/m²)",
        frequency: "~8 events / 11-yr cycle",
        visualHeadline: "Full sunlit hemisphere experiences 1–2 hour HF radio outage",
        bullets: {
          everyday: "Major solar flare flash photographed worldwide by space observatories.",
          gpsRadio: "Broad 1–2h HF blackout & sunlit low-frequency navigation errors.",
          satellitesAviation: "Extended airline HF loss across daylight corridors + GNSS phase noise.",
          grids: "No direct grid impact.",
        },
      },
      5: {
        level: 5,
        name: "Extreme Radio Blackout",
        threshold: "X20+ Flare (≥2×10⁻³ W/m²)",
        frequency: "<1 event / 11-yr cycle",
        visualHeadline: "Complete hours-long HF radio blackout across the entire sunlit Earth",
        bullets: {
          everyday: "Rare solar super-flare disrupting global sunlit long-range radio.",
          gpsRadio: "Complete HF blackout for hours on the sunlit side; low-freq navigation outage.",
          satellitesAviation: "Severe aviation/maritime radio blackout; high probability of fast CME & SEP follow-on.",
          grids: "No direct grid impact from X-rays alone.",
        },
      },
    },
  },
  S: {
    kind: "S",
    tabLabel: "S-Scale · Radiation Storms (Protons)",
    subtitle: "High-energy solar protons racing along the Parker Spiral into Earth's polar caps.",
    trackedBy: "SEP v1.2 (+6h/+24h ≥10 MeV pfu)",
    tiers: {
      1: {
        level: 1,
        name: "Minor Radiation Storm",
        threshold: "≥10 pfu (≥10 MeV)",
        frequency: "~50 events / 11-yr cycle",
        visualHeadline: "Light proton shower entering polar magnetic funnels",
        bullets: {
          everyday: "Completely shielded at ground level by Earth's atmosphere.",
          gpsRadio: "Minor HF radio impacts strictly inside polar cap regions.",
          satellitesAviation: "No special crew precautions; normal satellite operations.",
          grids: "No impact on power grids.",
        },
      },
      2: {
        level: 2,
        name: "Moderate Radiation Storm",
        threshold: "≥100 pfu",
        frequency: "~25 events / 11-yr cycle",
        visualHeadline: "Elevated polar cap ionization & small spacecraft noise",
        bullets: {
          everyday: "Protected at Earth's surface; high-altitude polar flights take slightly higher doses.",
          gpsRadio: "Small fading of HF radio through high-latitude polar routes.",
          satellitesAviation: "Occasional single-event upsets in satellite memory; small solar panel wear.",
          grids: "No impact on power grids.",
        },
      },
      3: {
        level: 3,
        name: "Strong Radiation Storm",
        threshold: "≥1,000 pfu",
        frequency: "~10 events / 11-yr cycle",
        visualHeadline: "Strong polar radiation belt flux degrading HF polar aviation",
        bullets: {
          everyday: "Astronauts on ISS avoid EVAs (spacewalks) and use shielded modules.",
          gpsRadio: "Degraded HF radio across poles + navigation errors at high latitudes.",
          satellitesAviation: "Single-event bit flips likely on satellites; star-tracker noise & flight radiation advisories.",
          grids: "No impact on power grids.",
        },
      },
      4: {
        level: 4,
        name: "Severe Radiation Storm",
        threshold: "≥10,000 pfu",
        frequency: "~3 events / 11-yr cycle",
        visualHeadline: "Heavy proton flux saturating polar cap paths & spacecraft sensors",
        bullets: {
          everyday: "High-latitude commercial flights reroute lower in latitude/altitude to reduce dose.",
          gpsRadio: "Near-complete blackout of HF comms across the polar caps for days.",
          satellitesAviation: "Spacecraft solar arrays lose measurable efficiency; memory upsets common.",
          grids: "No direct grid impact.",
        },
      },
      5: {
        level: 5,
        name: "Extreme Radiation Storm",
        threshold: "≥100,000 pfu",
        frequency: "<1 event / 11-yr cycle",
        visualHeadline: "Extreme solar proton barrage across poles & geostationary orbit",
        bullets: {
          everyday: "Astronauts require storm shelter; commercial polar flights completely suspended.",
          gpsRadio: "Total polar HF blackout for several days.",
          satellitesAviation: "Severe risk of permanent satellite electronics damage & complete star-tracker blindness.",
          grids: "No direct grid impact.",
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

function classifyLiveG(kp: number): string {
  if (kp >= 9) return `G5 Extreme (Kp ${kp.toFixed(1)})`;
  if (kp >= 8) return `G4 Severe (Kp ${kp.toFixed(1)})`;
  if (kp >= 7) return `G3 Strong (Kp ${kp.toFixed(1)})`;
  if (kp >= 6) return `G2 Moderate (Kp ${kp.toFixed(1)})`;
  if (kp >= 5) return `G1 Minor (Kp ${kp.toFixed(1)})`;
  if (kp >= 4) return `G0+ Active (Kp ${kp.toFixed(1)})`;
  return `G0 Quiet (Kp ${kp.toFixed(1)})`;
}

function ScaleVisualSvg({
  scale,
  level,
  accentHex,
}: {
  scale: ScaleKind;
  level: ScaleLevel;
  accentHex: string;
}) {
  if (scale === "G") {
    // Magnetopause shield squeeze + equatorward aurora reach arc
    const shieldX = 38 + (level - 1) * 8; // pushes closer to center (Earth at x=120)
    const ovalRadiusY = 14 + level * 6.5;
    return (
      <svg viewBox="0 0 240 140" className="h-36 w-full" aria-hidden="true">
        <defs>
          <radialGradient id="earthG" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        {/* Incoming solar wind arrows */}
        {[38, 70, 102].map((y) => (
          <line
            key={y}
            x1="8"
            y1={y}
            x2={shieldX - 6}
            y2={y}
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="3 3"
            opacity="0.7"
          />
        ))}
        {/* Magnetopause Bow Shock */}
        <path
          d={`M 165 14 Q ${shieldX} 70 165 126`}
          fill="none"
          stroke={accentHex}
          strokeWidth="2.5"
          opacity="0.9"
        />
        {/* Nightside magnetotail */}
        <path
          d="M 120 42 Q 185 38 228 30 M 120 98 Q 185 102 228 110"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.2"
          opacity="0.4"
        />
        {/* Earth */}
        <circle cx="120" cy="70" r="30" fill="url(#earthG)" stroke="#475569" strokeWidth="1" />
        {/* North & South Aurora Oval Expanding Equatorward */}
        <ellipse
          cx="120"
          cy={43 + (level - 1) * 1.4}
          rx={10 + level * 2.8}
          ry={4 + ovalRadiusY * 0.12}
          fill="none"
          stroke="#34d399"
          strokeWidth="2.4"
          opacity="0.95"
        />
        <ellipse
          cx="120"
          cy={97 - (level - 1) * 1.4}
          rx={10 + level * 2.8}
          ry={4 + ovalRadiusY * 0.12}
          fill="none"
          stroke={accentHex}
          strokeWidth="2"
          opacity="0.85"
        />
        <text x="120" y="132" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
          Aurora Reach: ~{NOAA_SCALES.G.tiers[level].auroraLat}° Geomagnetic Lat
        </text>
      </svg>
    );
  }

  if (scale === "R") {
    const spread = 16 + level * 9;
    return (
      <svg viewBox="0 0 240 140" className="h-36 w-full" aria-hidden="true">
        {/* Sun icon on left */}
        <circle cx="24" cy="70" r="14" fill="#fbbf24" opacity="0.9" />
        <circle cx="24" cy="70" r="22" fill="#fbbf24" opacity="0.18" />
        {/* X-ray wave arcs */}
        {[46, 66, 86].map((r, i) => (
          <path
            key={r}
            d={`M ${24 + r * 0.72} ${70 - r * 0.45} A ${r} ${r} 0 0 1 ${24 + r * 0.72} ${70 + r * 0.45}`}
            fill="none"
            stroke="#fde047"
            strokeWidth={1.6 + level * 0.25}
            opacity={0.85 - i * 0.18}
          />
        ))}
        {/* Earth */}
        <circle cx="164" cy="70" r="34" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
        {/* Sunlit half illumination */}
        <path
          d="M 164 36 A 34 34 0 0 0 164 104 Z"
          fill="#38bdf8"
          opacity="0.22"
        />
        {/* D-Region HF Blackout Ionosphere Blanket on Sunlit Half */}
        <ellipse
          cx="143"
          cy="70"
          rx={10 + level * 2.4}
          ry={Math.min(34, spread * 0.56)}
          fill={accentHex}
          opacity={0.22 + level * 0.1}
          stroke={accentHex}
          strokeWidth="1.8"
        />
        <text x="143" y="130" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
          Sunlit Ionosphere Blackout Zone (R{level})
        </text>
      </svg>
    );
  }

  // S-Scale: Parker Spiral Proton Entry into Earth's Open Polar Caps
  return (
    <svg viewBox="0 0 240 140" className="h-36 w-full" aria-hidden="true">
      {/* Curved Parker Spiral trajectory */}
      <path
        d="M 18 82 Q 82 114 148 56 T 165 36"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.8"
        strokeDasharray="4 3"
        opacity="0.8"
      />
      <path
        d="M 18 82 Q 82 114 148 84 T 165 104"
        fill="none"
        stroke="#a855f7"
        strokeWidth="1.8"
        strokeDasharray="4 3"
        opacity="0.8"
      />
      <circle cx="18" cy="82" r="10" fill="#f97316" opacity="0.85" />
      {/* Earth */}
      <circle cx="166" cy="70" r="30" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
      {/* Polar Cap Radiation Funnels */}
      <ellipse
        cx="166"
        cy="39"
        rx={12 + level * 3.5}
        ry={5 + level * 1.4}
        fill={accentHex}
        opacity={0.3 + level * 0.11}
        stroke={accentHex}
        strokeWidth="1.8"
      />
      <ellipse
        cx="166"
        cy="101"
        rx={12 + level * 3.5}
        ry={5 + level * 1.4}
        fill={accentHex}
        opacity={0.3 + level * 0.11}
        stroke={accentHex}
        strokeWidth="1.8"
      />
      {/* Proton dots along spiral */}
      {[0.25, 0.45, 0.65, 0.85].map((u, idx) => (
        <circle
          key={u}
          cx={28 + u * 124}
          cy={94 - Math.sin(u * Math.PI) * 12 + (idx % 2 === 0 ? -4 : 4)}
          r={1.6 + level * 0.35}
          fill="#67e8f9"
        />
      ))}
      <text x="145" y="132" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
        Polar Cap Proton Flux Funnel (S{level})
      </text>
    </svg>
  );
}

export default function NoaaScalesExplorer() {
  const [scale, setScale] = useState<ScaleKind>("G");
  const [level, setLevel] = useState<ScaleLevel>(3);
  const [live, setLive] = useState<LiveScaleSummary>({
    reachable: false,
    gLabel: "G0 Quiet (Standby)",
    rLabel: "R0 Quiet (Standby)",
    sLabel: "S0 Quiet (Standby)",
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
        let gLabel = "G0 Quiet";
        let rLabel = "R0 Quiet";
        let sLabel = "S0 Quiet";

        if (fRes.status === "fulfilled" && fRes.value.ok) {
          ok = true;
          const fj = (await fRes.value.json()) as ForecastData;
          const kpMax = Math.max(fj.kp_3h ?? 0, fj.kp_6h ?? 0);
          gLabel = classifyLiveG(kpMax);
        }
        if (flRes.status === "fulfilled" && flRes.value.ok) {
          ok = true;
          const fl = (await flRes.value.json()) as FlareData;
          const probPct = ((fl.flare_probability ?? 0) * 100).toFixed(1);
          const xProb = fl.x_prob_24h ?? 0;
          rLabel =
            xProb >= 0.15
              ? `R3 Watch (${(xProb * 100).toFixed(0)}% X)`
              : (fl.flare_probability ?? 0) >= 0.45
                ? `R1–R2 Watch (${probPct}% M+)`
                : `R0 Quiet (${probPct}% M+)`;
        }
        if (sRes.status === "fulfilled" && sRes.value.ok) {
          ok = true;
          const sj = (await sRes.value.json()) as SepData;
          const sTier = sj.current_s_scale || "S0";
          const pfu = sj.p10_current_pfu != null ? `${sj.p10_current_pfu.toFixed(2)} pfu` : "nominal";
          sLabel = `${sTier} (${pfu})`;
        }

        if (mounted && ok) {
          setLive({ reachable: true, gLabel, rLabel, sLabel });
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
  const palette = SCALE_COLORS[level];

  return (
    <div className="ops-panel rounded-3xl p-6 sm:p-8">
      {/* Header + Live PRISM Status Pill */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-sky-300">
            Interactive Severity Guide
          </p>
          <h2 className="mt-0.5 text-xl font-bold text-white sm:text-2xl">
            NOAA Space Weather Scales (G, R &amp; S)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Select a hazard scale and click levels 1–5 to see exact physical thresholds and real-world impacts.
          </p>
        </div>

        <div className="ops-inset flex flex-wrap items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              live.reachable ? "text-emerald-300" : "text-slate-400"
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>{live.reachable ? "Live Right Now:" : "Live Standby:"}</span>
          </span>
          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-slate-200">
            {live.gLabel}
          </span>
          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-amber-200">
            {live.rLabel}
          </span>
          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-sky-200">
            {live.sLabel}
          </span>
        </div>
      </div>

      {/* 3 Scale Tabs */}
      <div
        role="tablist"
        aria-label="NOAA space weather hazard categories"
        className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
      >
        {(["G", "R", "S"] as ScaleKind[]).map((k) => {
          const item = NOAA_SCALES[k];
          const active = scale === k;
          const Icon = k === "G" ? Shield : k === "R" ? Sun : Zap;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setScale(k)}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? "border-amber-400/55 bg-slate-900/95 ring-1 ring-amber-400/25"
                  : "border-slate-800/80 bg-slate-950/60 hover:border-slate-700"
              }`}
            >
              <span className="ops-inset flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-amber-300">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">{item.tabLabel}</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  {item.trackedBy}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Clickable Severity Selector 1 -> 5 */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-300">{catalog.subtitle}</p>
        <div
          role="group"
          aria-label="Severity levels 1 to 5"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          {([1, 2, 3, 4, 5] as ScaleLevel[]).map((lvl) => {
            const active = level === lvl;
            const labels = ["Minor", "Moderate", "Strong", "Severe", "Extreme"];
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={active}
                onClick={() => setLevel(lvl)}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? SCALE_COLORS[lvl].activeBtn
                    : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-white"
                }`}
              >
                {scale}
                {lvl} · {labels[lvl - 1]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Split: Physical Metric + SVG Impact Visual + Real-Life Bullets */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ops-inset flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold ${palette.badge}`}
              >
                {scale}
                {level} · {tier.name}
              </span>
              <span className="font-mono text-xs font-semibold text-white tabular-nums">
                {tier.threshold}
              </span>
            </div>

            {/* Intensity Progress Bar */}
            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${palette.bar}`}
                style={{ width: `${level * 20}%` }}
              />
            </div>

            <div className="mt-2 flex justify-between text-[10px] text-slate-400 tabular-nums">
              <span>Cycle Frequency: {tier.frequency}</span>
            </div>
          </div>

          <div className="my-4 rounded-xl border border-slate-800/80 bg-[#02050d]/85 p-3">
            <ScaleVisualSvg
              scale={scale}
              level={level}
              accentHex={palette.accentHex}
            />
          </div>

          <p className="text-xs font-medium text-slate-200">
            {tier.visualHeadline}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7">
          {[
            { label: "Everyday / Skywatchers", text: tier.bullets.everyday },
            { label: "GPS & Radio", text: tier.bullets.gpsRadio },
            {
              label: "Satellites & Aviation",
              text: tier.bullets.satellitesAviation,
            },
            { label: "Power Grids", text: tier.bullets.grids },
          ].map((b) => (
            <div
              key={b.label}
              className="ops-inset flex flex-col justify-between rounded-2xl p-4"
            >
              <div className="text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                {b.label}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {b.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
