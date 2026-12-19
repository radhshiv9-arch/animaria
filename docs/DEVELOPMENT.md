# Local Development & Workflow Guide

**Project:** Animaria — Floating Sky Sanctuary

---

## 1. Prerequisites & Environment

Ensure your local development environment meets the following specifications:

- **Node.js:** >= 20.19.0 or >= 22.12.0 (Active LTS or Current, tested on 24.16.0)
- **npm:** >= 10.0.0 (tested on 11.17.0)
- **Hardware Acceleration:** WebGL 2.0 compatible GPU/browser (Chrome, Firefox, Safari, Edge)

Verify your active toolchain:
\\\ash
node --version
npm --version
git --version
\\\

---

## 2. Dependency Installation

Always install dependencies using \
pm ci\ to guarantee exact replication of \package-lock.json\:
\\\ash
npm ci
\\\

> **Note:** Avoid \
pm install\ unless intentionally adding an approved dependency. Do not run \
pm audit fix --force\ without an approved Architecture Decision Record (ADR).

---

## 3. Development Server

Start the local Vite development server:
\\\ash
npm run dev
\\\
- Default URL: \http://localhost:5173\
- Hot Module Replacement (HMR) is active for React components and CSS.
- **Three.js Lifecycle Note:** \src/main.tsx\ mounts inside \React.StrictMode\. In development mode, React intentionally mounts, unmounts, and re-mounts components on initialization. Animaria's scene lifecycle is fully hardened against this via \AnimariaScene.dispose()\.

---

## 4. Quality & Type Checking

To verify static typing across the entire codebase without producing build artifacts:
\\\ash
npx tsc --noEmit
\\\
All source files must pass with **0 errors** before submitting pull requests.

---

## 5. Production Build & Local Preview

### Building for Production
\\\ash
npm run build
\\\
- Output target: \dist/index.html\
- **Single-File Bundling:** \ite-plugin-singlefile\ inlines all compiled JavaScript and CSS directly into \dist/index.html\ (~869 KB raw, ~242 KB gzip). No separate chunk files are emitted.

### Previewing the Production Artifact
\\\ash
npm run preview
\\\
- Default URL: \http://localhost:4173\
- Use this command to test production performance, shader compilation, and asset inlining locally.

---

## 6. Troubleshooting Common Issues

### WebGL Context Unavailable / Fallback Screen
- **Symptom:** UI displays: *"We couldn't start the WebGL renderer on this device."*
- **Resolution:** Verify hardware acceleration is enabled in browser settings (\chrome://settings/system\ or equivalent). Check GPU driver status.

### Port Collision (Port 5173 occupied)
- **Symptom:** Vite starts on \5174\ or throws an \EADDRINUSE\ error.
- **Resolution:** Terminate running dev processes or specify an explicit port: \
pm run dev -- --port 3000\.

### Font Loading Stalls
- **Symptom:** Text appears in fallback serif/sans-serif fonts.
- **Cause:** \index.html\ links to Google Fonts CDN. If developing offline, fonts gracefully fall back to local system fonts.
