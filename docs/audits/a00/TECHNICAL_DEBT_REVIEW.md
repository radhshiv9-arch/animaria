# A-00: Technical Debt Review and Classification

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Baseline  
**Feature Branch:** `audit/a00-foundation-and-audit`

---

## 1. Executive Summary

This technical debt review catalogs, prioritizes, and classifies all known liabilities identified during Milestone A-00. Each item is classified by priority (P1–P4), architectural component, performance impact, and remediation milestone.

---

## 2. Technical Debt Matrix

| ID | Priority | Category | Component | Description | Target Milestone |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DEBT-01` | P1 - Critical | Memory Leak | `src/scene/terrain.ts` | 26 `BufferGeometry` instances leaked per mount (satellite islets & crystal spires). | A-01 |
| `DEBT-02` | P2 - High | Stability | `src/scene/animariaScene.ts` | Missing `webglcontextlost` and `webglcontextrestored` lifecycle handlers. | A-01 |
| `DEBT-03` | P2 - High | Performance | `src/scene/animariaScene.ts` | Per-frame `Vector3` allocations in animation loop causing GC churn. | A-01 |
| `DEBT-04` | P2 - High | Security | `package.json` / `node_modules` | Vulnerability `GHSA-p4f5-76q4-ffq7` in `vite@7.3.7` dev server. | A-01 |
| `DEBT-05` | P3 - Medium | Memory / DOM | `src/scene/animariaScene.ts` | Global `keydown` listener on `window` not removed on scene dispose. | A-01 |
| `DEBT-06` | P3 - Medium | Performance | `src/scene/animariaScene.ts` | Duplicate raycast candidate mesh registration in `hitMeshes`. | A-01 |
| `DEBT-07` | P3 - Medium | Compliance | `index.html` | `user-scalable=no` viewport tag blocks accessibility zoom. | A-01 |
| `DEBT-08` | P3 - Medium | Packaging | `package.json` | Project manifest `name` retains template default `react-vite-tailwind`. | A-01 |
| `DEBT-09` | P3 - Medium | Architecture | `index.html` | Google Fonts loaded via external CDN in a single-file bundle architecture. | A-02 |
| `DEBT-10` | P4 - Low | Code Cleanup | `src/scene/architecture.ts` | Unused variable warnings and magic numbers in roof astrolabe rig. | A-02 |

---

## 3. Remediation Roadmap for Milestone A-01

* **`DEBT-01` (Terrain Geometries):**
  * Push `topGeo` and `botGeo` directly to `disposables` in `buildSmallIslet`.
  * Push `cGeo` to `disposables` in `createCrystalSpire`.
  * **Verification:** Retest with memory profiler to verify `0` geometry leaks across 10 mount/unmount cycles.
* **`DEBT-02` (WebGL Context Loss):**
  * Attach canvas `webglcontextlost` handler calling `event.preventDefault()` and canceling animation frame.
  * Attach `webglcontextrestored` handler rebuilding scene rigs.
* **`DEBT-03` (Render Loop Garbage Collection):**
  * Cache static helper vectors (`_tempSunDir = new THREE.Vector3()`, `_tempWorldPos = new THREE.Vector3()`).
  * Reuse scratch vectors instead of calling `.clone()` or `new THREE.Vector3()` in the 60 FPS loop.
* **`DEBT-04` (Vite Advisory):**
  * Upgrade `vite` dependency to `>= 7.3.8`, ensuring `npm audit` reports `0` vulnerabilities.
* **`DEBT-05` (Event Listener Cleanup):**
  * Store bound keydown handler reference and call `window.removeEventListener("keydown", this.boundKeyHandler)` in `dispose()`.
  * Add target inspection (`if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;`).