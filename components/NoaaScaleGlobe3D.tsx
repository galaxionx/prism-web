"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RotateCcw } from "lucide-react";

export type NoaaScaleKind = "G" | "R" | "S";
export type NoaaScaleLevel = 1 | 2 | 3 | 4 | 5;

interface NoaaScaleGlobe3DProps {
  scale: NoaaScaleKind;
  level: NoaaScaleLevel;
  hudSummary: string;
}

const GLOBE_VERT = `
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

const GLOBE_FRAG = `
  uniform sampler2D uDayTex;
  uniform sampler2D uNightTex;
  uniform sampler2D uCloudsTex;
  uniform sampler2D uSpecTex;
  uniform sampler2D uNormalTex;
  uniform float uCloudOffset;
  uniform float uDayBlackout;
  uniform float uDaySpread;
  uniform vec3 uBlackoutColor;
  varying vec3 vNormalWorld;
  varying vec3 vTangentWorld;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 geoN = normalize(vNormalWorld);
    vec3 T = normalize(vTangentWorld - geoN * dot(geoN, vTangentWorld));
    vec3 B = cross(geoN, T);
    vec3 nMap = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(geoN + T * nMap.x * 0.5 + B * nMap.y * 0.5);

    vec3 V = normalize(cameraPosition - vWorldPos);
    // Sun illuminates from left (-X)
    vec3 L = normalize(vec3(-1.0, 0.08, 0.25));

    float ndotlGeo = dot(geoN, L);
    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.08, 0.16, ndotlGeo);
    float twilight = smoothstep(-0.14, 0.01, ndotlGeo) * (1.0 - smoothstep(0.01, 0.16, ndotlGeo));

    vec3 dayAlbedo = pow(texture2D(uDayTex, vUv).rgb, vec3(2.15));
    float oceanMask = texture2D(uSpecTex, vUv).r;
    vec3 nightRaw = texture2D(uNightTex, vUv).rgb;
    vec3 nightLights = pow(max(nightRaw - vec3(0.12), vec3(0.0)) * 1.25, vec3(1.95));
    float nightMask = 1.0 - smoothstep(-0.1, 0.08, ndotlGeo);

    float cloud = texture2D(uCloudsTex, vUv + vec2(uCloudOffset, 0.0)).a;
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(geoN, H), 0.0), 48.0) * oceanMask * (1.0 - cloud * 0.8) * 0.65 * dayFactor;

    vec3 dayLit = dayAlbedo * (0.04 + max(ndotl, 0.0) * 1.28) * (1.0 - cloud * 0.3) + vec3(1.1, 1.0, 0.88) * spec;
    vec3 nightLit = dayAlbedo * 0.015 + nightLights * vec3(1.75, 1.1, 0.45) * nightMask * (1.0 - cloud * 0.65);

    vec3 surf = mix(nightLit, dayLit, dayFactor);
    surf = mix(surf, vec3(0.92, 0.96, 1.0) * (0.06 + max(ndotl, 0.0) * 1.05), cloud * (0.18 + 0.56 * dayFactor));
    surf += vec3(0.7, 0.28, 0.08) * twilight * 0.14;

    // R-Scale D-layer dayside ionospheric absorption highlight
    float subsolarMatch = smoothstep(uDaySpread, 0.96, ndotlGeo);
    surf += uBlackoutColor * subsolarMatch * uDayBlackout * 0.72;

    float fres = pow(1.0 - max(dot(geoN, V), 0.0), 4.0);
    surf += vec3(0.22, 0.56, 1.0) * fres * (0.1 + 0.55 * dayFactor);
    gl_FragColor = vec4(surf, 1.0);
  }
`;

const AURORA_OVAL_FRAG = `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uOuterColor;
  varying vec2 vUv;
  void main() {
    float vFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.45);
    float rays = 0.55 + 0.45 * sin(vUv.x * 54.0 + uTime * 3.0) * cos(vUv.x * 27.0 - uTime * 2.1);
    vec3 col = mix(vec3(0.18, 1.4, 0.75), uOuterColor, smoothstep(0.3, 0.92, vUv.y));
    float alpha = vFade * rays * uIntensity;
    gl_FragColor = vec4(col * alpha, clamp(alpha, 0.0, 0.95));
  }
`;

const SHIELD_VERT = `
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

const SHIELD_FRAG = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;
  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float dome = smoothstep(0.22, 0.78, clamp(-vLocalDir.x, 0.0, 1.0));
    float rim = pow(1.0 - abs(dot(N, V)), 1.65);
    float wave = 0.82 + 0.18 * sin(vLocalDir.y * 14.0 + uTime * 3.8);
    float alpha = dome * (0.14 + rim * 0.84) * wave * uOpacity;
    gl_FragColor = vec4(uColor * (1.1 + rim * 0.7), clamp(alpha, 0.0, 0.9));
  }
`;

function createDotTex() {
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

const LEVEL_HEX: Record<NoaaScaleLevel, number> = {
  1: 0x34d399,
  2: 0x38bdf8,
  3: 0xfbbf24,
  4: 0xf97316,
  5: 0xf43f5e,
};

// Geomagnetic aurora reach latitude by G level (degrees)
const AURORA_LATS: Record<NoaaScaleLevel, number> = {
  1: 65,
  2: 58,
  3: 52,
  4: 46,
  5: 40,
};

export default function NoaaScaleGlobe3D({
  scale,
  level,
  hudSummary,
}: NoaaScaleGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ scale, level });
  const resetSeqRef = useRef(0);
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    propsRef.current = { scale, level };
  }, [scale, level]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 440;
    const h = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);
    camera.position.set(-1.35, 1.15, 3.85);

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
    controls.minDistance = 2.4;
    controls.maxDistance = 6.2;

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
    const dayTex = loadTex("/textures/earth-day.jpg");
    const nightTex = loadTex("/textures/earth-night.png");
    const cloudsTex = loadTex("/textures/earth-clouds.png");
    const specTex = loadTex("/textures/earth-spec.jpg");
    const normalTex = loadTex("/textures/earth-normal.jpg");
    const dotTex = createDotTex();
    disposables.push(dotTex);

    // Subtle Starfield
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 12 + Math.random() * 14;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.09,
      map: dotTex,
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(starGeo, starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // Tilted PBR Earth Sphere
    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = (23.4 * Math.PI) / 180;
    scene.add(earthTilt);

    const earthGeo = new THREE.SphereGeometry(0.92, 64, 64);
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VERT,
      fragmentShader: GLOBE_FRAG,
      uniforms: {
        uDayTex: { value: dayTex },
        uNightTex: { value: nightTex },
        uCloudsTex: { value: cloudsTex },
        uSpecTex: { value: specTex },
        uNormalTex: { value: normalTex },
        uCloudOffset: { value: 0 },
        uDayBlackout: { value: 0 },
        uDaySpread: { value: 0.55 },
        uBlackoutColor: { value: new THREE.Color(0xfbbf24) },
      },
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthTilt.add(earthMesh);

    // 1. G-SCALE ASSETS: Dynamic Polar Aurora Ovals + Magnetopause Shield
    const gGroup = new THREE.Group();
    scene.add(gGroup);

    const auroraCurtainGeo = new THREE.CylinderGeometry(1.06, 0.98, 0.18, 48, 1, true);
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: AURORA_OVAL_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.9 },
        uOuterColor: { value: new THREE.Color(0xf43f5e) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const northOval = new THREE.Mesh(auroraCurtainGeo, auroraMat);
    const southOval = new THREE.Mesh(auroraCurtainGeo, auroraMat);
    earthTilt.add(northOval, southOval);

    const shieldGeo = new THREE.SphereGeometry(
      1.32,
      40,
      32,
      -Math.PI * 0.44,
      Math.PI * 0.88,
      Math.PI * 0.16,
      Math.PI * 0.68
    );
    const shieldMat = new THREE.ShaderMaterial({
      vertexShader: SHIELD_VERT,
      fragmentShader: SHIELD_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.75 },
        uColor: { value: new THREE.Color(0xfbbf24) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    gGroup.add(shieldMesh);

    // Sunward wind particle stream
    const windCount = 90;
    const windT = Float32Array.from({ length: windCount }, () => Math.random());
    const windYZ = Array.from({ length: windCount }, () => ({
      y: (Math.random() - 0.5) * 1.4,
      z: (Math.random() - 0.5) * 1.4,
      mul: 0.8 + Math.random() * 0.4,
    }));
    const windPos = new Float32Array(windCount * 3);
    const windGeo = new THREE.BufferGeometry();
    windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      size: 0.055,
      map: dotTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    gGroup.add(new THREE.Points(windGeo, windMat));

    // 2. R-SCALE ASSETS: Sunlit Ionospheric D-Layer Rings & X-Ray Beams
    const rGroup = new THREE.Group();
    scene.add(rGroup);

    const xRays: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    const xRayGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.35, 8);
    xRayGeo.rotateZ(Math.PI * 0.5);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(mat);
      const m = new THREE.Mesh(xRayGeo, mat);
      const ang = (i - 2) * 0.25;
      m.position.set(-2.1, Math.sin(ang) * 0.55, Math.cos(ang) * 0.25 - 0.15);
      rGroup.add(m);
      xRays.push({ mesh: m, mat, phase: i / 5 });
    }

    const rCapGeo = new THREE.SphereGeometry(
      0.96,
      36,
      24,
      Math.PI * 0.56,
      Math.PI * 0.88,
      Math.PI * 0.12,
      Math.PI * 0.76
    );
    const rCapMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    rGroup.add(new THREE.Mesh(rCapGeo, rCapMat));

    // 3. S-SCALE ASSETS: Polar Cap Domes + Proton Streaks + LEO & GEO Orbit Rings
    const sGroup = new THREE.Group();
    scene.add(sGroup);

    const poleDomeGeo = new THREE.SphereGeometry(0.42, 24, 16);
    const poleDomeMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sPoleN = new THREE.Mesh(poleDomeGeo, poleDomeMat);
    sPoleN.position.set(0, 0.86, 0);
    sPoleN.scale.set(1.1, 0.35, 1.1);
    const sPoleS = new THREE.Mesh(poleDomeGeo, poleDomeMat);
    sPoleS.position.set(0, -0.86, 0);
    sPoleS.scale.set(1.1, 0.35, 1.1);
    earthTilt.add(sPoleN, sPoleS);

    // Inner Tilted LEO Orbit + Outer Equatorial GEO Orbit Rings
    const leoGeo = new THREE.TorusGeometry(1.22, 0.015, 10, 64);
    const leoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const leoRing = new THREE.Mesh(leoGeo, leoMat);
    leoRing.rotation.x = Math.PI * 0.5;
    leoRing.rotation.y = (51.6 * Math.PI) / 180;
    sGroup.add(leoRing);

    const geoRingGeo = new THREE.TorusGeometry(1.68, 0.018, 10, 72);
    const geoRingMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const geoRing = new THREE.Mesh(geoRingGeo, geoRingMat);
    geoRing.rotation.x = Math.PI * 0.5;
    sGroup.add(geoRing);

    // High-energy Polar Proton Streaks plunging into North/South poles
    const sepCount = 96;
    const sepT = Float32Array.from({ length: sepCount }, () => Math.random());
    const sepMeta = Array.from({ length: sepCount }, () => ({
      pole: Math.random() > 0.5 ? 1 : -1,
      ang: Math.random() * Math.PI * 2,
      rad: 0.12 + Math.random() * 0.45,
      spd: 0.85 + Math.random() * 0.65,
    }));
    const sepPos = new Float32Array(sepCount * 3);
    const sepGeo = new THREE.BufferGeometry();
    sepGeo.setAttribute("position", new THREE.BufferAttribute(sepPos, 3));
    const sepMat = new THREE.PointsMaterial({
      size: 0.068,
      map: dotTex,
      color: 0xe879f9,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    sGroup.add(new THREE.Points(sepGeo, sepMat));

    disposables.push(
      earthGeo,
      earthMat,
      auroraCurtainGeo,
      auroraMat,
      shieldGeo,
      shieldMat,
      windGeo,
      windMat,
      xRayGeo,
      rCapGeo,
      rCapMat,
      poleDomeGeo,
      poleDomeMat,
      leoGeo,
      leoMat,
      geoRingGeo,
      geoRingMat,
      sepGeo,
      sepMat
    );

    const onResize = () => {
      const nw = container.clientWidth || 440;
      const nh = container.clientHeight || 420;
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
    let lastScale = propsRef.current.scale;
    let lastReset = resetSeqRef.current;
    let gliding = false;

    const animate = (now: number) => {
      if (!isInView) {
        animId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const { scale: curScale, level: curLevel } = propsRef.current;
      const colHex = LEVEL_HEX[curLevel];

      if (curScale !== lastScale || resetSeqRef.current !== lastReset) {
        lastScale = curScale;
        lastReset = resetSeqRef.current;
        gliding = true;
      }

      if (gliding) {
        const a = 1 - Math.exp(-dt * 5.0);
        const wantPos =
          curScale === "R"
            ? new THREE.Vector3(-2.6, 0.55, 2.75)
            : curScale === "S"
              ? new THREE.Vector3(0.45, 1.55, 3.85)
              : new THREE.Vector3(-1.35, 1.15, 3.85);
        controls.target.lerp(new THREE.Vector3(0, 0, 0), a);
        camera.position.lerp(wantPos, a);
        if (camera.position.distanceTo(wantPos) < 0.03) gliding = false;
      }

      earthMesh.rotation.y = elapsed * 0.14 + 0.6;
      earthMat.uniforms.uCloudOffset.value = elapsed * 0.006;

      // Visibility toggles cleanly per scale
      const isG = curScale === "G";
      const isR = curScale === "R";
      const isS = curScale === "S";
      gGroup.visible = isG;
      northOval.visible = isG;
      southOval.visible = isG;
      rGroup.visible = isR;
      sGroup.visible = isS;
      sPoleN.visible = isS;
      sPoleS.visible = isS;

      if (isG) {
        // Dynamically size & position auroral ovals for G1 (65°) -> G5 (40°)
        const latRad = (AURORA_LATS[curLevel] * Math.PI) / 180;
        const ovalScale = Math.cos(latRad) / 0.42; // calibrated to Cylinder radius
        const ovalY = 0.93 * Math.sin(latRad);
        northOval.position.set(0, ovalY, 0);
        northOval.scale.set(ovalScale, 0.75 + curLevel * 0.14, ovalScale);
        southOval.position.set(0, -ovalY, 0);
        southOval.rotation.z = Math.PI;
        southOval.scale.set(ovalScale, 0.75 + curLevel * 0.14, ovalScale);

        auroraMat.uniforms.uTime.value = elapsed;
        auroraMat.uniforms.uIntensity.value = 0.55 + curLevel * 0.14;
        auroraMat.uniforms.uOuterColor.value.setHex(colHex);

        // Compress Magnetopause Dome inward from ~10 Re -> ~6 Re
        const comp = 1.12 - (curLevel - 1) * 0.1;
        shieldMesh.scale.set(comp, 0.92 + curLevel * 0.03, 0.92 + curLevel * 0.03);
        shieldMesh.position.set(-0.42 + (curLevel - 1) * 0.075, 0, 0);
        shieldMat.uniforms.uTime.value = elapsed;
        shieldMat.uniforms.uOpacity.value = 0.38 + curLevel * 0.11;
        shieldMat.uniforms.uColor.value.setHex(colHex);

        earthMat.uniforms.uDayBlackout.value = 0;

        windMat.color.setHex(colHex);
        const wAttr = windGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < windCount; i++) {
          windT[i] = (windT[i] + dt * (0.4 + curLevel * 0.14) * windYZ[i].mul) % 1;
          const x = -2.8 + windT[i] * 2.1;
          wAttr.setXYZ(i, x, windYZ[i].y * (0.4 + windT[i] * 0.4), windYZ[i].z * (0.4 + windT[i] * 0.4));
        }
        wAttr.needsUpdate = true;
      } else if (isR) {
        // R1..R5 Dayside D-layer absorption growing across sunlit half
        earthMat.uniforms.uDayBlackout.value = 0.35 + curLevel * 0.16;
        earthMat.uniforms.uDaySpread.value = 0.76 - (curLevel - 1) * 0.15;
        earthMat.uniforms.uBlackoutColor.value.setHex(colHex);
        rCapMat.color.setHex(colHex);
        rCapMat.opacity = (0.14 + curLevel * 0.07) * (0.85 + 0.15 * Math.sin(elapsed * 4.5));

        for (const r of xRays) {
          const p = (elapsed * (1.2 + curLevel * 0.2) + r.phase) % 1;
          r.mesh.position.x = -2.55 + p * 1.45;
          r.mat.opacity = Math.sin(p * Math.PI) * (0.35 + curLevel * 0.12);
          r.mat.color.setHex(curLevel >= 4 ? 0xfb923c : 0xfef08a);
        }
      } else if (isS) {
        earthMat.uniforms.uDayBlackout.value = 0;
        poleDomeMat.color.setHex(colHex);
        poleDomeMat.opacity = (0.28 + curLevel * 0.11) * (0.85 + 0.15 * Math.sin(elapsed * 5.0));
        const domeScale = 0.8 + curLevel * 0.12;
        sPoleN.scale.set(domeScale, 0.36, domeScale);
        sPoleS.scale.set(domeScale, 0.36, domeScale);

        leoMat.color.setHex(curLevel >= 4 ? 0xf43f5e : curLevel >= 3 ? 0xfbbf24 : 0x38bdf8);
        leoMat.opacity = 0.45 + curLevel * 0.1;
        geoRingMat.color.setHex(colHex);
        geoRingMat.opacity = 0.45 + curLevel * 0.11;
        leoRing.rotation.z = elapsed * 0.35;
        geoRing.rotation.z = -elapsed * 0.15;

        sepMat.color.setHex(colHex);
        const sAttr = sepGeo.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < sepCount; i++) {
          sepT[i] = (sepT[i] + dt * (0.55 + curLevel * 0.18) * sepMeta[i].spd) % 1;
          const u = sepT[i];
          const funnelR = sepMeta[i].rad * (1.85 - u * 1.45);
          const y = sepMeta[i].pole * (2.15 - u * 1.32);
          sAttr.setXYZ(
            i,
            Math.cos(sepMeta[i].ang + elapsed * 0.8) * funnelR,
            y,
            Math.sin(sepMeta[i].ang + elapsed * 0.8) * funnelR
          );
        }
        sAttr.needsUpdate = true;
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

  return (
    <div className="relative h-full min-h-[380px] w-full select-none lg:min-h-[460px]">
      <div
        ref={containerRef}
        className="h-full min-h-[380px] w-full cursor-grab active:cursor-grabbing lg:min-h-[460px]"
      />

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
            aria-label="Reset 3D Earth scale view"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1 text-[10px] font-medium text-slate-200 backdrop-blur-md transition hover:text-white"
          >
            <RotateCcw className="h-3 w-3 text-amber-300" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-10">
        <div className="inline-flex rounded-lg border border-white/10 bg-slate-950/75 px-3 py-1.5 font-mono text-[11px] text-slate-200 backdrop-blur-md">
          {hudSummary}
        </div>
      </div>
    </div>
  );
}
