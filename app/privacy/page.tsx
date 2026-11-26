import type { Metadata } from "next";
import Link from "next/link";
import LegalShell from "@/components/LegalShell";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Zero-tracking privacy policy describing data minimization, transient API rate-limiting, third-party public telemetry sources, and GDPR/CCPA rights for PRISM.",
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    title: "Privacy Policy | PRISM",
    description:
      "How PRISM minimizes data, avoids third-party tracking cookies, and protects operational telemetry.",
    url: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPage() {
  return (
    <LegalShell
      badge="Governance & Privacy"
      title="Privacy Policy"
      summary="PRISM is built on a privacy-first, zero-tracking architecture. We do not sell personal data, run advertising pixels, or require user accounts to view live solar and geomagnetic telemetry."
    >
      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          1. Data We Process &amp; Minimize
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
          <li>
            <strong>Zero Accounts &amp; Zero Behavioral Tracking:</strong>{" "}
            PRISM does not collect names, user profiles, payment details, or
            cross-site behavioral analytics.
          </li>
          <li>
            <strong>Transient Network Security Logs:</strong> To prevent Denial
            of Service (DoS) and brute-force abuse against backend endpoints and
            pipeline triggers, the API inspects client IP addresses inside an
            in-memory sliding-window rate limiter with automatic expiry after 60
            seconds.
          </li>
          <li>
            <strong>Optional Browser Notifications:</strong> Desktop storm and
            flare alerts only activate if you explicitly click the alert toggle
            and grant permission in your browser.
          </li>
        </ul>
      </section>

      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          2. Third-Party Public Scientific Feeds
        </h2>
        <p className="mt-2">
          Live space weather telemetry, solar imagery, and X-ray flare catalogs
          are fetched server-side from public scientific APIs operated by{" "}
          <strong>NOAA Space Weather Prediction Center (SWPC)</strong> and{" "}
          <strong>NASA Solar Dynamics Observatory (SDO)</strong>. Your browser
          only communicates directly with the PRISM frontend and configured
          PRISM backend API host.
        </p>
      </section>

      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          3. GDPR, CCPA &amp; Your Choices
        </h2>
        <p className="mt-2">
          Because PRISM stores console preferences locally on your device, you
          can clear or reset all stored preferences at any time via your browser
          storage settings or our{" "}
          <Link href="/cookies" className="text-sky-300 underline hover:text-sky-200">
            Cookie Settings
          </Link>
          . For privacy questions or security vulnerability reports, contact{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-sky-300 underline hover:text-sky-200"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalShell>
  );
}
