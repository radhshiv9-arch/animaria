import * as THREE from "three";
import { createRng, getStreamCenter, getWaterHeightAt, LAYOUT, WATER_SPRING_LEVEL } from "./math";
import type { ProceduralTextures } from "./textures";

export interface WaterRig {
  group: THREE.Group;
  lilyPads: THREE.Object3D[];
  mistSprites: { sprite: THREE.Sprite; basePos: THREE.Vector3; speed: number; phase: number; baseScale: number }[];
  update: (t: number, nightFactor: number) => void;
  dispose: () => void;
}

export function createWater(textures: ProceduralTextures): WaterRig {
  const disposables: { dispose: () => void }[] = [];
  const group = new THREE.Group();
  group.name = "landmark_cascade";
  const rng = createRng(5512);

  // Common uniforms shared between spring, stream, and cascade
  const sharedUniforms = {
    uTime: { value: 0 },
    uFlowMap: { value: textures.waterNormalMap },
    uNightFactor: { value: 0 },
  };

  // 1. Spirit Spring Basin Shader
  const springMat = new THREE.ShaderMaterial({
    uniforms: {
      ...sharedUniforms,
      uDeepColor: { value: new THREE.Color("#1f8e99") },
      uShallowColor: { value: new THREE.Color("#69e3de") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uFlowMap;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform float uNightFactor;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float dist = length(c) * 2.0;
        float f1 = texture2D(uFlowMap, vUv * 2.2 + vec2(uTime * 0.04, uTime * 0.03)).r;
        float f2 = texture2D(uFlowMap, vUv * 3.1 - vec2(uTime * 0.03, -uTime * 0.05)).r;
        float caustic = smoothstep(0.42, 0.88, f1 * 0.6 + f2 * 0.5);
        float ripple = sin(dist * 18.0 - uTime * 2.2) * 0.5 + 0.5;
        vec3 col = mix(uDeepColor, uShallowColor, clamp(dist * 0.65 + caustic * 0.45, 0.0, 1.0));
        col += vec3(0.88, 0.98, 1.0) * (caustic * 0.32 + smoothstep(0.75, 0.98, dist) * 0.45 + ripple * 0.05);
        col *= mix(1.0, 0.46, uNightFactor);
        col += vec3(0.18, 0.62, 0.65) * uNightFactor * 0.35;
        float alpha = smoothstep(1.02, 0.78, dist) * 0.88;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const springGeo = new THREE.CircleGeometry(2.05, 36);
  springGeo.rotateX(-Math.PI * 0.5);
  const springMesh = new THREE.Mesh(springGeo, springMat);
  springMesh.position.set(LAYOUT.springCenter.x, WATER_SPRING_LEVEL, LAYOUT.springCenter.z);
  springMesh.userData = { landmarkId: "cascade" };
  group.add(springMesh);
  disposables.push(springGeo, springMat);

  // Floating Lily Pads & Lotus Blossoms
  const lilyPads: THREE.Object3D[] = [];
  const padGeo = new THREE.CircleGeometry(0.24, 16, 0.28, Math.PI * 1.84);
  padGeo.rotateX(-Math.PI * 0.5);
  const padMat = new THREE.MeshStandardMaterial({ color: "#4d9148", roughness: 0.68 });
  const lotusMat = new THREE.MeshStandardMaterial({
    color: "#f9c6d6",
    emissive: "#a84c6d",
    emissiveIntensity: 0.16,
    roughness: 0.5,
  });
  const lotusGeo = new THREE.DodecahedronGeometry(0.09, 0);
  disposables.push(padGeo, padMat, lotusMat, lotusGeo);

  [
    [-0.55, -0.35, 1.0, true],
    [0.65, -0.5, 0.85, false],
    [-0.25, 0.68, 0.9, true],
    [0.72, 0.38, 1.1, false],
  ].forEach(([lx, lz, sc, hasFlower], idx) => {
    const pg = new THREE.Group();
    pg.position.set(
      LAYOUT.springCenter.x + (lx as number),
      WATER_SPRING_LEVEL + 0.03,
      LAYOUT.springCenter.z + (lz as number)
    );
    pg.rotation.y = idx * 1.8;
    pg.scale.setScalar(sc as number);
    pg.userData = { phase: idx * 1.4 };
    const pad = new THREE.Mesh(padGeo, padMat);
    pg.add(pad);
    if (hasFlower) {
      const fl = new THREE.Mesh(lotusGeo, lotusMat);
      fl.position.y = 0.07;
      fl.scale.set(1.2, 0.8, 1.2);
      pg.add(fl);
    }
    group.add(pg);
    lilyPads.push(pg);
  });

  // 2. Winding Stream Ribbon Geometry
  const sSegs = 40;
  const sPos: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];
  for (let i = 0; i <= sSegs; i++) {
    const t = i / sSegs;
    const c = getStreamCenter(t);
    const next = getStreamCenter(Math.min(1, t + 0.02));
    const tx = next.x - c.x;
    const tz = next.z - c.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    const halfW = c.width * 0.68;
    const wy = getWaterHeightAt(t);

    sPos.push(c.x - nx * halfW, wy, c.z - nz * halfW);
    sPos.push(c.x + nx * halfW, wy, c.z + nz * halfW);
    sUv.push(0, t * 4.0);
    sUv.push(1, t * 4.0);

    if (i < sSegs) {
      const a = i * 2;
      const b = a + 1;
      const cc = a + 2;
      const d = a + 3;
      sIdx.push(a, b, cc, b, d, cc);
    }
  }
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute("position", new THREE.Float32BufferAttribute(sPos, 3));
  streamGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sUv, 2));
  streamGeo.setIndex(sIdx);
  streamGeo.computeVertexNormals();

  const streamMat = new THREE.ShaderMaterial({
    uniforms: {
      ...sharedUniforms,
      uColorA: { value: new THREE.Color("#299eb0") },
      uColorB: { value: new THREE.Color("#88f0ec") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uFlowMap;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uNightFactor;
      varying vec2 vUv;
      void main() {
        float flow1 = texture2D(uFlowMap, vec2(vUv.x * 1.6, vUv.y - uTime * 0.72)).r;
        float flow2 = texture2D(uFlowMap, vec2(vUv.x * 2.4 + 0.3, vUv.y * 1.3 - uTime * 1.05)).r;
        float foam = smoothstep(0.45, 0.85, flow1 * 0.65 + flow2 * 0.45);
        float edgeFoam = smoothstep(0.28, 0.04, vUv.x) + smoothstep(0.72, 0.96, vUv.x);
        float lipFoam = smoothstep(3.3, 4.0, vUv.y) * 0.7;
        vec3 col = mix(uColorA, uColorB, foam * 0.75 + 0.2);
        col += vec3(0.95, 1.0, 1.0) * clamp(edgeFoam * 0.45 + foam * 0.35 + lipFoam, 0.0, 0.9);
        col *= mix(1.0, 0.45, uNightFactor);
        col += vec3(0.16, 0.58, 0.66) * uNightFactor * 0.32;
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        gl_FragColor = vec4(col, edgeFade * 0.9);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  streamMesh.userData = { landmarkId: "cascade" };
  group.add(streamMesh);
  disposables.push(streamGeo, streamMat);

  // 3. Multi-Layer Parabolic Waterfall Cascade plunging off SE cliff lip!
  const lip = getStreamCenter(1.0);
  const lipY = getWaterHeightAt(1.0);
  const buildCascadeLayer = (width: number, zOff: number, speed: number, opacity: number) => {
    const segU = 12;
    const segV = 28;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const fallHeight = 13.5;

    for (let v = 0; v <= segV; v++) {
      const vt = v / segV;
      // Smooth ballistic arch off the cliff edge, then straight plunge dissipating downward
      const forward = Math.pow(vt, 0.46) * 2.25 + zOff;
      const dropY = lipY - Math.pow(vt, 1.38) * fallHeight;
      const spreadW = width * (1 + vt * 0.52);

      for (let u = 0; u <= segU; u++) {
        const ut = u / segU;
        const x = lip.x + (ut - 0.5) * spreadW;
        const z = lip.z + forward - Math.abs(ut - 0.5) * 0.12;
        pos.push(x, dropY, z);
        uv.push(ut, vt);
      }
    }
    const stride = segU + 1;
    for (let v = 0; v < segV; v++) {
      for (let u = 0; u < segU; u++) {
        const a = v * stride + u;
        const b = a + 1;
        const cc = (v + 1) * stride + u;
        const d = cc + 1;
        idx.push(a, cc, b, b, cc, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...sharedUniforms,
        uSpeed: { value: speed },
        uBaseAlpha: { value: opacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform sampler2D uFlowMap;
        uniform float uSpeed;
        uniform float uBaseAlpha;
        uniform float uNightFactor;
        varying vec2 vUv;
        void main() {
          float s1 = texture2D(uFlowMap, vec2(vUv.x * 2.2, vUv.y * 2.6 - uTime * uSpeed)).r;
          float s2 = texture2D(uFlowMap, vec2(vUv.x * 4.5 + 0.17, vUv.y * 4.2 - uTime * uSpeed * 1.45)).r;
          float streak = smoothstep(0.28, 0.85, s1 * 0.65 + s2 * 0.55);
          float crestFoam = smoothstep(0.18, 0.0, vUv.y) * 0.9;
          vec3 col = mix(vec3(0.24, 0.72, 0.82), vec3(0.95, 0.99, 1.0), clamp(streak * 0.72 + crestFoam, 0.0, 1.0));
          col *= mix(1.0, 0.52, uNightFactor);
          col += vec3(0.25, 0.68, 0.78) * uNightFactor * 0.25;
          float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float bottomFade = smoothstep(1.0, 0.52, vUv.y);
          gl_FragColor = vec4(col, sideFade * bottomFade * (uBaseAlpha * 0.65 + streak * 0.35 + crestFoam * 0.3));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { landmarkId: "cascade" };
    group.add(mesh);
    disposables.push(geo, mat);
  };

  buildCascadeLayer(1.25, 0.0, 0.95, 0.85);
  buildCascadeLayer(1.48, 0.18, 1.28, 0.45);

  // 4. Soft Mist Plume Billows at Lip Crest & Bottom Dissipation Cloud
  const mistSprites: WaterRig["mistSprites"] = [];
  const mistMatBase = new THREE.SpriteMaterial({
    map: textures.cloudPuff,
    color: new THREE.Color("#f0fbff"),
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  disposables.push(mistMatBase);

  // Lip splash mist puffs
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(mistMatBase.clone());
    const basePos = new THREE.Vector3(
      lip.x + (i - 1.5) * 0.38,
      lipY - 0.1 + rng() * 0.25,
      lip.z + 0.55 + rng() * 0.3
    );
    sp.position.copy(basePos);
    const sc = 1.15 + rng() * 0.55;
    sp.scale.set(sc, sc * 0.72, 1);
    group.add(sp);
    mistSprites.push({ sprite: sp, basePos, speed: 1.1 + rng() * 0.4, phase: i * 1.4, baseScale: sc });
    disposables.push(sp.material);
  }

  // Deep plunge dispersing cloud mist
  for (let i = 0; i < 7; i++) {
    const sp = new THREE.Sprite(mistMatBase.clone());
    const basePos = new THREE.Vector3(
      lip.x + (rng() - 0.5) * 2.2,
      lipY - 10.6 - rng() * 2.8,
      lip.z + 2.0 + (rng() - 0.5) * 1.4
    );
    sp.position.copy(basePos);
    const sc = 2.6 + rng() * 2.2;
    sp.scale.set(sc, sc * 0.85, 1);
    group.add(sp);
    mistSprites.push({ sprite: sp, basePos, speed: 0.55 + rng() * 0.35, phase: i * 0.9, baseScale: sc });
    disposables.push(sp.material);
  }

  return {
    group,
    lilyPads,
    mistSprites,
    update: (t: number, nightFactor: number) => {
      sharedUniforms.uTime.value = t;
      sharedUniforms.uNightFactor.value = nightFactor;

      lilyPads.forEach((p) => {
        const ph = p.userData.phase as number;
        p.position.y = WATER_SPRING_LEVEL + 0.03 + Math.sin(t * 1.8 + ph) * 0.025;
        p.rotation.z = Math.sin(t * 1.3 + ph) * 0.04;
      });

      mistSprites.forEach((ms) => {
        const cycle = (t * ms.speed * 0.35 + ms.phase) % 1;
        ms.sprite.position.y = ms.basePos.y + Math.sin(cycle * Math.PI * 2) * 0.32;
        ms.sprite.position.x = ms.basePos.x + Math.cos(t * 0.4 + ms.phase) * 0.18;
        const sc = ms.baseScale * (0.9 + Math.sin(t * 0.9 + ms.phase) * 0.16);
        ms.sprite.scale.set(sc, sc * 0.8, 1);
        (ms.sprite.material as THREE.SpriteMaterial).opacity =
          (0.32 + Math.sin(t * 1.1 + ms.phase) * 0.1) * (1 - nightFactor * 0.52);
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
