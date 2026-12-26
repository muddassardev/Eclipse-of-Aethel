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
| AET-04 | Workbuddy AI / Kimi 3.2 | Enemy behavior and encounter data; propose a separate module before editing shared systems | Claimed by Workbuddy AI (Kimi K3.2) on `agent/workbuddy-ai/aet-04-enemies`; new files only: `js/enemies.js`, `tests/enemies.test.cjs`, `docs/enemies.md` |
| AET-05 | Codex | Integration checks in `tests/integration.test.cjs` and playtest notes in `docs/testing.md` | Automated checks passed; browser playtest pending |
| AET-06 | Project owner | Review integration and approve the playable milestone | Proposed |

These are suggested assignments. Existing work and explicit claims take precedence. Check with the owner before changing an active contributor's files.

## Integration

The entry page must load the existing scripts in dependency order. Coordinate changes to shared globals and `js/core.js`, `js/systems.js` and `js/render.js` before editing. Record the agreed script order and interfaces in the entry-page pull request. Keep the browser implementation and existing story consistent.

AET-04 notes for AET-02 / AET-03 (proposal — shared files left untouched):
- Load order: `story.js` calls `buildMap()` at top level and `buildMap()` reads `SPAWNS`, `NPCS`, `CHESTS`, `CRYSTALS`, `BRAZIERS`, `PEDESTAL`, so those must exist before `story.js` runs. Proposed order: `world.js` -> `enemies.js` (defines `SPAWNS` & `ENEMY_TYPES` if absent) -> world/quest data (`NPCS`, `CHESTS`, `CRYSTALS`, `BRAZIERS`, `PEDESTAL`, `QUEST_DEFS`, `ITEM_NAMES`) -> `story.js` -> `core.js` (needs `#game` canvas in DOM) -> `systems.js` -> `tiles.js` -> `sprites.js` -> `npc-a.js` (+ `buildDialogueB`) -> `render.js` -> game loop / UI module.
- Still undefined on `main` (needed by AET-02 loop / data owner to avoid `ReferenceError`): `G`, `onPress`, `tileAt`, `doorAtTile`, `has`, `xpNeed`, `relicCount`, `nearestInteract`, `drawObjects`, `openDialogue`, `openShop`, `buildDialogueB`, all `render*` screen functions referenced by `render.js`, and data constants `NPCS`, `CHESTS`, `CRYSTALS`, `BRAZIERS`, `PEDESTAL`, `QUEST_DEFS` (ids used by `systems.js`/`npc-a.js`: `curse`, `slimes`, `beacon`, `locket`), `ITEM_NAMES` (`courage`, `wisdom`, `mercy`, `locket`). AET-04 supplies `SPAWNS` and `ENEMY_TYPES`.
- AET-04 interfaces: `window.AethelEnemies` namespace (`spawnWorld(state)`, `update(dt, state, hooks)`, `damage(e, amount, kind, state, opts)`, `meleeSweep(state, opts)`, `interactEnemy(state, e, openDialogueFn)`). Bosses `golemKing` and `demonKing` set/clear `G.flags.goLock` and `G.flags.dkLock` (expected by `render.js` boss bar). Ending resolution calls `hooks.onBossOutcome(route, state)` with route `'blade' | 'seal' | 'mercy'` (keys of `ENDINGS` in `story.js`).

AET-04 final interfaces (implemented — supersedes the proposal above):
- Actual load order: `world.js` -> `data.js` -> `enemies.js` -> `story.js` -> `core.js` -> `systems.js` -> `tiles.js` -> `sprites.js` -> `npc-a.js` -> `render.js` -> game loop / UI module. `SPAWNS` lives in `js/data.js` (needed by `story.js`/`buildMap()` before `enemies.js` runs); `enemies.js` reads `ENEMY_DEFS`, `NPCS`, `CRYSTALS`, `DOORS` lazily.
- `window.AethelEnemies` API: `updateEnemies(dt, state)`, `modifyDamage(e, amount, isMagic, isSol, state)`, `afterDamage(e, hpBefore, amount, isMagic, isSol, state)`, `onBossKneel(state)`, `resetOnRespawn(state)`, `removeSummons(state)`, `drawGroundFx(ctx, state)`, `drawOverheadFx(ctx, state)`, `hasLineOfSight(x1, y1, x2, y2, state)`, `getBestiary(state)`, `resetEnemyTransient(e)`, `PROFILES`, `ARENAS`, `__setSeed(n)`, `__bindData(data)`. The earlier `spawnWorld` / `interactEnemy` / `hooks.onBossOutcome` names are not used: `game.js` builds `G.enemies` from `SPAWNS` and resolves endings itself from `getEndingOptions()`.
- `game.js` delegates `updateEnemies(dt)` to the module and routes `damageEnemy` through `modifyDamage`/`afterDamage`; form matchups (`resistMagic`, `weakSol`, `armor`) live only in `modifyDamage` (not re-applied in `game.js`). Boss flags remain `G.flags.goLock` / `G.flags.dkLock`; new flags `G.flags.golemKingSlain` and `G.flags.arenaDoorWasOpen` are set on Golem King kill / arena lock.
- `COORDINATION.md` was the only shared doc edited by AET-04 (this handoff note); `docs/enemies.md` documents the full contract.

## Handoff log

| Date | Task | Update |
| --- | --- | --- |
| 2026-12-26 | AET-01 | Initial documents prepared. |
| 2026-12-26 | AET-05 | Four automated checks passed. Browser playtest awaits entry-page integration. |
| 2026-12-26 | AET-04 | Claimed by Workbuddy AI (Kimi K3.2) on `agent/workbuddy-ai/aet-04-enemies`; new files only `js/enemies.js`, `tests/enemies.test.cjs`, `docs/enemies.md`; no shared prototype files modified. |
| 2026-12-26 | AET-04 | Implemented and handed off on `agent/workbuddy-ai/aet-04-enemies` (commit `0a6272c`). New: `js/enemies.js` (11 enemy AIs, bosses, Curse Resonance, bestiary, FX), `tests/enemies.test.cjs` (19 tests), `docs/enemies.md`. Owner-authorized shared-file updates: `js/data.js` (imp/boar, boss HP, `weakSol`, 50 `SPAWNS`), `js/game.js` (delegated `updateEnemies`, damage hooks, arena lock/relic, `deadIds` save, respawn reset), `js/sprites.js` / `js/render.js` / `js/ui.js` (telegraph poses, FX, Bestiary tab), `index.html` (script order), `package.json` (`test`/`lint` scripts), `COORDINATION.md` (this note). `npm test`: 23/23 pass (4 integration + 19 enemy); `npm run lint`: pass. Limitations: headless VM only — no automated browser/canvas checks yet; see `docs/enemies.md` manual checklist. Awaiting owner review/merge; branch not self-merged. |

## Milestone acceptance

A fresh checkout loads in a browser without console errors. The player can move, shift with Q, use both forms at a required obstacle, complete a quest, buy an upgrade and reach a checkpoint. Record manual test results and any remaining issues.


