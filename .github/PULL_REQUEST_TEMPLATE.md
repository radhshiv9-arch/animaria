## Description
Brief summary of the changes introduced in this pull request.

## Type of Change
- [ ] Bug fix (\ix:\)
- [ ] New feature (\eat:\)
- [ ] Documentation update (\docs:\)
- [ ] Tooling / Maintenance (\chore:\)
- [ ] Architectural change (\efactor:\ — requires approved ADR)

## Related Issue / ADR
Closes # [issue number]
ADR: [link if applicable]

## Verification & Testing
- [ ] \
pm ci\ installs cleanly
- [ ] \
px tsc --noEmit\ passes with 0 type errors
- [ ] \
pm run build\ succeeds and produces single-file artifact
- [ ] Tested locally in browser (\
pm run dev\ and \
pm run preview\)
- [ ] Verified WebGL resources dispose cleanly without leaks

## Checklist
- [ ] My code follows the project's [Engineering Guidelines](docs/ENGINEERING_GUIDELINES.md).
- [ ] Existing 3D scene functionality and rendering behavior are preserved.
- [ ] No unapproved dependencies have been added.
