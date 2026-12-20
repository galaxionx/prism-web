import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";

export const SUBPAGE_NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/science", label: "Science & 3D Lab" },
  { href: "/about", label: "About" },
] as const;

interface PageShellProps {
  badge: string;
  title: string;
  summary: string;
  activeHref?: string;
  metaLine?: string;
  maxWidth?: "4xl" | "6xl";
  children: React.ReactNode;
}

export default function PageShell({
  badge,
  title,
  summary,
  activeHref,
  metaLine,
  maxWidth = "6xl",
  children,
}: PageShellProps) {
  const containerClass = maxWidth === "4xl" ? "max-w-4xl" : "max-w-[1320px]";

  return (
    <div className="relative min-h-screen bg-[#050608] pb-20 text-slate-100 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#050608]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[52px] max-w-[1360px] items-center justify-between gap-4 px-4 md:h-auto md:px-8 md:py-3.5">
          <Link href="/" className="flex shrink-0 items-center gap-3 rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Space Weather Monitoring"
              className="h-8 w-auto object-contain drop-shadow-[0_4px_14px_rgba(245,158,11,0.22)] md:h-11"
            />
          </Link>

          <nav
            aria-label="Primary site navigation"
            className="ops-inset hidden items-center gap-1 rounded-full px-2 py-1 text-xs font-medium lg:flex"
          >
            {SUBPAGE_NAV_ITEMS.map((item) => {
              const active = activeHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                    active
                      ? "bg-gradient-to-r from-amber-500/20 to-sky-500/15 text-amber-200 ring-1 ring-amber-400/45 shadow-[0_0_16px_-4px_rgba(245,158,11,0.4)]"
                      : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/dashboard"
            className="hidden shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_8px_24px_-8px_rgba(245,158,11,0.55)] transition hover:brightness-110 md:inline-flex"
          >
            <span>Launch Console</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#111318] px-2.5 py-1 text-[10px] font-medium text-slate-300 md:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            <span>Online</span>
          </span>
        </div>

        {/* Tablet horizontally scrollable pill navigation (mobile uses bottom dock) */}
        <nav
          aria-label="Tablet section navigation"
          className="hidden items-center gap-1.5 overflow-x-auto border-t border-white/[0.08] px-5 py-2 text-[11px] font-medium md:flex lg:hidden"
        >
          {SUBPAGE_NAV_ITEMS.map((item) => {
            const active = activeHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
                  active
                    ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                    : "border border-white/[0.08] bg-[#111318] text-slate-300 hover:border-white/[0.14] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className={`mx-auto ${containerClass} px-5 py-10 sm:px-8 sm:py-12`}>
        <div className="mb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="transition hover:text-slate-200">
              PRISM
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="inline-flex rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
              {badge}
            </span>
          </div>

          <h1 className="mt-4 max-w-4xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3.5 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {summary}
          </p>
          {metaLine && <p className="mt-3 text-xs text-slate-500">{metaLine}</p>}

          <div className="ops-hairline mt-7" />
        </div>

        <div className="space-y-10 text-sm leading-relaxed text-slate-300">
          {children}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
