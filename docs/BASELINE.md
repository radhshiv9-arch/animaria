# Project Baseline & Engineering Audit

**Project:** Animaria — Floating Sky Sanctuary
**Sprint:** S0 — Project Foundation
**Audit Date:** February 2025
**Baseline Commit:** `8a270c9`

---

## 1. Source Origin & Integrity Verification

The initial source code was supplied as an unversioned archive (`threejs-floating-island-scene.zip`). Prior to repository initialization, the source was extracted to an isolated reference directory and verified byte-by-byte.

- **Source Archive:** `threejs-floating-island-scene.zip`
- **Reference Extraction Path:** `Project-Audits/threejs-floating-island-scene/extracted/project-source`
- **Working Repository Path:** `Project-Audits/threejs-floating-island-scene/working/animaria`
- **Fidelity Verification:** 21 files checked via SHA-256 hash comparison against the reference copy. **0 mismatches detected.**
- **Initial Commit:** Tracked all 21 verified files plus a standardized `.gitignore` (total 22 files, 7,948 lines inserted).

---

## 2. Technology & Dependency Inventory

### Core Dependencies (`package.json`)

| Dependency | Declared Version | Purpose |
| :--- | :--- | :--- |
| `react` | `19.2.6` | UI rendering & component lifecycle |
| `react-dom` | `19.2.6` | DOM renderer for React |
| `three` | `^0.187.0` | Core 3D engine |
| `@types/three` | `^0.187.0` | TypeScript definitions for Three.js |
| `lucide-react` | `^1.94.0` | Vector iconography |
| `clsx` | `2.1.1` | Conditional CSS class utility |
| `tailwind-merge` | `3.4.0` | Conflict-free Tailwind class resolution |

### Development Dependencies

| Dependency | Declared Version | Purpose |
| :--- | :--- | :--- |
| `vite` | `7.3.7` | Modern ESM build tool and dev server |
| `@vitejs/plugin-react` | `5.1.1` | Fast refresh and JSX transform |
| `tailwindcss` | `4.1.17` | Next-gen utility-first styling engine |
| `@tailwindcss/vite` | `4.1.17` | Native Vite integration for Tailwind v4 |
| `typescript` | `5.9.3` | Static typechecker |
| `vite-plugin-singlefile` | `2.3.0` | Bundles entire application into 1 self-contained HTML file |
| `@types/node` | `22.19.17` | Node.js type definitions |
| `@types/react` | `19.2.7` | React type definitions |
| `@types/react-dom` | `19.2.3` | React DOM type definitions |

---

## 3. Empirical Toolchain & Build Benchmark

All benchmarks executed on **Node.js v24.16.0**, **npm 11.17.0**, **Windows 11 x64**.

| Command | Execution Time | Exit Code | Result / Observations |
| :--- | :--- | :--- | :--- |
| `npm ci` | `23.77s` | *(not provided)* | *(not provided)* |