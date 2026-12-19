import * as THREE from "three";
import {
  getIslandSurfaceHeight,
  getLanternIsletTop,
  getStreamCenter,
  LAYOUT,
  lerp,
} from "./math";
import type { ProceduralTextures } from "./textures";

export interface ArchitectureRig {
  group: THREE.Group;
  windmillHub: THREE.Group;
  astrolabeRings: THREE.Mesh[];
  runeMonoliths: THREE.Mesh[];
  windowMat: THREE.MeshStandardMaterial;
  runeMat: THREE.MeshStandardMaterial;
  bridgeLanternMat: THREE.MeshStandardMaterial;
  towerLight: THREE.PointLight;
  update: (t: number, dt: number, nightFactor: number, pulseBoost: number) => void;
  dispose: () => void;
}

export function createArchitecture(textures: ProceduralTextures): ArchitectureRig {
  const disposables: { dispose: () => void }[] = [];
  const group = new THREE.Group();

  // Shared PBR Materials
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.flagstoneMap,
    bumpMap: textures.flagstoneBump,
    bumpScale: 0.16,
    color: new THREE.Color("#ded5c2"),
    roughness: 0.84,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ede5d4"),
    bumpMap: textures.rockBump,
    bumpScale: 0.05,
    roughness: 0.82,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    bumpMap: textures.roofTileBump,
    bumpScale: 0.2,
    roughness: 0.72,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlankMap,
    bumpMap: textures.woodPlankBump,
    bumpScale: 0.14,
    color: new THREE.Color("#b38862"),
    roughness: 0.82,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5a3e29"),
    roughness: 0.88,
  });

  const sailClothMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f5ecd8"),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#d4ab5f"),
    roughness: 0.3,
    metalness: 0.84,
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#a8895c"),
    roughness: 0.94,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffe5a3"),
    emissive: new THREE.Color("#ffaf42"),
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const bridgeLanternMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffebd1"),
    emissive: new THREE.Color("#ffae52"),
    emissiveIntensity: 1.2,
    roughness: 0.38,
  });

  const runeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#73e4ff"),
    emissive: new THREE.Color("#29b8e8"),
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  disposables.push(
    stoneMat,
    plasterMat,
    roofMat,
    woodMat,
    darkWoodMat,
    sailClothMat,
    brassMat,
    ropeMat,
    windowMat,
    bridgeLanternMat,
    runeMat
  );

  // Helper for placing grounded flagstone pavers
  const paverGeo = new THREE.CylinderGeometry(0.45, 0.52, 0.16, 7);
  disposables.push(paverGeo);
  const placePath = (pts: [number, number][], scale = 1.0) => {
    pts.forEach(([px, pz], idx) => {
      const m = new THREE.Mesh(paverGeo, stoneMat);
      m.position.set(px, getIslandSurfaceHeight(px, pz) - 0.01, pz);
      m.rotation.y = idx * 1.1;
      const sx = scale * (0.85 + ((idx * 37) % 10) * 0.03);
      m.scale.set(sx, 1, sx * 0.85);
      m.receiveShadow = true;
      group.add(m);
    });
  };

  // =========================================================
  // 1. SANCTUARY CROWN DAIS & STEPS
  // =========================================================
  const sx = LAYOUT.sanctuaryCenter.x;
  const sz = LAYOUT.sanctuaryCenter.z;
  const sy = getIslandSurfaceHeight(sx, sz);

  const daisGroup = new THREE.Group();
  daisGroup.position.set(sx, sy, sz);
  daisGroup.name = "sanctuary_dais";
  group.add(daisGroup);

  const daisLowerGeo = new THREE.CylinderGeometry(3.25, 3.65, 0.65, 24);
  const daisLower = new THREE.Mesh(daisLowerGeo, stoneMat);
  daisLower.position.y = -0.22;
  daisLower.receiveShadow = true;
  daisLower.castShadow = true;
  daisGroup.add(daisLower);

  const daisUpperGeo = new THREE.CylinderGeometry(2.65, 2.85, 0.34, 24);
  const daisUpper = new THREE.Mesh(daisUpperGeo, stoneMat);
  daisUpper.position.y = 0.02;
  daisUpper.receiveShadow = true;
  daisUpper.castShadow = true;
  daisGroup.add(daisUpper);
  disposables.push(daisLowerGeo, daisUpperGeo);

  // Brass inlay ring around Heartwood dais
  const inlayGeo = new THREE.TorusGeometry(2.38, 0.045, 6, 48);
  const inlay = new THREE.Mesh(inlayGeo, brassMat);
  inlay.rotation.x = Math.PI * 0.5;
  inlay.position.y = 0.2;
  daisGroup.add(inlay);
  disposables.push(inlayGeo);

  // 4 Carved low stone lantern bollards around dais perimeter
  const bollardGeo = new THREE.BoxGeometry(0.32, 0.72, 0.32);
  const bOrbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  disposables.push(bollardGeo, bOrbGeo);
  [0.5, 2.1, 3.8, 5.2].forEach((ang) => {
    const bx = Math.cos(ang) * 2.92;
    const bz = Math.sin(ang) * 2.92;
    const pillar = new THREE.Mesh(bollardGeo, stoneMat);
    pillar.position.set(bx, 0.28, bz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    daisGroup.add(pillar);

    const orb = new THREE.Mesh(bOrbGeo, bridgeLanternMat);
    orb.position.set(bx, 0.72, bz);
    daisGroup.add(orb);
  });

  // Grand stone steps descending southward toward the meadow
  const stepGeo = new THREE.BoxGeometry(1.75, 0.22, 0.52);
  disposables.push(stepGeo);
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(stepGeo, stoneMat);
    step.position.set(0.1, -0.05 - i * 0.19, 3.0 + i * 0.48);
    step.scale.x = lerp(1.0, 1.24, i / 3);
    step.castShadow = true;
    step.receiveShadow = true;
    daisGroup.add(step);
  }

  // =========================================================
  // 2. SUNSTONE OBSERVATORY & WINDMILL SPIRE
  // =========================================================
  const ox = LAYOUT.observatoryCenter.x;
  const oz = LAYOUT.observatoryCenter.z;
  const oy = getIslandSurfaceHeight(ox, oz);

  const obsGroup = new THREE.Group();
  obsGroup.position.set(ox, oy, oz);
  obsGroup.rotation.y = 0.55; // Faces gently front-left/south-east across island
  obsGroup.name = "landmark_observatory";
  obsGroup.userData = { landmarkId: "observatory" };
  group.add(obsGroup);

  // Solid stone foundation deeply anchored into the ridge
  const baseGeo = new THREE.CylinderGeometry(1.88, 2.28, 1.9, 10);
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.position.y = -0.1;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  baseMesh.userData = { landmarkId: "observatory" };
  obsGroup.add(baseMesh);

  // Tapered main plastered tower body
  const towerGeo = new THREE.CylinderGeometry(1.28, 1.66, 3.65, 10);
  const towerMesh = new THREE.Mesh(towerGeo, plasterMat);
  towerMesh.position.y = 2.48;
  towerMesh.castShadow = true;
  towerMesh.receiveShadow = true;
  towerMesh.userData = { landmarkId: "observatory" };
  obsGroup.add(towerMesh);

  // Timber structural framing rings + vertical timber ribs
  const bandGeo = new THREE.TorusGeometry(1.52, 0.085, 6, 20);
  const band1 = new THREE.Mesh(bandGeo, darkWoodMat);
  band1.rotation.x = Math.PI * 0.5;
  band1.position.y = 1.9;
  obsGroup.add(band1);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.095, 6, 20), darkWoodMat);
  band2.rotation.x = Math.PI * 0.5;
  band2.position.y = 3.95;
  obsGroup.add(band2);
  disposables.push(baseGeo, towerGeo, bandGeo, band2.geometry);

  // Arched wooden doorway facing toward Sanctuary path
  const doorGeo = new THREE.BoxGeometry(0.76, 1.25, 0.25);
  const door = new THREE.Mesh(doorGeo, darkWoodMat);
  door.position.set(1.42, 1.4, 0.65);
  door.rotation.y = Math.atan2(1.42, 0.65);
  door.castShadow = true;
  obsGroup.add(door);
  disposables.push(doorGeo);

  // Warm arched glowing windows around upper tower
  const winFrameGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10);
  winFrameGeo.rotateX(Math.PI * 0.5);
  const winPaneGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
  winPaneGeo.rotateX(Math.PI * 0.5);
  disposables.push(winFrameGeo, winPaneGeo);

  for (let i = 0; i < 4; i++) {
    const wa = i * (Math.PI * 0.5) + 0.35;
    const wg = new THREE.Group();
    wg.position.set(Math.cos(wa) * 1.38, 3.05, Math.sin(wa) * 1.38);
    wg.rotation.y = -wa + Math.PI * 0.5;
    const frame = new THREE.Mesh(winFrameGeo, darkWoodMat);
    const pane = new THREE.Mesh(winPaneGeo, windowMat);
    pane.userData = { landmarkId: "observatory" };
    wg.add(frame, pane);
    obsGroup.add(wg);
  }

  // Projecting wrap-around timber balcony on lower tower (clear below windmill hub sweep)
  const balGeo = new THREE.CylinderGeometry(1.68, 1.56, 0.16, 16);
  const bal = new THREE.Mesh(balGeo, woodMat);
  bal.position.y = 1.92;
  bal.castShadow = true;
  bal.receiveShadow = true;
  obsGroup.add(bal);
  const railGeo = new THREE.TorusGeometry(1.62, 0.045, 6, 28);
  const rail = new THREE.Mesh(railGeo, darkWoodMat);
  rail.rotation.x = Math.PI * 0.5;
  rail.position.y = 2.42;
  obsGroup.add(rail);
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.52, 5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(postGeo, darkWoodMat);
    p.position.set(Math.cos(a) * 1.62, 2.18, Math.sin(a) * 1.62);
    obsGroup.add(p);
  }
  disposables.push(balGeo, railGeo, postGeo);

  // Scalloped terracotta conical roof
  const roofGeo = new THREE.ConeGeometry(2.05, 2.45, 14);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 5.35;
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData = { landmarkId: "observatory" };
  obsGroup.add(roof);
  disposables.push(roofGeo);

  // Rotating brass armillary / astrolabe spire atop roof peak
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.y = 6.95;
  obsGroup.add(astrolabeGroup);
  const spireGeo = new THREE.CylinderGeometry(0.04, 0.07, 1.35, 6);
  const spire = new THREE.Mesh(spireGeo, brassMat);
  spire.position.y = -0.35;
  astrolabeGroup.add(spire);
  const astrolabeRings: THREE.Mesh[] = [];
  [0.44, 0.58].forEach((rr, idx) => {
    const rg = new THREE.TorusGeometry(rr, 0.032, 6, 28);
    const rm = new THREE.Mesh(rg, brassMat);
    rm.rotation.set(idx * 0.85, idx * 1.1, 0);
    astrolabeGroup.add(rm);
    astrolabeRings.push(rm);
    disposables.push(rg);
  });
  const orbCenter = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), windowMat);
  astrolabeGroup.add(orbCenter);
  disposables.push(spireGeo, orbCenter.geometry);

  // Wooden shaft collar protruding forward clearly past the balcony radius (z = 1.92 > 1.68)
  const shaftMountGeo = new THREE.CylinderGeometry(0.26, 0.34, 0.9, 8);
  shaftMountGeo.rotateX(Math.PI * 0.5);
  const shaftMount = new THREE.Mesh(shaftMountGeo, darkWoodMat);
  shaftMount.position.set(0, 4.02, 1.48);
  shaftMount.castShadow = true;
  obsGroup.add(shaftMount);
  disposables.push(shaftMountGeo);

  // Wooden Windmill Sails hub proudly clear of balcony and ground
  const windmillHub = new THREE.Group();
  windmillHub.position.set(0, 4.02, 1.92);
  obsGroup.add(windmillHub);

  const hubCapGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.5, 8);
  hubCapGeo.rotateX(Math.PI * 0.5);
  const hubCap = new THREE.Mesh(hubCapGeo, darkWoodMat);
  hubCap.castShadow = true;
  windmillHub.add(hubCap);

  const sparGeo = new THREE.BoxGeometry(0.1, 2.75, 0.085);
  sparGeo.translate(0, 1.375, 0);
  const sailGeo = new THREE.PlaneGeometry(0.76, 2.08);
  sailGeo.translate(0.42, 1.68, 0.05);
  disposables.push(hubCapGeo, sparGeo, sailGeo);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2 + 0.35;
    const spar = new THREE.Mesh(sparGeo, darkWoodMat);
    spar.castShadow = true;
    arm.add(spar);

    const cloth = new THREE.Mesh(sailGeo, sailClothMat);
    cloth.rotation.y = 0.24; // Slight aerodynamic pitch!
    cloth.castShadow = true;
    arm.add(cloth);
    windmillHub.add(arm);
  }

  // Warm interior glow point light for dusk/night
  const towerLight = new THREE.PointLight("#ffad4d", 6, 11, 1.8);
  towerLight.position.set(0, 3.2, 2.1);
  obsGroup.add(towerLight);

  // =========================================================
  // 3. EAST GATE, CATENARY SUSPENSION BRIDGE & LANTERN ISLET SHRINE
  // =========================================================
  const bs = new THREE.Vector3(
    LAYOUT.bridgeStart.x,
    getIslandSurfaceHeight(LAYOUT.bridgeStart.x, LAYOUT.bridgeStart.z) + 0.12,
    LAYOUT.bridgeStart.z
  );
  const be = new THREE.Vector3(
    LAYOUT.bridgeEnd.x,
    LAYOUT.lanternIslet.y +
      getLanternIsletTop(
        LAYOUT.bridgeEnd.x - LAYOUT.lanternIslet.x,
        LAYOUT.bridgeEnd.z - LAYOUT.lanternIslet.z
      ) +
      0.1,
    LAYOUT.bridgeEnd.z
  );

  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = "landmark_bridge";
  group.add(bridgeGroup);

  const bridgeDir = new THREE.Vector3().subVectors(be, bs).normalize();
  const bridgeSide = new THREE.Vector3(-bridgeDir.z, 0, bridgeDir.x).normalize();
  const halfW = 0.72;

  // Torii-inspired carved stone entry gate on main island bridge head
  const buildGate = (pos: THREE.Vector3, isMain: boolean) => {
    const gg = new THREE.Group();
    gg.position.copy(pos);
    gg.rotation.y = -Math.atan2(bridgeDir.z, bridgeDir.x) + Math.PI * 0.5;
    const h = isMain ? 2.85 : 1.75;
    const postG = new THREE.CylinderGeometry(isMain ? 0.18 : 0.14, isMain ? 0.24 : 0.18, h, 8);
    [-halfW - 0.18, halfW + 0.18].forEach((sideX) => {
      const p = new THREE.Mesh(postG, stoneMat);
      p.position.set(sideX, h * 0.45 - 0.25, 0);
      p.castShadow = true;
      p.receiveShadow = true;
      p.userData = { landmarkId: "bridge" };
      gg.add(p);
    });
    if (isMain) {
      const lintelGeo = new THREE.BoxGeometry((halfW + 0.65) * 2.2, 0.28, 0.42);
      const lintel = new THREE.Mesh(lintelGeo, stoneMat);
      lintel.position.y = h - 0.35;
      lintel.castShadow = true;
      gg.add(lintel);

      const capGeo = new THREE.BoxGeometry((halfW + 0.85) * 2.25, 0.16, 0.56);
      const cap = new THREE.Mesh(capGeo, darkWoodMat);
      cap.position.y = h - 0.12;
      cap.castShadow = true;
      gg.add(cap);
      disposables.push(lintelGeo, capGeo);

      // Pair of glowing paper lanterns hung under gate lintel
      const lg = new THREE.SphereGeometry(0.16, 10, 10);
      lg.scale(0.85, 1.25, 0.85);
      [-halfW - 0.05, halfW + 0.05].forEach((lx) => {
        const l = new THREE.Mesh(lg, bridgeLanternMat);
        l.position.set(lx, h - 0.72, 0.05);
        gg.add(l);
      });
      disposables.push(lg);
    } else {
      // Mini warm glowing globes topping far bollards
      const og = new THREE.SphereGeometry(0.12, 8, 8);
      [-halfW - 0.18, halfW + 0.18].forEach((lx) => {
        const o = new THREE.Mesh(og, bridgeLanternMat);
        o.position.set(lx, h - 0.12, 0);
        gg.add(o);
      });
      disposables.push(og);
    }
    disposables.push(postG);
    bridgeGroup.add(gg);
  };
  buildGate(bs, true);
  buildGate(be, false);

  // Graceful catenary suspension bridge planks + ropes + suspenders
  const sag = 0.68;
  const deckPoint = (t: number, sideSign: number) => {
    const p = new THREE.Vector3().lerpVectors(bs, be, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    p.addScaledVector(bridgeSide, sideSign * halfW);
    return p;
  };
  const railPoint = (t: number, sideSign: number) => {
    const p = new THREE.Vector3().lerpVectors(bs, be, t);
    p.y += lerp(1.02, 0.92, t) - Math.sin(t * Math.PI) * (sag * 0.72);
    p.addScaledVector(bridgeSide, sideSign * (halfW + 0.16));
    return p;
  };

  // Planks following catenary curve precisely
  const plankGeo = new THREE.BoxGeometry(0.24, 0.075, halfW * 2.15);
  disposables.push(plankGeo);
  const plankCount = 20;
  for (let i = 0; i <= plankCount; i++) {
    const t = i / plankCount;
    const p = new THREE.Vector3().lerpVectors(bs, be, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    const nextP = new THREE.Vector3().lerpVectors(bs, be, Math.min(1, t + 0.04));
    nextP.y -= Math.sin(Math.min(1, t + 0.04) * Math.PI) * sag;
    const slope = Math.atan2(nextP.y - p.y, Math.hypot(nextP.x - p.x, nextP.z - p.z));

    const plank = new THREE.Mesh(plankGeo, i % 3 === 0 ? darkWoodMat : woodMat);
    plank.position.copy(p);
    plank.rotation.y = -Math.atan2(bridgeDir.z, bridgeDir.x);
    plank.rotation.z = slope;
    plank.castShadow = true;
    plank.receiveShadow = true;
    plank.userData = { landmarkId: "bridge" };
    bridgeGroup.add(plank);

    // Vertical suspender cords linking handrail to deck every 2 planks
    if (i > 0 && i < plankCount && i % 2 === 0) {
      [-1, 1].forEach((sideSign) => {
        const dp = deckPoint(t, sideSign);
        const rp = railPoint(t, sideSign);
        const cordCurve = new THREE.LineCurve3(dp, rp);
        const cg = new THREE.TubeGeometry(cordCurve, 2, 0.018, 4, false);
        bridgeGroup.add(new THREE.Mesh(cg, ropeMat));
        disposables.push(cg);
      });
    }
  }

  // Twin carrier cables & handrail ropes
  [-1, 1].forEach((sideSign) => {
    const deckPts = Array.from({ length: 16 }, (_, k) => deckPoint(k / 15, sideSign));
    const railPts = Array.from({ length: 16 }, (_, k) => railPoint(k / 15, sideSign));
    const dc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(deckPts), 24, 0.042, 6, false);
    const rc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.036, 6, false);
    bridgeGroup.add(new THREE.Mesh(dc, ropeMat), new THREE.Mesh(rc, ropeMat));
    disposables.push(dc, rc);
  });

  // Traditional carved stone lantern (toro) on Lantern Islet
  const shx = LAYOUT.lanternIslet.x - 0.55;
  const shz = LAYOUT.lanternIslet.z + 0.95;
  const shy =
    LAYOUT.lanternIslet.y +
    getLanternIsletTop(shx - LAYOUT.lanternIslet.x, shz - LAYOUT.lanternIslet.z);
  const toro = new THREE.Group();
  toro.position.set(shx, shy - 0.05, shz);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.25, 6), stoneMat);
  const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.65, 6), stoneMat);
  tStem.position.y = 0.42;
  const tLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), bridgeLanternMat);
  tLight.position.y = 0.88;
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.34, 6), stoneMat);
  tRoof.position.y = 1.18;
  tBase.castShadow = tStem.castShadow = tRoof.castShadow = true;
  toro.add(tBase, tStem, tLight, tRoof);
  group.add(toro);
  disposables.push(tBase.geometry, tStem.geometry, tLight.geometry, tRoof.geometry);

  // =========================================================
  // 4. WHISPERING SHRINE CRESCENT ARCH & LEVITATING RUNE MONOLITHS
  // =========================================================
  const wrx = LAYOUT.shrineCenter.x;
  const wrz = LAYOUT.shrineCenter.z;
  const wry = getIslandSurfaceHeight(wrx, wrz);
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(wrx, wry, wrz);
  shrineGroup.rotation.y = 0.45;
  shrineGroup.name = "landmark_shrine";
  group.add(shrineGroup);

  const sPlinthGeo = new THREE.CylinderGeometry(1.75, 1.98, 0.28, 16);
  const sPlinth = new THREE.Mesh(sPlinthGeo, stoneMat);
  sPlinth.position.y = -0.02;
  sPlinth.receiveShadow = true;
  shrineGroup.add(sPlinth);

  const cArchGeo = new THREE.TorusGeometry(1.55, 0.24, 8, 28, Math.PI);
  const cArch = new THREE.Mesh(cArchGeo, stoneMat);
  cArch.position.y = 0.12;
  cArch.castShadow = true;
  cArch.receiveShadow = true;
  cArch.userData = { landmarkId: "shrine" };
  shrineGroup.add(cArch);
  disposables.push(sPlinthGeo, cArchGeo);

  // 3 Floating carved rune monoliths hovering gently inside/beside the arch
  const runeMonoliths: THREE.Mesh[] = [];
  const monoGeo = new THREE.OctahedronGeometry(0.28, 0);
  monoGeo.scale(0.65, 1.95, 0.42);
  disposables.push(monoGeo);
  [
    [-0.65, 1.15, 0.25],
    [0.0, 1.52, -0.15],
    [0.68, 1.08, 0.28],
  ].forEach(([mx, my, mz], idx) => {
    const mono = new THREE.Mesh(monoGeo, runeMat);
    mono.position.set(mx, my, mz);
    mono.userData = { baseY: my, phase: idx * 1.9, landmarkId: "shrine" };
    mono.castShadow = true;
    shrineGroup.add(mono);
    runeMonoliths.push(mono);
  });

  // =========================================================
  // 5. STEPPING-STONE PATHWAYS & ARCHED STREAM FOOTBRIDGE
  // =========================================================
  // Dais -> Observatory
  placePath(
    [
      [-1.8, 0.9],
      [-2.7, 0.65],
      [-3.55, 0.3],
      [-4.35, 0.0],
    ],
    0.92
  );
  // Dais -> Whispering Shrine
  placePath(
    [
      [-0.4, 1.9],
      [-1.1, 2.7],
      [-1.95, 3.45],
      [-2.85, 4.15],
    ],
    0.9
  );
  // Dais -> Stream Crossing -> East Bridge Gate
  placePath(
    [
      [0.6, 1.65],
      [1.45, 2.15],
      [5.05, 1.85],
      [6.2, 1.45],
      [7.35, 1.05],
      [8.55, 0.72],
      [9.75, 0.52],
      [10.95, 0.42],
    ],
    0.95
  );

  // Arched miniature timber footbridge spanning perpendicular across the winding stream around t=0.35!
  const streamCross = getStreamCenter(0.35);
  const streamNext = getStreamCenter(0.39);
  const streamAngle = Math.atan2(streamNext.x - streamCross.x, streamNext.z - streamCross.z);
  const fBridge = new THREE.Group();
  fBridge.position.set(streamCross.x, 1.08, streamCross.z);
  fBridge.rotation.y = streamAngle;
  const fArchGeo = new THREE.TorusGeometry(1.38, 0.075, 6, 18, Math.PI * 0.55);
  fArchGeo.rotateZ(Math.PI * 0.225);
  [-0.5, 0.5].forEach((fz) => {
    const beam = new THREE.Mesh(fArchGeo, darkWoodMat);
    beam.position.set(0, -0.95, fz);
    beam.castShadow = true;
    fBridge.add(beam);

    // Subtle wooden handrail arc
    const hRail = new THREE.Mesh(fArchGeo, woodMat);
    hRail.position.set(0, -0.45, fz);
    fBridge.add(hRail);
  });
  const fPlankGeo = new THREE.BoxGeometry(0.24, 0.07, 1.15);
  for (let i = -4; i <= 4; i++) {
    const f = i / 4;
    const p = new THREE.Mesh(fPlankGeo, woodMat);
    p.position.set(f * 1.1, Math.cos(f * 1.1) * 0.42 - 0.16, 0);
    p.rotation.z = -Math.sin(f * 1.1) * 0.36;
    p.receiveShadow = true;
    p.castShadow = true;
    fBridge.add(p);
  }
  group.add(fBridge);
  disposables.push(fArchGeo, fPlankGeo);

  return {
    group,
    windmillHub,
    astrolabeRings,
    runeMonoliths,
    windowMat,
    runeMat,
    bridgeLanternMat,
    towerLight,
    update: (t: number, dt: number, nightFactor: number, pulseBoost: number) => {
      // Windmill vanes turning steadily in the sky breeze
      windmillHub.rotation.z -= dt * (0.62 + Math.sin(t * 0.4) * 0.08);

      // Observatory roof brass astrolabe spinning
      astrolabeRings[0].rotation.y += dt * 0.55;
      astrolabeRings[1].rotation.x += dt * 0.42;
      astrolabeRings[1].rotation.z += dt * 0.25;

      // Floating Whispering Shrine rune monoliths hovering gently
      runeMonoliths.forEach((m) => {
        const baseY = m.userData.baseY as number;
        const ph = m.userData.phase as number;
        m.position.y = baseY + Math.sin(t * 1.65 + ph) * 0.16;
        m.rotation.y += dt * (0.5 + pulseBoost * 1.2);
      });

      // Warm glow shifts dynamically for Dusk / Night
      windowMat.emissiveIntensity = lerp(0.55, 2.2, nightFactor);
      bridgeLanternMat.emissiveIntensity = lerp(0.95, 2.15, nightFactor) + Math.sin(t * 2.5) * 0.1;
      runeMat.emissiveIntensity =
        lerp(0.7, 1.95, nightFactor) + Math.sin(t * 2.1) * 0.18 + pulseBoost * 1.5;
      towerLight.intensity = lerp(2.5, 16, nightFactor);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
