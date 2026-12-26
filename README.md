# Eclipse of Aethel

**The Twofold Curse** is a top-down browser action-adventure. Explore Aethel as Ash, shift between Sol and Luna, gather the relics and choose how to end Vael’Zaroth’s reign.

## Run

Install Node.js 18 or later, then run

```sh
npm ci
npm start
```

Open http://localhost:3000. The game runs in the browser.

## Cooperative LAN play

Start the server on one computer. On each device on the same local network, open `http://HOST_LAN_IP:3000` using the host computer’s local IP address. Open **Expeditions / Party**, enter a traveler name and the same room code, then join. Rooms support up to eight travelers. Use **Send location ping** to mark your position for the group.

Players see one another and share Waylight survey progress. Combat, enemies, inventory and the main story remain individual in this prototype. Rooms live in server memory and close when everyone leaves. Each player’s local save retains earned expedition progress. Bluetooth pairing and internet matchmaking are not implemented.

## Controls

| Action | Key |
| --- | --- |
| Move | WASD / arrows |
| Strike / spirit bolt | J / K |
| Shift form / dash | Q / Shift |
| Interact | E |
| Potion / ether | 1 / 2 |
| Skills / journal / map | T / I / M |
| Waylight / surveys / vigil | B / O / H |
| Mute / reduced flashes / pause | V / F / Esc |

## Current content

The original story includes Emberfall, Whisperwood, Frostspine, Sunken Ruins and Eclipse Castle, with quests, a shop, skills and three endings. The expansion adds four surveys with 16 form-specific waylights and four optional multi-wave vigils. Complete a survey, return to its final waylight and press H to start its vigil.

The larger campaign described in the specification is a development target. The current build is a prototype and has no verified two-hour or longer playtime.

## Verify

```sh
npm test
```

See [testing notes](docs/testing.md) for browser and LAN playtests.

## Project documents

- [Project specification](PROJECT_SPEC.md)
- [Contributor instructions](AGENTS.md)
- [Coordination and handoffs](COORDINATION.md)

Use separate branches for focused changes and coordinate shared files before editing.

