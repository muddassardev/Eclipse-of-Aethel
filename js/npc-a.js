function buildDialogue(n) {
  const p = G.p, q = G.quests;
  const D = (pages, choices, onDone) => ({ pages, choices, onDone });
  switch (n.id) {
    case 'rowan': {
      if (q.curse.status === 'locked') return D([
        'Ash… you survived the Eclipse Stone. I had given up hope.',
        'The curse split your soul: SOL, the unbreakable blade — and LUNA, the dusk-walker. Press Q to turn between them. Neither alone can save Aethel.',
        'Vael\'Zaroth, the Demon King, sits in the Castle of the Eclipse beyond the peaks. Three Relics once bound him: Courage, Wisdom, Mercy. Gather what you can — the gate will accept two.',
        'Embrace the curse, child. Swap your form (Q), and come back to me whole.'
      ], [{ label: 'Accept the burden', run: () => startQuest('curse') }, { label: 'Ask about the forms', run: () => openDialogue(D(['SOL: heavy sword, shatters cracked walls, pushes great blocks, presses weight plates. Sturdy in battle.\n\nLUNA: swift, spirit bolts (K), dash (Shift), slips narrow gaps, walks on water and spirit bridges — and hears the dead.']), 'Elder Rowan') }]);
      if (q.curse.status === 'active') return D(['The curse answers to your will, not its maker\'s. Press Q — turn the twofold soul, and the first lesson is learned.']);
      return D([
        'You carry both halves well, Ash.',
        'Mira\'s road is plagued with slimes — she pays, and she keeps the Ruin Key. The Sunken Ruins east of the meadow hold the Relic of Courage.',
        'Sister Ivy tends the mountain shrine north of the meadow. And Finn… Finn has carried a grief for fifty years. The dead speak only to Luna. Remember that.'
      ]);
    }
    case 'mira': {
      const trade = { label: 'Trade (shop)', run: openShop };
      if (q.slimes.status === 'locked') return D([
        'A wanderer with two shadows! Perfect. My trade road crawls with meadow slimes and my guards refuse to go out.',
        'Clear five slimes east of the village and I\'ll pay 60 shards — and throw in the Ruin Key and a standing discount.'
      ], [{ label: 'Take the job', run: () => startQuest('slimes') }, trade]);
      if (q.slimes.status === 'active') {
        if (q.slimes.progress >= 5) return D(['The road is quiet again! You beautiful, two-shaped disaster. Here — shards, the Ruin Key, and my discount, forever.'], null,
          () => { p.items.key = true; G.flags.discount = true; doneQuest('slimes', 1, 60); });
        return D(['Slimes squashed: ' + q.slimes.progress + ' of 5. They hop, they split, they ruin trade. East of the village, mind the tall grass.'], [trade]);
      }
      return D(['My best customer — in both shapes. Prices are 20% off for you, always.'], [trade]);
    }
    case 'finn': {
      if (q.locket.status === 'locked') return D([
        'Fifty years ago I loved a woman named Elen. She died in the eclipse\'s first winter, and I… I dropped her silver locket down the old well chamber east of the fence.',
        'The entrance crumbled to a cleft no grown man can pass. I\'m too old, and too wide. But you — they say you have a narrower shape.'
      ], [{ label: 'Promise to retrieve it', run: () => startQuest('locket') }, { label: 'Not now', run: () => {} }]);
      if (q.locket.status === 'active') {
        if (p.items.locket) return D(['That\'s it… that\'s her silver. Oh, Elen.\n\nTake these shards, and an old man\'s blessing. They say her spirit lingers in Whisperwood\'s grove, southwest of here. If half the stories are true… tell her I kept my promise.'], null,
          () => { delete p.items.locket; G.flags.finnDone = true; doneQuest('locket', 1, 50); });
        return D(['The well chamber is just east of the village fence. The gap is narrow — Sol will never fit. Become Luna (Q) and slip through.']);
      }
      return D(['Her spirit rests easier now. Go to the grove, dusk-walker. She\'s been waiting to speak to someone like you.']);
    }
  }
  return buildDialogueB(n);
}
