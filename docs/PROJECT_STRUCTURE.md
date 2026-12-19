# Project Structure & Module Directory

This document provides a comprehensive catalog of all directories and files across the Animaria codebase.

---

## Root Configuration & Entry Files

| File / Path | Responsibility |
| :--- | :--- |
| `index.html` | HTML host document. Configures viewport meta tags and links Google Fonts CDN. |
| `package.json` | Node package manifest defining project metadata, scripts, and locked dependency ranges. |
| `package-lock.json` | Deterministic dependency tree lockfile. |
| `tsconfig.json` | TypeScript compiler configuration (ES2020 target, strict typechecking, `@/*` path alias). |
| `vite.config.ts` | Vite bundler configuration with React, Tailwind CSS v4, and SingleFile build plugins. |
| `.gitignore` | Specifies files and directories ignored by Git version control. |
| `README.md` | Primary repository entry point, overview, and quick-start guide. |

---

## Source Tree (`src/`)

```text
src/
├── App.tsx                       # Main React viewport host & state coordinator
├── main.tsx                      # Application DOM entry point (StrictMode)
├── index.css                     # Global styles, Tailwind imports, glassmorphism utilities
│
├── components/
│   ├── ErrorBoundary.tsx         # Class-based React error boundary with fallback UI
│   └── HudOverlay.tsx            # Glassmorphic HUD overlay, drawer, and landmark cards
│
├── scene/
│   ├── animariaScene.ts          # Core 3D engine orchestrator, camera, lights, RAF loop
│   ├── architecture.ts           # Procedural structures (temples, windmill, bridge, shrine)
│   ├── atmosphere.ts             # Time-of-day palettes, sky dome, cloud rings, starfield
│   ├── audio.ts                  # Generative Web Audio API ambient soundscape engine
│   ├── flora.ts                  # Vegetation (Heartwood tree, blossoms, instanced grass)
│   ├── landmarks.ts              # Immutable landmark definitions, lore, camera coordinates
│   ├── math.ts                   # Math utilities, PRNG, noise functions, world layout geometry
│   ├── terrain.ts                # Multi-octave FBM terrain, cliffs, and under-island cavern
│   ├── textures.ts               # Procedural canvas texture generator (noise, bark, water normals)
│   └── water.ts                  # Spring pond, flowing stream, waterfall planes, mist particles
│
└── utils/
    └── cn.ts                     # Tailwind class merge helper (clsx + tailwind-merge)

```

---

## Documentation Tree (`docs/`)

```text
docs/
├── BASELINE.md                   # Source archive verification and initial benchmark audit
├── ARCHITECTURE.md               # System architecture, layer contracts, and data flow
├── DEVELOPMENT.md                # Local setup, build, preview, and debugging workflows
├── PROJECT_STRUCTURE.md          # File and directory responsibility catalog (this document)
├── ENGINEERING_GUIDELINES.md     # TypeScript, React, and Three.js resource standards
├── ROADMAP.md                    # Future evolution, feature tracks, and architectural goals
├── TECHNICAL_DEBT.md             # Evidence-backed technical debt register
└── architecture/
    └── decisions/
        └── README.md             # Architecture Decision Record (ADR) policy and template

```