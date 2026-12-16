"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";

const CONSENT_STORAGE_KEY = "prism_cookie_consent_v1";
const OPEN_EVENT = "prism:open-cookie-settings";

export interface CookieConsentState {
  version: 1;
  essential: true;
  functional: boolean;
  updatedAt: string;
}

export function openCookiePreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

export function readStoredConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (parsed && parsed.version === 1 && typeof parsed.functional === "boolean") {
      return {
        version: 1,
        essential: true,
        functional: parsed.functional,
        updatedAt: String(parsed.updatedAt || ""),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveConsent(functional: boolean): CookieConsentState {
  const payload: CookieConsentState = {
    version: 1,
    essential: true,
    functional,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors in restricted environments
    }
  }
  return payload;
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [functionalEnabled, setFunctionalEnabled] = useState(true);

  useEffect(() => {
    const checkTimer = setTimeout(() => {
      const existing = readStoredConsent();
      if (!existing) {
        setVisible(true);
      } else {
        setFunctionalEnabled(existing.functional);
      }
    }, 0);

    const onOpen = () => {
      const existing = readStoredConsent();
      if (existing) {
        setFunctionalEnabled(existing.functional);
      }
      setCustomizeOpen(true);
      setVisible(true);
    };

    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      clearTimeout(checkTimer);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  if (!visible) return null;

  const handleSave = (functional: boolean) => {
    saveConsent(functional);
    setFunctionalEnabled(functional);
    setCustomizeOpen(false);
    setVisible(false);
  };

  return (
    <aside
      aria-label="Cookie and storage preferences"
      className="fixed right-4 bottom-20 left-4 z-50 mx-auto max-w-2xl rounded-2xl border border-slate-700/80 bg-slate-950/95 p-4 text-xs text-slate-200 shadow-2xl backdrop-blur-xl sm:left-auto sm:p-5 md:bottom-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/12 text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-semibold text-white">
              Privacy &amp; Storage Preferences
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Zero third-party ad trackers or behavioral analytics are used.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setVisible(false)}
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Close privacy banner"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-300">
        PRISM stores strictly necessary settings locally to remember your privacy
        choice and keep console controls working reliably. Review details in our{" "}
        <Link href="/cookies" className="text-sky-300 underline hover:text-sky-200">
          Cookie Policy
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-sky-300 underline hover:text-sky-200">
          Privacy Policy
        </Link>
        .
      </p>

      {customizeOpen && (
        <div className="mt-3 space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-[11px]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-100">
                Strictly Necessary Storage
              </p>
              <p className="text-[10px] text-slate-400">
                Stores your privacy consent decision and session operator access state.
              </p>
            </div>
            <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              Always Active
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-2">
            <div>
              <p className="font-semibold text-slate-100">
                Functional UI Preferences
              </p>
              <p className="text-[10px] text-slate-400">
                Remembers optional polling cadence and notification bell preferences.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={functionalEnabled}
              onClick={() => setFunctionalEnabled((v) => !v)}
              className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                functionalEnabled
                  ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50"
                  : "bg-slate-800 text-slate-400 ring-1 ring-slate-700"
              }`}
            >
              {functionalEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setCustomizeOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>{customizeOpen ? "Hide Options" : "Customize"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSave(false)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
        >
          Essential Only
        </button>

        {customizeOpen ? (
          <button
            type="button"
            onClick={() => handleSave(functionalEnabled)}
            className="rounded-lg bg-sky-500 px-3.5 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Save Preferences
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Accept All
          </button>
        )}
      </div>
    </aside>
  );
}
