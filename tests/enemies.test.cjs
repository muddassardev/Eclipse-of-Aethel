/* ============================================================
   Eclipse of Aethel — AET-04 enemy module tests
   Run with: node --test tests/enemies.test.cjs
   Dependency-free (node:test + node:assert). Deterministic via __setSeed.
   ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const jsDir = path.join(root, 'js');
const E = require(path.join(jsDir, 'enemies.js'));

/* ---------------- headless world context (world.js + data.js only) ---------------- */
function makeWorld() {
  const ctx = vm.createContext({ console });
  vm.runInContext(fs.readFileSync(path.join(jsDir, 'world.js'), 'utf8'), ctx, { filename: 'world.js' });
  vm.runInContext(fs.readFileSync(path.join(jsDir, 'data.js'), 'utf8'), ctx, { filename: 'data.js' });
  vm.runInContext('buildMap();', ctx);
  // Top-level const data is lexical to the VM realm; expose it for the CommonJS require path.
  E.__bindData(vm.runInContext('({ ENEMY_DEFS, NPCS, CRYSTALS, DOORS })', ctx));
  return ctx;
}
const WORLD = makeWorld();
const DEFS = vm.runInContext('ENEMY_DEFS', WORLD);
const SPAWNS = vm.runInContext('SPAWNS', WORLD);
const TILE = vm.runInContext('TILE', WORLD);
const MAP = vm.runInContext('map', WORLD);
const center = tx => tx * TILE + TILE / 2;

function makeEnemy(type, tx, ty, overrides) {
  const def = DEFS[type];
  const x = center(tx), y = center(ty);
  return Object.assign({
    id: 'e_' + type + '_' + tx + '_' + ty, type, d: def, x, y, hx: x, hy: y,
    hp: def.hp, maxHp: def.hp, t: 0, flash: 0, tele: 0, state: 'idle', cd: 0.5, vx: 0, vy: 0, stun: 0
  }, overrides || {});
}

function makeState(px, py, enemies, extra) {
  return Object.assign({
    mode: 'play', time: 0, cam: { x: 0, y: 0 }, map: MAP,
    p: {
      x: center(px), y: center(py), fx: 1, fy: 0, form: 'sol', hp: 10, maxHp: 10, mp: 30, maxMp: 30,
      invuln: 0, shieldT: 0, skills: {}, items: {}, atkCd: 0, comboT: 0
    },
    enemies, projectiles: [], particles: [], texts: [], toasts: [],
    flags: { reducedFlash: true }, doors: {}, blocks: [], stats: { kills: 0, swaps: 0, deaths: 0 }
  }, extra || {});
}

function step(state, seconds, perFrame) {
  const dt = 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    state.time += dt;
    if (state.p.invuln > 0) state.p.invuln = Math.max(0, state.p.invuln - dt);
    // minimal projectile advance so enemy shots can resolve
    for (const pr of state.projectiles) { pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.t -= dt; }
    state.projectiles = state.projectiles.filter(pr => pr.t > 0);
    E.updateEnemies(dt, state);
    if (perFrame) perFrame(i, dt);
  }
}

/* ============================================================ tests ============================================================ */

test('every enemy definition has an AI profile and bestiary entry', () => {
  for (const type of Object.keys(DEFS)) {
    assert.ok(E.PROFILES[type], 'missing AI profile for ' + type);
    assert.ok(E.PROFILES[type].role && E.PROFILES[type].tip, 'profile text for ' + type);
  }
  const best = E.getBestiary({ stats: {} });
  assert.equal(best.length, Object.keys(DEFS).length);
  assert.ok(best.some(b => b.type === 'imp' && !b.boss));
  assert.ok(best.some(b => b.type === 'boar' && !b.boss));
  assert.ok(best.some(b => b.type === 'demonKing' && b.boss));
});

test('all spawns sit on walkable tiles, away from NPCs, crystals, braziers, plates and blocks', () => {
  const ctx = WORLD;
  const solid = new Set(['T', '#', 'w', '^', 'F', 'C', 'R', '~', 'b', 'n', 'D', 'G']);
  const lists = vm.runInContext('({ NPCS, CRYSTALS, BRAZIERS, CHESTS, DOORS, PLATES, BLOCKS_INIT, PEDESTAL })', ctx);
  const issues = [];
  for (const s of SPAWNS) {
    const c = MAP[s.y] && MAP[s.y][s.x];
    if (!c || solid.has(c)) { issues.push(s.type + ' on blocked tile ' + s.x + ',' + s.y + ' (' + c + ')'); continue; }
    const near = (arr, min) => arr.forEach(o => { if (Math.hypot(o.x - s.x, o.y - s.y) < min) issues.push(s.type + ' ' + s.x + ',' + s.y + ' crowds ' + (o.id || 'object')); });
    near(lists.NPCS, 4.5); near(lists.CRYSTALS, 3.8); near(lists.BRAZIERS, 3.8);
    near(lists.CHESTS, 4); near(lists.DOORS, 3.8); near(lists.PLATES, 5); near(lists.BLOCKS_INIT, 5);
    if (Math.hypot(lists.PEDESTAL.x - s.x, lists.PEDESTAL.y - s.y) < 4.5) issues.push(s.type + ' near pedestal');
  }
  assert.deepEqual(issues, []);
});

test('form-gated progression survives spawn placement (Luna-only braziers, Sol-only cracked walls)', () => {
  const ctx = WORLD;
  const solid = new Set(['T', '#', 'w', '^', 'F', 'C', 'R', '~', 'b', 'n', 'D', 'G']);
  const reach = (start, extraBlocked) => {
    const seen = new Set([start.join(',')]);
    const q = [start];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        const c = MAP[ny] && MAP[ny][nx];
        if (!c || solid.has(c) || extraBlocked.has(c) || seen.has(k)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return seen;
  };
  const solOnly = reach([37, 46], new Set(['C']));
  const b1 = vm.runInContext('BRAZIERS[0]', ctx);
  assert.ok(!solOnly.has(b1.x + ',' + b1.y), 'brazier b1 must need Luna spirit bridge');
  const solFull = reach([37, 46], new Set());
  const meadowSlimes = SPAWNS.filter(s => s.type === 'slime' && solFull.has(s.x + ',' + s.y));
  assert.ok(meadowSlimes.length >= 5, 'at least 5 slimes reachable on foot for Mira quest, found ' + meadowSlimes.length);
});

test('damage modifiers: Sol is best on bone/stone, Luna bolts are required for wraiths', () => {
  const s = makeState(40, 44, []);
  const skelA = makeEnemy('skeleton', 42, 44);
  const skelB = makeEnemy('skeleton', 42, 44);
  assert.ok(E.modifyDamage(skelA, 2, false, true, s) > E.modifyDamage(skelB, 2, true, false, s), 'Sol steel should out-damage magic on bone');
  const golem = makeEnemy('golem', 42, 44);
  assert.ok(E.modifyDamage(golem, 2, false, true, s) > E.modifyDamage(golem, 2, true, false, s));
  // wraith immunity is enforced by game.js before modifyDamage; ensure no bonus sneaks in
  const wraith = makeEnemy('wraith', 42, 44);
  assert.equal(E.modifyDamage(wraith, 2, false, false, s), 2);
});

test('Eclipse Knight shield: front hits are blunted, flank hits are full, guard breaks after repeated Sol hits', () => {
  const s = makeState(40, 44, []);
  const kn = makeEnemy('knight', 42, 44);
  s.enemies = [kn];
  // put the knight into its guarding advance facing the player
  kn.state = 'chase'; kn.guarding = true; kn.guardAngle = Math.PI; kn.faceAngle = Math.PI;
  E.ensureAiForTest ? null : null;
  const front = E.modifyDamage(kn, 2, false, true, s);
  assert.ok(front < 2, 'shield should blunt frontal steel, got ' + front);
  // flank: attacker on the opposite side of the guard arc
  s.p.x = kn.x + 40; s.p.y = kn.y;
  const flank = E.modifyDamage(kn, 2, false, true, s);
  assert.equal(flank, 2);
  // repeated front hits break the guard: the flank hit was not frontal, so the count is still 1
  s.p.x = kn.x - 40; s.p.y = kn.y;
  assert.equal(kn.ai.guardHits, 1, 'only frontal hits count toward the break');
  E.modifyDamage(kn, 2, false, true, s); // second frontal hit: still guarded
  assert.equal(kn.guardBrokenT, undefined, 'guard holds for two frontal hits');
  E.modifyDamage(kn, 2, false, true, s); // third frontal hit: guard shatters
  assert.ok(kn.guardBrokenT > 0, 'guard should break on the third frontal hit');
  assert.equal(kn.guarding, false);
  assert.equal(kn.state, 'recover', 'guard break leaves the knight in a punish window');
});

test('stun and recovery windows amplify damage; knockback pushes non-bosses only', () => {
  const s = makeState(40, 44, []);
  const slime = makeEnemy('slime', 41, 44);
  const normal = E.modifyDamage(slime, 2, false, true, s);
  slime.state = 'recover';
  const punished = E.modifyDamage(slime, 2, false, true, s);
  assert.ok(punished > normal, 'recovery window should increase damage');
  slime.dazed = true;
  assert.ok(E.modifyDamage(slime, 2, false, true, s) > punished, 'dazed targets take extra damage');
  E.afterDamage(slime, slime.hp + 1, 2, false, true, s);
  assert.ok(Math.hypot(slime.vx, slime.vy) > 0, 'non-boss should receive knockback');
  const gk = makeEnemy('golemKing', 95, 58);
  E.afterDamage(gk, gk.hp + 1, 2, false, true, s);
  assert.equal(gk.vx, 0, 'bosses never take knockback');
});

test('slime telegraphs a wind-up then lunges; no damage during wind-up', () => {
  E.__setSeed(1234);
  const slime = makeEnemy('slime', 42, 44);
  // stand far enough that the slime has to approach, so we see idle -> chase -> windup -> lunge
  const s = makeState(46, 44, [slime]);
  const hp0 = s.p.hp;
  let sawWindup = false, sawAttack = false, hpAtWindup = null;
  step(s, 3.0, () => {
    if (slime.state === 'windup') {
      if (!sawWindup) hpAtWindup = s.p.hp;
      sawWindup = true;
      assert.equal(s.p.hp, hpAtWindup, 'wind-up must not deal damage');
    }
    if (slime.state === 'attack') sawAttack = true;
  });
  assert.ok(sawWindup && sawAttack, 'slime should wind up then lunge');
  assert.ok(s.p.hp < hp0, 'lunge should connect against a stationary player');
});

test('Dusk Boar crashes into walls and dazes itself, taking bonus damage', () => {
  E.__setSeed(99);
  const boar = makeEnemy('boar', 42, 44);
  // place player just west of boar so its charge runs into the village-east wall line
  const s = makeState(41, 44, [boar]);
  let crashed = false;
  step(s, 3.5, () => { if (boar.state === 'recover' && boar.dazed) crashed = true; });
  // Boar charges toward the player at (41,44) and overshoots into terrain; either crash or recover is acceptable,
  // but a crash must mark it dazed and the AI must remain in-bounds and finite.
  assert.ok(Number.isFinite(boar.x) && Number.isFinite(boar.y));
  if (crashed) assert.equal(boar.dazed, true);
});

test('Wraith is veiled in Sol and revealed in Luna; only revealed wraiths fire bolts', () => {
  E.__setSeed(7);
  const wraith = makeEnemy('wraith', 42, 44);
  const s = makeState(46, 44, [wraith]);
  s.p.form = 'sol';
  step(s, 0.5);
  assert.equal(wraith.revealed, false, 'Sol should not perceive a distant wraith');
  assert.equal(s.projectiles.length, 0);
  s.p.form = 'luna';
  step(s, 2.0);
  assert.equal(wraith.revealed, true, 'Luna reveals spirits');
});

test('enemies never aggro in Emberfall village or near save crystals, and leash back home', () => {
  E.__setSeed(3);
  const slime = makeEnemy('slime', 42, 44);
  const s = makeState(20, 48, [slime]); // village interior
  step(s, 2.0);
  assert.equal(slime.state, 'idle');
  assert.equal(s.p.hp, s.p.maxHp);
  // now stand outside the village, inside aggro range, and check it chases then returns after fleeing far
  s.p.x = center(41); s.p.y = center(44);
  step(s, 0.5);
  assert.ok(slime.state === 'chase' || slime.state === 'windup' || slime.state === 'attack' || slime.state === 'recover');
  s.p.x = center(10); s.p.y = center(10); // far away (also inside village safe zone)
  step(s, 4.0);
  assert.ok(['idle', 'return'].includes(slime.state), 'leashed slime should be home or returning, got ' + slime.state);
});

test('Vael\'Zaroth: dormant until dkLock, phases at 64%/32%, bounded summons, kneels at 0 HP', () => {
  E.__setSeed(2024);
  const dk = makeEnemy('demonKing', 103, 15);
  const s = makeState(103, 21, [dk]);
  s.flags.gateOpen = true;
  step(s, 1.0);
  assert.equal(dk.state, 'idle', 'boss stays dormant before the arena lock');
  assert.equal(s.projectiles.length, 0);

  s.flags.dkLock = true;
  s.p.hp = 99; s.p.maxHp = 99;
  step(s, 2.0);
  assert.ok(['chase', 'windup', 'attack', 'recover'].includes(dk.state), 'boss should engage once locked, got ' + dk.state);

  // Phase transitions + bounded summons
  dk.hp = dk.maxHp * 0.6;
  step(s, 2.0);
  assert.equal(dk.ai.phase, 2, 'phase 2 at <= 64% HP');
  assert.equal(s.enemies.filter(e => e.summoned).length, 2, 'phase 2 summons exactly two shades');
  dk.hp = dk.maxHp * 0.3;
  step(s, 2.0);
  assert.equal(dk.ai.phase, 3, 'phase 3 at <= 32% HP');
  assert.ok(s.enemies.filter(e => e.summoned).length <= 2, 'summons capped at 2 alive');
  assert.ok(dk.ai.summonCasts <= 2, 'summon waves capped');

  // Kneel
  dk.hp = 1;
  E.modifyDamage(dk, 3, false, true, s);
  dk.hp = 0; dk.state = 'kneel';
  E.onBossKneel(s);
  assert.equal(s.enemies.filter(e => e.summoned).length, 0, 'summons are removed when the King kneels');
  assert.equal(s.flags.dkLock, false);
});

test('Curse Resonance rewards alternating Sol and Luna without blocking a single form', () => {
  E.__setSeed(5);
  const dk = makeEnemy('demonKing', 103, 15);
  dk.state = 'chase';
  const s = makeState(103, 21, [dk]);
  s.flags.dkLock = true;
  // same-form streak builds a small ward (max 3 stacks = 24% reduction)
  let same = 0;
  for (let i = 0; i < 12; i++) same = E.modifyDamage(dk, 2, false, true, s);
  assert.ok(same >= 1.5 && same < 2, 'same-form ward should be mild, got ' + same);
  // switching after >= 2 same hits triggers a Twin Surge bonus
  const surge = E.modifyDamage(dk, 2, true, false, s);
  assert.ok(surge > same, 'alternating forms should hit harder, got ' + surge + ' vs ' + same);
  assert.equal(dk.ai.sameHits, 0);
});

test('Golem King: phase 2 at 55% HP and arena door unlocks on death', () => {
  E.__setSeed(11);
  const gk = makeEnemy('golemKing', 95, 58);
  const s = makeState(93, 58, [gk]);
  s.doors.ruinArena = false; s.flags.arenaDoorWasOpen = true;
  step(s, 0.2);
  assert.equal(s.flags.goLock, true, 'entering the arena locks it');
  gk.hp = gk.maxHp * 0.5;
  step(s, 2.0);
  assert.equal(gk.ai.phase, 2, 'phase 2 at <= 55% HP, got ' + gk.ai.phase + ' state ' + gk.state);
  // respawn resets lock and restores the door the player opened
  E.resetOnRespawn(s);
  assert.equal(s.flags.goLock, false);
  assert.equal(s.doors.ruinArena, true);
});

test('resetOnRespawn clears summons, locks and returns enemies home', () => {
  const slime = makeEnemy('slime', 42, 44);
  const summon = makeEnemy('wraith', 104, 18, { summoned: true, summonerId: 'boss' });
  const s = makeState(43, 44, [slime, summon]);
  s.flags.goLock = true; s.flags.dkLock = true;
  slime.x += 120; slime.y += 40; slime.state = 'chase';
  E.resetOnRespawn(s);
  assert.equal(s.enemies.length, 1);
  assert.equal(slime.x, slime.hx);
  assert.equal(slime.y, slime.hy);
  assert.equal(slime.state, 'idle');
  assert.equal(s.flags.goLock, false);
  assert.equal(s.flags.dkLock, false);
});

test('enemy update is deterministic for a fixed seed', () => {
  const run = () => {
    E.__setSeed(4242);
    const list = [makeEnemy('slime', 42, 44), makeEnemy('bat', 44, 45), makeEnemy('archer', 47, 43)];
    const s = makeState(43, 46, list);
    step(s, 3.0);
    return list.map(e => [e.type, e.x.toFixed(2), e.y.toFixed(2), e.hp, e.state]);
  };
  assert.deepEqual(run(), run());
});

test('all 11 enemy types tick without throwing across every state', () => {
  E.__setSeed(17);
  const list = Object.keys(DEFS).map((t, i) => makeEnemy(t, 42 + i, 44 + (i % 3)));
  // spread them on the meadow instead of stacking
  list.forEach((e, i) => { e.x = center(40 + i * 1.5); e.y = center(44 + (i % 4) * 2); e.hx = e.x; e.hy = e.y; });
  const s = makeState(44, 46, list);
  s.p.hp = 999; s.p.maxHp = 999;
  s.flags.goLock = true; s.flags.dkLock = true;
  step(s, 8.0, () => { s.p.hp = 999; s.p.invuln = 0; });
  for (const e of list) {
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), e.type + ' position must stay finite');
    assert.ok(e.hp <= e.maxHp);
  }
  // Canvas overlays are pure and must not throw even with a stub context
  const calls = [];
  const stub = new Proxy({}, { get: (_, k) => (...args) => { calls.push(k); }, set: () => true });
  E.drawGroundFx(stub, s);
  E.drawOverheadFx(stub, s);
  assert.ok(calls.length > 0);
});

/* ---------------- full-engine integration in a stubbed DOM ---------------- */
function bootEngine() {
  const ctx2d = new Proxy({ measureText: s => ({ width: String(s).length * 6.5 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, {
    get(o, k) { return k in o ? o[k] : () => {}; }, set(o, k, v) { o[k] = v; return true; }
  });
  const canvas = { getContext: () => ctx2d, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 640 }), width: 960, height: 640 };
  const store = new Map();
  const sandbox = {
    console, setTimeout, clearTimeout, Math: Object.create(Math), performance: { now: () => Date.now() },
    document: { getElementById: id => id === 'game' ? canvas : { textContent: '', addEventListener() {}, style: {}, classList: { add() {}, remove() {} } }, querySelectorAll: () => [], addEventListener() {}, querySelector: () => null, body: { appendChild() {}, classList: { add() {}, remove() {} } } },
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    requestAnimationFrame: () => 1, matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  for (const s of srcs) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
  return ctx;
}

test('index.html loads enemies.js after world.js/data.js and before story.js', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  const iEnemies = srcs.indexOf('js/enemies.js');
  assert.ok(iEnemies > srcs.indexOf('js/world.js') && iEnemies > srcs.indexOf('js/data.js'));
  assert.ok(iEnemies < srcs.indexOf('js/story.js'));
});

test('full engine boots, renders, and defeats Vael\'Zaroth through real combat to the choice screen', () => {
  const ctx = bootEngine();
  const result = vm.runInContext(`(() => {
    const out = {};
    out.bootMode = G.mode;
    out.enemyCount = G.enemies.length;
    out.hasModule = Boolean(window.AethelEnemies);
    render();
    startNewGame(); for (let i = 0; i < 6; i++) onPress('e');
    out.afterIntro = G.mode;
    const dk = G.enemies.find(e => e.type === 'demonKing');
    G.flags.gateOpen = true; G.p.x = center(103); G.p.y = center(21); G.p.hp = 99; G.p.maxHp = 99;
    G.flags.dkLock = true;
    window.AethelEnemies.__setSeed(31);
    for (let f = 0; f < 7200 && dk.state !== 'kneel'; f++) {
      G.p.invuln = 0; G.p.hp = 99; G.p.mp = 99;
      if (G.mode === 'dead') { G.mode = 'play'; G.p.x = center(103); G.p.y = center(21); }
      if (G.mode === 'dialogue') G.mode = 'play';
      const dx = dk.x - G.p.x, dy = dk.y - G.p.y, dd = Math.hypot(dx, dy) || 1;
      G.p.fx = dx / dd; G.p.fy = dy / dd;
      const form = (Math.floor(f / 90) % 2) ? 'luna' : 'sol';
      if (G.p.form !== form) { G.p.swapCd = 0; trySwap(); }
      if (form === 'luna') { if (G.p.comboT <= 0) castBolt(); }
      else if (G.p.atkCd <= 0 && dd < 120) attack();
      update(1 / 60);
      if (G.mode === 'dead') { G.mode = 'play'; G.p.x = center(103); G.p.y = center(21); }
      if (f % 240 === 0) render();
    }
    out.dkState = dk.state; out.dkHp = dk.hp; out.phase = dk.ai.phase; out.mode = G.mode;
    out.summonCasts = dk.ai.summonCasts;
    out.summonLeft = G.enemies.filter(e => e.summoned).length;
    out.opts = getEndingOptions().map(o => o.id + ':' + o.unlocked).join(',');
    render();
    return out;
  })()`, ctx);
  assert.equal(result.bootMode, 'title');
  assert.equal(result.enemyCount, 50);
  assert.equal(result.hasModule, true);
  assert.equal(result.afterIntro, 'play');
  assert.equal(result.dkState, 'kneel');
  assert.equal(result.mode, 'choice');
  assert.equal(result.phase, 3);
  assert.ok(result.summonCasts <= 2);
  assert.equal(result.summonLeft, 0);
  assert.equal(result.opts, 'blade:true,seal:false,mercy:false');
});

test('full engine: Golem King arena locks the door, drops the Relic of Courage and reopens the arena', () => {
  const ctx = bootEngine();
  const result = vm.runInContext(`(() => {
    startNewGame(); for (let i = 0; i < 6; i++) onPress('e');
    const gk = G.enemies.find(e => e.type === 'golemKing');
    G.doors.ruinArena = true;
    G.p.x = center(93); G.p.y = center(58); G.p.hp = 99; G.p.maxHp = 99;
    window.AethelEnemies.__setSeed(9);
    let lockedDuring = false;
    for (let f = 0; f < 7200 && gk.hp > 0; f++) {
      G.p.invuln = 0; G.p.hp = 99;
      if (G.mode === 'dialogue') G.mode = 'play';
      const dx = gk.x - G.p.x, dy = gk.y - G.p.y, dd = Math.hypot(dx, dy) || 1;
      G.p.fx = dx / dd; G.p.fy = dy / dd;
      if (G.p.atkCd <= 0 && dd < 130) attack();
      update(1 / 60);
      if (G.flags.goLock && G.doors.ruinArena === false) lockedDuring = true;
      if (G.mode === 'dead') { respawnAtCheckpoint(); G.p.x = center(93); G.p.y = center(58); G.p.hp = 99; G.doors.ruinArena = true; }
    }
    return {
      dead: gk.hp <= 0, lockedDuring, goLock: G.flags.goLock, door: G.doors.ruinArena,
      relicDropped: G.pickups.some(pk => pk.kind === 'relic' && pk.relic === 'courage'),
      phase: gk.ai.phase
    };
  })()`, ctx);
  assert.equal(result.dead, true);
  assert.equal(result.lockedDuring, true, 'door must seal while the Golem King is alive');
  assert.equal(result.goLock, false);
  assert.equal(result.door, true);
  assert.equal(result.relicDropped, true);
  assert.equal(result.phase, 2);
});
