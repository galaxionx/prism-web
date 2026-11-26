import type { Metadata, Viewport } from "next";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/siteConfig";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#02050d",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "space weather monitoring",
    "geomagnetic storm forecast",
    "Kp index prediction",
    "solar flare prediction",
    "NOAA SWPC",
    "NASA SDO",
    "Temporal Convolutional Network",
    "IMF Bz",
    "L1 solar wind",
  ],
  authors: [{ name: "PRISM Space Weather Systems" }],
  creator: "PRISM Space Weather Systems",
  publisher: "PRISM Space Weather Systems",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "PRISM Predictive Risk and Intelligence for Space Monitoring",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/prism-logo.png", type: "image/png" },
    ],
    apple: [{ url: "/prism-logo.png" }],
  },
  manifest: "/manifest.webmanifest",
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_TITLE,
      url: SITE_URL,
      applicationCategory: "ScienceApplication",
      operatingSystem: "Any",
      description: SITE_DESCRIPTION,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "Organization",
      name: "PRISM Space Weather Systems",
      url: SITE_URL,
      logo: `${SITE_URL}/prism-logo.png`,
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-slate-950 font-sans antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
