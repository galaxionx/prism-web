import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import { LAST_POLICY_UPDATE } from "@/lib/siteConfig";

interface LegalShellProps {
  badge: string;
  title: string;
  summary: string;
  children: React.ReactNode;
}

export default function LegalShell({
  badge,
  title,
  summary,
  children,
}: LegalShellProps) {
  return (
    <div className="min-h-screen bg-[#02050d] text-slate-100">
      <header className="border-b border-slate-800/80">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Space Weather Monitoring"
              className="h-10 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Overview</span>
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-amber-500/90 px-3.5 py-1.5 font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              Open Console
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <div className="mb-8 border-b border-slate-800/80 pb-6">
          <span className="inline-flex rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
            {badge}
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            {summary}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Last Updated: {LAST_POLICY_UPDATE}
          </p>
        </div>

        <article className="space-y-6 text-sm leading-relaxed text-slate-300">
          {children}
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
