"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Lock, Orbit, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useIsMobileOrCoarse } from "@/hooks/useIsMobile";

export type ScienceCameraFocus = "corridor" | "sun" | "l1" | "earth";
export type ScienceStoryMode = "quiet" | "flare" | "sep" | "cme" | "g5";

interface SolarWindWarning3DProps {
  windSpeed: number; // km/s (350..950)
  bz: number; // nT (+10..-18)
  focus: ScienceCameraFocus;
  storyMode: ScienceStoryMode;
  onChangeFocus?: (focus: ScienceCameraFocus) => void;
}

const SUN_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const SUN_FRAG = `
  uniform sampler2D uSunTex;
  uniform float uTime;
  uniform float uActivity;
  uniform float uFlareFlash;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.15 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = max(dot(N, V), 0.0);

    float turb = fbm(vLocalPos * 5.8 + vec3(uTime * 0.08, -uTime * 0.05, uTime * 0.06));
    float fineCells = fbm(vLocalPos * 16.5 - vec3(uTime * 0.14, uTime * 0.11, 0.0));

    vec2 uvA = vUv + vec2(uTime * 0.005 + (turb - 0.5) * 0.014, (fineCells - 0.5) * 0.008);
    vec2 uvB = vUv - vec2(uTime * 0.003, 0.0);
    vec3 texA = pow(texture2D(uSunTex, uvA).rgb, vec3(2.2));
    vec3 texB = pow(texture2D(uSunTex, uvB).rgb, vec3(2.2));
    float lum = dot(mix(texA, texB, 0.35), vec3(0.299, 0.587, 0.114));

    float gran = clamp((lum - 0.15) / 0.58 + (fineCells - 0.5) * 0.34 + (turb - 0.5) * 0.24, 0.0, 1.0);

    vec3 darkUmbra = vec3(0.08, 0.009, 0.001);
    vec3 midPlasma = vec3(0.88, 0.19, 0.015);
    vec3 brightGranule = vec3(1.48, 0.68, 0.12);
    vec3 flareCore = vec3(2.35, 1.75, 0.95) * (1.0 + uActivity * 0.42);

    vec3 col = mix(darkUmbra, midPlasma, smoothstep(0.03, 0.38, gran));
    col = mix(col, brightGranule, smoothstep(0.35, 0.74, gran));
    col = mix(col, flareCore, smoothstep(0.73, 0.98, gran));

    // Active-region X-ray flash centered on Earth-facing world side
    vec3 flareDir = normalize(vec3(0.92, 0.16, 0.35));
    float spot = pow(max(dot(N, flareDir), 0.0), 14.0);
    col += vec3(3.2, 2.8, 2.2) * spot * uFlareFlash;

    // Realistic astrophysical limb darkening + fiery chromosphere rim
    col *= mix(0.36, 1.12, pow(ndotv, 0.58));
    float rim = pow(1.0 - ndotv, 4.4);
    col += vec3(1.4, 0.36, 0.04) * rim * (0.85 + uActivity * 0.85 + uFlareFlash * 0.65);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CORONA_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const CORONA_FRAG = `
  uniform float uTime;
  uniform float uActivity;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float radial = clamp(-dot(N, V) / 0.62, 0.0, 1.0);
    float wisp = noise3(normalize(vLocalPos) * 5.2 + vec3(uTime * 0.14, -uTime * 0.1, uTime * 0.08));
    float intensity = pow(radial, 2.35) * (0.68 + 0.48 * wisp) * (0.85 + uActivity * 0.75);
    vec3 col = mix(vec3(0.95, 0.25, 0.03), vec3(1.55, 0.78, 0.22), radial);
    gl_FragColor = vec4(col * intensity, intensity * 0.8);
  }
`;

const EARTH_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vTangentWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec3 localT = normalize(vec3(-position.z, 0.0, position.x + 0.0001));
    vTangentWorld = normalize(mat3(modelMatrix) * localT);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const EARTH_FRAG = `
  uniform sampler2D uDayTex;
  uniform sampler2D uNightTex;
  uniform sampler2D uCloudsTex;
  uniform sampler2D uSpecTex;
  uniform sampler2D uNormalTex;
  uniform vec3 uSunPos;
  uniform float uCloudOffset;
  uniform float uDayBlackout;
  varying vec3 vNormalWorld;
  varying vec3 vTangentWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 geoN = normalize(vNormalWorld);
    vec3 T = normalize(vTangentWorld - geoN * dot(geoN, vTangentWorld));
    vec3 B = cross(geoN, T);
    vec3 nMap = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(geoN + T * nMap.x * 0.55 + B * nMap.y * 0.55);

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunPos - vWorldPos);

    float ndotlGeo = dot(geoN, L);
    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.08, 0.16, ndotlGeo);
    float twilight = smoothstep(-0.15, 0.01, ndotlGeo) * (1.0 - smoothstep(0.01, 0.16, ndotlGeo));

    vec3 dayAlbedo = pow(texture2D(uDayTex, vUv).rgb, vec3(2.2));
    float oceanMask = texture2D(uSpecTex, vUv).r;

    vec3 nightRaw = texture2D(uNightTex, vUv).rgb;
    vec3 nightLights = pow(max(nightRaw - vec3(0.14), vec3(0.0)) * 1.18, vec3(2.0));
    float nightMask = 1.0 - smoothstep(-0.12, 0.08, ndotlGeo);

    vec2 cloudUv = vUv + vec2(uCloudOffset, 0.0);
    float cloudShadow = texture2D(uCloudsTex, cloudUv - vec2(0.0028, 0.0018)).a;

    float diffuse = max(ndotl, 0.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(geoN, H), 0.0), 54.0) * oceanMask * (1.0 - cloudShadow * 0.85) * 0.72 * dayFactor;

    vec3 dayLit = dayAlbedo * (0.015 + diffuse * 1.32) * (1.0 - cloudShadow * 0.34)
                + vec3(1.15, 1.04, 0.9) * spec;
    vec3 nightLit = dayAlbedo * 0.008 + nightLights * vec3(1.85, 1.15, 0.48) * nightMask * (1.0 - cloudShadow * 0.7);

    vec3 surface = mix(nightLit, dayLit, dayFactor);
    surface += vec3(0.65, 0.22, 0.05) * twilight * 0.14;

    // Subtle sunlit ionosphere radio-blackout ionization tint during solar flares
    surface += vec3(1.15, 0.45, 0.12) * max(ndotlGeo, 0.0) * uDayBlackout * 0.55;

    float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), 4.6);
    surface += vec3(0.18, 0.52, 1.0) * fresnel * (0.05 + 0.55 * dayFactor);

    gl_FragColor = vec4(surface, 1.0);
  }
`;

const CLOUDS_FRAG = `
  uniform sampler2D uCloudsTex;
  uniform vec3 uSunPos;
  uniform float uCloudOffset;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunPos - vWorldPos);
    float ndotl = dot(N, L);
    float dayMask = smoothstep(-0.12, 0.22, ndotl);
    vec4 tex = texture2D(uCloudsTex, vUv + vec2(uCloudOffset, 0.0));
    vec3 cloudColor = vec3(0.95, 0.98, 1.0) * (0.02 + max(ndotl, 0.0) * 1.18);
    float alpha = tex.a * (0.16 + 0.74 * dayMask);
    gl_FragColor = vec4(cloudColor, alpha);
  }
`;

const ATMO_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const ATMO_FRAG = `
  uniform vec3 uSunPos;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunPos - vWorldPos);
    float radial = clamp(-dot(N, V) / 0.42, 0.0, 1.0);
    float rim = pow(radial, 2.2);
    float sunFacing = smoothstep(-0.3, 0.45, dot(N, L));
    float alpha = rim * (0.08 + 0.92 * sunFacing);
    vec3 skyBlue = mix(vec3(0.08, 0.34, 0.92), vec3(0.3, 0.74, 1.25), sunFacing);
    gl_FragColor = vec4(skyBlue * alpha * 0.95, alpha);
  }
`;

const AURORA_CURTAIN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_CURTAIN_FRAG = `
  uniform float uTime;
  uniform float uStorm;
  varying vec2 vUv;

  void main() {
    float verticalFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.65);
    float rays = 0.55 + 0.45 * sin(vUv.x * 56.0 + uTime * 2.8) * cos(vUv.x * 29.0 - uTime * 1.9);
    float flicker = 0.75 + 0.25 * sin(vUv.x * 12.0 + uTime * 1.1);

    vec3 lowerGreen = vec3(0.18, 1.42, 0.68);
    vec3 upperCrimson = vec3(1.32, 0.24, 0.68);
    vec3 col = mix(lowerGreen, upperCrimson, smoothstep(0.3, 0.92, vUv.y) * (0.35 + uStorm * 0.65));
    float alpha = verticalFade * rays * flicker * (0.24 + uStorm * 0.96);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const SHOCK_CAP_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;
  void main() {
    vUv = uv;
    vLocalDir = normalize(position);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const SHOCK_CAP_FRAG = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float forward = clamp(vLocalDir.x, 0.0, 1.0);
    float domeFade = smoothstep(0.64, 0.94, forward);
    float crest = smoothstep(0.72, 0.99, forward);
    float fresnel = pow(1.0 - abs(dot(N, V)), 1.35);
    float ripple = 0.78 + 0.22 * sin(vLocalDir.y * 18.0 + uTime * 4.5);
    float alpha = domeFade * (0.24 + crest * 0.55 + fresnel * 0.48) * ripple * uOpacity;
    gl_FragColor = vec4(uColor * (1.15 + fresnel * 0.65), alpha);
  }
`;

const BOW_SHIELD_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;
  void main() {
    vUv = uv;
    vLocalDir = normalize(position);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const BOW_SHIELD_FRAG = `
  uniform float uTime;
  uniform float uStorm;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float sunward = clamp(-vLocalDir.x, 0.0, 1.0);
    float domeFade = smoothstep(0.28, 0.76, sunward);
    float rim = pow(1.0 - abs(dot(N, V)), 1.9);
    float wave = 0.84 + 0.16 * sin(vLocalDir.y * 14.0 + uTime * 3.5);
    float alpha = domeFade * (0.14 + rim * 0.85) * wave * (0.26 + uStorm * 0.52);
    gl_FragColor = vec4(uColor * (1.05 + uStorm * 0.75), alpha);
  }
`;

function createSoftDotTexture() {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.38, "rgba(255,255,255,0.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function createSunGlowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const half = size / 2;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0.0, "rgba(255, 200, 120, 0.48)");
    g.addColorStop(0.28, "rgba(249, 115, 22, 0.16)");
    g.addColorStop(0.56, "rgba(180, 50, 10, 0.03)");
    g.addColorStop(0.88, "rgba(0, 0, 0, 0)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function createSolarCellTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#082040";
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = "#38bdf8";
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = "#cbd5e1";
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export default function SolarWindWarning3D({
  windSpeed,
  bz,
  focus,
  storyMode,
  onChangeFocus,
}: SolarWindWarning3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const sunLabelRef = useRef<HTMLButtonElement | null>(null);
  const l1LabelRef = useRef<HTMLButtonElement | null>(null);
  const earthLabelRef = useRef<HTMLButtonElement | null>(null);

  const stateRef = useRef({ windSpeed, bz, focus, storyMode });
  const zoomRef = useRef(1);
  const resetSeqRef = useRef(0);
  const touchOrbitRef = useRef(false);
  const [interacted, setInteracted] = useState(false);
  const [touchOrbitEnabled, setTouchOrbitEnabled] = useState(false);
  const isMobileOrCoarse = useIsMobileOrCoarse();

  useEffect(() => {
    stateRef.current = { windSpeed, bz, focus, storyMode };
  }, [windSpeed, bz, focus, storyMode]);

  useEffect(() => {
    touchOrbitRef.current = touchOrbitEnabled;
    const controls = controlsRef.current;
    const canvasEl = canvasElRef.current;
    if (!controls || !canvasEl) return;
    const locked = isMobileOrCoarse && !touchOrbitEnabled;
    controls.enabled = !locked;
    controls.enableZoom = isMobileOrCoarse ? touchOrbitEnabled : false;
    canvasEl.style.touchAction = locked ? "pan-y" : "none";
  }, [isMobileOrCoarse, touchOrbitEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const initialMobile =
      w < 768 ||
      window.matchMedia("(max-width: 767px)").matches ||
      window.matchMedia("(pointer: coarse)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      w < 768 ? (w >= h ? 44 : 50) : 40,
      w / h,
      0.1,
      180
    );
    camera.position.set(0.2, 1.95, 8.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !initialMobile || (window.devicePixelRatio || 1) < 2,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, initialMobile ? 1.25 : 2)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialMobile ? 1.14 : 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    canvasElRef.current = renderer.domElement;

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = initialMobile ? touchOrbitRef.current : false;
    controls.enablePan = false;
    controls.target.set(0.2, 0.0, 0.0);
    const lockTouchNow = initialMobile && !touchOrbitRef.current;
    controls.enabled = !lockTouchNow;
    renderer.domElement.style.touchAction = lockTouchNow ? "pan-y" : "none";

    const onStart = () => setInteracted(true);
    controls.addEventListener("start", onStart);

    // Lightweight half-res bloom on mobile (DPR <= 1.25) so solar bloom stays radiant without heavy GPU cost
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomRes = initialMobile
      ? new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)))
      : new THREE.Vector2(w, h);
    const bloomPass = new UnrealBloomPass(
      bloomRes,
      initialMobile ? 0.62 : 0.56,
      0.62,
      initialMobile ? 0.86 : 0.9
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const disposables: Array<{ dispose: () => void }> = [];

    // PBR NASA Textures
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string, wrapRepeat = true) => {
      const tex = loader.load(url);
      tex.wrapS = wrapRepeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      disposables.push(tex);
      return tex;
    };

    const sunTex = loadTex("/textures/sun-surface.jpg");
    const dayTex = loadTex("/textures/earth-day.jpg");
    const nightTex = loadTex("/textures/earth-night.png");
    const cloudsTex = loadTex("/textures/earth-clouds.png");
    const specTex = loadTex("/textures/earth-spec.jpg");
    const normalTex = loadTex("/textures/earth-normal.jpg");
    const dotTex = createSoftDotTexture();
    const sunGlowTex = createSunGlowTexture();
    const cellTex = createSolarCellTexture();
    disposables.push(dotTex, sunGlowTex, cellTex);

    // Multi-Temperature Spectral Starfield (~45% fewer ambient particles on mobile)
    const starCount = initialMobile ? 740 : 1350;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 30 + Math.random() * 52;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);

      const t = Math.random();
      if (t > 0.84) {
        starCol[i * 3] = 1.0;
        starCol[i * 3 + 1] = 0.84;
        starCol[i * 3 + 2] = 0.62;
      } else if (t > 0.58) {
        starCol[i * 3] = 0.72;
        starCol[i * 3 + 1] = 0.88;
        starCol[i * 3 + 2] = 1.0;
      } else {
        starCol[i * 3] = 0.92;
        starCol[i * 3 + 1] = 0.95;
        starCol[i * 3 + 2] = 1.0;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.22,
      map: dotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(starGeo, starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // 1. PHOTOREALISTIC SUN + CORONA + PROMINENCE LOOPS + X-RAY FLARE BEACON (X = -4.6)
    const sunPos = new THREE.Vector3(-4.6, 0, 0);
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(sunPos);
    scene.add(sunGroup);

    const sunGeo = new THREE.SphereGeometry(1.12, 72, 72);
    const sunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uActivity: { value: 0.2 },
        uFlareFlash: { value: 0 },
      },
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunGroup.add(sunMesh);

    const coronaGeo = new THREE.SphereGeometry(1.42, 64, 64);
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: CORONA_VERT,
      fragmentShader: CORONA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uActivity: { value: 0.2 },
      },
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    sunGroup.add(new THREE.Mesh(coronaGeo, coronaMat));

    const sunHaloMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xff9a3c,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sunHalo = new THREE.Sprite(sunHaloMat);
    sunHalo.scale.set(3.55, 3.55, 1);
    sunGroup.add(sunHalo);

    // Solar Flare Flash Sprite anchored to sunlit active region
    const flareSpriteMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xfff3c4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareSprite = new THREE.Sprite(flareSpriteMat);
    flareSprite.position.set(1.04, 0.18, 0.36);
    flareSprite.scale.set(1.6, 1.6, 1);
    sunGroup.add(flareSprite);

    const promMat = new THREE.MeshBasicMaterial({
      color: 0xff8c38,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(sunGeo, sunMat, coronaGeo, coronaMat, sunHaloMat, flareSpriteMat, promMat);

    for (const cfg of [
      { y: 0.36, z: 0.16, r: 0.24, rotX: 0.3 },
      { y: -0.28, z: -0.22, r: 0.2, rotX: -0.45 },
    ]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(1.02, cfg.y - cfg.r, cfg.z),
        new THREE.Vector3(1.38 + cfg.r * 0.5, cfg.y, cfg.z * 1.1),
        new THREE.Vector3(1.02, cfg.y + cfg.r, cfg.z)
      );
      const tGeo = new THREE.TubeGeometry(curve, 24, 0.014, 8, false);
      disposables.push(tGeo);
      const tube = new THREE.Mesh(tGeo, promMat);
      tube.rotation.x = cfg.rotX;
      sunGroup.add(tube);
    }

    // 2A. X-RAY / EUV LIGHT-SPEED WAVE RINGS (Solar Flare Story Mode)
    const flareWaveGeo = new THREE.RingGeometry(0.18, 0.24, 36);
    const flareWaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    disposables.push(flareWaveGeo);
    for (let i = 0; i < 3; i++) {
      const wMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(wMat);
      const wMesh = new THREE.Mesh(flareWaveGeo, wMat);
      wMesh.rotation.y = Math.PI * 0.5;
      scene.add(wMesh);
      flareWaves.push({ mesh: wMesh, mat: wMat, phase: i / 3 });
    }

    // 2B. VOLUMETRIC PROPAGATING CME SHOCKWAVE SHELLS + PLASMA CLOUD
    const capGeo = new THREE.SphereGeometry(
      1.1,
      40,
      28,
      Math.PI * 0.74,
      Math.PI * 0.52,
      Math.PI * 0.24,
      Math.PI * 0.52
    );
    disposables.push(capGeo);
    const shockCaps: {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      phase: number;
    }[] = [];
    for (let i = 0; i < 3; i++) {
      const capMat = new THREE.ShaderMaterial({
        vertexShader: SHOCK_CAP_VERT,
        fragmentShader: SHOCK_CAP_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.45 },
          uColor: { value: new THREE.Color(0xfbbf24) },
        },
        side: THREE.DoubleSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(capMat);
      const capMesh = new THREE.Mesh(capGeo, capMat);
      scene.add(capMesh);
      shockCaps.push({ mesh: capMesh, mat: capMat, phase: i / 3 });
    }

    // Hero Expanding CME Plasma Shell + Inner Dense Cloud (CME Story Mode)
    const cmeCloudGroup = new THREE.Group();
    scene.add(cmeCloudGroup);
    const cmeShellGeo = new THREE.SphereGeometry(
      1.25,
      44,
      32,
      Math.PI * 0.72,
      Math.PI * 0.56,
      Math.PI * 0.2,
      Math.PI * 0.6
    );
    const cmeShellMat = new THREE.ShaderMaterial({
      vertexShader: SHOCK_CAP_VERT,
      fragmentShader: SHOCK_CAP_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0xf97316) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cmeHeroMesh = new THREE.Mesh(cmeShellGeo, cmeShellMat);
    cmeCloudGroup.add(cmeHeroMesh);

    const cmeParticleCount = initialMobile ? 98 : 180;
    const cmePPos = new Float32Array(cmeParticleCount * 3);
    for (let i = 0; i < cmeParticleCount; i++) {
      const theta = (Math.random() - 0.5) * 1.1;
      const phi = (Math.random() - 0.5) * 1.1;
      const rad = 0.85 + Math.random() * 0.35;
      cmePPos[i * 3] = Math.cos(theta) * Math.cos(phi) * rad;
      cmePPos[i * 3 + 1] = Math.sin(phi) * rad;
      cmePPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * rad;
    }
    const cmePGeo = new THREE.BufferGeometry();
    cmePGeo.setAttribute("position", new THREE.BufferAttribute(cmePPos, 3));
    const cmePMat = new THREE.PointsMaterial({
      size: 0.085,
      map: dotTex,
      color: 0xfb923c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    cmeCloudGroup.add(new THREE.Points(cmePGeo, cmePMat));
    disposables.push(cmeShellGeo, cmeShellMat, cmePGeo, cmePMat);

    // 3. SUBDUED IMF HELICAL LINES + PARKER SPIRAL PROTON HIGHWAY (SEP Story Mode)
    const imfLines: {
      geo: THREE.BufferGeometry;
      mat: THREE.LineBasicMaterial;
      offset: number;
    }[] = [];
    const imfSamples = 84;
    for (let k = 0; k < 2; k++) {
      const pts = Array.from({ length: imfSamples }, () => new THREE.Vector3());
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.22,
      });
      disposables.push(geo, mat);
      scene.add(new THREE.Line(geo, mat));
      imfLines.push({ geo, mat, offset: k * Math.PI });
    }

    // Parker Spiral Western Limb Curve linking Sun (-3.55, 0.1, 0.72) -> Earth Polar Caps (+4.15, 0, 0)
    const parkerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.65, 0.08, 0.78),
      new THREE.Vector3(-1.45, 0.14, 1.38),
      new THREE.Vector3(1.15, 0.08, 1.18),
      new THREE.Vector3(2.95, 0.04, 0.56),
      new THREE.Vector3(4.15, 0.02, 0.0),
    ]);
    const parkerTubeGeo = new THREE.TubeGeometry(parkerCurve, 72, 0.035, 10, false);
    const parkerTubeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(parkerTubeGeo, parkerTubeMat));

    const parkerOuterGeo = new THREE.TubeGeometry(parkerCurve, 72, 0.09, 10, false);
    const parkerOuterMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(parkerOuterGeo, parkerOuterMat));

    // Fast High-Energy Proton Stream along Parker Spiral
    const sepCount = initialMobile ? 60 : 110;
    const sepT = Float32Array.from({ length: sepCount }, () => Math.random());
    const sepJitter = Array.from({ length: sepCount }, () => ({
      dy: (Math.random() - 0.5) * 0.16,
      dz: (Math.random() - 0.5) * 0.16,
      poleSign: Math.random() > 0.5 ? 1 : -1,
      spd: 0.75 + Math.random() * 0.65,
    }));
    const sepPos = new Float32Array(sepCount * 3);
    const sepGeo = new THREE.BufferGeometry();
    sepGeo.setAttribute("position", new THREE.BufferAttribute(sepPos, 3));
    const sepMat = new THREE.PointsMaterial({
      size: 0.085,
      map: dotTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(sepGeo, sepMat));
    disposables.push(
      parkerTubeGeo,
      parkerTubeMat,
      parkerOuterGeo,
      parkerOuterMat,
      sepGeo,
      sepMat
    );

    // 4. HIGH-DENSITY SOLAR WIND STREAM PARTICLES
    const windCount = initialMobile ? 185 : 340;
    const windT = Float32Array.from({ length: windCount }, () => Math.random());
    const windSpread = Array.from({ length: windCount }, () => ({
      y: (Math.random() - 0.5) * 1.15,
      z: (Math.random() - 0.5) * 1.15,
      mul: 0.78 + Math.random() * 0.58,
    }));
    const windPos = new Float32Array(windCount * 3);
    const windGeo = new THREE.BufferGeometry();
    windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      size: 0.052,
      map: dotTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(windGeo, windMat);
    scene.add(new THREE.Points(windGeo, windMat));

    // 5. DETAILED L1 SPACECRAFT ASSEMBLY + HALO ORBIT + RF BEAM (X = +1.55)
    const l1Pos = new THREE.Vector3(1.55, 0, 0);
    const l1Group = new THREE.Group();
    l1Group.position.copy(l1Pos);
    scene.add(l1Group);

    const haloOrbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      haloOrbitPts.push(
        new THREE.Vector3(Math.sin(a) * 0.09, Math.cos(a) * 0.44, Math.sin(a) * 0.34)
      );
    }
    const haloGeo = new THREE.BufferGeometry().setFromPoints(haloOrbitPts);
    const haloMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    disposables.push(haloGeo, haloMat);
    l1Group.add(new THREE.LineLoop(haloGeo, haloMat));

    const craftGroup = new THREE.Group();
    l1Group.add(craftGroup);

    const kaptonMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.82,
      roughness: 0.25,
      emissive: 0x451a03,
      emissiveIntensity: 0.35,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.22,
    });
    const cellMat = new THREE.MeshStandardMaterial({
      map: cellTex,
      metalness: 0.35,
      roughness: 0.25,
      emissive: 0x075985,
      emissiveIntensity: 0.32,
    });
    const busGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8);
    const yokeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.96, 8);
    const panelGeo = new THREE.BoxGeometry(0.14, 0.36, 0.012);
    const noseGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.12, 12);
    const dishMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.25,
      roughness: 0.65,
    });
    const dishGeo = new THREE.SphereGeometry(0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const pinGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8);
    disposables.push(
      kaptonMat,
      alloyMat,
      cellMat,
      dishMat,
      busGeo,
      yokeGeo,
      panelGeo,
      noseGeo,
      dishGeo,
      pinGeo
    );

    const craftBus = new THREE.Mesh(busGeo, kaptonMat);
    craftBus.rotation.z = Math.PI * 0.5;
    craftGroup.add(craftBus);

    craftGroup.add(new THREE.Mesh(yokeGeo, alloyMat));

    const panelTop = new THREE.Mesh(panelGeo, cellMat);
    panelTop.position.set(0, 0.3, 0);
    panelTop.rotation.y = 0.25;
    craftGroup.add(panelTop);

    const panelBot = new THREE.Mesh(panelGeo, cellMat);
    panelBot.position.set(0, -0.3, 0);
    panelBot.rotation.y = 0.25;
    craftGroup.add(panelBot);

    const instrNose = new THREE.Mesh(noseGeo, alloyMat);
    instrNose.rotation.z = Math.PI * 0.5;
    instrNose.position.set(-0.14, 0, 0);
    craftGroup.add(instrNose);

    const hgaDish = new THREE.Mesh(dishGeo, dishMat);
    hgaDish.rotation.z = Math.PI * 0.5;
    hgaDish.position.set(0.24, 0, 0);
    craftGroup.add(hgaDish);

    const feedPin = new THREE.Mesh(pinGeo, alloyMat);
    feedPin.rotation.z = Math.PI * 0.5;
    feedPin.position.set(0.2, 0, 0);
    craftGroup.add(feedPin);

    const scannerGeo = new THREE.RingGeometry(0.22, 0.25, 36);
    const scannerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });
    const scannerRing = new THREE.Mesh(scannerGeo, scannerMat);
    scannerRing.rotation.y = Math.PI * 0.5;
    l1Group.add(scannerRing);

    const l1AlertMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const l1AlertSprite = new THREE.Sprite(l1AlertMat);
    l1AlertSprite.scale.set(0.95, 0.95, 1);
    l1Group.add(l1AlertSprite);
    disposables.push(scannerGeo, scannerMat, l1AlertMat);

    scene.add(new THREE.AmbientLight(0x94a3b8, 0.75));
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 2.4);
    dirLight.position.set(-4.6, 1.5, 2.5);
    scene.add(dirLight);

    // 6. RADIO FREQUENCY (RF) TELEMETRY BEAM CONE & LIGHT-SPEED PULSES (L1 -> Earth)
    const beamConeGeo = new THREE.ConeGeometry(0.22, 2.0, 24, 1, true);
    const beamConeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamCone = new THREE.Mesh(beamConeGeo, beamConeMat);
    beamCone.rotation.z = Math.PI * 0.5;
    beamCone.position.set(2.72, 0, 0);
    scene.add(beamCone);

    const pulseGeo = new THREE.RingGeometry(0.03, 0.045, 24);
    disposables.push(beamConeGeo, beamConeMat, pulseGeo);
    const pulseCount = 5;
    const pulseRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    for (let i = 0; i < pulseCount; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(rMat);
      const rMesh = new THREE.Mesh(pulseGeo, rMat);
      rMesh.rotation.y = Math.PI * 0.5;
      scene.add(rMesh);
      pulseRings.push({ mesh: rMesh, mat: rMat, phase: i / pulseCount });
    }

    // 7. 4-LAYER PBR EARTH + IONOSPHERE RADIO GLOW + AURORA + MAGNETOSPHERE (X = +4.15)
    const earthPos = new THREE.Vector3(4.15, 0, 0);
    const earthGroup = new THREE.Group();
    earthGroup.position.copy(earthPos);
    scene.add(earthGroup);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = (23.4 * Math.PI) / 180;
    earthGroup.add(earthTilt);

    const earthGeo = new THREE.SphereGeometry(0.42, 72, 72);
    const earthSurfaceMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDayTex: { value: dayTex },
        uNightTex: { value: nightTex },
        uCloudsTex: { value: cloudsTex },
        uSpecTex: { value: specTex },
        uNormalTex: { value: normalTex },
        uSunPos: { value: sunPos },
        uCloudOffset: { value: 0 },
        uDayBlackout: { value: 0 },
      },
    });
    const earthSurface = new THREE.Mesh(earthGeo, earthSurfaceMat);
    earthTilt.add(earthSurface);

    const cloudsGeo = new THREE.SphereGeometry(0.427, 64, 64);
    const earthCloudsMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: CLOUDS_FRAG,
      uniforms: {
        uCloudsTex: { value: cloudsTex },
        uSunPos: { value: sunPos },
        uCloudOffset: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
    });
    const earthClouds = new THREE.Mesh(cloudsGeo, earthCloudsMat);
    earthTilt.add(earthClouds);

    const atmoGeo = new THREE.SphereGeometry(0.456, 64, 64);
    const earthAtmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERT,
      fragmentShader: ATMO_FRAG,
      uniforms: { uSunPos: { value: sunPos } },
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    earthTilt.add(new THREE.Mesh(atmoGeo, earthAtmoMat));

    // North & South 3D Volumetric Aurora Curtain Rings
    const auroraGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.12, 48, 1, true);
    const auroraGeoS = new THREE.CylinderGeometry(0.16, 0.22, 0.12, 48, 1, true);
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_CURTAIN_VERT,
      fragmentShader: AURORA_CURTAIN_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uStorm: { value: 0.2 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const northAurora = new THREE.Mesh(auroraGeo, auroraMat);
    northAurora.position.set(0, 0.425, 0);
    earthTilt.add(northAurora);

    const southAurora = new THREE.Mesh(auroraGeoS, auroraMat);
    southAurora.position.set(0, -0.425, 0);
    earthTilt.add(southAurora);

    // Polar Cap Radiation Glow Rings (SEP Story Mode)
    const polarCapGeo = new THREE.RingGeometry(0.08, 0.24, 32);
    const polarCapMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const northPolarCap = new THREE.Mesh(polarCapGeo, polarCapMat);
    northPolarCap.rotation.x = Math.PI * 0.5;
    northPolarCap.position.set(0, 0.415, 0);
    earthTilt.add(northPolarCap);

    const southPolarCap = new THREE.Mesh(polarCapGeo, polarCapMat);
    southPolarCap.rotation.x = Math.PI * 0.5;
    southPolarCap.position.set(0, -0.415, 0);
    earthTilt.add(southPolarCap);

    // Dayside Ionosphere Glow Ring (Solar Flare Story Mode)
    const ionoGeo = new THREE.SphereGeometry(
      0.47,
      36,
      24,
      Math.PI * 0.58,
      Math.PI * 0.84,
      Math.PI * 0.12,
      Math.PI * 0.76
    );
    const ionoMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    earthGroup.add(new THREE.Mesh(ionoGeo, ionoMat));

    disposables.push(
      earthGeo,
      earthSurfaceMat,
      cloudsGeo,
      earthCloudsMat,
      atmoGeo,
      earthAtmoMat,
      auroraGeo,
      auroraGeoS,
      auroraMat,
      polarCapGeo,
      polarCapMat,
      ionoGeo,
      ionoMat
    );

    // Swept-Back Asymmetric Dipole Magnetosphere Field Loops
    const dipoleLoops: {
      geo: THREE.BufferGeometry;
      mat: THREE.LineBasicMaterial;
      phi: number;
      L: number;
      isDayside: boolean;
    }[] = [];
    const dipoleSamples = 56;
    const dipoleAzimuths = [0, 0.63, 1.26, 1.88, 2.51, 3.14, 3.77, 4.4, 5.03, 5.65];
    for (const phi of dipoleAzimuths) {
      const pts = Array.from({ length: dipoleSamples }, () => new THREE.Vector3());
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const isDayside = Math.cos(phi) < 0;
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: isDayside ? 0.46 : 0.28,
      });
      disposables.push(geo, mat);
      earthGroup.add(new THREE.Line(geo, mat));
      dipoleLoops.push({ geo, mat, phi, L: isDayside ? 0.96 : 1.38, isDayside });
    }

    // Translucent Paraboloid Bow-Shock Shield Ahead of Earth
    const bowGeo = new THREE.SphereGeometry(
      0.92,
      40,
      32,
      -Math.PI * 0.44,
      Math.PI * 0.88,
      Math.PI * 0.14,
      Math.PI * 0.72
    );
    const bowShieldMat = new THREE.ShaderMaterial({
      vertexShader: BOW_SHIELD_VERT,
      fragmentShader: BOW_SHIELD_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uStorm: { value: 0.2 },
        uColor: { value: new THREE.Color(0x38bdf8) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bowShield = new THREE.Mesh(bowGeo, bowShieldMat);
    bowShield.position.set(-0.08, 0, 0);
    earthGroup.add(bowShield);
    disposables.push(bowGeo, bowShieldMat);

    // Responsive ResizeObserver
    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      const nextFov = nw < 768 ? (nw >= nh ? 44 : 50) : 40;
      if (camera.fov !== nextFov) {
        camera.fov = nextFov;
      }
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      const mob = nw < 768 || window.matchMedia("(pointer: coarse)").matches;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, mob ? 1.25 : 2)
      );
      renderer.setSize(nw, nh);
      composer.setSize(nw, nh);
      bloomPass.resolution.set(
        mob ? Math.max(1, Math.floor(nw * 0.5)) : nw,
        mob ? Math.max(1, Math.floor(nh * 0.5)) : nh
      );
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let animId = 0;
    let isInView = true;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastFocus = stateRef.current.focus;
    let lastStoryMode = stateRef.current.storyMode;
    let lastCamStoryMode = stateRef.current.storyMode;
    let lastReset = resetSeqRef.current;
    let modeTime = 0;
    let gliding = true;
    const goalTarget = new THREE.Vector3(0.2, 0, 0);
    const goalOffset = new THREE.Vector3(0.0, 1.95, 8.8);

    const sunLabelAnchor = new THREE.Vector3(-4.6, -1.48, 0);
    const l1LabelAnchor = new THREE.Vector3(1.55, w < 768 ? -0.92 : -0.78, 0);
    const earthLabelAnchor = new THREE.Vector3(4.15, -1.05, 0);
    const projVec = new THREE.Vector3();
    const sepVec = new THREE.Vector3();

    const projectLabel = (
      el: HTMLElement | null,
      anchor: THREE.Vector3,
      vw: number,
      vh: number
    ) => {
      if (!el) return;
      projVec.copy(anchor).project(camera);
      if (projVec.z > 1 || projVec.z < -1) {
        el.style.opacity = "0";
        return;
      }
      const rawX = (projVec.x * 0.5 + 0.5) * vw;
      const x = vw < 768 ? Math.max(38, Math.min(vw - 38, rawX)) : rawX;
      const y = (-projVec.y * 0.5 + 0.5) * vh;
      el.style.opacity = "1";
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, 0)`;
    };

    const animate = (now: number) => {
      if (!isInView) {
        animId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      modeTime += dt;

      const { windSpeed: curV, bz: curBz, focus: curFocus, storyMode: curMode } = stateRef.current;
      if (curMode !== lastStoryMode) {
        lastStoryMode = curMode;
        modeTime = 0;
      }

      const speedNorm = Math.max(0, Math.min(1, (curV - 340) / 560));
      const southNorm = Math.max(0, Math.min(1, (-curBz + 1) / 19));
      let stormLevel = Math.min(1, speedNorm * 0.45 + southNorm * 0.65);
      if (curMode === "g5") stormLevel = Math.max(stormLevel, 0.94);

      const flowCol =
        curMode === "sep"
          ? 0x38bdf8
          : curMode === "cme"
            ? 0xf97316
            : curBz <= -8
              ? 0xf43f5e
              : curBz <= -2
                ? 0xfb923c
                : 0xfbbf24;

      // Story-mode flare flash envelope (pulses smoothly on activation & every 4.2s)
      const flareCycle = (modeTime % 4.2) / 4.2;
      const flarePulse =
        curMode === "flare"
          ? Math.max(0.22, Math.exp(-flareCycle * 3.8) * 1.45)
          : 0;
      const waveReach = curMode === "flare" ? Math.min(1, flareCycle * 1.6) : 0;
      const ionoGlow =
        curMode === "flare"
          ? Math.max(0.18, Math.sin(Math.min(1, Math.max(0, (waveReach - 0.55) / 0.45)) * Math.PI) * 0.68)
          : 0;

      // Update Sun PBR & Corona shaders
      sunMesh.rotation.y = elapsed * 0.05;
      sunMat.uniforms.uTime.value = elapsed;
      sunMat.uniforms.uActivity.value = stormLevel;
      sunMat.uniforms.uFlareFlash.value = flarePulse;
      coronaMat.uniforms.uTime.value = elapsed;
      coronaMat.uniforms.uActivity.value = stormLevel + flarePulse * 0.35;
      sunHaloMat.opacity =
        (initialMobile ? 0.34 : 0.22) + stormLevel * 0.24 + flarePulse * 0.28;
      promMat.opacity = 0.35 + stormLevel * 0.55 + flarePulse * 0.35;
      flareSpriteMat.opacity = flarePulse * 0.85;
      flareSprite.scale.setScalar(1.3 + flarePulse * 1.15);

      // Update Flare light-speed wave rings
      for (const fw of flareWaves) {
        if (curMode === "flare") {
          const p = (modeTime * 0.72 + fw.phase) % 1;
          const x = -3.45 + p * 7.2;
          const s = 0.8 + p * 3.8;
          fw.mesh.position.set(x, 0, 0);
          fw.mesh.scale.setScalar(s);
          fw.mat.opacity = Math.sin(p * Math.PI) * 0.72;
        } else {
          fw.mat.opacity = 0;
        }
      }

      // Update Earth PBR + Cloud Shadow Drift + Aurora Curtains + Story Effects
      earthSurface.rotation.y = elapsed * 0.14 + 2.1;
      earthClouds.rotation.y = elapsed * 0.14 + 2.1;
      const cloudOffset = elapsed * 0.005;
      earthSurfaceMat.uniforms.uCloudOffset.value = cloudOffset;
      earthSurfaceMat.uniforms.uDayBlackout.value = ionoGlow;
      earthCloudsMat.uniforms.uCloudOffset.value = cloudOffset;
      ionoMat.opacity = ionoGlow * 0.48;

      auroraMat.uniforms.uTime.value = elapsed;
      auroraMat.uniforms.uStorm.value = stormLevel;
      const auroraScale = curMode === "g5" ? 1.38 : 0.92 + stormLevel * 0.38;
      northAurora.scale.set(auroraScale, 1 + stormLevel * 0.45, auroraScale);
      southAurora.scale.set(auroraScale, 1 + stormLevel * 0.45, auroraScale);

      // SEP Story Mode: Parker Spiral Flux Highway + Polar Cap Streams
      const sepAlpha = curMode === "sep" ? 1 : 0;
      parkerTubeMat.opacity = sepAlpha * (0.45 + 0.2 * Math.sin(elapsed * 4.0));
      parkerOuterMat.opacity = sepAlpha * 0.18;
      sepMat.opacity = sepAlpha * 0.95;
      polarCapMat.opacity = sepAlpha * (0.42 + 0.18 * Math.sin(elapsed * 5.2));
      if (sepAlpha > 0) {
        const sAttr = sepGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < sepCount; i++) {
          sepT[i] = (sepT[i] + dt * 0.85 * sepJitter[i].spd) % 1;
          const t = sepT[i];
          parkerCurve.getPoint(t, sepVec);
          // Funnel smoothly toward North or South polar cap near Earth (t > 0.84)
          const poleBlend = Math.max(0, (t - 0.82) / 0.18);
          const yOffset =
            sepJitter[i].dy * (1 - poleBlend) +
            poleBlend * sepJitter[i].poleSign * 0.43;
          const zOffset = sepJitter[i].dz * (1 - poleBlend * 0.7);
          sAttr.setXYZ(i, sepVec.x, sepVec.y + yOffset, sepVec.z + zOffset);
        }
        sAttr.needsUpdate = true;
      }

      // CME Launch Story Mode: Expanding Volumetric Ejecta Shell sweeping past L1 -> Earth
      let l1AlertBoost = 0;
      if (curMode === "cme") {
        const cmePhase = (modeTime * 0.24) % 1;
        const x = -3.75 + cmePhase * 7.65;
        const scale = 0.58 + cmePhase * 1.45;
        cmeCloudGroup.position.set(x, 0, 0);
        cmeCloudGroup.scale.set(scale * 0.72, scale, scale);
        cmeShellMat.uniforms.uTime.value = elapsed;
        cmeShellMat.uniforms.uOpacity.value = Math.sin(cmePhase * Math.PI) * 0.88;
        cmePMat.opacity = Math.sin(cmePhase * Math.PI) * 0.9;
        // Detect L1 crossing near x ≈ 1.55 (cmePhase ~ 0.62 - 0.78)
        if (x >= 1.1 && x <= 2.3) {
          l1AlertBoost = 1;
        }
      } else {
        cmeShellMat.uniforms.uOpacity.value = 0;
        cmePMat.opacity = 0;
      }

      // Update L1 Spacecraft subtle attitude, sweeping scan halo & L1 warning flash
      craftGroup.rotation.x = Math.sin(elapsed * 0.6) * 0.1;
      scannerMat.color.setHex(l1AlertBoost > 0 ? 0xfbbf24 : 0x38bdf8);
      scannerMat.opacity =
        (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 3.8))) + l1AlertBoost * 0.35;
      scannerRing.scale.setScalar(1 + 0.14 * Math.sin(elapsed * 3.8) + l1AlertBoost * 0.28);
      l1AlertMat.opacity = l1AlertBoost * (0.45 + 0.35 * Math.sin(elapsed * 12));

      // Update Ambient Volumetric Shockwave Shells
      const shockVel = 0.2 + speedNorm * 0.36;
      for (const cap of shockCaps) {
        cap.phase = (cap.phase + dt * shockVel) % 1;
        const x = -3.4 + cap.phase * 6.95;
        const scale = 0.6 + cap.phase * 0.95;
        cap.mesh.position.set(x, 0, 0);
        cap.mesh.scale.set(scale * 0.65, scale, scale);
        cap.mat.uniforms.uTime.value = elapsed;
        cap.mat.uniforms.uColor.value.setHex(flowCol);
        cap.mat.uniforms.uOpacity.value =
          Math.sin(cap.phase * Math.PI) *
          (curMode === "cme" ? 0.38 : 0.24 + stormLevel * 0.55);
      }

      // Update IMF Field Lines
      const freq = 1.3 + speedNorm * 0.9;
      const amp = 0.22 + southNorm * 0.32;
      for (const rib of imfLines) {
        const attr = rib.geo.getAttribute("position") as THREE.BufferAttribute;
        for (let s = 0; s < imfSamples; s++) {
          const u = s / (imfSamples - 1);
          const x = -3.45 + u * 6.9;
          const phase =
            u * Math.PI * 3.2 * freq - elapsed * (2.2 + speedNorm * 3.2) + rib.offset;
          const env = Math.sin(u * Math.PI) * amp;
          attr.setXYZ(s, x, Math.sin(phase) * env, Math.cos(phase) * env);
        }
        attr.needsUpdate = true;
        rib.mat.color.setHex(flowCol);
        rib.mat.opacity = curMode === "sep" ? 0.08 : 0.14 + stormLevel * 0.28;
      }

      // Update Solar Wind Particle Stream
      windMat.color.setHex(flowCol);
      const wAttr = windGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < windCount; i++) {
        windT[i] += dt * (0.28 + speedNorm * 0.55) * windSpread[i].mul;
        if (windT[i] > 1) windT[i] = 0;
        const t = windT[i];
        const x = -3.45 + t * 6.95;
        const spread = 0.38 + t * 0.72;
        wAttr.setXYZ(
          i,
          x,
          windSpread[i].y * spread,
          windSpread[i].z * spread
        );
      }
      wAttr.needsUpdate = true;

      // Update Speed-of-Light RF Telemetry Pulses (L1 -> Earth)
      const rfRate = l1AlertBoost > 0 || curMode === "cme" ? 1.85 : 1.15;
      for (const ring of pulseRings) {
        ring.phase = (ring.phase + dt * rfRate) % 1;
        ring.mesh.position.set(1.75 + ring.phase * 1.85, 0, 0);
        const s = 0.8 + ring.phase * 1.8;
        ring.mesh.scale.setScalar(s);
        ring.mat.color.setHex(l1AlertBoost > 0 ? 0xfde047 : 0x7dd3fc);
        ring.mat.opacity = Math.sin(ring.phase * Math.PI) * (l1AlertBoost > 0 ? 0.95 : 0.75);
      }

      // Update Swept-Back Asymmetric Magnetosphere + Bow-Shock Shield
      const daysideComp = 1.0 - stormLevel * 0.38;
      bowShield.scale.set(daysideComp, 0.94 + stormLevel * 0.16, 0.94 + stormLevel * 0.16);
      bowShieldMat.uniforms.uTime.value = elapsed;
      bowShieldMat.uniforms.uStorm.value = stormLevel;
      bowShieldMat.uniforms.uColor.value.setHex(
        stormLevel > 0.56 ? 0xf43f5e : 0x38bdf8
      );

      for (const loop of dipoleLoops) {
        const attr = loop.geo.getAttribute("position") as THREE.BufferAttribute;
        const compress = loop.isDayside ? daysideComp : 1.0 + stormLevel * 0.28;
        for (let s = 0; s < dipoleSamples; s++) {
          const lat = -Math.PI * 0.42 + (s / (dipoleSamples - 1)) * Math.PI * 0.84;
          const r = Math.max(0.43, loop.L * compress * Math.cos(lat) * Math.cos(lat));
          let x = r * Math.cos(lat) * Math.cos(loop.phi);
          const y = r * Math.sin(lat);
          const z = r * Math.cos(lat) * Math.sin(loop.phi);
          if (!loop.isDayside && x > 0) {
            x += (x * x) * (0.35 + stormLevel * 0.5);
          }
          attr.setXYZ(s, x, y, z);
        }
        attr.needsUpdate = true;
        loop.mat.color.setHex(
          loop.isDayside && stormLevel > 0.55 ? 0xfbbf24 : 0x38bdf8
        );
      }

      // Camera Focus Transitions
      const vwNow = container.clientWidth || window.innerWidth;
      const vhNow = container.clientHeight || window.innerHeight;
      const isMobileFrame = vwNow < 768 || vwNow < vhNow;

      if (
        curFocus !== lastFocus ||
        curMode !== lastCamStoryMode ||
        resetSeqRef.current !== lastReset
      ) {
        lastFocus = curFocus;
        lastCamStoryMode = curMode;
        lastReset = resetSeqRef.current;
        gliding = true;
      }

      if (isMobileFrame) {
        if (curFocus === "sun" || (curFocus === "corridor" && curMode === "flare")) {
          goalTarget.set(-3.1, 0.0, 0);
          goalOffset.set(0.45, 0.9, 6.2 / zoomRef.current);
        } else if (curFocus === "l1") {
          goalTarget.set(1.75, 0.0, 0);
          goalOffset.set(-0.35, 1.0, 4.2 / zoomRef.current);
        } else if (
          curFocus === "earth" ||
          (curFocus === "corridor" && curMode === "g5")
        ) {
          goalTarget.set(3.9, 0.0, 0);
          goalOffset.set(-0.7, 0.9, 3.8 / zoomRef.current);
        } else if (curMode === "sep") {
          goalTarget.set(0.25, 0.0, 0.25);
          goalOffset.set(0.3, 3.0, 12.8 / zoomRef.current);
        } else if (curMode === "cme") {
          goalTarget.set(0.75, 0.0, 0);
          goalOffset.set(-0.5, 2.4, 11.4 / zoomRef.current);
        } else {
          // Fit full Sun + corona (-6.0), L1 (+1.55), and Earth magnetosphere (+5.6) cleanly in compact 38svh mobile frame
          goalTarget.set(-0.2, 0.0, 0);
          goalOffset.set(
            0.0,
            vwNow >= vhNow ? 1.85 : 2.2,
            (vwNow >= vhNow ? 13.8 : 15.6) / zoomRef.current
          );
        }
      } else if (curFocus === "corridor") {
        goalTarget.set(-0.15, 0, 0);
        goalOffset.set(0.0, 1.95, 8.8 / zoomRef.current);
      } else if (curFocus === "sun") {
        goalTarget.set(-3.9, 0, 0);
        goalOffset.set(0.3, 0.65, 3.85 / zoomRef.current);
      } else if (curFocus === "l1") {
        goalTarget.set(1.9, 0, 0);
        goalOffset.set(-0.25, 0.85, 2.75 / zoomRef.current);
      } else {
        goalTarget.set(4.05, 0, 0);
        goalOffset.set(-0.65, 0.72, 2.75 / zoomRef.current);
      }

      if (gliding) {
        const a = 1 - Math.exp(-dt * 4.8);
        controls.target.lerp(goalTarget, a);
        const wantPos = new THREE.Vector3().addVectors(goalTarget, goalOffset);
        camera.position.lerp(wantPos, a);
        if (camera.position.distanceTo(wantPos) < 0.025) gliding = false;
      }

      controls.update();
      composer.render();

      const vw = container.clientWidth;
      const vh = container.clientHeight;
      projectLabel(sunLabelRef.current, sunLabelAnchor, vw, vh);
      projectLabel(l1LabelRef.current, l1LabelAnchor, vw, vh);
      projectLabel(earthLabelRef.current, earthLabelAnchor, vw, vh);

      if (isInView) {
        animId = requestAnimationFrame(animate);
      } else {
        animId = 0;
      }
    };

    const interObs = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible && !isInView) {
          isInView = true;
          lastTs = performance.now();
          if (!animId) animId = requestAnimationFrame(animate);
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
    interObs.observe(container);

    animId = requestAnimationFrame(animate);

    return () => {
      interObs.disconnect();
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      controls.removeEventListener("start", onStart);
      controls.dispose();
      controlsRef.current = null;
      canvasElRef.current = null;
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      for (const item of disposables) item.dispose();
    };
  }, []);

  const handleReset = () => {
    zoomRef.current = 1;
    resetSeqRef.current += 1;
    setInteracted(false);
    onChangeFocus?.("corridor");
  };

  const adjustZoom = (factor: number) => {
    zoomRef.current = Math.max(0.65, Math.min(2.2, zoomRef.current * factor));
    resetSeqRef.current += 1;
    setInteracted(true);
  };

  const touchLocked = isMobileOrCoarse && !touchOrbitEnabled;

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div
        ref={containerRef}
        style={{ touchAction: touchLocked ? "pan-y" : "none" }}
        className={`h-full w-full ${
          touchLocked ? "" : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* Interactive 3D-Projected Telemetry Callouts (Shortened on Mobile to Prevent Collisions) */}
      <button
        ref={sunLabelRef}
        type="button"
        onClick={() => onChangeFocus?.("sun")}
        className="absolute top-0 left-0 z-10 cursor-pointer font-mono text-[10px] tracking-widest text-amber-200/85 uppercase transition hover:text-amber-200"
      >
        <span className="md:hidden">Sun</span>
        <span className="hidden md:inline">Sun Corona · Source</span>
      </button>
      <button
        ref={l1LabelRef}
        type="button"
        onClick={() => onChangeFocus?.("l1")}
        className="absolute top-0 left-0 z-10 cursor-pointer font-mono text-[10px] tracking-widest text-sky-300/90 uppercase transition hover:text-sky-200"
      >
        <span className="md:hidden">L1</span>
        <span className="hidden md:inline">L1 Buoy · 1.5M km</span>
      </button>
      <button
        ref={earthLabelRef}
        type="button"
        onClick={() => onChangeFocus?.("earth")}
        className="absolute top-0 left-0 z-10 cursor-pointer font-mono text-[10px] tracking-widest text-slate-300/90 uppercase transition hover:text-white"
      >
        <span className="md:hidden">Earth</span>
        <span className="hidden md:inline">Earth Magnetosphere</span>
      </button>

      {/* Camera Zoom Controls */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 md:top-auto md:right-6 md:bottom-32">
        {isMobileOrCoarse && (
          <button
            type="button"
            aria-pressed={touchOrbitEnabled}
            onClick={() => setTouchOrbitEnabled((v) => !v)}
            className={`ops-inset inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition md:hidden ${
              touchOrbitEnabled
                ? "border-amber-400/55 bg-amber-500/20 text-amber-100"
                : "bg-[#111318]/90 text-slate-200 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {touchOrbitEnabled ? (
              <>
                <Lock className="h-3.5 w-3.5 text-amber-300" />
                <span>Lock Scroll</span>
              </>
            ) : (
              <>
                <Orbit className="h-3.5 w-3.5 text-sky-300" />
                <span>Orbit 3D</span>
              </>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => adjustZoom(1.22)}
          aria-label="Zoom in 3D simulation"
          className="ops-inset hidden cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:text-white md:inline-flex"
          title="Zoom in"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(0.82)}
          aria-label="Zoom out 3D simulation"
          className="ops-inset hidden cursor-pointer rounded-lg p-1.5 text-slate-300 transition hover:text-white md:inline-flex"
          title="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        {interacted && (
          <button
            type="button"
            onClick={handleReset}
            className="ops-inset inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
