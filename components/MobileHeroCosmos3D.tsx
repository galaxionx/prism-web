"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type MobileHeroPreset = "corridor" | "solar" | "earth";

interface MobileHeroCosmos3DProps {
  kp?: number;
  flowSpeed?: number;
  bz?: number;
  flareProb?: number;
  preset: MobileHeroPreset;
  touchOrbitEnabled: boolean;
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

    float turb = fbm(vLocalPos * 1.45 + vec3(uTime * 0.045, -uTime * 0.03, uTime * 0.035));
    vec2 uvA = vUv + vec2(uTime * 0.0028 + (turb - 0.5) * 0.01, (turb - 0.5) * 0.008);
    vec2 uvB = vUv * 1.15 - vec2(uTime * 0.002, 0.0);
    vec3 texA = texture2D(uSunTex, uvA).rgb;
    vec3 texB = texture2D(uSunTex, uvB).rgb;
    vec3 base = mix(texA, texB, 0.35);

    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    float gran = clamp((lum - 0.12) / 0.65 + (turb - 0.5) * 0.28, 0.0, 1.0);

    vec3 darkPlasma = vec3(0.24, 0.04, 0.006);
    vec3 midOrange = vec3(0.92, 0.32, 0.04);
    vec3 goldBright = vec3(1.0, 0.72, 0.24);
    vec3 whiteCore = vec3(1.0, 0.94, 0.76);

    vec3 col = mix(darkPlasma, midOrange, smoothstep(0.04, 0.38, gran));
    col = mix(col, goldBright, smoothstep(0.36, 0.75, gran));
    col = mix(col, whiteCore, smoothstep(0.76, 0.98, gran));

    // Cinematic warm Fresnel rim right along the towering southern solar limb
    float rim = pow(1.0 - ndotv, 2.8);
    float limbHot = pow(1.0 - ndotv, 5.2);
    col *= mix(0.68, 1.08, pow(ndotv, 0.42));
    col += vec3(1.0, 0.45, 0.08) * rim * (0.72 + uFlareProb * 0.55);
    col += vec3(1.0, 0.88, 0.62) * limbHot * 0.85;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CORONA_FRAG = `
  uniform float uFlareProb;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    // BackSide shell: soft golden-orange glow fading outward from the limb
    float edge = clamp(dot(-N, V), 0.0, 1.0);
    float glow = pow(edge, 3.8) * (0.78 + uFlareProb * 0.45);
    vec3 col = mix(vec3(1.0, 0.34, 0.04), vec3(1.0, 0.76, 0.32), pow(edge, 2.0));
    gl_FragColor = vec4(col * glow, glow * 0.92);
  }
`;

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

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(L + V);

    float ndotl = dot(N, L);
    float dayMask = smoothstep(-0.18, 0.34, ndotl);
    float diff = max(ndotl, 0.0);

    vec3 dayTex = texture2D(uDayTex, vUv).rgb;
    vec3 nightTex = texture2D(uNightTex, vUv).rgb;
    float specMask = texture2D(uSpecTex, vUv).r;

    // Subtle crisp blue ocean sheen on top sunlit hemisphere
    float spec = pow(max(dot(N, H), 0.0), 32.0) * specMask * dayMask * 0.38;
    vec3 dayCol = dayTex * (0.14 + diff * 1.18) + vec3(0.45, 0.72, 1.0) * spec;

    // Warm golden city lights on dark nightside hemisphere
    vec3 nightCol = nightTex * vec3(1.15, 0.85, 0.45) * (1.0 - dayMask) * 0.95;

    // Subtle amber-violet twilight band along terminator
    float twilight = exp(-pow(ndotl * 5.0, 2.0));
    vec3 twCol = vec3(0.28, 0.42, 0.75) * twilight * 0.24;

    // Crisp atmospheric blue Fresnel rim
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    float sunRim = mix(0.28, 1.0, smoothstep(-0.35, 0.55, ndotl));
    vec3 atmoRim = vec3(0.22, 0.62, 1.0) * rim * sunRim * 1.1;

    gl_FragColor = vec4(dayCol + nightCol + twCol + atmoRim, 1.0);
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
    float lit = smoothstep(-0.18, 0.36, ndotl);
    // earth-clouds.png stores cloud opacity in alpha channel (matching SpaceCosmosWebGL)
    float alpha = texture2D(uCloudsTex, vUv).a * (0.14 + 0.72 * lit);
    vec3 cloudCol = vec3(0.95, 0.98, 1.0) * (0.04 + max(ndotl, 0.0) * 1.15);
    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

const DOME_VERT = `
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

const DOME_FRAG = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    // Whisper-thin sapphire-cyan bow-shock crescent with soft Fresnel limb fade
    float fresnel = pow(1.0 - abs(dot(N, V)), 3.1);
    float bottomFade = smoothstep(0.0, 0.72, vUv.y);
    float crest = smoothstep(0.28, 0.95, vUv.y);
    float alpha = (0.04 + fresnel * 0.96) * bottomFade * (0.45 + 0.55 * crest) * uOpacity;
    gl_FragColor = vec4(uColor * (0.78 + fresnel * 0.72), alpha);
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
    // Taper softly to zero at both solar limb footpoints
    float arcFade = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 0.75);
    float core = 0.65 + 0.35 * sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
    gl_FragColor = vec4(uColor * (1.0 + 0.4 * arcFade), arcFade * core * uOpacity);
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
    float wave = 0.55 + 0.45 * sin(vUv.x * 37.699 + uTime * 2.1) * sin(vUv.x * 18.849 - uTime * 1.4);
    float vert = smoothstep(0.0, 0.16, vUv.y) * pow(1.0 - vUv.y, 1.65);
    vec3 col = mix(uColorBottom, uColorTop, vUv.y);
    gl_FragColor = vec4(col, vert * wave * uOpacity);
  }
`;

function createRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0.0, innerRgba);
    g.addColorStop(0.36, midRgba);
    g.addColorStop(0.7, "rgba(251, 146, 60, 0.08)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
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
  kp = 2.0,
  flowSpeed = 390,
  bz = -1.5,
  flareProb = 0.1,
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
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 160);
    camera.position.set(0, 0.15, 9.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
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
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = Math.PI - 0.55;
    controls.target.set(0, 0.15, 0);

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

    const sunTex = loadTex("/textures/sun-surface.jpg", true);
    const earthDayTex = loadTex("/textures/earth-day.jpg", true);
    const earthNightTex = loadTex("/textures/earth-night.png", true);
    const earthCloudsTex = loadTex("/textures/earth-clouds.png", true);
    const earthSpecTex = loadTex("/textures/earth-spec.jpg", true);
    const glowSpriteTex = createRadialGlowTexture(
      "rgba(255, 224, 148, 0.72)",
      "rgba(251, 146, 60, 0.34)"
    );
    const dotTex = createSoftDotTexture();
    disposables.push(glowSpriteTex, dotTex);

    // 1. Multi-Depth Starfield
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;
      const temp = Math.random();
      if (temp > 0.8) {
        starCol[i * 3] = 1.0;
        starCol[i * 3 + 1] = 0.87;
        starCol[i * 3 + 2] = 0.68;
      } else if (temp > 0.55) {
        starCol[i * 3] = 0.72;
        starCol[i * 3 + 1] = 0.86;
        starCol[i * 3 + 2] = 1.0;
      } else {
        starCol[i * 3] = 0.94;
        starCol[i * 3 + 1] = 0.96;
        starCol[i * 3 + 2] = 1.0;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.2,
      map: dotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat);

    // 2. Distant Curved Solar Limb (top ~12-16% sweeping amber arc above deep-space gulf)
    const sunRadius = 5.6;
    const sunCenterY = 9.25;
    const sunCenterZ = -2.5;
    const sunGroup = new THREE.Group();
    sunGroup.position.set(0, sunCenterY, sunCenterZ);
    scene.add(sunGroup);

    const sunGeo = new THREE.SphereGeometry(sunRadius, 72, 56);
    const sunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uSunTex: { value: sunTex },
        uTime: { value: 0 },
        uFlareProb: { value: 0.1 },
      },
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunGroup.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    const coronaGeo = new THREE.SphereGeometry(sunRadius * 1.08, 64, 48);
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: CORONA_FRAG,
      uniforms: { uFlareProb: { value: 0.1 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    sunGroup.add(new THREE.Mesh(coronaGeo, coronaMat));
    disposables.push(coronaGeo, coronaMat);

    // Focused golden atmospheric halo hugging the distant limb (keeps gulf pitch-black)
    const sunHaloMat = new THREE.SpriteMaterial({
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sunHalo = new THREE.Sprite(sunHaloMat);
    sunHalo.position.set(0, 3.85, -3.1);
    sunHalo.scale.set(10.5, 3.6, 1);
    scene.add(sunHalo);
    disposables.push(sunHaloMat);

    // 2 Delicate Semi-Elliptical Magnetic Prominence Arcs fading softly into the solar limb
    const createProminenceArc = (
      centerX: number,
      halfSpanX: number,
      archDepth: number,
      zOff: number
    ) => {
      const pts: THREE.Vector3[] = [];
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = Math.PI * (1 - t); // pi -> 0
        const x = centerX + Math.cos(ang) * halfSpanX;
        const baseLimbY =
          sunCenterY - Math.sqrt(Math.max(0.1, sunRadius * sunRadius - x * x));
        const archOut = Math.sin(ang) * archDepth;
        pts.push(
          new THREE.Vector3(
            x,
            baseLimbY + 0.06 - archOut,
            sunCenterZ + zOff + Math.sin(ang) * 0.18
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 44, 0.018, 8, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: LOOP_VERT,
        fragmentShader: LOOP_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color(0xfb923c) },
          uOpacity: { value: 0.58 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      disposables.push(geo, mat);
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      return mat;
    };
    const promMat1 = createProminenceArc(-1.55, 0.58, 0.42, 0.25);
    const promMat2 = createProminenceArc(1.48, 0.52, 0.36, 0.12);

    // 3. Jewel-Like 3D Earth (~28% viewport width) Creating Dramatic Deep-Space Separation
    const earthRadius = 0.76;
    const earthCenterY = -0.68;
    const earthGroup = new THREE.Group();
    earthGroup.position.set(0, earthCenterY, 0.0);
    scene.add(earthGroup);

    const sunDir = new THREE.Vector3(0.12, 0.96, 0.25).normalize();

    const earthGeo = new THREE.SphereGeometry(earthRadius, 64, 48);
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDayTex: { value: earthDayTex },
        uNightTex: { value: earthNightTex },
        uSpecTex: { value: earthSpecTex },
        uSunDir: { value: sunDir },
      },
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.z = 0.22;
    earthGroup.add(earthMesh);
    disposables.push(earthGeo, earthMat);

    const cloudGeo = new THREE.SphereGeometry(earthRadius * 1.018, 48, 36);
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
    earthGroup.add(cloudMesh);
    disposables.push(cloudGeo, cloudMat);

    // Proportional atmospheric blue halo around Earth
    const earthGlowTex = createRadialGlowTexture(
      "rgba(56, 189, 248, 0.45)",
      "rgba(37, 99, 235, 0.14)"
    );
    const earthGlowMat = new THREE.SpriteMaterial({
      map: earthGlowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const earthGlow = new THREE.Sprite(earthGlowMat);
    earthGlow.scale.set(earthRadius * 3.1, earthRadius * 3.1, 1);
    earthGroup.add(earthGlow);
    disposables.push(earthGlowTex, earthGlowMat);

    // Delicate Shimmering Polar Aurora Curtain Ribbon hugging the north polar cap
    const auroraGeo = new THREE.CylinderGeometry(
      earthRadius * 0.41,
      earthRadius * 0.34,
      earthRadius * 0.19,
      48,
      1,
      true
    );
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      uniforms: {
        uColorBottom: { value: new THREE.Color(0x34d399) },
        uColorTop: { value: new THREE.Color(0x38bdf8) },
        uTime: { value: 0 },
        uOpacity: { value: 0.68 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const auroraRing = new THREE.Mesh(auroraGeo, auroraMat);
    auroraRing.position.set(
      earthRadius * 0.04,
      earthRadius * 0.91,
      earthRadius * 0.1
    );
    auroraRing.rotation.z = -0.06;
    earthGroup.add(auroraRing);
    disposables.push(auroraGeo, auroraMat);

    // 4. Whisper-Thin Sapphire-Cyan Bow-Shock Crescent & Subtle Flux Wisps (no stiff ribs)
    const shieldGroup = new THREE.Group();
    earthGroup.add(shieldGroup);

    const createBowLine = (
      xScale: number,
      peakY: number,
      dropFactor: number,
      zShift: number,
      opacity: number
    ) => {
      const pts: THREE.Vector3[] = [];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * 2 - 1; // -1..1
        const x = t * earthRadius * xScale;
        const y = earthRadius * peakY - t * t * earthRadius * dropFactor;
        const z = zShift - t * t * earthRadius * 0.25;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
      const mat = new THREE.LineBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      disposables.push(geo, mat);
      shieldGroup.add(new THREE.Line(geo, mat));
      return mat;
    };

    const shieldMats = [
      createBowLine(1.52, 1.54, 1.48, 0.06, 0.22),
      createBowLine(1.36, 1.38, 1.62, -0.08, 0.12),
      createBowLine(1.74, 1.62, 1.58, -0.14, 0.09),
    ];

    // Whisper-thin translucent bow-shock dome shell with smooth Fresnel fade
    const domeGeo = new THREE.SphereGeometry(
      earthRadius * 1.56,
      56,
      28,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.52
    );
    const domeMat = new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x38bdf8) },
        uOpacity: { value: 0.24 },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shieldDome = new THREE.Mesh(domeGeo, domeMat);
    shieldGroup.add(shieldDome);
    disposables.push(domeGeo, domeMat);

    // 5. Three Faint Curved Solar Magnetic Flux Wisps Across the Starry Gulf
    const ribbonDefs = [
      { sx: -1.1, cx: -1.75, ex: -2.35, z: -0.25 },
      { sx: 0.04, cx: 0.14, ex: 0.36, z: 0.08 },
      { sx: 1.15, cx: 1.82, ex: 2.38, z: -0.2 },
    ];
    const ribbonMats: THREE.LineBasicMaterial[] = [];
    for (const def of ribbonDefs) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(def.sx, 3.85, -2.05),
        new THREE.Vector3(def.sx * 1.08, 2.35, -0.65),
        new THREE.Vector3(def.cx, 0.55, 0.25 + def.z),
        new THREE.Vector3(def.ex, -2.15, 0.15 + def.z),
      ]);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
      const mat = new THREE.LineBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      scene.add(new THREE.Line(geo, mat));
      disposables.push(geo, mat);
      ribbonMats.push(mat);
    }

    // 6. Fine Luminous Solar Wind Dust Particles Streaming Across Deep Space
    const windCount = 210;
    const windX0 = new Float32Array(windCount);
    const windZ0 = new Float32Array(windCount);
    const windPhase = new Float32Array(windCount);
    const windMul = new Float32Array(windCount);
    const windPos = new Float32Array(windCount * 3);

    for (let i = 0; i < windCount; i++) {
      windX0[i] = (Math.random() - 0.5) * 4.8;
      windZ0[i] = (Math.random() - 0.5) * 2.2 - 0.35;
      windPhase[i] = Math.random();
      windMul[i] = 0.72 + Math.random() * 0.65;
    }

    const windGeo = new THREE.BufferGeometry();
    windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      size: 0.056,
      map: dotTex,
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const windPoints = new THREE.Points(windGeo, windMat);
    scene.add(windPoints);
    disposables.push(windGeo, windMat);

    // Resize Observer
    const onResize = () => {
      const w = container.clientWidth || 390;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // IntersectionObserver to pause WebGL loop cleanly when scrolled to Screen 2
    let inView = true;
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastPreset: MobileHeroPreset = stateRef.current.preset;
    let gliding = true;
    const goalTarget = new THREE.Vector3(0, 0.15, 0);
    const goalPos = new THREE.Vector3(0, 0.15, 9.8);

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

      // Update Sun & Prominence Shaders
      sunMat.uniforms.uTime.value = elapsed;
      sunMat.uniforms.uFlareProb.value = curFlare;
      coronaMat.uniforms.uFlareProb.value = curFlare;
      sunMesh.rotation.y = elapsed * 0.012;
      const promPulse = 0.48 + 0.22 * Math.sin(elapsed * 2.2) + curFlare * 0.3;
      promMat1.uniforms.uOpacity.value = Math.min(0.95, promPulse);
      promMat2.uniforms.uOpacity.value = Math.min(0.95, promPulse * 0.9);

      // Rotate Earth & Clouds smoothly
      earthMesh.rotation.y = elapsed * 0.09 + 2.35;
      cloudMesh.rotation.y = elapsed * 0.115 + 2.35;

      // Dynamic Kp-driven Shield Compression & Aurora Intensity
      const stormNorm = Math.max(0, Math.min(1, (curKp - 2) / 6));
      const shieldScale = 1.0 - stormNorm * 0.16;
      shieldGroup.scale.set(1 + stormNorm * 0.03, shieldScale, 1 + stormNorm * 0.03);

      const shieldColor =
        curKp >= 7 || curBz <= -10
          ? 0xfb7185
          : curKp >= 5
            ? 0xfbbf24
            : 0x38bdf8;
      for (const m of shieldMats) {
        m.color.setHex(shieldColor);
      }
      domeMat.uniforms.uColor.value.setHex(shieldColor);
      domeMat.uniforms.uOpacity.value = 0.25 + stormNorm * 0.22;

      auroraMat.uniforms.uTime.value = elapsed;
      auroraMat.uniforms.uColorBottom.value.setHex(
        curKp >= 7 ? 0xf43f5e : curKp >= 5 ? 0x2dd4bf : 0x34d399
      );
      auroraMat.uniforms.uColorTop.value.setHex(
        curKp >= 7 ? 0xe879f9 : 0x38bdf8
      );
      auroraMat.uniforms.uOpacity.value = 0.56 + stormNorm * 0.38;
      auroraRing.scale.setScalar(1 + stormNorm * 0.16);

      // Update Vertical Downward Solar Wind Particles Deflecting Around Magnetopause
      const windRate = Math.max(0.14, Math.min(0.48, (curSpeed || 390) / 1450));
      const posAttr = windGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < windCount; i++) {
        let p = windPhase[i] + dt * windRate * windMul[i];
        if (p > 1) p -= 1;
        windPhase[i] = p;

        // Flow gracefully from distant solar limb (+3.95) across the starry gulf (-3.4)
        const y = 3.95 - p * 7.35;
        let x = windX0[i];
        const z = windZ0[i];

        // Deflect subtly around Earth's delicate bow-shock (centered at earthCenterY = -0.68)
        const dy = y - (earthCenterY + 0.18);
        const radial = Math.sqrt(x * x + dy * dy * 0.8);
        if (radial < 1.38 && y < 0.75 && y > -1.9) {
          const push = (1.38 - radial) * 0.52;
          const sign = x >= 0 ? 1 : -1;
          x += sign * push;
        }

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;

      for (const rm of ribbonMats) {
        rm.opacity = 0.07 + 0.035 * Math.sin(elapsed * 1.8) + stormNorm * 0.08;
      }

      // Smooth Camera Presets
      if (curPreset !== lastPreset) {
        lastPreset = curPreset;
        gliding = true;
      }

      if (curPreset === "solar") {
        goalTarget.set(0, 3.85, -2.2);
        goalPos.set(0.2, 2.95, 3.65);
      } else if (curPreset === "earth") {
        goalTarget.set(0, -0.62, 0.0);
        goalPos.set(0.32, -0.05, 3.15);
      } else {
        goalTarget.set(0, 0.15, 0);
        goalPos.set(0, 0.15, 9.8);
      }

      if (gliding) {
        const alpha = 1 - Math.exp(-dt * 4.5);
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
      aria-label="Interactive vertical 3D Sun-to-Earth space weather scene"
    />
  );
}
