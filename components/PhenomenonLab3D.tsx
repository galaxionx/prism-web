"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ArrowUp, RotateCcw } from "lucide-react";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

export type PhenomenonTabId = "flare" | "sep" | "cme" | "g5";

interface PhenomenonSpec {
  id: PhenomenonTabId;
  num: string;
  title: string;
  subtitle: string;
  hudTag: string;
  speedReadout: string;
  explanation: string;
  everydayImpact: string;
  engine: string;
  accentBorder: string;
  accentText: string;
}

const PHENOMENA: PhenomenonSpec[] = [
  {
    id: "flare",
    num: "01",
    title: "Solar Flares",
    subtitle: "X-ray & EUV burst · Light speed",
    hudTag: "01 / SOLAR FLARE ERUPTION",
    speedReadout: "300,000 km/s · 8 min transit",
    explanation:
      "When twisted magnetic loops above an active sunspot snap and reconnect, they fire an intense flash of X-ray and ultraviolet light straight outward at light speed.",
    everydayImpact:
      "Arrives in eight minutes—long before any plasma cloud—ionizing Earth's sunlit upper atmosphere and blacking out daylight aviation and maritime HF radio.",
    engine: "Flare v4.0.1",
    accentBorder: "border-l-amber-400",
    accentText: "text-amber-300",
  },
  {
    id: "sep",
    num: "02",
    title: "Radiation Storms",
    subtitle: "Relativistic protons · Parker Spiral",
    hudTag: "02 / PARKER SPIRAL PROTONS",
    speedReadout: "0.1–0.8c · 15 min – hours",
    explanation:
      "Major eruptions accelerate hydrogen protons along the Sun's rotating spiral magnetic field lines—forming a direct curved particle highway from the western solar limb.",
    everydayImpact:
      "Charged protons funnel straight down into Earth's unshielded polar caps, driving radiation advisories for astronauts, satellites, and high-latitude flights.",
    engine: "SEP v1.2",
    accentBorder: "border-l-purple-400",
    accentText: "text-purple-300",
  },
  {
    id: "cme",
    num: "03",
    title: "Coronal Mass Ejections",
    subtitle: "Billion-ton magnetized plasma cloud",
    hudTag: "03 / HELIOSPHERIC CME PLUME",
    speedReadout: "400–2,500 km/s · 1 – 3 days",
    explanation:
      "An immense bubble of magnetized solar plasma detaches from the corona and expands outward across space, carrying an internal twisted magnetic flux rope.",
    everydayImpact:
      "Takes one to three days to cross 150 million km, washing past L1 monitoring buoys ~30–60 minutes before slamming into Earth's magnetic field.",
    engine: "CME v1.2",
    accentBorder: "border-l-orange-400",
    accentText: "text-orange-300",
  },
  {
    id: "g5",
    num: "04",
    title: "Geomagnetic Storms",
    subtitle: "Magnetospheric coupling · Aurora oval",
    hudTag: "04 / MAGNETOSPHERE IMPACT",
    speedReadout: "Southward Bz coupling · +3h–+6h",
    explanation:
      "When incoming solar wind carries strong southward magnetic fields (negative IMF Bz), it connects with Earth's protective magnetosphere and pours energy inward.",
    everydayImpact:
      "Dayside shielding compresses sharply inward while polar aurora curtains expand toward mid-latitudes, elevating GPS scintillation, satellite drag, and grid currents.",
    engine: "Kp v2.1",
    accentBorder: "border-l-rose-400",
    accentText: "text-rose-300",
  },
];

const SUN_CLOSEUP_VERT = `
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

const SUN_CLOSEUP_FRAG = `
  uniform sampler2D uSunTex;
  uniform float uTime;
  uniform float uFlareHotspot;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = max(dot(N, V), 0.0);

    vec2 uvA = vUv + vec2(uTime * 0.012, 0.0);
    vec3 baseTex = pow(texture2D(uSunTex, uvA).rgb, vec3(2.1));
    float lum = dot(baseTex, vec3(0.299, 0.587, 0.114));

    vec3 col = mix(vec3(0.28, 0.05, 0.005), vec3(1.42, 0.58, 0.09), clamp(lum * 1.35, 0.0, 1.0));
    col += vec3(1.8, 1.1, 0.4) * smoothstep(0.55, 0.92, lum) * 0.6;

    vec3 flareDir = normalize(vec3(0.84, 0.24, 0.48));
    float hot = pow(max(dot(N, flareDir), 0.0), 16.0);
    col += vec3(2.8, 2.4, 1.7) * hot * uFlareHotspot;

    col *= mix(0.42, 1.12, pow(ndotv, 0.55));
    col += vec3(1.3, 0.35, 0.04) * pow(1.0 - ndotv, 4.0) * 0.8;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const EARTH_CLOSEUP_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const EARTH_CLOSEUP_FRAG = `
  uniform sampler2D uDayTex;
  uniform sampler2D uNightTex;
  uniform sampler2D uCloudsTex;
  uniform sampler2D uSpecTex;
  uniform vec3 uSunDir;
  uniform float uCloudOffset;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.1, 0.18, ndotl);
    vec3 dayAlb = pow(texture2D(uDayTex, vUv).rgb, vec3(2.1));
    vec3 nightAlb = pow(max(texture2D(uNightTex, vUv).rgb - vec3(0.12), 0.0) * 1.25, vec3(1.9));
    float specMask = texture2D(uSpecTex, vUv).r;
    float cloud = texture2D(uCloudsTex, vUv + vec2(uCloudOffset, 0.0)).a;

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0) * specMask * (1.0 - cloud * 0.8) * 0.65 * dayFactor;
    vec3 dayCol = dayAlb * (0.04 + max(ndotl, 0.0) * 1.28) * (1.0 - cloud * 0.32) + vec3(1.05, 0.96, 0.85) * spec;
    vec3 nightCol = dayAlb * 0.02 + nightAlb * vec3(1.7, 1.05, 0.42) * (1.0 - cloud * 0.65);

    vec3 surf = mix(nightCol, dayCol, dayFactor);
    surf = mix(surf, vec3(0.92, 0.96, 1.0) * (0.08 + max(ndotl, 0.0) * 1.05), cloud * (0.18 + 0.58 * dayFactor));
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.8);
    surf += vec3(0.22, 0.58, 1.0) * fres * (0.12 + 0.58 * dayFactor);
    gl_FragColor = vec4(surf, 1.0);
  }
`;

const AURORA_CURTAIN_FRAG = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float vFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.55);
    float shimmer = 0.55 + 0.45 * sin(vUv.x * 48.0 + uTime * 3.1) * cos(vUv.x * 23.0 - uTime * 2.1);
    vec3 col = mix(vec3(0.16, 1.38, 0.72), vec3(0.88, 0.28, 1.05), smoothstep(0.32, 0.94, vUv.y));
    float alpha = vFade * shimmer * 0.92;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const SHELL_DOME_VERT = `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;
  void main() {
    vLocalDir = normalize(position);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorldPos = w.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const SHELL_DOME_FRAG = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;
  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float rim = pow(1.0 - abs(dot(N, V)), 1.65);
    float ripple = 0.8 + 0.2 * sin(vLocalDir.y * 14.0 + uTime * 3.5);
    float alpha = (0.12 + rim * 0.82) * ripple * uOpacity;
    gl_FragColor = vec4(uColor * (1.1 + rim * 0.7), clamp(alpha, 0.0, 0.92));
  }
`;

function makeGlowTex(rgbaCore: string, rgbaMid: string) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, rgbaCore);
    g.addColorStop(0.35, rgbaMid);
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeDotTex() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

interface PhenomenonLab3DProps {
  onLaunchInFull3D: (mode: ScienceStoryMode) => void;
}

export default function PhenomenonLab3D({
  onLaunchInFull3D,
}: PhenomenonLab3DProps) {
  const [selectedId, setSelectedId] = useState<PhenomenonTabId>("flare");
  const [interacted, setInteracted] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<PhenomenonTabId>(selectedId);
  const resetSeqRef = useRef(0);

  useEffect(() => {
    modeRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0.4, 1.35, 5.1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.4;

    const onStart = () => setInteracted(true);
    controls.addEventListener("start", onStart);

    const disposables: Array<{ dispose: () => void }> = [];
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string, repeatX = true) => {
      const tex = loader.load(url);
      tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      disposables.push(tex);
      return tex;
    };

    // Verified textures in public/textures/
    const sunTex = loadTex("/textures/sun-surface.jpg");
    const dayTex = loadTex("/textures/earth-day.jpg");
    const nightTex = loadTex("/textures/earth-night.png");
    const cloudsTex = loadTex("/textures/earth-clouds.png");
    const specTex = loadTex("/textures/earth-spec.jpg");
    const glowTex = makeGlowTex("rgba(255,215,130,0.65)", "rgba(249,115,22,0.18)");
    const dotTex = makeDotTex();
    disposables.push(glowTex, dotTex);

    // Background subtle stars
    const starCount = 340;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 18;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.11,
      map: dotTex,
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(starGeo, starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // -----------------------------------------
    // SCENE 1: SOLAR FLARE (Textured Sun + Erupting Loop + X-ray Rings)
    // -----------------------------------------
    const flareGroup = new THREE.Group();
    scene.add(flareGroup);

    const flareSunGeo = new THREE.SphereGeometry(1.38, 64, 64);
    const flareSunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_CLOSEUP_VERT,
      fragmentShader: SUN_CLOSEUP_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareHotspot: { value: 1.0 },
      },
    });
    const flareSun = new THREE.Mesh(flareSunGeo, flareSunMat);
    flareSun.position.set(-0.55, 0, 0);
    flareGroup.add(flareSun);

    const flareHaloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff9a3c,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareHalo = new THREE.Sprite(flareHaloMat);
    flareHalo.scale.set(4.1, 4.1, 1);
    flareHalo.position.copy(flareSun.position);
    flareGroup.add(flareHalo);

    // Erupting active-region magnetic loops on sunlit Earthward limb
    const flareLoopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, -0.22, 0.65),
      new THREE.Vector3(1.12, 0.22, 0.78),
      new THREE.Vector3(1.02, 0.56, 0.44),
      new THREE.Vector3(0.48, 0.44, 0.56),
    ]);
    const flareLoopGeo = new THREE.TubeGeometry(flareLoopCurve, 44, 0.022, 10, false);
    const flareLoopMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    flareGroup.add(new THREE.Mesh(flareLoopGeo, flareLoopMat));

    const flareLoop2Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, -0.05, 0.76),
      new THREE.Vector3(0.95, 0.34, 0.88),
      new THREE.Vector3(0.86, 0.62, 0.52),
      new THREE.Vector3(0.44, 0.38, 0.64),
    ]);
    const flareLoop2Geo = new THREE.TubeGeometry(flareLoop2Curve, 40, 0.014, 8, false);
    const flareLoop2Mat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    flareGroup.add(new THREE.Mesh(flareLoop2Geo, flareLoop2Mat));
    disposables.push(flareLoop2Geo, flareLoop2Mat);

    const flashSpriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashSprite = new THREE.Sprite(flashSpriteMat);
    flashSprite.position.set(0.66, 0.28, 0.72);
    flashSprite.scale.set(1.3, 1.3, 1);
    flareGroup.add(flashSprite);

    const ringGeo = new THREE.RingGeometry(0.18, 0.23, 40);
    const xrayRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(rMat);
      const rMesh = new THREE.Mesh(ringGeo, rMat);
      rMesh.rotation.y = Math.PI * 0.42;
      flareGroup.add(rMesh);
      xrayRings.push({ mesh: rMesh, mat: rMat, phase: i / 4 });
    }
    disposables.push(
      flareSunGeo,
      flareSunMat,
      flareHaloMat,
      flareLoopGeo,
      flareLoopMat,
      flashSpriteMat,
      ringGeo
    );

    // -----------------------------------------
    // SCENE 2: RADIATION STORMS (Curved Parker Spiral -> Earth Polar Caps)
    // -----------------------------------------
    const sepGroup = new THREE.Group();
    scene.add(sepGroup);

    const sepSunGeo = new THREE.SphereGeometry(0.84, 48, 48);
    const sepSunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_CLOSEUP_VERT,
      fragmentShader: SUN_CLOSEUP_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareHotspot: { value: 0.4 },
      },
    });
    const sepSun = new THREE.Mesh(sepSunGeo, sepSunMat);
    sepSun.position.set(-2.05, -0.08, 0.1);
    sepGroup.add(sepSun);

    const sepSunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf97316,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sepSunGlow.scale.set(2.5, 2.5, 1);
    sepSunGlow.position.copy(sepSun.position);
    sepGroup.add(sepSunGlow);

    const sepEarthGeo = new THREE.SphereGeometry(0.62, 56, 56);
    const sepEarthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_CLOSEUP_VERT,
      fragmentShader: EARTH_CLOSEUP_FRAG,
      uniforms: {
        uDayTex: { value: dayTex },
        uNightTex: { value: nightTex },
        uCloudsTex: { value: cloudsTex },
        uSpecTex: { value: specTex },
        uSunDir: { value: new THREE.Vector3(-1, 0.1, 0.2) },
        uCloudOffset: { value: 0 },
      },
    });
    const sepEarth = new THREE.Mesh(sepEarthGeo, sepEarthMat);
    sepEarth.position.set(1.85, 0, 0);
    sepGroup.add(sepEarth);

    // Violet polar cap halos
    const polarCapGeo = new THREE.RingGeometry(0.14, 0.34, 36);
    const polarCapMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sepPoleN = new THREE.Mesh(polarCapGeo, polarCapMat);
    sepPoleN.rotation.x = Math.PI * 0.5;
    sepPoleN.position.set(1.85, 0.62, 0);
    sepGroup.add(sepPoleN);

    const sepPoleS = new THREE.Mesh(polarCapGeo, polarCapMat);
    sepPoleS.rotation.x = Math.PI * 0.5;
    sepPoleS.position.set(1.85, -0.62, 0);
    sepGroup.add(sepPoleS);

    const parkerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 0.05, 0.68),
      new THREE.Vector3(-0.35, 0.14, 1.12),
      new THREE.Vector3(0.85, 0.08, 0.76),
      new THREE.Vector3(1.85, 0.0, 0.0),
    ]);
    const parkerInnerGeo = new THREE.TubeGeometry(parkerCurve, 64, 0.04, 12, false);
    const parkerInnerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const parkerOuterGeo = new THREE.TubeGeometry(parkerCurve, 64, 0.11, 12, false);
    const parkerOuterMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    sepGroup.add(new THREE.Mesh(parkerInnerGeo, parkerInnerMat));
    sepGroup.add(new THREE.Mesh(parkerOuterGeo, parkerOuterMat));

    const sepParticleCount = 130;
    const sepT = Float32Array.from({ length: sepParticleCount }, () => Math.random());
    const sepOff = Array.from({ length: sepParticleCount }, () => ({
      dy: (Math.random() - 0.5) * 0.16,
      dz: (Math.random() - 0.5) * 0.16,
      sign: Math.random() > 0.5 ? 1 : -1,
      spd: 0.75 + Math.random() * 0.6,
    }));
    const sepPPos = new Float32Array(sepParticleCount * 3);
    const sepPGeo = new THREE.BufferGeometry();
    sepPGeo.setAttribute("position", new THREE.BufferAttribute(sepPPos, 3));
    const sepPMat = new THREE.PointsMaterial({
      size: 0.09,
      map: dotTex,
      color: 0xe879f9,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    sepGroup.add(new THREE.Points(sepPGeo, sepPMat));
    disposables.push(
      sepSunGeo,
      sepSunMat,
      sepSunGlow.material,
      sepEarthGeo,
      sepEarthMat,
      polarCapGeo,
      polarCapMat,
      parkerInnerGeo,
      parkerInnerMat,
      parkerOuterGeo,
      parkerOuterMat,
      sepPGeo,
      sepPMat
    );

    // -----------------------------------------
    // SCENE 3: CME LAUNCH (Sun + Expanding Dome + Helical Magnetic Flux Rope)
    // -----------------------------------------
    const cmeGroup = new THREE.Group();
    scene.add(cmeGroup);

    const cmeSunGeo = new THREE.SphereGeometry(1.1, 56, 56);
    const cmeSunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_CLOSEUP_VERT,
      fragmentShader: SUN_CLOSEUP_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareHotspot: { value: 0.6 },
      },
    });
    const cmeSun = new THREE.Mesh(cmeSunGeo, cmeSunMat);
    cmeSun.position.set(-1.65, 0, 0);
    cmeGroup.add(cmeSun);

    const cmeSunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf97316,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cmeSunGlow.scale.set(3.2, 3.2, 1);
    cmeSunGlow.position.copy(cmeSun.position);
    cmeGroup.add(cmeSunGlow);

    const cmeEjectaPivot = new THREE.Group();
    cmeGroup.add(cmeEjectaPivot);

    const cmeDomeGeo = new THREE.SphereGeometry(
      1.05,
      44,
      32,
      Math.PI * 0.62,
      Math.PI * 0.76,
      Math.PI * 0.18,
      Math.PI * 0.64
    );
    const cmeDomeMat = new THREE.ShaderMaterial({
      vertexShader: SHELL_DOME_VERT,
      fragmentShader: SHELL_DOME_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0xf97316) },
        uOpacity: { value: 0.78 },
        uTime: { value: 0 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    cmeEjectaPivot.add(new THREE.Mesh(cmeDomeGeo, cmeDomeMat));

    // Twisted helical magnetic flux rope inside the CME dome
    const ropePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const t = i / 72;
      const archX = 0.25 + Math.sin(t * Math.PI) * 0.75;
      const archY = (t - 0.5) * 1.45;
      const twistR = 0.14 * Math.sin(t * Math.PI);
      const ang = t * Math.PI * 10;
      ropePts.push(
        new THREE.Vector3(
          archX + Math.cos(ang) * twistR,
          archY,
          Math.sin(ang) * twistR
        )
      );
    }
    const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
    const ropeGeo = new THREE.TubeGeometry(ropeCurve, 72, 0.025, 8, false);
    const ropeMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    cmeEjectaPivot.add(new THREE.Mesh(ropeGeo, ropeMat));

    const cmeCloudCount = 220;
    const cmeCloudPos = new Float32Array(cmeCloudCount * 3);
    for (let i = 0; i < cmeCloudCount; i++) {
      const th = (Math.random() - 0.5) * 1.25;
      const ph = (Math.random() - 0.5) * 1.25;
      const rad = 0.45 + Math.random() * 0.62;
      cmeCloudPos[i * 3] = Math.cos(th) * Math.cos(ph) * rad;
      cmeCloudPos[i * 3 + 1] = Math.sin(ph) * rad;
      cmeCloudPos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * rad;
    }
    const cmeCloudGeo = new THREE.BufferGeometry();
    cmeCloudGeo.setAttribute("position", new THREE.BufferAttribute(cmeCloudPos, 3));
    const cmeCloudMat = new THREE.PointsMaterial({
      size: 0.075,
      map: dotTex,
      color: 0xfb923c,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    cmeEjectaPivot.add(new THREE.Points(cmeCloudGeo, cmeCloudMat));
    disposables.push(
      cmeSunGeo,
      cmeSunMat,
      cmeSunGlow.material,
      cmeDomeGeo,
      cmeDomeMat,
      ropeGeo,
      ropeMat,
      cmeCloudGeo,
      cmeCloudMat
    );

    // -----------------------------------------
    // SCENE 4: GEOMAGNETIC STORMS (Textured Earth + Dipoles + Bow Shield + Aurora)
    // -----------------------------------------
    const geoGroup = new THREE.Group();
    scene.add(geoGroup);

    const geoEarthTilt = new THREE.Group();
    geoEarthTilt.rotation.z = (23.4 * Math.PI) / 180;
    geoGroup.add(geoEarthTilt);

    const geoEarthGeo = new THREE.SphereGeometry(0.76, 64, 64);
    const geoEarthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_CLOSEUP_VERT,
      fragmentShader: EARTH_CLOSEUP_FRAG,
      uniforms: {
        uDayTex: { value: dayTex },
        uNightTex: { value: nightTex },
        uCloudsTex: { value: cloudsTex },
        uSpecTex: { value: specTex },
        uSunDir: { value: new THREE.Vector3(-1, 0.1, 0.15) },
        uCloudOffset: { value: 0 },
      },
    });
    const geoEarth = new THREE.Mesh(geoEarthGeo, geoEarthMat);
    geoEarthTilt.add(geoEarth);

    const geoAuroraGeoN = new THREE.CylinderGeometry(0.42, 0.28, 0.22, 48, 1, true);
    const geoAuroraGeoS = new THREE.CylinderGeometry(0.28, 0.42, 0.22, 48, 1, true);
    const geoAuroraMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: AURORA_CURTAIN_FRAG,
      uniforms: { uTime: { value: 0 } },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const geoAuroraN = new THREE.Mesh(geoAuroraGeoN, geoAuroraMat);
    geoAuroraN.position.set(0, 0.77, 0);
    geoEarthTilt.add(geoAuroraN);

    const geoAuroraS = new THREE.Mesh(geoAuroraGeoS, geoAuroraMat);
    geoAuroraS.position.set(0, -0.77, 0);
    geoEarthTilt.add(geoAuroraS);

    // Curved 3D Dipole Loops (Compressed Dayside, Swept Nightside)
    for (let i = 0; i < 10; i++) {
      const phi = (i / 10) * Math.PI * 2;
      const isDay = Math.cos(phi) < 0;
      const L = isDay ? 1.52 : 2.35;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 48; s++) {
        const lat = -Math.PI * 0.4 + (s / 48) * Math.PI * 0.8;
        const r = Math.max(0.77, L * (isDay ? 0.76 : 1.15) * Math.cos(lat) * Math.cos(lat));
        let x = r * Math.cos(lat) * Math.cos(phi);
        const y = r * Math.sin(lat);
        const z = r * Math.cos(lat) * Math.sin(phi);
        if (!isDay && x > 0) x += x * x * 0.28;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const dGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const dMat = new THREE.LineBasicMaterial({
        color: isDay ? 0xfbbf24 : 0x38bdf8,
        transparent: true,
        opacity: isDay ? 0.56 : 0.36,
      });
      disposables.push(dGeo, dMat);
      geoGroup.add(new THREE.Line(dGeo, dMat));
    }

    const geoBowGeo = new THREE.SphereGeometry(
      1.38,
      40,
      32,
      -Math.PI * 0.44,
      Math.PI * 0.88,
      Math.PI * 0.15,
      Math.PI * 0.7
    );
    const geoBowMat = new THREE.ShaderMaterial({
      vertexShader: SHELL_DOME_VERT,
      fragmentShader: SHELL_DOME_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0xf43f5e) },
        uOpacity: { value: 0.62 },
        uTime: { value: 0 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const geoBowMesh = new THREE.Mesh(geoBowGeo, geoBowMat);
    geoBowMesh.position.set(-0.08, 0, 0);
    geoGroup.add(geoBowMesh);
    disposables.push(
      geoEarthGeo,
      geoEarthMat,
      geoAuroraGeoN,
      geoAuroraGeoS,
      geoAuroraMat,
      geoBowGeo,
      geoBowMat
    );

    const onResize = () => {
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let animId = 0;
    let isInView = true;
    let lastTs = performance.now();
    let elapsed = 0;
    let modeElapsed = 0;
    let lastMode = modeRef.current;
    let lastReset = resetSeqRef.current;
    let gliding = true;
    const sepVec = new THREE.Vector3();

    const animate = (now: number) => {
      if (!isInView) {
        animId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      modeElapsed += dt;

      const cur = modeRef.current;
      flareGroup.visible = cur === "flare";
      sepGroup.visible = cur === "sep";
      cmeGroup.visible = cur === "cme";
      geoGroup.visible = cur === "g5";

      if (cur !== lastMode || resetSeqRef.current !== lastReset) {
        if (cur !== lastMode) modeElapsed = 0;
        lastMode = cur;
        lastReset = resetSeqRef.current;
        gliding = true;
      }

      if (gliding) {
        const a = 1 - Math.exp(-dt * 5.2);
        const wantTarget = new THREE.Vector3(0, 0, 0);
        const wantPos =
          cur === "sep"
            ? new THREE.Vector3(0.0, 1.55, 5.4)
            : cur === "cme"
              ? new THREE.Vector3(0.3, 1.15, 4.9)
              : cur === "g5"
                ? new THREE.Vector3(-0.9, 0.85, 4.15)
                : new THREE.Vector3(0.75, 0.9, 4.65);
        controls.target.lerp(wantTarget, a);
        camera.position.lerp(wantPos, a);
        if (camera.position.distanceTo(wantPos) < 0.03) gliding = false;
      }

      // Scene 1 animations
      if (cur === "flare") {
        flareSun.rotation.y = elapsed * 0.08;
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.6), 2);
        flareSunMat.uniforms.uTime.value = elapsed;
        flareSunMat.uniforms.uFlareHotspot.value = 0.75 + pulse * 0.95;
        flashSprite.scale.setScalar(1.0 + pulse * 0.85);
        flashSpriteMat.opacity = 0.45 + pulse * 0.45;
        for (const fw of xrayRings) {
          const p = (elapsed * 0.65 + fw.phase) % 1;
          fw.mesh.position.set(0.65 + p * 3.1, 0.25, 0.68 * (1 - p * 0.6));
          fw.mesh.scale.setScalar(0.7 + p * 2.9);
          fw.mat.opacity = Math.sin(p * Math.PI) * 0.8;
        }
      }

      // Scene 2 animations
      if (cur === "sep") {
        sepSun.rotation.y = elapsed * 0.07;
        sepSunMat.uniforms.uTime.value = elapsed;
        sepEarth.rotation.y = elapsed * 0.18;
        sepEarthMat.uniforms.uCloudOffset.value = elapsed * 0.008;
        polarCapMat.opacity = 0.55 + 0.3 * Math.sin(elapsed * 4.2);
        const attr = sepPGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < sepParticleCount; i++) {
          sepT[i] = (sepT[i] + dt * 0.72 * sepOff[i].spd) % 1;
          const u = sepT[i];
          parkerCurve.getPoint(u, sepVec);
          const funnel = Math.max(0, (u - 0.82) / 0.18);
          attr.setXYZ(
            i,
            sepVec.x,
            sepVec.y + sepOff[i].dy * (1 - funnel) + funnel * sepOff[i].sign * 0.62,
            sepVec.z + sepOff[i].dz * (1 - funnel * 0.7)
          );
        }
        attr.needsUpdate = true;
      }

      // Scene 3 animations
      if (cur === "cme") {
        cmeSun.rotation.y = elapsed * 0.06;
        cmeSunMat.uniforms.uTime.value = elapsed;
        const p = (0.38 + modeElapsed * 0.22) % 1;
        cmeEjectaPivot.position.set(-0.9 + p * 3.1, 0, 0);
        const s = 0.45 + p * 1.45;
        cmeEjectaPivot.scale.set(s * 0.78, s, s);
        cmeDomeMat.uniforms.uTime.value = elapsed;
        cmeDomeMat.uniforms.uOpacity.value = Math.max(0.32, Math.sin(p * Math.PI) * 0.94);
        ropeMat.opacity = Math.max(0.28, Math.sin(p * Math.PI) * 0.9);
        cmeCloudMat.opacity = Math.max(0.32, Math.sin(p * Math.PI) * 0.92);
      }

      // Scene 4 animations
      if (cur === "g5") {
        geoEarth.rotation.y = elapsed * 0.18;
        geoEarthMat.uniforms.uCloudOffset.value = elapsed * 0.007;
        geoAuroraMat.uniforms.uTime.value = elapsed;
        geoBowMat.uniforms.uTime.value = elapsed;
        const pulse = 0.96 + 0.04 * Math.sin(elapsed * 3.5);
        geoBowMesh.scale.set(pulse * 0.86, 1.04, 1.04);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isInView) animId = requestAnimationFrame(animate);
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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      for (const item of disposables) item.dispose();
    };
  }, []);

  const activeSpec =
    PHENOMENA.find((p) => p.id === selectedId) ?? PHENOMENA[0];

  return (
    <section id="phenomenon-lab" className="scroll-mt-24 py-14 lg:py-16">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_72%_45%,rgba(56,189,248,0.1),transparent_70%),radial-gradient(ellipse_40%_45%_at_18%_25%,rgba(245,158,11,0.06),transparent_65%)]"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12">
          {/* Left 5 Cols: Clean Heading + 4 Clickable Phenomenon Tabs */}
          <div className="flex flex-col justify-between border-b border-white/10 p-6 sm:p-8 lg:col-span-5 lg:border-r lg:border-b-0">
            <div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-amber-300/90 uppercase">
                Interactive Phenomenon Lab
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Four Solar Events That Reach Earth
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                Select any event below to inspect how it propagates across space in close-up interactive 3D.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Solar events that reach Earth"
              className="mt-6 divide-y divide-white/10 border-y border-white/10"
            >
              {PHENOMENA.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <div
                    key={item.id}
                    className={`border-l-2 transition-colors ${
                      isSelected
                        ? `${item.accentBorder} bg-white/[0.03]`
                        : "border-l-transparent hover:bg-white/[0.02]"
                    }`}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedId(item.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                    >
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            isSelected ? item.accentText : "text-slate-500"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {item.title}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.engine}
                      </span>
                    </button>

                    {isSelected && (
                      <div className="space-y-3 px-4 pb-4 pl-10">
                        <p className="font-mono text-[11px] text-slate-400">
                          {item.subtitle}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                          {item.explanation}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {item.everydayImpact}
                        </p>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => onLaunchInFull3D(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs font-medium text-sky-300 transition hover:text-sky-200"
                          >
                            <span>Launch in Full Sun-to-Earth 3D</span>
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 7 Cols: Interactive Drag-to-Rotate Three.js 3D Closeup Stage */}
          <div className="relative min-h-[430px] bg-[#04060B]/70 lg:col-span-7 lg:min-h-[540px]">
            <div
              ref={containerRef}
              className="h-full min-h-[430px] w-full cursor-grab active:cursor-grabbing lg:min-h-[540px]"
            />

            {/* Corner HUD Overlays */}
            <div className="pointer-events-none absolute top-4 left-4 z-10 space-y-1">
              <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-slate-950/75 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-amber-300 uppercase backdrop-blur-md">
                {activeSpec.hudTag}
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-950/65 px-3 py-1 font-mono text-[11px] text-slate-200 backdrop-blur-md">
                {activeSpec.speedReadout}
              </div>
            </div>

            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <span className="pointer-events-none rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1 font-mono text-[10px] tracking-widest text-slate-300 uppercase backdrop-blur-md">
                Drag to Orbit
              </span>
              {interacted && (
                <button
                  type="button"
                  onClick={() => {
                    resetSeqRef.current += 1;
                    setInteracted(false);
                  }}
                  aria-label="Reset 3D phenomenon view"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1 text-[10px] font-medium text-slate-200 backdrop-blur-md transition hover:text-white"
                >
                  <RotateCcw className="h-3 w-3 text-amber-300" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
