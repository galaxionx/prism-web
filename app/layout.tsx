import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PRISM Predictive Risk & Intelligence for Space Monitoring",
  description:
    "Dual engine geomagnetic storm forecasting, SDO multi spectral solar flare intelligence, and real time L1 telemetry command.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-slate-950 font-sans antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
