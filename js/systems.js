/* ---------------- toasts / texts / particles ---------------- */
function toast(msg, color) { G.toasts.push({ msg, color: color || '#e8e2c8', t: 4 }); if (G.toasts.length > 4) G.toasts.shift(); }
function floatText(x, y, txt, color) { G.texts.push({ x, y, txt, color: color || '#fff', t: 1 }); }
function burst(x, y, color, n, spd) {
  for (let i = 0; i < (n || 10); i++) {
    const a = rnd(0, Math.PI * 2), s = rnd(20, spd || 120);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rnd(0.25, 0.6), color, size: rnd(2, 4) });
  }
}

/* ---------------- quests ---------------- */
function questActive(id) { return G.quests[id] && G.quests[id].status === 'active'; }
function startQuest(id) {
  if (G.quests[id].status === 'locked') { G.quests[id].status = 'active'; toast('Quest started: ' + QUEST_DEFS[id].name, '#ffd76a'); SFX.quest(); }
}
function doneQuest(id, sp, gold) {
  G.quests[id].status = 'done';
  if (sp) { G.p.sp += sp; toast('+' + sp + ' skill point', '#9fe89f'); }
  if (gold) { G.p.gold += gold; toast('+' + gold + ' shards', '#ffd76a'); }
  toast('Quest complete: ' + QUEST_DEFS[id].name, '#9fe89f'); SFX.quest();
}
function onKill(type) {
  G.stats.kills++;
  if (questActive('slimes') && type === 'slime') {
    G.quests.slimes.progress++;
    if (G.quests.slimes.progress >= 5) toast('Return to Mira — the road is clear!', '#ffd76a');
  }
}
function onSwap() {
  G.stats.swaps++;
  if (questActive('curse')) doneQuest('curse', 1, 0);
}
function litCount() { return BRAZIERS.filter(b => G.braziers[b.id]).length; }
function lightBrazier(b) {
  if (G.braziers[b.id]) return;
  G.braziers[b.id] = true; SFX.quest(); burst(center(b.x), center(b.y), '#ffb347', 16);
  toast('Brazier lit (' + litCount() + '/3)', '#ffb347');
  if (litCount() === 3 && !G.p.items.wisdom && !G.pickups.some(p => p.kind === 'relic' && p.relic === 'wisdom')) {
    G.pickups.push({ kind: 'relic', relic: 'wisdom', x: center(PEDESTAL.x), y: center(PEDESTAL.y), t: 0 });
    toast('The pedestal south of the lake awakens…', '#8fe8dc');
  }
}

/* ---------------- pickups ---------------- */
function dropLoot(e) {
  const d = e.d;
  const g = irnd(d.gold[0], d.gold[1]);
  const mult = G.p.items.charm ? 1.5 : 1;
  const total = Math.round(g * mult);
  for (let i = 0; i < Math.min(5, Math.ceil(total / 4)); i++)
    G.pickups.push({ kind: 'gold', val: Math.ceil(total / Math.min(5, Math.ceil(total / 4))), x: e.x + rnd(-14, 14), y: e.y + rnd(-14, 14), t: 0 });
  if (Math.random() < 0.22) G.pickups.push({ kind: 'heart', x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), t: 0 });
  if (Math.random() < 0.18) G.pickups.push({ kind: 'mana', x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), t: 0 });
}
function gainXp(n) {
  G.p.xp += n;
  while (G.p.xp >= xpNeed()) {
    G.p.xp -= xpNeed(); G.p.level++; G.p.sp++;
    G.p.hp = Math.min(G.p.maxHp, G.p.hp + 2);
    toast('Level ' + G.p.level + '! +1 skill point (T)', '#9fe89f'); SFX.level();
    burst(G.p.x, G.p.y, '#9fe89f', 20, 160);
  }
}
function collectPickup(p) {
  if (p.kind === 'gold') { G.p.gold += p.val; floatText(p.x, p.y, '+' + p.val, '#ffd76a'); SFX.gold(); }
  else if (p.kind === 'heart') { G.p.hp = Math.min(G.p.maxHp, G.p.hp + 1); floatText(p.x, p.y, '+♥', '#ff6a6a'); SFX.pickup(); }
  else if (p.kind === 'mana') { G.p.mp = Math.min(G.p.maxMp, G.p.mp + 8); floatText(p.x, p.y, '+MP', '#6ab8ff'); SFX.pickup(); }
  else if (p.kind === 'relic') {
    G.p.items[p.relic] = true; SFX.chime();
    toast(ITEM_NAMES[p.relic] + ' obtained! (' + relicCount() + '/3)', '#8fe8dc');
    burst(p.x, p.y, '#8fe8dc', 26, 180);
    if (p.relic === 'wisdom' && questActive('beacon')) toast('Return to Sister Ivy.', '#ffd76a');
  } else if (p.kind === 'item') {
    G.p.items[p.item] = true; SFX.quest(); toast(ITEM_NAMES[p.item] + ' obtained!', '#8fe8dc');
    if (p.item === 'locket' && questActive('locket')) { G.quests.locket.progress = 1; toast('Bring the locket back to Finn.', '#ffd76a'); }
  }
}
