"use client";

import { useEffect, useState } from "react";
import { Radio, RefreshCw, SlidersHorizontal, Sun } from "lucide-react";
import ScienceTechnicalDrawer, {
  type DrawerTab,
  type LiveFlareDetails,
} from "@/components/ScienceTechnicalDrawer";
import { API_BASE } from "@/lib/siteConfig";
import type { SdoLayer } from "@/types";

interface ChannelStory {
  id: SdoLayer;
  tabLabel: string;
  headline: string;
  plainDescription: string;
  whatItReveals: string;
}

const CHANNELS: ChannelStory[] = [
  {
    id: "aia_193",
    tabLabel: "Corona 193Å",
    headline: "1.2-Million-Kelvin Solar Atmosphere",
    plainDescription:
      "Think of this ultraviolet view like an X-ray of the Sun's outer atmosphere: bright glowing loops mark superheated magnetic tunnels over sunspot groups, while dark patches ('coronal holes') vent fast solar wind streams.",
    whatItReveals:
      "Gives Flare v4.0.1 visual context on active magnetic heating while highlighting high-speed wind sources.",
  },
  {
    id: "hmi_mag",
    tabLabel: "Magnetic Field (HMI)",
    headline: "Photospheric North & South Magnetic Poles",
    plainDescription:
      "Shows black and white magnetic patches on the solar surface. Just like twisted rubber bands store elastic snap energy, tightly packed opposite poles store explosive energy waiting to release.",
    whatItReveals:
      "Extracts peak surface magnetic flux (bz_p995) and Mount Wilson active-region complexity.",
  },
  {
    id: "physics_rgb",
    tabLabel: "AI Physics Composite",
    headline: "Unified 3-Channel Input for Computer Vision",
    plainDescription:
      "Combines coronal heat (Red), magnetic field strength (Green), and stressed boundary shear where opposite poles clash (Blue) into a clean 256×256 image tensor for real-time AI scoring.",
    whatItReveals:
      "Isolates genuine twisted neutral-line zones (pil_core_area & pil_clean_p995) to spot impending M- and X-class eruptions.",
  },
];

const FLARE_DRIVERS = [
  {
    title: "Tight Magnetic Stress (pil_core_area)",
    plain:
      "When opposite magnetic poles press right up against each other inside a sunspot group, magnetic lines can snap and unleash a flare.",
  },
  {
    title: "Recent Flaring Momentum (GOES Persistence)",
    plain:
      "Active regions that already produced strong background X-ray glow or flares in the past 24–72 hours often keep firing.",
  },
  {
    title: "Peak Surface Field Strength (bz_p995)",
    plain:
      "Stronger localized magnetic concentrations carry far more stored energy for major R2–R5 radio-blackout eruptions.",
  },
];

interface ScienceSpectralLabProps {
  onOpenDrawerExternal?: () => void;
}

export default function ScienceSpectralLab({
  onOpenDrawerExternal,
}: ScienceSpectralLabProps) {
  const [selectedLayer, setSelectedLayer] = useState<SdoLayer>("aia_193");
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [liveDetails, setLiveDetails] = useState<LiveFlareDetails | null>(null);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [cacheBust, setCacheBust] = useState<number>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("engines");

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function fetchDetails() {
      try {
        const res = await fetch(`${API_BASE}/api/flare/details`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as LiveFlareDetails;
        if (!mounted) return;
        setLiveDetails(json);
        setApiReachable(true);
      } catch {
        if (!mounted) return;
        setApiReachable(false);
      }
    }

    fetchDetails();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  const current =
    CHANNELS.find((ch) => ch.id === selectedLayer) ?? CHANNELS[0];
  const imgUrl = `${API_BASE}/api/sdo/${current.id}?v=${cacheBust}`;
  const hasError = Boolean(imgErrors[current.id]);

  const liveBz = liveDetails?.physics?.bz_p995 ?? liveDetails?.bz_p995;
  const livePilCore =
    liveDetails?.physics?.pil_core_area ??
    liveDetails?.pil_core_area ??
    liveDetails?.physics?.pil_max;
  const livePilClean =
    liveDetails?.physics?.pil_clean_p995 ??
    liveDetails?.pil_clean_p995 ??
    liveDetails?.physics?.pil_sum_log;

  return (
    <>
      <div className="ops-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-5">
          <div>
            <p className="text-xs font-medium text-sky-300">
              Live Solar Telescope Lab · NASA SDO + Flare v4.0.1
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">
              What the AI Sees on the Sun Right Now
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
                apiReachable
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-700/80 bg-slate-900/80 text-slate-400"
              }`}
            >
              <Radio className="h-3 w-3" />
              <span>
                {apiReachable ? "Live Feed Connected" : "Offline Preview Mode"}
              </span>
            </span>

            <button
              type="button"
              onClick={() => {
                if (onOpenDrawerExternal) {
                  onOpenDrawerExternal();
                } else {
                  setDrawerTab("engines");
                  setDrawerOpen(true);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-1.5 font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300" />
              <span>Inspect AI Architecture &amp; Benchmarks</span>
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Clean SDO Viewer Column */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div
                className="ops-inset inline-flex flex-wrap rounded-xl p-1"
                role="tablist"
                aria-label="Solar observation layers"
              >
                {CHANNELS.map((ch) => {
                  const active = ch.id === current.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedLayer(ch.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-slate-800 text-white shadow-sm"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {ch.tabLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Reload solar image"
                onClick={() => {
                  setImgErrors({});
                  setCacheBust((n) => n + 1);
                }}
                className="cursor-pointer rounded-lg border border-slate-800 bg-slate-900/80 p-2 text-slate-400 transition hover:border-slate-600 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="ops-inset relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#04070e]">
              {!hasError ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={imgUrl}
                  alt={`NASA SDO ${current.tabLabel} view`}
                  onError={() =>
                    setImgErrors((prev) => ({ ...prev, [current.id]: true }))
                  }
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center px-6 text-center">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-amber-400/35 bg-amber-500/5">
                    <Sun className="h-9 w-9 text-amber-300" />
                  </div>
                  <div className="mt-4 text-sm font-semibold text-white">
                    {current.tabLabel}
                  </div>
                  <p className="mt-1 max-w-xs text-xs text-slate-400">
                    Displays live NASA SDO imagery when connected to the PRISM
                    backend API.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Plain-Language Breakdown Column */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">
                {current.headline}
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                {current.plainDescription}
              </p>
              <p className="text-xs leading-relaxed text-sky-300/90">
                {current.whatItReveals}
              </p>
            </div>

            {/* Live v4.0.1 Disk Physics Snapshot */}
            <div className="ops-inset grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4">
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  GOES Background
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                  {liveDetails?.xrs_background_class || "Standby"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Max Mag Region
                </div>
                <div className="mt-1 text-sm font-bold text-amber-200">
                  {liveDetails?.srs_max_mag_class || "Standby"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  PIL Core Area
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-sky-300 tabular-nums">
                  {livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—"}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  PIL Clean P99.5 / |Bz|
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                  {livePilClean != null ? livePilClean.toFixed(2) : "—"} /{" "}
                  {liveBz != null ? liveBz.toFixed(2) : "—"}
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                What Triggers Major Solar Flares
              </h4>
              <div className="space-y-3">
                {FLARE_DRIVERS.map((driver, idx) => (
                  <div key={driver.title} className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {driver.title}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        {driver.plain}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ScienceTechnicalDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        liveDetails={liveDetails}
      />
    </>
  );
}
