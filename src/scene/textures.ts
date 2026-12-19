import * as THREE from "three";
import { createRng, fbm2D, valueNoise2D } from "./math";

export interface ProceduralTextures {
  rockMap: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  flagstoneMap: THREE.CanvasTexture;
  flagstoneBump: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  woodPlankMap: THREE.CanvasTexture;
  woodPlankBump: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  petalSprite: THREE.CanvasTexture;
  cloudPuff: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  rx: number,
  ry: number,
  isColor: boolean
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(): ProceduralTextures {
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // 1. Stratified rock diffuse + bump
  const [rc, rctx] = makeCanvas(512, 512);
  const [rbc, rbctx] = makeCanvas(512, 512);
  const rImg = rctx.createImageData(512, 512);
  const rbImg = rbctx.createImageData(512, 512);
  for (let y = 0; y < 512; y++) {
    const v = y / 512;
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const warp = fbm2D(u * 6.0, v * 4.0, 3) * 0.14;
      const strata = Math.sin((v + warp) * Math.PI * 16.0) * 0.5 + 0.5;
      const strataFine = Math.sin((v + warp * 0.5) * Math.PI * 44.0) * 0.5 + 0.5;
      const grain = fbm2D(u * 18.0 + 4.0, v * 18.0 - 2.0, 3) * 0.5 + 0.5;
      const crack = Math.max(0, 1 - Math.abs(valueNoise2D(u * 20.0 + warp * 12, v * 12.0)) * 9.0);

      // Subtle neutral warm stone albedo so vertex colors drive macro palette richly
      const lum = 0.62 + strata * 0.22 + strataFine * 0.08 + (grain - 0.5) * 0.2 - crack * 0.32;
      const r = Math.min(255, Math.max(0, lum * 246));
      const g = Math.min(255, Math.max(0, lum * 238));
      const b = Math.min(255, Math.max(0, lum * 224));

      const i = (y * 512 + x) * 4;
      rImg.data[i] = r;
      rImg.data[i + 1] = g;
      rImg.data[i + 2] = b;
      rImg.data[i + 3] = 255;

      const bh = Math.min(
        255,
        Math.max(0, (strata * 0.48 + strataFine * 0.18 + grain * 0.34 - crack * 0.5) * 255)
      );
      rbImg.data[i] = bh;
      rbImg.data[i + 1] = bh;
      rbImg.data[i + 2] = bh;
      rbImg.data[i + 3] = 255;
    }
  }
  rctx.putImageData(rImg, 0, 0);
  rbctx.putImageData(rbImg, 0, 0);
  const rockMap = track(configureRepeat(new THREE.CanvasTexture(rc), 2.5, 2.5, true));
  const rockBump = track(configureRepeat(new THREE.CanvasTexture(rbc), 2.5, 2.5, false));

  // 2. Painterly meadow grass + bump
  const [gc, gctx] = makeCanvas(512, 512);
  const [gbc, gbctx] = makeCanvas(512, 512);
  const rngG = createRng(2025);
  gctx.fillStyle = "#c8d6ab";
  gctx.fillRect(0, 0, 512, 512);
  gbctx.fillStyle = "#808080";
  gbctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = rngG() * 512;
    const y = rngG() * 512;
    const rad = 2 + rngG() * 14;
    const shade = rngG();
    gctx.fillStyle =
      shade < 0.3
        ? "rgba(155, 190, 120, 0.24)"
        : shade < 0.7
        ? "rgba(210, 224, 155, 0.22)"
        : "rgba(128, 168, 112, 0.20)";
    gctx.beginPath();
    gctx.arc(x, y, rad, 0, Math.PI * 2);
    gctx.fill();

    const bv = Math.floor(90 + rngG() * 110);
    gbctx.fillStyle = `rgba(${bv},${bv},${bv},0.3)`;
    gbctx.beginPath();
    gbctx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    gbctx.fill();
  }
  // Fine painted blade ticks
  for (let i = 0; i < 2400; i++) {
    const x = rngG() * 512;
    const y = rngG() * 512;
    const len = 3 + rngG() * 6;
    const ang = -Math.PI * 0.5 + (rngG() - 0.5) * 0.9;
    gctx.strokeStyle = rngG() > 0.45 ? "rgba(232,240,185,0.28)" : "rgba(96,132,82,0.28)";
    gctx.lineWidth = 1.2;
    gctx.beginPath();
    gctx.moveTo(x, y);
    gctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    gctx.stroke();
  }
  const grassMap = track(configureRepeat(new THREE.CanvasTexture(gc), 3, 3, true));
  const grassBump = track(configureRepeat(new THREE.CanvasTexture(gbc), 3, 3, false));

  // 3. Ancient bark diffuse + bump
  const [bc, bctx] = makeCanvas(256, 512);
  const [bbc, bbctx] = makeCanvas(256, 512);
  const bImg = bctx.createImageData(256, 512);
  const bbImg = bbctx.createImageData(256, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 256; x++) {
      const u = x / 256;
      const v = y / 512;
      const furrow = Math.sin(u * Math.PI * 20 + fbm2D(u * 4, v * 10, 3) * 3.8);
      const ridge = furrow * 0.5 + 0.5;
      const detail = fbm2D(u * 24, v * 12, 3) * 0.5 + 0.5;
      const moss = Math.max(0, fbm2D(u * 7 + 5, v * 5 - 3, 2) - 0.28);
      const lum = 0.28 + ridge * 0.42 + detail * 0.22;

      const i = (y * 256 + x) * 4;
      bImg.data[i] = Math.min(255, lum * 138 - moss * 25);
      bImg.data[i + 1] = Math.min(255, lum * 112 + moss * 68);
      bImg.data[i + 2] = Math.min(255, lum * 90 - moss * 12);
      bImg.data[i + 3] = 255;

      const bv = Math.min(255, Math.max(0, (ridge * 0.72 + detail * 0.28) * 255));
      bbImg.data[i] = bv;
      bbImg.data[i + 1] = bv;
      bbImg.data[i + 2] = bv;
      bbImg.data[i + 3] = 255;
    }
  }
  bctx.putImageData(bImg, 0, 0);
  bbctx.putImageData(bbImg, 0, 0);
  const barkMap = track(configureRepeat(new THREE.CanvasTexture(bc), 2, 2, true));
  const barkBump = track(configureRepeat(new THREE.CanvasTexture(bbc), 2, 2, false));

  // 4. Sandstone flagstones with mossy mortar
  const [fc, fctx] = makeCanvas(512, 512);
  const [fbc, fbctx] = makeCanvas(512, 512);
  const rngF = createRng(771);
  fctx.fillStyle = "#5c6e4b"; // Mossy mortar base
  fctx.fillRect(0, 0, 512, 512);
  fbctx.fillStyle = "#2b2b2b";
  fbctx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const rowH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const cols = 4;
    const colW = 512 / cols;
    const offset = (row % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const px = col * colW + offset + 5;
      const py = row * rowH + 5;
      const pw = colW - 10;
      const ph = rowH - 10;
      const shade = 0.85 + rngF() * 0.22;
      const rr = Math.floor(216 * shade);
      const gg = Math.floor(206 * shade);
      const bb = Math.floor(184 * shade);
      fctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      fctx.beginPath();
      fctx.roundRect(px, py, pw, ph, 10);
      fctx.fill();

      // Subtle bevel highlight
      fctx.strokeStyle = "rgba(255,250,235,0.28)";
      fctx.lineWidth = 2;
      fctx.stroke();

      // Stone speckle
      for (let s = 0; s < 24; s++) {
        fctx.fillStyle = rngF() > 0.5 ? "rgba(130,118,98,0.16)" : "rgba(248,242,226,0.18)";
        fctx.beginPath();
        fctx.arc(px + rngF() * pw, py + rngF() * ph, 2 + rngF() * 6, 0, Math.PI * 2);
        fctx.fill();
      }

      const bv = Math.floor(185 + rngF() * 55);
      fbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      fbctx.beginPath();
      fbctx.roundRect(px + 2, py + 2, pw - 4, ph - 4, 8);
      fbctx.fill();
    }
  }
  const flagstoneMap = track(configureRepeat(new THREE.CanvasTexture(fc), 2, 2, true));
  const flagstoneBump = track(configureRepeat(new THREE.CanvasTexture(fbc), 2, 2, false));

  // 5. Terracotta scalloped roof tiles
  const [tc, tctx] = makeCanvas(256, 256);
  const [tbc, tbctx] = makeCanvas(256, 256);
  const rngT = createRng(912);
  tctx.fillStyle = "#8a422d";
  tctx.fillRect(0, 0, 256, 256);
  tbctx.fillStyle = "#404040";
  tbctx.fillRect(0, 0, 256, 256);
  const tileRows = 8;
  const tileCols = 8;
  const tw = 256 / tileCols;
  const th = 256 / tileRows;
  for (let r = 0; r <= tileRows; r++) {
    const off = (r % 2) * (tw * 0.5);
    for (let c = -1; c <= tileCols; c++) {
      const cx = c * tw + off + tw * 0.5;
      const cy = r * th;
      const vary = 0.85 + rngT() * 0.3;
      const grad = tctx.createLinearGradient(cx, cy - th * 0.5, cx, cy + th * 0.5);
      grad.addColorStop(
        0,
        `rgb(${Math.min(255, Math.floor(204 * vary))}, ${Math.min(
          255,
          Math.floor(106 * vary)
        )}, ${Math.floor(72 * vary)})`
      );
      grad.addColorStop(
        1,
        `rgb(${Math.floor(148 * vary)}, ${Math.floor(66 * vary)}, ${Math.floor(46 * vary)})`
      );
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.arc(cx, cy, tw * 0.54, 0, Math.PI, false);
      tctx.lineTo(cx - tw * 0.54, cy - th * 0.72);
      tctx.lineTo(cx + tw * 0.54, cy - th * 0.72);
      tctx.closePath();
      tctx.fill();

      const bg = tbctx.createLinearGradient(cx, cy - th * 0.5, cx, cy + th * 0.5);
      bg.addColorStop(0, "#d8d8d8");
      bg.addColorStop(1, "#727272");
      tbctx.fillStyle = bg;
      tbctx.beginPath();
      tbctx.arc(cx, cy, tw * 0.5, 0, Math.PI, false);
      tbctx.lineTo(cx - tw * 0.5, cy - th * 0.65);
      tbctx.lineTo(cx + tw * 0.5, cy - th * 0.65);
      tbctx.closePath();
      tbctx.fill();
    }
  }
  const roofTileMap = track(configureRepeat(new THREE.CanvasTexture(tc), 3, 2, true));
  const roofTileBump = track(configureRepeat(new THREE.CanvasTexture(tbc), 3, 2, false));

  // 6. Weathered cedar wood planks
  const [wc, wctx] = makeCanvas(256, 256);
  const [wbc, wbctx] = makeCanvas(256, 256);
  const rngW = createRng(334);
  wctx.fillStyle = "#5a3d29";
  wctx.fillRect(0, 0, 256, 256);
  wbctx.fillStyle = "#303030";
  wbctx.fillRect(0, 0, 256, 256);
  const plankCount = 6;
  const ph = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * ph + 2;
    const tone = 0.85 + rngW() * 0.25;
    wctx.fillStyle = `rgb(${Math.floor(156 * tone)}, ${Math.floor(114 * tone)}, ${Math.floor(
      76 * tone
    )})`;
    wctx.fillRect(0, py, 256, ph - 4);
    for (let g = 0; g < 16; g++) {
      wctx.strokeStyle = rngW() > 0.5 ? "rgba(92,62,38,0.22)" : "rgba(210,172,126,0.16)";
      wctx.lineWidth = 1 + rngW();
      const gy = py + rngW() * (ph - 4);
      wctx.beginPath();
      wctx.moveTo(0, gy);
      wctx.bezierCurveTo(85, gy + (rngW() - 0.5) * 4, 170, gy + (rngW() - 0.5) * 4, 256, gy);
      wctx.stroke();
    }
    const bv = Math.floor(165 + rngW() * 55);
    wbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    wbctx.fillRect(0, py + 1, 256, ph - 6);
  }
  const woodPlankMap = track(configureRepeat(new THREE.CanvasTexture(wc), 1, 1, true));
  const woodPlankBump = track(configureRepeat(new THREE.CanvasTexture(wbc), 1, 1, false));

  // 7. Water caustic/ripple flow texture (grayscale height used inside shader)
  const [wtc, wtctx] = makeCanvas(256, 256);
  const wtImg = wtctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = x / 256;
      const v = y / 256;
      // Seamless periodic trig waves for artifact-free scrolling
      const w1 = Math.sin(u * Math.PI * 4 + Math.cos(v * Math.PI * 6) * 0.8);
      const w2 = Math.cos(v * Math.PI * 8 + Math.sin(u * Math.PI * 4) * 1.1);
      const w3 = Math.sin((u + v) * Math.PI * 6);
      const w4 = Math.cos((u * 2 - v * 3) * Math.PI * 4);
      const foam = Math.pow((w1 * 0.3 + w2 * 0.35 + w3 * 0.2 + w4 * 0.15) * 0.5 + 0.5, 2.2);
      const val = Math.min(255, Math.max(0, Math.floor(foam * 255)));
      const i = (y * 256 + x) * 4;
      wtImg.data[i] = val;
      wtImg.data[i + 1] = val;
      wtImg.data[i + 2] = val;
      wtImg.data[i + 3] = 255;
    }
  }
  wtctx.putImageData(wtImg, 0, 0);
  const waterNormalMap = track(configureRepeat(new THREE.CanvasTexture(wtc), 1, 1, false));

  // 8. Soft radial glow sprite
  const [glc, glctx] = makeCanvas(128, 128);
  const glGrad = glctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glGrad.addColorStop(0.0, "rgba(255,255,255,1.0)");
  glGrad.addColorStop(0.22, "rgba(255,252,240,0.72)");
  glGrad.addColorStop(0.55, "rgba(255,244,216,0.20)");
  glGrad.addColorStop(1.0, "rgba(255,240,200,0.0)");
  glctx.fillStyle = glGrad;
  glctx.fillRect(0, 0, 128, 128);
  const glowSprite = track(new THREE.CanvasTexture(glc));
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 9. Blossom petal sprite
  const [ptc, ptctx] = makeCanvas(64, 64);
  ptctx.translate(32, 32);
  const pGrad = ptctx.createRadialGradient(0, -6, 2, 0, 4, 24);
  pGrad.addColorStop(0, "rgba(255,255,255,0.98)");
  pGrad.addColorStop(0.7, "rgba(255,220,230,0.92)");
  pGrad.addColorStop(1, "rgba(255,190,208,0.0)");
  ptctx.fillStyle = pGrad;
  ptctx.beginPath();
  ptctx.moveTo(0, -22);
  ptctx.bezierCurveTo(18, -14, 16, 16, 0, 22);
  ptctx.bezierCurveTo(-16, 16, -18, -14, 0, -22);
  ptctx.fill();
  const petalSprite = track(new THREE.CanvasTexture(ptc));
  petalSprite.colorSpace = THREE.SRGBColorSpace;

  // 10. Soft cloud / waterfall mist puff
  const [clc, clctx] = makeCanvas(128, 128);
  const cGrad = clctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  cGrad.addColorStop(0, "rgba(255,255,255,0.95)");
  cGrad.addColorStop(0.45, "rgba(255,255,255,0.52)");
  cGrad.addColorStop(0.78, "rgba(248,252,255,0.14)");
  cGrad.addColorStop(1, "rgba(240,248,255,0.0)");
  clctx.fillStyle = cGrad;
  clctx.fillRect(0, 0, 128, 128);
  const cloudPuff = track(new THREE.CanvasTexture(clc));
  cloudPuff.colorSpace = THREE.SRGBColorSpace;

  return {
    rockMap,
    rockBump,
    grassMap,
    grassBump,
    barkMap,
    barkBump,
    flagstoneMap,
    flagstoneBump,
    roofTileMap,
    roofTileBump,
    woodPlankMap,
    woodPlankBump,
    waterNormalMap,
    glowSprite,
    petalSprite,
    cloudPuff,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
