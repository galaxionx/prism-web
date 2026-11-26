import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "radial-gradient(circle at 78% 44%, rgba(245, 158, 11, 0.28), rgba(14, 165, 233, 0.14) 36%, #02050d 72%)",
          backgroundColor: "#02050d",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.18em",
            color: "#fbbf24",
          }}
        >
          <span>PRISM SPACE WEATHER MONITORING</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "820px" }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08 }}>
            Predictive Risk &amp; Intelligence for Space Monitoring
          </div>
          <div style={{ fontSize: 26, color: "#cbd5e1", lineHeight: 1.4 }}>
            Real-time TCN geomagnetic Kp forecasting (+3h and +6h) and SDO +
            GOES multi-spectral solar flare intelligence.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            fontSize: 20,
            color: "#94a3b8",
          }}
        >
          <span>NOAA RTSW Telemetry</span>
          <span>SDO AIA 193Å &amp; HMI</span>
          <span>G0–G5 Storm Scale</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
