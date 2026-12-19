# Engineering Guidelines & Contribution Standards

**Project:** Animaria — Floating Sky Sanctuary

---

## 1. Core Engineering Principles

1. **Preserve Existing Baseline:** Existing functionality is the product baseline. No rewrites, sweeping refactors, or unapproved architectural modifications are permitted.
2. **Evidence Before Action:** Every bug report, performance claim, or technical debt item must be substantiated with reproducible evidence.
3. **Strict Resource Governance:** WebGL resources (geometries, materials, textures, render targets) must be explicitly disposed of. Leaks are treated as critical defects.
4. **ADR First:** Major architectural changes, new dependencies, or algorithmic replacements must follow the ADR process prior to implementation.

---

## 2. TypeScript Conventions

- **Strict Typing:** \strict\, \
oUnusedLocals\, and \
oUnusedParameters\ are enforced in \	sconfig.json\.
- **No \ny\:** Avoid \ny\. Use \unknown\ with type guards, or define explicit \interface\ / \	ype\ aliases.
- **Path Aliasing:** Use the \@/*\ alias pointing to \src/*\ for deep imports:
  \\\	ypescript
  import { clamp, lerp } from "@/scene/math";
  \\\
- **Explicit Return Types:** Define return types on all exported functions and module factories.

---

## 3. React Architecture & State Standards

- **Functional Components:** Use functional React components with standard hooks.
- **Controlled HUD:** \HudOverlay.tsx\ is a fully controlled component. State resides in \App.tsx\ and flows downward via props.
- **Scene Instantiation Pattern:** Always instantiate \AnimariaScene\ inside a \useEffect\ hook bound to an \HTMLDivElement\ ref, and return an explicit cleanup function calling \.dispose()\:
  \\\	ypescript
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const scene = new AnimariaScene(el, callbacks);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);
  \\\

---

## 4. Three.js & WebGL Resource Lifecycle

All 3D visual modules must implement the **Factory Rig Contract**:
\\\	ypescript
export interface XRig {
  group: THREE.Group;
  update: (elapsed: number, delta: number, nightFactor: number) => void;
  dispose: () => void;
}
\\\

### Disposal Checklist:
- Geometries: Call \geometry.dispose()\.
- Materials: Call \material.dispose()\ on all material instances.
- Textures: Call \	exture.dispose()\.
- Event Listeners: Every \ddEventListener\ must have a matching \emoveEventListener\ in \dispose()\.
- Animation Loops: Cancel pending RAF IDs via \cancelAnimationFrame(this.rafId)\.

---

## 5. Git & Commit Workflow

### Commit Message Format (Conventional Commits)
\\\	ext
<type>(<scope>): <short summary>

[optional body explaining rationale]
\\\

**Allowed Types:**
- \eat\: New user-facing feature or capability.
- \ix\: Bug fix or defect remediation.
- \docs\: Documentation additions or revisions.
- \chore\: Repository maintenance, CI, build configuration.
- \efactor\: Code restructuring without behavioral change (requires ADR).
- \perf\: Performance optimization (must include benchmark evidence).

### Branch Strategy
- \main\ — Stable, production-ready branch. Direct development commits prohibited.
- \eat/<feature-name>\ — Feature branches.
- \ix/<issue-name>\ — Bugfix branches.
- \docs/<doc-topic>\ — Documentation updates.
- \chore/<task-name>\ — Tooling and repository setup.
