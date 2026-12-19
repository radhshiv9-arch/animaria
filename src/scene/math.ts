export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic Mulberry32 PRNG */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz) * 2 - 1;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise2D(x * frequency, z * frequency);
    norm += amplitude;
    frequency *= 2.04;
    amplitude *= 0.5;
  }
  return value / norm;
}

/** Organic outer contour radius of the main island for polar angle theta */
export function getIslandOutlineRadius(theta: number): number {
  // Slightly wider E-W, gentle cove on SE for waterfall, projecting spur at E for bridge
  let r = 10.2;
  r += Math.sin(theta * 2 + 0.4) * 1.15;
  r += Math.cos(theta * 3 - 0.6) * 0.92;
  r += Math.sin(theta * 5 + 1.1) * 0.42;
  r += Math.cos(theta * 7 - 0.3) * 0.24;

  // Bridge headland on East (theta near 0)
  const eastDiff = Math.atan2(Math.sin(theta), Math.cos(theta));
  r += Math.exp(-eastDiff * eastDiff * 5.2) * 1.15;

  // Slight West ridge bulge (theta near PI)
  const westDiff = Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI));
  r += Math.exp(-westDiff * westDiff * 3.8) * 1.2;

  return r;
}

/** Key landmark anchors (XZ positions) */
export const LAYOUT = {
  sanctuaryCenter: { x: -0.2, z: -2.1 },
  observatoryCenter: { x: -5.8, z: -0.6 },
  springCenter: { x: 2.35, z: -0.6 },
  shrineCenter: { x: -3.9, z: 5.05 },
  bridgeStart: { x: 12.1, z: 0.38 },
  bridgeEnd: { x: 17.25, z: 0.88 },
  lanternIslet: { x: 20.1, z: 1.05, y: 0.15, radius: 3.55 },
  watchstoneIslet: { x: -14.8, z: -9.8, y: 4.5, radius: 3.15 },
  crystalIslet: { x: -11.8, z: 8.2, y: -3.1, radius: 2.35 },
  underCoreCenter: { x: 0, y: -6.1, z: 0 },
};

/** Stream centerline sampled from t = 0 (spring center) to t = 1 (waterfall lip) */
export function getStreamCenter(t: number): { x: number; z: number; width: number } {
  const p0 = { x: 2.35, z: -0.35 };
  const p1 = { x: 3.7, z: 2.2 };
  const p2 = { x: 2.75, z: 5.8 };
  const p3 = { x: 3.35, z: 9.25 };

  const inv = 1 - t;
  const x =
    inv * inv * inv * p0.x +
    3 * inv * inv * t * p1.x +
    3 * inv * t * t * p2.x +
    t * t * t * p3.x;
  const z =
    inv * inv * inv * p0.z +
    3 * inv * inv * t * p1.z +
    3 * inv * t * t * p2.z +
    t * t * t * p3.z;

  const width = lerp(1.25, 0.95, t) + Math.sin(t * Math.PI) * 0.18;
  return { x, z, width };
}

/** Precomputed samples for fast closest-point-to-stream distance */
const STREAM_SAMPLES: { x: number; z: number; width: number; t: number }[] = [];
for (let i = 0; i <= 36; i++) {
  const t = i / 36;
  const pt = getStreamCenter(t);
  STREAM_SAMPLES.push({ ...pt, t });
}

export function getDistanceToStream(x: number, z: number): {
  dist: number;
  width: number;
  t: number;
} {
  let minD2 = Infinity;
  let bestWidth = 1.0;
  let bestT = 0;
  for (let i = 0; i < STREAM_SAMPLES.length; i++) {
    const s = STREAM_SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) {
      minD2 = d2;
      bestWidth = s.width;
      bestT = s.t;
    }
  }
  return { dist: Math.sqrt(minD2), width: bestWidth, t: bestT };
}

/** Shared exact surface height for the main floating island */
export function getIslandSurfaceHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const outlineR = getIslandOutlineRadius(theta);
  const normR = r / Math.max(outlineR, 0.001);

  // Rolling lush meadow base
  let h = 0.85 + fbm2D(x * 0.14 + 3.1, z * 0.14 - 1.7, 3) * 0.55;
  h += valueNoise2D(x * 0.35, z * 0.35) * 0.14;

  // Sanctuary Crown Plateau (Heartwood tree mound)
  const dSanct = Math.hypot(
    (x - LAYOUT.sanctuaryCenter.x) * 0.94,
    (z - LAYOUT.sanctuaryCenter.z) * 1.04
  );
  const sanctMask = 1 - smoothstep(2.5, 5.9, dSanct);
  h = lerp(h, 2.38 + fbm2D(x * 0.25, z * 0.25, 2) * 0.08, sanctMask);

  // Flatten top center of dais precisely for stonework
  const daisFlat = 1 - smoothstep(1.9, 3.0, dSanct);
  h = lerp(h, 2.48, daisFlat);

  // Observatory West Ridge Terrace
  const dObs = Math.hypot(
    (x - LAYOUT.observatoryCenter.x) * 0.96,
    (z - LAYOUT.observatoryCenter.z) * 1.0
  );
  const obsMask = 1 - smoothstep(2.1, 4.4, dObs);
  h = lerp(h, 1.88, obsMask);

  // Whispering Shrine South-West alcove terrace
  const dShrine = Math.hypot(x - LAYOUT.shrineCenter.x, z - LAYOUT.shrineCenter.z);
  const shrineMask = 1 - smoothstep(1.9, 3.6, dShrine);
  h = lerp(h, 1.02, shrineMask);

  // East Bridge Landing flat pad
  const dBridge = Math.hypot(x - (LAYOUT.bridgeStart.x - 0.5), z - LAYOUT.bridgeStart.z);
  const bridgeMask = 1 - smoothstep(1.4, 3.4, dBridge);
  h = lerp(h, 1.05, bridgeMask);

  // Gentle slope downward toward the outer cliff rim
  const rimDrop = smoothstep(0.76, 1.04, normR) * 0.62;
  h -= rimDrop;

  // Spring basin depression
  const dSpring = Math.hypot(
    (x - LAYOUT.springCenter.x) * 0.85,
    (z - LAYOUT.springCenter.z) * 1.05
  );
  const springCarve = (1 - smoothstep(0.75, 2.1, dSpring)) * 0.92;
  h -= springCarve;

  // Carve winding stream bed toward waterfall lip
  const stream = getDistanceToStream(x, z);
  const streamMask = 1 - smoothstep(stream.width * 0.35, stream.width * 1.25, stream.dist);
  const streamBedHeight = lerp(0.58, 0.36, stream.t);
  h = lerp(h, Math.min(h, streamBedHeight), streamMask * smoothstep(0.0, 0.08, stream.t));

  // Waterfall spillway notch at cliff lip
  if (z > 6.5) {
    const lipNotch = 1 - smoothstep(0.4, 1.85, Math.abs(x - 3.3));
    h = lerp(h, Math.min(h, 0.42), lipNotch * smoothstep(6.5, 8.8, z));
  }

  return h;
}

/** Exact water surface level along the spring & stream */
export const WATER_SPRING_LEVEL = 0.96;

export function getWaterHeightAt(t: number): number {
  return lerp(WATER_SPRING_LEVEL, 0.66, smoothstep(0.08, 0.96, t));
}

/** Depth beneath y=0 for main island rocky underbelly (negative values) */
export function getIslandBottomDepth(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const outlineR = getIslandOutlineRadius(theta);
  const normR = clamp(r / Math.max(outlineR, 0.001), 0, 1.2);

  // Sculpted dramatic inverted rock crags with a hollow vaulted cavern underneath center!
  const edgeTaper = Math.pow(Math.max(0, 1 - normR * normR * 0.94), 0.72);

  // Ring of thick descending root/stone spires at mid radius (r ~ 4.2 to 7.8)
  const spireRing = Math.exp(-Math.pow((normR - 0.56) / 0.24, 2));
  const spireLobes =
    0.55 +
    0.45 * Math.sin(theta * 5 + 0.5) * Math.cos(theta * 2 - 0.3) +
    0.35 * fbm2D(x * 0.36 + 7.2, z * 0.36 - 4.1, 3);

  // Hollowed cathedral vault directly beneath center (so orbiting under reveals glowing crystal core!)
  const cavernVault = 1 - smoothstep(0.0, 0.5, normR);

  // Sedimentary stepped cliff overhang shelves
  const strataSteps = Math.sin(normR * 13.0 + fbm2D(x * 0.2, z * 0.2, 2) * 1.4) * 0.38;

  let depth = -1.6 - edgeTaper * 5.6;
  depth -= spireRing * (2.8 + spireLobes * 3.9);
  depth += cavernVault * 4.05; // Raise the middle ceiling into a dramatic open dome vault
  depth += fbm2D(x * 0.28, z * 0.28, 3) * 1.6;
  depth += strataSteps * (1 - cavernVault * 0.7);

  // Slightly deeper rock anchor directly beneath the Sanctuary Crown & Observatory for balanced weight
  const dObs = Math.hypot(x - LAYOUT.observatoryCenter.x, z - LAYOUT.observatoryCenter.z);
  depth -= (1 - smoothstep(0.5, 4.2, dObs)) * 1.9;

  // Taper cleanly to the outer cliff edge lip
  if (normR > 0.85) {
    const lipT = smoothstep(0.85, 1.0, normR);
    depth = lerp(depth, -0.85 + valueNoise2D(x * 0.9, z * 0.9) * 0.25, lipT);
  }

  return depth;
}

/** Smooth heightfield for the Lantern Islet (connected via bridge) */
export function getLanternIsletTop(lx: number, lz: number): number {
  const r = Math.hypot(lx, lz);
  const normR = r / LAYOUT.lanternIslet.radius;
  let h = 0.82 - smoothstep(0.65, 1.0, normR) * 0.42;
  h += fbm2D(lx * 0.45 + 11, lz * 0.45 - 5, 2) * 0.16;
  // Subtle level terrace for shrine lantern & blossom tree
  const flatMask = 1 - smoothstep(0.8, 2.0, r);
  return lerp(h, 0.92, flatMask);
}
