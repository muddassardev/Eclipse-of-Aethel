<p align="center">
  <img src="assets/aethel-banner.svg" alt="Eclipse of Aethel — an eclipse over a twilight castle" width="100%">
</p>

<h1 align="center">Eclipse of Aethel</h1>
<p align="center"><em>The Twofold Curse · Browser action-adventure</em></p>
<p align="center">
  <a href="https://muddassardev.github.io/Eclipse-of-Aethel/">Play the solo browser demo</a> ·
  <a href="#getting-started">Run locally</a> ·
  <a href="PROJECT_SPEC.md">Design document</a>
</p>

---

Explore a twilight kingdom as Ash, a traveler who shifts between Sol and Luna. Break stone barriers, cross spirit paths, solve form-based puzzles and decide how to end the Demon King’s reign.

## What’s playable

- A connected world spanning Emberfall, Whisperwood, Frostspine, Sunken Ruins and Eclipse Castle
- Form switching, exploration, encounters, puzzles and checkpoints
- Quests, a merchant, equipment upgrades and three skill branches
- Three ending routes and four Waylight surveys with optional multi-wave vigils
- LAN rooms for up to eight players with visible travelers, pings and shared survey progress

The public browser demo is solo. LAN rooms require the local Node server. Combat, inventory and the main story are individual in the current build.

## Getting started

Install Node.js 18 or later, then run from the repository folder.

```sh
npm ci
npm start
```

Open `http://127.0.0.1:3000`. For LAN play, have each traveler open `http://HOST_LAN_IP:3000` on the same network, then choose **Expeditions / Party** and enter the same room code. Keep the host server running.

## Controls

| Action | Keys |
| --- | --- |
| Move | WASD or arrows |
| Strike / spirit bolt | J / K |
| Shift form / dash | Q / Shift |
| Interact | E |
| Potion / ether | 1 / 2 |
| Skills / journal / map | T / I / M |
| Waylight / surveys / vigil | B / O / H |
| Mute / reduced flashes / pause | V / F / Esc |

Touch controls are available on small screens. Open the field guide in the game for first steps.

## Project structure

| Path | Purpose |
| --- | --- |
| `js/` | Canvas rendering, world data, simulation, quests and UI |
| `server/` | LAN room state and cooperative survey routes |
| `assets/` | Original project artwork and page styling |
| `tests/` | Simulation, browser boot and HTTP checks |
| `scripts/` | Static demo build |
| `docs/` | Playtest guidance |

```sh
npm test
npm run lint
npm run build:demo
```

The static build is written to `dist/`. To enable the public demo, select **Settings → Pages → GitHub Actions**. The [release guide](docs/releasing.md) covers deployment and the portfolio setup.

## Project notes

This is an AI-assisted game development project. The repository records the design, implementation and testing work. The larger campaign in the design document is a roadmap; the current prototype’s full playtime has not been measured.

- [Project specification](PROJECT_SPEC.md)
- [Testing and playtest checklist](docs/testing.md)
- [Contributor guide](AGENTS.md)
- [Coordination and handoffs](COORDINATION.md)

No open-source license has been selected. Contact the repository owner for reuse permission.
