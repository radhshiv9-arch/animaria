# Milestone A-01 Implementation Plan: Core Stabilization & Memory Remediation

**Milestone:** A-01  
**Phase:** Phase A1 — Baseline & Core Stabilization  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Implementation Plan  
**Target Branch:** `feature/a01-core-stabilization`  
**Prerequisite:** Milestone A-00 Foundation & Audit Completion

---

## 1. Objective & Scope

Milestone **A-01** resolves the critical and high-priority technical debt identified during the A-00 Foundation Audit. The primary objectives are:
1. Complete elimination of all GPU memory leaks in `src/scene/terrain.ts` (P1).
2. Implementation of robust WebGL context loss and restoration lifecycle handling (P2).
3. Elimination of per-frame garbage collection allocations in the 60 FPS animation loop (P2).
4. Safe toolchain upgrade to remediate security advisory GHSA-p4f5-76q4-ffq7 (P2).
5. Clean detachment of global DOM event listeners upon scene disposal (P3).
6. Manifest alignment: update project name to `animaria` and version to `0.1.0` (P3).

---

## 2. Work Packages for Milestone A-01

### A01-WP1: GPU Memory Leak Remediation (`src/scene/terrain.ts`)
- **Problem:** `buildSmallIslet` creates `topGeo` and `botGeo` without registering in `disposables`. `createCrystalSpire` creates `cGeo` without registering in `disposables`.
- **Implementation:**
  - Register `topGeo` and `botGeo` in `disposables.push(topGeo, botGeo)`.
  - Register `cGeo` in `disposables.push(cGeo)`.
- **Success Criteria:** Chrome Memory DevTools / Spector.js confirms 0 geometry leaks across 10 consecutive mount/unmount cycles.

### A01-WP2: WebGL Context Loss & Restoration Lifecycle
- **Problem:** Unhandled WebGL context loss causes permanent application freeze on driver reset or sleep/wake.
- **Implementation:**
  - Attach `webglcontextlost` listener on `renderer.domElement` invoking `event.preventDefault()` and pausing the render loop.
  - Attach `webglcontextrestored` listener triggering procedural rig recreation.
- **Success Criteria:** Simulating context loss via `gl.getExtension('WEBGL_lose_context').loseContext()` gracefully recovers scene rendering upon restoration.

### A01-WP3: Render Loop GC Optimization
- **Problem:** Calling `sunDir.clone()` and `new THREE.Vector3()` in `updateBeacons()` generates over 25,000 object allocations per minute at 60 FPS.
- **Implementation:**
  - Declare pre-allocated scratch variables on `AnimariaScene`: `private readonly _tempWorldPos = new THREE.Vector3()`, `private readonly _tempSunDir = new THREE.Vector3()`.
  - Replace `.clone()` and `new Vector3()` with `.copy()` into scratch instances.
- **Success Criteria:** Chrome DevTools Performance allocation timeline confirms zero Vector3 GC spikes during continuous rendering.

### A01-WP4: Event Listener Scope & Cleanup
- **Problem:** `window.addEventListener("keydown")` intercepts Spacebar globally without input element filtering and is never removed in `dispose()`.
- **Implementation:**
  - Bind keydown listener to a private class method and unbind via `window.removeEventListener("keydown", this.boundKeyHandler)` in `dispose()`.
  - Check `e.target` against interactive HTML elements (`INPUT`, `TEXTAREA`, `BUTTON`, `SELECT`) before handling hotkeys.
- **Success Criteria:** Disposing of `AnimariaScene` leaves 0 lingering event listeners on `window`.

### A01-WP5: Security Update & Manifest Alignment
- **Problem:** Advisory GHSA-p4f5-76q4-ffq7 in `vite@7.3.7`; `package.json` retains template name `react-vite-tailwind`.
- **Implementation:**
  - Update `vite` dependency to `^7.3.8`.
  - Update `package.json` name to `animaria` and version to `0.1.0`.
  - Verify `npm audit` reports 0 vulnerabilities and `npm run build` generates identical single-file artifact.
- **Success Criteria:** Clean `npm audit` with 0 vulnerabilities; successful production build.