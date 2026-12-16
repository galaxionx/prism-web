"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Eye, EyeOff, Lock, Orbit, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useIsMobileOrCoarse } from "@/hooks/useIsMobile";

export type CosmosCameraPreset = "heliosphere" | "sun" | "earth";

interface SpaceCosmosWebGLProps {
  kp?: number;
  flowSpeed?: number;
  bz?: number;
  pDyn?: number;
  flareProb?: number;
  preset: CosmosCameraPreset;
  zenMode?: boolean;
  onChangePreset?: (preset: CosmosCameraPreset) => void;
  onToggleZen?: () => void;
  hideFloatingControls?: boolean;
  touchOrbitEnabledProp?: boolean;
  onChangeTouchOrbit?: (enabled: boolean) => void;
}

const SUN_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const SUN_FRAG = `
  uniform sampler2D uSunTex;
  uniform float uTime;
  uniform float uFlareProb;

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

    // 3D boiling plasma turbulence so granules stay crisp at any zoom
    float turb = fbm(vLocalPos * 6.5 + vec3(uTime * 0.08, -uTime * 0.05, uTime * 0.06));
    float fineCells = fbm(vLocalPos * 18.0 - vec3(uTime * 0.14, uTime * 0.11, 0.0));

    vec2 uvA = vUv + vec2(uTime * 0.004 + (turb - 0.5) * 0.012, (fineCells - 0.5) * 0.008);
    vec2 uvB = vUv - vec2(uTime * 0.003, 0.0);
    vec3 texA = pow(texture2D(uSunTex, uvA).rgb, vec3(2.2));
    vec3 texB = pow(texture2D(uSunTex, uvB).rgb, vec3(2.2));
    vec3 baseLin = mix(texA, texB, 0.35);

    // Extract high-contrast granulation luminance (separating dark convection lanes from blazing plasma)
    float lum = dot(baseLin, vec3(0.299, 0.587, 0.114));
    float gran = clamp((lum - 0.16) / 0.58, 0.0, 1.0);
    gran = clamp(gran + (fineCells - 0.5) * 0.32 + (turb - 0.5) * 0.24, 0.0, 1.0);

    // Physical blackbody solar palette: dark umbra -> crimson-orange -> amber -> white-hot flare cores
    vec3 darkUmbra = vec3(0.08, 0.008, 0.001);
    vec3 midPlasma = vec3(0.88, 0.18, 0.015);
    vec3 brightGranule = vec3(1.55, 0.72, 0.12);
    vec3 flareCore = vec3(3.1, 2.35, 1.35) * (1.0 + uFlareProb * 0.45);

    vec3 solarColor = mix(darkUmbra, midPlasma, smoothstep(0.02, 0.38, gran));
    solarColor = mix(solarColor, brightGranule, smoothstep(0.35, 0.74, gran));
    solarColor = mix(solarColor, flareCore, smoothstep(0.72, 0.98, gran));

    // Authentic astrophysical limb darkening
    float limbDark = pow(ndotv, 0.58);
    solarColor *= mix(0.38, 1.12, limbDark);

    // Thin incandescent chromosphere rim
    float rim = pow(1.0 - ndotv, 4.5);
    solarColor += vec3(1.35, 0.34, 0.04) * rim * (0.85 + uFlareProb * 0.7);

    gl_FragColor = vec4(solarColor, 1.0);
  }
`;

const CORONA_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const CORONA_FRAG = `
  uniform float uTime;
  uniform float uFlareProb;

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
    // BackSide shell: view angle aligns near center and fades smoothly to zero at outer boundary
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float radial = clamp(-dot(N, V) / 0.62, 0.0, 1.0);

    float wisp = noise3(normalize(vLocalPos) * 5.2 + vec3(uTime * 0.12, -uTime * 0.09, uTime * 0.07));
    float intensity = pow(radial, 2.3) * (0.72 + 0.45 * wisp) * (0.9 + uFlareProb * 0.6);

    vec3 col = mix(vec3(0.95, 0.25, 0.03), vec3(1.55, 0.78, 0.22), radial);
    gl_FragColor = vec4(col * intensity, intensity * 0.85);
  }
`;

const EARTH_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vTangentWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    // Approximate east-west sphere tangent
    vec3 localT = normalize(vec3(-position.z, 0.0, position.x + 0.0001));
    vTangentWorld = normalize(mat3(modelMatrix) * localT);
    gl_Position = projectionMatrix * viewMatrix * world;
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

  varying vec3 vNormalWorld;
  varying vec3 vTangentWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 geoN = normalize(vNormalWorld);
    vec3 T = normalize(vTangentWorld - geoN * dot(geoN, vTangentWorld));
    vec3 B = cross(geoN, T);

    // Topographic relief normal mapping
    vec3 nMap = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(geoN + T * nMap.x * 0.55 + B * nMap.y * 0.55);

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunPos - vWorldPos);

    float ndotlGeo = dot(geoN, L);
    float ndotl = dot(N, L);

    float dayFactor = smoothstep(-0.08, 0.16, ndotlGeo);
    float twilight = smoothstep(-0.15, 0.01, ndotlGeo) * (1.0 - smoothstep(0.01, 0.16, ndotlGeo));

    // Convert NASA textures to physical linear space
    vec3 dayAlbedo = pow(texture2D(uDayTex, vUv).rgb, vec3(2.2));
    float oceanMask = texture2D(uSpecTex, vUv).r;

    // Extract crisp golden city lights and discard background blue tint
    vec3 nightRaw = texture2D(uNightTex, vUv).rgb;
    vec3 nightLights = pow(max(nightRaw - vec3(0.14), vec3(0.0)) * 1.18, vec3(2.0));
    float nightMask = 1.0 - smoothstep(-0.12, 0.08, ndotlGeo);

    // Cloud shadow projection onto Earth surface
    vec2 cloudUv = vUv + vec2(uCloudOffset, 0.0);
    float cloudShadow = texture2D(uCloudsTex, cloudUv - vec2(0.0028, 0.0018)).a;

    // Physical sunlit diffuse + sharp ocean sun-glint
    float diffuse = max(ndotl, 0.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(geoN, H), 0.0), 54.0) * oceanMask * (1.0 - cloudShadow * 0.85) * 0.72 * dayFactor;

    vec3 dayLit = dayAlbedo * (0.012 + diffuse * 1.32) * (1.0 - cloudShadow * 0.34)
                + vec3(1.15, 1.04, 0.9) * spec;

    // Night hemisphere: near-black land/oceans + warm glowing city networks
    vec3 nightLit = dayAlbedo * 0.006 + nightLights * vec3(1.85, 1.15, 0.48) * nightMask * (1.0 - cloudShadow * 0.7);

    vec3 surface = mix(nightLit, dayLit, dayFactor);

    // Warm orange atmospheric refraction along the terminator
    surface += vec3(0.65, 0.22, 0.05) * twilight * 0.12;

    // Subtle sunlit inner limb haze (kept tight so oceans stay deep sapphire)
    float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), 4.6);
    surface += vec3(0.18, 0.52, 1.0) * fresnel * (0.04 + 0.55 * dayFactor);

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

    vec2 cloudUv = vUv + vec2(uCloudOffset, 0.0);
    vec4 tex = texture2D(uCloudsTex, cloudUv);

    // Sunlit white clouds; nearly invisible dark silhouette on night side
    vec3 cloudColor = vec3(0.95, 0.98, 1.0) * (0.02 + max(ndotl, 0.0) * 1.18);
    float alpha = tex.a * (0.18 + 0.72 * dayMask);

    gl_FragColor = vec4(cloudColor, alpha);
  }
`;

const ATMO_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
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

    // BackSide outer Rayleigh shell: brightest right at Earth's horizon, fading to zero at outer rim
    float radial = clamp(-dot(N, V) / 0.40, 0.0, 1.0);
    float rim = pow(radial, 2.2);
    float sunFacing = smoothstep(-0.3, 0.45, dot(N, L));
    float alpha = rim * (0.06 + 0.94 * sunFacing);

    vec3 skyBlue = mix(vec3(0.08, 0.32, 0.88), vec3(0.28, 0.72, 1.2), sunFacing);
    gl_FragColor = vec4(skyBlue * alpha * 0.95, alpha);
  }
`;

const AURORA_VERT = `
  varying vec3 vLocalPos;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vLocalPos = normalize(position);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const AURORA_FRAG = `
  uniform float uTime;
  uniform float uKp;
  uniform vec3 uSunPos;

  varying vec3 vLocalPos;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunPos - vWorldPos);
    float nightMask = 1.0 - smoothstep(-0.25, 0.15, dot(N, L)) * 0.8;

    float absLat = abs(vLocalPos.y);
    float ovalLat = 0.89 - clamp(uKp, 0.0, 9.0) * 0.015;
    float band = exp(-pow((absLat - ovalLat) / 0.025, 2.0));

    float waves = sin(vUv.x * 48.0 + uTime * 2.3) * 0.5 + 0.5;
    float shimmer = cos(vUv.x * 23.0 - uTime * 1.4) * 0.5 + 0.5;
    float intensity = band * (0.35 + 0.65 * waves * shimmer) * nightMask * (0.3 + uKp * 0.14);

    vec3 green = vec3(0.14, 1.15, 0.56);
    vec3 crimson = vec3(1.15, 0.22, 0.52);
    vec3 col = mix(green, crimson, clamp((uKp - 4.5) / 4.5, 0.0, 1.0));

    gl_FragColor = vec4(col * intensity, intensity);
  }
`;

function createGlowSpriteTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255, 240, 200, 1)");
    g.addColorStop(0.2, "rgba(255, 175, 80, 0.55)");
    g.addColorStop(0.5, "rgba(234, 88, 12, 0.16)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createCircleSpriteTexture() {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.4, "rgba(255, 255, 255, 0.65)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export default function SpaceCosmosWebGL({
  kp = 1.2,
  flowSpeed = 370,
  bz = -0.2,
  pDyn = 0.6,
  flareProb = 0.08,
  preset,
  zenMode = false,
  onChangePreset,
  onToggleZen,
  hideFloatingControls = false,
  touchOrbitEnabledProp,
  onChangeTouchOrbit,
}: SpaceCosmosWebGLProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const metricsRef = useRef({ kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode });
  const zoomMulRef = useRef(1);
  const resetTriggerRef = useRef(0);
  const touchOrbitRef = useRef(false);
  const [interacted, setInteracted] = useState(false);
  const [internalTouchOrbit, setInternalTouchOrbit] = useState(false);
  const isMobileOrCoarse = useIsMobileOrCoarse();
  const touchOrbitEnabled = touchOrbitEnabledProp ?? internalTouchOrbit;
  const setTouchOrbitEnabled = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved =
      typeof next === "function" ? next(touchOrbitEnabled) : next;
    if (onChangeTouchOrbit) {
      onChangeTouchOrbit(resolved);
    } else {
      setInternalTouchOrbit(resolved);
    }
  };

  useEffect(() => {
    metricsRef.current = { kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode };
  }, [kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode]);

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

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const initialMobile =
      width < 768 ||
      window.matchMedia("(max-width: 767px)").matches ||
      window.matchMedia("(pointer: coarse)").matches;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      width < 768 ? 44 : 40,
      width / height,
      0.1,
      200
    );
    camera.position.set(-0.85, 1.05, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !initialMobile || (window.devicePixelRatio || 1) < 2,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, initialMobile ? 1.25 : 2)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialMobile ? 1.12 : 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    canvasElRef.current = renderer.domElement;

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = initialMobile ? touchOrbitRef.current : false;
    controls.enablePan = false;
    controls.target.set(-0.85, 0.05, -0.4);
    const lockTouchNow = initialMobile && !touchOrbitRef.current;
    controls.enabled = !lockTouchNow;
    renderer.domElement.style.touchAction = lockTouchNow ? "pan-y" : "none";

    const onControlStart = () => setInteracted(true);
    controls.addEventListener("start", onControlStart);

    // Post-processing with half-resolution bloom on mobile (DPR <= 1.25) so Sun keeps full golden radiance at 60fps
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomRes = initialMobile
      ? new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)))
      : new THREE.Vector2(width, height);
    const bloomPass = new UnrealBloomPass(
      bloomRes,
      initialMobile ? 0.64 : 0.58,
      0.65,
      initialMobile ? 0.88 : 0.94
    );
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    // Textures
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string, wrapRepeat = true) => {
      const tex = loader.load(url);
      tex.wrapS = wrapRepeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return tex;
    };

    const sunTex = loadTex("/textures/sun-surface.jpg");
    const dayTex = loadTex("/textures/earth-day.jpg");
    const nightTex = loadTex("/textures/earth-night.png");
    const cloudsTex = loadTex("/textures/earth-clouds.png");
    const specTex = loadTex("/textures/earth-spec.jpg");
    const normalTex = loadTex("/textures/earth-normal.jpg");

    const glowSpriteTex = createGlowSpriteTexture();
    const particleTex = createCircleSpriteTexture();

    // 1. Deep Space Starfield (~45% fewer ambient particles on mobile)
    const starCount = initialMobile ? 660 : 1200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 32 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const temp = Math.random();
      if (temp > 0.82) {
        starCol[i * 3] = 1.0;
        starCol[i * 3 + 1] = 0.85;
        starCol[i * 3 + 2] = 0.62;
      } else if (temp > 0.6) {
        starCol[i * 3] = 0.72;
        starCol[i * 3 + 1] = 0.86;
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
      size: 0.24,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 2. Sun Group (Core + Volumetric BackSide Corona + Soft Halo Sprite)
    const sunPos = new THREE.Vector3(-0.15, 0.14, 0.2);
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(sunPos);
    scene.add(sunGroup);

    const sunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareProb: { value: 0.1 },
      },
    });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(1.22, 72, 72), sunMat);
    sunGroup.add(sunMesh);

    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: CORONA_VERT,
      fragmentShader: CORONA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uFlareProb: { value: 0.1 },
      },
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coronaMesh = new THREE.Mesh(new THREE.SphereGeometry(1.52, 64, 64), coronaMat);
    sunGroup.add(coronaMesh);

    const haloSpriteMat = new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xffa040,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloSpriteMat);
    haloSprite.scale.set(5.8, 5.8, 1);
    sunGroup.add(haloSprite);

    // 3. Wide Elliptical Solar-Terrestrial Orbit Path
    const orbitA = 4.4;
    const orbitB = 2.8;
    const orbitPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      orbitPoints.push(
        new THREE.Vector3(
          sunPos.x + Math.cos(a) * orbitA,
          sunPos.y + Math.sin(a) * -0.22,
          sunPos.z + Math.sin(a) * orbitB
        )
      );
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.2,
    });
    const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
    scene.add(orbitLine);

    // 4. Photorealistic 4-Layer Earth Group (proportional planet scale & 23.4 deg Axial Tilt)
    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = (23.4 * Math.PI) / 180;
    earthGroup.add(earthTilt);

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
      },
    });
    const earthSurface = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 72, 72),
      earthSurfaceMat
    );
    earthTilt.add(earthSurface);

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
    const earthClouds = new THREE.Mesh(
      new THREE.SphereGeometry(0.305, 64, 64),
      earthCloudsMat
    );
    earthTilt.add(earthClouds);

    const earthAtmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERT,
      fragmentShader: ATMO_FRAG,
      uniforms: {
        uSunPos: { value: sunPos },
      },
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const earthAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(0.326, 64, 64),
      earthAtmoMat
    );
    earthTilt.add(earthAtmo);

    const earthAuroraMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uKp: { value: 1.5 },
        uSunPos: { value: sunPos },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const earthAurora = new THREE.Mesh(
      new THREE.SphereGeometry(0.309, 64, 64),
      earthAuroraMat
    );
    earthTilt.add(earthAurora);

    // 5. Magnetopause Bow Shock Ribs scaled cleanly to Earth
    const bowShockGroup = new THREE.Group();
    earthGroup.add(bowShockGroup);
    const bowRibsMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    for (const phi of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 20; s++) {
        const r = (s / 20) * 0.52;
        const forward = 0.45 - r * r * 2.1;
        pts.push(
          new THREE.Vector3(-forward, Math.cos(phi) * r, Math.sin(phi) * r)
        );
      }
      const rib = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), bowRibsMat);
      bowShockGroup.add(rib);
    }

    // 6. L1 Sentinel Satellite + Dashed Telemetry Link
    const l1Group = new THREE.Group();
    scene.add(l1Group);
    const l1Core = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    l1Group.add(l1Core);
    const l1Ring = new THREE.Mesh(
      new THREE.RingGeometry(0.042, 0.056, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    l1Group.add(l1Ring);

    const linkGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const linkMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.07,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.48,
    });
    const linkLine = new THREE.Line(linkGeo, linkMat);
    scene.add(linkLine);

    // 7. Solar Wind Particle Stream across wide Sun-Earth corridor
    const windCount = initialMobile ? 82 : 150;
    const windProgress = Float32Array.from({ length: windCount }, () => Math.random());
    const windSpread = Array.from({ length: windCount }, () => ({
      lat: (Math.random() - 0.5) * 1.15,
      lon: (Math.random() - 0.5) * 1.15,
      mul: 0.75 + Math.random() * 0.65,
    }));
    const windPos = new Float32Array(windCount * 3);
    const windGeo = new THREE.BufferGeometry();
    windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      size: 0.048,
      map: particleTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const windPoints = new THREE.Points(windGeo, windMat);
    scene.add(windPoints);

    // Responsive ResizeObserver
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextFov = w < 768 ? 44 : 40;
      if (camera.fov !== nextFov) {
        camera.fov = nextFov;
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const mob = w < 768 || window.matchMedia("(pointer: coarse)").matches;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, mob ? 1.25 : 2)
      );
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(
        mob ? Math.max(1, Math.floor(w * 0.5)) : w,
        mob ? Math.max(1, Math.floor(h * 0.5)) : h
      );
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let animId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastPreset = metricsRef.current.preset;
    let lastZen = metricsRef.current.zenMode;
    let lastReset = resetTriggerRef.current;
    let isGliding = true;

    const goalTarget = new THREE.Vector3(-0.85, 0.05, -0.4);
    const goalCameraOffset = new THREE.Vector3(0.0, 1.0, 9.6);

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const {
        kp: curKp,
        flowSpeed: curSpeed,
        bz: curBz,
        pDyn: curPdyn,
        flareProb: curFlare,
        preset: curPreset,
        zenMode: curZen,
      } = metricsRef.current;

      // Gentle orbital motion starting at wide ~4.1-unit separation in a ~60% sunlit gibbous phase
      const orbitAngle = -0.52 + Math.sin(elapsed * 0.035) * 0.08;
      const earthPos = new THREE.Vector3(
        sunPos.x + Math.cos(orbitAngle) * orbitA,
        sunPos.y + Math.sin(orbitAngle) * -0.22,
        sunPos.z + Math.sin(orbitAngle) * orbitB
      );
      earthGroup.position.copy(earthPos);

      // Rotate Sun & Earth authentically
      sunMesh.rotation.y = elapsed * 0.045;
      earthSurface.rotation.y = elapsed * 0.11 + 2.2;
      earthClouds.rotation.y = elapsed * 0.11 + 2.2;
      earthAurora.rotation.y = elapsed * 0.11 + 2.2;

      const cloudOffset = elapsed * 0.004;
      sunMat.uniforms.uTime.value = elapsed;
      sunMat.uniforms.uFlareProb.value = curFlare;
      coronaMat.uniforms.uTime.value = elapsed;
      coronaMat.uniforms.uFlareProb.value = curFlare;
      haloSpriteMat.opacity =
        (initialMobile ? 0.82 : 0.65) + curFlare * 0.35;

      earthSurfaceMat.uniforms.uCloudOffset.value = cloudOffset;
      earthCloudsMat.uniforms.uCloudOffset.value = cloudOffset;
      earthAuroraMat.uniforms.uTime.value = elapsed;
      earthAuroraMat.uniforms.uKp.value = curKp;

      // Orient Bow Shock toward the Sun & compress by dynamic pressure
      const toSun = new THREE.Vector3().subVectors(sunPos, earthPos).normalize();
      bowShockGroup.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), toSun);
      const bowCompression = Math.max(
        0.65,
        Math.min(1.18, 1.02 - Math.log10(Math.max(0.3, curPdyn)) * 0.16)
      );
      bowShockGroup.scale.setScalar(bowCompression);
      bowRibsMat.color.setHex(curKp >= 5 ? 0xf43f5e : 0x38bdf8);

      // Position L1 Sentinel ahead of Earth's magnetosphere along the Sun-Earth line
      const l1Pos = new THREE.Vector3().lerpVectors(sunPos, earthPos, 0.84);
      l1Group.position.copy(l1Pos);
      l1Ring.lookAt(camera.position);

      const linkPosAttr = linkGeo.getAttribute("position") as THREE.BufferAttribute;
      linkPosAttr.setXYZ(0, l1Pos.x, l1Pos.y, l1Pos.z);
      linkPosAttr.setXYZ(1, earthPos.x, earthPos.y, earthPos.z);
      linkPosAttr.needsUpdate = true;
      linkLine.computeLineDistances();

      // Update solar wind particle stream
      const streamDir = new THREE.Vector3().subVectors(earthPos, sunPos);
      const windSpeedNorm = (Math.max(250, curSpeed) / 420) * 0.22;
      windMat.color.setHex(curBz <= -6 ? 0xf43f5e : curBz <= -2 ? 0xfb923c : 0xfbbf24);

      const windPosAttr = windGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < windCount; i++) {
        windProgress[i] += dt * windSpeedNorm * windSpread[i].mul;
        if (windProgress[i] > 0.94) windProgress[i] = 0.26;
        const t = windProgress[i];
        const spread = 0.14 + t * 0.32;
        windPosAttr.setXYZ(
          i,
          sunPos.x + streamDir.x * t + windSpread[i].lat * spread * 0.22,
          sunPos.y + streamDir.y * t + Math.sin(t * 7 + windSpread[i].lon * 5) * 0.08,
          sunPos.z + streamDir.z * t + windSpread[i].lon * spread * 0.22
        );
      }
      windPosAttr.needsUpdate = true;

      // Trigger smooth camera glide when preset, zenMode, or reset changes
      if (
        curPreset !== lastPreset ||
        curZen !== lastZen ||
        resetTriggerRef.current !== lastReset
      ) {
        lastPreset = curPreset;
        lastZen = curZen;
        lastReset = resetTriggerRef.current;
        isGliding = true;
      }

      const vwNow = container.clientWidth || window.innerWidth;
      const vhNow = container.clientHeight || window.innerHeight;
      const isMobileBox = vwNow < 768 || vwNow < vhNow;

      if (curPreset === "heliosphere") {
        if (isMobileBox) {
          const isPortrait = vwNow < vhNow;
          // In tall portrait full-bleed hero, lift Sun-L1-Earth into the upper-middle sky
          goalTarget.set(sunPos.x + 1.55, isPortrait ? -0.58 : 0.05, -0.35);
          goalCameraOffset.set(
            0.0,
            isPortrait ? 0.95 : 1.05,
            (isPortrait ? 13.0 : 10.8) / zoomMulRef.current
          );
        } else {
          goalTarget.set(
            curZen ? sunPos.x + 1.55 : -0.85,
            0.05,
            -0.4
          );
          goalCameraOffset.set(0.0, 1.0, (curZen ? 8.2 : 9.6) / zoomMulRef.current);
        }
      } else if (curPreset === "sun") {
        if (isMobileBox) {
          const isPortrait = vwNow < vhNow;
          goalTarget.set(sunPos.x, sunPos.y - (isPortrait ? 0.52 : 0), sunPos.z);
          goalCameraOffset.set(
            0.0,
            0.22,
            (isPortrait ? 4.35 : 4.1) / zoomMulRef.current
          );
        } else {
          goalTarget.set(
            curZen ? sunPos.x : sunPos.x - 1.0,
            sunPos.y,
            sunPos.z
          );
          goalCameraOffset.set(0.0, 0.22, 3.65 / zoomMulRef.current);
        }
      } else {
        if (isMobileBox) {
          const isPortrait = vwNow < vhNow;
          goalTarget.set(earthPos.x, earthPos.y - (isPortrait ? 0.28 : 0), earthPos.z);
          goalCameraOffset.set(
            -0.08,
            0.16,
            (isPortrait ? 1.75 : 1.65) / zoomMulRef.current
          );
        } else {
          goalTarget.set(
            curZen ? earthPos.x : earthPos.x - 0.34,
            earthPos.y,
            earthPos.z
          );
          goalCameraOffset.set(-0.14, 0.16, 1.28 / zoomMulRef.current);
        }
      }

      if (isGliding) {
        const alpha = 1 - Math.exp(-dt * 4.5);
        controls.target.lerp(goalTarget, alpha);
        const desiredPos = new THREE.Vector3().addVectors(goalTarget, goalCameraOffset);
        camera.position.lerp(desiredPos, alpha);
        if (camera.position.distanceTo(desiredPos) < 0.02) {
          isGliding = false;
        }
      } else {
        // Keep tracking moving Earth smoothly if zoomed in on Earth
        if (curPreset === "earth") {
          const deltaX = goalTarget.x - controls.target.x;
          const deltaZ = goalTarget.z - controls.target.z;
          controls.target.x += deltaX * 0.05;
          controls.target.z += deltaZ * 0.05;
          camera.position.x += deltaX * 0.05;
          camera.position.z += deltaZ * 0.05;
        }
      }

      controls.update();
      composer.render();
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      controlsRef.current = null;
      canvasElRef.current = null;
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sunTex.dispose();
      dayTex.dispose();
      nightTex.dispose();
      cloudsTex.dispose();
      specTex.dispose();
      normalTex.dispose();
      glowSpriteTex.dispose();
      particleTex.dispose();
    };
  }, []);

  const handleReset = () => {
    zoomMulRef.current = 1;
    resetTriggerRef.current += 1;
    setInteracted(false);
    onChangePreset?.("heliosphere");
  };

  const adjustZoom = (factor: number) => {
    zoomMulRef.current = Math.max(0.65, Math.min(2.1, zoomMulRef.current * factor));
    resetTriggerRef.current += 1;
    setInteracted(true);
  };

  const touchLocked = isMobileOrCoarse && !touchOrbitEnabled;

  return (
    <div className="relative h-full w-full select-none">
      <div
        ref={containerRef}
        style={{ touchAction: touchLocked ? "pan-y" : "none" }}
        className={`h-full w-full ${
          touchLocked ? "" : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {!hideFloatingControls && (
        <div className="absolute right-4 bottom-[132px] z-30 flex items-center gap-1.5 md:right-6 md:bottom-20">
          {isMobileOrCoarse && onToggleZen && (
            <button
              type="button"
              onClick={onToggleZen}
              aria-label={zenMode ? "Show interface text" : "Hide interface text for unobstructed view"}
              className={`ops-inset inline-flex items-center justify-center rounded-lg p-1.5 transition md:hidden ${
                zenMode
                  ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                  : "text-slate-200 hover:text-white"
              }`}
              title={zenMode ? "Show UI" : "Unobstructed view"}
            >
              {zenMode ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {isMobileOrCoarse && (
            <button
              type="button"
              aria-pressed={touchOrbitEnabled}
              onClick={() => setTouchOrbitEnabled((v) => !v)}
              className={`ops-inset inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition md:hidden ${
                touchOrbitEnabled
                  ? "border-amber-400/55 bg-amber-500/20 text-amber-100"
                  : "text-slate-200 hover:text-white"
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
            className="ops-inset hidden rounded-lg p-1.5 text-slate-300 transition hover:text-white md:inline-flex"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.82)}
            className="ops-inset hidden rounded-lg p-1.5 text-slate-300 transition hover:text-white md:inline-flex"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          {interacted && (
            <button
              type="button"
              onClick={handleReset}
              className="ops-inset inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:text-white md:px-3"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
