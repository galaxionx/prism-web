"use client";

import Link from "next/link";
import { openCookiePreferences } from "@/components/CookieConsentBanner";
import TeamPortrait from "@/components/TeamPortrait";
import { CONTACT_EMAIL } from "@/lib/siteConfig";

interface SiteFooterProps {
  compact?: boolean;
}

export default function SiteFooter({ compact = false }: SiteFooterProps) {
  if (compact) {
    return (
      <footer className="mt-8 border-t border-white/[0.08] py-5">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Logo"
              className="h-8 w-auto object-contain opacity-90"
            />
            <span className="text-xs text-slate-400">
              PRISM ·{" "}
              <Link href="/about" className="text-sky-300 hover:text-sky-200">
                Pixel Pilgrims
              </Link>
            </span>
          </div>

          <nav
            aria-label="Compact footer navigation"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400 md:gap-x-5"
          >
            <Link href="/" className="hidden transition hover:text-slate-200 md:inline">
              Overview
            </Link>
            <Link href="/dashboard" className="hidden transition hover:text-slate-200 md:inline">
              Dashboard
            </Link>
            <Link href="/science" className="hidden transition hover:text-slate-200 md:inline">
              Science &amp; 3D Lab
            </Link>
            <Link href="/about" className="hidden transition hover:text-slate-200 md:inline">
              About
            </Link>
            <Link href="/privacy" className="transition hover:text-slate-200">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-slate-200">
              Terms
            </Link>
            <Link href="/cookies" className="transition hover:text-slate-200">
              Cookies
            </Link>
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

  return (
    <footer className="border-t border-white/[0.08] bg-[#050608]/90 py-10">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/prism-logo.png"
                alt="PRISM Logo"
                className="h-9 w-auto object-contain opacity-95"
              />
              <div>
                <p className="text-sm font-semibold text-white">PRISM</p>
                <p className="text-[11px] text-slate-400">
                  Predictive Risk &amp; Intelligence for Space Monitoring
                </p>
              </div>
            </Link>

            <Link
              href="/about"
              className="ops-inset inline-flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all duration-200 hover:border-white/[0.14] active:scale-[0.985]"
            >
              <TeamPortrait
                src="/team/pixel-pilgrims-logo.png"
                alt="Pixel Pilgrims Emblem"
                fallbackText="PP"
                shape="circle"
                tone="purple"
                className="h-8 w-8 text-[10px]"
              />
              <div className="text-xs">
                <span className="text-slate-400">Crafted by </span>
                <strong className="text-slate-100">Pixel Pilgrims</strong>
                <span className="ml-2 text-sky-300">→</span>
              </div>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="font-semibold tracking-wider text-slate-200 uppercase">
                Platform
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/" className="transition hover:text-white">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="transition hover:text-white">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/science" className="transition hover:text-white">
                    Science &amp; 3D Lab
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold tracking-wider text-slate-200 uppercase">
                Collective
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/about" className="transition hover:text-white">
                    About Pixel Pilgrims
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=PRISM%20Inquiry`}
                    className="transition hover:text-white"
                  >
                    Direct Inquiries
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold tracking-wider text-slate-200 uppercase">
                Legal &amp; Trust
              </p>
              <ul className="mt-3 space-y-2 text-slate-400">
                <li>
                  <Link href="/privacy" className="transition hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition hover:text-white">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/cookies" className="transition hover:text-white">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openCookiePreferences}
                    className="text-left text-sky-300 transition hover:text-sky-200"
                  >
                    Cookie Settings
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/[0.08] pt-5 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <p>
            Copyright (c) 2026 Aarian Zeeshan Ahmed · Pixel Pilgrims. All Rights Reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" className="transition hover:text-slate-300">
              Sitemap
            </a>
            <a
              href="/.well-known/security.txt"
              className="transition hover:text-slate-300"
            >
              security.txt
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
