# Animaria — Floating Sky Sanctuary

An immersive, real-time 3D floating island sanctuary built with **React 19**, **Three.js (r187)**, and **TypeScript 5.9**, bundled via **Vite 7**.

Animaria generates a serene sky environment featuring procedural terrain, dynamic atmospheric lighting across time-of-day cycles, animated vegetation and water shaders, interactive discovery landmarks with smooth camera gliding, and generative ambient audio.

---

## 🌟 Verified Capabilities

- **Procedural World Generation:** Multi-octave simplex/FBM heightfield terrain, under-island root cave, water spring basin, cascading waterfall, and lantern bridge.
- **Dynamic Time of Day:** Real-time transition between four lighting palettes (*Dawn*, *Noon*, *Golden*, and *Starlight*) adjusting sun/rim/hemisphere lighting, fog density, starfield opacity, and ACES tone mapping exposure.
- **Interactive Landmark Discovery:** 6 curated Points of Interest with interactive world-space diamond beacons, glowing halos, camera glide transitions, and localized lore overlays.
- **Generative Audio Synthesizer:** Pure Web Audio API ambient soundscape with wind noise filters, pentatonic chime resonators, and water stream ambience (zero external audio assets).
- **Procedural Texture Engine:** Canvas-synthesized noise maps, rock striations, bark fibers, water normal maps, and glowing particle sprites generated at startup.
- **Responsive HUD:** Glassmorphic control overlay with quick-travel drawers, time-of-day toggles, auto-rotation, audio toggle, and discovery tracking.
- **Robust Resource Lifecycle:** Full WebGL and event listener disposal allowing seamless mounting, unmounting, and React 19 StrictMode development without memory leaks.

---

## 🛠️ Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React / React DOM | 19.2.6 | Application UI, reactive state management, and HUD |
| **3D Engine** | Three.js | ^0.187.0 | WebGL scene graph, camera, lighting, and rendering |
| **Language** | TypeScript | 5.9.3 | Strict static typing for application and scene modules |
| **Build & Dev** | Vite | 7.3.7 | Development server and single-file production bundler |
| **Styling** | Tailwind CSS | 4.1.17 | Utility-first glassmorphic styling and responsive layouts |
| **Icons** | Lucide React | ^1.94.0 | Minimal vector icons for HUD controls |
| **Controls** | OrbitControls | *(Three.js JSM)* | Orbit, pan, and zoom camera manipulation |
| **Audio** | Web Audio API | *(Native)* | Algorithmic soundscape and chime generator |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js:** >= 20.19.0 or >= 22.12.0 (Tested on v24.16.0)
- **npm:** >= 10.0.0 (Tested on 11.17.0)

### Installation & Development
```Bash
# 1. Clone the repository
git clone https://github.com/raghavendrashivam474/animaria.git
cd animaria

# 2. Install locked dependencies
npm ci

# 3. Start development server
npm run dev
```

Open your browser at http://localhost:5173.

### Production Build & Preview

```Bash
# Typecheck source files
npx tsc --noEmit

# Build production bundle (inlined into a single self-contained HTML file)
npm run build

# Preview production build locally
npm run preview
```

---

## 📂 Repository Structure

\\\	ext
animaria/
├── .github/                       # Issue/PR templates and CI workflows
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/                          # Architectural specifications, baseline, and governance
│   ├── BASELINE.md
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT.md
│   ├── PROJECT_STRUCTURE.md
│   ├── ENGINEERING_GUIDELINES.md
│   ├── ROADMAP.md
│   ├── TECHNICAL_DEBT.md
│   ├── architecture/
│   │   └── decisions/             # Architecture Decision Records (ADRs)
│   └── sprints/
│       └── s0/                    # Sprint 0 plan and completion reports
├── src/
│   ├── components/                # React UI and ErrorBoundary
│   ├── scene/                     # Three.js 3D engine, rigs, and procedural generators
│   └── utils/                     # CSS class composition utility
├── index.html                     # Application entry HTML
├── package.json                   # Manifest & scripts
└── vite.config.ts                 # Vite configuration & singlefile plugin
\\\

For detailed module responsibilities, see [PROJECT_STRUCTURE.md](./docs/PROJECT_STRUCTURE.md).

---

## 📚 Documentation Index

- [Project Baseline & Origin](./docs/BASELINE.md) — Source archive verification and initial environment audit.
- [System Architecture](./docs/ARCHITECTURE.md) — Layering, data flow, and Three.js lifecycle contracts.
- [Development Guide](./docs/DEVELOPMENT.md) — Comprehensive developer workflows and troubleshooting.
- [Engineering Guidelines](./docs/ENGINEERING_GUIDELINES.md) — TypeScript, React, and Three.js resource standards.
- [Technical Debt Register](./docs/TECHNICAL_DEBT.md) — Evidence-backed findings and risk register.
- [Product Roadmap](./docs/ROADMAP.md) — Future evolution and proposed improvements.
- [Architecture Decision Records](./docs/architecture/decisions/README.md) — ADR framework and guidelines.
- [Sprint 0 Plan](./docs/sprints/s0/SPRINT_0_PLAN.md) — Foundation sprint scope and breakdown.
- [Sprint 0 Completion Report](./docs/sprints/s0/SPRINT_0_COMPLETION_REPORT.md) — Verification audit and findings.

---

## 🛡️ Governance & Contribution

- Direct development commits to main are restricted.
- All architectural improvements require an approved Architecture Decision Record (ADR) prior to implementation.
- Branch naming convention: docs/*, feat/*, fix/*,
efactor/*, chore/*.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/).

---

## 📄 License

Proprietary — All rights reserved.
