# Architecture Overview — Animaria: The Living Sanctuary

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Architectural Baseline  

---

## 1. High-Level System Architecture

Animaria is structured as a dual-layer hybrid architecture:

1. **Presentation & HUD Layer (Declarative React 19):** Responsible for 2D UI overlay, time-of-day controls, audio toggles, camera reset, discovery journal, and error boundary handling.
2. **Interactive 3D Engine Layer (Imperative Three.js):** Encapsulated within a standalone orchestrator class (`AnimariaScene`), responsible for WebGL rendering, scene graph hierarchy, procedural geometry generation, custom GLSL shaders, camera physics, raycasting, and Web Audio API synthesis.

```text
+-------------------------------------------------------------------------+
| Browser DOM                                                             |
+-------------------------------------------------------------------------+
            |                                             |
            v                                             v
+-----------------------+                     +-----------------------+
| React 19 Tree         |                     | Three.js Canvas       |
| (src/App.tsx)         |                     | Container             |
+-----------------------+                     | (HTMLDivElement)      |
            |                                 +-----------------------+
            | props & callbacks                           | attaches canvas
            v                                             v
+-----------------------+                     +-----------------------+
| HudOverlay.tsx        |                     | AnimariaScene         |
| (Discovery, Controls) |                     | (Engine Master Rig)   |
+-----------------------+                     +-----------------------+
                                                          |
            +-------------------+------------------+-------------------+
            |                   |                  |                   |
            v                   v                  v                   v
     +--------------+    +--------------+    +--------------+    +--------------+
     | TerrainRig   |    | WaterRig     |    |AtmosphereRig |    | FloraRig     |
     | (Procedural) |    | (GLSL Waves) |    | (Sky/Spirits)|    | (Grass/Trees)|
     +--------------+    +--------------+    +--------------+    +--------------+
            |                   |                  |                   |
            +-------------------+------------------+-------------------+
                                |
                                v
                     +------------------+
                     | ArchitectureRig  |
                     | (Sanctuary/Tower)|
                     +------------------+

```

---

## 2. The React-to-Three.js Bridge

### 2.1 Design Philosophy

Animaria deliberately avoids heavy React abstraction bridges (such as React Three Fiber) in favor of a clean, decoupled boundary:

* **Mounting:** `src/App.tsx` initializes `AnimariaScene` once inside a standard React `useEffect`, passing a DOM container ref and callback handlers.
* **Unmounting:** The `useEffect` cleanup return calls `scene.dispose()`, cleanly dismantling WebGL contexts, geometry buffers, and audio contexts.
* **State Synchronization:**
* *React -> Three.js:* Imperative API methods (`setTimeOfDay`, `setAutoRotate`, `toggleAudio`, `visitLandmark`, `resetCamera`).
* *Three.js -> React:* Event callbacks (`onInteract`, `onSelectLandmark`, `onHoverLandmark`).



---

## 3. Subsystem Modular Rig Factories

All 3D assets are procedurally manufactured at runtime using functional rig factories that receive shared procedural textures and return standard interfaces:

| Subsystem Rig | Module | Primary Responsibilities |
| --- | --- | --- |
| **`AnimariaScene`** | `src/scene/animariaScene.ts` | Master render loop, OrbitControls, lighting, raycasting, camera glide physics. |
| **`TerrainRig`** | `src/scene/terrain.ts` | Main meadow heightfield, underbelly conical crags, 3 satellite islets, floating rocks, gyro core. |
| **`WaterRig`** | `src/scene/water.ts` | Dual-frequency GLSL water shader, cliffside ballistic waterfall mesh, plunge mist sprites. |
| **`AtmosphereRig`** | `src/scene/atmosphere.ts` | Sky dome GLSL shader, 480 stars, 18 clouds, 9 birds, 14 spirit wisps, 90 blossom petals, 65 spores. |
| **`ArchitectureRig`** | `src/scene/architecture.ts` | Sanctuary dais, Sunstone observatory tower & windmill, Torii gate, rope bridge, Whispering shrine. |
| **`FloraRig`** | `src/scene/flora.ts` | Hero Heartwood tree, pines, cherry blossoms, hanging vines, 920 instanced grass blades, 210 wildflowers. |
| **`ProceduralTextures`** | `src/scene/textures.ts` | 16 procedural HTML5 canvas textures (diffuse, bump, normal, sprites). |
| **`SkyAudio`** | `src/scene/audio.ts` | Procedural Web Audio API breeze noise generator and pentatonic chime synthesis. |
| **`Math / PRNG`** | `src/scene/math.ts` | Deterministic Mulberry32 PRNG, 2D value noise, 4-octave FBM, Bézier curve evaluation. |

---

## 4. Deterministic Procedural Design

All procedural features rely on seeded Mulberry32 pseudo-random number generators (`createRng(seed)`) and 2D FBM noise algorithms implemented in `src/scene/math.ts`. This guarantees that every client device generates an identical visual sanctuary without downloading megabytes of static 3D models.