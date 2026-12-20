"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export type MobileHeroPreset = "earth" | "aurora" | "sun";

interface MobileHeroCosmos3DProps {
  kp?: number;
  flowSpeed?: number;
  bz?: number;
  flareProb?: number;
  preset?: MobileHeroPreset;
  touchOrbitEnabled?: boolean;
}

const EARTH_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = normalize(position);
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
  uniform float uKpNorm;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(L + V);

    float ndotl = dot(N, L);
    float dayMask = smoothstep(-0.18, 0.30, ndotl);
    float diff = max(ndotl, 0.0);

    vec3 dayTex = texture2D(uDayTex, vUv).rgb;
    vec3 nightTex = texture2D(uNightTex, vUv).rgb;
    float specMask = texture2D(uSpecTex, vUv).r;

    // Warm sunlit continents + crisp ocean specular glint toward upper-left Sun
    float spec = pow(max(dot(N, H), 0.0), 40.0) * specMask * dayMask * 0.42;
    vec3 sunTint = vec3(1.0, 0.96, 0.90);
    vec3 dayCol = dayTex * sunTint * (0.06 + diff * 1.24) + vec3(0.75, 0.88, 1.0) * spec;

    // Glowing golden city lights across the shadowed lower-right nightside
    vec3 nightCol = nightTex * vec3(1.25, 0.84, 0.42) * (1.0 - dayMask) * 1.18;

    // Soft twilight band hugging the terminator
    float twilight = exp(-pow(ndotl * 6.5, 2.0));
    vec3 twCol = mix(vec3(0.18, 0.36, 0.72), vec3(0.95, 0.56, 0.24), 0.28) * twilight * 0.24;

    // Smooth Rayleigh sapphire-cyan Fresnel atmosphere rim peaking along sunlit horizon
    float ndotv = max(dot(N, V), 0.0);
    float rim = pow(1.0 - ndotv, 3.1);
    float sunRim = mix(0.22, 1.0, smoothstep(-0.35, 0.6, ndotl));
    vec3 atmoColor = mix(vec3(0.14, 0.48, 0.98), vec3(0.62, 0.89, 1.0), smoothstep(0.15, 0.85, ndotl));
    vec3 atmoRim = atmoColor * rim * sunRim * 1.38;

    // Delicate warm scatter along extreme sunlit edge
    float warmEdgeMask = pow(1.0 - ndotv, 4.2) * pow(max(ndotl, 0.0), 2.0);
    vec3 warmEdge = vec3(1.0, 0.78, 0.46) * warmEdgeMask * 0.56;

    // Shader-only polar aurora blended organically inside high-latitude atmosphere (zero mesh)
    float lat = abs(vLocalPos.y);
    float ovalCenter = mix(0.915, 0.84, uKpNorm);
    float ovalBand = exp(-pow((lat - ovalCenter) / 0.048, 2.0));
    float lonAngle = atan(vLocalPos.z, vLocalPos.x);
    float curtainWave = 0.52 + 0.48 * sin(lonAngle * 9.0 + uTime * 1.1) * sin(lonAngle * 5.0 - uTime * 0.7);
    float northBias = smoothstep(0.0, 0.45, vLocalPos.y);
    float nightAurora = mix(0.28, 1.0, 1.0 - dayMask);
    float auroraStrength = ovalBand * curtainWave * northBias * nightAurora * (0.28 + 0.58 * uKpNorm);
    vec3 auroraCol = mix(vec3(0.12, 0.92, 0.66), vec3(0.32, 0.76, 0.98), smoothstep(0.0, 1.0, curtainWave));
    vec3 auroraGlow = auroraCol * auroraStrength * (0.35 + 0.65 * rim);

    gl_FragColor = vec4(dayCol + nightCol + twCol + atmoRim + warmEdge + auroraGlow, 1.0);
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
    float alpha = texture2D(uCloudsTex, vUv).a * (0.08 + 0.78 * lit);
    vec3 twWarm = mix(vec3(0.93, 0.97, 1.0), vec3(1.0, 0.88, 0.74), exp(-pow(ndotl * 4.4, 2.0)) * 0.35);
    vec3 cloudCol = twWarm * (0.04 + max(ndotl, 0.0) * 1.16);
    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

const ATMO_SHELL_FRAG = `
  uniform vec3 uSunDir;
  uniform float uKpNorm;
  uniform float uTime;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float edge = clamp(dot(-N, V), 0.0, 1.0);
    float sunFactor = mix(0.24, 1.0, smoothstep(-0.35, 0.65, dot(N, L)));
    float halo = pow(edge, 3.5) * sunFactor;

    // Subtle Rayleigh sapphire halo + delicate northern auroral tint inside same shell
    vec3 blueCol = mix(vec3(0.14, 0.46, 0.98), vec3(0.60, 0.88, 1.0), pow(edge, 2.0));
    float polarMask = smoothstep(0.68, 0.94, vLocalPos.y);
    float wave = 0.55 + 0.45 * sin(atan(vLocalPos.z, vLocalPos.x) * 7.0 + uTime * 1.2);
    vec3 auroraTint = vec3(0.18, 0.90, 0.68) * polarMask * wave * (0.16 + 0.36 * uKpNorm);

    gl_FragColor = vec4((blueCol + auroraTint) * halo * 1.12, halo * 0.88);
  }
`;

function createRadialGlowTexture(
  stops: Array<[number, string]>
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
      0,
      size / 2,
      size / 2,
      size / 2
    );
    for (const [offset, color] of stops) {
      g.addColorStop(offset, color);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export default function MobileHeroCosmos3D({
  kp = 1.0,
  flowSpeed = 350,
  flareProb = 0.05,
}: MobileHeroCosmos3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ kp, flowSpeed, flareProb });

  useEffect(() => {
    stateRef.current = { kp, flowSpeed, flareProb };
  }, [kp, flowSpeed, flareProb]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 390;
    const height = container.clientHeight || 660;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    camera.position.set(0, 0.15, 9.0);
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.pointerEvents = "none";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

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

    const softDotTex = createRadialGlowTexture([
      [0.0, "rgba(255,255,255,1.0)"],
      [0.28, "rgba(255,255,255,0.65)"],
      [0.65, "rgba(255,255,255,0.12)"],
      [1.0, "rgba(255,255,255,0.0)"],
    ]);
    const coreGlowTex = createRadialGlowTexture([
      [0.0, "rgba(255, 253, 240, 0.98)"],
      [0.32, "rgba(255, 232, 168, 0.72)"],
      [0.68, "rgba(251, 178, 72, 0.18)"],
      [1.0, "rgba(0, 0, 0, 0.0)"],
    ]);
    const innerCoronaTex = createRadialGlowTexture([
      [0.0, "rgba(255, 214, 128, 0.54)"],
      [0.38, "rgba(249, 145, 52, 0.24)"],
      [0.74, "rgba(217, 94, 24, 0.06)"],
      [1.0, "rgba(0, 0, 0, 0.0)"],
    ]);
    const outerBloomTex = createRadialGlowTexture([
      [0.0, "rgba(251, 176, 82, 0.24)"],
      [0.42, "rgba(234, 118, 38, 0.09)"],
      [0.76, "rgba(180, 72, 20, 0.025)"],
      [1.0, "rgba(0, 0, 0, 0.0)"],
    ]);
    disposables.push(softDotTex, coreGlowTex, innerCoronaTex, outerBloomTex);

    // 1. Multi-Depth Starfield (softly dimmer near lower fade into #05070B)
    const starCount = 680;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 20 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const sx = r * Math.sin(phi) * Math.cos(theta);
      const sy = r * Math.cos(phi);
      const sz = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 8;
      starPos[i * 3] = sx;
      starPos[i * 3 + 1] = sy;
      starPos[i * 3 + 2] = sz;

      const fade = sy < -5 ? 0.35 : 1.0;
      const t = Math.random();
      if (t > 0.82) {
        starCol[i * 3] = 1.0 * fade;
        starCol[i * 3 + 1] = 0.88 * fade;
        starCol[i * 3 + 2] = 0.72 * fade;
      } else if (t > 0.56) {
        starCol[i * 3] = 0.76 * fade;
        starCol[i * 3 + 1] = 0.88 * fade;
        starCol[i * 3 + 2] = 1.0 * fade;
      } else {
        starCol[i * 3] = 0.94 * fade;
        starCol[i * 3 + 1] = 0.96 * fade;
        starCol[i * 3 + 2] = 1.0 * fade;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.16,
      map: softDotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    // 2. Distant Volumetric Upper-Left Sun (true perspective at z = -6.5, zero wire loops)
    const sunPos = new THREE.Vector3(-1.95, 3.35, -6.5);
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(sunPos);
    scene.add(sunGroup);

    const sunGeo = new THREE.SphereGeometry(0.62, 48, 36);
    const sunMat = new THREE.MeshBasicMaterial({
      map: sunTex,
      color: new THREE.Color(1.0, 0.94, 0.78),
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunGroup.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    // 3 concentric soft radial-gradient additive glow sprites fading seamlessly to 0 alpha
    const coreGlowMat = new THREE.SpriteMaterial({
      map: coreGlowTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreGlow = new THREE.Sprite(coreGlowMat);
    coreGlow.scale.set(2.4, 2.4, 1);
    sunGroup.add(coreGlow);

    const innerCoronaMat = new THREE.SpriteMaterial({
      map: innerCoronaTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerCorona = new THREE.Sprite(innerCoronaMat);
    innerCorona.scale.set(4.8, 4.8, 1);
    sunGroup.add(innerCorona);

    const outerBloomMat = new THREE.SpriteMaterial({
      map: outerBloomTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const outerBloom = new THREE.Sprite(outerBloomMat);
    outerBloom.scale.set(8.4, 8.4, 1);
    sunGroup.add(outerBloom);
    disposables.push(coreGlowMat, innerCoronaMat, outerBloomMat);

    // 3. Center-Right Foreground Photorealistic 3D Earth (shader-only aurora, zero protruding mesh)
    const earthPos = new THREE.Vector3(0.32, -0.02, 0.0);
    const earthRadius = 1.62;
    const sunDir = sunPos.clone().sub(earthPos).normalize();

    const earthGroup = new THREE.Group();
    earthGroup.position.copy(earthPos);
    earthGroup.rotation.z = 0.22;
    scene.add(earthGroup);

    const earthGeo = new THREE.SphereGeometry(earthRadius, 72, 56);
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDayTex: { value: earthDayTex },
        uNightTex: { value: earthNightTex },
        uSpecTex: { value: earthSpecTex },
        uSunDir: { value: sunDir },
        uKpNorm: { value: 0.1 },
        uTime: { value: 0 },
      },
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);
    disposables.push(earthGeo, earthMat);

    const cloudGeo = new THREE.SphereGeometry(earthRadius * 1.016, 56, 40);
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

    const atmoGeo = new THREE.SphereGeometry(earthRadius * 1.088, 56, 40);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: ATMO_SHELL_FRAG,
      uniforms: {
        uSunDir: { value: sunDir },
        uKpNorm: { value: 0.1 },
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    earthGroup.add(new THREE.Mesh(atmoGeo, atmoMat));
    disposables.push(atmoGeo, atmoMat);

    // 4. Diagonal Solar Wind Dust (~160 soft circular motes drifting from distant Sun past Earth)
    const moteCount = 160;
    const moteOriginX = new Float32Array(moteCount);
    const moteOriginY = new Float32Array(moteCount);
    const moteOriginZ = new Float32Array(moteCount);
    const motePhase = new Float32Array(moteCount);
    const moteSpeedMul = new Float32Array(moteCount);
    const motePos = new Float32Array(moteCount * 3);

    for (let i = 0; i < moteCount; i++) {
      // Spread softly across the diagonal corridor between (-1.95, 3.35, -6.5) and lower-right foreground
      moteOriginX[i] = (Math.random() - 0.5) * 3.8;
      moteOriginY[i] = (Math.random() - 0.5) * 3.6;
      moteOriginZ[i] = (Math.random() - 0.5) * 3.4;
      motePhase[i] = Math.random();
      moteSpeedMul[i] = 0.65 + Math.random() * 0.72;
    }

    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.068,
      map: softDotTex,
      color: 0xfde8ba,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(moteGeo, moteMat));
    disposables.push(moteGeo, moteMat);

    const onResize = () => {
      const w = container.clientWidth || 390;
      const h = container.clientHeight || 660;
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

    const animate = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const { kp: curKp, flowSpeed: curSpeed, flareProb: curFlare } =
        stateRef.current;
      const kpNorm = Math.max(0, Math.min(1, (curKp - 1) / 6.5));

      // Slow, calm orbital rotation + gentle spacecraft breathing parallax
      earthMesh.rotation.y = -1.65 + elapsed * 0.032;
      cloudMesh.rotation.y = -1.45 + elapsed * 0.042;
      earthMat.uniforms.uKpNorm.value = kpNorm;
      earthMat.uniforms.uTime.value = elapsed;
      atmoMat.uniforms.uKpNorm.value = kpNorm;
      atmoMat.uniforms.uTime.value = elapsed;

      sunMesh.rotation.y = elapsed * 0.028;
      const glowBreath = 1 + 0.03 * Math.sin(elapsed * 0.9) + curFlare * 0.14;
      coreGlow.scale.set(2.4 * glowBreath, 2.4 * glowBreath, 1);
      innerCorona.scale.set(4.8 * glowBreath, 4.8 * glowBreath, 1);
      outerBloom.scale.set(8.4 * glowBreath, 8.4 * glowBreath, 1);

      camera.position.x = Math.sin(elapsed * 0.18) * 0.14;
      camera.position.y = 0.15 + Math.cos(elapsed * 0.14) * 0.08;
      camera.lookAt(0, -0.15, 0);

      // Drift diagonal solar wind dust from upper-left distant Sun toward lower-right foreground
      const rate = Math.max(0.05, Math.min(0.24, (curSpeed || 350) / 3100));
      const posAttr = moteGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let p = motePhase[i] + dt * rate * moteSpeedMul[i];
        if (p > 1) p -= 1;
        motePhase[i] = p;

        // Path runs from (-1.95, 3.35, -6.5) through foreground (+2.1, -3.0, +1.8)
        const px = -1.95 + p * 4.2 + moteOriginX[i] * (0.2 + 0.8 * p);
        const py = 3.35 - p * 6.5 + moteOriginY[i] * (0.15 + 0.85 * p);
        const pz = -6.5 + p * 8.4 + moteOriginZ[i] * 0.45;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;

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
      aria-label="Foreshortened 3D spacecraft view looking past Earth toward the distant Sun"
    />
  );
}
