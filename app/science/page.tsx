import type { Metadata } from "next";
import ScienceShowcaseClient from "@/components/ScienceShowcaseClient";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Science & 3D Space Weather Lab",
  description:
    "Explore PRISM's interactive 5-mode 3D Sun-to-Earth simulator, beginner guide to solar flares, radiation storms, CMEs and Kp, interactive NOAA G/R/S scales, and the 4-engine defense architecture.",
  alternates: { canonical: `${SITE_URL}/science` },
  openGraph: {
    title: "Science & 3D Space Weather Lab | PRISM",
    description:
      "Interactive 3D Sun-to-Earth story modes, plain-language space weather primer, NOAA G/R/S scale explorer, and live SDO solar imagery.",
    url: `${SITE_URL}/science`,
  },
};

export default function SciencePage() {
  return (
    <>
      <ScienceShowcaseClient />
      <SiteFooter />
    </>
  );
}
