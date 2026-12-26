"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  Satellite,
  Telescope,
} from "lucide-react";
import TeamPortrait from "@/components/TeamPortrait";
import { CONTACT_EMAIL } from "@/lib/siteConfig";
import { fetchApiStatus, resolveKpVersionLabel } from "@/lib/api";

type MissionId = "prism" | "tectra" | "amarsat" | "astroally";

type MissionLink = {
  label: string;
  href: string;
  external?: boolean;
};

type MissionKpi = {
  value: string;
  label: string;
};

type TechnicalSpec = {
  title: string;
  points: string[];
};

type MissionBenchmark = {
  label: string;
  value: string;
  note: string;
};

type MissionSpec = {
  id: MissionId;
  code: string;
  fullName: string;
  tagline?: string;
  shortDomain: string;
  status: string;
  corridor: string;
  overview: string;
  logo?: {
    src: string;
    alt: string;
    fallbackText: string;
    tone: "amber" | "sky" | "purple";
    bgClass: string;
    imgClassName: string;
  };
  iconType?: "satellite" | "telescope";
  pillClass: string;
  activeTabClass: string;
  dotClass: string;
  headlineMetrics: MissionKpi[];
  highlights: string[];
  links: MissionLink[];
  technicalColumns?: [TechnicalSpec, TechnicalSpec];
  benchmarks?: MissionBenchmark[];
  tags?: string[];
};

const MISSIONS: MissionSpec[] = [
  {
    id: "prism",
    code: "PRISM",
    fullName: "PRISM — Predictive Risk & Intelligence for Space Monitoring",
    tagline:
      "Real-time 4-engine space weather console covering Solar Flares (R), Radiation Storms (S), CME Arrivals, and Geomagnetic Kp (G).",
    shortDomain: "Heliophysics & AI",
    status: "Operational",
    corridor: "Sun–L1–Earth · NOAA RTSW, SDO, GOES & NASA DONKI",
    overview:
      "PRISM unifies four specialized forecasting engines—Kp v3.2 (1h Hp60, 3h and 6h ordinal CRPS geomagnetic ensemble with sharp CME gates and conformal P10–P90 bands), Flare v4.0.1 (24h M+ and X-class GOES-XRS + SDO Vision hybrid), SEP v1.2 (6h and 24h zero-Keras proton radiation engine), and CME v1.2 (24–72h ElEvo-DBM + LightGBM arrival and storm engine)—running on a $0 monthly split-compute architecture (Vercel + Render <150 MB API-only + 7 GB GitHub Actions ML worker).",
    logo: {
      src: "/prism-logo.png",
      alt: "PRISM Space Weather Logo",
      fallbackText: "PR",
      tone: "amber",
      bgClass: "bg-[#111318] border border-amber-400/35",
      imgClassName: "h-full w-full object-contain p-1.5",
    },
    pillClass: "border-amber-400/35 bg-amber-500/10 text-amber-200",
    activeTabClass:
      "border-amber-400/60 bg-[#111318] ring-1 ring-amber-400/25",
    dotClass: "bg-amber-400",
    headlineMetrics: [
      { value: "0.517 Kp", label: "Kp v3.2 · 1h Hp60 MAE" },
      { value: "0.8436", label: "Flare v4.0.1 · 24h AUC" },
      { value: "0.9838", label: "SEP v1.2 · 6h S1+ AUC" },
      { value: "10.74h", label: "CME v1.2 · Tier-2 ETA" },
    ],
    highlights: [
      "Kp v3.2 (1h, 3h & 6h): 52 L1 physics + 8 sharp pre-L1 CME features; causal TCN-Attention Ordinal CRPS + LightGBM scoring 0.517 (1h), 0.598 (3h), and 0.734 (6h) MAE.",
      "Flare v4.0.1 & SEP v1.2: 24h M+ and X-class GOES-XRS + SDO Vision hybrid (0.8436 ROC-AUC) paired with zero-Keras S-scale proton scoring (0.9838 & 0.9249 ROC-AUC).",
      "CME v1.2 (634 KB zero-Keras): ElEvo-DBM + LightGBM arrival engine scoring 0.9742 impact AUC, 10.74h Tier-2 ETA MAE & 1.41 Kp MAE—outperforming NASA WSA-ENLIL baselines.",
    ],
    links: [
      { label: "Open Live Console", href: "/dashboard" },
      { label: "Explore Science & 3D Lab", href: "/science" },
    ],
    technicalColumns: [
      {
        title: "4-Engine Multi-Threat Suite",
        points: [
          "Kp v3.2: 52 L1 physics + 3D IMF DM + BMR ODEs + 8 sharp CME features at +1h, +3h, and +6h (0.517 / 0.598 / 0.734 MAE, P10–P90).",
          "Flare v4.0.1: Monotonic GOES-XRS dynamics + flux-gated SDO Vision v3 hybrid (0.8436 M+ ROC-AUC).",
          "SEP v1.2: Zero-Keras LightGBM proton storm engine at +6h and +24h horizons (0.9838 & 0.9249 ROC-AUC).",
          "CME v1.2: 634 KB zero-Keras ElEvo-DBM + ML arrival engine (0.9742 impact AUC, 10.74h ETA MAE, 1.41 Kp MAE).",
        ],
      },
      {
        title: "$0 Monthly Split-Compute Stack",
        points: [
          "Vercel Next.js frontend paired with an ultra-lean Render FastAPI runtime (<150 MB RAM API-only mode).",
          "Offloads 7 GB TensorFlow and Keras SDO computer-vision inference cleanly to scheduled GitHub Actions ML workers.",
          "Runs LightGBM-based CME v1.2 and SEP v1.2 zero-Keras scoring directly across real-time NOAA and NASA DONKI streams.",
        ],
      },
    ],
    benchmarks: [
      {
        label: "CME v1.2 vs NASA ENLIL",
        value: "10.74h · 1.41 Kp",
        note: "0.9742 impact AUC; Tier-2 ETA 10.74h MAE (vs 10.90h ENLIL) and 1.41 Kp MAE (vs 1.62 ENLIL) in 634 KB.",
      },
      {
        label: "Flare v4.0.1 & SEP v1.2",
        value: "0.8436 · 0.9838",
        note: "24h M+ and X-class GOES+SDO ROC-AUC (0.8436) and 6h & 24h S-scale proton AUC (0.9838 & 0.9249).",
      },
      {
        label: "Kp v3.2 & Split-Compute",
        value: "0.517 / 0.598 · $0 monthly",
        note: "Blind 2024–2026 holdout: +1h Hp60 0.517 (G1 AUC 0.975), +3h Kp 0.598, +6h Kp 0.734 across Vercel, Render (<150 MB), and GitHub Actions (7 GB).",
      },
    ],
    tags: [
      "Kp v3.2 Ordinal CRPS",
      "Flare v4.0.1",
      "SEP v1.2 (Zero-Keras)",
      "CME v1.2 ElEvo-DBM",
      "<150 MB API-Only",
      "Three.js & WebGL",
    ],
  },
  {
    id: "tectra",
    code: "TECTRA",
    fullName: "TECTRA — Tectonic Temporal Risk Analysis",
    tagline: '"Seeing through the crust. Dancing with the SARs."',
    shortDomain: "Earth SAR · Space Apps '26",
    status: "Flagship R&D",
    corridor: "Kopili Fault Zone · 25.75°N, 92.25°E (Zone V)",
    overview:
      "Built for NASA Space Apps Challenge 2026, TECTRA monitors pre-seismic crustal strain across Northeast India's dense canopies and heavy monsoons by fusing NISAR L-band radar, Sentinel-1 C-band audits, SRTM topography, and a 16-station GNSS mesh inside a 4-model Bayesian consensus engine.",
    logo: {
      src: "/team/tectra-logo.png",
      alt: "TECTRA Seismic Neural Observatory Emblem",
      fallbackText: "TC",
      tone: "purple",
      bgClass: "bg-black border border-rose-500/40",
      imgClassName: "h-full w-full object-contain p-1",
    },
    pillClass: "border-rose-400/40 bg-rose-500/10 text-rose-200",
    activeTabClass:
      "border-rose-400/65 bg-[#111318] ring-1 ring-rose-400/25",
    dotClass: "bg-rose-400",
    headlineMetrics: [
      { value: "24.0 cm & 5.55 cm", label: "NISAR L + Sentinel-1 C" },
      { value: "16 GNSS", label: "Continuous Ground Mesh" },
      { value: "4 Models", label: "ONNX Bayesian Arbiter" },
    ],
    highlights: [
      "Canopy-penetrating NISAR L-band GUNW (1.25 GHz, γ > 0.78) paired with Sentinel-1 surface audits.",
      "Bayesian Softmax consensus vetoes heavy monsoon water-vapor delays instead of triggering false alarms.",
      "Validated on the April 2021 Assam M6.0 replay (78.4% → 99.8% CRITICAL) with an interactive 3D globe.",
    ],
    links: [
      {
        label: "Launch Observatory",
        href: "https://tectra-observatory.vercel.app",
        external: true,
      },
      {
        label: "View Repository",
        href: "https://github.com/galaxionx/tectra-observatory",
        external: true,
      },
    ],
    technicalColumns: [
      {
        title: "5-Stage Geophysical Signal Pipeline",
        points: [
          "Streams NASA Earthdata (4 MB chunks) with tifffile.memmap 128×128 BigTIFF extraction.",
          "2D baseband carrier demodulation and 8×8 multilook coherence speckle filtering.",
          "SRTM 30 m DEM OLS regression strips scarp moisture; aligns 24.0 cm / 5.546 cm domains.",
          "Anchored to GSI Kopili Fault (-38° azimuth, 14.8 km depth) & 16 ITRF2014 GNSS nodes.",
        ],
      },
      {
        title: "Chained 4-Model ONNX Consensus",
        points: [
          "nisar_seismic_v5_lband.onnx: Spatial CNN-GNN outputting 5D slip & 1–100 d Time-to-Failure.",
          "sentinel_seismic_v4_cband.onnx: C-band phase fused with 16-node RBF (σ = 15 km) GNSS GNN.",
          "Bi-GRU Sequence Head: Audits T = 3 passes to isolate stationary moisture from fault creep.",
          "Bayesian Meta-Learner: Softmax sensor gating computes live trust weights & false-alarm vetoes.",
        ],
      },
    ],
    benchmarks: [
      {
        label: "Nov 15, 2026 Audit",
        value: "45.32 mm → 3.45%",
        note: "Vetoed 98.3% single-pass L-band moisture spike to 0% trust (NORMAL).",
      },
      {
        label: "Physical Stress Suite",
        value: "91.5 mm → 7.0–8.2%",
        note: "Filtered 91.5 mm rain scarp (SAFE) while flagging 22.01 mm fault creep (99.4%).",
      },
      {
        label: "2021 Assam M6.0 Replay",
        value: "78.4% → 99.8%",
        note: "Resolved 18.40 mm deep slip (~4.2 d lead) & 28.36 mm rupture step as CRITICAL.",
      },
    ],
    tags: [
      "NASA–ISRO NISAR",
      "ESA Sentinel-1",
      "16 GNSS Nodes",
      "PyTorch & ONNX",
      "Three.js + MapLibre",
      "Next.js 16 + Upstash",
    ],
  },
  {
    id: "amarsat",
    code: "AMAR-SAT",
    fullName: "AMAR-SAT — Assessing Methane and Atmospheric Risks Satellite",
    tagline:
      '"Turning an invisible climate threat into high-precision orbital intelligence."',
    shortDomain: "3U CubeSat · GHG",
    status: "3U Concept",
    corridor: "500–550 km SSO · Assam & Meghalaya",
    overview:
      "AMAR-SAT is a 3U CubeSat mission concept designed to bridge broad climate satellites and facility-scale leak detection. Targeting methane's 1.65 µm SWIR absorption signature, it supports both regional Assam & Meghalaya area-flux inventories and pinpoint industrial leak attribution.",
    iconType: "satellite",
    pillClass: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
    activeTabClass:
      "border-emerald-400/60 bg-[#111318] ring-1 ring-emerald-400/25",
    dotClass: "bg-emerald-400",
    headlineMetrics: [
      { value: "3U CubeSat", label: "10 × 10 × 34 cm Bus" },
      { value: "500–550 km", label: "SSO · 97°–98° Incl." },
      { value: "1.65 µm", label: "SWIR CH4 Absorption" },
    ],
    highlights: [
      "Dual scouting scope: regional wetland and paddy area flux plus facility leaks (oil fields, mines, landfills).",
      "Evaluates Hyperspectral SWIR, differential InGaAs photodiodes, and COTS spectrometer-on-a-chip.",
      "1 to 3 day revisit across ~15 orbits daily with dual fail-safe body panels and deployable solar wings.",
    ],
    links: [
      {
        label: "Collaborate on AMAR-SAT",
        href: `mailto:${CONTACT_EMAIL}?subject=AMAR-SAT%20Collaboration`,
        external: true,
      },
    ],
    technicalColumns: [
      {
        title: "SWIR Sensing & Regional Scope",
        points: [
          "Hyperspectral 1.65 µm mapping resolves valve and pipeline leaks from 500 km altitude.",
          "Differential InGaAs on-band and off-band photodiode ratioing & COTS spectrometer trade studies.",
          "Targets Assam & Meghalaya wetlands alongside ONGC fields, mines, and landfills like Boragaon.",
        ],
      },
      {
        title: "Spacecraft Bus & Qualification Plan",
        points: [
          "95 min orbit (60 min sunlit charge, 35 min eclipse); 8–12 min ground contact; 2–6 yr lifespan.",
          "Dual power: 5–7 W peak body-mounted fail-safe panels + 15–20 W deployable solar wings.",
          "Full-stack pod vibration shake test + 100+ hr TVAC (-40°C to +80°C, 4–8 cycles).",
        ],
      },
    ],
    benchmarks: [
      {
        label: "MeznSat Reference",
        value: "3U · 575 km",
        note: "UAE greenhouse-gas 3U CubeSat baseline using the Argus 2000 SWIR payload.",
      },
      {
        label: "GHGSat-D Reference",
        value: "16U · 512 km",
        note: "Facility-scale point-source methane attribution benchmark in Low Earth Orbit.",
      },
      {
        label: "CanX-2 Reference",
        value: "3U · 635 km",
        note: "Canadian 3U pioneer validating miniaturized IR gas spectroscopy in orbit.",
      },
    ],
    tags: [
      "3U CubeSat Bus",
      "1.65 µm SWIR",
      "InGaAs Photodiodes",
      "500–550 km SSO",
      "TVAC (-40°C to +80°C)",
    ],
  },
  {
    id: "astroally",
    code: "AstroAlly",
    fullName: "AstroAlly — Deep-Sky Observatory Companion",
    tagline:
      "Observational target visibility and astrophotography workflow initiative.",
    shortDomain: "Deep-Sky Ops",
    status: "In Incubation",
    corridor: "Optical & Astrophotography Workflows · Guwahati",
    overview:
      "Born out of over four years of deep-sky astrophotography practice alongside Pixel Pilgrims' space-science engineering, AstroAlly focuses on optical session preparation and target visibility timing. Full technical specifications and public repository links will be added upon milestone release.",
    iconType: "telescope",
    pillClass: "border-purple-400/40 bg-purple-500/10 text-purple-200",
    activeTabClass:
      "border-purple-400/60 bg-[#111318] ring-1 ring-purple-400/25",
    dotClass: "bg-purple-400",
    headlineMetrics: [
      { value: "Deep-Sky", label: "Optical Session Focus" },
      { value: "4+ Years", label: "Imaging Heritage" },
      { value: "Incubation", label: "Tech Brief Pending" },
    ],
    highlights: [
      "Structured around deep-sky target selection, rise and transit windows, and optical preparation.",
      "Informed by multi-year astrophotography practice and collaborative sky-monitoring campaigns.",
      "Public architecture documentation and tooling details will be published here once finalized.",
    ],
    links: [
      {
        label: "Connect on AstroAlly",
        href: `mailto:${CONTACT_EMAIL}?subject=AstroAlly%20Inquiry`,
        external: true,
      },
    ],
  },
];

export default function MissionPortfolio() {
  const [selectedId, setSelectedId] = useState<MissionId>("prism");
  const [showSpecs, setShowSpecs] = useState(false);
  const [kpVersionRaw, setKpVersionRaw] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchApiStatus().then((st) => {
      if (!active) return;
      const ver = st?.model_versions?.kp;
      if (typeof ver === "string" && ver.trim()) {
        setKpVersionRaw(ver);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const kpVersionLabel = resolveKpVersionLabel(kpVersionRaw || "v3_2");
  const swapKp = (text: string) =>
    kpVersionLabel === "Kp v3.2" ? text : text.replaceAll("Kp v3.2", kpVersionLabel);

  const rawActive =
    MISSIONS.find((mission) => mission.id === selectedId) ?? MISSIONS[0];
  const active: MissionSpec =
    rawActive.id === "prism"
      ? {
          ...rawActive,
          overview: swapKp(rawActive.overview),
          headlineMetrics: rawActive.headlineMetrics.map((m) => ({
            ...m,
            label: swapKp(m.label),
          })),
          highlights: rawActive.highlights.map(swapKp),
          technicalColumns: rawActive.technicalColumns
            ? [
                {
                  ...rawActive.technicalColumns[0],
                  points: rawActive.technicalColumns[0].points.map(swapKp),
                },
                rawActive.technicalColumns[1],
              ]
            : undefined,
          benchmarks: rawActive.benchmarks?.map((b) => ({
            ...b,
            label: swapKp(b.label),
          })),
          tags: rawActive.tags?.map(swapKp),
        }
      : rawActive;

  const handleSelect = (id: MissionId) => {
    setSelectedId(id);
    setShowSpecs(false);
  };

  return (
    <div className="space-y-4">
      {/* Mobile 4-Pill Segmented Switcher (< 768px) Pinned Right Above Spotlight */}
      <div
        className="ops-inset grid grid-cols-4 gap-1 rounded-2xl p-1 md:hidden"
        role="tablist"
        aria-label="Pixel Pilgrims mobile mission tabs"
      >
        {MISSIONS.map((mission) => {
          const isSelected = mission.id === active.id;
          return (
            <button
              key={mission.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelect(mission.id)}
              className={`cursor-pointer truncate rounded-xl px-1.5 py-2 text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                isSelected
                  ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14] shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {mission.code}
            </button>
          );
        })}
      </div>

      {/* Desktop 4-Mission Card Selector Strip (Frozen on >= 768px) */}
      <div
        className="hidden grid-cols-2 gap-3 md:grid lg:grid-cols-4"
        role="tablist"
        aria-label="Pixel Pilgrims missions"
      >
        {MISSIONS.map((mission) => {
          const isSelected = mission.id === active.id;

          return (
            <button
              key={mission.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelect(mission.id)}
              className={`ops-panel flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isSelected
                  ? mission.activeTabClass
                  : "hover:border-white/[0.16] hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {mission.logo ? (
                  <TeamPortrait
                    src={mission.logo.src}
                    alt={mission.logo.alt}
                    fallbackText={mission.logo.fallbackText}
                    shape="rounded"
                    tone={mission.logo.tone}
                    className={`h-10 w-10 shrink-0 rounded-xl ${mission.logo.bgClass}`}
                    imgClassName={mission.logo.imgClassName}
                  />
                ) : (
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      mission.iconType === "satellite"
                        ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                        : "border-purple-400/35 bg-purple-500/10 text-purple-300"
                    }`}
                  >
                    {mission.iconType === "satellite" ? (
                      <Satellite className="h-4 w-4" />
                    ) : (
                      <Telescope className="h-4 w-4" />
                    )}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {mission.code}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        isSelected ? mission.dotClass : "bg-slate-600"
                      }`}
                    />
                  </div>
                  <p className="truncate text-[11px] text-slate-400">
                    {mission.shortDomain}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-medium ${mission.pillClass}`}
              >
                {mission.status}
              </span>
            </button>
          );
        })}
      </div>

      {/* Breathable Active Mission Spotlight */}
      <div
        key={active.id}
        role="tabpanel"
        aria-label={`${active.code} mission spotlight`}
        className="ops-panel prism-panel-enter rounded-3xl p-4 md:p-8"
      >
        <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            {active.logo ? (
              <TeamPortrait
                src={active.logo.src}
                alt={active.logo.alt}
                fallbackText={active.logo.fallbackText}
                shape="rounded"
                tone={active.logo.tone}
                className={`h-14 w-14 shrink-0 rounded-2xl ${active.logo.bgClass}`}
                imgClassName={active.logo.imgClassName}
              />
            ) : (
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                  active.iconType === "satellite"
                    ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                    : "border-purple-400/35 bg-purple-500/10 text-purple-300"
                }`}
              >
                {active.iconType === "satellite" ? (
                  <Satellite className="h-6 w-6" />
                ) : (
                  <Telescope className="h-6 w-6" />
                )}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${active.pillClass}`}
                >
                  {active.status}
                </span>
                <span>{active.corridor}</span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                {active.fullName}
              </h3>
              {active.tagline && (
                <p className="text-xs italic text-amber-200/85">
                  {active.tagline}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {active.links.map((link) =>
              link.external ? (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.10] bg-[#111318] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-all duration-200 hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
                </a>
              ) : (
                <Link
                  key={link.label}
                  href={link.href}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-100 ring-1 ring-sky-400/35 transition hover:bg-sky-500/25"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-sky-300" />
                </Link>
              )
            )}
          </div>
        </div>

        {/* Clean 2-Column Editorial Overview */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between space-y-6 lg:col-span-7">
            <p className="text-sm leading-relaxed text-slate-300">
              {active.overview}
            </p>

            <div
              className={`grid gap-4 border-t border-white/[0.08] pt-5 ${
                active.headlineMetrics.length === 4
                  ? "grid-cols-2 sm:grid-cols-4"
                  : "grid-cols-3"
              }`}
            >
              {active.headlineMetrics.map((metric) => (
                <div key={metric.label}>
                  <div className="text-base font-bold tracking-tight text-white tabular-nums sm:text-lg">
                    {metric.value}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-white/[0.08] lg:pl-7">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Key Highlights
            </h4>
            <ul className="mt-3 space-y-3">
              {active.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300"
                >
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${active.dotClass}`}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Progressive Disclosure: Deep Architecture & Benchmarks */}
        {active.technicalColumns && (
          <div className="mt-6 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              aria-expanded={showSpecs}
              onClick={() => setShowSpecs((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-sky-300 transition hover:text-sky-200 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>
                {showSpecs
                  ? "Hide Technical Architecture & Benchmarks"
                  : "View Technical Architecture & Benchmarks"}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  showSpecs ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className="prism-accordion"
              data-open={showSpecs}
              aria-hidden={!showSpecs}
            >
              <div>
                <div className="mt-5 space-y-5">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {active.technicalColumns.map((col) => (
                      <div key={col.title} className="ops-inset rounded-2xl p-5">
                        <h5 className="text-xs font-semibold text-white">
                          {col.title}
                        </h5>
                        <ul className="mt-3 space-y-2">
                          {col.points.map((pt) => (
                            <li
                              key={pt}
                              className="text-xs leading-relaxed text-slate-400"
                            >
                              • {pt}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {active.benchmarks && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {active.benchmarks.map((bm) => (
                        <div key={bm.label} className="ops-inset rounded-xl p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">
                              {bm.label}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
                              {bm.value}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                            {bm.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {active.tags && (
                    <div className="flex flex-wrap gap-1.5">
                      {active.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/[0.08] bg-[#111318] px-2.5 py-1 text-[11px] text-slate-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
