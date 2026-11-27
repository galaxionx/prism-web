# PRISM Web — Predictive Risk & Intelligence for Space Monitoring

> **Source-Available Proprietary Notice:** This repository is Copyright (c) 2026 Aarian Zeeshan Ahmed. All Rights Reserved. See [COPYRIGHT.md](./COPYRIGHT.md) before viewing, forking, or referencing any code, assets, or visualizations.

PRISM Web is the operational mission console and 3D WebGL heliospheric web application for **PRISM**, paired with the FastAPI / deep-learning backend ([galaxionx/prism-backend](https://github.com/galaxionx/prism-backend)).

- **Live Production Console:** `https://prism-rose-alpha.vercel.app`
- **Stack:** Next.js `16.4.6` (App Router), React `19.2.8`, TypeScript `5`, Tailwind CSS `v4`, Three.js `^0.187.0`, Recharts `^3.10.1`

---

## Key Features & Modules

### 1. Heliospheric Landing Experience (`app/page.tsx`, `components/LandingPage.tsx`, `components/SpaceCosmosWebGL.tsx`)
- Full-viewport interactive Three.js PBR WebGL Sun–L1–Earth cosmos featuring custom shaders, `UnrealBloomPass` solar glow, 2K solar surface texture, and 4-layer NASA Blue/Black Marble Earth textures (`public/textures/`).
- Live operational telemetry badges synced with the backend console.

### 2. Mission Control Dashboard (`app/dashboard/page.tsx`)
- **`Header.tsx` & `MissionPulseBar.tsx`:** Real-time UTC clock, L1 solar-wind ballistic transit lead estimate, magnetic southward coupling proxy, auto-polling intervals (`15s` / `30s` / `60s`), simulation scenario selector (`Live` / `Watch` / `Severe`), operator token unlock UI (`sessionStorage`), and manual Sync with live Server-Sent Events progress.
- **`DualThreatHero.tsx` & `Magnetosphere3D.tsx`:** Side-by-side Geomagnetic Engine (`+3h` / `+6h` Kp TCN gauges + NOAA G-scale), interactive 3D Earth Magnetosphere reacting dynamically to dynamic pressure (`P_dyn`) and southward IMF (`Bz`), and Solar Flare Engine (`v2.5-hybrid-calibrated` calibrated probability, raw CNN probability, and GOES 24h/72h M/X counts).
- **`TelemetryGrid.tsx` & `TelemetryChart.tsx`:** Live `flow_speed`, `bz_gse`, `bt`, and `p_dyn` cards with split positive/negative `Bz` area charts and `6H` / `12H` / `24H` switches (`Area` / `Bars` / `Dual`).
- **`SolarObservatory.tsx`:** Multi-layer solar disk inspector switching between NASA SDO **AIA 193Å**, **HMI Magnetogram**, and PRISM **Physics RGB**, with reticle overlay, optical filters, zoom, disk magnetic diagnostics (`Unsigned Flux |Bz|` & `Peak PIL Shear`), and side-by-side split comparison lightbox.
- **`KpComparisonChart.tsx`:** Epoch-ms numeric axis chart plotting target-aligned PRISM `+3h` (`t + 3h`) and `+6h` (`t + 6h`) curves against NOAA 3-hour `Observed`, `Estimated (Current Bin)`, and `SWPC Forecast` bars across the continuous ~48-hour operational window.
- **`FlareEventsDrawer.tsx` & `hooks/useAlertNotifications.ts`:** 7-day GOES X-ray flare event log, v2.5 logistic model feature driver inspection, and browser/audio storm notifications.
- **`hooks/useSpaceWeatherData.ts`:** Unified polling, SSE `/api/sync/stream` listener, operator token handling, GitHub ML worker dispatch feedback + automatic delayed refresh (`55s`), and scenario fallback builder.

### 3. Security, Privacy & Compliance Routes
- **Security Headers (`next.config.ts`, `lib/siteConfig.ts`):** Origin-scoped Content Security Policy (`connect-src` & `img-src` bound strictly to `NEXT_PUBLIC_API_BASE`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `nosniff`, and strict `same-origin` COOP/CORP.
- **Compliance & Metadata Routes:** `/privacy`, `/terms`, `/cookies`, `CookieConsentBanner.tsx`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`, `/.well-known/security.txt`, and `/llms.txt`.

---

## Local Verification & Environment Configuration

Copy `.env.example` to `.env.local` (never commit secrets):

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE=http://localhost:8000
NEXT_PUBLIC_CONTACT_EMAIL=security@prism.space
```

In production (Vercel), set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_BASE` as **Config** variables pointing to your deployed frontend URL and HTTPS API origin.

```bash
npm install
npm run dev

# Verification checks
npx tsc --noEmit
npm run lint
npx next build --webpack
```

---

## Disclaimer & Copyright

PRISM provides experimental ML forecasts for informational and research situational awareness only; always verify space weather alerts against official NOAA SWPC bulletins. Live imagery and indices originate from NASA SDO, NASA Earth Observatory imagery, and NOAA SWPC.

Copyright (c) 2026 Aarian Zeeshan Ahmed. All Rights Reserved. See [COPYRIGHT.md](./COPYRIGHT.md).
