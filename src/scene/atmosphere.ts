import * as THREE from "three";
import { createRng, lerp } from "./math";
import type { ProceduralTextures } from "./textures";

export interface TimePalette {
  zenith: THREE.Color;
  horizon: THREE.Color;
  nadir: THREE.Color;
  fog: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  cloudTint: THREE.Color;
  exposure: number;
  nightFactor: number;
  starOpacity: number;
}

export const TIME_PALETTES: Record<"dawn" | "noon" | "golden" | "night", TimePalette> = {
  dawn: {
    zenith: new THREE.Color("#4869a6"),
    horizon: new THREE.Color("#f5c2b8"),
    nadir: new THREE.Color("#8d99be"),
    fog: new THREE.Color("#ecc0ba"),
    sunColor: new THREE.Color("#ffd0b0"),
    sunDir: new THREE.Vector3(24, 13, 18).normalize(),
    sunIntensity: 2.35,
    hemiSky: new THREE.Color("#a8c0e8"),
    hemiGround: new THREE.Color("#b5917a"),
    hemiIntensity: 1.05,
    rimColor: new THREE.Color("#79a9d8"),
    rimIntensity: 0.72,
    cloudTint: new THREE.Color("#fce1dc"),
    exposure: 1.08,
    nightFactor: 0.25,
    starOpacity: 0.16,
  },
  noon: {
    zenith: new THREE.Color("#3c84cc"),
    horizon: new THREE.Color("#d0ecfc"),
    nadir: new THREE.Color("#8cc0e2"),
    fog: new THREE.Color("#cce7f7"),
    sunColor: new THREE.Color("#fff9ea"),
    sunDir: new THREE.Vector3(18, 28, 20).normalize(),
    sunIntensity: 2.75,
    hemiSky: new THREE.Color("#bce0fa"),
    hemiGround: new THREE.Color("#8a9b6f"),
    hemiIntensity: 1.15,
    rimColor: new THREE.Color("#7ec4e8"),
    rimIntensity: 0.65,
    cloudTint: new THREE.Color("#ffffff"),
    exposure: 1.05,
    nightFactor: 0.0,
    starOpacity: 0.0,
  },
  golden: {
    zenith: new THREE.Color("#3b5f96"),
    horizon: new THREE.Color("#f7c88d"),
    nadir: new THREE.Color("#7e86a8"),
    fog: new THREE.Color("#eec89a"),
    sunColor: new THREE.Color("#ffd391"),
    sunDir: new THREE.Vector3(26, 15.5, 16).normalize(),
    sunIntensity: 2.95,
    hemiSky: new THREE.Color("#a2c2e8"),
    hemiGround: new THREE.Color("#a67c56"),
    hemiIntensity: 1.08,
    rimColor: new THREE.Color("#69a6d6"),
    rimIntensity: 0.85,
    cloudTint: new THREE.Color("#ffebd0"),
    exposure: 1.08,
    nightFactor: 0.12,
    starOpacity: 0.06,
  },
  night: {
    zenith: new THREE.Color("#0c1830"),
    horizon: new THREE.Color("#263b5e"),
    nadir: new THREE.Color("#101b33"),
    fog: new THREE.Color("#1f304f"),
    sunColor: new THREE.Color("#b8d4ff"),
    sunDir: new THREE.Vector3(-22, 18, -14).normalize(),
    sunIntensity: 1.45,
    hemiSky: new THREE.Color("#3d5a8a"),
    hemiGround: new THREE.Color("#1d3d42"),
    hemiIntensity: 0.82,
    rimColor: new THREE.Color("#4cd9cf"),
    rimIntensity: 0.95,
    cloudTint: new THREE.Color("#48628a"),
    exposure: 1.12,
    nightFactor: 1.0,
    starOpacity: 0.95,
  },
};

export interface AtmosphereRig {
  skyMesh: THREE.Mesh;
  stars: THREE.Points;
  cloudsGroup: THREE.Group;
  birds: {
    root: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    orbitRadiusX: number;
    orbitRadiusZ: number;
    baseY: number;
    speed: number;
    phase: number;
    flapSpeed: number;
  }[];
  wisps: {
    sprite: THREE.Sprite;
    origin: THREE.Vector3;
    speed: number;
    phase: number;
    radius: number;
  }[];
  petals: THREE.Points;
  underSpores: THREE.Points;
  cloudMat: THREE.MeshStandardMaterial;
  skyUniforms: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uNadir: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uNightFactor: { value: number };
  };
  triggerBurst: (origin: THREE.Vector3, colorHex?: string) => void;
  update: (t: number, dt: number, nightFactor: number, starOpacity: number) => void;
  dispose: () => void;
}

/** Build a sculpted billowy stylized cloud cluster */
function createCloudCluster(seed: number, mat: THREE.Material, disposables: { dispose: () => void }[]): THREE.Group {
  const g = new THREE.Group();
  const rng = createRng(Math.floor(seed * 31));
  const puffCount = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < puffCount; i++) {
    const rad = 1.6 + rng() * 1.9;
    const geo = new THREE.IcosahedronGeometry(rad, 1);
    geo.scale(1.35 + rng() * 0.45, 0.52 + rng() * 0.22, 1.0 + rng() * 0.3);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(
      (i - (puffCount - 1) * 0.5) * 2.1 + (rng() - 0.5) * 0.8,
      (rng() - 0.35) * 0.75,
      (rng() - 0.5) * 1.3
    );
    g.add(m);
    disposables.push(geo);
  }
  return g;
}

export function createAtmosphere(textures: ProceduralTextures): AtmosphereRig {
  const disposables: { dispose: () => void }[] = [];
  const rng = createRng(7123);

  // 1. Custom Gradient Sky Dome Shader
  const skyUniforms = {
    uZenith: { value: TIME_PALETTES.golden.zenith.clone() },
    uHorizon: { value: TIME_PALETTES.golden.horizon.clone() },
    uNadir: { value: TIME_PALETTES.golden.nadir.clone() },
    uSunDir: { value: TIME_PALETTES.golden.sunDir.clone() },
    uSunColor: { value: TIME_PALETTES.golden.sunColor.clone() },
    uNightFactor: { value: TIME_PALETTES.golden.nightFactor },
  };

  const skyGeo = new THREE.SphereGeometry(180, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uNadir;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.62))
          : mix(uHorizon, uNadir, pow(clamp(-h, 0.0, 1.0), 0.58));

        // Atmospheric scattering glow & crisp Sun/Moon disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 9.0) * mix(0.45, 0.22, uNightFactor);
        col += mix(uSunColor, vec3(1.0), 0.6) * smoothstep(0.9965, 0.9988, sunAmt) * mix(1.4, 0.95, uNightFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  disposables.push(skyGeo, skyMat);

  // 2. Twinkling Starfield (visible at Dawn/Dusk & bright at Starlight)
  const starCount = 480;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const th = rng() * Math.PI * 2;
    const phi = Math.acos(lerp(-0.1, 0.98, rng()));
    const r = 148;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    size: 2.1,
    color: new THREE.Color("#f0f5ff"),
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  disposables.push(starGeo, starMat);

  // 3. Orbiting Stylized Volumetric Cloud Ring
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: TIME_PALETTES.golden.cloudTint.clone(),
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });
  disposables.push(cloudMat);

  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const isBelow = i % 3 === 0;
    const dist = isBelow ? 22 + rng() * 34 : 44 + rng() * 36;
    const y = isBelow ? -19 - rng() * 14 : -10 + rng() * 24;
    const cl = createCloudCluster(i + 1, cloudMat, disposables);
    cl.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    cl.rotation.y = -ang + Math.PI * 0.5;
    const sc = isBelow ? 1.15 + rng() * 0.9 : 1.35 + rng() * 1.15;
    cl.scale.setScalar(sc);
    cloudsGroup.add(cl);
  }

  // 4. Flock of Articulated Sky Birds (9 gliding birds)
  const birds: AtmosphereRig["birds"] = [];
  const birdMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#faf4e8"),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0.14,
        0.55, 0.04, -0.05,
        0, 0, -0.22,
      ],
      3
    )
  );
  wingGeo.computeVertexNormals();
  const bodyGeo = new THREE.ConeGeometry(0.06, 0.42, 5);
  bodyGeo.rotateX(Math.PI * 0.5);
  disposables.push(birdMat, wingGeo, bodyGeo);

  for (let i = 0; i < 9; i++) {
    const root = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, birdMat);
    root.add(body);

    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    leftWing.scale.x = -1;
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    root.add(leftWing, rightWing);

    const sc = 0.85 + rng() * 0.5;
    root.scale.setScalar(sc);

    birds.push({
      root,
      leftWing,
      rightWing,
      orbitRadiusX: 11.5 + rng() * 9.5,
      orbitRadiusZ: 9.5 + rng() * 8.5,
      baseY: 5.5 + rng() * 6.8,
      speed: 0.24 + rng() * 0.16,
      phase: (i / 9) * Math.PI * 2 + rng() * 0.4,
      flapSpeed: 5.5 + rng() * 2.5,
    });
  }

  // 5. Luminous Meadow Butterflies / Spirit Wisps (14 fluttering sprites)
  const wisps: AtmosphereRig["wisps"] = [];
  const wispColors = ["#ffe58c", "#ffbfd4", "#9ef5ff", "#fff6c9"];
  for (let i = 0; i < 14; i++) {
    const wm = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: new THREE.Color(wispColors[i % wispColors.length]),
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(wm);
    const origin = new THREE.Vector3(
      (rng() - 0.5) * 14,
      1.8 + rng() * 3.8,
      (rng() - 0.5) * 11
    );
    sp.position.copy(origin);
    sp.scale.setScalar(0.38 + rng() * 0.28);
    wisps.push({
      sprite: sp,
      origin,
      speed: 0.6 + rng() * 0.8,
      phase: rng() * Math.PI * 2,
      radius: 0.6 + rng() * 1.4,
    });
    disposables.push(wm);
  }

  // 6. Drifting Blossom Petals (90 petals gently crossing island breeze)
  const petalCount = 90;
  const petalPos = new Float32Array(petalCount * 3);
  const petalVel: { x: number; y: number; z: number; phase: number }[] = [];
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = (rng() - 0.5) * 32;
    petalPos[i * 3 + 1] = -2 + rng() * 15;
    petalPos[i * 3 + 2] = (rng() - 0.5) * 26;
    petalVel.push({
      x: 0.8 + rng() * 0.65,
      y: -0.42 - rng() * 0.35,
      z: (rng() - 0.5) * 0.45,
      phase: rng() * Math.PI * 2,
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPos, 3));
  const petalMat = new THREE.PointsMaterial({
    map: textures.petalSprite,
    size: 0.34,
    color: new THREE.Color("#ffdce6"),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const petals = new THREE.Points(petalGeo, petalMat);
  disposables.push(petalGeo, petalMat);

  // 7. Rising Luminous Under-Island Spirit Spores (65 turquoise-amber motes)
  const sporeCount = 65;
  const sporePos = new Float32Array(sporeCount * 3);
  const sporeSeed: { speed: number; phase: number; baseR: number; ang: number }[] = [];
  for (let i = 0; i < sporeCount; i++) {
    const ang = rng() * Math.PI * 2;
    const baseR = 1.2 + rng() * 8.2;
    const y = -11.5 + rng() * 11.5;
    sporePos[i * 3] = Math.cos(ang) * baseR;
    sporePos[i * 3 + 1] = y;
    sporePos[i * 3 + 2] = Math.sin(ang) * baseR;
    sporeSeed.push({
      speed: 0.65 + rng() * 0.75,
      phase: rng() * Math.PI * 2,
      baseR,
      ang,
    });
  }
  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute("position", new THREE.BufferAttribute(sporePos, 3));
  const sporeMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    size: 0.42,
    color: new THREE.Color("#73fff0"),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const underSpores = new THREE.Points(sporeGeo, sporeMat);
  disposables.push(sporeGeo, sporeMat);

  // 8. Interactive Sparkle Burst Pool
  const burstCount = 36;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVels = Array.from({ length: burstCount }, () => new THREE.Vector3());
  let burstLife = 0;
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    size: 0.62,
    color: new THREE.Color("#ffe7a3"),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  disposables.push(burstGeo, burstMat);

  const triggerBurst = (origin: THREE.Vector3, colorHex = "#ffe7a3") => {
    burstMat.color.set(colorHex);
    burstLife = 1.0;
    const attr = burstGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < burstCount; i++) {
      attr.setXYZ(i, origin.x, origin.y, origin.z);
      const th = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 2.0 + Math.random() * 4.5;
      burstVels[i].set(
        Math.sin(phi) * Math.cos(th) * spd,
        Math.cos(phi) * spd * 0.8 + 1.2,
        Math.sin(phi) * Math.sin(th) * spd
      );
    }
    attr.needsUpdate = true;
  };

  // Expose burstPoints conveniently through cloudsGroup parent? Better: attach to caller scene via burstPoints getter or add to cloudsGroup? Keep separate? No, let's attach burstPoints to skyMesh? No, skyMesh doesn't move; attach burstPoints onto cloudsGroup? No, cloudsGroup rotates! Better: attach burstPoints onto return rig by adding it to an exported array or group inside `cloudsGroup`? Wait—let's keep `cloudsGroup` strictly for rotating clouds, and simply expose a `particlesGroup` or put burst inside `petals` parent. We'll just expose it on `petals` as a child so zero API churn! Wait: cleanest is to attach `burstPoints` as a child of `underSpores`.
  underSpores.add(burstPoints);

  return {
    skyMesh,
    stars,
    cloudsGroup,
    birds,
    wisps,
    petals,
    underSpores,
    cloudMat,
    skyUniforms,
    triggerBurst,
    update: (t: number, dt: number, nightFactor: number, starOpacity: number) => {
      // Twinkling stars fading in dynamically at twilight/night
      starMat.opacity = starOpacity * (0.85 + Math.sin(t * 2.2) * 0.15);
      stars.rotation.y += dt * 0.008;

      // Panoramic slow cloud ring orbit
      cloudsGroup.rotation.y += dt * 0.018;

      // Sky birds gliding with smooth banking & flapping wings
      birds.forEach((b) => {
        const a = t * b.speed + b.phase;
        const x = Math.cos(a) * b.orbitRadiusX;
        const z = Math.sin(a) * b.orbitRadiusZ;
        const y = b.baseY + Math.sin(a * 2.0 + b.phase) * 0.95;

        const nextA = a + 0.06;
        const nx = Math.cos(nextA) * b.orbitRadiusX;
        const nz = Math.sin(nextA) * b.orbitRadiusZ;
        const ny = b.baseY + Math.sin(nextA * 2.0 + b.phase) * 0.95;

        b.root.position.set(x, y, z);
        b.root.lookAt(nx, ny, nz);
        b.root.rotateZ(0.28); // Subtle graceful turn bank

        const flap = Math.sin(t * b.flapSpeed + b.phase * 3.0) * 0.58;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      });

      // Glowing wisps / butterflies drifting organically
      wisps.forEach((w) => {
        const tt = t * w.speed + w.phase;
        w.sprite.position.set(
          w.origin.x + Math.cos(tt * 0.8) * w.radius,
          w.origin.y + Math.sin(tt * 1.4) * 0.55,
          w.origin.z + Math.sin(tt * 0.65) * w.radius
        );
        const op = lerp(0.45, 0.95, nightFactor) * (0.65 + Math.sin(tt * 4.5) * 0.35);
        (w.sprite.material as THREE.SpriteMaterial).opacity = op;
      });

      // Falling drifting blossom petals
      const pAttr = petalGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < petalCount; i++) {
        const v = petalVel[i];
        let x = pAttr.getX(i) + (v.x + Math.sin(t * 1.2 + v.phase) * 0.35) * dt;
        let y = pAttr.getY(i) + v.y * dt;
        let z = pAttr.getZ(i) + (v.z + Math.cos(t * 0.9 + v.phase) * 0.25) * dt;
        if (x > 16 || y < -5) {
          x = -16 + rng() * 12;
          y = 10 + rng() * 5;
          z = (rng() - 0.5) * 24;
        }
        pAttr.setXYZ(i, x, y, z);
      }
      pAttr.needsUpdate = true;
      petalMat.opacity = lerp(0.82, 0.35, nightFactor);

      // Rising under-island spirit spores
      const sAttr = sporeGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sporeCount; i++) {
        const s = sporeSeed[i];
        let y = sAttr.getY(i) + s.speed * dt;
        const driftA = s.ang + t * 0.14;
        const x = Math.cos(driftA) * s.baseR;
        const z = Math.sin(driftA) * s.baseR;
        if (y > 2.2) y = -11.5 - rng() * 2.0;
        sAttr.setXYZ(i, x, y, z);
      }
      sAttr.needsUpdate = true;
      sporeMat.opacity = lerp(0.45, 0.92, nightFactor);

      // Update sparkle burst if active
      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - dt * 1.15);
        const bAttr = burstGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < burstCount; i++) {
          bAttr.setXYZ(
            i,
            bAttr.getX(i) + burstVels[i].x * dt,
            bAttr.getY(i) + burstVels[i].y * dt,
            bAttr.getZ(i) + burstVels[i].z * dt
          );
          burstVels[i].multiplyScalar(0.94);
        }
        bAttr.needsUpdate = true;
        burstMat.opacity = burstLife;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
