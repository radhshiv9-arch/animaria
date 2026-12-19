# Architecture Decisions Record (ADR) Index — Animaria

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Canonical Architectural Decisions  

---

## ADR-001: Retention of Vanilla Three.js Imperative Architecture Over R3F

- **Status:** Accepted
- **Context:** Consideration was given during project planning to whether the 3D scene should be migrated to React Three Fiber (R3F) or an external engine (Godot).
- **Decision:** Retain the current vanilla Three.js architecture with an imperative orchestrator (`AnimariaScene`) mounted via React `useEffect`.
- **Consequences:**
  - Positive: Eliminates React render reconciler overhead; simplifies 60 FPS animation loop control; keeps single-file bundle size minimal; preserves working procedural rig factories.
  - Negative: Requires disciplined manual memory disposal and explicit event callbacks between Three.js and React.

---

## ADR-002: Procedural Generation and Single-File Bundling

- **Status:** Accepted
- **Context:** Animaria must be lightweight, instant-loading, and capable of operating as a self-contained offline artifact.
- **Decision:** Generate all 3D geometries, textures, audio buffers, and skyboxes procedurally at runtime using mathematical noise and canvas generators. Bundle the entire application into a single inlined `dist/index.html` via `vite-plugin-singlefile`.
- **Consequences:**
  - Positive: Zero external GLTF/OBJ asset downloads; network footprint under 1 MB; deterministic visual reproducibility across all platforms.
  - Negative: Initial load requires 150-250ms of CPU compilation time for canvas textures and geometry generation.

---

## ADR-003: Memory Lifecycle & Rig Disposal Protocol

- **Status:** Accepted
- **Context:** React 19 `StrictMode` mounts and unmounts components twice in development mode. Single-page applications can experience memory leaks if WebGL buffers are not released.
- **Decision:** Mandate that all scene rig factories implement a strict `disposables: { dispose: () => void }[]` registration array and return a unified `dispose()` method.
- **Consequences:**
  - Positive: Complete GPU and CPU memory cleanup on component unmount; eliminates VRAM accumulation across re-renders.
  - Remediation Action: Remediate verified leaks in `terrain.ts` (DEBT-01) during Milestone A-01.

---

## ADR-004: Package Manager and Lockfile Integrity

- **Status:** Accepted
- **Context:** Multiple package managers (npm, pnpm) exist on developer workstations.
- **Decision:** Establish `package-lock.json` (npm format) as the authoritative lockfile. Prohibit arbitrary regeneration, lockfile switching, or unauthorized toolchain alterations.
- **Consequences:**
  - Positive: Deterministic dependency resolution across all developer and CI environments.