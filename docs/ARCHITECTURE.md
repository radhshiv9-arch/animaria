# System Architecture Specification

**Project:** Animaria — Floating Sky Sanctuary
**Architecture Style:** React UI Host + Imperative WebGL Scene Graph Engine

---

## 1. System Overview & Layering

Animaria is architected in four distinct operational layers:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       LAYER 1: REACT UI & LIFECYCLE                     │
│  src/main.tsx ──> src/App.tsx                                           │
│                   ├── src/components/ErrorBoundary.tsx                  │
│                   └── src/components/HudOverlay.tsx                     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ (Mounts Viewport Container & Facade)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  LAYER 2: SCENE ORCHESTRATION FACADE                    │
│  src/scene/animariaScene.ts (AnimariaScene)                             │
│  ├── OrbitControls & Camera Manager                                     │
│  ├── Animation Loop (RAF) & Time Delta Accumulator                      │
│  ├── Raycaster Pointer Hit Testing & Hover Detection                    │
│  └── Master Disposal Pipeline                                           │
└──────────────┬─────────────────────┬──────────────────────┬─────────────┘
               │                     │                      │
               ▼                     ▼                      ▼
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│   LAYER 3A: RIGS     │ │   LAYER 3B: RIGS     │ │   LAYER 3C: RIGS     │
│  architecture.ts     │ │  terrain.ts          │ │  atmosphere.ts       │
│  flora.ts            │ │  water.ts            │ │  audio.ts (WebAudio) │
└──────────────┬───────┘ └───────────┬──────────┘ └──────────┬───────────┘
               │                     │                       │
               └─────────────────────┼───────────────────────┘
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              LAYER 4: FOUNDATION & GENERATIVE ENGINES                   │
│  ├── src/scene/math.ts       (Noise, FBM, Layout Boundaries & Elevation)│
│  ├── src/scene/textures.ts   (Canvas Procedural Texture Synthesizer)    │
│  └── src/scene/landmarks.ts  (POI Coordinates & Curated Camera Vectors) │
└─────────────────────────────────────────────────────────────────────────┘

```

---

## 2. Module Responsibilities & Contracts

### 2.1 React UI Layer

* `src/main.tsx`: Bootstraps the root React DOM tree inside `React.StrictMode`.
* `src/App.tsx`: Host controller. Instantiates and binds `AnimariaScene` to an `HTMLDivElement` viewport inside a `useEffect` hook. Manages reactive HUD state (time of day, audio status, auto-rotate, discovery tracking).
* `src/components/HudOverlay.tsx`: Controlled UI overlay. Renders landmark cards, quick-travel drawer, time palette selectors, and audio controls.

### 2.2 Scene Orchestration Layer (`src/scene/animariaScene.ts`)

The central orchestrator (`AnimariaScene`) manages:

* **WebGLRenderer:** ACESFilmic tone mapping, PCF soft shadows, sRGB color space, and dynamic pixel ratio clamping (`min(dpr, 2.0)`).
* **Camera & Navigation:** Perspective camera paired with `OrbitControls`. Handles camera glide interpolations (`glideTo`) when focusing on POIs.
* **Raycasting:** Pointer-driven hit testing against landmark diamond beacons with hover state dispatching.
* **Lighting & Atmosphere Transition:** Smoothly interpolates directional sun/rim lights, hemisphere ambient intensity, fog density, and tone-mapping exposure between `TIME_PALETTES` over a `blend` delta factor.

### 2.3 Generative Content Rigs (`src/scene/*.ts`)

Every 3D visual subsystem follows the **Factory Rig Pattern**:

```typescript
export interface XRig {
  group: THREE.Group;
  update: (elapsed: number, delta: number, nightFactor: number) => void;
  dispose: () => void;
}

export function createX(textures: ProceduralTextures): XRig;

```

* `terrain.ts`: Synthesizes the upper plateau heightfield, rock overhangs, cascading cliffs, and bottom root cavern using multi-octave FBM noise.
* `architecture.ts`: Builds procedural structures (Crown Sanctuary pavilion, Sunstone Windmill, Whispering Stone Arches, Timber Lantern Bridge, Brass Astrolabe Core).
* `flora.ts`: Populates instanced vegetation (Heartwood sky-tree, flowering blossom trees, wind-swaying grass clusters, hanging cliff vines).
* `water.ts`: Simulates spring pond, flowing river stream, cascading waterfall planes, and mist particle sprites.
* `atmosphere.ts`: Generates procedural gradient sky dome, rotating cloud rings, drifting atmospheric dust motes, and starlight particle field.
* `audio.ts`: Pure Web Audio API synthesis engine producing pink-noise wind, resonant pentatonic chimes, and flowing stream noise without external media files.

### 2.4 Generative Foundation Layer

* `math.ts`: Pure mathematical functions (`clamp`, `lerp`, `smoothstep`, seeded PRNG, Value Noise 2D, FBM 2D) and canonical world layout definitions (`LAYOUT`, island radius, stream pathing, height functions).
* `textures.ts`: Canvas-based procedural texture generator creating diffuse, normal, alpha, and roughness textures at startup.
* `landmarks.ts`: Immutable configuration defining the 6 discovery landmarks, lore text, world-space anchor coordinates, and curated camera angles.

---

## 3. Communication & State Flow

```text
User Interaction (Click / Drawer / HUD)
                  │
                  ▼
          src/App.tsx Handlers
                  │
     ┌────────────┴────────────┐
     ▼                         ▼
React State Update       Imperative Scene Call
(setTimeOfDay, etc.)     (sceneRef.current.setTimeOfDay())
     │                         │
     ▼                         ▼
HudOverlay Re-render     AnimariaScene Internal State
                         ├── Palette Lerp Targets
                         ├── Camera Orbit Target
                         └── WebAudio Gain Nodes

```

* **React to Scene:** Handlers in `App.tsx` invoke imperative methods on `sceneRef.current` while simultaneously updating React state.
* **Scene to React:** `AnimariaScene` invokes callback functions passed into its constructor (`onInteract`, `onSelectLandmark`, `onHoverLandmark`) to synchronize landmark discovery and hover states back into React.

---

## 4. Resource Lifecycle & Memory Governance

To ensure zero memory leakage during component unmounting or React 19 StrictMode double-mounting, `AnimariaScene.dispose()` executes a strict teardown sequence:

1. **Animation Halt:** Invokes `cancelAnimationFrame(this.rafId)` and sets `this.isDisposed = true`.
2. **Listener Detachment:** Removes `resize`, `keydown`, `visibilitychange` from `window`/`document`, and `pointerdown`, `pointerup`, `pointermove` from the canvas container.
3. **Controls Cleanup:** Detaches listeners and calls `this.controls.dispose()`.
4. **Rig Teardown:** Cascades `.dispose()` calls across `terrain`, `flora`, `architecture`, `water`, `atmosphere`, `textures`, and `audio`.
5. **Geometry / Material Purge:** Iterates `this.disposables[]` to release GPU buffers for all shared geometries, materials, and canvas textures.
6. **WebGL Context Release:** Calls `this.renderer.dispose()` and removes canvas from DOM.