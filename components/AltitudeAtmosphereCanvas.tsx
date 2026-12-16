"use client";

import { useEffect, useRef } from "react";

export type AtmosphereScaleKind = "G" | "R" | "S";
export type AtmosphereScaleLevel = 1 | 2 | 3 | 4 | 5;
export type AltitudePosture = "Nominal" | "Advisory" | "Disrupted" | "Severe";

export interface AltitudeHudStatuses {
  geo: AltitudePosture;
  leo: AltitudePosture;
  upperAtmo: AltitudePosture;
  surface: AltitudePosture;
}

interface AltitudeAtmosphereCanvasProps {
  scale: AtmosphereScaleKind;
  level: AtmosphereScaleLevel;
  statuses: AltitudeHudStatuses;
}

const POSTURE_BADGE: Record<
  AltitudePosture,
  { textClass: string; dotClass: string }
> = {
  Nominal: {
    textClass: "text-emerald-300/90",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]",
  },
  Advisory: {
    textClass: "text-amber-300/95",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]",
  },
  Disrupted: {
    textClass: "text-orange-300",
    dotClass: "bg-orange-400 shadow-[0_0_9px_rgba(251,146,60,0.85)]",
  },
  Severe: {
    textClass: "text-rose-300",
    dotClass: "bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.9)]",
  },
};

const ALTITUDE_HUD_LAYERS = [
  {
    key: "geo" as const,
    label: "GEO · 36,000 km",
    topClass: "top-[16%]",
  },
  {
    key: "leo" as const,
    label: "LEO · 400 km",
    topClass: "top-[40%]",
  },
  {
    key: "upperAtmo" as const,
    label: "Atmosphere · 100 km",
    topClass: "top-[64%]",
  },
  {
    key: "surface" as const,
    label: "Earth Surface",
    topClass: "bottom-[5%]",
  },
];

// Deterministic pseudo-random helper so stars and terrain points never flicker on re-render
function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface StarSpec {
  nx: number;
  ny: number;
  r: number;
  tint: string;
  phase: number;
  baseAlpha: number;
}

const STARS: StarSpec[] = Array.from({ length: 78 }, (_, i) => {
  const t = seeded(i * 3);
  const tint =
    t > 0.8
      ? "253, 230, 138"
      : t > 0.55
        ? "186, 230, 253"
        : "226, 232, 240";
  return {
    nx: seeded(i * 7 + 1),
    ny: seeded(i * 11 + 2) * 0.62,
    r: 0.45 + seeded(i * 13 + 3) * 0.95,
    tint,
    phase: seeded(i * 17 + 5) * Math.PI * 2,
    baseAlpha: 0.28 + seeded(i * 19 + 7) * 0.52,
  };
});

interface ProtonStreak {
  x: number;
  y: number;
  speed: number;
  len: number;
  phase: number;
}

const PROTONS: ProtonStreak[] = Array.from({ length: 72 }, (_, i) => ({
  x: seeded(i * 23 + 11),
  y: seeded(i * 29 + 13),
  speed: 0.55 + seeded(i * 31 + 17) * 0.75,
  len: 16 + seeded(i * 37 + 19) * 26,
  phase: seeded(i * 41 + 23),
}));

export default function AltitudeAtmosphereCanvas({
  scale,
  level,
  statuses,
}: AltitudeAtmosphereCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetStateRef = useRef({ scale, level });
  const drawStaticRef = useRef<() => void>(() => {});

  useEffect(() => {
    targetStateRef.current = { scale, level };
  }, [scale, level]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;
    let width = wrapper.clientWidth || 420;
    let height = wrapper.clientHeight || 400;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = wrapper.clientWidth || 420;
      height = wrapper.clientHeight || 400;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    let animId = 0;
    let isInView = true;
    let lastTs = performance.now();
    let elapsed = 0;
    let smoothLevel = targetStateRef.current.level;
    let lastDrawnScale = targetStateRef.current.scale;
    let lastDrawnLevel = targetStateRef.current.level;

    const earthArcY = (x: number, w: number, h: number) => {
      const r = w * 2.15;
      const cx = w * 0.5;
      const cy = h * 0.875 + r;
      const dx = x - cx;
      return cy - Math.sqrt(Math.max(0, r * r - dx * dx));
    };

    const drawFrame = (time: number, curScale: AtmosphereScaleKind, lvl: number) => {
      const w = width;
      const h = height;
      const norm = (lvl - 1) / 4; // 0.0 (tier 1) -> 1.0 (tier 5)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Seamless vertical Deep Space -> Indigo LEO -> Upper Atmosphere gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0.0, "#020307");
      bgGrad.addColorStop(0.26, "#03060f");
      bgGrad.addColorStop(0.52, "#060e21");
      bgGrad.addColorStop(0.76, "#0a1c3d");
      bgGrad.addColorStop(0.92, "#0d2856");
      bgGrad.addColorStop(1.0, "#030711");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle off-axis atmospheric mist in lower ionosphere band
      const veilGrad = ctx.createRadialGradient(
        w * 0.45,
        h * 0.72,
        w * 0.05,
        w * 0.45,
        h * 0.72,
        w * 0.85
      );
      veilGrad.addColorStop(0, "rgba(30, 64, 130, 0.22)");
      veilGrad.addColorStop(1, "rgba(2, 4, 10, 0)");
      ctx.fillStyle = veilGrad;
      ctx.fillRect(0, h * 0.35, w, h * 0.55);

      // 2. Pinpoint Stars (Top Deep Space & Upper-Mid)
      for (const s of STARS) {
        const fade = Math.max(0, 1 - s.ny / 0.62);
        const twinkle = reduceMotion ? 1 : 0.78 + 0.22 * Math.sin(time * 1.4 + s.phase);
        const alpha = s.baseAlpha * fade * twinkle;
        if (alpha <= 0.02) continue;
        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.nx * w, s.ny * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Curved GEO (36,000 km) and LEO (400 km) Orbital Tracks + Spacecraft Markers
      const drawOrbitArc = (
        yApex: number,
        sag: number,
        dashed: boolean,
        strokeAlpha: number,
        satSpeed: number,
        satTint: string
      ) => {
        ctx.save();
        ctx.strokeStyle = `rgba(148, 163, 184, ${strokeAlpha})`;
        ctx.lineWidth = 1;
        if (dashed) ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(0, yApex + sag);
        ctx.quadraticCurveTo(w * 0.5, yApex - sag, w, yApex + sag);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tiny orbiting spacecraft dot sliding smoothly along quadratic arc
        const u = reduceMotion ? 0.58 : (0.12 + time * satSpeed) % 0.76 + 0.12;
        const sx = (1 - u) * (1 - u) * 0 + 2 * (1 - u) * u * (w * 0.5) + u * u * w;
        const sy =
          (1 - u) * (1 - u) * (yApex + sag) +
          2 * (1 - u) * u * (yApex - sag) +
          u * u * (yApex + sag);

        const satGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 9);
        satGlow.addColorStop(0, satTint);
        satGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = satGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const geoSatGlow =
        curScale === "S" && lvl >= 3
          ? `rgba(192, 132, 252, ${0.45 + norm * 0.4})`
          : curScale === "G" && lvl >= 4
            ? `rgba(251, 113, 133, ${0.4 + norm * 0.4})`
            : "rgba(125, 211, 252, 0.45)";
      const leoSatGlow =
        curScale === "S" && lvl >= 3
          ? `rgba(192, 132, 252, ${0.45 + norm * 0.4})`
          : "rgba(56, 189, 248, 0.42)";

      drawOrbitArc(h * 0.215, 16, true, 0.19, 0.015, geoSatGlow);
      drawOrbitArc(h * 0.445, 20, false, 0.24, 0.032, leoSatGlow);

      // 4. SCALE-SPECIFIC PHYSICAL PHENOMENA
      if (curScale === "G") {
        // 4A. Gentle Top Solar Wind Drift Particles
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 20; i++) {
          const px = ((seeded(i * 19) + (reduceMotion ? 0 : time * (0.04 + norm * 0.09))) % 1) * w;
          const py = seeded(i * 31) * h * 0.22;
          const driftCol = norm > 0.55 ? "251, 146, 60" : "125, 211, 252";
          ctx.fillStyle = `rgba(${driftCol}, ${(0.18 + norm * 0.35).toFixed(2)})`;
          ctx.fillRect(px, py, 6 + norm * 10, 1.2);
        }

        // 4B. Translucent Magnetopause Bow-Wave Arc (presses from y ~0.12 down past GEO y ~0.28!)
        const bowY = h * (0.115 + norm * 0.165);
        const bowSag = 24 + norm * 12;
        const bowRgb =
          norm >= 0.72
            ? "244, 63, 94"
            : norm >= 0.45
              ? "251, 146, 60"
              : "56, 189, 248";

        const bowAura = ctx.createRadialGradient(
          w * 0.5,
          bowY + bowSag * 0.15,
          6,
          w * 0.5,
          bowY + bowSag * 0.15,
          Math.max(120, w * 0.48)
        );
        bowAura.addColorStop(0, `rgba(${bowRgb}, ${(0.22 + norm * 0.25).toFixed(2)})`);
        bowAura.addColorStop(0.45, `rgba(${bowRgb}, ${(0.08 + norm * 0.1).toFixed(2)})`);
        bowAura.addColorStop(1, `rgba(${bowRgb}, 0)`);
        ctx.fillStyle = bowAura;
        ctx.fillRect(0, 0, w, h * 0.6);

        ctx.strokeStyle = `rgba(${bowRgb}, ${(0.5 + norm * 0.42).toFixed(2)})`;
        ctx.lineWidth = 1.6 + norm * 1.1;
        ctx.beginPath();
        ctx.moveTo(w * 0.04, bowY + bowSag);
        ctx.quadraticCurveTo(w * 0.5, bowY - bowSag, w * 0.96, bowY + bowSag);
        ctx.stroke();

        // 4C. Continuous Luminous Aurora Veil + Shimmering Light Curtains (~100 km band)
        const curtainSpan = w * (0.56 + norm * 0.4);
        const leftStart = (w - curtainSpan) * 0.5;
        const auroraVeilRx = curtainSpan * 0.62;
        const auroraVeilRy = 42 + norm * 54;
        ctx.save();
        ctx.translate(w * 0.5, h * 0.72);
        ctx.scale(1, auroraVeilRy / auroraVeilRx);
        const auroraVeil = ctx.createRadialGradient(0, 0, 8, 0, 0, auroraVeilRx);
        auroraVeil.addColorStop(0, `rgba(52, 211, 153, ${(0.18 + norm * 0.24).toFixed(2)})`);
        if (norm >= 0.4) {
          auroraVeil.addColorStop(0.5, `rgba(168, 85, 247, ${(0.1 + norm * 0.18).toFixed(2)})`);
          auroraVeil.addColorStop(0.78, `rgba(244, 63, 94, ${(norm * 0.12).toFixed(2)})`);
        } else {
          auroraVeil.addColorStop(0.6, `rgba(56, 189, 248, ${(0.06 + norm * 0.1).toFixed(2)})`);
        }
        auroraVeil.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = auroraVeil;
        ctx.beginPath();
        ctx.arc(0, 0, auroraVeilRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const curtainCount = Math.round(30 + norm * 24);
        const curtainBaseY = h * 0.825;

        for (let i = 0; i < curtainCount; i++) {
          const u = i / Math.max(1, curtainCount - 1);
          const edgeEnv = Math.pow(Math.sin(u * Math.PI), 0.75);
          const wave = reduceMotion
            ? Math.sin(u * Math.PI * 3.2)
            : Math.sin(u * Math.PI * 3.6 + time * 1.15 + i * 0.18);
          const x = leftStart + u * curtainSpan + wave * (5 + norm * 6);
          const baseBottom = earthArcY(x, w, h) - 2;
          const rippleHeight = 0.78 + 0.22 * Math.sin(u * Math.PI * 5 + (reduceMotion ? 0 : time * 1.5));
          const heightFactor = edgeEnv * rippleHeight * (46 + norm * 68);
          const topY = Math.min(curtainBaseY, baseBottom) - heightFactor;

          const curGrad = ctx.createLinearGradient(x, topY, x + wave * 6, baseBottom);
          const rayScale = (0.14 + norm * 0.12) * edgeEnv;
          curGrad.addColorStop(0, "rgba(0,0,0,0)");
          if (norm >= 0.42) {
            curGrad.addColorStop(0.18, `rgba(244, 63, 94, ${(rayScale * (norm * 1.15)).toFixed(3)})`);
            curGrad.addColorStop(0.42, `rgba(168, 85, 247, ${(rayScale * 1.1).toFixed(3)})`);
          } else {
            curGrad.addColorStop(0.28, `rgba(168, 85, 247, ${(rayScale * norm * 0.85).toFixed(3)})`);
          }
          curGrad.addColorStop(0.74, `rgba(52, 211, 153, ${(rayScale * 1.35).toFixed(3)})`);
          curGrad.addColorStop(1, "rgba(16, 185, 129, 0)");

          ctx.strokeStyle = curGrad;
          ctx.lineWidth = 14 + norm * 14;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x + wave * 4, topY);
          ctx.quadraticCurveTo(x - wave * 6, (topY + baseBottom) * 0.52, x, baseBottom);
          ctx.stroke();
        }
        ctx.restore();
      } else if (curScale === "R") {
        // Solar X-Ray Light Shafts & Sunlit Ionosphere Absorption Veil
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        const shaftCount = 5;
        const hitRgb = norm >= 0.65 ? "244, 63, 94" : "251, 146, 60";
        for (let i = 0; i < shaftCount; i++) {
          const frac = i / (shaftCount - 1);
          const xTop = w * (0.04 + frac * 0.38);
          const xBot = w * (0.28 + frac * 0.58);
          const wTop = 10 + norm * 16;
          const wBot = 36 + norm * 56;
          const pulse = reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(time * 1.9 + i * 1.1);

          const beamGrad = ctx.createLinearGradient(xTop, 0, xBot, h * 0.78);
          beamGrad.addColorStop(0, `rgba(254, 240, 138, ${((0.08 + norm * 0.18) * pulse).toFixed(3)})`);
          beamGrad.addColorStop(0.55, `rgba(251, 191, 36, ${((0.06 + norm * 0.16) * pulse).toFixed(3)})`);
          beamGrad.addColorStop(0.88, `rgba(${hitRgb}, ${((0.12 + norm * 0.24) * pulse).toFixed(3)})`);
          beamGrad.addColorStop(1, "rgba(0,0,0,0)");

          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(xTop - wTop * 0.5, 0);
          ctx.lineTo(xTop + wTop * 0.5, 0);
          ctx.lineTo(xBot + wBot * 0.5, h * 0.8);
          ctx.lineTo(xBot - wBot * 0.5, h * 0.8);
          ctx.closePath();
          ctx.fill();
        }

        // Expanding Sunlit Ionosphere Absorption Haze in Upper Atmosphere band (~100 km)
        const rx = w * (0.38 + norm * 0.26);
        const ry = 38 + norm * 38;
        ctx.save();
        ctx.translate(w * 0.52, h * 0.69);
        ctx.scale(1, ry / rx);
        const absGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
        absGrad.addColorStop(0, `rgba(251, 191, 36, ${(0.28 + norm * 0.42).toFixed(2)})`);
        absGrad.addColorStop(0.48, `rgba(${hitRgb}, ${(0.22 + norm * 0.36).toFixed(2)})`);
        absGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = absGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();
      } else {
        // S-Scale: High-Speed Violet-Cyan Proton Streaks across GEO & LEO into Atmosphere
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // Diffuse polar-cap proton glow in Upper Atmosphere (blocks before 0 km surface)
        const sHaze = ctx.createRadialGradient(w * 0.5, h * 0.67, 8, w * 0.5, h * 0.67, w * 0.45);
        sHaze.addColorStop(0, `rgba(192, 132, 252, ${(0.16 + norm * 0.36).toFixed(2)})`);
        sHaze.addColorStop(0.6, `rgba(56, 189, 248, ${(0.08 + norm * 0.16).toFixed(2)})`);
        sHaze.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sHaze;
        ctx.fillRect(0, h * 0.44, w, h * 0.42);

        const activeCount = Math.round(16 + norm * 56);
        for (let i = 0; i < activeCount; i++) {
          const p = PROTONS[i];
          const progress = reduceMotion
            ? p.y
            : (p.y + time * p.speed * (0.48 + norm * 0.72)) % 1;
          const headY = progress * (h * 0.8);
          const headX = ((p.x + progress * 0.16 + 0.94) % 1) * w;
          const tailLen = p.len * (0.65 + norm * 0.95);
          const dx = -tailLen * 0.19;
          const dy = -tailLen;
          const edgeFade =
            Math.min(1, progress / 0.12) *
            Math.max(0, 1 - Math.max(0, (progress - 0.84) / 0.16));

          const sGrad = ctx.createLinearGradient(headX + dx, headY + dy, headX, headY);
          const isCyan = i % 3 === 0;
          const rgb = isCyan ? "103, 232, 249" : "216, 180, 254";
          sGrad.addColorStop(0, `rgba(${rgb}, 0)`);
          sGrad.addColorStop(1, `rgba(${rgb}, ${((0.38 + norm * 0.52) * edgeFade).toFixed(2)})`);

          ctx.strokeStyle = sGrad;
          ctx.lineWidth = 1.1 + norm * 0.9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(headX + dx, headY + dy);
          ctx.lineTo(headX, headY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Realistic Curved Earth Limb & Rayleigh Atmospheric Rim Glow at Bottom
      const centerX = w * 0.5;
      const earthRadius = w * 2.15;
      const centerY = h * 0.875 + earthRadius;

      // Outer Rayleigh scattered blue atmospheric glow hugging the horizon arc
      ctx.save();
      const rimOuter = ctx.createRadialGradient(
        centerX,
        centerY,
        earthRadius - 6,
        centerX,
        centerY,
        earthRadius + 38
      );
      rimOuter.addColorStop(0, "rgba(125, 211, 252, 0.42)");
      rimOuter.addColorStop(0.24, "rgba(56, 189, 248, 0.26)");
      rimOuter.addColorStop(0.65, "rgba(37, 99, 235, 0.08)");
      rimOuter.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = rimOuter;
      ctx.beginPath();
      ctx.arc(centerX, centerY, earthRadius + 38, Math.PI * 1.25, Math.PI * 1.75);
      ctx.arc(centerX, centerY, Math.max(10, earthRadius - 6), Math.PI * 1.75, Math.PI * 1.25, true);
      ctx.closePath();
      ctx.fill();

      // Solid shadowed Earth terrain body
      const terrainGrad = ctx.createLinearGradient(0, h * 0.84, 0, h);
      terrainGrad.addColorStop(0, "#0b1a36");
      terrainGrad.addColorStop(0.35, "#050b18");
      terrainGrad.addColorStop(1, "#020409");
      ctx.fillStyle = terrainGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, earthRadius, Math.PI * 1.25, Math.PI * 1.75);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Razor-crisp Rayleigh bright blue horizon hairline
      ctx.strokeStyle = "rgba(186, 230, 253, 0.68)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(centerX, centerY, earthRadius, Math.PI * 1.32, Math.PI * 1.68);
      ctx.stroke();

      // Subtle warm city-light & grid pinpoints along nightside terrain (+ G4/G5 horizon shimmer)
      const gCurrentBoost = curScale === "G" && lvl >= 4 ? (lvl === 5 ? 1.0 : 0.65) : 0;
      if (gCurrentBoost > 0) {
        const pulse = reduceMotion ? 1 : 0.72 + 0.28 * Math.sin(time * 4.2);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.35 * gCurrentBoost * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(centerX, centerY, earthRadius + 1, Math.PI * 1.36, Math.PI * 1.64);
        ctx.stroke();
      }

      for (let i = 0; i < 24; i++) {
        const lx = w * (0.06 + seeded(i * 43 + 3) * 0.88);
        const limbY = earthArcY(lx, w, h);
        const ly = limbY + 4 + seeded(i * 47 + 5) * Math.max(6, h - limbY - 8);
        if (ly >= h - 3) continue;
        const shimmer =
          gCurrentBoost > 0 && !reduceMotion
            ? 0.55 + 0.45 * Math.sin(time * 5.0 + i)
            : 0.35 + seeded(i * 53) * 0.45;
        ctx.fillStyle =
          gCurrentBoost > 0
            ? `rgba(252, 211, 77, ${(shimmer * 0.85).toFixed(2)})`
            : `rgba(251, 191, 36, ${(shimmer * 0.48).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(lx, ly, gCurrentBoost > 0 ? 1.3 : 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    drawStaticRef.current = () => {
      drawFrame(elapsed, targetStateRef.current.scale, targetStateRef.current.level);
    };

    const tick = (now: number) => {
      if (!isInView || reduceMotion) {
        animId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const { scale: curScale, level: curLevel } = targetStateRef.current;
      smoothLevel += (curLevel - smoothLevel) * (1 - Math.exp(-dt * 9));
      lastDrawnScale = curScale;
      lastDrawnLevel = curLevel;

      drawFrame(elapsed, curScale, smoothLevel);
      animId = requestAnimationFrame(tick);
    };

    const handleMotionChange = () => {
      reduceMotion = motionQuery.matches;
      if (reduceMotion) {
        if (animId) cancelAnimationFrame(animId);
        animId = 0;
        drawFrame(0, targetStateRef.current.scale, targetStateRef.current.level);
      } else if (isInView && !animId) {
        lastTs = performance.now();
        animId = requestAnimationFrame(tick);
      }
    };
    motionQuery.addEventListener("change", handleMotionChange);

    const resizeObs = new ResizeObserver(() => {
      resize();
      if (reduceMotion || !isInView) {
        drawFrame(elapsed, targetStateRef.current.scale, targetStateRef.current.level);
      }
    });
    resizeObs.observe(wrapper);

    const interObs = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible && !isInView) {
          isInView = true;
          lastTs = performance.now();
          if (!reduceMotion && !animId) {
            animId = requestAnimationFrame(tick);
          } else {
            drawFrame(elapsed, lastDrawnScale, lastDrawnLevel);
          }
        } else if (!visible && isInView) {
          isInView = false;
          if (animId) {
            cancelAnimationFrame(animId);
            animId = 0;
          }
        }
      },
      { threshold: 0.02 }
    );
    interObs.observe(wrapper);

    if (reduceMotion) {
      drawFrame(0, targetStateRef.current.scale, targetStateRef.current.level);
    } else {
      animId = requestAnimationFrame(tick);
    }

    return () => {
      motionQuery.removeEventListener("change", handleMotionChange);
      resizeObs.disconnect();
      interObs.disconnect();
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  // Re-render immediately when scale/level changes under reduced-motion mode
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) {
      drawStaticRef.current();
    }
  }, [scale, level]);

  return (
    <div
      ref={wrapperRef}
      className="relative h-[280px] w-full overflow-hidden border border-white/10 bg-[#020307] select-none md:h-[410px]"
    >
      <canvas
        ref={canvasRef}
        aria-label={`Space-to-Earth atmospheric cross-section for ${scale}${level}`}
        className="block h-full w-full"
      />

      {/* Minimal Floating 4-Layer Altitude HUD Overlay (No Boxes Between Layers) */}
      <div className="pointer-events-none absolute inset-0">
        {ALTITUDE_HUD_LAYERS.map((layer) => {
          const posture = statuses[layer.key];
          const badge = POSTURE_BADGE[posture];
          return (
            <div
              key={layer.key}
              className={`absolute inset-x-0 flex items-center justify-between px-4 sm:px-5 ${layer.topClass}`}
            >
              <span className="font-mono text-[11px] font-medium tracking-wider text-slate-200/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                {layer.label}
              </span>
              <span
                className={`inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${badge.textClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
                <span>{posture}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
