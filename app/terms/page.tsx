import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Terms of Service & Operational Disclaimer",
  description:
    "Terms of Service, scientific decision-support disclaimer, NASA/NOAA data attribution, and API acceptable use policy for PRISM Space Weather Monitoring.",
  alternates: { canonical: `${SITE_URL}/terms` },
  openGraph: {
    title: "Terms of Service | PRISM",
    description:
      "Operational disclaimer, public scientific data attribution, and API acceptable use rules.",
    url: `${SITE_URL}/terms`,
  },
};

export default function TermsPage() {
  return (
    <LegalShell
      badge="Legal & Operational Notice"
      title="Terms of Service"
      summary="By accessing PRISM, you agree to the operational disclaimers, fair-use protections, and attribution requirements outlined below."
    >
      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          1. Informational &amp; Decision-Support Disclaimer
        </h2>
        <p className="mt-2">
          PRISM provides experimental Temporal Convolutional Network (TCN) Kp
          forecasts and SDO/GOES hybrid solar flare probabilities strictly for{" "}
          <strong>
            situational awareness, education, and research decision support
          </strong>
          . Forecasts are provided on an &ldquo;as is&rdquo; and &ldquo;as
          available&rdquo; basis without warranty of any kind. Never rely solely
          on PRISM for safety-critical aviation routing, manned spaceflight,
          power grid switching, or satellite operations—always cross-check
          official alerts from NOAA SWPC and relevant national authorities.
        </p>
      </section>

      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          2. Public Scientific Data Attribution
        </h2>
        <p className="mt-2">
          Solar wind RTSW telemetry, 3-hour Planetary Kp indices, and GOES X-ray
          flare catalogs originate from NOAA SWPC public products. Solar disk
          imagery (AIA 193Å and HMI Magnetogram) originates from NASA&apos;s
          Solar Dynamics Observatory (SDO) browse products. Simulation scenarios
          (&ldquo;Watch&rdquo; and &ldquo;Severe&rdquo;) use synthetic inputs
          explicitly marked inside the console banner.
        </p>
      </section>

      <section className="ops-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">
          3. Acceptable Use &amp; Security Protections
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
          <li>
            You may not bypass rate limits, scrape endpoints at abusive volume,
            or attempt unauthorized triggering of protected pipeline compute
            routes.
          </li>
          <li>
            Protected administrative endpoints enforce operator tokens, cooldown
            windows, and strict origin allowlists.
          </li>
          <li>
            Responsible security disclosures may be sent to{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-sky-300 underline hover:text-sky-200"
            >
              {CONTACT_EMAIL}
            </a>{" "}
            per our{" "}
            <a
              href="/.well-known/security.txt"
              className="text-sky-300 underline hover:text-sky-200"
            >
              security.txt
            </a>{" "}
            policy.
          </li>
        </ul>
      </section>
    </LegalShell>
  );
}
