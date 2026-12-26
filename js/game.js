'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   game.js : game state, simulation, input routing, save/load
   ============================================================ */

const SAVE_KEY = 'eclipse_of_aethel_save_v1';
let G = null;
let lastFrame = 0;

function tileAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return 'T';
  return map[ty][tx];
}
function setTile(tx, ty, c) {
  if (tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H) map[ty][tx] = c;
}
function doorAtTile(tx, ty) {
  return DOORS.find(d => d.x === tx && d.y === ty) || null;
}
function has(skillId) { return Boolean(G && G.p && G.p.skills && G.p.skills[skillId]); }
function xpNeed() { return 40 + (G.p.level - 1) * 30; }
function relicCount() { return ['courage', 'wisdom', 'mercy'].filter(r => G.p.items[r]).length; }
function isPlatePressed(pl) {
  const px = center(pl.x), py = center(pl.y);
  if (G.p.form === 'sol' && dist(G.p.x, G.p.y, px, py) < 20) return true;
  return G.blocks.some(b => dist(b.x, b.y, px, py) < 18);
}

function createInitialState() {
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quests = {};
  Object.keys(QUEST_DEFS).forEach(id => { quests[id] = { status: id === 'ballad' ? 'active' : 'locked', progress: 0 }; });
  const enemies = SPAWNS.map((s, idx) => {
    const d = ENEMY_DEFS[s.type];
    return {
      id: 'e' + idx, type: s.type, d,
      x: center(s.x), y: center(s.y), hx: center(s.x), hy: center(s.y),
      hp: d.hp, maxHp: d.hp, t: rnd(0, 6),
      flash: 0, tele: 0, state: 'idle', cd: rnd(0.5, 1.5), vx: 0, vy: 0, stun: 0
    };
  });
  return {
    mode: 'title',
    introIdx: 0,
    ending: 'blade',
    time: 0,
    shake: 0,
    bossIntro: 0,
    flashHint: null,
    cam: { x: 0, y: 0 },
    p: {
      x: center(20), y: center(48), fx: 0, fy: 1, form: 'sol',
      hp: 6, maxHp: 6, mp: 24, maxMp: 24,
      gold: 20, level: 1, xp: 0, sp: 1,
      inv: { potion: 2, ether: 1 },
      items: {},
      skills: {},
      atkAnim: 0, atkCd: 0,
      dashT: 0, dashCd: 0, dashDx: 0, dashDy: 0,
      invuln: 0, swapFlash: 0, swapCd: 0, comboT: 0, shieldT: 0,
      pronoun: 'form'
    },
    quests,
    flags: {
      gateOpen: false, goLock: false, dkLock: false,
      discount: false, finnDone: false, spiritTruth: false,
      kaelenState: null, mercyClue: false, reducedFlash: Boolean(prefersReduced)
    },
    doors: {},
    braziers: {},
    chests: {},
    shopBuys: {},
    blocks: BLOCKS_INIT.map(b => ({ id: b.id, x: center(b.x), y: center(b.y) })),
    enemies,
    projectiles: [],
    pickups: [],
    particles: [],
    texts: [],
    toasts: [],
    dlg: null,
    checkpoint: { id: 'emberfall', name: 'Emberfall Plaza', x: center(24), y: center(41) },
    stats: { kills: 0, swaps: 0, deaths: 0 }
  };
}

function resetDynamicMapTiles() {
  map.length = 0;
  buildMap();
}

function hasSavedGame() {
  try { return Boolean(localStorage.getItem(SAVE_KEY)); } catch (e) { return false; }
}

function saveGame() {
  try {
    const payload = {
      p: G.p,
      quests: G.quests,
      flags: G.flags,
      doors: G.doors,
      braziers: G.braziers,
      chests: G.chests,
      shopBuys: G.shopBuys,
      blocks: G.blocks,
      checkpoint: G.checkpoint,
      stats: G.stats,
      brokenTiles: G.brokenTiles || [],
      deadBosses: G.enemies.filter(e => e.d.boss && e.hp <= 0).map(e => e.type),
      deadIds: G.enemies.filter(e => e.hp <= 0 && !e.summoned).map(e => e.id)
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (e) { /* storage unavailable */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    resetDynamicMapTiles();
    G = createInitialState();
    Object.assign(G.p, s.p);
    G.quests = s.quests || G.quests;
    G.flags = Object.assign(G.flags, s.flags || {});
    G.doors = s.doors || {};
    G.braziers = s.braziers || {};
    G.chests = s.chests || {};
    G.shopBuys = s.shopBuys || {};
    if (s.blocks) G.blocks = s.blocks;
    if (s.checkpoint) G.checkpoint = s.checkpoint;
    if (s.stats) G.stats = s.stats;
    G.brokenTiles = s.brokenTiles || [];
    G.brokenTiles.forEach(([tx, ty, c]) => setTile(tx, ty, c));
    if (Array.isArray(s.deadIds)) {
      G.enemies.forEach(e => { if (s.deadIds.includes(e.id)) e.hp = 0; });
    }
    if (Array.isArray(s.deadBosses)) {
      G.enemies.forEach(e => { if (s.deadBosses.includes(e.type)) e.hp = 0; });
    }
    if (litCount() === 3 && !G.p.items.wisdom) {
      G.pickups.push({ kind: 'relic', relic: 'wisdom', x: center(PEDESTAL.x), y: center(PEDESTAL.y), t: 0 });
    }
    centerCam(true);
    return true;
  } catch (e) {
    return false;
  }
}

function startNewGame() {
  resetDynamicMapTiles();
  const prevPronoun = G && G.p ? G.p.pronoun : 'form';
  const prevReduced = G && G.flags ? G.flags.reducedFlash : false;
  G = createInitialState();
  G.p.pronoun = prevPronoun;
  G.flags.reducedFlash = prevReduced;
  G.brokenTiles = [];
  G.mode = 'intro';
  G.introIdx = 0;
  SFX.chime();
  centerCam(true);
}

function continueGame() {
  if (loadGame()) {
    G.mode = 'play';
    toast('Welcome back to ' + G.checkpoint.name + '.', '#8fe8dc');
    SFX.quest();
  } else {
    startNewGame();
  }
}

function advanceIntro() {
  if (G.introIdx < INTRO_SLIDES.length - 1) {
    G.introIdx++;
    SFX.pickup();
  } else {
    G.mode = 'play';
    SFX.quest();
    toast('Speak to Elder Rowan (!) north of Emberfall Plaza.', '#ffd76a');
  }
}

function respawnAtCheckpoint() {
  G.p.x = G.checkpoint.x;
  G.p.y = G.checkpoint.y + 18;
  G.p.hp = G.p.maxHp;
  G.p.mp = G.p.maxMp;
  G.p.invuln = 1.2;
  G.flags.dkLock = false;
  G.flags.goLock = false;
  G.projectiles = [];
  // keep defeated non-final bosses dead; reset living boss HP
  G.enemies.forEach(e => {
    if (e.d.boss && e.hp > 0) {
      e.hp = e.maxHp;
      e.state = 'idle';
      e.x = e.hx; e.y = e.hy;
    } else if (e.type === 'demonKing' && G.mode === 'ending') {
      e.hp = e.maxHp;
      e.state = 'idle';
      e.x = e.hx; e.y = e.hy;
    }
  });
  if (G.flags.arenaDoorWasOpen) { G.doors.ruinArena = true; G.flags.arenaDoorWasOpen = false; }
  if (window.AethelEnemies) window.AethelEnemies.resetOnRespawn(G);
  G.mode = 'play';
  centerCam(true);
  saveGame();
  toast('Awakened at ' + G.checkpoint.name + '.', '#8fe8dc');
}

/* ---------------- collision & terrain rules ---------------- */
function canStandOnTile(c, form, tx, ty) {
  if (c === 'T' || c === '#' || c === 'w' || c === '^' || c === 'F' || c === 'C' || c === 'R') return false;
  if (c === 'D') {
    const dr = doorAtTile(tx, ty);
    return Boolean(dr && G.doors[dr.id]);
  }
  if (c === 'G') return Boolean(G.flags.gateOpen);
  if (c === '~' || c === 'b' || c === 'n') return form === 'luna';
  return true;
}

function canWalkAt(px, py, form, radius) {
  const r = radius == null ? 9 : radius;
  const pts = [
    [px - r, py - r * 0.6], [px + r, py - r * 0.6],
    [px - r, py + r], [px + r, py + r]
  ];
  for (const [x, y] of pts) {
    const tx = tileOf(x), ty = tileOf(y);
    if (!canStandOnTile(tileAt(tx, ty), form, tx, ty)) return false;
  }
  // block collision
  for (const b of G.blocks) {
    if (Math.abs(px - b.x) < TILE * 0.44 + r * 0.7 && Math.abs(py - b.y) < TILE * 0.44 + r * 0.7) {
      return false;
    }
  }
  return true;
}

function contextualTerrainPrompt() {
  const p = G.p;
  const tx = tileOf(p.x + p.fx * 24), ty = tileOf(p.y + p.fy * 24);
  const c = tileAt(tx, ty);
  if (c === 'C') return { text: p.form === 'sol' ? 'Cracked Stone — Smash [J]' : 'Cracked Stone — Shift to Sol [Q]', color: '#ffb347' };
  if (c === 'R') return { text: p.form === 'sol' && has('powerStrike') ? 'Reinforced Wall — Smash [J]' : 'Reinforced Wall — Needs Sol + Power Strike [T]', color: '#ff8a6a' };
  if (c === 'n') return { text: p.form === 'luna' ? 'Narrow Cleft — Slip through' : 'Narrow Cleft — Shift to Luna [Q]', color: '#8fe8dc' };
  if (c === 'b') return { text: p.form === 'luna' ? 'Spirit Bridge — Safe crossing' : 'Spirit Bridge — Shift to Luna [Q]', color: '#8fe8dc' };
  if (c === '~') return { text: p.form === 'luna' ? 'Water — Luna walks across' : 'Deep Water — Shift to Luna [Q]', color: '#5fb8e8' };
  if (c === 'G' && !G.flags.gateOpen) return { text: 'Seal Gate — ' + relicCount() + '/2 Relics to unseal [E]', color: '#c48aff' };
  if (c === 'D') {
    const dr = doorAtTile(tx, ty);
    if (dr && !G.doors[dr.id]) {
      return { text: dr.kind === 'key' ? (p.items.key ? 'Unlock Ruin Door [E]' : 'Locked — Needs Ruin Key (Mira)') : 'Locked — Push block onto plate as Sol', color: '#ffd76a' };
    }
  }
  const nearBlk = G.blocks.find(b => dist(p.x, p.y, b.x, b.y) < 40);
  if (nearBlk) return { text: p.form === 'sol' ? 'Heavy Block — Push onto plate' : 'Heavy Block — Shift to Sol [Q]', color: '#ffb347' };
  const nearBr = BRAZIERS.find(b => !G.braziers[b.id] && dist(p.x, p.y, center(b.x), center(b.y)) < 68);
  if (nearBr) return { text: p.form === 'luna' ? 'Unlit Brazier — Cast Spirit Bolt [K]' : 'Unlit Brazier — Shift to Luna [Q] + [K]', color: '#ffb347' };
  return null;
}

function trySwap() {
  const p = G.p;
  if (p.swapCd > 0) return;
  const next = p.form === 'sol' ? 'luna' : 'sol';
  if (!canWalkAt(p.x, p.y, next, 7)) {
    SFX.denied();
    toast('Cannot shift to Sol here — step off water, bridge, or cleft first.', '#ff8a8a');
    G.flashHint = { color: '#ff8a8a', t: 0.45 };
    floatText(p.x, p.y - 24, 'Blocked!', '#ff8a8a');
    return;
  }
  p.form = next;
  p.swapCd = has('quickShift') ? 0.14 : 0.28;
  p.swapFlash = G.flags.reducedFlash ? 0.12 : 0.35;
  if (has('quickShift')) p.shieldT = 0.65;
  SFX.swap();
  burst(p.x, p.y, next === 'sol' ? '#ffb347' : '#8fe8dc', G.flags.reducedFlash ? 6 : 16, 120);
  floatText(p.x, p.y - 24, next === 'sol' ? '☀ SOL' : '☾ LUNA', next === 'sol' ? '#ffb347' : '#8fe8dc');
  G.flashHint = { color: next === 'sol' ? '#ffb347' : '#8fe8dc', t: 0.4 };
  onSwap();
  // Twin Harmony nova when swapping mid-combo
  if (has('twinHarmony') && p.comboT > 0) {
    p.comboT = 0;
    SFX.magic();
    burst(p.x, p.y, '#9fe89f', G.flags.reducedFlash ? 10 : 28, 190);
    if (!G.flags.reducedFlash) G.shake = Math.max(G.shake, 5);
    floatText(p.x, p.y - 38, 'Twin Burst!', '#9fe89f');
    G.enemies.forEach(e => {
      if (e.hp > 0 && e.state !== 'kneel' && !(e.spawning > 0) && dist(p.x, p.y, e.x, e.y) < 105) {
        damageEnemy(e, 4, true, false);
        e.stun = Math.max(e.stun, 0.8);
      }
    });
  }
}

/* ---------------- actions ---------------- */
function breakTile(tx, ty, newChar, msg) {
  setTile(tx, ty, newChar);
  G.brokenTiles = G.brokenTiles || [];
  G.brokenTiles.push([tx, ty, newChar]);
  SFX.smash();
  if (!G.flags.reducedFlash) G.shake = Math.max(G.shake, 6);
  burst(center(tx), center(ty), '#b8b0a0', 16, 150);
  if (msg) toast(msg, '#ffb347');
}

function attack() {
  const p = G.p;
  if (p.atkCd > 0) return;
  const sol = p.form === 'sol';
  p.atkAnim = 0.18;
  p.atkCd = sol ? 0.34 : 0.22;
  p.comboT = 0.9;
  SFX.swing();

  // cut tall grass & smash cracked/reinforced walls
  const range = sol ? 48 : 38;
  const reachX = p.x + p.fx * 28, reachY = p.y + p.fy * 28;
  const tx = tileOf(reachX), ty = tileOf(reachY);
  const tc = tileAt(tx, ty);
  if (tc === 'g') {
    setTile(tx, ty, '.');
    burst(center(tx), center(ty), '#59a84f', 6, 70);
    if (Math.random() < 0.35) G.pickups.push({ kind: 'gold', val: irnd(2, 5), x: center(tx), y: center(ty), t: 0 });
  } else if (tc === 'C' && sol) {
    breakTile(tx, ty, '.', 'Cracked stone shattered!');
  } else if (tc === 'R' && sol && has('powerStrike')) {
    breakTile(tx, ty, 'd', 'Reinforced wall breached!');
  } else if (tc === 'C' && !sol) {
    toast('Too sturdy for Luna — shift to Sol (Q) to smash it.', '#ffb347');
    SFX.denied();
  } else if (tc === 'R' && (!sol || !has('powerStrike'))) {
    toast('Needs Sol with Power Strike (T) to breach.', '#ff8a6a');
    SFX.denied();
  }

  // hit enemies
  const fa = Math.atan2(p.fy, p.fx);
  const fullCircle = sol && has('whirlwind');
  const halfArc = fullCircle ? Math.PI : Math.PI * 0.45;
  let baseDmg = sol ? (2 + (has('powerStrike') ? 1 : 0) + (p.items.whetstone ? 1 : 0)) : 1;
  G.enemies.forEach(e => {
    if (e.hp <= 0 || e.state === 'kneel' || e.spawning > 0) return;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > range + e.d.r) return;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    let diff = ang - fa;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= halfArc || d < 24) {
      damageEnemy(e, baseDmg, false, sol);
      if (sol && has('earthshaker')) {
        e.stun = Math.max(e.stun, 0.55);
      }
    }
  });
  if (sol && has('earthshaker')) {
    burst(p.x, p.y, '#ffb347', 10, 140);
    if (!G.flags.reducedFlash) G.shake = Math.max(G.shake, 3);
  }
}

function castBolt() {
  const p = G.p;
  if (p.form !== 'luna') {
    toast('Only Luna can cast spirit bolts — press Q to shift.', '#8fe8dc');
    SFX.denied();
    return;
  }
  const cost = has('manaFlow') ? 2 : 3;
  if (p.mp < cost) {
    toast('Low mana — wait to recharge or drink Ether (2).', '#6ab8ff');
    SFX.denied();
    return;
  }
  p.mp -= cost;
  p.comboT = 0.9;
  const spd = has('arcaneBolt') ? 430 : 350;
  const dmg = 2 + (has('arcaneBolt') ? 2 : 0) + (p.items.talisman ? 2 : 0);
  G.projectiles.push({
    kind: 'bolt', from: 'player', x: p.x + p.fx * 14, y: p.y + p.fy * 14,
    vx: p.fx * spd, vy: p.fy * spd, dmg, t: 1.4, pierce: has('arcaneBolt')
  });
  SFX.magic();
}

function dash() {
  const p = G.p;
  if (p.form !== 'luna') {
    toast('Only Luna can dash — press Q to shift.', '#8fe8dc');
    return;
  }
  if (p.dashCd > 0) return;
  let dx = 0, dy = 0;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;
  if (!dx && !dy) { dx = p.fx; dy = p.fy; }
  const len = Math.hypot(dx, dy) || 1;
  p.dashDx = dx / len; p.dashDy = dy / len;
  p.dashT = has('phaseDash') ? 0.24 : 0.16;
  p.dashCd = has('phaseDash') ? 0.36 : 0.62;
  if (has('phaseDash')) p.invuln = Math.max(p.invuln, 0.28);
  SFX.dash();
  burst(p.x, p.y, '#8fe8dc', 8, 90);
}

function damageEnemy(e, dmg, isMagic, isSol) {
  if (!e || !e.d || e.hp <= 0 || e.spawning > 0 || e.state === 'kneel') return;
  const d = e.d;
  if (d.immuneSteel && !isMagic) {
    floatText(e.x, e.y - 20, 'Immune! (Luna K)', '#8fe8dc');
    SFX.denied();
    if (window.AethelEnemies) window.AethelEnemies.afterDamage(e, e.hp, 0, isMagic, isSol, G);
    return;
  }
  if (window.AethelEnemies) dmg = window.AethelEnemies.modifyDamage(e, dmg, isMagic, isSol, G);
  const hpBefore = e.hp;
  // Form matchups (resistMagic / weakSol / armor) are applied inside
  // AethelEnemies.modifyDamage so headless balance checks stay honest.
  let final = dmg;
  if (e.type === 'wraith' && has('spiritSight') && isMagic) final += 1;

  e.hp -= final;
  e.flash = G.flags.reducedFlash ? 0.05 : 0.14;
  SFX.hit();
  floatText(e.x, e.y - 18, '-' + (Number.isInteger(final) ? final : final.toFixed(1)), isMagic ? '#8fe8dc' : '#ffd76a');
  // knockback for non-bosses
  if (!d.boss) {
    const a = Math.atan2(e.y - G.p.y, e.x - G.p.x);
    const nx = e.x + Math.cos(a) * 14, ny = e.y + Math.sin(a) * 14;
    if (canWalkAt(nx, ny, 'sol', d.r * 0.6)) { e.x = nx; e.y = ny; }
  }
  if (window.AethelEnemies) window.AethelEnemies.afterDamage(e, hpBefore, final, isMagic, isSol, G);
  // Demon King kneels at low HP so player chooses their ending
  if (e.type === 'demonKing' && e.hp <= 0) {
    e.hp = 1;
    e.state = 'kneel';
    G.flags.dkLock = false;
    G.projectiles = [];
    if (window.AethelEnemies) window.AethelEnemies.onBossKneel(G);
    SFX.chime();
    toast('Vael’Zaroth kneels before you…', '#c48aff');
    G.mode = 'choice';
    return;
  }
  if (e.hp <= 0) {
    e.hp = 0;
    burst(e.x, e.y, d.color, 18, 160);
    dropLoot(e);
    gainXp(d.xp);
    onKill(e.type);
    if (e.type === 'golemKing') {
      G.flags.goLock = false;
      G.flags.golemKingSlain = true;
      G.doors.ruinArena = true;
      G.flags.arenaDoorWasOpen = false;
      if (!G.p.items.courage && !G.pickups.some(pk => pk.kind === 'relic' && pk.relic === 'courage')) {
        G.pickups.push({ kind: 'relic', relic: 'courage', x: e.x, y: e.y, t: 0 });
      }
      toast('The Golem King crumbles — Relic of Courage awaits!', '#e05555');
      SFX.chime();
      saveGame();
    }
  }
}

function hurtPlayer(dmg) {
  const p = G.p;
  if (p.invuln > 0 || p.shieldT > 0 || G.mode !== 'play') return;
  let final = dmg;
  if (p.form === 'sol' && has('stoneSkin')) final = Math.max(0.5, dmg - 0.5);
  p.hp = Math.max(0, p.hp - final);
  p.invuln = 0.9;
  SFX.hurt();
  if (!G.flags.reducedFlash) G.shake = Math.max(G.shake, 5);
  floatText(p.x, p.y - 20, '-' + final, '#ff6a6a');
  if (p.hp <= 0) {
    G.stats.deaths++;
    G.mode = 'dead';
  }
}

function nearestInteract() {
  const p = G.p;
  let best = null, bestD = 54;
  const check = (kind, obj, x, y) => {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = { kind, obj, x, y }; }
  };
  NPCS.forEach(n => {
    if (n.id === 'kaelen' && G.flags.kaelenState === 'slain') return;
    check('npc', n, center(n.x), center(n.y));
  });
  CHESTS.forEach(c => { if (!G.chests[c.id]) check('chest', c, center(c.x), center(c.y)); });
  CRYSTALS.forEach(c => check('crystal', c, center(c.x), center(c.y)));
  SIGNS.forEach(s => check('sign', s, center(s.x), center(s.y)));
  DOORS.forEach(d => { if (!G.doors[d.id] && d.kind === 'key') check('door', d, center(d.x), center(d.y)); });
  if (!G.flags.gateOpen) check('gate', {}, center(96), center(34));
  return best;
}

function interact() {
  const it = nearestInteract();
  if (!it) return;
  if (it.kind === 'npc') {
    const dlg = buildDialogue(it.obj);
    openDialogue(dlg, it.obj.name);
  } else if (it.kind === 'chest') {
    const ch = it.obj;
    G.chests[ch.id] = true;
    SFX.quest();
    burst(center(ch.x), center(ch.y), '#ffd76a', 16, 120);
    if (ch.item) {
      G.p.items[ch.item] = true;
      toast(ITEM_NAMES[ch.item] + ' found!', '#8fe8dc');
      if (ch.item === 'locket' && questActive('locket')) {
        G.quests.locket.progress = 1;
        toast('Return the Silver Locket to Finn in Emberfall.', '#ffd76a');
      }
    }
    if (ch.gold) { G.p.gold += ch.gold; toast('+' + ch.gold + ' shards!', '#ffd76a'); }
    if (ch.potion) { G.p.inv.potion += ch.potion; toast('+' + ch.potion + ' Red Potion', '#ff8a8a'); }
    if (ch.ether) { G.p.inv.ether += ch.ether; toast('+' + ch.ether + ' Blue Ether', '#8ab8ff'); }
    saveGame();
  } else if (it.kind === 'crystal') {
    const cr = it.obj;
    G.checkpoint = { id: cr.id, name: cr.name, x: center(cr.x), y: center(cr.y) };
    G.p.hp = G.p.maxHp;
    G.p.mp = G.p.maxMp;
    SFX.chime();
    burst(center(cr.x), center(cr.y), '#8fe8dc', 18, 130);
    saveGame();
    toast('Rested & saved at ' + cr.name + '!', '#8fe8dc');
  } else if (it.kind === 'sign') {
    openDialogue({ pages: [it.obj.text] }, 'Signpost');
  } else if (it.kind === 'door') {
    if (G.p.items.key) {
      G.doors[it.obj.id] = true;
      SFX.door();
      toast('Unlocked the Sunken Ruins!', '#ffd76a');
      saveGame();
    } else {
      SFX.denied();
      toast('Locked — Mira in Emberfall holds the Ruin Key (complete her quest).', '#ffd76a');
    }
  } else if (it.kind === 'gate') {
    if (relicCount() >= 2) {
      G.flags.gateOpen = true;
      SFX.door();
      if (!G.flags.reducedFlash) G.shake = 7;
      toast('The Seal Gate parts before your Relics!', '#c48aff');
      saveGame();
    } else {
      SFX.denied();
      toast('The Seal Gate requires 2 Relics (' + relicCount() + '/2 held).', '#c48aff');
    }
  }
}

/* ---------------- menus ---------------- */
function openDialogue(dlg, speaker) {
  G.dlg = { pages: dlg.pages || ['...'], choices: dlg.choices || null, onDone: dlg.onDone || null, page: 0, speaker: speaker || '' };
  G.mode = 'dialogue';
}

function advanceDialogue() {
  const dl = G.dlg;
  if (!dl) { G.mode = 'play'; return; }
  if (dl.page < dl.pages.length - 1) {
    dl.page++;
    SFX.pickup();
  } else if (dl.choices && dl.choices.length) {
    return;
  } else {
    const fn = dl.onDone;
    G.dlg = null;
    G.mode = 'play';
    if (fn) fn();
    saveGame();
  }
}

function chooseDialogue(idx) {
  const dl = G.dlg;
  if (!dl || !dl.choices || !dl.choices[idx]) return;
  const ch = dl.choices[idx];
  G.dlg = null;
  G.mode = 'play';
  if (ch.run) ch.run();
  if (G.mode === 'play') saveGame();
}

function openShop() {
  UI_SEL = 0;
  G.mode = 'shop';
}

function buyShopItem(id) {
  const it = SHOP_ITEMS.find(s => s.id === id);
  if (!it) return;
  const disc = G.flags.discount ? 0.8 : 1;
  const price = Math.round(it.price * disc);
  const buys = G.shopBuys[id] || 0;
  if ((it.once && G.p.items[it.item]) || (it.maxBuys && buys >= it.maxBuys)) return;
  if (G.p.gold < price) { SFX.denied(); toast('Not enough shards.', '#ff8a8a'); return; }
  G.p.gold -= price;
  G.shopBuys[id] = buys + 1;
  if (id === 'potion') G.p.inv.potion++;
  else if (id === 'ether') G.p.inv.ether++;
  else if (id === 'heartContainer') { G.p.maxHp++; G.p.hp = G.p.maxHp; }
  else if (id === 'crystal') { G.p.items.crystal = true; G.p.maxMp += 10; G.p.mp = G.p.maxMp; }
  else if (it.item) G.p.items[it.item] = true;
  SFX.quest();
  toast('Purchased ' + it.name + '!', '#9fe89f');
  saveGame();
}

function learnSkill(id) {
  const sk = SKILL_DEFS.find(s => s.id === id);
  if (!sk || has(id)) return;
  if (sk.req && !has(sk.req)) { SFX.denied(); return; }
  if (G.p.sp < sk.cost) { SFX.denied(); return; }
  G.p.sp -= sk.cost;
  G.p.skills[id] = true;
  if (id === 'vitality') { G.p.maxHp += 2; G.p.hp = Math.min(G.p.maxHp, G.p.hp + 2); }
  SFX.level();
  toast('Skill learned: ' + sk.name + '!', '#9fe89f');
  saveGame();
}

function triggerEnding(id) {
  G.ending = id;
  G.quests.ballad.status = 'done';
  saveGame();
  SFX.chime();
  G.mode = 'ending';
}

/* ---------------- update loop ---------------- */
function centerCam(instant) {
  const tx = clamp(G.p.x - VIEW_W / 2, 0, MAP_W * TILE - VIEW_W);
  const ty = clamp(G.p.y - VIEW_H / 2, 0, MAP_H * TILE - VIEW_H);
  if (instant) { G.cam.x = tx; G.cam.y = ty; }
  else { G.cam.x += (tx - G.cam.x) * 0.14; G.cam.y += (ty - G.cam.y) * 0.14; }
}

function update(dt) {
  if (!G) return;
  G.time += dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 18);
  if (G.bossIntro > 0) G.bossIntro = Math.max(0, G.bossIntro - dt);
  if (G.flashHint && G.flashHint.t > 0) G.flashHint.t -= dt;
  G.toasts.forEach(t => { t.t -= dt; });
  G.toasts = G.toasts.filter(t => t.t > 0);
  if (G.mode !== 'play') return;

  const p = G.p;
  if (p.atkAnim > 0) p.atkAnim = Math.max(0, p.atkAnim - dt);
  if (p.atkCd > 0) p.atkCd = Math.max(0, p.atkCd - dt);
  if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (p.swapFlash > 0) p.swapFlash = Math.max(0, p.swapFlash - dt);
  if (p.swapCd > 0) p.swapCd = Math.max(0, p.swapCd - dt);
  if (p.comboT > 0) p.comboT = Math.max(0, p.comboT - dt);
  if (p.shieldT > 0) p.shieldT = Math.max(0, p.shieldT - dt);

  // passive mana regen
  p.mp = Math.min(p.maxMp, p.mp + dt * (has('manaFlow') ? 2.4 : 1.5));

  // movement
  let dx = 0, dy = 0;
  if (p.dashT > 0) {
    p.dashT -= dt;
    const dspd = has('phaseDash') ? 390 : 320;
    dx = p.dashDx * dspd * dt;
    dy = p.dashDy * dspd * dt;
  } else {
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) {
      const l = Math.hypot(mx, my);
      mx /= l; my /= l;
      p.fx = mx; p.fy = my;
      const spd = p.form === 'luna' ? 168 : 132;
      dx = mx * spd * dt;
      dy = my * spd * dt;
      // Sol pushes heavy blocks
      if (p.form === 'sol') tryPushBlock(mx, my, dt);
    }
  }
  if (dx && canWalkAt(p.x + dx, p.y, p.form)) p.x += dx;
  if (dy && canWalkAt(p.x, p.y + dy, p.form)) p.y += dy;

  // check pressure plate doors (stay sealed while Golem King arena lockdown is active)
  PLATES.forEach(pl => {
    if (pl.doorId === 'ruinArena' && G.flags.goLock) return;
    if (isPlatePressed(pl) && !G.doors[pl.doorId]) {
      G.doors[pl.doorId] = true;
      SFX.door();
      if (!G.flags.reducedFlash) G.shake = 4;
      toast('A heavy mechanism clicks — the puzzle door opens!', '#8fe8a0');
    }
  });

  // boss locks
  if (tileOf(p.x) >= 89 && tileOf(p.x) <= 101 && tileOf(p.y) >= 45 && tileOf(p.y) <= 73) {
    const gk = G.enemies.find(e => e.type === 'golemKing' && e.hp > 0);
    if (gk && !G.flags.goLock) {
      G.flags.goLock = true; G.bossIntro = 1.2; SFX.roar();
      toast('The Golem King awakens!', '#b0a488');
      if (G.doors.ruinArena) { G.flags.arenaDoorWasOpen = true; G.doors.ruinArena = false; }
    }
  }
  if (tileOf(p.x) >= 93 && tileOf(p.x) <= 113 && tileOf(p.y) >= 11 && tileOf(p.y) <= 23) {
    const dk = G.enemies.find(e => e.type === 'demonKing' && e.hp > 0);
    if (dk && !G.flags.dkLock && dk.state !== 'kneel') { G.flags.dkLock = true; G.bossIntro = 1.5; SFX.roar(); toast('Vael’Zaroth rises from the eclipsed throne!', '#c48aff'); }
  }

  updateEnemies(dt);
  updateProjectiles(dt);

  // pickups
  G.pickups.forEach(pk => { pk.t += dt; });
  G.pickups = G.pickups.filter(pk => {
    if (dist(p.x, p.y, pk.x, pk.y) < 26) { collectPickup(pk); return false; }
    return true;
  });

  // particles & floating text
  G.particles.forEach(pa => { pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.t -= dt; });
  G.particles = G.particles.filter(pa => pa.t > 0);
  G.texts.forEach(t => { t.y -= 28 * dt; t.t -= dt; });
  G.texts = G.texts.filter(t => t.t > 0);

  centerCam(false);
}

function tryPushBlock(mx, my, dt) {
  const p = G.p;
  for (const b of G.blocks) {
    const dx = b.x - p.x, dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 31 && (dx * mx + dy * my) > d * 0.45) {
      const stepX = Math.abs(mx) >= Math.abs(my) ? Math.sign(mx) : 0;
      const stepY = Math.abs(my) > Math.abs(mx) ? Math.sign(my) : 0;
      const nx = b.x + stepX * 56 * dt;
      const ny = b.y + stepY * 56 * dt;
      const tx = tileOf(nx + stepX * 14), ty = tileOf(ny + stepY * 14);
      if (canStandOnTile(tileAt(tx, ty), 'sol', tx, ty)) {
        b.x = nx; b.y = ny;
      }
    }
  }
}

function updateEnemies(dt) {
  if (window.AethelEnemies) { window.AethelEnemies.updateEnemies(dt, G); return; }
  const p = G.p;
  for (const e of G.enemies) {
    if (e.hp <= 0 || e.state === 'kneel') continue;
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.tele > 0) e.tele -= dt;
    if (e.stun > 0) { e.stun -= dt; continue; }
    const d = dist(e.x, e.y, p.x, p.y);
    if (d > 520) continue;

    if (d < e.d.agro) {
      const ang = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.d.ranged && d > 95) {
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = 1.9;
          G.projectiles.push({ kind: e.d.ranged, from: 'enemy', x: e.x, y: e.y, vx: Math.cos(ang) * 210, vy: Math.sin(ang) * 210, dmg: e.d.dmg, t: 2.2 });
        }
      } else if (e.type === 'golemKing' && G.flags.goLock) {
        e.cd -= dt;
        if (e.tele <= 0 && e.cd <= 0) {
          e.tele = 0.8; e.cd = 2.6;
          for (let i = 0; i < 6; i++) {
            const a = ang + (i / 6) * Math.PI * 2;
            G.projectiles.push({ kind: 'rock', from: 'enemy', x: e.x, y: e.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, dmg: 1, t: 2.4 });
          }
        }
      } else if (e.type === 'demonKing' && G.flags.dkLock) {
        const phase2 = e.hp < e.maxHp * 0.55;
        e.cd -= dt;
        if (e.cd <= 0) {
          e.tele = 0.5;
          e.cd = phase2 ? 1.35 : 1.9;
          const n = phase2 ? 7 : 4;
          for (let i = 0; i < n; i++) {
            const spread = phase2 ? (i / n) * Math.PI * 2 : ang + (i - 1.5) * 0.28;
            G.projectiles.push({ kind: 'orb', from: 'enemy', x: e.x, y: e.y, vx: Math.cos(spread) * (phase2 ? 225 : 195), vy: Math.sin(spread) * (phase2 ? 225 : 195), dmg: 1, t: 2.8 });
          }
        }
      }
      const nx = e.x + Math.cos(ang) * e.d.spd * dt;
      const ny = e.y + Math.sin(ang) * e.d.spd * dt;
      if (canWalkAt(nx, ny, e.type === 'wraith' || e.type === 'bat' ? 'luna' : 'sol', e.d.r * 0.55)) {
        e.x = nx; e.y = ny;
      }
    }
    if (d < e.d.r + 12) hurtPlayer(e.d.dmg);
  }
}

function updateProjectiles(dt) {
  G.projectiles.forEach(pr => {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.t -= dt;
  });
  G.projectiles = G.projectiles.filter(pr => {
    if (pr.t <= 0) return false;
    const tx = tileOf(pr.x), ty = tileOf(pr.y);
    const tc = tileAt(tx, ty);
    const blockedByDoor = (tc === 'D' && !canStandOnTile('D', 'sol', tx, ty)) || (tc === 'G' && !G.flags.gateOpen);
    if (tc === '#' || tc === 'w' || tc === 'T' || tc === '^' || tc === 'F' || tc === 'C' || tc === 'R' || blockedByDoor) {
      burst(pr.x, pr.y, pr.kind === 'bolt' ? '#8fe8dc' : '#aaa', 4, 60);
      return false;
    }
    if (pr.from === 'player') {
      // light braziers with spirit bolt
      for (const b of BRAZIERS) {
        if (!G.braziers[b.id] && dist(pr.x, pr.y, center(b.x), center(b.y)) < 22) {
          lightBrazier(b);
          return false;
        }
      }
      for (const e of G.enemies) {
        if (e.hp > 0 && e.state !== 'kneel' && !(e.spawning > 0) && dist(pr.x, pr.y, e.x, e.y) < e.d.r + 8) {
          damageEnemy(e, pr.dmg, true, false);
          if (!pr.pierce) return false;
        }
      }
    } else {
      if (dist(pr.x, pr.y, G.p.x, G.p.y) < 14) {
        hurtPlayer(pr.dmg);
        return false;
      }
    }
    return true;
  });
}

/* ---------------- input handler ---------------- */
function onPress(k) {
  if (!G) return;
  if (k === 'v') { muted = !muted; toast(muted ? 'Audio muted' : 'Audio unmuted', '#cfd6e4'); return; }
  if (k === 'f') { G.flags.reducedFlash = !G.flags.reducedFlash; toast('Reduced flashes: ' + (G.flags.reducedFlash ? 'On' : 'Off'), '#cfd6e4'); return; }
  if (k === 'p' && (G.mode === 'title' || G.mode === 'pause')) {
    const order = ['form', 'they', 'he', 'she'];
    G.p.pronoun = order[(order.indexOf(G.p.pronoun || 'form') + 1) % order.length];
    return;
  }

  if (G.mode === 'title') {
    if (k === 'enter' || k === ' ' || k === 'e') { hasSavedGame() ? continueGame() : startNewGame(); }
    return;
  }
  if (G.mode === 'intro') {
    if (k === 'enter' || k === ' ' || k === 'e') advanceIntro();
    if (k === 'escape') G.mode = 'play';
    return;
  }
  if (G.mode === 'dialogue') {
    if (k === 'e' || k === 'enter' || k === ' ') advanceDialogue();
    if (k >= '1' && k <= '4') chooseDialogue(Number(k) - 1);
    if (k === 'escape') { G.dlg = null; G.mode = 'play'; }
    return;
  }
  if (G.mode === 'shop') {
    if (k === 'escape' || k === 'e') G.mode = 'play';
    if (k === 'arrowup' || k === 'w') UI_SEL = (UI_SEL - 1 + SHOP_ITEMS.length) % SHOP_ITEMS.length;
    if (k === 'arrowdown' || k === 's') UI_SEL = (UI_SEL + 1) % SHOP_ITEMS.length;
    if (k === 'enter') buyShopItem(SHOP_ITEMS[UI_SEL].id);
    return;
  }
  if (G.mode === 'skills') {
    if (k === 't' || k === 'escape') G.mode = 'play';
    return;
  }
  if (G.mode === 'inv') {
    if (k === 'i' || k === 'escape') G.mode = 'play';
    if (k >= '1' && k <= '4') UI_INV_TAB = Number(k) - 1;
    return;
  }
  if (G.mode === 'map') {
    if (k === 'm' || k === 'escape') G.mode = 'play';
    return;
  }
  if (G.mode === 'pause') {
    if (k === 'escape') G.mode = 'play';
    return;
  }
  if (G.mode === 'choice') {
    const opts = getEndingOptions();
    if (k >= '1' && k <= '3') {
      const opt = opts[Number(k) - 1];
      if (opt && opt.unlocked) triggerEnding(opt.id);
    }
    return;
  }
  if (G.mode === 'dead') {
    if (k === 'e' || k === 'enter' || k === ' ') respawnAtCheckpoint();
    return;
  }
  if (G.mode === 'ending') {
    if (k === 'e' || k === 'enter') respawnAtCheckpoint();
    return;
  }

  // active play controls
  if (k === 'q') trySwap();
  else if (k === 'j' || k === 'z') attack();
  else if (k === 'k' || k === 'x') castBolt();
  else if (k === 'shift') dash();
  else if (k === 'e' || k === 'enter') interact();
  else if (k === 't') G.mode = 'skills';
  else if (k === 'i') G.mode = 'inv';
  else if (k === 'm') G.mode = 'map';
  else if (k === 'escape') G.mode = 'pause';
  else if (k === '1') {
    if (G.p.inv.potion > 0 && G.p.hp < G.p.maxHp) { G.p.inv.potion--; G.p.hp = Math.min(G.p.maxHp, G.p.hp + 3); SFX.pickup(); floatText(G.p.x, G.p.y - 20, '+3 ♥', '#ff8a8a'); }
  } else if (k === '2') {
    if (G.p.inv.ether > 0 && G.p.mp < G.p.maxMp) { G.p.inv.ether--; G.p.mp = Math.min(G.p.maxMp, G.p.mp + 15); SFX.pickup(); floatText(G.p.x, G.p.y - 20, '+15 MP', '#8ab8ff'); }
  }
}

// pointer click support for canvas buttons
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  audio();
  for (let i = UI_HITS.length - 1; i >= 0; i--) {
    const h = UI_HITS[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
      h.fn();
      return;
    }
  }
});

// public input helper for optional page toolbar / touch buttons
window.AethelControls = {
  press: k => { audio(); onPress(k); },
  hold: (k, down) => { keys[k] = Boolean(down); },
  openPanel: mode => {
    if (!G || G.mode === 'title' || G.mode === 'intro') return;
    G.mode = G.mode === mode ? 'play' : mode;
  },
  toggleMute: () => onPress('v'),
  toggleFlash: () => onPress('f')
};

function frame(ts) {
  if (!lastFrame) lastFrame = ts;
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrame) / 1000));
  lastFrame = ts;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// boot
G = createInitialState();
centerCam(true);
requestAnimationFrame(frame);
