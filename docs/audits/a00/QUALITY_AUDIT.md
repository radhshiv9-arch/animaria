# A-00: Code Quality and Performance Audit

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Baseline  
**Feature Branch:** `audit/a00-foundation-and-audit`

---

## 1. Executive Summary

This document details the findings of Work Package A00-WP4: Code Quality, Memory Lifecycle, and Performance Audit for **Animaria — The Living Sanctuary**. The codebase demonstrates strong procedural modeling design and deterministic mathematics, but harbors specific GPU memory leaks, per-frame garbage collection allocations, and event listener oversights that must be remediated prior to milestone A-01 feature expansion.

---

## 2. WebGL & GPU Resource Lifecycle Audit

### 2.1 The Disposables Pattern

Animaria implements an imperative disposal pattern where each scene rig factory (`createTerrain`, `createWater`, `createAtmosphere`, `createArchitecture`, `createFlora`, `createProceduralTextures`) returns a rig object with a `dispose()` method. When React unmounts `AnimariaViewport`, `AnimariaScene.dispose()` is invoked, traversing and calling each sub-system's `dispose()` function.

### 2.2 Verified GPU Memory Leaks (P1 - Critical)

Our static inspection and AST scan verified that **26 WebGL geometries are allocated without being registered in `disposables`** in `src/scene/terrain.ts`:

1. **Small Satellite Islet Geometries (`src/scene/terrain.ts:600-610`):**

   ```typescript
   // In buildSmallIslet():
   const topGeo = new THREE.CylinderGeometry(radius, radius * 0.88, 0.45, 12);
   const botGeo = new THREE.ConeGeometry(radius * 0.92, depth, 12);

```

* Neither `topGeo` nor `botGeo` is pushed to `disposables`.
* 3 satellite islets (Lantern, Watchstone, Crystal) × 2 geometries = 6 leaked `BufferGeometry` instances.

2. **Underbelly Crystal Spires (`src/scene/terrain.ts:705-725`):**
```typescript
// In createCrystalSpire():
const cGeo = new THREE.CylinderGeometry(0.02, radius, height, 6);

```


* `cGeo` is not pushed to `disposables`.
* 20 crystal spires × 1 geometry = 20 leaked `CylinderGeometry` instances.



* **Total GPU Resource Leak:** 26 geometries per mount.
* **Impact under React 19 StrictMode:** Because `main.tsx` wraps `App` in `<StrictMode>`, React mounts, unmounts, and remounts components on initial load in development mode. Consequently, 52 `BufferGeometry` instances leak into VRAM immediately upon opening the application.

### 2.3 WebGL Context Loss Handling (P2 - High)

* Neither `webglcontextlost` nor `webglcontextrestored` event listeners are registered on the canvas or `window` in `src/scene/animariaScene.ts`.
* If the GPU experiences power throttling, sleep/wake, or driver preemption, WebGL context is permanently dropped with an unhandled runtime freeze.

---

## 3. Runtime Performance & Garbage Collection Audit

### 3.1 Per-Frame Allocations in Animation Loop (P2 - High)

In `src/scene/animariaScene.ts`, the render loop runs at 60 FPS:

```typescript
// Line 392:
this.dirLight.position.copy(sunDir.clone().multiplyScalar(36));

```

* Calling `.clone()` on `sunDir` every frame generates 60 unneeded `THREE.Vector3` allocations per second.

In `updateBeacons()`, line 351:

```typescript
const worldPos = new THREE.Vector3();
b.ring.getWorldPosition(worldPos);

```

* Allocating `new THREE.Vector3()` inside a 6-item loop per frame generates 360 `Vector3` allocations per second.
* **Total Churn:** Over 25,000 vector allocations per minute causing periodic Garbage Collection (GC) pauses on low-power devices.

### 3.2 Duplicate Raycast Traversal Targets (P3 - Medium)

In `initBeacons()` and `initInteraction()` (`src/scene/animariaScene.ts`):

* Landmark beacon meshes are added directly to `this.hitMeshes`.
* Later, `this.islandPivot.traverse()` traverses the entire scene graph and adds meshes again if tagged with `userData.landmarkId`.
* As a result, landmark hit targets are raycast twice per pointer event, wasting CPU cycles.

---

## 4. DOM & Event Handling Quality Audit

### 4.1 Unscoped Global Keyboard Listeners (P3 - Medium)

In `src/scene/animariaScene.ts:167-175`:

```typescript
window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") {
    this.resetCamera();
  } else if (e.code === "Space") {
    e.preventDefault();
    this.toggleAutoRotate();
  }
});

```

* `e.preventDefault()` on Spacebar intercepts keyboard scrolling on any focused element.
* The handler does not check if `e.target` is an input, textarea, or button, which will break user inputs in future modals or HUD forms.
* The event listener on `window` is not removed during `dispose()`, creating a detached DOM reference leak holding `AnimariaScene` in memory.

### 4.2 Mobile Viewport Accessibility (P3 - Medium)

`index.html` specifies:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />

```

* Disabling pinch-to-zoom violates WCAG 2.1 Success Criterion 1.4.4 (Resize Text).

### 4.3 External Runtime Font Dependencies (P3 - Medium)

`index.html` loads Google Fonts via external CDN links:

```html
<link href="[https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap](https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap)" rel="stylesheet" />

```

* Despite `vite-plugin-singlefile` generating a single standalone HTML file, rendering without internet access causes fallback font layout shifts.