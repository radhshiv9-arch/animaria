# A-00: Repository and Environment Baseline

**Milestone:** A-00 (Foundation & Audit)  
**Date:** March 2025  
**Author:** Engineering Team  
**Status:** Approved Baseline  
**Feature Branch:** `audit/a00-foundation-and-audit`

---

## 1. Executive Summary

This document establishes the verified repository and runtime environment baseline for **Animaria — The Living Sanctuary** following Work Package A00-WP1. All observations, metric figures, and configuration states reported herein are derived from direct execution on the canonical repository tree.

---

## 2. Git & Version Control Baseline

| Parameter | Observed Baseline Value | Status |
| :--- | :--- | :--- |
| **Repository Remote** | `https://github.com/radhshiv9-arch/animaria` | Canonical |
| **Initial Baseline Commit** | `89f99aa0be0510a032eaaae93967c59f3cee4e67` | Verified |
| **Annotated Tag** | `v0.0.0` | Present on `main` |
| **Active Feature Branch** | `audit/a00-foundation-and-audit` | Active |
| **Branch Origin** | Branched from `main` at `89f99aa` | Verified |
| **Working Tree Policy** | Dedicated feature branch, isolated commits | Enforced |
| **Git Backup Preservation** | `.git-backup-2026-12-19` untouched and preserved | Compliant |

---

## 3. Runtime Environment & Package Manager

| Component | Target Version | Verified Runtime Version | Notes |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>= 20.0.0` | `v24.16.0` (x64) | Compatible (LTS/Current) |
| **npm** | `>= 10.0.0` | `11.17.0` | Primary package manager |
| **pnpm** | Optional | `11.20.0` | Installed on host |
| **Lockfile** | `package-lock.json` | `lockfileVersion: 3` (npm) | Authoritative lockfile |
| **Operating System** | Cross-platform | Windows 11 / PowerShell 7.5.4 | Host environment |

### Policy on Package Manager

`package-lock.json` is the sole authoritative lockfile. Lockfiles must not be regenerated or substituted without explicit Architecture Decision Record (ADR) approval.

---

## 4. Manifest & Dependency Inventory

Source: `package.json`

```json
{
  "name": "react-vite-tailwind",
  "private": true,
  "version": "0.0.0",
  "type": "module"
}

```

### Production Dependencies

* `react`: `^19.2.6` (React 19 Core)
* `react-dom`: `^19.2.6` (React 19 DOM Renderer)
* `three`: `^0.187.0` (Three.js WebGL Engine)
* `@types/three`: `^0.187.0` (Three.js TypeScript Definitions)
* `clsx`: `2.1.1` (Utility for constructing className strings)
* `tailwind-merge`: `3.4.0` (Utility to merge Tailwind CSS classes)
* `lucide-react`: `^1.94.0` (Iconography)

### Development Dependencies

* `vite`: `7.3.7` (Development server and bundler)
* `@vitejs/plugin-react`: `5.1.1` (React fast refresh plugin)
* `@tailwindcss/vite`: `4.1.17` (Tailwind CSS v4 Vite integration)
* `tailwindcss`: `4.1.17` (Tailwind CSS v4 Core)
* `typescript`: `5.9.3` (TypeScript compiler)
* `vite-plugin-singlefile`: `2.3.0` (Bundle inliner producing self-contained HTML)
* `@types/node`: `22.19.17`
* `@types/react`: `19.2.7`
* `@types/react-dom`: `19.2.3`

---

## 5. Build, Lint & Type-Check Verification

### Verification Results

* **Type-Check (`npx tsc --noEmit`):**
* Result: Exit code `0`, `0` errors, `0` warnings.
* Config: `tsconfig.json` target `ES2020`, `strict: true`, bundler resolution.


* **Production Build (`npm run build`):**
* Result: Exit code `0`.
* Bundler output: `dist/index.html` (`890.37 kB │ gzip: 242.07 kB`).
* Inlining plugin: `vite-plugin-singlefile` successfully inlines JS (`index-BrZnVqy8.js`) and CSS (`style-Cs2s7qJM.css`).


* **Development Server (`npm run dev`):**
* Default port: `http://localhost:5173`.
* Host binding: `localhost` (loopback only).



---

## 6. Security Vulnerability Assessment

### Security Advisory GHSA-p4f5-76q4-ffq7

* **Advisory ID:** `GHSA-p4f5-76q4-ffq7`
* **Component:** `vite@7.0.0 - 7.3.7`
* **Severity:** Critical (CVSS 9.8)
* **Title:** Vite: Network-exposed development server permits remote code execution
* **Remediation Target:** `vite@7.3.8+`

### Risk Analysis for Animaria

The vulnerability allows unauthorized remote code execution if the Vite development server is explicitly exposed over untrusted local networks (e.g. using `vite --host 0.0.0.0` or `server.host: true`).

* In the current configuration (`vite.config.ts`), no `--host` or `server.host` directive is configured; Vite binds strictly to `localhost` (`127.0.0.1`).
* Single-file production builds deployed as static artifacts (`dist/index.html`) are unaffected by this development-server advisory.
* **Recommended Remediation:** Upgrade `vite` to `>= 7.3.8` via standard dependency update in milestone A-01 without modifying lockfile format or introducing breaking toolchain changes.