import * as THREE from "three";
import {
  clamp,
  createRng,
  fbm2D,
  getDistanceToStream,
  getIslandBottomDepth,
  getIslandOutlineRadius,
  getIslandSurfaceHeight,
  getLanternIsletTop,
  LAYOUT,
  lerp,
  smoothstep,
  valueNoise2D,
} from "./math";
import type { ProceduralTextures } from "./textures";

export interface TerrainRig {
  mainGroup: THREE.Group;
  watchstoneGroup: THREE.Group;
  crystalIsletGroup: THREE.Group;
  floatingRocks: { mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number; speed: number; rotVel: THREE.Vector3 }[];
  coreCrystal: THREE.Mesh;
  coreHalo: THREE.Sprite;
  coreRings: THREE.Mesh[];
  coreShards: THREE.Object3D[];
  crystalMaterials: THREE.MeshStandardMaterial[];
  cavernLight: THREE.PointLight;
  pennants: THREE.Mesh[];
  update: (t: number, dt: number, nightFactor: number, pulseBoost: number) => void;
  dispose: () => void;
}

/** Displace an icosahedron smoothly into an organic boulder */
function createBoulderGeometry(radius: number, seed: number, flattenY = 0.72): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm2D(v.x * 1.4 + seed, v.z * 1.4 - seed * 0.7, 3) * 0.28;
    const ny = valueNoise2D(v.y * 1.8 + seed * 1.3, v.x * 1.3) * 0.16;
    const scale = 1 + n + ny * 0.5;
    v.multiplyScalar(scale);
    v.y *= flattenY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted polar disk top for main island with smooth moss-to-stream vertex colors */
function buildMainTopGeometry(): THREE.BufferGeometry {
  const rings = 30;
  const segs = 80;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cGrassSun = new THREE.Color("#7cb053");
  const cGrassRich = new THREE.Color("#578d43");
  const cGrassGold = new THREE.Color("#a8b85c");
  const cMossDark = new THREE.Color("#426e3a");
  const cSand = new THREE.Color("#c9b996");
  const cStreamBed = new THREE.Color("#5d7569");
  const cEdgeDirt = new THREE.Color("#8d795a");
  const tmp = new THREE.Color();

  for (let r = 0; r <= rings; r++) {
    const nr = r / rings;
    // Slightly higher density near outer rim for smooth bevel lip
    const radialT = nr <= 0.92 ? nr / 0.92 : 1.0;
    const overhangDrop = nr > 0.92 ? smoothstep(0.92, 1.0, nr) * 0.78 : 0;

    for (let s = 0; s <= segs; s++) {
      const theta = (s / segs) * Math.PI * 2;
      const outlineR = getIslandOutlineRadius(theta);
      const rad = radialT * outlineR + (nr > 0.92 ? Math.sin(nr * Math.PI) * 0.12 : 0);
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;
      let y = getIslandSurfaceHeight(x, z) - overhangDrop;

      if (nr > 0.94) {
        y += Math.sin(theta * 14.0) * 0.08 * (nr - 0.94) * 10;
      }

      positions.push(x, y, z);
      uvs.push(x * 0.085 + 0.5, z * 0.085 + 0.5);

      // Painterly vertex color blending
      const patch = fbm2D(x * 0.22 + 2.4, z * 0.22 - 1.1, 3) * 0.5 + 0.5;
      tmp.copy(cGrassRich).lerp(cGrassSun, smoothstep(0.28, 0.76, patch));

      // Warm golden meadow highlights across open south meadow
      const warmPatch = fbm2D(x * 0.16 - 5.1, z * 0.16 + 3.2, 2) * 0.5 + 0.5;
      tmp.lerp(cGrassGold, smoothstep(0.58, 0.9, warmPatch) * 0.45);

      // Deeper moss near Sanctuary mound base
      const dSanct = Math.hypot(x - LAYOUT.sanctuaryCenter.x, z - LAYOUT.sanctuaryCenter.z);
      tmp.lerp(cMossDark, (1 - smoothstep(1.8, 5.2, dSanct)) * 0.35);

      // Stream bed & mossy pebble shoreline
      const st = getDistanceToStream(x, z);
      const dSpring = Math.hypot(
        (x - LAYOUT.springCenter.x) * 0.85,
        (z - LAYOUT.springCenter.z) * 1.05
      );
      const wetBank = Math.max(
        1 - smoothstep(st.width * 0.55, st.width * 1.45, st.dist),
        1 - smoothstep(1.0, 2.2, dSpring)
      );
      const bedInner = Math.max(
        1 - smoothstep(st.width * 0.15, st.width * 0.65, st.dist),
        1 - smoothstep(0.45, 1.25, dSpring)
      );
      tmp.lerp(cSand, wetBank * 0.52);
      tmp.lerp(cStreamBed, bedInner * 0.78);

      // Earthy cliff overhang skirt transition
      if (nr > 0.92) {
        tmp.lerp(cEdgeDirt, smoothstep(0.93, 1.0, nr) * 0.75);
      }

      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // In Three.js Y-up, (a, b, c) produces upward +Y normals for polar (r, theta)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted rocky underbelly with sedimentary strata & vaulted crystal cavern */
function buildMainUnderbellyGeometry(): THREE.BufferGeometry {
  const rings = 30;
  const segs = 80;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cRimMoss = new THREE.Color("#5a6c44");
  const cLimestone = new THREE.Color("#c9bc9f");
  const cOchre = new THREE.Color("#a87b54");
  const cSlate = new THREE.Color("#5e636d");
  const cDeepStone = new THREE.Color("#3b434f");
  const cCavernGlow = new THREE.Color("#2e666a");
  const tmp = new THREE.Color();

  for (let r = 0; r <= rings; r++) {
    const nr = r / rings;
    // Slight inward flare right below the grass overhang lip
    const radialFactor = nr <= 0.94 ? nr / 0.94 : 1.0;

    for (let s = 0; s <= segs; s++) {
      const theta = (s / segs) * Math.PI * 2;
      const outlineR = getIslandOutlineRadius(theta);
      // Add subtle rocky jutting crags horizontally along strata
      const cragOut =
        nr > 0.18 && nr < 0.94
          ? valueNoise2D(Math.cos(theta) * 3.2 + nr * 4.5, Math.sin(theta) * 3.2 - nr * 3.5) * 0.55
          : 0;
      const rad = radialFactor * outlineR + cragOut * (1 - Math.abs(nr - 0.65));

      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;

      let y = getIslandBottomDepth(x, z);
      // Stitch top edge seamlessly inside grass overhang lip
      if (nr > 0.91) {
        const t = smoothstep(0.91, 1.0, nr);
        const topLip = getIslandSurfaceHeight(x, z) - 0.45;
        y = lerp(y, topLip, t);
      }

      positions.push(x, y, z);
      uvs.push((s / segs) * 4.0, (y + 12) * 0.14);

      // Sedimentary horizontal bands + cavern ambient teal bounce
      const strata = Math.sin(y * 1.45 + fbm2D(x * 0.18, z * 0.18, 2) * 2.1) * 0.5 + 0.5;
      tmp.copy(cSlate).lerp(cLimestone, smoothstep(-5.8, -0.4, y) * (0.4 + strata * 0.6));
      tmp.lerp(cOchre, Math.exp(-Math.pow((y + 2.3) / 1.4, 2)) * 0.55);
      tmp.lerp(cDeepStone, smoothstep(-4.8, -9.8, y) * 0.62);

      // Moss hugging upper cliff shadow lip
      if (y > -1.35) {
        tmp.lerp(cRimMoss, smoothstep(-1.35, -0.1, y) * 0.65);
      }

      // Cool mineral sheen inside the hollowed central cavern vault
      const dCenter = Math.hypot(x, z);
      const inCavern = 1 - smoothstep(1.2, 5.2, dCenter);
      tmp.lerp(cCavernGlow, inCavern * 0.45);

      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Outward/downward -Y normals for underside rocky shell
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Generic smaller floating islet builder (top meadow + rocky cone bottom) */
function buildSmallIslet(
  radius: number,
  depth: number,
  seed: number,
  grassMat: THREE.Material,
  rockMat: THREE.Material,
  topHeightFn?: (x: number, z: number) => number
): THREE.Group {
  const g = new THREE.Group();
  const rings = 12;
  const segs = 32;

  const outline = (theta: number) =>
    radius *
    (1 +
      Math.sin(theta * 2 + seed) * 0.12 +
      Math.cos(theta * 3 - seed * 0.7) * 0.09 +
      Math.sin(theta * 5 + seed * 1.4) * 0.04);

  // Top surface
  const tPos: number[] = [];
  const tUv: number[] = [];
  const tCol: number[] = [];
  const tIdx: number[] = [];
  const c1 = new THREE.Color("#699d4a");
  const c2 = new THREE.Color("#8fb259");
  const tmp = new THREE.Color();

  for (let r = 0; r <= rings; r++) {
    const nr = r / rings;
    const radF = nr <= 0.9 ? nr / 0.9 : 1.0;
    const drop = nr > 0.9 ? smoothstep(0.9, 1.0, nr) * 0.5 : 0;
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const rad = radF * outline(th);
      const x = Math.cos(th) * rad;
      const z = Math.sin(th) * rad;
      const baseY = topHeightFn
        ? topHeightFn(x, z)
        : 0.75 - smoothstep(0.65, 1.0, radF) * 0.32 + fbm2D(x * 0.5 + seed, z * 0.5 - seed, 2) * 0.2;
      tPos.push(x, baseY - drop, z);
      tUv.push(x * 0.18 + 0.5, z * 0.18 + 0.5);
      tmp.copy(c1).lerp(c2, fbm2D(x * 0.4 + seed, z * 0.4, 2) * 0.5 + 0.5);
      tCol.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Upward +Y normals for islet top surface
      tIdx.push(a, b, c, b, d, c);
    }
  }
  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute("position", new THREE.Float32BufferAttribute(tPos, 3));
  topGeo.setAttribute("uv", new THREE.Float32BufferAttribute(tUv, 2));
  topGeo.setAttribute("color", new THREE.Float32BufferAttribute(tCol, 3));
  topGeo.setIndex(tIdx);
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, grassMat);
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  g.add(topMesh);

  // Rocky underside
  const bPos: number[] = [];
  const bUv: number[] = [];
  const bCol: number[] = [];
  const bIdx: number[] = [];
  const rTop = new THREE.Color("#b4a285");
  const rMid = new THREE.Color("#76685e");
  const rBot = new THREE.Color("#454b56");

  for (let r = 0; r <= rings; r++) {
    const nr = r / rings;
    const radF = nr <= 0.92 ? nr / 0.92 : 1.0;
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const rad = radF * outline(th) * (nr > 0.1 && nr < 0.92 ? 1 + valueNoise2D(th * 2 + seed, nr * 4) * 0.14 : 1);
      const x = Math.cos(th) * rad;
      const z = Math.sin(th) * rad;
      const taper = Math.pow(Math.max(0, 1 - Math.pow(radF, 1.45)), 0.8);
      let y = -0.35 - taper * depth + fbm2D(x * 0.45 + seed, z * 0.45 - seed, 2) * 0.55;
      if (nr > 0.9) {
        const ty = topHeightFn ? topHeightFn(x, z) - 0.25 : 0.3;
        y = lerp(y, ty, smoothstep(0.9, 1.0, nr));
      }
      bPos.push(x, y, z);
      bUv.push((s / segs) * 2.0, (y + depth) * 0.25);
      const tColBand = clamp((y + depth) / depth, 0, 1);
      tmp.copy(rBot).lerp(rMid, smoothstep(0.0, 0.55, tColBand));
      tmp.lerp(rTop, smoothstep(0.5, 0.95, tColBand));
      bCol.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Outward/downward -Y normals for islet underside
      bIdx.push(a, c, b, b, c, d);
    }
  }
  const botGeo = new THREE.BufferGeometry();
  botGeo.setAttribute("position", new THREE.Float32BufferAttribute(bPos, 3));
  botGeo.setAttribute("uv", new THREE.Float32BufferAttribute(bUv, 2));
  botGeo.setAttribute("color", new THREE.Float32BufferAttribute(bCol, 3));
  botGeo.setIndex(bIdx);
  botGeo.computeVertexNormals();
  const botMesh = new THREE.Mesh(botGeo, rockMat);
  botMesh.receiveShadow = true;
  botMesh.castShadow = true;
  g.add(botMesh);

  return g;
}

/** Build a sculpted glowing crystal cluster */
function createCrystalSpire(height: number, radius: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius * 0.12, radius, height, 6, 1);
  // Pointed faceted crown
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > height * 0.45) {
      pos.setX(i, 0);
      pos.setZ(i, 0);
      pos.setY(i, height * 0.62);
    }
  }
  geo.translate(0, height * 0.5, 0);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

export function createTerrain(textures: ProceduralTextures): TerrainRig {
  const disposables: { dispose: () => void }[] = [];
  const mainGroup = new THREE.Group();
  const rng = createRng(4049);

  // Materials
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.14,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });

  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap,
    bumpMap: textures.rockBump,
    bumpScale: 0.28,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
  });

  const boulderMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap,
    bumpMap: textures.rockBump,
    bumpScale: 0.22,
    color: new THREE.Color("#b5ad9e"),
    roughness: 0.84,
    metalness: 0.04,
  });

  const rootBarkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.22,
    color: new THREE.Color("#735a46"),
    roughness: 0.9,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#c9a059"),
    roughness: 0.34,
    metalness: 0.82,
    emissive: new THREE.Color("#4d3210"),
    emissiveIntensity: 0.18,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5ef2d6"),
    emissive: new THREE.Color("#1dbca8"),
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });

  const crystalWarmMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#88f7ff"),
    emissive: new THREE.Color("#2cd8cf"),
    emissiveIntensity: 1.05,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.94,
  });

  disposables.push(grassMat, rockMat, boulderMat, rootBarkMat, brassMat, crystalMat, crystalWarmMat);

  // 1. Main island top + stratified underbelly
  const topGeo = buildMainTopGeometry();
  const topMesh = new THREE.Mesh(topGeo, grassMat);
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  topMesh.name = "island_top";
  mainGroup.add(topMesh);

  const botGeo = buildMainUnderbellyGeometry();
  const botMesh = new THREE.Mesh(botGeo, rockMat);
  botMesh.receiveShadow = true;
  botMesh.castShadow = true;
  botMesh.name = "island_underbelly";
  mainGroup.add(botMesh);
  disposables.push(topGeo, botGeo);

  // 2. Sculpted twisting root arches wrapping around under the cavern!
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const nextAng = ang + 0.42;
    const rOuter = 6.2 + rng() * 1.4;
    const p0 = new THREE.Vector3(Math.cos(ang) * rOuter, -1.5, Math.sin(ang) * rOuter);
    const p1 = new THREE.Vector3(
      Math.cos(ang + 0.12) * (rOuter - 0.6),
      -5.8 - rng() * 1.6,
      Math.sin(ang + 0.12) * (rOuter - 0.6)
    );
    const p2 = new THREE.Vector3(
      Math.cos(nextAng - 0.08) * 3.8,
      -7.8 - rng() * 1.4,
      Math.sin(nextAng - 0.08) * 3.8
    );
    const p3 = new THREE.Vector3(
      Math.cos(nextAng) * 5.6,
      -3.8 - rng() * 1.2,
      Math.sin(nextAng) * 5.6
    );
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const tubeGeo = new THREE.TubeGeometry(curve, 22, 0.34 + rng() * 0.16, 7, false);
    const tube = new THREE.Mesh(tubeGeo, rootBarkMat);
    tube.castShadow = true;
    tube.receiveShadow = true;
    mainGroup.add(tube);
    disposables.push(tubeGeo);
  }

  // Trailing slender root tendrils hanging off bottom spires
  for (let i = 0; i < 16; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 4.0 + rng() * 5.4;
    const startX = Math.cos(ang) * rad;
    const startZ = Math.sin(ang) * rad;
    const startY = getIslandBottomDepth(startX, startZ) + 0.4;
    const len = 1.6 + rng() * 3.1;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, startY, startZ),
      new THREE.Vector3(
        startX + (rng() - 0.5) * 0.6,
        startY - len * 0.5,
        startZ + (rng() - 0.5) * 0.6
      ),
      new THREE.Vector3(
        startX + (rng() - 0.5) * 1.0,
        startY - len,
        startZ + (rng() - 0.5) * 1.0
      ),
    ]);
    const tendrilGeo = new THREE.TubeGeometry(curve, 10, 0.075, 5, false);
    const tendril = new THREE.Mesh(tendrilGeo, rootBarkMat);
    mainGroup.add(tendril);
    disposables.push(tendrilGeo);
  }

  // 3. Under-Heart Cavern Crystal Spires & Rotating Levitation Gyro Core
  const cavernGroup = new THREE.Group();
  cavernGroup.name = "landmark_under_core";
  mainGroup.add(cavernGroup);

  // Hanging cavern crystals around the vaulted rim
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const rad = 2.0 + rng() * 3.4;
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    const cy = getIslandBottomDepth(cx, cz) + 0.6;
    const h = 1.1 + rng() * 1.9;
    const crystal = createCrystalSpire(h, 0.24 + rng() * 0.22, i % 2 === 0 ? crystalMat : crystalWarmMat);
    crystal.position.set(cx, cy, cz);
    // Point downward & slightly inward toward the core
    crystal.rotation.x = Math.PI + (rng() - 0.5) * 0.45 - Math.sin(ang) * 0.25;
    crystal.rotation.z = (rng() - 0.5) * 0.45 + Math.cos(ang) * 0.25;
    cavernGroup.add(crystal);
  }

  // Hero Levitation Heart Crystal + Concentric Brass Astrolabe Rings
  const corePivot = new THREE.Group();
  corePivot.position.set(LAYOUT.underCoreCenter.x, LAYOUT.underCoreCenter.y, LAYOUT.underCoreCenter.z);
  cavernGroup.add(corePivot);

  const coreGeo = new THREE.OctahedronGeometry(0.95, 0);
  coreGeo.scale(0.85, 1.55, 0.85);
  const coreCrystal = new THREE.Mesh(coreGeo, crystalWarmMat);
  coreCrystal.userData = { landmarkId: "under_core" };
  corePivot.add(coreCrystal);
  disposables.push(coreGeo);

  // Soft additive glow halo behind heart crystal
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: new THREE.Color("#5ef2e6"),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreHalo = new THREE.Sprite(haloMat);
  coreHalo.scale.set(5.6, 5.6, 1);
  corePivot.add(coreHalo);
  disposables.push(haloMat);

  // 3 Concentric rotating brass astrolabe rings
  const coreRings: THREE.Mesh[] = [];
  const ringRadii = [1.58, 2.05, 2.52];
  ringRadii.forEach((rad, idx) => {
    const rGeo = new THREE.TorusGeometry(rad, 0.065 + (idx === 1 ? 0.02 : 0), 10, 48);
    const ring = new THREE.Mesh(rGeo, brassMat);
    ring.rotation.set(idx * 0.9, idx * 0.7, idx * 0.4);
    ring.userData = { landmarkId: "under_core" };
    corePivot.add(ring);
    coreRings.push(ring);
    disposables.push(rGeo);
  });

  // Orbiting luminous rune shards around the gyro core
  const coreShards: THREE.Object3D[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.24, 0);
  shardGeo.scale(0.7, 1.6, 0.7);
  disposables.push(shardGeo);
  for (let i = 0; i < 6; i++) {
    const shard = new THREE.Mesh(shardGeo, crystalWarmMat);
    shard.userData = { orbitAngle: (i / 6) * Math.PI * 2, orbitRadius: 3.1 + (i % 2) * 0.55, yOff: (i % 2 === 0 ? 0.4 : -0.5) };
    corePivot.add(shard);
    coreShards.push(shard);
  }

  // Soft turquoise bounce light illuminating the vaulted cavern ceiling & roots
  const cavernLight = new THREE.PointLight("#4af2e2", 18, 22, 1.55);
  cavernLight.position.set(0, -6.0, 0);
  cavernGroup.add(cavernLight);

  // 4. Lantern Islet (anchored directly inside mainGroup so bridge NEVER detaches!)
  const lanternIsletGroup = buildSmallIslet(
    LAYOUT.lanternIslet.radius,
    5.6,
    1.7,
    grassMat,
    rockMat,
    getLanternIsletTop
  );
  lanternIsletGroup.position.set(
    LAYOUT.lanternIslet.x,
    LAYOUT.lanternIslet.y,
    LAYOUT.lanternIslet.z
  );
  mainGroup.add(lanternIsletGroup);

  // Hanging roots under Lantern Islet
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2;
    const rr = 0.8 + rng() * 1.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * rr, -2.5, Math.sin(a) * rr),
      new THREE.Vector3(Math.cos(a) * (rr * 0.8), -4.8 - rng() * 1.2, Math.sin(a) * (rr * 0.8)),
      new THREE.Vector3(Math.cos(a) * (rr * 0.6), -6.5 - rng() * 1.5, Math.sin(a) * (rr * 0.6)),
    ]);
    const g = new THREE.TubeGeometry(curve, 8, 0.07, 5, false);
    lanternIsletGroup.add(new THREE.Mesh(g, rootBarkMat));
    disposables.push(g);
  }

  // 5. Watchstone Islet (drifting independently high background-left!)
  const watchstoneGroup = buildSmallIslet(LAYOUT.watchstoneIslet.radius, 6.2, 4.3, grassMat, rockMat);
  watchstoneGroup.position.set(
    LAYOUT.watchstoneIslet.x,
    LAYOUT.watchstoneIslet.y,
    LAYOUT.watchstoneIslet.z
  );

  // Ancient ruined stone arch ring perched on Watchstone Islet
  const ruinStoneMat = new THREE.MeshStandardMaterial({
    map: textures.flagstoneMap,
    bumpMap: textures.flagstoneBump,
    bumpScale: 0.16,
    color: new THREE.Color("#d5ccb8"),
    roughness: 0.86,
  });
  disposables.push(ruinStoneMat);
  const archGeo = new THREE.TorusGeometry(1.45, 0.28, 8, 28, Math.PI * 1.15);
  const archMesh = new THREE.Mesh(archGeo, ruinStoneMat);
  archMesh.position.set(0, 1.55, 0);
  archMesh.rotation.set(0, 0.65, -0.22);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  watchstoneGroup.add(archMesh);
  disposables.push(archGeo);

  // Fluttering cloth prayer pennants strung across the stone arch!
  const pennants: THREE.Mesh[] = [];
  const pennantColors = ["#e87b64", "#f4d782", "#6cc4be", "#f7f0e2"];
  const penGeo = new THREE.PlaneGeometry(0.32, 0.72, 2, 4);
  penGeo.translate(0, -0.36, 0);
  disposables.push(penGeo);
  for (let i = 0; i < 4; i++) {
    const pMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(pennantColors[i]),
      side: THREE.DoubleSide,
      roughness: 0.75,
    });
    const pm = new THREE.Mesh(penGeo, pMat);
    const t = (i - 1.5) * 0.42;
    pm.position.set(Math.cos(0.65) * t, 2.5 - Math.abs(t) * 0.15, -Math.sin(0.65) * t);
    pm.rotation.y = 0.65;
    pm.userData = { phase: i * 1.1 };
    watchstoneGroup.add(pm);
    pennants.push(pm);
    disposables.push(pMat);
  }

  // 6. Crystal Shard Islet (lower front-left drifting rock with glowing turquoise spire cluster!)
  const crystalIsletGroup = buildSmallIslet(LAYOUT.crystalIslet.radius, 5.2, 8.9, grassMat, rockMat);
  crystalIsletGroup.position.set(
    LAYOUT.crystalIslet.x,
    LAYOUT.crystalIslet.y,
    LAYOUT.crystalIslet.z
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.3;
    const h = i === 0 ? 2.55 : 0.95 + rng() * 1.1;
    const r = i === 0 ? 0.36 : 0.18 + rng() * 0.14;
    const cr = createCrystalSpire(h, r, i % 2 === 0 ? crystalWarmMat : crystalMat);
    const dist = i === 0 ? 0 : 0.45 + rng() * 0.55;
    cr.position.set(Math.cos(a) * dist, 0.55, Math.sin(a) * dist);
    cr.rotation.set((rng() - 0.5) * 0.45, rng() * Math.PI, (rng() - 0.5) * 0.45);
    cr.castShadow = true;
    crystalIsletGroup.add(cr);
  }

  // 7. Grounded Cliff Rim & Meadow Boulders
  const boulderSpecs: [number, number, number, number][] = [
    [-7.9, 2.8, 0.95, 1.1],
    [-8.4, 1.9, 0.6, 2.2],
    [-2.4, 7.6, 0.88, 3.3],
    [1.1, 7.2, 0.72, 4.4],
    [5.2, 6.9, 0.92, 5.5],
    [6.1, 5.8, 0.58, 6.6],
    [6.6, -4.6, 0.98, 7.7],
    [5.5, -5.8, 0.62, 8.8],
    [-3.8, -7.2, 1.05, 9.9],
    [-7.6, -4.5, 0.86, 10.1],
    [1.4, -1.8, 0.52, 11.2], // Spring bank stones
    [3.5, -1.1, 0.64, 12.3],
    [1.2, 0.1, 0.46, 13.4],
    [4.1, 1.6, 0.55, 14.5],
    [1.7, 3.5, 0.48, 15.6],
    [4.2, 4.4, 0.52, 16.7],
  ];

  boulderSpecs.forEach(([bx, bz, rad, seed]) => {
    const g = createBoulderGeometry(rad, seed, 0.68);
    const m = new THREE.Mesh(g, boulderMat);
    const sy = getIslandSurfaceHeight(bx, bz);
    m.position.set(bx, sy + rad * 0.22 - 0.14, bz);
    m.rotation.y = seed * 1.3;
    m.castShadow = true;
    m.receiveShadow = true;
    mainGroup.add(m);
    disposables.push(g);
  });

  // Boulders on Lantern Islet
  [
    [-1.4, 1.5, 0.48],
    [1.8, -1.1, 0.56],
    [1.3, 1.8, 0.4],
  ].forEach(([lx, lz, rad], idx) => {
    const g = createBoulderGeometry(rad, 30 + idx, 0.65);
    const m = new THREE.Mesh(g, boulderMat);
    m.position.set(lx, getLanternIsletTop(lx, lz) + rad * 0.2 - 0.08, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    lanternIsletGroup.add(m);
    disposables.push(g);
  });

  // 8. Orbital Wake of Tumbling Floating Micro-Rocks
  const floatingRocks: TerrainRig["floatingRocks"] = [];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const isLowerWake = i < 12;
    const dist = isLowerWake ? 4.2 + rng() * 9.5 : 11.5 + rng() * 6.5;
    const y = isLowerWake ? -7.2 - rng() * 6.2 : -3.8 + rng() * 7.8;
    const rad = 0.22 + rng() * 0.52;
    const g = createBoulderGeometry(rad, 60 + i * 3.1, 0.78 + rng() * 0.4);
    const m = new THREE.Mesh(g, boulderMat);
    const basePos = new THREE.Vector3(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    m.position.copy(basePos);
    m.castShadow = true;
    m.receiveShadow = true;
    floatingRocks.push({
      mesh: m,
      basePos,
      phase: rng() * Math.PI * 2,
      speed: 0.45 + rng() * 0.55,
      rotVel: new THREE.Vector3((rng() - 0.5) * 0.22, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.18),
    });
    disposables.push(g);
  }

  return {
    mainGroup,
    watchstoneGroup,
    crystalIsletGroup,
    floatingRocks,
    coreCrystal,
    coreHalo,
    coreRings,
    coreShards,
    crystalMaterials: [crystalMat, crystalWarmMat],
    cavernLight,
    pennants,
    update: (t: number, dt: number, nightFactor: number, pulseBoost: number) => {
      // Gentle breath pulse of Levitation Heart Core
      const pulse = 0.85 + Math.sin(t * 2.2) * 0.16 + pulseBoost * 1.4;
      coreCrystal.rotation.y += dt * (0.65 + pulseBoost * 1.5);
      coreCrystal.position.y = Math.sin(t * 1.8) * 0.18;

      coreRings[0].rotation.x += dt * (0.48 + pulseBoost * 1.2);
      coreRings[0].rotation.y += dt * 0.24;
      coreRings[1].rotation.y -= dt * (0.36 + pulseBoost * 1.0);
      coreRings[1].rotation.z += dt * 0.32;
      coreRings[2].rotation.x -= dt * 0.28;
      coreRings[2].rotation.z -= dt * (0.42 + pulseBoost * 1.2);

      coreShards.forEach((sh) => {
        const { orbitAngle, orbitRadius, yOff } = sh.userData;
        const a = orbitAngle + t * (0.42 + pulseBoost * 0.45);
        sh.position.set(
          Math.cos(a) * orbitRadius,
          yOff + Math.sin(t * 2.0 + orbitAngle) * 0.25,
          Math.sin(a) * orbitRadius
        );
        sh.rotation.y = -a;
        sh.rotation.z = Math.sin(t * 1.5 + orbitAngle) * 0.25;
      });

      const emissiveScale = lerp(0.85, 1.85, nightFactor) * pulse;
      crystalMat.emissiveIntensity = emissiveScale * 0.85;
      crystalWarmMat.emissiveIntensity = emissiveScale * 1.05;
      cavernLight.intensity = lerp(14, 34, nightFactor) * (0.9 + Math.sin(t * 2.2) * 0.12 + pulseBoost);
      const haloScale = (5.2 + Math.sin(t * 2.2) * 0.55 + pulseBoost * 1.8) * lerp(0.95, 1.25, nightFactor);
      coreHalo.scale.set(haloScale, haloScale, 1);
      (coreHalo.material as THREE.SpriteMaterial).opacity = clamp(
        lerp(0.55, 0.9, nightFactor) + pulseBoost * 0.3,
        0,
        1
      );

      // Gentle phase bobbing of disconnected satellite islets
      watchstoneGroup.position.y = LAYOUT.watchstoneIslet.y + Math.sin(t * 0.62 + 1.2) * 0.38;
      watchstoneGroup.rotation.z = Math.sin(t * 0.38 + 0.4) * 0.02;

      crystalIsletGroup.position.y = LAYOUT.crystalIslet.y + Math.sin(t * 0.78 + 3.1) * 0.44;
      crystalIsletGroup.rotation.x = Math.cos(t * 0.41) * 0.025;

      // Floating micro-rocks wake
      floatingRocks.forEach((fr) => {
        fr.mesh.position.y = fr.basePos.y + Math.sin(t * fr.speed + fr.phase) * 0.36;
        fr.mesh.rotation.x += dt * fr.rotVel.x;
        fr.mesh.rotation.y += dt * fr.rotVel.y;
        fr.mesh.rotation.z += dt * fr.rotVel.z;
      });

      // Fluttering prayer pennants on Watchstone Islet
      pennants.forEach((pm) => {
        const ph = pm.userData.phase as number;
        pm.rotation.x = 0.22 + Math.sin(t * 4.2 + ph) * 0.16;
        pm.rotation.z = Math.cos(t * 3.1 + ph) * 0.08;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
