'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   npc-b.js : mountain shrine, spirit grove, wounded knight, ending choice
   ============================================================ */

function buildDialogueB(n) {
  const p = G.p, q = G.quests;
  const D = (pages, choices, onDone) => ({ pages, choices, onDone });
  switch (n.id) {
    case 'ivy': {
      if (q.beacon.status === 'locked') return D([
        'Hold, traveler. The mountain wind carries two heartbeats — one bright as forge-fire, one cool as dusk.',
        'Three unlit braziers guard Frostspine Lake: one across the spirit bridge on the island, one beyond the narrow west cleft, and one along the high northeast ridge.',
        'Steel cannot wake them. As Luna, strike each brazier with a spirit bolt (K) to ignite its flame — and the pedestal south of the lake will surrender the Relic of Wisdom.'
      ], [
        { label: 'Light the beacons', run: () => startQuest('beacon') },
        { label: 'About the cracked gate', run: () => openDialogue(D(['The boulder gate just north of here is cracked clean through. Shift into Sol (Q) and strike it with your heavy blade (J) to open the ascent.']), 'Sister Ivy') }
      ]);
      if (q.beacon.status === 'active') {
        if (p.items.wisdom) return D([
          'You lit the ancient fires and claimed Wisdom! The mountain remembers your footsteps, twin-souled wanderer.',
          'Take these shards and my blessing. Two Relics will unseal the Castle Gate — three will let you bind Vael’Zaroth as the old sages did.'
        ], null, () => doneQuest('beacon', 1, 40));
        return D(['Braziers lit: ' + litCount() + ' of 3.\n• Island across the spirit bridge (Luna)\n• West chamber past the narrow cleft (Luna)\n• High northeast ridge\nUse spirit bolts (K) as Luna to ignite them.']);
      }
      return D(['The lake glows softly beneath your beacons. May Wisdom steady both halves of your soul.']);
    }

    case 'elen': {
      if (p.form !== 'luna') {
        return D([
          'A chill whisper stirs the grove, just beyond Sol’s hearing.',
          'Only Luna’s dusk-touched spirit can perceive and speak with the dead. Press Q to shift into Luna and try again.'
        ]);
      }
      if (!G.flags.spiritTruth) {
        const opening = G.flags.finnDone
          ? 'You brought him my locket… fifty years of silence, softened in an instant. Thank you, dusk-walker.'
          : 'You hear me… most living ears hear only wind in the pines. Finn still keeps watch in Emberfall, doesn’t he?';
        return D([
          opening,
          'Listen closely before you climb to the Castle of the Eclipse. The songs lie about Vael’Zaroth.',
          'He was not born a demon. A century ago he was a hero who touched the Eclipse Stone first — and bore the twofold curse alone until it tore him apart.',
          'If you learn Twin Harmony in the Concord branch (T), you can share his curse instead of slaying him. Remember that truth.'
        ], [
          {
            label: 'Carry the Spirit’s Truth',
            run: () => {
              G.flags.spiritTruth = true;
              if (q.truth.status !== 'done') {
                q.truth.status = 'active';
                doneQuest('truth', 1, 0);
              }
              toast('Spirit’s Truth learned — Mercy path unlocked with Twin Harmony', '#8fe8a0');
            }
          }
        ]);
      }
      return D([
        'Tell Finn I wait beneath quiet leaves, not in sorrow.',
        'And when the King kneels before you, remember: Concord and Twin Harmony (T) open the Path of Mercy.'
      ]);
    }

    case 'kaelen': {
      if (G.flags.kaelenState === 'spared') {
        return D([
          'You spared a blade sworn to the eclipse. Carry the Relic of Mercy inside.',
          'My liege hides behind shadow, yet beneath the horns he is only a soul crushed by carrying Sol and Luna alone. Choose wisely, Ash.'
        ]);
      }
      if (G.flags.kaelenState === 'slain') {
        return D(['Only shattered eclipse armor remains in the courtyard dust.']);
      }
      return D([
        'A wounded Eclipse Knight leans against the courtyard wall, breathing hard.',
        '“My sword is broken… Finish it, traveler, or walk away. I have guarded the Relic of Mercy long enough. Whatever you choose here cannot be undone.”'
      ], [
        {
          label: 'Spare him (receive Relic of Mercy)',
          run: () => {
            G.flags.kaelenState = 'spared';
            G.p.items.mercy = true;
            G.flags.mercyClue = true;
            SFX.chime();
            burst(center(n.x), center(n.y), '#8fe8a0', 22, 140);
            toast('Relic of Mercy obtained! (' + relicCount() + '/3)', '#8fe8a0');
          }
        },
        {
          label: 'Strike him down (warning: irreversible)',
          run: () => openDialogue(D([
            'Warning: Slaying Kaelen is permanent and forfeits the Relic of Mercy in this courtyard, which blocks the Seal ending.',
            'Are you certain you want to strike him down for his shards and combat experience?'
          ], [
            {
              label: 'Confirm: Slay him (+90 shards, +60 XP)',
              run: () => {
                G.flags.kaelenState = 'slain';
                G.p.gold += 90;
                gainXp(60);
                SFX.smash();
                burst(center(n.x), center(n.y), '#e05555', 22, 150);
                toast('Kaelen fell. +90 shards, +60 XP.', '#e05555');
              }
            },
            { label: 'Step back', run: () => {} }
          ]), 'Warning — Irreversible Choice')
        },
        { label: 'Leave for now', run: () => {} }
      ]);
    }
  }
  return D(['The winds of Aethel drift past in silence.']);
}

function getEndingOptions() {
  const rels = relicCount();
  const hasSeal = rels >= 3;
  const hasMercy = Boolean(G.flags.spiritTruth && has('twinHarmony'));
  return [
    {
      id: 'blade',
      title: 'I. The Path of the Blade',
      color: '#e05555',
      unlocked: true,
      req: 'Always open — strike Vael’Zaroth down.',
      note: 'Sunlight returns, though Ash keeps the twofold curse.'
    },
    {
      id: 'seal',
      title: 'II. The Path of the Seal',
      color: '#5fb8e8',
      unlocked: hasSeal,
      req: hasSeal ? 'Ready — all 3 Relics gathered.' : 'Locked — requires all 3 Relics (' + rels + '/3).',
      note: 'Binds the King and lifts the curse from Ash.'
    },
    {
      id: 'mercy',
      title: 'III. The Path of Mercy',
      color: '#8fe8a0',
      unlocked: hasMercy,
      req: hasMercy
        ? 'Ready — Spirit’s Truth & Twin Harmony mastered.'
        : 'Locked — needs ' + (!G.flags.spiritTruth ? 'Spirit’s Truth (Elen as Luna)' : '') + (!G.flags.spiritTruth && !has('twinHarmony') ? ' + ' : '') + (!has('twinHarmony') ? 'Twin Harmony skill (T)' : '') + '.',
      note: 'Shares the curse so neither bearer walks alone.'
    }
  ];
}
