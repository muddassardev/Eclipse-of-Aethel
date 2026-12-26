# Integration testing

## Automated checks

Install Node.js 18 or later and run

```sh
npm ci
npm test
```

The suite checks script syntax, map landmarks, expedition placement, room capacity, shared progress, form requirements, pings and session expiry. A simulated browser boots the scripts and exercises a survey and vigil. An HTTP smoke test starts a local server and joins two travelers.

These checks do not replace real browser or multi-device playtesting.

## Browser playtest

Run `npm start` and open `http://localhost:3000`.

- Start a new game and check movement, camera, form shifting and collision.
- Speak to Rowan and Mira. Complete a quest, buy an upgrade and spend a skill point.
- Open the survey journal with O. Approach a marked waylight, shift to the required form and press B.
- Finish all four waylights in a chapter. Press H at its final waylight and finish the vigil. Check the rewards and save at a crystal.
- Die during a vigil and verify the encounter resets without losing completed surveys.
- Test each relic route and ending in separate saves.
- On two devices on the same LAN, open the host's local address and join the same room. Check avatar movement, pings, shared waylights, room departure and reconnection.
- Verify mute, reduced flashes and touch controls. Record the browser, commit and any failures.

## Known limits

Combat and story state are individual in the current LAN prototype. Rooms are held in host memory. A host restart ends the room. The automated browser check uses a simulated canvas and does not verify visual appearance.

