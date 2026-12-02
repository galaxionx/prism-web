<p align="center">
  <img src="public/prism-logo.png" alt="PRISM — Predictive Risk & Intelligence for Space Monitoring" width="280" />
</p>

<h1 align="center">PRISM Web — Predictive Risk &amp; Intelligence for Space Monitoring</h1>

<p align="center">
  Operational <strong>Tri-Threat (NOAA G / R / S)</strong> Mission Console &amp; 3D WebGL Heliospheric Interface
</p>

> **Source-Available Proprietary Notice:** This repository is Copyright (c) 2026 Aarian Zeeshan Ahmed. All Rights Reserved. See [COPYRIGHT.md](./COPYRIGHT.md) before viewing, forking, or referencing any code, assets, or visualizations.

PRISM Web is the operational **Tri-Threat (NOAA G / R / S)** mission console and 3D WebGL heliospheric web application for **PRISM**, paired with the FastAPI / ML inference backend ([galaxionx/prism-backend](https://github.com/galaxionx/prism-backend)) running **Kp v2.1**, **Flare v4.0.1**, and **SEP v1.2**.

- **Live Production Console:** `https://prism-rose-alpha.vercel.app`
- **Stack:** Next.js `16.4.6` (App Router), React `19.2.8`, TypeScript `5`, Tailwind CSS `v4`, Three.js `^0.187.0`, Recharts `^3.10.1`

<p align="center">
  <img src="docs/images/cosmos-corridor.jpg" alt="PRISM Sun–L1–Earth Space Weather Forecasting Corridor" width="100%" />
</p>

---

## Visual Showcase

### 3D WebGL Heliospheric Overview (`/`)

<p align="center">
  <img src="docs/images/heliosphere-landing.png" alt="PRISM 3D WebGL Heliospheric Landing Overview" width="100%" />
</p>

### Live Tri-Threat Mission Control Dashboard (`/dashboard`)

<p align="center">
  <img src="docs/images/dashboard-live.png" alt="PRISM Live Tri-Threat Mission Control Dashboard" width="100%" />
</p>

<details>
<summary>Preview G4 / R3 / S3 Severe Tri-Threat Storm Simulation Mode</summary>

<p align="center">
  <img src="docs/images/dashboard-severe.png" alt="PRISM Severe Tri-Threat G4 / R3 / S3 Simulation Mode" width="100%" />
</p>

</details>

### Tri-Threat Model Suite &amp; Split-Compute Architecture

<p align="center">
  <img src="docs/images/triad-models-spec.png" alt="PRISM Tri-Threat Forecasting Suite — Kp v2.1, Flare v4.0.1, SEP v1.2" width="100%" />
</p>

<p align="center">
  <img src="docs/images/architecture-split.png" alt="PRISM Split-Compute Production Topology" width="100%" />
</p>

---

## Key Features & Modules

### 1. Heliospheric Landing Experience (`app/page.tsx`, `components/LandingPage.tsx`, `components/SpaceCosmosWebGL.tsx`)
- Full-viewport interactive Three.js PBR WebGL Sun–L1–Earth cosmos featuring custom shaders, `UnrealBloomPass` solar glow, 2K solar surface texture, and 4-layer NASA Blue/Black Marble Earth textures (`public/textures/`).
- Live operational telemetry snapshot and **Tri-Threat Inference** cards tracking `Kp v2.1`, `Flare v4.0.1`, and `SEP v1.2`.

### 2. Tri-Threat Mission Control Dashboard (`app/dashboard/page.tsx`)
- **`Header.tsx` & `MissionPulseBar.tsx`:** Real-time UTC clock, L1 solar-wind ballistic transit lead time, magnetic southward coupling proxy, Tri-Threat posture banner across `G`/`R`/`S` states (`Kp v2.1 · Flare v4.0.1 · SEP v1.2`), auto-polling intervals (`15s` / `30s` / `60s`), simulation scenario selector (`Live` / `Watch` / `Severe`), operator token unlock UI (`sessionStorage`), and manual Sync with live Server-Sent Events progress.
- **`DualThreatHero.tsx` & `Magnetosphere3D.tsx`:**
  - **Geomagnetic Engine (`Kp v2.1`):** NOAA `G0`–`G5` peak `ArcGauge`, `+3H` / `+6H` Kp targets with split-conformal `P10–90` uncertainty intervals, and horizon trend readout.
  - **Interactive 3D Magnetosphere:** Real-time bow shock & IMF field lines reacting dynamically to solar wind speed, dynamic pressure (`P_dyn`), and southward `Bz`.
  - **Solar Flare Engine (`Flare v4.0.1`):** 24h `M+` probability `ArcGauge` and NOAA `R0`–`R5` scale paired with `X-CLASS 24H` probability (+ Vision probability), live `GOES XRS` background class & hardness ratio, and `SRS` magnetic complexity + `24/72h` flare counts.
  - **Radiation Storm Engine (`SEP v1.2`):** Full-width 3-zone dark-glass card pairing a 24h `S1+` risk `ArcGauge` and NOAA `S0`–`S5` posture (`LOW`/`WATCH`/`WARNING`/`SEVERE`), a unified 5-decade logarithmic proton meter (`0.1` to `10,000 pfu` with `S1`–`S4` threshold ticks showing live `>=10 MeV` flux and 24h predicted peak), and `6H ONSET RISK` + `SUN-EARTH LINK` (`Weak` / `Moderate` / `Direct West`, Parker Spiral / East-bias indicator, and `14d` proton excess) tiles.
- **`TelemetryGrid.tsx` & `TelemetryChart.tsx`:** Live `flow_speed`, `bz_gse`, `bt`, and `p_dyn` cards with split positive/negative `Bz` area charts and `6H` / `12H` / `24H` switches (`Area` / `Bars` / `Dual`).
- **`SolarObservatory.tsx`:** Multi-layer solar disk inspector switching between NASA SDO **AIA 193Å**, **HMI Magnetogram**, and PRISM **Physics RGB** (`v4.0.1 Tensor`), with heliographic reticle, optical filters, zoom, disk magnetic diagnostics (`Unsigned Flux |Bz|`, flux-gated `PIL Core Area` `% disk` with `pil_clean_p995`/`pil_shear_max` fallback, plus `GOES XRS` & `SRS Class` pills), and side-by-side comparison lightbox.
- **`KpComparisonChart.tsx`:** Epoch-ms numeric axis chart plotting target-aligned `Kp v2.1` `+3h` (`t + 3h`) and `+6h` (`t + 6h`) forecast curves alongside translucent Recharts `<Area>` `P10–P90` uncertainty ribbons and NOAA 3-hour `Observed`, `Estimated`, and `SWPC Forecast` bars.
- **`FlareEventsDrawer.tsx` & `hooks/useAlertNotifications.ts`:** 7-day GOES M/X event log, `Flare v4.0.1` holdout metrics (`ROC AUC`, `Skill TSS`, `PR AUC`) & Tier-1 XRS/SRS driver attributions (`FEATURE_LABELS`), and unified `G` / `R` / `S` browser notifications.
- **`hooks/useSpaceWeatherData.ts`:** Parallel polling across all 9 backend endpoints (including `/api/sep`), SSE `/api/sync/stream` listener, operator token handling, GitHub ML worker dispatch feedback (`55s` refresh), and `Watch` / `Severe` Tri-Threat scenario fixtures.

### 3. Security, Privacy & Compliance Routes
- **Security Headers (`next.config.ts`, `lib/siteConfig.ts`):** Origin-scoped Content Security Policy (`connect-src` & `img-src` bound strictly to `NEXT_PUBLIC_API_BASE`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `nosniff`, and strict `same-origin` COOP/CORP.
- **Compliance & Metadata Routes:** `/privacy`, `/terms`, `/cookies`, `CookieConsentBanner.tsx`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`, `/.well-known/security.txt`, and `/llms.txt`.

---

## Local Verification & Environment Configuration

Copy `.env.example` to `.env.local` (`.env.local` is ignored by `.gitignore`; never commit secrets):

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
