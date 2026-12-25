# Eclipse of Aethel — The Twofold Curse

A Zelda-inspired top-down action-adventure that runs entirely in your browser. No engine, no dependencies, no build step — pure HTML5 canvas and hand-written vanilla JavaScript.

**Play it here:** https://muddassardev.github.io/Eclipse-of-Aethel/

## The Story

A hundred years ago the Demon King **Vael'Zaroth** swallowed the sun above Aethel. You are **Ash**, a wanderer who touched the Eclipse Stone and survived — but the curse split your soul in twain. With a single key you turn between two bodies, two genders, two ways of being in the world:

| | ☀ **SOL** (he/him) | ☾ **LUNA** (she/her) |
|---|---|---|
| **Combat** | Heavy sword, high damage, wide arc | Fast light strikes + spirit bolts (mana) |
| **Defense** | Innate armor, sturdy | Fragile, but quick |
| **Strength** | Pushes great blocks, presses weight plates | — |
| **Destruction** | Smashes cracked walls (`Power Strike` breaches reinforced ones) | — |
| **Mobility** | — | Dash, slips narrow gaps, walks on water |
| **Spirit** | — | Crosses invisible spirit bridges, speaks with the dead |

Neither form alone can save Aethel. Every dungeon, shrine and quest is built so that **both halves of the curse are required**.

## Features

- **A hand-built open world** — Emberfall Village, Verdant Meadow, Whisperwood forest, Frostspine Peaks, the Sunken Ruins dungeon, and the Castle of the Eclipse.
- **Form-gated exploration & puzzles** — block-and-plate doors, cracked and reinforced walls, narrow clefts, water crossings, invisible spirit bridges, braziers only spirit fire can light.
- **Skill tree (T)** — Sol branch (Power Strike, Whirlwind, Stone Skin, Earthshaker), Luna branch (Mana Flow, Arcane Bolt+, Phase Dash, Spirit Sight), Shared branch (Vitality, **Twin Harmony** — swap mid-combo to unleash a Twin Burst nova).
- **Shop upgrades** — potions, ether, heart containers, whetstones, talismans, the Ruin Key, a lucky charm, mana crystals. Earn a permanent discount with a quest.
- **8 enemy types + 2 bosses** — slimes, bats, skeletons (weak to Sol's smash, resist magic), wraiths (immune to steel — only Luna's magic bites), archers, golems (armored), demon knights, the **Golem King** and **Vael'Zaroth** himself.
- **6 quests** with dialogue, choices and rewards — including a spirit only Luna can perceive, and a wounded demon knight you may spare or slay.
- **XP, levels, skill points, shards, save crystals**, death and respawn, autosave + manual save, a world map and a journal.
- **Three viable paths to victory**, driven by your playstyle and choices:
  1. **The Blade** — grow strong and strike the Demon King down. Always open.
  2. **The Seal** — gather all three Relics (Courage, Wisdom, Mercy) and bind him as the old sages did.
  3. **Mercy** — learn the Spirit's Truth, master Twin Harmony, and share the curse instead of ending it.

  The Seal Gate opens with any **two** Relics — but the ending you can choose depends on the road you walked. Your save survives each ending, so you can return and walk another path.

## Controls

| Key | Action |
|---|---|
| WASD / Arrows | Move |
| J (or Z) | Attack |
| K (or X) | Spirit bolt (Luna) |
| **Q** | **Swap between Sol and Luna** |
| Shift | Dash (Luna) |
| E / Enter | Interact, talk, confirm |
| T | Skill tree |
| I | Journal (stats, items, quests) |
| M | World map |
| 1 / 2 | Drink potion / ether |
| Esc | Pause (save, mute, quit) |
| V | Mute |

## Run locally

No build step. Either open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Tests

A headless smoke test boots the game with a stubbed DOM and simulates real play — movement, form swaps, form-gated terrain, combat, the block/plate puzzle, relics, shop, skills, dialogue, save/load, all three ending gates, death/respawn, and a 600-frame soak:

```sh
node test/smoke.js   # 45 assertions
```

## Deployment

Every push to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml` (the workflow enables Pages automatically on first run).

## Tech

Pure HTML5 canvas + vanilla JS, procedural vector art, WebAudio synth SFX, `localStorage` saves. Deterministic world generation from a seeded PRNG.
