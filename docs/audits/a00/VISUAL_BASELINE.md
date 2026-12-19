# A-00: 3D Scene and Visual Baseline

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Baseline  
**Feature Branch:** `audit/a00-foundation-and-audit`

---

## 1. Executive Summary

This document establishes the verified 3D scene and visual capabilities baseline for **Animaria — The Living Sanctuary** following Work Package A00-WP3. Animaria is an imperative, procedurally generated Three.js floating sanctuary rendering at 60 FPS in standard WebGL contexts.

---

## 2. Scene Architecture & Coordinate System

* **Renderer:** `THREE.WebGLRenderer` with `antialias: true`, `powerPreference: "high-performance"`, `outputColorSpace = THREE.SRGBColorSpace`, `toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.0`.
* **Shadows:** `PCFSoftShadowMap` enabled on renderer; directional sun casts `2048x2048` shadow map across `[-24, 24]` orthographic bounds.
* **Camera:** `THREE.PerspectiveCamera` (FOV `42°`, near `0.1`, far `280`), controlled via `OrbitControls` with smooth damping (factor `0.06`), polar angle clamp `[0.24, 1.48]` rad, distance clamp `[12, 64]`.
* **Default Framing:**
  * **Position:** `(21.5, 11.4, 29.8)`
  * **Target:** `(2.2, 0.8, 0.4)`

---

## 3. The Six Canonical Discovery Landmarks

The sanctuary contains six interactive discovery targets with procedural beacon rings, pulsing floating diamonds, and automated camera glide transitions:

| ID | Name | Subtitle | Coordinate | Framing Focus |
| :--- | :--- | :--- | :--- | :--- |
| `heartwood` | Heartwood Sanctuary | Crown Plateau | `(0.0, 4.4, 0.0)` | Raised stone dais, gnarled ancient trunk, spiraling blossom canopy |
| `observatory` | Sunstone Observatory | West Ridge | `(-11.2, 4.2, -3.2)` | Two-tier cylindrical tower, rotating windmill vanes, roof astrolabe |
| `cascade` | Spirit Spring & Cascade | South-East Cliff | `(9.4, 1.8, 6.8)` | Custom water surface, tiered plunge mesh, rising mist sprite plumes |
| `bridge` | Lantern Crossing | East Chasm & Islet | `(12.2, 2.1, -1.8)` | Catenary rope suspension bridge, Torii gate, standalone lantern islet |
| `shrine` | Whispering Shrine | South-West Alcove | `(-4.8, 2.2, 10.4)` | Floating rune monoliths, crescent arch, spirit incense brazier |
| `under_core` | The Levitation Core | Under-Heart Cavern | `(0.0, -4.8, 0.0)` | Concentric rotating brass gimbal rings, glowing crystal cluster |

---

## 4. Procedural Geometry & Shader Capabilities

### A. Procedural Terrain & Caverns (`src/scene/terrain.ts`)

* **Main Island:** Procedural polar contour with 4-octave Fractional Brownian Motion (FBM) noise.
* **Underbelly:** Inverted conical crag mesh with rocky strata, gnarled root arches, and cavern cavities.
* **Satellite Islets:**
  * Lantern Islet at `(15.2, 0.8, -2.4)`
  * Watchstone Islet at `(-15.8, 1.4, 3.8)`
  * Crystal Islet at `(-3.2, -1.2, -14.6)`
* **Floating Debris:** 20 micro-rock meshes drifting with sinusoidal vertical displacement.

### B. Water & Waterfall Plunge (`src/scene/water.ts`)

* **Spring Basin & Stream:** Custom GLSL vertex & fragment shaders (`ShaderMaterial`) simulating dual wave frequencies, depth transparency, bank foam, and shimmering specular caustics.
* **Waterfall Plunge:** Multi-layer ballistic curved mesh wrapping the south-east cliff edge, with scrolling vertical foam textures and alpha transparency.
* **Mist Particle Plumes:** Dynamic sprite particles rising from the plunge pool with random turbulence.

### C. Dynamic Atmosphere & Celestial Systems (`src/scene/atmosphere.ts`)

* **Sky Dome:** Custom hemispherical GLSL shader with 4-stop celestial color gradients blending dynamically across Golden Hour, High Noon, Twilight Sunset, and Midnight Aurora.
* **Stars:** 480 point particles with individual scintillation phases visible at night.
* **Atmospheric Clouds:** 18 layered volumetric cloud puffs drifting across the upper horizon.
* **Wildlife & Spirits:**
  * 9 procedural birds circling with flapping wing animation.
  * 14 spirit wisps hovering along paths with pulsing glow halos.
  * 90 wind-drifted blossom petals swirling across the sanctuary meadow.
  * 65 luminous spores rising from the underbelly levitation core.
  * Interactive sparkle burst pool triggered by mouse interaction.

### D. Procedural Flora & Wind Sway (`src/scene/flora.ts`)

* **Hero Heartwood Tree:** Gnarled tubular trunk with 7 flared root buttresses, 6 primary boughs, layered foliage puffs, and hanging illuminated spirit lanterns.
* **Blossom & Pine Trees:** Curving Catmull-Rom tube trunks with multi-tier foliage clusters.
* **Instanced Foliage:**
  * 920 instanced grass blades with custom vertex shader simulating wind wave oscillation.
  * 210 instanced wildflowers with color variations.

### E. Procedural Textures (`src/scene/textures.ts`)

16 procedural HTML5 Canvas textures generated on initial load:

* Rock diffuse map & bump map
* Meadow grass diffuse map & bump map
* Tree bark diffuse map & bump map
* Architecture flagstone diffuse map & bump map
* Roof tile diffuse map & bump map
* Wood plank diffuse map & bump map
* Water normal perturbation map
* Radial glow sprite, blossom petal sprite, and cloud puff sprite

---

## 5. Procedural Web Audio API Synthesis (`src/scene/audio.ts`)

* **High-Altitude Breeze:** 4-second looping noise buffer processed through a bandpass filter (`340 Hz`, `Q=0.65`) modulated by a `0.09 Hz` LFO.
* **Chimes:** C major pentatonic scale (`[261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99]` Hz) synthesized via dual sine/triangle oscillators with exponential decay.
* **Discovery Chord:** 4-note ascending chord played upon landmark selection.
* **Lifecycle:** Gracefully closes `AudioContext` on unmount.