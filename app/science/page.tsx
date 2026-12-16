import type { Metadata } from "next";
import ScienceShowcaseClient from "@/components/ScienceShowcaseClient";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Science & 3D Lab",
  description:
    "Explore PRISM's interactive 3D Sun-to-Earth simulator, solar storm arrival timeline, interactive NOAA geomagnetic, radio blackout, and radiation storm scales, live NASA SDO observatory, and four-engine forecasting suite.",
  alternates: { canonical: `${SITE_URL}/science` },
  openGraph: {
    title: "Science & 3D Lab | PRISM",
    description:
      "Interactive 3D heliosphere story modes, NOAA space weather altitude impacts, and live NASA SDO telemetry.",
    url: `${SITE_URL}/science`,
  },
};

export default function SciencePage() {
  return (
    <div className="bg-[#05070B] pb-20 md:pb-0">
      <ScienceShowcaseClient />
      <SiteFooter />
    </div>
  );
}
