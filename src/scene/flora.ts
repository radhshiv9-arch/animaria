import * as THREE from "three";
import {
  createRng,
  fbm2D,
  getDistanceToStream,
  getIslandOutlineRadius,
  getIslandSurfaceHeight,
  getLanternIsletTop,
  LAYOUT,
  lerp,
} from "./math";
import type { ProceduralTextures } from "./textures";

export interface FloraRig {
  mainFlora: THREE.Group;
  watchstoneFlora: THREE.Group;
  swayLanterns: THREE.Object3D[];
  hangingVines: THREE.Object3D[];
  grassMaterial: THREE.ShaderMaterial;
  lanternEmissiveMat: THREE.MeshStandardMaterial;
  lanternHalos: THREE.Sprite[];
  update: (t: number, nightFactor: number, pulseBoost: number) => void;
  dispose: () => void;
}

/** Organic sculpted foliage puff (gentle bumpy flattened sphere) */
function createFoliagePuff(radius: number, seed: number, squashY = 0.72): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm2D(v.x * 1.1 + seed, v.z * 1.1 - seed, 2) * 0.22;
    const ny = Math.sin(v.y * 2.2 + seed) * 0.08;
    v.multiplyScalar(1 + n + ny);
    v.y *= squashY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Create curved stylized pine/cypress tier */
function createPineTree(
  height: number,
  seed: number,
  barkMat: THREE.Material,
  needleDark: THREE.Material,
  needleLight: THREE.Material,
  disposables: { dispose: () => void }[]
): THREE.Group {
  const g = new THREE.Group();
  const rng = createRng(Math.floor(seed * 100));

  const leanX = (rng() - 0.5) * 0.45;
  const leanZ = (rng() - 0.5) * 0.45;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(leanX * 0.4, height * 0.42, leanZ * 0.4),
    new THREE.Vector3(leanX, height * 0.88, leanZ),
  ]);
  const tGeo = new THREE.TubeGeometry(trunkCurve, 10, height * 0.055, 6, false);
  const trunk = new THREE.Mesh(tGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);
  disposables.push(tGeo);

  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1);
    const pt = trunkCurve.getPoint(0.32 + f * 0.66);
    const rad = lerp(height * 0.42, height * 0.16, f);
    const puffGeo = createFoliagePuff(rad, seed + i * 7, 0.42);
    const mesh = new THREE.Mesh(puffGeo, i % 2 === 0 ? needleDark : needleLight);
    mesh.position.set(pt.x + (rng() - 0.5) * 0.12, pt.y, pt.z + (rng() - 0.5) * 0.12);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    disposables.push(puffGeo);
  }
  return g;
}

/** Create graceful curving blossom tree */
function createBlossomTree(
  scale: number,
  seed: number,
  barkMat: THREE.Material,
  blossomMats: THREE.Material[],
  disposables: { dispose: () => void }[]
): THREE.Group {
  const g = new THREE.Group();
  const rng = createRng(Math.floor(seed * 97));

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(0.28 * scale, 0.9 * scale, 0.12 * scale),
    new THREE.Vector3(0.65 * scale, 1.95 * scale, -0.1 * scale),
  ]);
  const tGeo = new THREE.TubeGeometry(trunkCurve, 10, 0.18 * scale, 7, false);
  const trunk = new THREE.Mesh(tGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);
  disposables.push(tGeo);

  // Two sweeping side branches
  const brCurves = [
    new THREE.CatmullRomCurve3([
      trunkCurve.getPoint(0.55),
      new THREE.Vector3(-0.35 * scale, 1.75 * scale, 0.42 * scale),
      new THREE.Vector3(-0.85 * scale, 2.25 * scale, 0.55 * scale),
    ]),
    new THREE.CatmullRomCurve3([
      trunkCurve.getPoint(0.75),
      new THREE.Vector3(1.05 * scale, 2.15 * scale, 0.55 * scale),
      new THREE.Vector3(1.4 * scale, 2.55 * scale, 0.32 * scale),
    ]),
  ];
  brCurves.forEach((bc) => {
    const bg = new THREE.TubeGeometry(bc, 8, 0.085 * scale, 6, false);
    const bm = new THREE.Mesh(bg, barkMat);
    bm.castShadow = true;
    g.add(bm);
    disposables.push(bg);
  });

  // Layered soft blossom cloud puffs
  const clusterOffsets: [number, number, number, number, number][] = [
    [0.65, 2.5, -0.15, 0.98, 0],
    [0.05, 2.75, 0.15, 0.85, 1],
    [-0.85, 2.35, 0.55, 0.82, 2],
    [1.38, 2.6, 0.25, 0.78, 1],
    [0.45, 2.15, 0.78, 0.72, 2],
    [0.82, 2.22, -0.82, 0.75, 0],
    [-0.25, 2.05, -0.35, 0.65, 0],
  ];
  clusterOffsets.forEach(([ox, oy, oz, rad, mIdx], idx) => {
    const pGeo = createFoliagePuff(rad * scale, seed + idx * 5.2, 0.64);
    const pm = new THREE.Mesh(pGeo, blossomMats[mIdx % blossomMats.length]);
    pm.position.set(ox * scale, oy * scale, oz * scale);
    pm.rotation.set(rng() * 0.3, rng() * Math.PI, rng() * 0.2);
    pm.castShadow = true;
    pm.receiveShadow = true;
    g.add(pm);
    disposables.push(pGeo);
  });
  return g;
}

export function createFlora(textures: ProceduralTextures): FloraRig {
  const disposables: { dispose: () => void }[] = [];
  const mainFlora = new THREE.Group();
  const watchstoneFlora = new THREE.Group();
  const swayLanterns: THREE.Object3D[] = [];
  const hangingVines: THREE.Object3D[] = [];
  const lanternHalos: THREE.Sprite[] = [];
  const rng = createRng(8842);

  // Materials
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.26,
    color: new THREE.Color("#8b7059"),
    roughness: 0.9,
  });

  const canopyDeep = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3b6e3f"),
    roughness: 0.85,
  });
  const canopyMid = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5a974b"),
    roughness: 0.82,
  });
  const canopySun = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#89bb57"),
    roughness: 0.78,
  });
  const canopyBlossomAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f3c5cc"),
    roughness: 0.76,
  });

  const blossomDeep = new THREE.MeshStandardMaterial({ color: "#db8fa4", roughness: 0.82 });
  const blossomMid = new THREE.MeshStandardMaterial({ color: "#f2bac8", roughness: 0.78 });
  const blossomLight = new THREE.MeshStandardMaterial({ color: "#fae1e6", roughness: 0.76 });

  const pineDark = new THREE.MeshStandardMaterial({ color: "#2d5742", roughness: 0.88 });
  const pineLight = new THREE.MeshStandardMaterial({ color: "#437556", roughness: 0.84 });

  const lanternEmissiveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffe7b3"),
    emissive: new THREE.Color("#ffb547"),
    emissiveIntensity: 1.45,
    roughness: 0.35,
  });

  const vineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#4f8746"),
    roughness: 0.86,
  });

  disposables.push(
    barkMat,
    canopyDeep,
    canopyMid,
    canopySun,
    canopyBlossomAccent,
    blossomDeep,
    blossomMid,
    blossomLight,
    pineDark,
    pineLight,
    lanternEmissiveMat,
    vineMat
  );

  // =========================================================
  // 1. HERO HEARTWOOD SANCTUARY TREE
  // =========================================================
  const heroTree = new THREE.Group();
  const tx = LAYOUT.sanctuaryCenter.x;
  const tz = LAYOUT.sanctuaryCenter.z;
  const ty = getIslandSurfaceHeight(tx, tz) + 0.14; // Sits atop raised stone dais
  heroTree.position.set(tx, ty, tz);
  heroTree.name = "landmark_heartwood";
  mainFlora.add(heroTree);

  // Sweeping gnarled central trunk
  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(0.18, 1.35, -0.08),
    new THREE.Vector3(-0.14, 2.75, 0.12),
    new THREE.Vector3(0.08, 4.15, -0.05),
  ]);
  const mainTrunkGeo = new THREE.TubeGeometry(mainTrunkCurve, 18, 0.62, 10, false);
  // Taper trunk upward organically
  const mtPos = mainTrunkGeo.attributes.position;
  for (let i = 0; i < mtPos.count; i++) {
    const py = mtPos.getY(i);
    const f = Math.max(0, Math.min(1, (py + 0.35) / 4.5));
    const pt = mainTrunkCurve.getPoint(f);
    const taper = lerp(1.38, 0.56, Math.pow(f, 0.72));
    mtPos.setX(i, pt.x + (mtPos.getX(i) - pt.x) * taper);
    mtPos.setZ(i, pt.z + (mtPos.getZ(i) - pt.z) * taper);
  }
  mainTrunkGeo.computeVertexNormals();
  const mainTrunkMesh = new THREE.Mesh(mainTrunkGeo, barkMat);
  mainTrunkMesh.castShadow = true;
  mainTrunkMesh.receiveShadow = true;
  mainTrunkMesh.userData = { landmarkId: "heartwood" };
  heroTree.add(mainTrunkMesh);
  disposables.push(mainTrunkGeo);

  // 7 Flared Root Buttresses gripping into the dais stonework
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + (rng() - 0.5) * 0.28;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.4, 1.25 + rng() * 0.4, Math.sin(ang) * 0.4),
      new THREE.Vector3(Math.cos(ang) * 1.15, 0.42, Math.sin(ang) * 1.15),
      new THREE.Vector3(Math.cos(ang) * 1.95, -0.18, Math.sin(ang) * 1.95),
    ]);
    const rGeo = new THREE.TubeGeometry(curve, 12, 0.22 + rng() * 0.08, 7, false);
    const rMesh = new THREE.Mesh(rGeo, barkMat);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    heroTree.add(rMesh);
    disposables.push(rGeo);
  }

  // 6 Arching Primary Boughs + Layered Canopy Puffs + Hanging Spirit Lanterns
  const branchDefs = [
    { ang: 0.2, reach: 3.1, lift: 4.5, lantern: true },
    { ang: 1.25, reach: 2.8, lift: 4.1, lantern: true },
    { ang: 2.3, reach: 3.25, lift: 4.7, lantern: true },
    { ang: 3.35, reach: 2.75, lift: 4.25, lantern: true },
    { ang: 4.35, reach: 3.1, lift: 4.65, lantern: true },
    { ang: 5.4, reach: 2.65, lift: 4.35, lantern: true },
  ];

  const lanternPodGeo = new THREE.SphereGeometry(0.18, 10, 10);
  lanternPodGeo.scale(0.82, 1.28, 0.82);
  const cordGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.9, 4);
  cordGeo.translate(0, -0.45, 0);
  const capGeo = new THREE.ConeGeometry(0.18, 0.14, 6);
  const haloMatBase = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: new THREE.Color("#ffc96b"),
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(lanternPodGeo, cordGeo, capGeo, haloMatBase);

  branchDefs.forEach((b, idx) => {
    const startPt = mainTrunkCurve.getPoint(0.68 + (idx % 2) * 0.12);
    const mid = new THREE.Vector3(
      Math.cos(b.ang) * b.reach * 0.55,
      lerp(startPt.y, b.lift, 0.65),
      Math.sin(b.ang) * b.reach * 0.55
    );
    const tip = new THREE.Vector3(
      Math.cos(b.ang) * b.reach,
      b.lift,
      Math.sin(b.ang) * b.reach
    );
    const bc = new THREE.CatmullRomCurve3([startPt, mid, tip]);
    const bGeo = new THREE.TubeGeometry(bc, 10, 0.2, 6, false);
    const bMesh = new THREE.Mesh(bGeo, barkMat);
    bMesh.castShadow = true;
    heroTree.add(bMesh);
    disposables.push(bGeo);

    // Sub-canopy clusters wrapping each bough tip (layered shade -> mid -> sun -> blossom highlight)
    const tipPuffs = [
      { off: [0, -0.1, 0], rad: 1.55, mat: canopyDeep },
      { off: [Math.cos(b.ang) * 0.55, 0.45, Math.sin(b.ang) * 0.55], rad: 1.48, mat: canopyMid },
      { off: [-Math.sin(b.ang) * 0.6, 0.72, Math.cos(b.ang) * 0.6], rad: 1.25, mat: canopySun },
      ...(idx % 2 === 0
        ? [
            {
              off: [Math.cos(b.ang + 0.3) * 0.9, 0.25, Math.sin(b.ang + 0.3) * 0.9],
              rad: 0.72,
              mat: canopyBlossomAccent,
            },
          ]
        : []),
    ];
    tipPuffs.forEach((pf, pi) => {
      const pg = createFoliagePuff(pf.rad, 20 + idx * 9 + pi * 3.1, 0.64);
      const pm = new THREE.Mesh(pg, pf.mat);
      pm.position.set(tip.x + pf.off[0], tip.y + pf.off[1], tip.z + pf.off[2]);
      pm.castShadow = true;
      pm.receiveShadow = true;
      pm.userData = { landmarkId: "heartwood" };
      heroTree.add(pm);
      disposables.push(pg);
    });

    // Swinging spirit lantern pod hung beneath the bough
    if (b.lantern) {
      const anchorPt = bc.getPoint(0.72);
      const pivot = new THREE.Group();
      pivot.position.copy(anchorPt);
      pivot.userData = { phase: idx * 1.15 };

      const cord = new THREE.Mesh(cordGeo, barkMat);
      pivot.add(cord);

      const pod = new THREE.Mesh(lanternPodGeo, lanternEmissiveMat);
      pod.position.y = -0.96;
      pod.userData = { landmarkId: "heartwood" };
      pivot.add(pod);

      const cap = new THREE.Mesh(capGeo, barkMat);
      cap.position.y = -0.78;
      pivot.add(cap);

      const halo = new THREE.Sprite(haloMatBase.clone());
      halo.position.y = -0.96;
      halo.scale.set(1.5, 1.5, 1);
      pivot.add(halo);
      lanternHalos.push(halo);
      disposables.push(halo.material);

      heroTree.add(pivot);
      swayLanterns.push(pivot);
    }
  });

  // Majestic top crown billows
  [
    [0, 5.45, 0, 2.05, canopyMid],
    [0.8, 5.95, 0.55, 1.52, canopySun],
    [-0.95, 5.75, -0.42, 1.62, canopySun],
    [0.15, 6.45, -0.25, 1.25, canopySun],
    [-0.5, 5.25, 1.1, 1.38, canopyDeep],
  ].forEach(([cx, cy, cz, rad, mat], idx) => {
    const g = createFoliagePuff(rad as number, 90 + idx * 7.3, 0.62);
    const m = new THREE.Mesh(g, mat as THREE.Material);
    m.position.set(cx as number, cy as number, cz as number);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { landmarkId: "heartwood" };
    heroTree.add(m);
    disposables.push(g);
  });

  // =========================================================
  // 2. BLOSSOM TREES (Lantern Islet + Spring Bank Sapling)
  // =========================================================
  const isletBlossom = createBlossomTree(
    1.15,
    12.4,
    barkMat,
    [blossomDeep, blossomMid, blossomLight],
    disposables
  );
  isletBlossom.position.set(
    LAYOUT.lanternIslet.x + 0.65,
    LAYOUT.lanternIslet.y + getLanternIsletTop(0.65, -0.85) - 0.05,
    LAYOUT.lanternIslet.z - 0.85
  );
  isletBlossom.rotation.y = -0.7;
  mainFlora.add(isletBlossom);

  const springBlossom = createBlossomTree(
    0.84,
    27.2,
    barkMat,
    [blossomDeep, blossomMid, blossomLight],
    disposables
  );
  const sbx = 5.4;
  const sbz = -2.2;
  springBlossom.position.set(sbx, getIslandSurfaceHeight(sbx, sbz) - 0.06, sbz);
  springBlossom.rotation.y = 1.9;
  mainFlora.add(springBlossom);

  // =========================================================
  // 3. WIND-SCULPTED CONIFERS (Framing ridges & Watchstone)
  // =========================================================
  const pinePlacements: [number, number, number, number][] = [
    [-7.1, -4.2, 4.1, 1.3],
    [-4.1, -6.2, 4.6, 2.7],
    [3.8, -6.1, 3.8, 4.1],
    [6.1, -4.1, 3.3, 5.5],
    [-6.6, 3.6, 3.2, 6.9],
  ];
  pinePlacements.forEach(([px, pz, h, seed]) => {
    const p = createPineTree(h, seed, barkMat, pineDark, pineLight, disposables);
    p.position.set(px, getIslandSurfaceHeight(px, pz) - 0.05, pz);
    mainFlora.add(p);
  });

  // Watchstone Islet heroic wind-sculpted pine
  const watchPine = createPineTree(3.9, 17.8, barkMat, pineDark, pineLight, disposables);
  watchPine.position.set(-1.1, 0.72, -0.5);
  watchstoneFlora.add(watchPine);

  // =========================================================
  // 4. LUSH SHRUBS & BUSHES
  // =========================================================
  const bushSpots: [number, number, number][] = [
    [-3.8, -0.8, 0.65],
    [-7.5, -0.6, 0.72],
    [-5.8, -3.5, 0.62],
    [0.9, 2.2, 0.55],
    [4.4, 0.4, 0.68],
    [7.1, -1.3, 0.6],
    [7.2, 2.0, 0.64],
    [-1.4, 5.8, 0.58],
    [-5.8, 5.3, 0.66],
    [1.7, -5.2, 0.74],
    [6.3, 3.8, 0.55],
  ];
  bushSpots.forEach(([bx, bz, rad], idx) => {
    const bg = createFoliagePuff(rad, 150 + idx * 4.3, 0.68);
    const bm = new THREE.Mesh(bg, idx % 2 === 0 ? canopyMid : canopySun);
    bm.position.set(bx, getIslandSurfaceHeight(bx, bz) + rad * 0.22 - 0.06, bz);
    bm.castShadow = true;
    bm.receiveShadow = true;
    mainFlora.add(bm);
    disposables.push(bg);
  });

  // =========================================================
  // 5. HANGING CLIFF VINES (Draping over rock overhang lip!)
  // =========================================================
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const rad = getIslandOutlineRadius(ang) - 0.25;
    const vx = Math.cos(ang) * rad;
    const vz = Math.sin(ang) * rad;
    // Skip right over waterfall spillway
    if (vz > 7.5 && Math.abs(vx - 3.35) < 1.8) continue;

    const vy = getIslandSurfaceHeight(vx, vz) - 0.15;
    const len = 1.6 + rng() * 3.4;
    const vineGroup = new THREE.Group();
    vineGroup.position.set(vx, vy, vz);
    vineGroup.userData = { phase: rng() * Math.PI * 2 };

    const strandGeo = new THREE.CylinderGeometry(0.03, 0.015, len, 4);
    strandGeo.translate(0, -len * 0.5, 0);
    vineGroup.add(new THREE.Mesh(strandGeo, vineMat));
    disposables.push(strandGeo);

    // Leaf clusters along the hanging vine
    const leafGeo = new THREE.DodecahedronGeometry(0.16, 0);
    disposables.push(leafGeo);
    const leafCount = Math.floor(len * 2.2);
    for (let l = 1; l <= leafCount; l++) {
      const lm = new THREE.Mesh(leafGeo, l % 2 === 0 ? canopyMid : canopySun);
      lm.position.set((rng() - 0.5) * 0.16, -l * (len / (leafCount + 0.5)), (rng() - 0.5) * 0.16);
      lm.scale.set(1.1, 0.7, 1.1);
      vineGroup.add(lm);
    }

    mainFlora.add(vineGroup);
    hangingVines.push(vineGroup);
  }

  // =========================================================
  // 6. INSTANCED WIND-SWAYING MEADOW GRASS (900+ tufts, ZERO CPU cost!)
  // =========================================================
  const bladeGeo = new THREE.PlaneGeometry(0.16, 0.48, 1, 3);
  bladeGeo.translate(0, 0.24, 0);
  // Taper tip to a crisp point
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const py = bPos.getY(i);
    if (py > 0.35) bPos.setX(i, 0);
    else if (py > 0.18) bPos.setX(i, bPos.getX(i) * 0.62);
  }
  bladeGeo.computeVertexNormals();
  disposables.push(bladeGeo);

  const grassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color("#fff5d8") },
      uBaseColor: { value: new THREE.Color("#3b6e35") },
      uTipColor: { value: new THREE.Color("#a5cc5d") },
      uNightFactor: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vHeight;
      varying float vShade;
      void main() {
        vHeight = clamp(position.y / 0.48, 0.0, 1.0);
        vec3 pos = position;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.1 + worldBase.x * 0.55 + worldBase.z * 0.42) * 0.14
                   + sin(uTime * 3.8 + worldBase.x * 1.1) * 0.04;
        pos.x += sway * vHeight * vHeight;
        pos.z += sway * 0.45 * vHeight * vHeight;
        vShade = 0.8 + 0.2 * sin(worldBase.x * 0.7 - worldBase.z * 0.6);
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      varying float vHeight;
      varying float vShade;
      void main() {
        vec3 col = mix(uBaseColor, uTipColor, pow(vHeight, 0.85)) * vShade;
        col *= mix(1.0, 0.34, uNightFactor);
        col += uSunColor * pow(vHeight, 2.5) * mix(0.18, 0.02, uNightFactor);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
  disposables.push(grassMaterial);

  const grassCount = 920;
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMaterial, grassCount);
  const dummy = new THREE.Object3D();
  let placedGrass = 0;
  let attempts = 0;
  while (placedGrass < grassCount && attempts < 4500) {
    attempts++;
    const th = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * (getIslandOutlineRadius(th) - 0.65);
    const gx = Math.cos(th) * rad;
    const gz = Math.sin(th) * rad;

    // Keep grass clear of spring/stream, dais center, observatory footprint, bridge landing
    if (getDistanceToStream(gx, gz).dist < 1.18) continue;
    if (Math.hypot(gx - LAYOUT.springCenter.x, gz - LAYOUT.springCenter.z) < 2.1) continue;
    if (Math.hypot(gx - LAYOUT.sanctuaryCenter.x, gz - LAYOUT.sanctuaryCenter.z) < 2.85) continue;
    if (Math.hypot(gx - LAYOUT.observatoryCenter.x, gz - LAYOUT.observatoryCenter.z) < 2.45) continue;
    if (Math.hypot(gx - LAYOUT.shrineCenter.x, gz - LAYOUT.shrineCenter.z) < 1.35) continue;

    const gy = getIslandSurfaceHeight(gx, gz) - 0.03;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set((rng() - 0.5) * 0.2, rng() * Math.PI * 2, (rng() - 0.5) * 0.2);
    const sc = 0.72 + rng() * 0.85;
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placedGrass, dummy.matrix);
    placedGrass++;
  }
  grassInst.count = placedGrass;
  grassInst.instanceMatrix.needsUpdate = true;
  mainFlora.add(grassInst);

  // =========================================================
  // 7. INSTANCED WILDFLOWERS (Daisies, Poppies, Gold Buttercups, Sky Bells)
  // =========================================================
  const flowerGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffffff"),
    roughness: 0.65,
  });
  disposables.push(flowerGeo, flowerMat);

  const flowerCount = 210;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerPalette = [
    new THREE.Color("#fff5dc"), // Daisy ivory
    new THREE.Color("#f5d45e"), // Buttercup gold
    new THREE.Color("#ee8c7b"), // Coral poppy
    new THREE.Color("#9ecdf5"), // Sky bluebell
    new THREE.Color("#f6bfd1"), // Soft pink blossom
  ];

  let placedFlowers = 0;
  attempts = 0;
  while (placedFlowers < flowerCount && attempts < 2000) {
    attempts++;
    const th = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * (getIslandOutlineRadius(th) - 0.9);
    const fx = Math.cos(th) * rad;
    const fz = Math.sin(th) * rad;
    if (getDistanceToStream(fx, fz).dist < 1.25) continue;
    if (Math.hypot(fx - LAYOUT.springCenter.x, fz - LAYOUT.springCenter.z) < 2.15) continue;
    if (Math.hypot(fx - LAYOUT.sanctuaryCenter.x, fz - LAYOUT.sanctuaryCenter.z) < 2.9) continue;
    if (Math.hypot(fx - LAYOUT.observatoryCenter.x, fz - LAYOUT.observatoryCenter.z) < 2.5) continue;

    const fy = getIslandSurfaceHeight(fx, fz) + 0.14 + rng() * 0.08;
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(rng(), rng(), rng());
    const sc = 0.65 + rng() * 0.65;
    dummy.scale.set(sc, sc * 0.6, sc);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(placedFlowers, dummy.matrix);
    flowerInst.setColorAt(placedFlowers, flowerPalette[placedFlowers % flowerPalette.length]);
    placedFlowers++;
  }
  flowerInst.count = placedFlowers;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  mainFlora.add(flowerInst);

  return {
    mainFlora,
    watchstoneFlora,
    swayLanterns,
    hangingVines,
    grassMaterial,
    lanternEmissiveMat,
    lanternHalos,
    update: (t: number, nightFactor: number, pulseBoost: number) => {
      grassMaterial.uniforms.uTime.value = t;
      grassMaterial.uniforms.uNightFactor.value = nightFactor;

      swayLanterns.forEach((p) => {
        const ph = p.userData.phase as number;
        p.rotation.z = Math.sin(t * 1.45 + ph) * 0.085;
        p.rotation.x = Math.cos(t * 1.1 + ph) * 0.06;
      });

      hangingVines.forEach((v) => {
        const ph = v.userData.phase as number;
        v.rotation.z = Math.sin(t * 1.2 + ph) * 0.055;
        v.rotation.x = Math.cos(t * 0.95 + ph) * 0.04;
      });

      lanternEmissiveMat.emissiveIntensity =
        lerp(1.15, 2.35, nightFactor) + Math.sin(t * 3.0) * 0.12 + pulseBoost * 1.2;

      const haloOp = lerp(0.32, 0.85, nightFactor) + pulseBoost * 0.2;
      lanternHalos.forEach((h) => {
        (h.material as THREE.SpriteMaterial).opacity = haloOp;
        const sc = lerp(1.25, 2.05, nightFactor) + Math.sin(t * 2.6) * 0.1;
        h.scale.set(sc, sc, 1);
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
