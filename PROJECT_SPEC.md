# Project specification

## Vision

Eclipse of Aethel: The Twofold Curse is a browser-based, top-down action-adventure. Ash touched the Eclipse Stone and now shifts between Sol and Luna, two gendered forms of one traveler. The Demon King Vael'Zaroth has held Aethel in twilight for a century. Explore its settlements and wilderness, master both forms, gather allies and relics, and choose how to confront him.

## Design pillars

- **Complementary forms.** Switch freely to combine strengths. Both forms share health, inventory, quests and progression.
- **Readable exploration.** Mark obstacles with shapes, text and color. Place safe switching space near mandatory barriers.
- **Multiple routes.** Support direct confrontation, relic collection and reconciliation. Keep baseline routes available without purchases.
- **Accessible action.** Provide clear telegraphs, remappable controls, mute, reduced flashes and visual alternatives to sound cues.

## Forms

Sol is the masculine day form, associated with strength and radiant force. Sol can break marked stone barriers and move heavy mechanisms. Luna is the feminine night form, associated with speed and spirit magic. Luna can cross marked water routes and hear the dead. These abilities come from the magical curse and do not define real-world genders. Allow players to choose Ash's presentation and pronouns independently where practical.

Press Q to shift. Preserve position and reject shifts into invalid terrain with a clear prompt. Use contextual interaction prompts for form-specific obstacles. Both forms must contribute to mandatory progression.

## World and story

The Eclipse Stone split Ash's soul after Vael'Zaroth swallowed the sun. Emberfall provides a safe hub with a merchant, the Elder and quest givers. The surrounding roads, forest, lake and ruins contain hidden routes and three relics of Courage, Wisdom and Mercy. The Castle of the Eclipse lies beyond the Seal Gate.

The Elder explains the relics and the history of the Stone. Clues reveal that the King was once a curse-bearer himself. The final choice reflects how Ash has learned to handle the curse.

## Routes and endings

- **Direct:** reach the castle and defeat the King through action. Ash restores sunlight while retaining the curse.
- **Seal:** collect all three relics and bind the King. The curse lifts and the kingdom begins rebuilding.
- **Mercy:** uncover the King's history and earn the option to share the curse. Ash and the former King can seek a new balance.

Each route must be viable. Explain requirements in the journal and avoid irreversible choices without a warning. The direct and seal routes defeat the King's rule, while the mercy route ends it through reconciliation.

## Enemies and encounters

Use distinct, readable patterns and recovery windows. Slimes teach movement and timing. Spirit creatures reveal themselves through Luna's awareness. Stone guardians favor Sol's force. Later encounters combine patterns and invite shifting. The King changes patterns between phases. Balance all required encounters around baseline abilities.

## Quests

- **The Twofold Curse:** teach shifting and unlock the journey.
- **Clear the Road:** help Mira by resolving the slime encounter objective.
- **The Beacon:** assist Sister Ivy with the lake's braziers to uncover Wisdom.
- **The Lost Locket:** recover Finn's locket and return it.
- **The Ballad of Ash:** collect the relics and confront Vael'Zaroth.

Track quest state, objectives and rewards in a journal. Side quests provide resources, clues and relationships. Main progression must remain recoverable if an optional quest is skipped.

## Progression and shop

Earn experience and skill points through levels and quests. The skill tree should expose three branches with prerequisite links.

| Branch | Example entry | Example follow-up |
| --- | --- | --- |
| Sol | Increased force | Improved stagger |
| Luna | Longer dash | Wider spirit awareness |
| Concord | Faster shifting | Brief protection after shifting |

Spend shards at the Emberfall shop on restoratives, capacity upgrades and optional improvements. Display prices and current balance. Baseline form abilities remain free. Tune prices and rewards through playtesting and document changes.

## Implementation direction

The existing prototype uses browser JavaScript and Canvas. Preserve its modular `js/` files and integrate additions with the existing global state and script load order. Confirm the entry page and initialization order before expanding the prototype. Keep rendering, world data, story, systems and input responsibilities clear.

## First playable milestone

Provide a browser entry page that loads the existing modules in the correct order. The player can move, shift with Q, interact with a Sol obstacle and a Luna route, complete a quest, buy an upgrade and reach a checkpoint. Include a visible health/form HUD and clear prompts. Verify a fresh checkout in a browser and record test steps.

## Assets and scope

Use original or properly licensed art and audio. Record attribution and licenses for third-party material. Avoid copying recognizable characters, maps or music from other games.

