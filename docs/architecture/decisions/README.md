# Architecture Decision Records (ADR)

An Architecture Decision Record (ADR) captures a significant architectural or technical decision made for the Animaria project, along with its context, rationale, consequences, and rollback strategy.

---

## When is an ADR Required?

An approved ADR is **mandatory** prior to implementing:
1. Adding, upgrading, or removing runtime/build dependencies.
2. Restructuring or renaming existing scene rigs (architecture, atmosphere, flora, terrain, water, textures, audio, math).
3. Modifying the communication contract between React and Three.js (AnimariaScene facade and callbacks).
4. Introducing state management libraries, post-processing pipelines, or shader architectures.
5. Altering build scripts or deployment configurations.

---

## ADR Numbering and Directory Structure

Store ADR documents in this directory using the format:

```text
docs/architecture/decisions/
|- README.md
|- ADR-001-<short-title>.md
|- ADR-002-<short-title>.md
```

---

## Reusable ADR Template

Copy the markdown template below when creating a new record:

```markdown
# ADR-XXX: [Short, Imperative Title]

**Status:** Proposed | In Review | Approved | Rejected | Superseded
**Date:** YYYY-MM-DD
**Author(s):** [Name / GitHub Handle]
**Approver(s):** [Project Lead / Architectural Owner]

---

## 1. Context and Problem Statement
[Describe the current implementation, what problem exists, and evidence supporting it.]

## 2. Decision Drivers
- [Driver 1 - e.g., Security vulnerability remediation]
- [Driver 2 - e.g., Build reproducibility]

## 3. Considered Alternatives
- **Alternative 1:** [Description, Pros, Cons]
- **Alternative 2:** [Description, Pros, Cons]

## 4. Proposed Decision and Implementation Plan
[Detailed explanation of the chosen solution and how it will be implemented.]

## 5. Consequences and Risks
- **Positive:** [Expected benefits]
- **Negative / Risks:** [Potential regressions or trade-offs]

## 6. Affected Files
- package.json
- src/...

## 7. Testing and Rollback Strategy
[How this decision will be validated, and how to roll back if regressions occur.]
```
