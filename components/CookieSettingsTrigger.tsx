"use client";

import { SlidersHorizontal } from "lucide-react";
import { openCookiePreferences } from "@/components/CookieConsentBanner";

export default function CookieSettingsTrigger() {
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
    >
      <SlidersHorizontal className="h-3.5 w-3.5" />
      <span>Manage Cookie &amp; Storage Preferences</span>
    </button>
  );
}
