import type { Metadata } from "next";
import ScienceShowcaseClient from "@/components/ScienceShowcaseClient";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Science & 3D Lab",
  description:
    "Explore PRISM's interactive 3D Sun-to-Earth simulator, four stages of a solar storm, precision NOAA G/R/S scales instrument, forecasting chain, and live NASA SDO solar observatory.",
  alternates: { canonical: `${SITE_URL}/science` },
  openGraph: {
    title: "Science & 3D Lab | PRISM",
    description:
      "Interactive 3D heliosphere story modes, precision NOAA G/R/S scale diagrams, and live NASA SDO telemetry.",
    url: `${SITE_URL}/science`,
  },
};

export default function SciencePage() {
  return (
    <div className="bg-[#05070B]">
      <ScienceShowcaseClient />
      <SiteFooter />
    </div>
  );
}
