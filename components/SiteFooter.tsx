"use client";

import Link from "next/link";
import { openCookiePreferences } from "@/components/CookieConsentBanner";

interface SiteFooterProps {
  compact?: boolean;
}

export default function SiteFooter({ compact = false }: SiteFooterProps) {
  return (
    <footer
      className={`border-t border-slate-800/80 ${
        compact ? "mt-8 py-5" : "py-8"
      }`}
    >
      <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/prism-logo.png"
            alt="PRISM Logo"
            className="h-8 w-auto object-contain opacity-90"
          />
          <p className="text-xs text-slate-400">
            PRISM Predictive Risk &amp; Intelligence for Space Monitoring
          </p>
        </div>

        <nav
          aria-label="Footer governance and legal navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400"
        >
          <Link href="/" className="transition hover:text-slate-200">
            Overview
          </Link>
          <Link href="/dashboard" className="transition hover:text-slate-200">
            Console
          </Link>
          <Link href="/privacy" className="transition hover:text-slate-200">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition hover:text-slate-200">
            Terms of Service
          </Link>
          <Link href="/cookies" className="transition hover:text-slate-200">
            Cookie Policy
          </Link>
          <a
            href="/sitemap.xml"
            className="transition hover:text-slate-200"
          >
            Sitemap
          </a>
          <button
            type="button"
            onClick={openCookiePreferences}
            className="text-sky-300 transition hover:text-sky-200"
          >
            Cookie Settings
          </button>
        </nav>
      </div>
    </footer>
  );
}
