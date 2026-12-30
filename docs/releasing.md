# Release and portfolio guide

## Publish the solo demo

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open **Actions → Test and publish browser demo** and run the workflow on `main`, or push a commit to `main`.
4. When the deployment succeeds, open its deployment URL. Confirm the title screen, a new journey, shifting, saving and the field guide work.
5. Add the live URL to the repository’s About section and pin the repository on your profile.

The expected project URL is `https://muddassardev.github.io/Eclipse-of-Aethel/`. The Actions deployment supplies the authoritative URL. Pages serves the solo build. LAN rooms require `npm start` on a host computer.

## Portfolio presentation

Suggested repository description

> AI-assisted browser action-adventure with dual-form exploration, branching quests and cooperative LAN surveys.

Suggested topics are `javascript`, `canvas`, `game-development`, `action-adventure` and `multiplayer`.

Show the original concept, explain the form mechanics and describe your own direction and testing contributions accurately. The project uses AI assistance. Add gameplay screenshots or a short recording captured from a real play session when available.

## Release checks

Run `npm ci`, `npm test`, `npm run lint` and `npm run build:demo`. Follow the [playtest checklist](testing.md) before describing a release as complete. The automated checks cover simulation and HTTP behavior. Visual and multi-device playtesting remain separate.

