"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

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
}

type Mat4 = Float32Array;

function mat4Identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4LookAt(
  eye: [number, number, number],
  target: [number, number, number],
  up: [number, number, number]
): Mat4 {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

function mat4TranslateRotateY(
  tx: number,
  ty: number,
  tz: number,
  rotY: number,
  tiltZ: number,
  scale: number
): Mat4 {
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const cz = Math.cos(tiltZ);
  const sz = Math.sin(tiltZ);

  const m = mat4Identity();
  m[0] = cz * cy * scale;
  m[1] = sz * cy * scale;
  m[2] = -sy * scale;

  m[4] = -sz * scale;
  m[5] = cz * scale;

  m[8] = cz * sy * scale;
  m[9] = sz * sy * scale;
  m[10] = cy * scale;

  m[12] = tx;
  m[13] = ty;
  m[14] = tz;
  return m;
}

function projectPoint(
  p: [number, number, number],
  vp: Mat4,
  w: number,
  h: number
): { sx: number; sy: number; visible: boolean; ndcZ: number } {
  const x = p[0];
  const y = p[1];
  const z = p[2];
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
  const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
  const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  if (cw <= 0.05) return { sx: 0, sy: 0, visible: false, ndcZ: 2 };
  const nx = cx / cw;
  const ny = cy / cw;
  const nz = cz / cw;
  return {
    sx: (nx * 0.5 + 0.5) * w,
    sy: (0.5 - ny * 0.5) * h,
    visible: nz >= -1 && nz <= 1,
    ndcZ: nz,
  };
}

function buildSphereMesh(latBands = 56, lonBands = 72) {
  const positions: number[] = [];
  const tangents: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let lat = 0; lat <= latBands; lat++) {
    const theta = (lat * Math.PI) / latBands;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= lonBands; lon++) {
      const phi = (lon * 2 * Math.PI) / lonBands;
      const x = Math.cos(phi) * sinTheta;
      const y = cosTheta;
      const z = Math.sin(phi) * sinTheta;

      // Tangent along increasing u (west-to-east)
      const tx = Math.sin(phi);
      const tz = -Math.cos(phi);

      positions.push(x, y, z);
      tangents.push(tx, 0, tz);
      uvs.push(1.0 - lon / lonBands, lat / latBands);
    }
  }

  for (let lat = 0; lat < latBands; lat++) {
    for (let lon = 0; lon < lonBands; lon++) {
      const first = lat * (lonBands + 1) + lon;
      const second = first + lonBands + 1;
      indices.push(first, second, first + 1);
      indices.push(second, second + 1, first + 1);
    }
  }

  return {
    positions: new Float32Array(positions),
    tangents: new Float32Array(tangents),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("Program link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

function loadTexture(
  gl: WebGLRenderingContext,
  url: string,
  fallbackColor: [number, number, number, number]
) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(fallbackColor)
  );

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  img.src = url;
  return tex;
}

const SPHERE_VS = `
  attribute vec3 aPosition;
  attribute vec3 aTangent;
  attribute vec2 aUv;
  uniform mat4 uVP;
  uniform mat4 uModel;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vec4 world = uModel * vec4(aPosition, 1.0);
    vWorldPos = world.xyz;
    vNormal = normalize((uModel * vec4(aPosition, 0.0)).xyz);
    vTangent = normalize((uModel * vec4(aTangent, 0.0)).xyz);
    vUv = aUv;
    vLocalPos = aPosition;
    gl_Position = uVP * world;
  }
`;

const SUN_FS = `
  precision highp float;
  uniform sampler2D uSunTex;
  uniform vec3 uCameraPos;
  uniform float uTime;
  uniform float uFlareProb;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    float ndotv = max(dot(N, V), 0.0);

    // Dual-layer boiling solar convection drift
    vec2 uv1 = vUv + vec2(uTime * 0.006, sin(vUv.x * 16.0 + uTime * 0.35) * 0.003);
    vec2 uv2 = vUv * 1.35 - vec2(uTime * 0.009, cos(vUv.y * 14.0 - uTime * 0.28) * 0.0035);

    vec3 texA = texture2D(uSunTex, uv1).rgb;
    vec3 texB = texture2D(uSunTex, uv2).rgb;
    vec3 raw = mix(texA, texB, 0.28);

    // High dynamic range solar curve: blazing active regions & deep convective lanes
    float lum = dot(raw, vec3(0.299, 0.587, 0.114));
    vec3 contrasted = pow(raw, vec3(1.18)) * (0.85 + 0.55 * lum);

    // Authentic solar limb darkening (bright yellow-white center -> fiery crimson-orange edge)
    float limb = pow(ndotv, 0.48);
    vec3 limbTint = mix(vec3(0.95, 0.22, 0.02), vec3(1.08, 0.98, 0.88), limb);

    // Subtle chromospheric rim flare
    float rim = pow(1.0 - ndotv, 4.2);
    vec3 chromo = vec3(1.0, 0.46, 0.08) * rim * (0.95 + uFlareProb * 0.75);

    vec3 color = contrasted * limbTint * (0.58 + 0.68 * limb) + chromo;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const EARTH_FS = `
  precision highp float;
  uniform sampler2D uDayTex;
  uniform sampler2D uNightTex;
  uniform sampler2D uCloudsTex;
  uniform sampler2D uSpecTex;
  uniform sampler2D uNormalTex;
  uniform vec3 uCameraPos;
  uniform vec3 uSunPos;
  uniform float uTime;
  uniform float uKp;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vec3 geoN = normalize(vNormal);
    vec3 T = normalize(vTangent - geoN * dot(geoN, vTangent));
    vec3 B = cross(geoN, T);

    // Sample NASA topographic normal map for real mountain relief shading
    vec3 mapN = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(geoN + T * mapN.x * 0.48 + B * mapN.y * 0.48);

    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunPos - vWorldPos);

    float ndotlGeo = dot(geoN, L);
    float ndotl = dot(N, L);
    float dayMask = smoothstep(-0.10, 0.16, ndotlGeo);
    float twilight = smoothstep(-0.16, 0.01, ndotlGeo) * (1.0 - smoothstep(0.01, 0.18, ndotlGeo));

    vec3 dayColor = texture2D(uDayTex, vUv).rgb;
    vec3 nightColor = texture2D(uNightTex, vUv).rgb;
    float oceanMask = texture2D(uSpecTex, vUv).r;

    // Independent drifting cloud layer + subtle cloud shadow on ground/oceans
    vec2 cloudUv = vUv + vec2(uTime * 0.0038, 0.0);
    vec2 cloudShadowUv = cloudUv - vec2(0.0035, 0.002);
    vec4 clouds = texture2D(uCloudsTex, cloudUv);
    float cloudShadow = texture2D(uCloudsTex, cloudShadowUv).a;

    // Physical sunlit diffuse + crisp ocean specular reflection
    float diffuse = max(ndotl, 0.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(geoN, H), 0.0), 42.0) * oceanMask * (1.0 - clouds.a * 0.9) * 0.62 * dayMask;

    vec3 groundLit = dayColor * (0.04 + diffuse * 1.08) * (1.0 - cloudShadow * 0.26) + vec3(1.0, 0.95, 0.86) * spec;
    vec3 cloudLit = vec3(0.96, 0.98, 1.0) * (0.08 + max(ndotlGeo, 0.0) * 1.05);
    vec3 litDay = mix(groundLit, cloudLit, clouds.a * 0.82);

    // Night hemisphere with crisp NASA city lights
    vec3 litNight = dayColor * 0.025 + nightColor * (1.0 - clouds.a * 0.72) * 1.45;
    vec3 surface = mix(litNight, litDay, dayMask);

    // Warm sunset/sunrise terminator scatter
    surface += vec3(0.95, 0.42, 0.14) * twilight * 0.13;

    // Tight, realistic Rayleigh blue atmospheric horizon scatter
    float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), 4.0);
    vec3 atmoColor = mix(vec3(0.14, 0.42, 0.88), vec3(0.38, 0.75, 1.0), dayMask);
    surface += atmoColor * fresnel * (0.16 + 0.68 * dayMask);

    // Crisp Polar Aurora Ovals driven by live Kp index
    float absLat = abs(vLocalPos.y);
    float auroraCenter = 0.87 - clamp(uKp, 0.0, 9.0) * 0.015;
    float auroraBand = exp(-pow((absLat - auroraCenter) / 0.028, 2.0));
    float curtain = 0.55 + 0.45 * sin(vUv.x * 52.0 + uTime * 2.4) * cos(vUv.x * 23.0 - uTime * 1.5);
    float nightAuroraMask = 1.0 - dayMask * 0.82;
    vec3 auroraHue = uKp >= 5.5
      ? mix(vec3(0.16, 0.95, 0.58), vec3(0.96, 0.24, 0.52), clamp((uKp - 5.0) / 4.0, 0.0, 1.0))
      : vec3(0.16, 0.92, 0.58);
    surface += auroraHue * auroraBand * curtain * nightAuroraMask * (0.24 + uKp * 0.10);

    gl_FragColor = vec4(surface, 1.0);
  }
`;

export default function SpaceCosmosWebGL({
  kp = 1.2,
  flowSpeed = 370,
  bz = -0.2,
  pDyn = 0.6,
  flareProb = 0.08,
  preset,
  zenMode = false,
  onChangePreset,
}: SpaceCosmosWebGLProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const metricsRef = useRef({ kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode });
  const camStateRef = useRef({
    yaw: 0.12,
    pitch: 0.18,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    eye: [-0.75, 1.25, 7.6] as [number, number, number],
    target: [-0.72, 0.04, 0.15] as [number, number, number],
  });
  const [rotated, setRotated] = useState(false);

  useEffect(() => {
    metricsRef.current = { kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode };
  }, [kp, flowSpeed, bz, pDyn, flareProb, preset, zenMode]);

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const ovCanvas = overlayCanvasRef.current;
    if (!glCanvas || !ovCanvas) return;

    const gl = glCanvas.getContext("webgl", { alpha: true, antialias: true });
    const ctx = ovCanvas.getContext("2d");
    if (!gl || !ctx) return;

    const sunProg = createProgram(gl, SPHERE_VS, SUN_FS);
    const earthProg = createProgram(gl, SPHERE_VS, EARTH_FS);
    if (!sunProg || !earthProg) return;

    const sphere = buildSphereMesh(56, 72);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sphere.positions, gl.STATIC_DRAW);

    const tanBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tanBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sphere.tangents, gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sphere.uvs, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sphere.indices, gl.STATIC_DRAW);

    const sunTex = loadTexture(gl, "/textures/sun-surface.jpg", [251, 146, 60, 255]);
    const dayTex = loadTexture(gl, "/textures/earth-day.jpg", [24, 96, 148, 255]);
    const nightTex = loadTexture(gl, "/textures/earth-night.png", [12, 16, 28, 255]);
    const cloudsTex = loadTexture(gl, "/textures/earth-clouds.png", [255, 255, 255, 30]);
    const specTex = loadTexture(gl, "/textures/earth-spec.jpg", [140, 140, 140, 255]);
    const normalTex = loadTexture(gl, "/textures/earth-normal.jpg", [128, 128, 255, 255]);

    const stars = Array.from({ length: 210 }, () => ({
      x: (Math.random() - 0.5) * 44,
      y: (Math.random() - 0.5) * 28,
      z: -12 - Math.random() * 18,
      r: 0.5 + Math.random() * 1.25,
      alpha: 0.2 + Math.random() * 0.72,
      tint: Math.random() > 0.78 ? "253, 224, 172" : "226, 232, 240",
    }));

    const windParticles = Array.from({ length: 70 }, () => ({
      t: Math.random(),
      lat: (Math.random() - 0.5) * 1.2,
      lon: (Math.random() - 0.5) * 1.2,
      speedMul: 0.75 + Math.random() * 0.6,
      size: 1.0 + Math.random() * 1.4,
    }));

    const resize = () => {
      const rect = glCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      glCanvas.width = w;
      glCanvas.height = h;
      ovCanvas.width = w;
      ovCanvas.height = h;
      gl.viewport(0, 0, w, h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const obs = new ResizeObserver(resize);
    obs.observe(glCanvas);
    resize();

    let animId = 0;
    let time = 0;
    let lastTs = performance.now();

    const bindSphereAttributes = (prog: WebGLProgram) => {
      const posLoc = gl.getAttribLocation(prog, "aPosition");
      const tanLoc = gl.getAttribLocation(prog, "aTangent");
      const uvLoc = gl.getAttribLocation(prog, "aUv");

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);

      if (tanLoc >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, tanBuf);
        gl.enableVertexAttribArray(tanLoc);
        gl.vertexAttribPointer(tanLoc, 3, gl.FLOAT, false, 0, 0);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const rect = glCanvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 10 || h < 10) {
        animId = requestAnimationFrame(render);
        return;
      }

      const {
        kp: curKp,
        flowSpeed: curSpeed,
        bz: curBz,
        pDyn: curPdyn,
        flareProb: curFlare,
        preset: curPreset,
        zenMode: curZen,
      } = metricsRef.current;

      // Keep both Sun and Earth well inside the frame with generous right-edge margin
      const sunPos: [number, number, number] = [0.22, 0.08, -0.22];
      const orbitA = 2.42;
      const orbitB = 1.52;
      const orbitAngle = 0.34 + time * 0.04;
      const earthPos: [number, number, number] = [
        sunPos[0] + Math.cos(orbitAngle) * orbitA,
        sunPos[1] + Math.sin(orbitAngle) * -0.2,
        sunPos[2] + Math.sin(orbitAngle) * orbitB,
      ];

      const cam = camStateRef.current;
      let goalTarget: [number, number, number] = curZen
        ? [sunPos[0] + 0.65, 0.04, 0.15]
        : [-0.72, 0.04, 0.15];
      let baseDist = curZen ? 6.6 : 7.6;

      if (curPreset === "sun") {
        goalTarget = curZen
          ? [sunPos[0], sunPos[1], sunPos[2]]
          : [sunPos[0] - 0.9, sunPos[1], sunPos[2]];
        baseDist = 3.2;
      } else if (curPreset === "earth") {
        goalTarget = curZen
          ? [earthPos[0], earthPos[1], earthPos[2]]
          : [earthPos[0] - 0.52, earthPos[1], earthPos[2]];
        baseDist = 1.92;
      }

      const dist = baseDist / cam.zoom;
      const cosP = Math.cos(cam.pitch);
      const goalEye: [number, number, number] = [
        goalTarget[0] + Math.sin(cam.yaw) * cosP * dist,
        goalTarget[1] + Math.sin(cam.pitch) * dist,
        goalTarget[2] + Math.cos(cam.yaw) * cosP * dist,
      ];

      const lerpRate = 1 - Math.exp(-dt * 5.2);
      for (let i = 0; i < 3; i++) {
        cam.target[i] += (goalTarget[i] - cam.target[i]) * lerpRate;
        cam.eye[i] += (goalEye[i] - cam.eye[i]) * lerpRate;
      }

      const proj = mat4Perspective((42 * Math.PI) / 180, w / h, 0.1, 100);
      const view = mat4LookAt(cam.eye, cam.target, [0, 1, 0]);
      const vp = mat4Multiply(proj, view);

      ctx.clearRect(0, 0, w, h);

      // 1. Starfield
      for (const s of stars) {
        const sp = projectPoint(
          [s.x + cam.yaw * 1.4, s.y + cam.pitch * 1.1, s.z],
          vp,
          w,
          h
        );
        if (!sp.visible) continue;
        ctx.fillStyle = `rgba(${s.tint}, ${s.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.sx, sp.sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Volumetric Solar Corona + Animated Streamer Rays & Prominence Loops
      const sunScreen = projectPoint(sunPos, vp, w, h);
      const sunEdge = projectPoint([sunPos[0] + 1.04, sunPos[1], sunPos[2]], vp, w, h);
      const sunPxR = Math.max(24, Math.hypot(sunEdge.sx - sunScreen.sx, sunEdge.sy - sunScreen.sy));
      if (sunScreen.visible) {
        const coronaR = sunPxR * (2.85 + curFlare * 0.7);
        const corona = ctx.createRadialGradient(
          sunScreen.sx,
          sunScreen.sy,
          sunPxR * 0.85,
          sunScreen.sx,
          sunScreen.sy,
          coronaR
        );
        corona.addColorStop(0, "rgba(255, 224, 150, 0.72)");
        corona.addColorStop(0.18, "rgba(251, 146, 60, 0.42)");
        corona.addColorStop(0.45, "rgba(234, 88, 12, 0.14)");
        corona.addColorStop(1, "rgba(234, 88, 12, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sunScreen.sx, sunScreen.sy, coronaR, 0, Math.PI * 2);
        ctx.fill();

        // Organic coronal streamers around solar limb
        ctx.save();
        ctx.translate(sunScreen.sx, sunScreen.sy);
        for (let r = 0; r < 14; r++) {
          const baseAng = (r / 14) * Math.PI * 2 + time * 0.03 * (r % 2 === 0 ? 1 : -0.6);
          const rayLen = sunPxR * (1.38 + 0.35 * Math.sin(time * 0.8 + r * 1.9));
          ctx.save();
          ctx.rotate(baseAng);
          const rayGrad = ctx.createLinearGradient(sunPxR * 0.9, 0, rayLen, 0);
          rayGrad.addColorStop(0, "rgba(251, 191, 36, 0.24)");
          rayGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(sunPxR * 0.9, -sunPxR * 0.08);
          ctx.lineTo(rayLen, 0);
          ctx.lineTo(sunPxR * 0.9, sunPxR * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Elliptical Orbit Path
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const ox = sunPos[0] + Math.cos(a) * orbitA;
        const oy = sunPos[1] + Math.sin(a) * -0.2;
        const oz = sunPos[2] + Math.sin(a) * orbitB;
        const pt = projectPoint([ox, oy, oz], vp, w, h);
        if (pt.visible) {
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
      ctx.strokeStyle = "rgba(245, 158, 11, 0.34)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // 4. Solar Wind Stream & L1 Sentinel
      const dirX = earthPos[0] - sunPos[0];
      const dirY = earthPos[1] - sunPos[1];
      const dirZ = earthPos[2] - sunPos[2];
      const streamSpeed = (Math.max(260, curSpeed) / 420) * 0.24;
      const streamColor =
        curBz <= -6 ? "244, 63, 94" : curBz <= -2 ? "251, 146, 60" : "251, 191, 36";

      for (const wp of windParticles) {
        wp.t += dt * streamSpeed * wp.speedMul;
        if (wp.t > 1) wp.t = 0.16;
        const spread = 0.26 + wp.t * 0.5;
        const px = sunPos[0] + dirX * wp.t + wp.lat * spread * 0.32;
        const py = sunPos[1] + dirY * wp.t + Math.sin(wp.t * 6 + wp.lon) * 0.1;
        const pz = sunPos[2] + dirZ * wp.t + wp.lon * spread * 0.32;
        const pt = projectPoint([px, py, pz], vp, w, h);
        if (!pt.visible) continue;
        const fade = Math.sin(((wp.t - 0.16) / 0.84) * Math.PI);
        ctx.fillStyle = `rgba(${streamColor}, ${(0.72 * Math.max(0, fade)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, wp.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const l1Pos: [number, number, number] = [
        sunPos[0] + dirX * 0.76,
        sunPos[1] + dirY * 0.76,
        sunPos[2] + dirZ * 0.76,
      ];
      const l1Screen = projectPoint(l1Pos, vp, w, h);
      const earthScreen = projectPoint(earthPos, vp, w, h);

      if (l1Screen.visible && earthScreen.visible) {
        ctx.beginPath();
        ctx.moveTo(l1Screen.sx, l1Screen.sy);
        ctx.lineTo(earthScreen.sx, earthScreen.sy);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(l1Screen.sx, l1Screen.sy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(56, 189, 248, 0.78)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(l1Screen.sx, l1Screen.sy, 7.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. 3D Magnetopause Bow Shock Arc in front of Earth
      const bowCompression = Math.max(0.65, Math.min(1.2, 1.02 - Math.log10(Math.max(0.3, curPdyn)) * 0.16));
      const lenSunEarth = Math.hypot(dirX, dirY, dirZ) || 1;
      const sunUnitX = -dirX / lenSunEarth;
      const sunUnitY = -dirY / lenSunEarth;
      const sunUnitZ = -dirZ / lenSunEarth;

      let upX = 0;
      let upY = 1;
      let upZ = 0;
      let sideX = sunUnitY * upZ - sunUnitZ * upY;
      let sideY = sunUnitZ * upX - sunUnitX * upZ;
      let sideZ = sunUnitX * upY - sunUnitY * upX;
      const sideLen = Math.hypot(sideX, sideY, sideZ) || 1;
      sideX /= sideLen;
      sideY /= sideLen;
      sideZ /= sideLen;
      upX = sideY * sunUnitZ - sideZ * sunUnitY;
      upY = sideZ * sunUnitX - sideX * sunUnitZ;
      upZ = sideX * sunUnitY - sideY * sunUnitX;

      const bowColor = curKp >= 5 ? "244, 63, 94" : "56, 189, 248";
      for (const ribAngle of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        ctx.beginPath();
        let ribStarted = false;
        for (let s = 0; s <= 16; s++) {
          const r = (s / 16) * 0.88;
          const forward = (0.76 - r * r * 1.25) * bowCompression;
          const radial = r * bowCompression;
          const rx =
            earthPos[0] +
            sunUnitX * forward +
            (sideX * Math.cos(ribAngle) + upX * Math.sin(ribAngle)) * radial;
          const ry =
            earthPos[1] +
            sunUnitY * forward +
            (sideY * Math.cos(ribAngle) + upY * Math.sin(ribAngle)) * radial;
          const rz =
            earthPos[2] +
            sunUnitZ * forward +
            (sideZ * Math.cos(ribAngle) + upZ * Math.sin(ribAngle)) * radial;
          const pt = projectPoint([rx, ry, rz], vp, w, h);
          if (pt.visible) {
            if (!ribStarted) {
              ctx.moveTo(pt.sx, pt.sy);
              ribStarted = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          }
        }
        ctx.strokeStyle = `rgba(${bowColor}, 0.28)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 6. WebGL 3D Textured Sun & NASA Blue Marble Earth
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);

      gl.useProgram(sunProg);
      bindSphereAttributes(sunProg);
      const sunModel = mat4TranslateRotateY(
        sunPos[0],
        sunPos[1],
        sunPos[2],
        time * 0.07,
        0.12,
        1.04
      );
      gl.uniformMatrix4fv(gl.getUniformLocation(sunProg, "uVP"), false, vp);
      gl.uniformMatrix4fv(gl.getUniformLocation(sunProg, "uModel"), false, sunModel);
      gl.uniform3fv(gl.getUniformLocation(sunProg, "uCameraPos"), cam.eye);
      gl.uniform1f(gl.getUniformLocation(sunProg, "uTime"), time);
      gl.uniform1f(gl.getUniformLocation(sunProg, "uFlareProb"), curFlare);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sunTex);
      gl.uniform1i(gl.getUniformLocation(sunProg, "uSunTex"), 0);
      gl.drawElements(gl.TRIANGLES, sphere.indices.length, gl.UNSIGNED_SHORT, 0);

      gl.useProgram(earthProg);
      bindSphereAttributes(earthProg);
      const earthModel = mat4TranslateRotateY(
        earthPos[0],
        earthPos[1],
        earthPos[2],
        time * 0.16,
        0.41,
        0.49
      );
      gl.uniformMatrix4fv(gl.getUniformLocation(earthProg, "uVP"), false, vp);
      gl.uniformMatrix4fv(gl.getUniformLocation(earthProg, "uModel"), false, earthModel);
      gl.uniform3fv(gl.getUniformLocation(earthProg, "uCameraPos"), cam.eye);
      gl.uniform3fv(gl.getUniformLocation(earthProg, "uSunPos"), sunPos);
      gl.uniform1f(gl.getUniformLocation(earthProg, "uTime"), time);
      gl.uniform1f(gl.getUniformLocation(earthProg, "uKp"), curKp);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, dayTex);
      gl.uniform1i(gl.getUniformLocation(earthProg, "uDayTex"), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, nightTex);
      gl.uniform1i(gl.getUniformLocation(earthProg, "uNightTex"), 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, cloudsTex);
      gl.uniform1i(gl.getUniformLocation(earthProg, "uCloudsTex"), 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, specTex);
      gl.uniform1i(gl.getUniformLocation(earthProg, "uSpecTex"), 3);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, normalTex);
      gl.uniform1i(gl.getUniformLocation(earthProg, "uNormalTex"), 4);

      gl.drawElements(gl.TRIANGLES, sphere.indices.length, gl.UNSIGNED_SHORT, 0);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      obs.disconnect();
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(tanBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteTexture(sunTex);
      gl.deleteTexture(dayTex);
      gl.deleteTexture(nightTex);
      gl.deleteTexture(cloudsTex);
      gl.deleteTexture(specTex);
      gl.deleteTexture(normalTex);
      gl.deleteProgram(sunProg);
      gl.deleteProgram(earthProg);
    };
  }, []);

  return (
    <div className="relative h-full w-full select-none">
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <canvas
        ref={glCanvasRef}
        onPointerDown={(e) => {
          camStateRef.current.dragging = true;
          camStateRef.current.lastX = e.clientX;
          camStateRef.current.lastY = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!camStateRef.current.dragging) return;
          const dx = e.clientX - camStateRef.current.lastX;
          const dy = e.clientY - camStateRef.current.lastY;
          camStateRef.current.lastX = e.clientX;
          camStateRef.current.lastY = e.clientY;
          camStateRef.current.yaw -= dx * 0.0065;
          camStateRef.current.pitch = Math.max(
            -1.05,
            Math.min(1.05, camStateRef.current.pitch + dy * 0.0065)
          );
          if (!rotated) setRotated(true);
        }}
        onPointerUp={(e) => {
          camStateRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {rotated && (
        <button
          type="button"
          onClick={() => {
            camStateRef.current.yaw = 0.12;
            camStateRef.current.pitch = 0.18;
            camStateRef.current.zoom = 1;
            setRotated(false);
            onChangePreset?.("heliosphere");
          }}
          className="ops-inset absolute right-6 bottom-20 z-30 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
          Reset Camera
        </button>
      )}
    </div>
  );
}
