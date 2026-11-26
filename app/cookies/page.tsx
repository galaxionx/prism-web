import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";
import CookieSettingsTrigger from "@/components/CookieSettingsTrigger";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Policy",
  description:
    "Full inventory of strictly necessary storage, functional console preferences, and zero third-party tracking posture on PRISM.",
  alternates: { canonical: `${SITE_URL}/cookies` },
  openGraph: {
    title: "Cookie Policy | PRISM",
    description:
      "Transparent inventory of browser storage used by PRISM with zero tracking or ad cookies.",
    url: `${SITE_URL}/cookies`,
  },
};

export default function CookiesPage() {
  return (
    <LegalShell
      badge="Cookie Transparency"
      title="Cookie &amp; Storage Policy"
      summary="PRISM uses zero advertising cookies, zero third-party analytics trackers, and zero cross-site identifiers. Only strictly necessary and optional local UI storage is used."
    >
      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          Browser Storage Inventory
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4 font-semibold">Key / Mechanism</th>
                <th className="py-2 pr-4 font-semibold">Category</th>
                <th className="py-2 pr-4 font-semibold">Scope</th>
                <th className="py-2 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-300">
                  prism_cookie_consent_v1
                </td>
                <td className="py-2.5 pr-4">Strictly Necessary</td>
                <td className="py-2.5 pr-4">localStorage</td>
                <td className="py-2.5">
                  Records your consent choices so the banner stays dismissed.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-300">
                  prism_operator_sync_key
                </td>
                <td className="py-2.5 pr-4">Strictly Necessary (Operator)</td>
                <td className="py-2.5 pr-4">sessionStorage</td>
                <td className="py-2.5">
                  Optional tab-scoped operator token if you unlock protected
                  manual pipeline syncing; cleared when the browser tab closes.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-300">
                  Notification Permission
                </td>
                <td className="py-2.5 pr-4">Functional (Opt-in)</td>
                <td className="py-2.5 pr-4">Browser API</td>
                <td className="py-2.5">
                  Enables desktop geomagnetic and flare threshold notifications
                  only when explicitly toggled on.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-5">
          <CookieSettingsTrigger />
        </div>
      </section>
    </LegalShell>
  );
}
