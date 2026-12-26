# Integration testing

## Automated checks

Install Node.js 18 or later. From the repository root run

```sh
node --test tests/integration.test.cjs
```

The checks parse each JavaScript file and exercise the world builder with fixture locations. They verify dimensions, border tiles, key form barriers, gates and deterministic generation. They do not verify browser rendering or live collision behavior.

## Browser playtest

Once the entry page is available, serve the repository with `python -m http.server 8000` and open `http://localhost:8000`.

- Start a new game and check that the title and HUD render without console errors.
- Move with the displayed controls. Check that walls block movement and the camera follows Ash.
- Press Q in a clear area. Verify the form indicator changes and shared health and inventory persist.
- Visit a narrow gap or spirit bridge as Sol, then as Luna. Confirm the intended form can pass.
- Try a cracked wall as Luna, then use Sol's interaction to open it.
- Accept the Elder's lesson, shift forms and return to confirm the quest completes.
- Visit Mira's shop. Buy an upgrade with sufficient shards and verify the balance and effect. Check that an unaffordable purchase is rejected.
- Spend a skill point and check its effect. Verify a locked prerequisite cannot be purchased.
- Follow the relic objectives and check the seal gate's requirements. Test each available ending in a separate run.
- Check mute, pause and restart. Record any stuck states and whether progress can be recovered.

## Current limitations

The browser entry page and remaining runtime modules are still being integrated. The full playtest has not yet been run. Update this file with the tested commit, browser and results after integration.

## Handoff

Report failures with the commit, location, form, steps to reproduce and expected versus observed behavior. Coordinate fixes with the owner of the affected module.

