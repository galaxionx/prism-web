"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type MobileHeroPreset = "earth" | "aurora" | "sun";

interface MobileHeroCosmos3DProps {
  kp?: number;
  flowSpeed?: number;
  bz?: number;
  flareProb?: number;
  preset: MobileHeroPreset;
  touchOrbitEnabled: boolean;
}

const EARTH_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const EARTH_FRAG = `
  uniform sampler2D uDayTex;
  uniform sampler2D uNightTex;
  uniform sampler2D uSpecTex;
  uniform vec3 uSunDir;
  uniform float uCityBoost;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(L + V);

    float ndotl = dot(N, L);
    float dayMask = smoothstep(-0.16, 0.30, ndotl);
    float diff = max(ndotl, 0.0);

    vec3 dayTex = texture2D(uDayTex, vUv).rgb;
    vec3 nightTex = texture2D(uNightTex, vUv).rgb;
    float specMask = texture2D(uSpecTex, vUv).r;

    // Crisp ocean specular glint along sunlit upper-right crescent
    float spec = pow(max(dot(N, H), 0.0), 42.0) * specMask * dayMask * 0.44;
    vec3 dayCol = dayTex * (0.08 + diff * 1.24) + vec3(0.55, 0.80, 1.0) * spec;

    // Warm golden city lights on shadowed lower-left nightside hemisphere
    vec3 nightCol = nightTex * vec3(1.22, 0.84, 0.42) * (1.0 - dayMask) * uCityBoost;

    // Subtle twilight scatter hugging the terminator line
    float terminator = exp(-pow(ndotl * 6.5, 2.0));
    vec3 twCol = mix(vec3(0.18, 0.34, 0.72), vec3(0.95, 0.48, 0.18), 0.25) * terminator * 0.28;

    // Vivid Rayleigh atmospheric Fresnel limb halo
    float ndotv = max(dot(N, V), 0.0);
    float rim = pow(1.0 - ndotv, 3.0);
    float sunRim = mix(0.24, 1.0, smoothstep(-0.35, 0.55, ndotl));
    vec3 atmoTint = mix(vec3(0.16, 0.50, 0.98), vec3(0.58, 0.88, 1.0), smoothstep(0.15, 0.85, ndotl));
    vec3 atmoRim = atmoTint * rim * sunRim * 1.35;

    // Subtle warm golden grazing glow right along the sunward sunrise limb
    float sunriseRim = pow(1.0 - ndotv, 4.4) * pow(max(ndotl, 0.0), 2.2);
    vec3 warmEdge = vec3(1.0, 0.76, 0.38) * sunriseRim * 0.72;

    gl_FragColor = vec4(dayCol + nightCol + twCol + atmoRim + warmEdge, 1.0);
  }
`;

const CLOUDS_FRAG = `
  uniform sampler2D uCloudsTex;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vNormalWorld;

  void main() {
    vec3 N = normalize(vNormalWorld);
    float ndotl = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.18, 0.34, ndotl);
    // earth-clouds.png stores cloud opacity in alpha channel (.a)
    float alpha = texture2D(uCloudsTex, vUv).a * (0.09 + 0.78 * lit);
    vec3 warmMix = mix(vec3(0.92, 0.97, 1.0), vec3(1.0, 0.88, 0.72), exp(-pow(ndotl * 4.2, 2.0)) * 0.42);
    vec3 cloudCol = warmMix * (0.04 + max(ndotl, 0.0) * 1.18);
    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

const ATMO_SHELL_FRAG = `
  uniform vec3 uSunDir;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float edge = clamp(dot(-N, V), 0.0, 1.0);
    float sunFactor = mix(0.28, 1.0, smoothstep(-0.4, 0.65, dot(N, L)));
    float halo = pow(edge, 3.6) * sunFactor;
    vec3 blueCol = mix(vec3(0.14, 0.46, 0.98), vec3(0.55, 0.88, 1.0), pow(edge, 2.0));
    gl_FragColor = vec4(blueCol * halo * 1.05, halo * 0.88);
  }
`;

const BOW_SHIELD_FRAG = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - abs(dot(N, V)), 3.2);
    float fade = smoothstep(0.0, 0.68, vUv.y);
    gl_FragColor = vec4(uColor * (0.85 + fresnel * 0.6), fresnel * fade * uOpacity);
  }
`;

const AURORA_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAG = `
  uniform vec3 uColorBottom;
  uniform vec3 uColorTop;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float foldA = sin(vUv.x * 37.699 + uTime * 1.45);
    float foldB = sin(vUv.x * 18.849 - uTime * 0.95);
    float rays = 0.65 + 0.35 * sin(vUv.x * 75.398 + uTime * 2.1 + foldA * 1.4);
    float curtain = (0.62 + 0.38 * (foldA * 0.5 + 0.5) * (foldB * 0.4 + 0.6)) * rays;
    float vert = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.35);
    vec3 col = mix(uColorBottom, uColorTop, smoothstep(0.1, 0.9, vUv.y));
    gl_FragColor = vec4(col * (1.25 + 0.75 * curtain), clamp(vert * curtain * uOpacity, 0.0, 1.0));
  }
`;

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
  uniform float uOpacity;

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
    for (int i = 0; i < 3; i++) {
      v += a * noise3(p);
      p = p * 2.1 + vec3(1.7, 8.3, 4.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = max(dot(N, V), 0.0);

    float turb = fbm(vLocalPos * 1.9 + vec3(uTime * 0.055, -uTime * 0.035, uTime * 0.04));
    vec2 uvA = vUv + vec2(uTime * 0.004 + (turb - 0.5) * 0.012, (turb - 0.5) * 0.008);
    vec2 uvB = vUv * 1.18 - vec2(uTime * 0.0025, 0.0);
    vec3 base = mix(texture2D(uSunTex, uvA).rgb, texture2D(uSunTex, uvB).rgb, 0.38);

    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    float gran = clamp((lum - 0.12) / 0.65 + (turb - 0.5) * 0.32, 0.0, 1.0);

    vec3 darkPlasma = vec3(0.28, 0.045, 0.006);
    vec3 midOrange = vec3(0.95, 0.34, 0.04);
    vec3 goldBright = vec3(1.0, 0.74, 0.25);
    vec3 whiteCore = vec3(1.0, 0.96, 0.80);

    vec3 col = mix(darkPlasma, midOrange, smoothstep(0.05, 0.38, gran));
    col = mix(col, goldBright, smoothstep(0.36, 0.76, gran));
    col = mix(col, whiteCore, smoothstep(0.78, 0.99, gran));

    // Limb darkening + radiant incandescent corona rim
    float rim = pow(1.0 - ndotv, 2.7);
    float limbHot = pow(1.0 - ndotv, 5.2);
    col *= mix(0.66, 1.12, pow(ndotv, 0.45));
    col += vec3(1.0, 0.46, 0.08) * rim * (0.78 + uFlareProb * 0.55);
    col += vec3(1.0, 0.9, 0.66) * limbHot * 0.9;

    gl_FragColor = vec4(col, uOpacity);
  }
`;

const CORONA_FRAG = `
  uniform float uFlareProb;
  uniform float uOpacity;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float edge = clamp(dot(-N, V), 0.0, 1.0);
    float glow = pow(edge, 3.3) * (0.85 + uFlareProb * 0.45);
    vec3 col = mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.78, 0.34), pow(edge, 1.9));
    gl_FragColor = vec4(col * glow, glow * 0.92 * uOpacity);
  }
`;

const LOOP_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LOOP_FRAG = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float arcFade = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 0.72);
    float core = 0.78 + 0.22 * sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
    gl_FragColor = vec4(uColor * (1.35 + 0.65 * arcFade), arcFade * core * uOpacity);
  }
`;

function createRadialGlowTexture(
  innerRgba: string,
  midRgba: string,
  outerRgba = "rgba(251, 146, 60, 0.07)"
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.02,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0.0, innerRgba);
    g.addColorStop(0.32, midRgba);
    g.addColorStop(0.68, outerRgba);
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createFlareStreakTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 64;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    const gh = ctx.createLinearGradient(0, 0, w, 0);
    gh.addColorStop(0.0, "rgba(0,0,0,0)");
    gh.addColorStop(0.28, "rgba(251, 191, 36, 0.14)");
    gh.addColorStop(0.46, "rgba(255, 243, 210, 0.55)");
    gh.addColorStop(0.5, "rgba(255, 255, 255, 0.92)");
    gh.addColorStop(0.54, "rgba(255, 243, 210, 0.55)");
    gh.addColorStop(0.72, "rgba(125, 211, 252, 0.16)");
    gh.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = gh;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = "destination-in";
    const gv = ctx.createLinearGradient(0, 0, 0, h);
    gv.addColorStop(0.0, "rgba(0,0,0,0)");
    gv.addColorStop(0.5, "rgba(255,255,255,1)");
    gv.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = gv;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSoftDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.65)");
    g.addColorStop(1.0, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export default function MobileHeroCosmos3D({
  kp = 1.5,
  flowSpeed = 350,
  bz = 0.0,
  flareProb = 0.05,
  preset,
  touchOrbitEnabled,
}: MobileHeroCosmos3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ kp, flowSpeed, bz, flareProb, preset, touchOrbitEnabled });
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    stateRef.current = { kp, flowSpeed, bz, flareProb, preset, touchOrbitEnabled };
    const ctrl = controlsRef.current;
    if (ctrl) {
      ctrl.enabled = touchOrbitEnabled;
      ctrl.enableZoom = touchOrbitEnabled;
      if (ctrl.domElement) {
        ctrl.domElement.style.touchAction = touchOrbitEnabled ? "none" : "pan-y";
      }
    }
  }, [kp, flowSpeed, bz, flareProb, preset, touchOrbitEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 390;
    const height = container.clientHeight || 620;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    camera.position.set(0, 0.25, 9.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.touchAction = stateRef.current.touchOrbitEnabled
      ? "none"
      : "pan-y";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = stateRef.current.touchOrbitEnabled;
    controls.enabled = stateRef.current.touchOrbitEnabled;
    controls.minDistance = 3.6;
    controls.maxDistance = 13.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI - 0.35;
    controls.target.set(0, -0.05, 0);

    let gliding = true;
    const onControlStart = () => {
      gliding = false;
    };
    controls.addEventListener("start", onControlStart);

    const loader = new THREE.TextureLoader();
    const disposables: Array<{ dispose: () => void }> = [];
    const loadTex = (url: string, repeat = false) => {
      const t = loader.load(url);
      t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      disposables.push(t);
      return t;
    };

    const earthDayTex = loadTex("/textures/earth-day.jpg", true);
    const earthNightTex = loadTex("/textures/earth-night.png", true);
    const earthCloudsTex = loadTex("/textures/earth-clouds.png", true);
    const earthSpecTex = loadTex("/textures/earth-spec.jpg", true);
    const sunTex = loadTex("/textures/sun-surface.jpg", true);

    const dotTex = createSoftDotTexture();
    const sunriseStarTex = createRadialGlowTexture(
      "rgba(255, 255, 245, 0.98)",
      "rgba(255, 212, 128, 0.56)",
      "rgba(251, 146, 60, 0.09)"
    );
    const sunriseBloomTex = createRadialGlowTexture(
      "rgba(255, 216, 138, 0.58)",
      "rgba(251, 146, 60, 0.22)",
      "rgba(56, 189, 248, 0.04)"
    );
    const flareStreakTex = createFlareStreakTexture();
    const sunCoronaTex = createRadialGlowTexture(
      "rgba(255, 224, 148, 0.78)",
      "rgba(251, 146, 60, 0.34)",
      "rgba(234, 88, 12, 0.06)"
    );
    disposables.push(
      dotTex,
      sunriseStarTex,
      sunriseBloomTex,
      flareStreakTex,
      sunCoronaTex
    );

    // 1. Multi-Depth Deep-Space Starfield (softly dimmer near lower fade)
    const starCount = 720;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 22 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const sx = r * Math.sin(phi) * Math.cos(theta);
      const sy = r * Math.cos(phi);
      const sz = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;
      starPos[i * 3] = sx;
      starPos[i * 3 + 1] = sy;
      starPos[i * 3 + 2] = sz;
      const temp = Math.random();
      const lowerFade = sy < -6 ? 0.45 : 1.0;
      if (temp > 0.82) {
        starCol[i * 3] = 1.0 * lowerFade;
        starCol[i * 3 + 1] = 0.88 * lowerFade;
        starCol[i * 3 + 2] = 0.7 * lowerFade;
      } else if (temp > 0.56) {
        starCol[i * 3] = 0.74 * lowerFade;
        starCol[i * 3 + 1] = 0.86 * lowerFade;
        starCol[i * 3 + 2] = 1.0 * lowerFade;
      } else {
        starCol[i * 3] = 0.94 * lowerFade;
        starCol[i * 3 + 1] = 0.96 * lowerFade;
        starCol[i * 3 + 2] = 1.0 * lowerFade;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.17,
      map: dotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    // 2. PRIMARY SUBJECT — PHOTOREALISTIC ORBITAL SUNRISE EARTH (Earth & Aurora modes)
    const earthSceneGroup = new THREE.Group();
    const earthCenterY = 0.52;
    const earthRadius = 1.92;
    earthSceneGroup.position.set(0, earthCenterY, 0);
    scene.add(earthSceneGroup);

    const earthTiltGroup = new THREE.Group();
    earthTiltGroup.rotation.z = 0.24;
    earthSceneGroup.add(earthTiltGroup);

    const sunDir = new THREE.Vector3(0.86, 0.54, 0.26).normalize();

    const earthGeo = new THREE.SphereGeometry(earthRadius, 72, 56);
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDayTex: { value: earthDayTex },
        uNightTex: { value: earthNightTex },
        uSpecTex: { value: earthSpecTex },
        uSunDir: { value: sunDir },
        uCityBoost: { value: 1.15 },
      },
      transparent: true,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthTiltGroup.add(earthMesh);
    disposables.push(earthGeo, earthMat);

    const cloudGeo = new THREE.SphereGeometry(earthRadius * 1.015, 56, 40);
    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: CLOUDS_FRAG,
      uniforms: {
        uCloudsTex: { value: earthCloudsTex },
        uSunDir: { value: sunDir },
      },
      transparent: true,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthTiltGroup.add(cloudMesh);
    disposables.push(cloudGeo, cloudMat);

    // Soft Rayleigh Atmospheric Shell (BackSide outer blue rim)
    const atmoGeo = new THREE.SphereGeometry(earthRadius * 1.095, 56, 40);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: ATMO_SHELL_FRAG,
      uniforms: { uSunDir: { value: sunDir } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    earthTiltGroup.add(new THREE.Mesh(atmoGeo, atmoMat));
    disposables.push(atmoGeo, atmoMat);

    // Layered Polar Aurora Curtain Ribbons (North Magnetic Pole)
    const auroraGroup = new THREE.Group();
    auroraGroup.position.set(0.05, earthRadius * 0.895, 0.08);
    auroraGroup.rotation.z = -0.09;
    auroraGroup.rotation.x = 0.06;
    earthTiltGroup.add(auroraGroup);

    const auroraInnerGeo = new THREE.CylinderGeometry(0.84, 0.68, 0.44, 64, 1, true);
    const auroraInnerMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      uniforms: {
        uColorBottom: { value: new THREE.Color(0x10f9a0) },
        uColorTop: { value: new THREE.Color(0x38bdf8) },
        uTime: { value: 0 },
        uOpacity: { value: 0.72 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const auroraInner = new THREE.Mesh(auroraInnerGeo, auroraInnerMat);
    auroraGroup.add(auroraInner);
    disposables.push(auroraInnerGeo, auroraInnerMat);

    const auroraOuterGeo = new THREE.CylinderGeometry(0.95, 0.78, 0.56, 64, 1, true);
    const auroraOuterMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      uniforms: {
        uColorBottom: { value: new THREE.Color(0x2dd4bf) },
        uColorTop: { value: new THREE.Color(0xc084fc) },
        uTime: { value: 1.7 },
        uOpacity: { value: 0.46 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const auroraOuter = new THREE.Mesh(auroraOuterGeo, auroraOuterMat);
    auroraOuter.position.y = 0.05;
    auroraGroup.add(auroraOuter);
    disposables.push(auroraOuterGeo, auroraOuterMat);

    // Subtle Storm-Only Bow-Shield Shimmer on Sunward Upper-Right Limb (hidden at quiet G0)
    const bowGeo = new THREE.SphereGeometry(
      earthRadius * 1.24,
      48,
      24,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.46
    );
    const bowMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: BOW_SHIELD_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x38bdf8) },
        uOpacity: { value: 0.0 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bowMesh = new THREE.Mesh(bowGeo, bowMat);
    bowMesh.rotation.z = -Math.atan2(sunDir.x, sunDir.y);
    earthSceneGroup.add(bowMesh);
    disposables.push(bowGeo, bowMat);

    // Iconic Off-Frame Solar Horizon Flare Cresting Behind Upper-Right Limb
    const flareBloomMat = new THREE.SpriteMaterial({
      map: sunriseBloomTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flareBloom = new THREE.Sprite(flareBloomMat);
    flareBloom.position.set(1.52, 1.38, -0.78);
    flareBloom.scale.set(4.5, 4.5, 1);
    earthSceneGroup.add(flareBloom);

    const flareStarMat = new THREE.SpriteMaterial({
      map: sunriseStarTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flareStar = new THREE.Sprite(flareStarMat);
    flareStar.position.set(1.56, 1.34, -0.35);
    flareStar.scale.set(1.55, 1.55, 1);
    earthSceneGroup.add(flareStar);

    const flareStreakMat = new THREE.SpriteMaterial({
      map: flareStreakTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flareStreak = new THREE.Sprite(flareStreakMat);
    flareStreak.position.set(1.52, 1.34, -0.25);
    flareStreak.scale.set(5.2, 0.36, 1);
    earthSceneGroup.add(flareStreak);
    disposables.push(flareBloomMat, flareStarMat, flareStreakMat);

    // Ultra-fine golden solar wind motes drifting organically from upper-right to lower-left
    const moteCount = 140;
    const moteBaseX = new Float32Array(moteCount);
    const moteBaseY = new Float32Array(moteCount);
    const moteZ = new Float32Array(moteCount);
    const motePhase = new Float32Array(moteCount);
    const moteMul = new Float32Array(moteCount);
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      moteBaseX[i] = (Math.random() - 0.5) * 6.4;
      moteBaseY[i] = (Math.random() - 0.5) * 6.2;
      moteZ[i] = (Math.random() - 0.5) * 3.8;
      motePhase[i] = Math.random();
      moteMul[i] = 0.65 + Math.random() * 0.7;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.045,
      map: dotTex,
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    earthSceneGroup.add(new THREE.Points(moteGeo, moteMat));
    disposables.push(moteGeo, moteMat);

    // 3. DEDICATED COMPLETE RADIANT 3D SUN (Centered cleanly in portrait "Sun" mode)
    const sunSceneGroup = new THREE.Group();
    sunSceneGroup.position.set(0, 0.62, 0);
    sunSceneGroup.visible = false;
    scene.add(sunSceneGroup);

    const sunRadius = 1.56;
    const sunGeo = new THREE.SphereGeometry(sunRadius, 72, 56);
    const sunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareProb: { value: 0.08 },
        uOpacity: { value: 0 },
      },
      transparent: true,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunSceneGroup.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    const coronaGeo = new THREE.SphereGeometry(sunRadius * 1.19, 64, 48);
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: CORONA_FRAG,
      uniforms: {
        uFlareProb: { value: 0.08 },
        uOpacity: { value: 0 },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    sunSceneGroup.add(new THREE.Mesh(coronaGeo, coronaMat));
    disposables.push(coronaGeo, coronaMat);

    const sunHaloMat = new THREE.SpriteMaterial({
      map: sunCoronaTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sunHalo = new THREE.Sprite(sunHaloMat);
    sunHalo.scale.set(7.6, 7.6, 1);
    sunHalo.position.set(0, 0, -0.5);
    sunSceneGroup.add(sunHalo);
    disposables.push(sunHaloMat);

    const createLimbProminence = (
      angleRad: number,
      spanRad: number,
      archHeight: number,
      zOff: number
    ) => {
      const pts: THREE.Vector3[] = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = angleRad - spanRad * 0.5 + spanRad * t;
        const r = sunRadius - 0.04 + Math.sin(t * Math.PI) * archHeight;
        pts.push(
          new THREE.Vector3(
            Math.cos(a) * r,
            Math.sin(a) * r,
            zOff + Math.sin(t * Math.PI) * 0.14
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 44, 0.02, 8, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: LOOP_VERT,
        fragmentShader: LOOP_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color(0xfdba74) },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      disposables.push(geo, mat);
      sunSceneGroup.add(new THREE.Mesh(geo, mat));
      return mat;
    };

    const promMats = [
      createLimbProminence(0.68, 0.42, 0.34, 0.18),
      createLimbProminence(2.58, 0.38, 0.28, -0.1),
      createLimbProminence(-0.82, 0.34, 0.24, 0.1),
    ];

    const onResize = () => {
      const w = container.clientWidth || 390;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let inView = true;
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastPreset: MobileHeroPreset = stateRef.current.preset;
    let sunBlend = stateRef.current.preset === "sun" ? 1 : 0;
    const goalTarget = new THREE.Vector3(0, -0.05, 0);
    const goalPos = new THREE.Vector3(0, 0.25, 9.8);

    const animate = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const {
        kp: curKp,
        flowSpeed: curSpeed,
        bz: curBz,
        flareProb: curFlare,
        preset: curPreset,
      } = stateRef.current;

      const targetSunBlend = curPreset === "sun" ? 1 : 0;
      sunBlend += (targetSunBlend - sunBlend) * (1 - Math.exp(-dt * 5.2));
      const earthBlend = 1 - sunBlend;

      earthSceneGroup.visible = earthBlend > 0.015;
      sunSceneGroup.visible = sunBlend > 0.015;

      // Update Earth rotation & subtle atmospheric/aurora response
      const stormNorm = Math.max(0, Math.min(1, (curKp - 2) / 6));
      earthMesh.rotation.y = -1.25 + elapsed * 0.038;
      cloudMesh.rotation.y = -1.1 + elapsed * 0.048;
      earthSceneGroup.scale.setScalar(0.94 + 0.06 * earthBlend);

      const isAuroraView = curPreset === "aurora";
      auroraInnerMat.uniforms.uTime.value = elapsed;
      auroraOuterMat.uniforms.uTime.value = elapsed + 1.7;
      auroraInnerMat.uniforms.uColorBottom.value.setHex(
        curKp >= 7 ? 0xf43f5e : curKp >= 5 ? 0x2dd4bf : 0x10f9a0
      );
      auroraInnerMat.uniforms.uColorTop.value.setHex(
        curKp >= 7 ? 0xe879f9 : 0x38bdf8
      );
      auroraOuterMat.uniforms.uColorTop.value.setHex(
        curKp >= 6 ? 0xf472b6 : 0xc084fc
      );
      const auroraFocusBoost = isAuroraView ? 1.85 : 1.15;
      auroraInnerMat.uniforms.uOpacity.value = Math.min(
        0.98,
        (0.54 + stormNorm * 0.42) * auroraFocusBoost * earthBlend
      );
      auroraOuterMat.uniforms.uOpacity.value = Math.min(
        0.82,
        (0.34 + stormNorm * 0.34) * auroraFocusBoost * earthBlend
      );
      auroraGroup.scale.setScalar(1 + stormNorm * 0.14);

      // Storm-only delicate bow-shield shimmer (strictly invisible during quiet G0)
      const bowGate = Math.max(0, Math.min(1, (curKp - 3.6) / 3.2));
      bowMat.uniforms.uColor.value.setHex(
        curKp >= 7 || curBz <= -10 ? 0xfb7185 : 0x38bdf8
      );
      bowMat.uniforms.uOpacity.value = bowGate * 0.34 * earthBlend;

      // Off-frame orbital sunrise flare subtle pulse
      const flarePulse = 1 + 0.05 * Math.sin(elapsed * 1.4) + curFlare * 0.25;
      flareBloomMat.opacity = (0.48 + curFlare * 0.18) * earthBlend;
      flareStarMat.opacity = (0.86 + curFlare * 0.12) * earthBlend;
      flareStar.scale.set(1.55 * flarePulse, 1.55 * flarePulse, 1);
      flareStreakMat.opacity = (0.3 + curFlare * 0.14) * earthBlend;

      // Organic solar wind motes flowing upper-right -> lower-left past Earth
      const moteRate = Math.max(0.08, Math.min(0.28, (curSpeed || 350) / 2600));
      const posAttr = moteGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let p = motePhase[i] + dt * moteRate * moteMul[i];
        if (p > 1) p -= 1;
        motePhase[i] = p;
        const travel = (p - 0.5) * 6.8;
        const x = moteBaseX[i] * 0.45 - travel * 0.82;
        const y = moteBaseY[i] * 0.45 - travel * 0.56;
        posAttr.setXYZ(i, x, y, moteZ[i]);
      }
      posAttr.needsUpdate = true;
      moteMat.opacity = 0.48 * earthBlend;

      // Update dedicated radiant 3D Sun
      sunMat.uniforms.uTime.value = elapsed;
      sunMat.uniforms.uFlareProb.value = curFlare;
      sunMat.uniforms.uOpacity.value = sunBlend;
      coronaMat.uniforms.uFlareProb.value = curFlare;
      coronaMat.uniforms.uOpacity.value = sunBlend;
      sunHaloMat.opacity = 0.72 * sunBlend;
      sunMesh.rotation.y = elapsed * 0.045;
      sunSceneGroup.scale.setScalar(0.9 + 0.1 * sunBlend);
      const pPulse = 0.72 + 0.18 * Math.sin(elapsed * 2.0) + curFlare * 0.25;
      for (let i = 0; i < promMats.length; i++) {
        promMats[i].uniforms.uOpacity.value = Math.min(0.92, pPulse * (1 - i * 0.12)) * sunBlend;
      }

      // Smooth Camera Mode Transitions
      if (curPreset !== lastPreset) {
        lastPreset = curPreset;
        gliding = true;
      }

      if (curPreset === "aurora") {
        goalTarget.set(-0.08, 1.56, 0.05);
        goalPos.set(-1.75, 3.25, 4.45);
      } else if (curPreset === "sun") {
        goalTarget.set(0, -0.02, 0);
        goalPos.set(0, 0.35, 9.2);
      } else {
        goalTarget.set(0, -0.05, 0);
        goalPos.set(0, 0.25, 9.8);
      }

      if (gliding) {
        const alpha = 1 - Math.exp(-dt * 4.2);
        controls.target.lerp(goalTarget, alpha);
        camera.position.lerp(goalPos, alpha);
        if (camera.position.distanceTo(goalPos) < 0.03) {
          gliding = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const obs = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !rafId) {
          lastTs = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(container);

    rafId = requestAnimationFrame(animate);

    return () => {
      obs.disconnect();
      resizeObs.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      controlsRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      for (const d of disposables) {
        d.dispose();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-full w-full select-none"
      aria-label="Interactive 3D orbital Earth, polar aurora, and solar corona view"
    />
  );
}
