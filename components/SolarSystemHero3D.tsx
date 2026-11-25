"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  alpha: number;
}

interface WindParticle {
  t: number;
  lat: number;
  lon: number;
  speed: number;
  size: number;
}

function project(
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

  const fov = 5.2;
  const depth = Math.max(0.8, fov + z2);
  const factor = (fov / depth) * scale;

  return {
    sx: cx + x1 * factor,
    sy: cy + y2 * factor,
    depth: z2,
    factor,
  };
}

export default function SolarSystemHero3D({
  kp = 1.2,
  flareProb = 0.08,
}: {
  kp?: number;
  flareProb?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef({
    yaw: 0.32,
    pitch: 0.36,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const metricsRef = useRef({ kp, flareProb });
  const [rotated, setRotated] = useState(false);

  useEffect(() => {
    metricsRef.current = { kp, flareProb };
  }, [kp, flareProb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stars: Star[] = Array.from({ length: 75 }, () => ({
      x: (Math.random() - 0.5) * 5.2,
      y: (Math.random() - 0.5) * 3.8,
      z: (Math.random() - 0.5) * 4.5,
      r: 0.6 + Math.random() * 1.1,
      alpha: 0.2 + Math.random() * 0.55,
    }));

    const wind: WindParticle[] = Array.from({ length: 42 }, () => ({
      t: Math.random(),
      lat: (Math.random() - 0.5) * 0.85,
      lon: (Math.random() - 0.5) * 0.85,
      speed: 0.18 + Math.random() * 0.22,
      size: 1 + Math.random() * 1.4,
    }));

    let animId = 0;
    let time = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    resize();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 10 || h < 10) {
        animId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      const cam = camRef.current;
      const { kp: curKp, flareProb: curFlare } = metricsRef.current;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const scale = Math.min(w, h) * 0.32;

      // 1. Subtle 3D Starfield
      for (const s of stars) {
        const pt = project(s.x, s.y, s.z, cam.yaw * 0.35, cam.pitch * 0.35, cx, cy, scale);
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sun is offset slightly left-of-center to echo the PRISM emblem geometry
      const sunPos = { x: -0.58, y: 0, z: 0 };

      // 2. Tilted Elliptical Solar-Terrestrial Orbit Ring (amber gold)
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const ox = -0.1 + Math.cos(a) * 1.48;
        const oz = Math.sin(a) * 0.96;
        const oy = Math.sin(a) * -0.18;
        const pt = project(ox, oy, oz, cam.yaw, cam.pitch, cx, cy, scale);
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.strokeStyle = "rgba(245, 158, 11, 0.52)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Secondary outer telemetry orbit trace
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const ox = -0.1 + Math.cos(a) * 1.72;
        const oz = Math.sin(a) * 1.12;
        const oy = Math.sin(a) * -0.22;
        const pt = project(ox, oy, oz, cam.yaw, cam.pitch, cx, cy, scale);
        if (i === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Solar Wind Particles flowing from Sun toward Earth
      for (const wp of wind) {
        wp.t += dt * wp.speed;
        if (wp.t > 1) wp.t = 0;
        const px = sunPos.x + wp.t * 2.1;
        const py = Math.sin(wp.t * 3 + wp.lat * 4) * 0.14 + wp.lat * wp.t * 0.5;
        const pz = wp.lon * wp.t * 0.65;
        const pt = project(px, py, pz, cam.yaw, cam.pitch, cx, cy, scale);
        const fade = Math.sin(wp.t * Math.PI);
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.75 * fade).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, wp.size * (pt.factor / scale), 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute Earth & L1 Sentinel positions along orbit
      const earthAngle = time * 0.26;
      const earth3D = {
        x: -0.1 + Math.cos(earthAngle) * 1.48,
        y: Math.sin(earthAngle) * -0.18,
        z: Math.sin(earthAngle) * 0.96,
      };
      const l13D = {
        x: sunPos.x + (earth3D.x - sunPos.x) * 0.78,
        y: sunPos.y + (earth3D.y - sunPos.y) * 0.78,
        z: sunPos.z + (earth3D.z - sunPos.z) * 0.78,
      };

      const sunProj = project(sunPos.x, sunPos.y, sunPos.z, cam.yaw, cam.pitch, cx, cy, scale);
      const earthProj = project(earth3D.x, earth3D.y, earth3D.z, cam.yaw, cam.pitch, cx, cy, scale);
      const l1Proj = project(l13D.x, l13D.y, l13D.z, cam.yaw, cam.pitch, cx, cy, scale);

      const drawSun = () => {
        const sunR = 0.42 * sunProj.factor;
        const coronaR = sunR * (2.25 + curFlare * 0.55);

        const corona = ctx.createRadialGradient(
          sunProj.sx,
          sunProj.sy,
          sunR * 0.5,
          sunProj.sx,
          sunProj.sy,
          coronaR
        );
        corona.addColorStop(0, "rgba(251, 146, 60, 0.78)");
        corona.addColorStop(0.35, "rgba(245, 158, 11, 0.28)");
        corona.addColorStop(0.7, "rgba(234, 88, 12, 0.08)");
        corona.addColorStop(1, "rgba(234, 88, 12, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sunProj.sx, sunProj.sy, coronaR, 0, Math.PI * 2);
        ctx.fill();

        // Animated solar prominence arcs
        for (let k = 0; k < 5; k++) {
          const ang = time * 0.4 + (k / 5) * Math.PI * 2;
          const arcX = sunProj.sx + Math.cos(ang) * sunR * 1.05;
          const arcY = sunProj.sy + Math.sin(ang) * sunR * 1.05;
          ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(arcX, arcY, sunR * 0.28, ang - 0.9, ang + 0.9);
          ctx.stroke();
        }

        const core = ctx.createRadialGradient(
          sunProj.sx - sunR * 0.25,
          sunProj.sy - sunR * 0.25,
          sunR * 0.1,
          sunProj.sx,
          sunProj.sy,
          sunR
        );
        core.addColorStop(0, "#fef08a");
        core.addColorStop(0.45, "#f59e0b");
        core.addColorStop(1, "#ea580c");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(sunProj.sx, sunProj.sy, sunR, 0, Math.PI * 2);
        ctx.fill();
      };

      const drawEarthAndL1 = () => {
        // Sun-to-Earth telemetry line
        ctx.beginPath();
        ctx.moveTo(sunProj.sx, sunProj.sy);
        ctx.lineTo(earthProj.sx, earthProj.sy);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);

        // L1 Sentinel Satellite Node
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(l1Proj.sx, l1Proj.sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(l1Proj.sx, l1Proj.sy, 6.5, 0, Math.PI * 2);
        ctx.stroke();

        // Earth + Magnetosphere Halo
        const eR = Math.max(8, 0.19 * earthProj.factor);
        const halo = ctx.createRadialGradient(
          earthProj.sx,
          earthProj.sy,
          eR * 0.6,
          earthProj.sx,
          earthProj.sy,
          eR * 2.1
        );
        const auroraColor = curKp >= 5 ? "244, 63, 94" : "56, 189, 248";
        halo.addColorStop(0, `rgba(${auroraColor}, 0.45)`);
        halo.addColorStop(1, `rgba(${auroraColor}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(earthProj.sx, earthProj.sy, eR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        const earthGrad = ctx.createRadialGradient(
          earthProj.sx - eR * 0.3,
          earthProj.sy - eR * 0.3,
          eR * 0.1,
          earthProj.sx,
          earthProj.sy,
          eR
        );
        earthGrad.addColorStop(0, "#7dd3fc");
        earthGrad.addColorStop(0.55, "#2563eb");
        earthGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = earthGrad;
        ctx.beginPath();
        ctx.arc(earthProj.sx, earthProj.sy, eR, 0, Math.PI * 2);
        ctx.fill();
      };

      // Painter's depth sorting between Sun and Earth
      if (sunProj.depth > earthProj.depth) {
        drawSun();
        drawEarthAndL1();
      } else {
        drawEarthAndL1();
        drawSun();
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      obs.disconnect();
    };
  }, []);

  return (
    <div className="ops-panel ops-panel-3d relative flex h-[390px] w-full flex-col overflow-hidden rounded-3xl p-4 sm:h-[430px]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_48%,rgba(245,158,11,0.13),transparent_55%),radial-gradient(circle_at_78%_55%,rgba(56,189,248,0.12),transparent_55%)]" />

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
          <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
            Heliospheric 3D Link
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {rotated && (
            <button
              type="button"
              onClick={() => {
                camRef.current.yaw = 0.32;
                camRef.current.pitch = 0.36;
                setRotated(false);
              }}
              className="rounded-md border border-slate-700/80 bg-slate-950/80 p-1 text-slate-400 transition hover:text-white"
              title="Reset orbital camera"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
          <span className="rounded-md border border-slate-800 bg-slate-950/75 px-2 py-0.5 text-[10px] font-medium text-slate-400">
            Drag to Orbit
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          camRef.current.dragging = true;
          camRef.current.lastX = e.clientX;
          camRef.current.lastY = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!camRef.current.dragging) return;
          const dx = e.clientX - camRef.current.lastX;
          const dy = e.clientY - camRef.current.lastY;
          camRef.current.lastX = e.clientX;
          camRef.current.lastY = e.clientY;
          camRef.current.yaw += dx * 0.008;
          camRef.current.pitch = Math.max(
            -1.05,
            Math.min(1.05, camRef.current.pitch + dy * 0.008)
          );
          if (!rotated) setRotated(true);
        }}
        onPointerUp={(e) => {
          camRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        className="relative z-10 h-full w-full flex-1 cursor-grab active:cursor-grabbing"
      />

      <div className="relative z-10 flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-[11px] text-slate-400">
        <span>SDO Solar Disk</span>
        <span className="text-sky-300">L1 Lagrange Sentinel</span>
        <span>Earth Magnetosphere</span>
      </div>
    </div>
  );
}
