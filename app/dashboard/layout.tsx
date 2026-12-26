import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Live Operations Console",
  description:
    "Monitor live NOAA L1 solar wind telemetry, 3D magnetosphere standoff dynamics, SDO EUV/HMI imagery, Kp v3.2 vs NOAA forecasts, Flare v4.0.1 risks, and SEP v1.2 S-scale posture.",
  alternates: { canonical: `${SITE_URL}/dashboard` },
  openGraph: {
    title: "Live Operations Console | PRISM",
    description:
      "Real-time space weather dashboard with Kp v3.2, Flare v4.0.1, SEP v1.2, and CME v1.2 forecasts alongside live L1 telemetry.",
    url: `${SITE_URL}/dashboard`,
  },
};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
