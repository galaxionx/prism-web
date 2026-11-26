import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Live Operations Console",
  description:
    "Monitor live NOAA L1 solar wind telemetry, 3D magnetosphere standoff dynamics, SDO EUV/HMI imagery, TCN Kp vs NOAA forecasts, and calibrated flare probabilities.",
  alternates: { canonical: `${SITE_URL}/dashboard` },
  openGraph: {
    title: "Live Operations Console | PRISM",
    description:
      "Real-time space weather dashboard with TCN geomagnetic forecasts, SDO flare vision, and live L1 telemetry.",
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
