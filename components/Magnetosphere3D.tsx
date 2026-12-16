"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Orbit, RotateCcw } from "lucide-react";
import { useIsMobileOrCoarse } from "@/hooks/useIsMobile";

interface Magnetosphere3DProps {
  kp: number;
  flowSpeed: number;
  bz: number;
  pDyn: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  speedMul: number;
  size: number;
}

function project3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  cx: number,
  cy: number,
  scale: number
) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const fov = 4.6;
  const depth = Math.max(0.6, fov + z2);
  const factor = (fov / depth) * scale;

  return {
    sx: cx + x1 * factor,
    sy: cy + y2 * factor,
    depth: z2,
    factor,
  };
}

export default function Magnetosphere3D({
  kp,
  flowSpeed,
  bz,
  pDyn,
}: Magnetosphere3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef({ kp, flowSpeed, bz, pDyn });
  const cameraRef = useRef({ yaw: -0.45, pitch: 0.28, dragging: false, lastX: 0, lastY: 0 });
  const [hasRotated, setHasRotated] = useState(false);
  const [touchOrbitEnabled, setTouchOrbitEnabled] = useState(false);
  const isMobileOrCoarse = useIsMobileOrCoarse();
  const touchLocked = isMobileOrCoarse && !touchOrbitEnabled;

  useEffect(() => {
    telemetryRef.current = { kp, flowSpeed, bz, pDyn };
  }, [kp, flowSpeed, bz, pDyn]);

  // Physically approximate magnetopause standoff distance in Earth radii (Re)
  const safePdyn = Math.max(0.2, pDyn || 1);
  const standoffRe = Math.max(5.8, Math.min(14.5, 10.7 * Math.pow(safePdyn, -1 / 6)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: Particle[] = Array.from({ length: 64 }, () => ({
      x: (Math.random() - 0.5) * 3.4,
      y: (Math.random() - 0.5) * 2.1,
      z: (Math.random() - 0.5) * 2.1,
      speedMul: 0.75 + Math.random() * 0.55,
      size: 1 + Math.random() * 1.4,
    }));

    let animId = 0;
    let spin = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      spin += dt * 0.45;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 10 || h < 10) {
        animId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      const { kp: curKp, flowSpeed: curSpeed, bz: curBz, pDyn: curPdyn } =
        telemetryRef.current;
      const cam = cameraRef.current;
      const cx = w * 0.52;
      const cy = h * 0.52;
      const scale = Math.min(w, h) * 0.34;

      // Dynamic color palette driven by Kp and IMF Bz
      const isSevere = curKp >= 6 || curBz <= -8;
      const isWatch = curKp >= 4 || curBz <= -3;
      const accentRgb = isSevere
        ? "244, 63, 94"
        : isWatch
        ? "251, 191, 36"
        : "56, 189, 248";
      const auroraRgb = isSevere
        ? "244, 63, 94"
        : isWatch
        ? "251, 146, 60"
        : "52, 211, 153";

      // Magnetopause compression factor from dynamic pressure
      const compression = Math.max(0.65, Math.min(1.25, 1.05 - Math.log10(Math.max(0.3, curPdyn)) * 0.18));

      // 1. Solar wind 3D particles streaming sunward (+X <- -X)
      const windVelocity = (Math.max(250, curSpeed || 380) / 420) * 1.1;
      for (const p of particles) {
        p.x += dt * windVelocity * p.speedMul;
        const rYZ = Math.hypot(p.y, p.z);
        // Deflect around bow shock shell
        const bowX = -0.78 * compression + rYZ * rYZ * 0.42;
        if (p.x > bowX && rYZ < 1.15) {
          const push = (1.15 - rYZ) * dt * 1.45;
          const angle = Math.atan2(p.z, p.y);
          p.y += Math.cos(angle) * push;
          p.z += Math.sin(angle) * push;
        }
        if (p.x > 1.75) {
          p.x = -1.75;
          p.y = (Math.random() - 0.5) * 1.85;
          p.z = (Math.random() - 0.5) * 1.85;
        }

        const proj = project3D(p.x, p.y, p.z, cam.yaw, cam.pitch, cx, cy, scale);
        const alpha = Math.max(0.12, Math.min(0.85, 0.55 - proj.depth * 0.18));
        ctx.fillStyle = `rgba(${accentRgb}, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, p.size * (proj.factor / scale), 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 3D Parabolic Magnetopause Bow Shock Ribs
      const ribAngles = [0, Math.PI * 0.33, Math.PI * 0.66, Math.PI, Math.PI * 1.33, Math.PI * 1.66];
      ctx.lineWidth = 1;
      for (const phi of ribAngles) {
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const t = s / 18;
          const r = t * 1.25;
          const x = -0.82 * compression + r * r * 1.12;
          const y = Math.cos(phi) * r * compression * 0.92;
          const z = Math.sin(phi) * r * compression * 0.92;
          const pt = project3D(x, y, z, cam.yaw, cam.pitch, cx, cy, scale);
          if (s === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = `rgba(${accentRgb}, 0.24)`;
        ctx.stroke();
      }

      // Cross-sectional bow shock ring
      for (const ringR of [0.55, 0.92]) {
        ctx.beginPath();
        const x = -0.82 * compression + ringR * ringR * 1.12;
        for (let a = 0; a <= 32; a++) {
          const theta = (a / 32) * Math.PI * 2;
          const y = Math.cos(theta) * ringR * compression * 0.92;
          const z = Math.sin(theta) * ringR * compression * 0.92;
          const pt = project3D(x, y, z, cam.yaw, cam.pitch, cx, cy, scale);
          if (a === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = `rgba(${accentRgb}, 0.16)`;
        ctx.stroke();
      }

      // 3. 3D Earth Sphere Core + Atmosphere Glow
      const earthCenter = project3D(0.08, 0, 0, cam.yaw, cam.pitch, cx, cy, scale);
      const earthR = 0.34 * earthCenter.factor;

      const atmoGrad = ctx.createRadialGradient(
        earthCenter.sx,
        earthCenter.sy,
        earthR * 0.55,
        earthCenter.sx,
        earthCenter.sy,
        earthR * 1.65
      );
      atmoGrad.addColorStop(0, "rgba(56, 189, 248, 0.32)");
      atmoGrad.addColorStop(0.55, "rgba(37, 99, 235, 0.14)");
      atmoGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(earthCenter.sx, earthCenter.sy, earthR * 1.65, 0, Math.PI * 2);
      ctx.fill();

      const coreGrad = ctx.createRadialGradient(
        earthCenter.sx - earthR * 0.32,
        earthCenter.sy - earthR * 0.24,
        earthR * 0.1,
        earthCenter.sx,
        earthCenter.sy,
        earthR
      );
      coreGrad.addColorStop(0, "#1d4ed8");
      coreGrad.addColorStop(0.65, "#0f172a");
      coreGrad.addColorStop(1, "#020617");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(earthCenter.sx, earthCenter.sy, earthR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating 3D Earth meridians & latitude parallels
      const rSphere = 0.34;
      for (let m = 0; m < 6; m++) {
        const lon = (m / 6) * Math.PI + spin;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 24; i++) {
          const lat = (i / 24) * Math.PI * 2;
          const x = 0.08 + rSphere * Math.sin(lat) * Math.cos(lon);
          const y = rSphere * Math.cos(lat);
          const z = rSphere * Math.sin(lat) * Math.sin(lon);
          const pt = project3D(x, y, z, cam.yaw, cam.pitch, cx, cy, scale);
          if (pt.depth < 0.16) {
            if (!started) {
              ctx.moveTo(pt.sx, pt.sy);
              started = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          } else {
            started = false;
          }
        }
        ctx.strokeStyle = "rgba(125, 211, 252, 0.26)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Equator ring
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const theta = (i / 32) * Math.PI * 2;
        const x = 0.08 + rSphere * Math.cos(theta);
        const z = rSphere * Math.sin(theta);
        const pt = project3D(x, 0, z, cam.yaw, cam.pitch, cx, cy, scale);
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
      ctx.stroke();

      // 4. Dynamic 3D Polar Auroral Ovals (expand & brighten with Kp)
      const auroralRadius = (0.14 + Math.min(9, curKp) * 0.015) * rSphere * 2.8;
      const auroralY = Math.sqrt(Math.max(0.02, rSphere * rSphere - auroralRadius * auroralRadius));
      const auroralAlpha = Math.min(0.95, 0.38 + curKp * 0.07);

      for (const poleSign of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const theta = (i / 28) * Math.PI * 2;
          const x = 0.08 + auroralRadius * Math.cos(theta);
          const y = poleSign * auroralY;
          const z = auroralRadius * Math.sin(theta);
          const pt = project3D(x, y, z, cam.yaw, cam.pitch, cx, cy, scale);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = `rgba(${auroraRgb}, ${auroralAlpha.toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="ops-panel ops-panel-3d relative flex h-full min-h-[250px] flex-col overflow-hidden rounded-2xl p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.12),transparent_68%)]" />

      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400">
            MAGNETOSPHERE 3D
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-100">
            <span className="md:hidden">Magnetopause Standoff</span>
            <span className="hidden md:inline">Bow Shock Standoff</span>{" "}
            <span className="text-sky-300 tabular-nums">
              {standoffRe.toFixed(1)} Re
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {hasRotated && (
            <button
              type="button"
              onClick={() => {
                cameraRef.current.yaw = -0.45;
                cameraRef.current.pitch = 0.28;
                setHasRotated(false);
              }}
              className="rounded-md border border-slate-700/80 bg-slate-950/80 p-1 text-slate-400 transition hover:text-white"
              title="Reset 3D camera"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
          {isMobileOrCoarse && (
            <button
              type="button"
              aria-pressed={touchOrbitEnabled}
              onClick={() => setTouchOrbitEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition md:hidden ${
                touchOrbitEnabled
                  ? "border-amber-400/55 bg-amber-500/20 text-amber-100"
                  : "border-slate-800 bg-slate-950/80 text-slate-300"
              }`}
            >
              {touchOrbitEnabled ? (
                <>
                  <Lock className="h-3 w-3 text-amber-300" />
                  <span>Lock Scroll</span>
                </>
              ) : (
                <>
                  <Orbit className="h-3 w-3 text-sky-300" />
                  <span>Orbit 3D</span>
                </>
              )}
            </button>
          )}
          <span className="hidden rounded-md border border-slate-800 bg-slate-950/75 px-2 py-0.5 text-[9px] font-medium tracking-wider text-slate-400 md:inline-block">
            DRAG TO ORBIT
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        style={{ touchAction: touchLocked ? "pan-y" : "none" }}
        onPointerDown={(e) => {
          if (touchLocked) return;
          cameraRef.current.dragging = true;
          cameraRef.current.lastX = e.clientX;
          cameraRef.current.lastY = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (touchLocked || !cameraRef.current.dragging) return;
          const dx = e.clientX - cameraRef.current.lastX;
          const dy = e.clientY - cameraRef.current.lastY;
          cameraRef.current.lastX = e.clientX;
          cameraRef.current.lastY = e.clientY;
          cameraRef.current.yaw += dx * 0.008;
          cameraRef.current.pitch = Math.max(
            -1.1,
            Math.min(1.1, cameraRef.current.pitch + dy * 0.008)
          );
          if (!hasRotated) setHasRotated(true);
        }}
        onPointerUp={(e) => {
          cameraRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        className={`relative z-10 mt-1 h-full min-h-[175px] w-full flex-1 ${
          touchLocked ? "" : "cursor-grab active:cursor-grabbing"
        }`}
      />

      <div className="relative z-10 mt-1 flex items-center justify-between border-t border-slate-800/70 pt-2 text-[10px] text-slate-400 tabular-nums">
        <span>Sunward Stream {Math.round(flowSpeed || 0)} km/s</span>
        <span>Auroral Oval Kp {kp.toFixed(1)}</span>
      </div>
    </div>
  );
}
