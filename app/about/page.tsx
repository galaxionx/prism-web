import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Orbit,
  Satellite,
  ShieldCheck,
} from "lucide-react";
import PageShell from "@/components/PageShell";
import MissionPortfolio from "@/components/MissionPortfolio";
import TeamPortrait from "@/components/TeamPortrait";
import LiveKpVersionText from "@/components/LiveKpVersionText";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "About Pixel Pilgrims",
  description:
    "Meet Pixel Pilgrims — the Guwahati-based independent space science and AI engineering collective behind PRISM, TECTRA, AMAR-SAT, and AstroAlly.",
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: "About Us — Pixel Pilgrims | PRISM",
    description:
      "Independent space science and AI engineering collective based in Guwahati building PRISM, TECTRA, and AMAR-SAT.",
    url: `${SITE_URL}/about`,
  },
};

const CREATORS = [
  {
    name: "Aarian Zeeshan Ahmed",
    role: "Founder & Lead AI / Systems Architect",
    credentialLine:
      "IASC Asteroid Discoverer (2024 VE8, 2024 VT23) · Co-Founder, Griffin Labs",
    image: "/team/aarian.jpg",
    fallback: "AZ",
    tone: "amber" as const,
    imgClassName: "h-full w-full object-cover object-[52%_32%]",
    bio: "Guwahati-based AI systems architect, astrophotographer (4+ years), and NASA-partnered IASC provisional discoverer of two Main Belt asteroids (2024 VE8 and 2024 VT23). He designs the deep learning models, real-time NOAA/NASA ingestion pipelines, and full-stack observatory interfaces powering PRISM, alongside TECTRA, AstroAlly, and the AMARSAT CubeSat mission. He also co-founded Griffin Labs, with specialized training in satellite communications, GIS, and space dynamics through Dhruva Space and ISRO-affiliated programmes.",
    skills: [
      "Deep Learning (TCN / LightGBM)",
      "Space Weather ML",
      "Next.js & FastAPI",
      "Remote Sensing & GIS",
    ],
    links: [
      { label: "GitHub", href: "https://github.com/galaxionx" },
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/aarian-zeeshan-ahmed-07009b376/",
      },
      { label: "Griffin Labs", href: "https://griffin-labs.online" },
    ],
  },
  {
    name: "Tanfa Yakin Nur",
    role: "Co-Creator · Space Systems & Astrobiology Researcher",
    credentialLine:
      "NASA VEGGIE Program Contributor · NASA Space Apps Challenge 2026",
    image: "/team/tanfa.jpg",
    fallback: "TY",
    tone: "sky" as const,
    imgClassName: "h-full w-full object-cover object-[50%_20%]",
    bio: "Guwahati-based space systems researcher and co-builder of Pixel Pilgrims' missions, including PRISM, TECTRA (NASA Space Apps Challenge 2026), and the AMARSAT CubeSat initiative. An aspiring aviator and astronaut, she focuses on spaceflight payloads, astrobiology, and planetary geodetic analysis, with research contributions to NASA's VEGGIE microgravity plant-growth program.",
    skills: [
      "Space Systems",
      "Astrobiology",
      "CubeSat Payloads",
      "Geodetic Analysis",
    ],
    links: [
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/tanfa-yakin-nur-7027a3379/",
      },
      { label: "Griffin Labs", href: "https://griffin-labs.online" },
    ],
  },
];

const ABOUT_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Pixel Pilgrims",
      url: `${SITE_URL}/about`,
      logo: `${SITE_URL}/team/pixel-pilgrims-logo.png`,
      description:
        "Independent space science and AI engineering collective based in Guwahati building PRISM, TECTRA, AMAR-SAT, and AstroAlly.",
      email: CONTACT_EMAIL,
      location: {
        "@type": "Place",
        name: "Guwahati",
      },
    },
    {
      "@type": "Person",
      name: "Aarian Zeeshan Ahmed",
      jobTitle: "Founder & Lead AI / Systems Architect",
      url: "https://github.com/galaxionx",
      worksFor: { "@type": "Organization", name: "Pixel Pilgrims" },
    },
    {
      "@type": "Person",
      name: "Tanfa Yakin Nur",
      jobTitle: "Co-Creator · Space Systems & Astrobiology Researcher",
      url: "https://www.linkedin.com/in/tanfa-yakin-nur-7027a3379/",
      worksFor: { "@type": "Organization", name: "Pixel Pilgrims" },
    },
  ],
};

export default function AboutPage() {
  return (
    <PageShell
      badge="About Us"
      title="Pixel Pilgrims"
      summary="An independent space science and AI engineering collective based in Guwahati—building real-time planetary and heliospheric intelligence platforms from open NASA and NOAA telemetry."
      metaLine="Guwahati · 26.14°N, 91.74°E · Open Telemetry & Deep Learning"
      activeHref="/about"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_JSON_LD) }}
      />

      <div className="space-y-10 md:space-y-16">
        {/* Section 1: Unified Collective Overview Banner */}
        <section className="ops-panel relative overflow-hidden rounded-3xl p-5 md:p-9">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_65%_at_90%_20%,rgba(255,255,255,0.03),transparent_68%),radial-gradient(ellipse_40%_50%_at_10%_85%,rgba(245,158,11,0.05),transparent_70%)]" />

          <div className="relative flex flex-col gap-5 md:gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:gap-6 lg:max-w-3xl">
              <div className="flex items-center gap-4 md:block">
                <div className="relative shrink-0 p-1.5 md:p-2">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 180 180"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
                  >
                    <circle
                      cx="90"
                      cy="90"
                      r="84"
                      fill="none"
                      stroke="rgba(139, 92, 246, 0.35)"
                      strokeWidth="1"
                      strokeDasharray="4 6"
                    />
                  </svg>
                  <TeamPortrait
                    src="/team/pixel-pilgrims-logo.png"
                    alt="Pixel Pilgrims Official Space Collective Emblem"
                    fallbackText="PP"
                    shape="circle"
                    tone="purple"
                    className="relative h-20 w-20 ring-2 ring-violet-400/40 shadow-[0_0_45px_-10px_rgba(139,92,246,0.5)] md:h-32 md:w-32"
                    imgClassName="h-full w-full scale-[1.03] object-cover"
                  />
                </div>

                <div className="space-y-1 md:hidden">
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Guwahati Collective</span>
                  </div>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    26.14°N, 91.74°E
                  </p>
                </div>
              </div>

              <div className="space-y-3 md:space-y-3.5">
                <div className="hidden items-center gap-2 text-xs text-slate-400 tabular-nums md:inline-flex">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  <span>Guwahati Collective · 26.14°N, 91.74°E</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-200 md:text-base">
                  We combine deep learning, satellite remote sensing, and live heliospheric feeds across{" "}
                  <strong className="font-semibold text-white">PRISM</strong>{" "}
                  (4-engine space weather monitoring),{" "}
                  <strong className="font-semibold text-white">TECTRA</strong>{" "}
                  (NASA Space Apps 2026 SAR deformation monitoring),{" "}
                  <strong className="font-semibold text-white">AMAR-SAT</strong>{" "}
                  (3U methane CubeSat R&amp;D), and{" "}
                  <strong className="font-semibold text-white">AstroAlly</strong>.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/dashboard"
                    className="hidden items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_10px_28px_-10px_rgba(245,158,11,0.55)] transition hover:brightness-110 md:inline-flex"
                  >
                    <span>Open PRISM Console</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/science"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.10] bg-[#111318] px-4 py-2 text-xs font-semibold text-slate-200 transition-all duration-200 hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
                  >
                    <span>Explore Science &amp; 3D Lab</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Clean Typographic Metrics */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-5 border-t border-white/[0.08] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              {[
                { val: "4 Engines", label: "G, R, S & CME" },
                { val: "4 Missions", label: "Space & Earth R&D" },
                { val: "24/7 Live", label: "NOAA, SDO & DONKI" },
                { val: "$0 monthly", label: "Split-Compute Ops" },
              ].map((stat) => (
                <div key={stat.val}>
                  <div className="text-base font-bold text-white tabular-nums">
                    {stat.val}
                  </div>
                  <div className="text-[11px] text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Meet the Builders */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-sky-300">Leadership</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                Meet the Builders
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Deep learning architecture, spaceflight payloads, and geodetic remote sensing.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-8 lg:grid-cols-2">
            {CREATORS.map((member) => (
              <article
                key={member.name}
                className="ops-panel flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative h-56 w-full overflow-hidden border-b border-white/[0.08] bg-[#0B0D11] md:h-72">
                  <TeamPortrait
                    src={member.image}
                    alt={member.name}
                    fallbackText={member.fallback}
                    shape="rounded"
                    tone={member.tone}
                    className="h-full w-full rounded-none border-0 shadow-none"
                    imgClassName={member.imgClassName}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/55 to-transparent" />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 md:p-8">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        {member.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-amber-300">
                        {member.role}
                      </p>
                      <p className="mt-1.5 text-[11px] font-medium text-sky-300/90">
                        {member.credentialLine}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-300">
                      {member.bio}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {member.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-white/[0.08] bg-[#111318] px-2.5 py-1 text-[11px] text-slate-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-white/[0.08] pt-4">
                    {member.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.10] bg-[#111318] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 3: Interactive Mission Portfolio */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-amber-300">
                Collective Portfolio
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                Missions Across Space &amp; Earth Systems
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Select a mission to review its summary or expand technical specs.
            </p>
          </div>

          <MissionPortfolio />
        </section>

        {/* Section 4: Streamlined Closing Summary */}
        <section className="ops-panel grid grid-cols-1 gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Orbit className="h-4 w-4" />
              <span>4-Engine Architecture</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Now running <strong className="text-slate-100"><LiveKpVersionText /></strong> (+1h 0.517 · +3h 0.598 Kp MAE, P10–P90),{" "}
              <strong className="text-slate-100">Flare v4.0.1</strong> (0.8436 ROC-AUC),{" "}
              <strong className="text-slate-100">SEP v1.2</strong> (0.9838 / 0.9249 ROC-AUC), and{" "}
              <strong className="text-slate-100">CME v1.2</strong> (10.74h Tier-2 ETA &amp; 1.41 Kp MAE beating NASA WSA-ENLIL) across Vercel, Render (&lt;150 MB), and a 7 GB GitHub Actions worker.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 transition hover:text-amber-200"
            >
              <span>Open Live Dashboard</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Satellite className="h-4 w-4" />
              <span>Open Science Telemetry</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Powered by open scientific datasets from NOAA SWPC, NASA DONKI, NASA SDO &amp; Earth Observatory, NASA–ISRO NISAR, ESA Sentinel-1, and continuous regional GNSS arrays.
            </p>
            <Link
              href="/science"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 transition hover:text-sky-200"
            >
              <span>Interactive Science &amp; 3D Lab</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Source-Available IP</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Copyright (c) 2026 Aarian Zeeshan Ahmed. Publicly viewable for academic review and CI/CD execution; external hosting or weight extraction requires prior written permission.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <Link
                href="/terms"
                className="text-slate-300 transition hover:text-white"
              >
                Read Terms →
              </Link>
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=PRISM%20Licensing%20Inquiry`}
                className="text-sky-300 transition hover:text-sky-200"
              >
                Licensing Inquiries →
              </a>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
