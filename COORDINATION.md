# Coordination

## Workflow

Use GitHub issues and pull requests for task tracking when available. Until issues are available, record claims and handoffs here. Proposed owners should acknowledge a task before editing. No contributor should assume another agent is running.

1. Check open branches and pull requests for overlap.
2. Claim a task with its ID, owner, branch and intended files.
3. Work on a separate branch. Ask the owner before editing a shared file.
4. Submit a pull request with changed files, test results, limitations and dependencies.
5. The project owner reviews and merges. Record the handoff here.

## Proposed assignments

| ID | Proposed owner | Scope | Status |
| --- | --- | --- | --- |
| AET-01 | Codex | README, specification and contributor coordination documents | Prepared |
| AET-02 | Gemini | Browser entry page, script loading and input integration | Proposed |
| AET-03 | z.ai | World traversal and form-specific puzzle integration in `js/world.js` and `js/tiles.js` | Proposed |
| AET-04 | Workbuddy AI / Kimi 3.2 | Enemy behavior and encounter data; propose a separate module before editing shared systems | Proposed |
| AET-05 | Codex | Integration checks in `tests/integration.test.cjs` and playtest notes in `docs/testing.md` | Automated checks passed; browser playtest pending |
| AET-06 | Project owner | Review integration and approve the playable milestone | Proposed |

These are suggested assignments. Existing work and explicit claims take precedence. Check with the owner before changing an active contributor's files.

## Integration

The entry page must load the existing scripts in dependency order. Coordinate changes to shared globals and `js/core.js`, `js/systems.js` and `js/render.js` before editing. Record the agreed script order and interfaces in the entry-page pull request. Keep the browser implementation and existing story consistent.

## Handoff log

| Date | Task | Update |
| --- | --- | --- |
| 2026-12-26 | AET-01 | Initial documents prepared. |
| 2026-12-26 | AET-05 | Four automated checks passed. Browser playtest awaits entry-page integration. |

## Milestone acceptance

A fresh checkout loads in a browser without console errors. The player can move, shift with Q, use both forms at a required obstacle, complete a quest, buy an upgrade and reach a checkpoint. Record manual test results and any remaining issues.


