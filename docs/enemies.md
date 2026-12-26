# Enemy module (`js/enemies.js`) — AET-04

Owner: Workbuddy AI (Kimi K3.2) · Branch: `agent/workbuddy-ai/aet-04-enemies`

`js/enemies.js` owns enemy AI state machines, encounter data helpers, combat
modifiers, boss phases, telegraph overlays and bestiary data. It is a plain
classic script (no build step) that exposes `window.AethelEnemies` and also
exports the same object via `module.exports` for headless Node tests.

## Load order

`index.html` loads the module between world/data and story:

```
js/world.js -> js/data.js -> js/enemies.js -> js/story.js -> ...
```

`story.js` calls `buildMap()` at top level and `buildMap()` reads `SPAWNS`,
`NPCS`, `CHESTS`, `CRYSTALS`, `BRAZIERS`, `PEDESTAL`, so those constants live in
`js/data.js` (loaded first). `enemies.js` only reads them lazily at runtime.

## Public API (`window.AethelEnemies`)

| Member | Purpose |
| --- | --- |
| `version` | `'2.0.0'` |
| `PROFILES` | Per-type tuning: aggro radius, leash, wind-up, recovery, cooldown, poise, role/weakness text. |
| `ARENAS` | Pixel bounds for `golemKing` (`tx 89..102, ty 45..74`) and `demonKing` (`tx 93..114, ty 11..24`). |
| `updateEnemies(dt, state)` | Main tick: summons cleanup, sleeping far enemies, stun, leashing, safe zones, state handlers, bump damage, boss branch. Called by `game.js`'s `updateEnemies(dt)` wrapper. |
| `modifyDamage(e, amount, isMagic, isSol, state)` | Incoming damage pipeline: knight shield, form matchups, punish-window multipliers, Curse Resonance / Twin Surge. |
| `afterDamage(e, hpBefore, amount, isMagic, isSol, state)` | Post-hit bookkeeping: kill stats, coaching toasts, knockback impulse, poise stagger. |
| `onBossKneel(state)` | Clears summons, lock and stale telegraphs when Vael'Zaroth kneels. |
| `resetOnRespawn(state)` | On checkpoint respawn: removes summons, clears `goLock`/`dkLock`, reopens a previously opened `ruinArena` door, returns nearby enemies home. |
| `removeSummons(state)` | Drops all summoned minions. |
| `drawGroundFx(ctx, state)` | Purely cosmetic: attack lanes, slam rings, crash daze marks. |
| `drawOverheadFx(ctx, state)` | Purely cosmetic: wind-up glints, health pips, boss phase FX. |
| `hasLineOfSight(x1, y1, x2, y2, state)` | Tile raycast used for aggro and archer aim. |
| `getBestiary(state)` | Rows for the Journal → Bestiary tab (name, role, weakness, kills, form tag). |
| `resetEnemyTransient(e)` | Clears per-fight transient state on an enemy (state, timers, stun, knockback). |
| `__setSeed(n)` | Seeds the deterministic AI RNG (`0` restores `Math.random`); used by tests. |
| `__bindData({ ENEMY_DEFS, NPCS, CRYSTALS, DOORS })` | Lets CommonJS/VM tests share top-level `const` data with the module. |

Enemy objects remain plain JSON-friendly data; `game.js`, `sprites.js` and
`render.js` keep reading `id, type, d, x, y, hx, hy, hp, maxHp, t, flash, tele,
state, cd, vx, vy, stun`. Internal timers live in `e.ai`.

## Integration hooks touched in shared files

The prototype on `main` was a minimal baseline; AET-04 upgraded these files
directly (owner authorization: "update them, not keep same necessarily"):

- `js/data.js` — added `imp` (Gloom Imp) and `boar` (Dusk Boar); tuned boss HP
  (`golemKing` 34, `demonKing` 52); added `weakSol` to stone enemies; added 50
  curated `SPAWNS`; updated the `ballad` quest text.
- `js/game.js` — `updateEnemies` delegates to the module; `damageEnemy` calls
  `modifyDamage` / `afterDamage`; Golem King kill sets `golemKingSlain`, opens
  `ruinArena` and pushes the Relic of Courage only once; arena lockdown closes
  the plate door and records `arenaDoorWasOpen`; respawn calls
  `resetOnRespawn`; save/load persists `deadIds`; projectiles stop on doors and
  `F`; attacks/bolts skip enemies still spawning or kneeling.
- `js/sprites.js` — `drawEnemy` telegraph poses for every type (incl. new
  `imp` / `boar` art), dead-enemy skip, summon fade-in; `drawPlayer` softer
  i-frame alpha that respects `reducedFlash`.
- `js/render.js` — draws ground/overhead FX and culls dead enemies.
- `js/ui.js` — fourth Journal tab "Bestiary" (`1`–`4` keys in the inventory).
- `index.html` — loads `js/enemies.js` after `js/data.js`, before `js/story.js`.
- `package.json` — `test` runs integration + enemy suites; `lint` checks
  `js/enemies.js`.

## Enemy roster and counters

| Type | HP | Role | Telegraph → punish | Form lean |
| --- | --- | --- | --- | --- |
| `slime` | 3 | Melee timing lesson | Flattens 0.46 s → hop lunge 0.24 s → 0.82 s recovery | Both |
| `bat` | 3 | Erratic swooper | Hover 0.40 s → fast swoop → 0.72 s recovery; ignores water/gaps | Both |
| `boar` | 8 | Line charger | 0.85 s pawing wind-up → 0.95 s straight charge; hitting a wall stuns it 2.2 s | Both |
| `skeleton` | 6 | Armored melee | 0.50 s raise → slash → 0.88 s recovery | Sol (+1, magic halved) |
| `archer` | 5 | Kiting marksman | 0.80 s draw line, aim locks late → arrow → 1.15 s recovery | Both (rush or Luna bolt) |
| `wraith` | 5 | Veiled spirit caster | 0.72 s glow → orb → 1.10 s recovery | Luna only (steel immune) |
| `imp` | 4 | Orb lobber | Side-hop 0.66 s → orb → 0.92 s recovery | Both |
| `golem` | 11 | Heavy guardian | 0.80 s slam ring (r 72) or boulder → 1.55 s recovery | Sol (+1) |
| `knight` | 10 | Shielded duelist | Cleave 0.56 s; front shield blunts steel ×0.35, guard breaks on 3rd frontal Sol hit or `powerStrike`; flank/recovery full damage | Sol (or flank) |
| `golemKing` | 34 | Boss — Relic of Courage | Slam ring r 94; fan; phase II at 55% adds wall-crashing Royal Charge | Sol punishes recovery |
| `demonKing` | 52 | Final boss — Vael'Zaroth | 3 phases at 64% / 32% HP; patterns `fan`, `nova` (safe wedges), `triplets`, `blink` (safe-gap ring); bounded summons (cap 2 alive, max 2 casts) | Alternate Sol ↔ Luna |

### Boss details

- **Golem King** — arena `tx 89..102, ty 45..74`. Entering locks `goLock`, closes
  `ruinArena` (restored on respawn), and the fight runs slam / fan / (phase II)
  charge. At 55% HP it roars into phase II. Death drops the Relic of Courage
  (once) and reopens the arena door.
- **Vael'Zaroth** — throne arena `tx 93..114, ty 11..24`. Phase banners at 64%
  and 32% HP; each phase transition summons at most 2 minions and the whole
  fight allows at most 2 summon waves (`SUMMON_CAP`, `SUMMON_CASTS_MAX`).
  **Curse Resonance**: repeated hits from the same form build up to 24%
  resistance; alternating forms (≥2 hits of one form, then the other) triggers
  **Twin Surge** (+2 damage). A single form can still win — it is only slower.
  At 0 HP he kneels (`state = 'kneel'`, `dkLock = false`) and `G.mode = 'choice'`
  opens the ending screen: Blade always available, Seal needs 3 Relics, Mercy
  needs `spiritTruth` + `twinHarmony`.

## Form-matchup rules (applied once, in `modifyDamage`)

| Rule | Effect |
| --- | --- |
| `resistMagic` | Magic damage ×0.5 (Bone Sentinel). |
| `weakSol` | Sol steel (`isSol && !isMagic`) +1 damage (skeleton, golem, Golem King). |
| `armor` | Non-Sol sword strikes ×0.6 (golem, knight, Golem King). |
| `immuneSteel` | Steel deals 0; `game.js` prints "Immune! (Luna K)" (wraith). |
| Recovery / daze | ×1.25 in `recover`; ×1.5 when `dazed` (boar wall crash). |

`game.js` no longer re-applies `resistMagic` / `weakSol` / `armor` after
`modifyDamage` (they live in one place so headless checks match live play).
`spiritSight` (+1 Luna bolt on wraiths) stays in `game.js` as a shop upgrade.

## Encounter design

`SPAWNS` in `js/data.js` places 50 enemies:

- **Verdant Meadow** — 8 slimes reachable on foot for Mira's slime quest, plus
  boar / archer / skeleton / bat on the outskirts.
- **Whisperwood** — bats, slimes, wraiths, a skeleton and a boar; Elen's grove
  is kept clear.
- **Frostspine Peaks** — beyond the Sol cracked-boulder gate: golems, wraiths,
  bats, archer, slimes.
- **Sunken Ruins** — west/middle halls: skeletons, imp, archer, knight, wraith,
  golem; puzzle lane and treasury kept clear.
- **Golem King arena** — `golemKing` at (95, 58).
- **Castle approach & courtyard** — knights, archers, boar, wraith, golem,
  skeleton, imp; Kaelen and the courtyard crystal kept approachable.
- **Throne room** — `demonKing` at (103, 15).

Safe zones: Emberfall village `tx 9..35, ty 37..55`, save-crystal sanctuary
radius 46, NPC personal space 32. Enemies leash to their home (`PROFILES[t].leash`)
and walk back without dealing damage; far enemies (>640 px) sleep.

## Tests

```sh
npm test          # tests/integration.test.cjs + tests/enemies.test.cjs
npm run lint      # node --check on server + core js modules
node --test tests/enemies.test.cjs
```

`tests/enemies.test.cjs` (19 tests) covers: profile/bestiary coverage, spawn
validity, form-gated reachability (Luna-only brazier, ≥5 reachable slimes),
damage modifiers, knight shield/flank/guard-break, recovery/daze/knockback,
slime lunge, boar crash daze, wraith veiled/revealed, sanctuary/leash, Vael'Zaroth
phases/summons/kneel, Curse Resonance, Golem King phase II + door unlock,
`resetOnRespawn`, deterministic update, all 11 types ticking across states,
`index.html` script order, and two full-engine VM fights (Vael'Zaroth → `choice`;
Golem King → Relic of Courage + reopened door).

## Manual browser checks (not yet automated)

1. `npm run dev` (or `node server.js`) → open the served page; no console errors.
2. Meadow: slimes telegraph (flatten), lunge, recover; Sol kills faster than Luna bolts.
3. Whisperwood: steel on a wraith shows "Immune! (Luna K)"; shift to Luna (Q), bolt (K).
4. Sunken Ruins: Eclipse Knight front shield blunts steel; flank or break guard with 3 Sol hits; 4th Journal tab shows kills.
5. Golem King: door locks behind you; phase II banner at ~55% HP; death drops the Relic of Courage and reopens the door. Die mid-fight → respawn resets the boss and reopens the arena door.
6. Vael'Zaroth: phase banners at 64% / 32%, max 2 minions, kneel → choice screen; Blade always shown, Seal needs 3 Relics, Mercy needs Truth + Twin Harmony.
7. Resize / reduced-flash toggle: telegraph overlays stay readable.

## Limitations

- Tests run headless (VM sandbox); no automated browser/canvas pixel checks yet.
- Spawn validity was verified with a BFS reachability script in the VM, not by a
  human playthrough of every region.
- Save/load persistence of `deadIds` is covered only by unit-level logic; a
  reload-after-kill browser check is still recommended.
- `ENEMY_TYPES` / `spawnWorld` from the earlier proposal note are not needed by
  the final module: spawns come from `SPAWNS` in `js/data.js` and `game.js`
  builds `G.enemies` from them.
