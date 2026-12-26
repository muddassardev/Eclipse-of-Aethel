/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   enemies.js : enemy AI state machines, encounter helpers,
                combat modifiers, boss phases and telegraph FX (AET-04)

   Design rules:
   - Game state simulation is independent of rendering; drawGroundFx and
     drawOverheadFx are purely cosmetic overlays.
   - Baseline forms always suffice: Sol force for armor/bones, Luna spirit
     bolts (K, free from the start) for spirits, Luna dash/flanking and Sol
     recovery-window punishes for knights. Purchases/skills only add comfort.
   - Enemy objects remain plain JSON-friendly data. Top-level fields used by
     game.js / sprites.js are preserved: id, type, d, x, y, hx, hy, hp, maxHp,
     t, flash, tele, state, cd, vx, vy, stun. Internal timers live in e.ai.
   ============================================================ */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const SUMMON_CAP = 2;          // max living summoned minions at once
  const SUMMON_CASTS_MAX = 2;    // max summon waves per Vael'Zaroth attempt
  const NPC_SPACE = 32;          // enemies never crowd onto friendly NPCs
  const CRYSTAL_SANCTUARY = 46;  // radius around save crystals that enemies respect
  const SLEEP_DIST = 640;        // enemies farther than this tick cheaply

  /* Arena pixel bounds (tile coordinates derived from world.js geometry) */
  const ARENAS = {
    golemKing: { minTx: 89, maxTx: 102, minTy: 45, maxTy: 74 },
    demonKing: { minTx: 93, maxTx: 114, minTy: 11, maxTy: 24 }
  };

  /* Per-type AI tuning. Movement speed, contact/attack damage, radii, XP and
     gold still come from ENEMY_DEFS (d.spd, d.dmg, d.r, d.xp, d.gold). */
  const PROFILES = {
    slime: {
      aggro: 168, leash: 280, windup: 0.46, recover: 0.82, cooldown: 1.35,
      attackRange: 82, lungeSpeed: 215, lungeTime: 0.24, poise: 3.2,
      tint: '#8de86c', role: 'Melee timing lesson', weak: 'Both forms; strike after its hop lunge',
      tip: 'Watch the flatten wind-up, step aside, then counter.'
    },
    bat: {
      aggro: 215, leash: 320, windup: 0.40, recover: 0.72, cooldown: 1.25,
      orbitDist: 92, swoopSpeed: 270, swoopTime: 0.34, poise: 2.4,
      tint: '#9070d0', role: 'Erratic swooper', weak: 'Luna bolts or wide Sol swings after swoop',
      tip: 'Bats glide over water and gaps; punish their tired hover.'
    },
    skeleton: {
      aggro: 195, leash: 300, windup: 0.50, recover: 0.88, cooldown: 1.30,
      attackRange: 50, slashReach: 60, poise: 4.8,
      tint: '#f0de9c', role: 'Armored melee sentinel', weak: 'Sol’s blade (+1 dmg); resists spirit magic',
      tip: 'Sol shatters bones quickly; Luna bolts barely scratch them.'
    },
    wraith: {
      aggro: 225, leash: 260, windup: 0.72, recover: 1.10, cooldown: 1.60,
      preferredDist: 135, orbSpeed: 170, poise: 5,
      tint: '#bafff4', role: 'Veiled spirit caster', weak: 'Luna’s spirit bolt (K); immune to steel',
      tip: 'Shift to Luna (Q) to reveal spirits and burn them with K.'
    },
    archer: {
      aggro: 255, leash: 330, windup: 0.80, recover: 1.15, cooldown: 1.85,
      minBand: 140, maxBand: 230, arrowSpeed: 265, poise: 4,
      tint: '#cfa162', role: 'Kiting ranged marksman', weak: 'Rush during nocking or snipe with Luna K',
      tip: 'Aim locks near the end of the draw line — sidestep late.'
    },
    golem: {
      aggro: 185, leash: 270, windup: 0.80, recover: 1.55, cooldown: 1.85,
      slamRange: 72, slamRadius: 72, boulderRange: 205, poise: 7.5,
      tint: '#c4a476', role: 'Heavy stone guardian', weak: 'Sol’s heavy force; long recovery after slams',
      tip: 'Sol’s sword ignores stone armor; dodge the ring, then punish.'
    },
    knight: {
      aggro: 225, leash: 310, windup: 0.56, recover: 1.05, cooldown: 1.45,
      attackRange: 54, cleaveReach: 64, chargeSpeed: 305, poise: 6.5,
      tint: '#7d5eb5', role: 'Shielded duelist', weak: 'Flank, punish recovery, or break guard with Sol',
      tip: 'Front shields blunt steel. Circle behind or smash during recovery.'
    },
    imp: {
      aggro: 240, leash: 330, windup: 0.66, recover: 0.92, cooldown: 1.55,
      minBand: 125, maxBand: 195, orbSpeed: 192, poise: 3,
      tint: '#d28cff', role: 'Trickster orb lobber', weak: 'Any form; corner it between hops',
      tip: 'Imps hop sideways before casting — close the gap quickly.'
    },
    boar: {
      aggro: 220, leash: 320, windup: 0.85, recover: 1.25, crashRecover: 2.2, cooldown: 1.7,
      chargeSpeed: 330, chargeTime: 0.95, poise: 6,
      tint: '#b07050', role: 'Line charger', weak: 'Lure into trees/walls, then punish the daze',
      tip: 'Sidestep the lane — a boar that hits stone stuns itself.'
    },
    golemKing: {
      aggro: 340, leash: 900, windup: 0.80, recover: 1.6, cooldown: 1.45,
      slamRadius: 94, poise: 999, tint: '#d8b46c', role: 'Boss — Relic of Courage',
      weak: 'Sol punishes recovery; Luna bolts pelt between slams',
      tip: 'Phase II adds a charging rush that shatters into rocks on walls.'
    },
    demonKing: {
      aggro: 420, leash: 1200, windup: 0.65, recover: 1.05, cooldown: 1.05,
      poise: 999, tint: '#9b46d8', role: 'Final boss — Vael’Zaroth',
      weak: 'Alternate Sol and Luna to break Curse Resonance',
      tip: 'Switch forms between volleys for Twin Surge. Blade always ends it; Seal needs 3 Relics; Mercy needs Truth + Twin Harmony.'
    }
  };

  let summonSeq = 0;
  let wraithHintCooldown = 0;

  /* Deterministic RNG for AI decisions. Tests can seed it with __setSeed();
     the browser leaves it unseeded so encounters stay varied. */
  let aiSeed = 0;
  function aiRandom() {
    if (!aiSeed) return Math.random();
    aiSeed = (Math.imul(aiSeed, 1664525) + 1013904223) >>> 0;
    return aiSeed / 4294967296;
  }
  function setSeed(s) { aiSeed = (s >>> 0) || 0; }

  /* ---------------- engine bridge (works in browser, VM and pure Node) ---------------- */
  function globalFn(name) {
    try { return typeof root[name] === 'function' ? root[name] : null; } catch (e) { return null; }
  }
  // Resolve a top-level data binding: prefers a same-realm lexical const (browser,
  // VM scripts) and falls back to the shared root (Node require) so both entry
  // paths see ENEMY_DEFS, NPCS, CRYSTALS and DOORS.
  let boundData = null; // set by __bindData when the module is required outside the page
  function shared(name) {
    if (boundData && boundData[name]) return boundData[name];
    try { if (typeof root[name] !== 'undefined' && root[name]) return root[name]; } catch (e) { /* ignore */ }
    return null;
  }
  function getDefs() {
    try { if (typeof ENEMY_DEFS !== 'undefined' && ENEMY_DEFS) return ENEMY_DEFS; } catch (e) { /* lexical TDZ guard */ }
    return shared('ENEMY_DEFS');
  }
  function sfx(name) {
    try { if (typeof SFX !== 'undefined' && SFX && typeof SFX[name] === 'function') SFX[name](); } catch (e) { /* audio optional */ }
  }
  function emitBurst(state, x, y, color, n, spd) {
    const fn = globalFn('burst');
    if (fn) { fn(x, y, color, n, spd); return; }
    if (!state.particles) state.particles = [];
    for (let i = 0; i < (n || 8); i++) {
      const a = aiRandom() * TAU, s = 30 + aiRandom() * (spd || 100);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0.4, color, size: 3 });
    }
  }
  function emitText(state, x, y, txt, color) {
    const fn = globalFn('floatText');
    if (fn) { fn(x, y, txt, color); return; }
    if (!state.texts) state.texts = [];
    state.texts.push({ x, y, txt, color, t: 1 });
  }
  function emitToast(state, msg, color, throttleKey, throttleSec) {
    if (throttleKey) {
      if (!state.flags) state.flags = {};
      const now = state.time || 0;
      const lastKey = '__toast_' + throttleKey;
      if (state.flags[lastKey] != null && now - state.flags[lastKey] < (throttleSec || 8)) return;
      state.flags[lastKey] = now;
    }
    const fn = globalFn('toast');
    if (fn) { fn(msg, color); return; }
    if (!state.toasts) state.toasts = [];
    state.toasts.push({ msg, color, t: 4 });
  }
  function skillOwned(state, id) {
    if (state && state.p && state.p.skills && state.p.skills[id]) return true;
    const fn = globalFn('has');
    if (fn) { try { return Boolean(fn(id)); } catch (e) { return false; } }
    return false;
  }
  function tileSize() { try { return typeof TILE !== 'undefined' ? TILE : 32; } catch (e) { return 32; } }
  function mapWidth() { try { return typeof MAP_W !== 'undefined' ? MAP_W : 120; } catch (e) { return 120; } }
  function mapHeight() { try { return typeof MAP_H !== 'undefined' ? MAP_H : 90; } catch (e) { return 90; } }

  function tileChar(state, tx, ty) {
    const T = tileSize();
    if (tx < 0 || ty < 0 || tx >= mapWidth() || ty >= mapHeight()) return 'T';
    const direct = globalFn('tileAt');
    if (direct && root.G === state) return direct(tx, ty);
    if (state.map && state.map[ty]) return state.map[ty][tx] || 'T';
    if (root.map && root.map[ty]) return root.map[ty][tx] || 'T';
    return '.';
  }

  function doorOpenAt(state, tx, ty) {
    const dfn = globalFn('doorAtTile');
    if (dfn && root.G === state) {
      const dr = dfn(tx, ty);
      return Boolean(dr && state.doors && state.doors[dr.id]);
    }
    let doors = null;
    try { if (typeof DOORS !== 'undefined') doors = DOORS; } catch (e) { doors = null; }
    doors = doors || shared('DOORS') || state.doorsList || [];
    for (const d of doors) {
      if (d.x === tx && d.y === ty) return Boolean(state.doors && state.doors[d.id]);
    }
    return false;
  }

  function fallbackCanStand(state, c, form, tx, ty) {
    if (c === 'T' || c === '#' || c === 'w' || c === '^' || c === 'F' || c === 'C' || c === 'R') return false;
    if (c === 'D') return doorOpenAt(state, tx, ty);
    if (c === 'G') return Boolean(state.flags && state.flags.gateOpen);
    if (c === '~' || c === 'b' || c === 'n') return form === 'luna';
    return true;
  }

  function canStand(state, px, py, form, r) {
    const T = tileSize();
    const rad = r == null ? 9 : r;
    const cw = (root.G === state) ? globalFn('canWalkAt') : null;
    if (cw) return cw(px, py, form, rad);
    const pts = [
      [px - rad, py - rad * 0.6], [px + rad, py - rad * 0.6],
      [px - rad, py + rad], [px + rad, py + rad]
    ];
    for (const [x, y] of pts) {
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (!fallbackCanStand(state, tileChar(state, tx, ty), form, tx, ty)) return false;
    }
    if (state.blocks) {
      for (const b of state.blocks) {
        if (Math.abs(px - b.x) < T * 0.44 + rad * 0.7 && Math.abs(py - b.y) < T * 0.44 + rad * 0.7) return false;
      }
    }
    return true;
  }

  function hurtsPlayer(state, amount) {
    const fn = (root.G === state) ? globalFn('hurtPlayer') : null;
    const p = state.p;
    if (!p) return false;
    if (fn) {
      const before = p.hp;
      fn(amount);
      return p.hp < before;
    }
    if ((p.invuln || 0) > 0 || (p.shieldT || 0) > 0) return false;
    if (state.mode && state.mode !== 'play') return false;
    let dmg = amount;
    if (p.form === 'sol' && skillOwned(state, 'stoneSkin')) dmg = Math.max(0.5, dmg - 0.5);
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 0.9;
    sfx('hurt');
    if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 5);
    emitText(state, p.x, p.y - 20, '-' + dmg, '#ff6a6a');
    if (p.hp <= 0) {
      if (state.stats) state.stats.deaths = (state.stats.deaths || 0) + 1;
      state.mode = 'dead';
    }
    return true;
  }

  function angleWrap(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }
  function angleDiff(a, b) { return angleWrap(a - b); }
  function turnToward(cur, target, maxStep) {
    const diff = angleDiff(target, cur);
    if (Math.abs(diff) <= maxStep) return angleWrap(target);
    return angleWrap(cur + Math.sign(diff) * maxStep);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function losBlockedChar(state, tx, ty) {
    const c = tileChar(state, tx, ty);
    if (c === 'T' || c === '#' || c === 'w' || c === '^' || c === 'F' || c === 'C' || c === 'R') return true;
    if (c === 'D') return !doorOpenAt(state, tx, ty);
    if (c === 'G') return !(state.flags && state.flags.gateOpen);
    return false;
  }

  // First solid tile along a segment, or null. Used for honest line attacks and sight.
  function rayHit(state, x, y, angle, maxLen, step) {
    const T = tileSize();
    const st = step || 8;
    for (let d = st; d <= maxLen; d += st) {
      const px = x + Math.cos(angle) * d, py = y + Math.sin(angle) * d;
      if (losBlockedChar(state, Math.floor(px / T), Math.floor(py / T))) {
        return { x: px, y: py, dist: d - st, tx: Math.floor(px / T), ty: Math.floor(py / T) };
      }
    }
    return null;
  }

  function hasLineOfSight(ax, ay, bx, by, state) {
    const T = tileSize();
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1) return true;
    const steps = Math.ceil(d / 14);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      if (losBlockedChar(state, Math.floor(x / T), Math.floor(y / T))) return false;
    }
    return true;
  }

  /* ---------------- safe zones, NPC space and arena bounds ---------------- */
  function listConst(name, fallback) {
    try { if (typeof root[name] === 'object' && root[name]) return root[name]; } catch (e) { /* ignore */ }
    // Also check global lexical const bindings (NPCS, CRYSTALS in data.js are const).
    return fallback || [];
  }
  function npcList() {
    try { if (typeof NPCS !== 'undefined' && NPCS) return NPCS; } catch (e) { /* ignore */ }
    return shared('NPCS') || [];
  }
  function crystalList() {
    try { if (typeof CRYSTALS !== 'undefined' && CRYSTALS) return CRYSTALS; } catch (e) { /* ignore */ }
    return shared('CRYSTALS') || [];
  }

  function isPlayerSanctuary(state) {
    const p = state.p;
    const T = tileSize();
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    // Emberfall village interior is a safe hub
    if (tx >= 9 && tx <= 35 && ty >= 37 && ty <= 55) return true;
    const crys = crystalList();
    for (const c of crys) {
      if (Math.hypot(p.x - (c.x * T + T / 2), p.y - (c.y * T + T / 2)) < CRYSTAL_SANCTUARY) return true;
    }
    return false;
  }

  function nearProtectedObject(px, py, state, self) {
    const T = tileSize();
    const npcs = npcList();
    for (const n of npcs) {
      if (n.id === 'kaelen' && state.flags && state.flags.kaelenState === 'slain') continue;
      // Spirits and NPCs keep a calm personal bubble; Elen's grove center stays extra calm
      const rad = n.spiritOnly ? 56 : NPC_SPACE;
      if (Math.abs(px - (n.x * T + T / 2)) < rad && Math.abs(py - (n.y * T + T / 2)) < rad) return true;
    }
    const crys = crystalList();
    for (const c of crys) {
      if (Math.hypot(px - (c.x * T + T / 2), py - (c.y * T + T / 2)) < CRYSTAL_SANCTUARY - 6) return true;
    }
    return false;
  }

  function clampToArena(e, state) {
    if (!e.d || !e.d.boss) return;
    const a = ARENAS[e.type];
    if (!a) return;
    const T = tileSize();
    const pad = (e.d.r || 20) + 4;
    e.x = clamp(e.x, a.minTx * T + pad, a.maxTx * T - pad);
    e.y = clamp(e.y, a.minTy * T + pad, a.maxTy * T - pad);
  }

  function moveEnemy(e, dx, dy, form, state, ignoreNpcSpace) {
    const T = tileSize();
    const r = e.d.r * 0.55;
    const boundsOk = (x, y) => x > T * 2 + r && y > T * 2 + r && x < (mapWidth() - 2) * T - r && y < (mapHeight() - 2) * T - r;
    const ok = (x, y) => boundsOk(x, y) && canStand(state, x, y, form, r) &&
      (ignoreNpcSpace || !nearProtectedObject(x, y, state, e));
    if (dx !== 0) {
      const nx = e.x + dx;
      if (ok(nx, e.y)) e.x = nx;
    }
    if (dy !== 0) {
      const ny = e.y + dy;
      if (ok(e.x, ny)) e.y = ny;
    }
    clampToArena(e, state);
  }

  function findWalkableNear(state, x, y, form, r) {
    if (canStand(state, x, y, form, r)) return { x, y };
    for (let rad = 16; rad <= 128; rad += 16) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const nx = x + Math.cos(a) * rad, ny = y + Math.sin(a) * rad;
        if (canStand(state, nx, ny, form, r)) return { x: nx, y: ny };
      }
    }
    return { x, y };
  }

  /* ---------------- enemy state helpers ---------------- */
  function ensureAi(e) {
    if (e.ai && e.ai.sameHits == null) e.ai.sameHits = 0; // tolerate hand-built test states
    if (e.ai) {
      if (!e.baseD) e.baseD = e.d; // in case older state lacked baseD
      return e.ai;
    }
    const def = getDefs();
    const canonical = def && def[e.type] ? def[e.type] : e.d;
    e.baseD = canonical;
    e.d = canonical;
    if (e.cd == null) e.cd = 0.8;
    if (e.stun == null) e.stun = 0;
    if (e.vx == null) e.vx = 0;
    if (e.vy == null) e.vy = 0;
    if (e.hx == null) e.hx = e.x;
    if (e.hy == null) e.hy = e.y;
    e.ai = {
      t: 0,                    // timer inside current state
      moveKind: null,          // lunge, slash, slam, arrow, charge...
      aimAngle: e.faceAngle != null ? e.faceAngle : 0,
      phase: 1,
      nextPattern: 0,
      poise: 0,
      volleyLeft: 0,
      volleyT: 0,
      didHit: false,
      secondWave: false,
      summonCasts: 0,
      summonsSpawned: false,
      lastHitForm: null,
      sameHits: 0,
      surgeCd: 0,
      orbitDir: aiRandom() < 0.5 ? -1 : 1,
      wanderT: 0,
      wanderAngle: aiRandom() * TAU,
      poseKey: '',
      guardHits: 0
    };
    return e.ai;
  }

  function resetEnemyTransient(e) {
    ensureAi(e);
    const keepSummons = e.ai.summonCasts;
    const def = getDefs();
    if (def && def[e.type]) { e.d = def[e.type]; e.baseD = e.d; }
    e.ai = {
      t: 0, moveKind: null, aimAngle: 0, phase: 1, nextPattern: 0, poise: 0,
      volleyLeft: 0, volleyT: 0, didHit: false, secondWave: false,
      summonCasts: 0, summonsSpawned: false, lastHitForm: null, sameHits: 0,
      surgeCd: 0, orbitDir: aiRandom() < 0.5 ? -1 : 1, wanderT: 0,
      wanderAngle: aiRandom() * TAU, poseKey: '', guardHits: 0
    };
    void keepSummons;
    e.state = 'idle';
    e.tele = 0;
    e.stun = 0;
    e.cd = 0.6 + aiRandom() * 0.6;
    e.vx = 0; e.vy = 0;
    e.guarding = false;
    e.guardBrokenT = 0;
    e.blockFlash = 0;
    e.dazed = false;
    e.exposed = false;
    e.veiled = false;
    e.revealed = false;
    if (e.baseD) e.d = e.baseD;
  }

  function setState(e, next, duration) {
    e.state = next;
    e.ai.t = duration;
    if (e.ai.pendingKind) { e.ai.moveKind = e.ai.pendingKind; e.ai.pendingKind = null; }
    if (next === 'windup') {
      e.ai.didHit = false;
      e.ai.windupTotal = duration;
      e.tele = e.ai.moveKind === 'slam' ? Math.min(0.8, duration) : (e.type === 'demonKing' ? Math.min(0.5, duration) : 0);
      e.isSlamWindup = (e.ai.moveKind === 'slam');
    } else {
      e.tele = 0;
      e.isSlamWindup = false;
    }
    e.exposed = (next === 'recover');
    syncPose(e);
  }

  function syncPose(e) {
    const ai = e.ai;
    const base = e.baseD || e.d;
    let key = 'normal', color = base.color;
    if (e.state === 'windup') { key = 'windup'; color = PROFILES[e.type] ? PROFILES[e.type].tint : base.color; }
    else if (e.state === 'attack' && e.type !== 'boar') { key = 'attack'; }
    else if (e.type === 'wraith' && e.veiled) { key = 'veiled'; color = '#478089'; }
    else if (e.type === 'wraith' && e.revealed) { key = 'revealed'; color = '#9ff8ee'; }
    if (ai.poseKey !== key) {
      ai.poseKey = key;
      e.d = key === 'normal' ? base : Object.assign({}, base, { color });
    }
  }

  /* ---------------- projectiles & melee hits ---------------- */
  function spawnShot(state, e, kind, speed, angle, dmg, life, offsetExtra) {
    if (!state.projectiles) state.projectiles = [];
    const off = e.d.r + (offsetExtra == null ? 6 : offsetExtra);
    const pr = {
      kind: kind, from: 'enemy',
      x: e.x + Math.cos(angle) * off,
      y: e.y + Math.sin(angle) * off,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      dmg: dmg, t: life
    };
    state.projectiles.push(pr);
    return pr;
  }

  function hitPlayerArc(state, e, reach, halfAngle, angle, dmg) {
    const p = state.p;
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d > reach) return false;
    const diff = Math.abs(angleDiff(Math.atan2(dy, dx), angle));
    if (diff > halfAngle && d > e.d.r + 4) return false;
    return hurtsPlayer(state, dmg);
  }

  /* ---------------- combat modifiers (called from game.js damageEnemy) ---------------- */
  function modifyDamage(e, amount, isMagic, isSol, stateArg) {
    const state = stateArg || root.G;
    if (!e || !e.d || e.hp <= 0 || e.spawning > 0) return amount;
    ensureAi(e);
    const ai = e.ai;
    let dmg = amount;

    // Eclipse Knight directional shield
    if (e.type === 'knight' && !e.d.boss) {
      if (e.guarding && !(e.guardBrokenT > 0) && (e.state === 'advance' || e.state === 'chase' || e.state === 'idle')) {
        const attackerAng = state && state.p ? Math.atan2(state.p.y - e.y, state.p.x - e.x) : e.guardAngle;
        const front = Math.abs(angleDiff(attackerAng, e.guardAngle != null ? e.guardAngle : 0)) <= 1.2;
        if (front) {
          const powerBreak = isSol && !isMagic && skillOwned(state, 'powerStrike');
          if (powerBreak || (!isMagic && (ai.guardHits || 0) >= 2)) {
            e.guardBrokenT = 2.6;
            e.guarding = false;
            e.stun = Math.max(e.stun || 0, 0.75);
            setState(e, 'recover', 1.5);
            ai.guardHits = 0;
            e.blockFlash = 0.3;
            sfx('smash');
            emitText(state, e.x, e.y - 32, 'Guard Break!', '#ffb347');
            dmg += 1;
          } else if (isMagic) {
            dmg *= 0.85;
            ai.guardHits = (ai.guardHits || 0) + 0.5;
            e.blockFlash = 0.18;
          } else {
            dmg *= 0.35;
            ai.guardHits = (ai.guardHits || 0) + 1;
            e.blockFlash = 0.2;
            sfx('denied');
            emitToast(state, 'Shielded! Flank the knight, strike its recovery, or break guard with Sol.', '#cfd6e4', 'knightTip', 22);
          }
        }
      }
    }

    // Form matchup rules (self-contained here so modifyDamage is honest on its own;
    // game.js no longer re-applies these — they live here only and never compound):
    //   resistMagic: Luna spirit bolts are halved against bone.
    //   weakSol:     Sol steel hits +1 on bone and stone.
    //   armor:       non-Sol sword strikes are blunted on stone (Luna has no sword).
    //   A Luna spirit bolt is pure magic, not a sword strike: armor never blunts it.
    if (e.d.resistMagic && isMagic) dmg *= 0.5;
    if (e.d.weakSol && isSol && !isMagic) dmg += 1;
    if (e.d.armor && !isMagic && !isSol) dmg *= 0.6;

    // Punish windows: recovery & wall-crash daze
    if (e.state === 'recover' || e.stun > 0) {
      if (e.dazed) dmg *= 1.5;
      else dmg *= 1.25;
    }

    // Curse Resonance on Vael'Zaroth — rewards alternating forms, never blocks one form
    if (e.type === 'demonKing' && e.state !== 'kneel') {
      const form = isSol ? 'sol' : 'luna';
      if (ai.lastHitForm && ai.lastHitForm !== form && ai.sameHits >= 2 && ai.surgeCd <= 0) {
        dmg += 2;
        ai.sameHits = 0;
        ai.surgeCd = 1.2;
        ai.twinSurgeFlash = 0.6;
        emitText(state, e.x, e.y - 42, 'Twin Surge!', '#9fe89f');
        emitBurst(state, e.x, e.y, '#9fe89f', 18, 160);
        sfx('magic');
      } else {
        if (ai.lastHitForm === form) ai.sameHits = (ai.sameHits || 0) + 1;
        else { ai.lastHitForm = form; ai.sameHits = 1; }
        const stacks = Math.min(3, Math.floor(ai.sameHits / 4));
        dmg *= (1 - stacks * 0.08); // max 24% resistance, still viable in any build
      }
      ai.lastHitForm = form;
    }

    dmg = Math.round(dmg * 2) / 2;
    return Math.max(0.5, dmg);
  }

  function afterDamage(e, hpBefore, amount, isMagic, isSol, stateArg) {
    const state = stateArg || root.G;
    if (!e || !state) return;
    ensureAi(e);
    const ai = e.ai;

    // Track kills for bestiary & form-stats even if other systems inspect kills
    if (e.hp <= 0 && hpBefore > 0) {
      state.stats = state.stats || {};
      state.stats.killsByType = state.stats.killsByType || {};
      state.stats.killsByType[e.type] = (state.stats.killsByType[e.type] || 0) + 1;
      const form = state.p && state.p.form === 'luna' ? 'luna' : 'sol';
      state.stats.killsByForm = state.stats.killsByForm || { sol: 0, luna: 0 };
      state.stats.killsByForm[form] = (state.stats.killsByForm[form] || 0) + 1;
    }

    // Steel hitting a wraith: native damageEnemy already rejected it
    if (e.hp === hpBefore && e.type === 'wraith' && !isMagic) {
      emitText(state, e.x, e.y - 34, 'Shift Q → Luna, bolt K!', '#8fe8dc');
      emitToast(state, 'Spirits phase through steel. Become Luna (Q) and cast spirit bolts (K).', '#8fe8dc', 'wraithTip', 10);
      return;
    }
    if (e.hp >= hpBefore || e.hp <= 0 || e.state === 'kneel') return;

    // First-time weakness coaching (one per save)
    if (!state.flags) state.flags = {};
    if (e.type === 'golem' && !state.flags.tipGolemArmor && e.hp > 0) {
      if (!isSol || isMagic) {
        state.flags.tipGolemArmor = true;
        emitToast(state, 'Stone Guardian armor — Sol’s heavy blade (Q, then J) cracks stone fastest!', '#ffb347');
      }
    }
    if (e.d.resistMagic && isMagic && !state.flags.tipSkeletonMagic) {
      state.flags.tipSkeletonMagic = true;
      emitToast(state, 'Bone Sentinels resist magic — Sol’s steel shatters them.', '#ffd76a');
    }

    // Knockback impulse (non-bosses only; mass-scaled)
    if (!e.d.boss) {
      const mass = e.type === 'golem' ? 0.3 : e.type === 'boar' ? 0.45 : e.type === 'knight' ? 0.65 : 1;
      const kb = (isSol ? 150 : 90) * mass;
      const fromX = state.p ? state.p.x : e.hx, fromY = state.p ? state.p.y : e.hy;
      const a = Math.atan2(e.y - fromY, e.x - fromX);
      e.vx = (e.vx || 0) + Math.cos(a) * kb;
      e.vy = (e.vy || 0) + Math.sin(a) * kb;
      // Luna melee on boss-immune logic never reaches here; poise builds for non-bosses
      ai.poise = (ai.poise || 0) + (isSol ? 1.5 : 0.9) * Math.min(amount, 4);
      const prof = PROFILES[e.type] || { poise: 5 };
      let threshold = prof.poise;
      if (e.type === 'boar' && e.state === 'attack') threshold *= 2.5; // charging boars resist flinch
      if (ai.poise >= threshold && e.state !== 'attack') {
        ai.poise = 0;
        e.tele = 0;
        e.guarding = false;
        e.stun = Math.max(e.stun || 0, 0.32);
        setState(e, 'recover', 0.7);
        emitText(state, e.x, e.y - 30, 'Stagger', '#ffd76a');
      }
    }
  }

  function onBossKneel(state) {
    removeSummons(state);
    if (state.flags) state.flags.dkLock = false;
    // Discard any stale boss telegraphs so the choice screen is calm
    for (const e of state.enemies) {
      if (e.d && e.d.boss && e.state === 'kneel') { e.tele = 0; e.guarding = false; e.ai.t = 0; }
    }
  }

  function removeSummons(state) {
    if (!state.enemies) return;
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      if (state.enemies[i].summoned) state.enemies.splice(i, 1);
    }
  }

  function resetOnRespawn(state) {
    removeSummons(state);
    if (state.flags) {
      state.flags.goLock = false;
      state.flags.dkLock = false;
      if (state.flags.arenaDoorWasOpen) {
        state.doors = state.doors || {};
        state.doors.ruinArena = true;
        state.flags.arenaDoorWasOpen = false;
      }
    }
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      resetEnemyTransient(e);
      if (e.d && e.d.boss) {
        e.x = e.hx; e.y = e.hy;
      } else {
        const dHome = Math.hypot(e.hx - state.p.x, e.hy - state.p.y);
        const dCur = Math.hypot(e.x - state.p.x, e.y - state.p.y);
        if (dCur < 340) { e.x = e.hx; e.y = e.hy; }
        else if (dHome > 400) { e.x = e.hx; e.y = e.hy; }
      }
    }
  }

  /* ---------------- spawning helpers ---------------- */
  function createMinion(type, px, py, boss, state) {
    const defs = getDefs();
    const def = defs && defs[type];
    if (!def) return null;
    const T = tileSize();
    const spot = findWalkableNear(state, px, py, 'sol', def.r * 0.6);
    summonSeq += 1;
    const e = {
      id: 'summon' + summonSeq, type: type, d: def, baseD: def,
      x: spot.x, y: spot.y, hx: spot.x, hy: spot.y,
      hp: def.hp, maxHp: def.hp, t: 0,
      flash: 0, tele: 0, state: 'idle', cd: 1.2, vx: 0, vy: 0, stun: 0,
      summoned: true, summonerId: boss.id, spawning: 0.9
    };
    ensureAi(e);
    return e;
  }

  function summonWave(state, boss, types) {
    const ai = boss.ai;
    const aliveSummons = state.enemies.filter(x => x.summoned && x.hp > 0).length;
    if (ai.summonCasts >= SUMMON_CASTS_MAX || aliveSummons >= SUMMON_CAP) return false;
    ai.summonCasts += 1;
    const p = state.p;
    let added = 0;
    for (let i = 0; i < types.length; i++) {
      if (aliveSummons + added >= SUMMON_CAP) break;
      const a = (i === 0 ? 0 : Math.PI) + aiRandom() * 0.8 - 0.4 + Math.atan2(p.y - boss.y, p.x - boss.x) + Math.PI * 0.5;
      const m = createMinion(types[i], boss.x + Math.cos(a) * 92, boss.y + Math.sin(a) * 92, boss, state);
      if (m) { state.enemies.push(m); added++; emitBurst(state, m.x, m.y, '#a03ae0', 14, 120); }
    }
    if (added > 0) {
      emitToast(state, 'Twilight shades answer the King — Sol breaks bones, Luna burns spirits!', '#d8a8ff');
      sfx('magic');
      return true;
    }
    return false;
  }

  /* ---------------- movement helpers shared by handlers ---------------- */
  function applyKnockback(e, dt, form, state) {
    if (!e.vx && !e.vy) return;
    const damp = Math.exp(-10 * dt);
    moveEnemy(e, e.vx * dt, e.vy * dt, form, state, false);
    e.vx *= damp; e.vy *= damp;
    if (Math.abs(e.vx) < 2) e.vx = 0;
    if (Math.abs(e.vy) < 2) e.vy = 0;
  }

  function separationVelocity(e, state) {
    if (e.d && e.d.boss) return { x: 0, y: 0 };
    let sx = 0, sy = 0;
    const list = state.enemies || [];
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === e || o.hp <= 0 || o.spawning > 0) continue;
      const dx = e.x - o.x, dy = e.y - o.y;
      const minD = e.d.r + o.d.r + 4;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < minD * minD) {
        const d = Math.sqrt(d2);
        const push = (minD - d) / minD * 95;
        sx += (dx / d) * push;
        sy += (dy / d) * push;
      }
    }
    return { x: sx, y: sy };
  }

  function moveWithSeparation(e, vx, vy, dt, form, state) {
    const sep = separationVelocity(e, state);
    moveEnemy(e, (vx + sep.x) * dt, (vy + sep.y) * dt, form, state, false);
  }

  function wanderHome(e, dt, form, state, speedScale) {
    const ai = e.ai;
    const T = tileSize();
    const hx = e.hx != null ? e.hx : e.x, hy = e.hy != null ? e.hy : e.y;
    const dh = Math.hypot(hx - e.x, hy - e.y);
    if (dh > 36) {
      const a = Math.atan2(hy - e.y, hx - e.x);
      e.faceAngle = a;
      moveWithSeparation(e, Math.cos(a) * e.d.spd * 0.75, Math.sin(a) * e.d.spd * 0.75, dt, form, state);
    } else {
      ai.wanderT -= dt;
      if (ai.wanderT <= 0) {
        ai.wanderT = 1.6 + aiRandom() * 2.4;
        ai.wanderAngle = Math.atan2(hy - e.y, hx - e.x) + (aiRandom() - 0.5) * 3.2;
      }
      const sp = e.d.spd * (speedScale || 0.35);
      moveWithSeparation(e, Math.cos(ai.wanderAngle) * sp, Math.sin(ai.wanderAngle) * sp, dt, form, state);
      e.faceAngle = ai.wanderAngle;
    }
    void T;
  }

  function startAttackFromWindup(e, kind, attackDur) {
    e.ai.pendingKind = kind;
    e.ai.moveKind = kind;
    e.tele = 0;
    setState(e, 'attack', attackDur);
    e.ai.moveKind = kind;
  }

  function beginWindup(e, kind, duration, angle) {
    e.ai.pendingKind = kind;
    e.guarding = false;
    e.vx = 0; e.vy = 0; // a new wind-up cancels leftover knockback drift
    setState(e, 'windup', duration);
    e.ai.moveKind = kind;
    e.ai.aimAngle = angle;
    e.ai.lockDelay = duration * 0.55;
  }

  function updateWindupAim(e, p, dt, lockFrac) {
    const ai = e.ai;
    const total = ai.windupTotal || 1;
    // elapsed fraction of windup
    const elapsed = ai.windupTotal ? (ai.windupTotal - ai.t) : 0;
    if (elapsed < ai.windupTotal * (lockFrac || 0.6)) {
      ai.aimAngle = turnToward(ai.aimAngle, Math.atan2(p.y - e.y, p.x - e.x), dt * 6);
      ai.aimAngle = Math.atan2(Math.sin(ai.aimAngle), Math.cos(ai.aimAngle));
    }
    e.faceAngle = ai.aimAngle;
  }

  /* ---------------- individual enemy behaviors ---------------- */
  const BEHAVIORS = {
    slime(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
        e.faceAngle = ang;
        if (dist < prof.attackRange && ai.cool <= 0 && ctx.seen) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'lunge', prof.windup, ang);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.65);
        if (ai.t <= 0) startAttackFromWindup(e, 'lunge', prof.lungeTime);
      } else if (e.state === 'attack') {
        moveWithSeparation(e, Math.cos(ai.aimAngle) * prof.lungeSpeed, Math.sin(ai.aimAngle) * prof.lungeSpeed, dt, 'sol', state);
        if (!ai.didHit && hitPlayerArc(state, e, e.d.r + 13, Math.PI, ai.aimAngle, d.dmg)) ai.didHit = true;
        if (ai.t <= 0) { ai.cool = prof.cooldown; setState(e, 'recover', prof.recover); }
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    bat(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        // Orbit player at orbitDist with fluttering weave
        const desired = prof.orbitDist;
        const tangent = ang + Math.PI * 0.5 * ai.orbitDir;
        let vx = Math.cos(tangent) * d.spd, vy = Math.sin(tangent) * d.spd;
        if (dist > desired + 18) { vx += Math.cos(ang) * d.spd * 0.8; vy += Math.sin(ang) * d.spd * 0.8; }
        else if (dist < desired - 22) { vx -= Math.cos(ang) * d.spd * 0.7; vy -= Math.sin(ang) * d.spd * 0.7; }
        vx += Math.cos(e.t * 9) * 28; vy += Math.sin(e.t * 11) * 28;
        moveWithSeparation(e, vx, vy, dt, 'luna', state);
        e.faceAngle = ang;
        ai.flutter = (ai.flutter || 1.8) - dt;
        if (ai.flutter <= 0) { ai.flutter = 2.4 + aiRandom() * 1.5; ai.orbitDir *= -1; }
        if (dist < 210 && ai.cool <= 0 && ctx.seen) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'swoop', prof.windup, ang);
        }
      } else if (e.state === 'windup') {
        // Rear back slightly while drawing swoop line
        moveEnemy(e, -Math.cos(ai.aimAngle) * 34 * dt, -Math.sin(ai.aimAngle) * 34 * dt, 'luna', state);
        updateWindupAim(e, p, dt, 0.7);
        if (ai.t <= 0) startAttackFromWindup(e, 'swoop', prof.swoopTime);
      } else if (e.state === 'attack') {
        moveWithSeparation(e, Math.cos(ai.aimAngle) * prof.swoopSpeed, Math.sin(ai.aimAngle) * prof.swoopSpeed, dt, 'luna', state);
        if (!ai.didHit && hitPlayerArc(state, e, e.d.r + 11, Math.PI, ai.aimAngle, d.dmg)) ai.didHit = true;
        if (ai.t <= 0) { ai.cool = prof.cooldown; setState(e, 'recover', prof.recover); }
      } else if (e.state === 'recover') {
        moveEnemy(e, Math.cos(e.t * 3) * 12 * dt, -16 * dt, 'luna', state);
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    skeleton(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
        e.faceAngle = ang;
        if (dist < prof.attackRange + 8 && ai.cool <= 0) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'slash', prof.windup, ang);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.6);
        if (ai.t <= 0) startAttackFromWindup(e, 'slash', 0.2);
      } else if (e.state === 'attack') {
        moveWithSeparation(e, Math.cos(ai.aimAngle) * 95, Math.sin(ai.aimAngle) * 95, dt, 'sol', state);
        if (!ai.didHit && hitPlayerArc(state, e, prof.slashReach, 1.05, ai.aimAngle, d.dmg)) ai.didHit = true;
        if (ai.t <= 0) { ai.cool = prof.cooldown; setState(e, 'recover', prof.recover); }
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    wraith(e, ctx) {
      const { dt, p, prof, d, state } = ctx;
      const ai = e.ai;
      // Spirit awareness: Luna perceives spirits at range; Spirit Sight widens & works in Sol.
      const dist = ctx.dist;
      const aura = skillOwned(state, 'spiritSight') ? 340 : 290;
      const revealed = p.form === 'luna' ? dist < aura : (skillOwned(state, 'spiritSight') && dist < aura * 0.85) || dist < 82;
      e.revealed = revealed;
      e.veiled = !revealed;

      if (e.state === 'chase') {
        e.faceAngle = ctx.ang;
        if (!revealed) {
          // Veiled wraiths drift menacingly but never strike unseen from afar
          wanderHome(e, dt, 'luna', state, 0.45);
          syncPose(e);
          return;
        }
        syncPose(e);
        const band = prof.preferredDist;
        let vx = 0, vy = 0;
        if (dist > band + 25) { vx = Math.cos(ctx.ang) * d.spd; vy = Math.sin(ctx.ang) * d.spd; }
        else if (dist < band - 35) { vx = -Math.cos(ctx.ang) * d.spd * 0.8; vy = -Math.sin(ctx.ang) * d.spd * 0.8; }
        vx += Math.cos(e.t * 2.4) * 22; vy += Math.sin(e.t * 2.1) * 22;
        moveWithSeparation(e, vx, vy, dt, 'luna', state);
        if (ai.cool <= 0 && (dist < 185 || skillOwned(state, 'spiritSight')) && ctx.seen) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'spiritBolt', prof.windup, ctx.ang);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.7);
        if (ai.t <= 0) startAttackFromWindup(e, 'spiritBolt', 0.12);
      } else if (e.state === 'attack') {
        if (!ai.didHit) {
          ai.didHit = true;
          const spd = skillOwned(state, 'spiritSight') ? prof.orbSpeed * 0.85 : prof.orbSpeed;
          spawnShot(state, e, 'orb', spd, ai.aimAngle, d.dmg, 2.6);
          sfx('magic');
          emitBurst(state, e.x, e.y, '#6fd8d0', 8, 90);
          ai.cool = prof.cooldown;
        }
        if (ai.t <= 0) setState(e, 'recover', prof.recover);
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    archer(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        e.faceAngle = ang;
        let vx = 0, vy = 0;
        if (dist < prof.minBand) { vx = -Math.cos(ang) * d.spd * 1.25; vy = -Math.sin(ang) * d.spd * 1.25; }
        else if (dist > prof.maxBand || !ctx.seen) { vx = Math.cos(ang) * d.spd; vy = Math.sin(ang) * d.spd; }
        else {
          const ta = ang + Math.PI * 0.5 * ai.orbitDir;
          vx = Math.cos(ta) * d.spd * 0.55; vy = Math.sin(ta) * d.spd * 0.55;
        }
        moveWithSeparation(e, vx, vy, dt, 'sol', state);
        if (ai.cool <= 0 && dist < prof.aggro + 15 && ctx.seen) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'arrow', prof.windup, ang);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.62); // locks final ~38% so sidestepping works
        if (ai.t <= 0) startAttackFromWindup(e, 'arrow', 0.1);
      } else if (e.state === 'attack') {
        if (!ai.didHit) {
          ai.didHit = true;
          spawnShot(state, e, 'arrow', prof.arrowSpeed, ai.aimAngle, d.dmg, 2.4);
          sfx('swing');
          ai.cool = prof.cooldown;
        }
        if (ai.t <= 0) setState(e, 'recover', prof.recover);
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    golem(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        e.faceAngle = turnToward(e.faceAngle || ang, ang, dt * 3.2);
        moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
        if (ai.cool <= 0 && ctx.seen) {
          if (dist < prof.slamRange + 8) {
            beginWindup(e, 'slam', prof.windup, ang);
          } else if (dist >= prof.slamRange + 8 && dist < prof.boulderRange && (ai.boulderCd == null || ai.boulderCd <= 0)) {
            ai.boulderCd = 4.2;
            beginWindup(e, 'boulder', 0.85, ang);
          }
        }
      } else if (e.state === 'windup') {
        // Boulder tracks slightly, slam angle barely matters (radial)
        if (ai.moveKind === 'boulder') updateWindupAim(e, p, dt, 0.65);
        if (ai.t <= 0) startAttackFromWindup(e, ai.moveKind, 0.18);
      } else if (e.state === 'attack') {
        if (!ai.didHit) {
          ai.didHit = true;
          if (ai.moveKind === 'slam') {
            e.tele = 0;
            sfx('smash');
            if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 6);
            emitBurst(state, e.x, e.y, '#b8ad98', 22, 180);
            if (Math.hypot(p.x - e.x, p.y - e.y) < prof.slamRadius + 6) hurtsPlayer(state, d.dmg);
            ai.waveT = 0.5; // ground shockwave visual timer
            for (let i = 0; i < 4; i++) {
              const a = ai.aimAngle + (i - 1.5) * (Math.PI / 3);
              spawnShot(state, e, 'rock', 145, a, 0.5, 0.85, 14);
            }
          } else {
            sfx('swing');
            spawnShot(state, e, 'rock', 188, ai.aimAngle, 1, 2.2);
          }
          ai.cool = prof.cooldown;
        }
        if (ai.t <= 0) setState(e, 'recover', ai.moveKind === 'slam' ? prof.recover : 1.05);
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    knight(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.guardBrokenT > 0) {
        e.guarding = false;
        if (e.state === 'chase') setState(e, 'recover', e.guardBrokenT);
      }
      if (e.state === 'chase') {
        // Shield advance: guard faces guardAngle which turns slower than Luna can circle
        if (e.guardAngle == null) e.guardAngle = ang;
        e.guardAngle = turnToward(e.guardAngle, ang, dt * 2.5);
        e.faceAngle = e.guardAngle;
        e.guarding = true;
        moveWithSeparation(e, Math.cos(e.guardAngle) * d.spd * 0.9, Math.sin(e.guardAngle) * d.spd * 0.9, dt, 'sol', state);
        if (ai.cool <= 0 && ctx.seen) {
          if (dist < prof.attackRange + 6) {
            ai.windupTotal = prof.windup;
            beginWindup(e, 'cleave', prof.windup, e.guardAngle);
          } else if (dist > 92 && dist < 195 && (ai.chargeCd == null || ai.chargeCd <= 0)) {
            ai.chargeCd = 4.5;
            ai.windupTotal = 0.72;
            beginWindup(e, 'charge', 0.72, e.guardAngle);
          }
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, ai.moveKind === 'charge' ? 0.5 : 0.65);
        if (ai.t <= 0) startAttackFromWindup(e, ai.moveKind, ai.moveKind === 'charge' ? 0.44 : 0.18);
      } else if (e.state === 'attack') {
        if (ai.moveKind === 'charge') {
          const beforeX = e.x, beforeY = e.y;
          moveEnemy(e, Math.cos(ai.aimAngle) * prof.chargeSpeed * dt, Math.sin(ai.aimAngle) * prof.chargeSpeed * dt, 'sol', state, true);
          const moved = Math.hypot(e.x - beforeX, e.y - beforeY);
          if (!ai.didHit) {
            const wallHit = rayHit(state, e.x, e.y, ai.aimAngle, e.d.r + 13, 8);
            const reach = wallHit ? Math.min(e.d.r + 13, wallHit.dist) : e.d.r + 13;
            if (hitPlayerArc(state, e, reach, 1.3, ai.aimAngle, 1)) ai.didHit = true;
          }
          if (moved < prof.chargeSpeed * dt * 0.35 && dt > 0) {
            // Shield crash into wall — long self recovery
            sfx('smash');
            emitBurst(state, e.x, e.y, '#b8b0c8', 12, 120);
            ai.t = 0;
            e.dazed = true;
          }
          if (ai.t <= 0) { ai.cool = prof.cooldown; setState(e, 'recover', e.dazed ? 1.45 : 1.15); }
        } else {
          if (!ai.didHit && hitPlayerArc(state, e, prof.cleaveReach, 1.1, ai.aimAngle, d.dmg)) ai.didHit = true;
          if (ai.t <= 0) { ai.cool = prof.cooldown; setState(e, 'recover', prof.recover); }
        }
      } else if (e.state === 'recover') {
        e.guarding = false;
        if (ai.t <= 0) { e.dazed = false; e.guardBrokenT = 0; setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    imp(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        e.faceAngle = ang;
        ai.hopT = (ai.hopT == null ? 0.8 : ai.hopT) - dt;
        if (ai.hopT <= 0) { ai.hopT = 1.1 + aiRandom() * 0.7; ai.hopBurst = 0.2; ai.hopDir = ang + (aiRandom() < 0.5 ? 1.2 : -1.2); }
        if (ai.hopBurst > 0) {
          ai.hopBurst -= dt;
          moveWithSeparation(e, Math.cos(ai.hopDir) * 195, Math.sin(ai.hopDir) * 195, dt, 'sol', state);
        } else {
          let vx = 0, vy = 0;
          if (dist < prof.minBand) { vx = -Math.cos(ang) * d.spd; vy = -Math.sin(ang) * d.spd; }
          else if (dist > prof.maxBand || !ctx.seen) { vx = Math.cos(ang) * d.spd * 0.7; vy = Math.sin(ang) * d.spd * 0.7; }
          moveWithSeparation(e, vx, vy, dt, 'sol', state);
        }
        if (ai.cool <= 0 && dist < prof.aggro && ctx.seen) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'impOrb', prof.windup, ang);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.68);
        if (ai.t <= 0) startAttackFromWindup(e, 'impOrb', 0.1);
      } else if (e.state === 'attack') {
        if (!ai.didHit) {
          ai.didHit = true;
          spawnShot(state, e, 'orb', prof.orbSpeed, ai.aimAngle, d.dmg, 2.3);
          sfx('magic');
          ai.cool = prof.cooldown;
        }
        if (ai.t <= 0) setState(e, 'recover', prof.recover);
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    boar(e, ctx) {
      const { dt, p, prof, d, ang, dist, state } = ctx;
      const ai = e.ai;
      if (e.state === 'chase') {
        e.faceAngle = ang;
        if (dist < 230 && ctx.seen && ai.cool <= 0) {
          ai.windupTotal = prof.windup;
          beginWindup(e, 'boarCharge', prof.windup, ang);
          emitToast(state, 'Dusk Boar paws the ground — sidestep its lane so it crashes!', '#ffb347', 'boarTip', 24);
        } else {
          // Trot toward player to close into charge position
          if (dist > 95) moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
          else moveWithSeparation(e, Math.cos(ang + 1.2) * d.spd * 0.5, Math.sin(ang + 1.2) * d.spd * 0.5, dt, 'sol', state);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, 0.45); // locks angle early so sidestepping beats it
        if (ai.t <= 0) startAttackFromWindup(e, 'boarCharge', prof.chargeTime);
      } else if (e.state === 'attack') {
        const beforeX = e.x, beforeY = e.y;
        moveEnemy(e, Math.cos(ai.aimAngle) * prof.chargeSpeed * dt, Math.sin(ai.aimAngle) * prof.chargeSpeed * dt, 'sol', state, true);
        const moved = Math.hypot(e.x - beforeX, e.y - beforeY);
        // Honest lane: the hit is clipped by the first wall in the charge path.
        if (!ai.didHit) {
          const wallHit = rayHit(state, e.x, e.y, ai.aimAngle, e.d.r + 12, 8);
          const reach = wallHit ? Math.min(e.d.r + 12, wallHit.dist) : e.d.r + 12;
          if (hitPlayerArc(state, e, reach, 1.4, ai.aimAngle, d.dmg)) ai.didHit = true;
        }
        // Charging boar plows through tall grass
        const T = tileSize();
        const gtx = Math.floor((e.x + Math.cos(ai.aimAngle) * 14) / T), gty = Math.floor((e.y + Math.sin(ai.aimAngle) * 14) / T);
        if (tileChar(state, gtx, gty) === 'g' && root.G === state) {
          try { if (typeof setTile === 'function') setTile(gtx, gty, '.'); } catch (err) { /* optional */ }
        }
        if (moved < prof.chargeSpeed * dt * 0.4 && dt > 0) {
          // CRASH into wall/tree — self-stun daze!
          e.dazed = true;
          ai.cool = prof.cooldown + 1.2;
          sfx('smash');
          emitBurst(state, e.x, e.y, '#c8b89a', 22, 160);
          if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 5);
          emitText(state, e.x, e.y - 32, 'CRASH!', '#ffb347');
          setState(e, 'recover', prof.crashRecover);
        } else if (ai.t <= 0) {
          ai.cool = prof.cooldown;
          setState(e, 'recover', prof.recover);
        }
      } else if (e.state === 'recover') {
        if (ai.t <= 0) { e.dazed = false; setState(e, 'chase', 0); ai.t = 0; }
      }
    },

    golemKing(e, ctx) {
      const { dt, p, d, state } = ctx;
      const ai = e.ai;
      const lock = (state.flags && state.flags.goLock) || (Math.floor(p.x / tileSize()) >= 89 && Math.floor(p.x / tileSize()) <= 101 && Math.floor(p.y / tileSize()) >= 45 && Math.floor(p.y / tileSize()) <= 73 && e.hp > 0);
      if (state.flags && lock && !state.flags.goLock) state.flags.goLock = true;
      if (!lock || e.state === 'kneel') {
        if (e.state !== 'kneel') { e.x += (e.hx - e.x) * 0.1; e.y += (e.hy - e.y) * 0.1; e.state = 'idle'; e.tele = 0; }
        syncPose(e);
        return;
      }
      const ang = Math.atan2(p.y - e.y, p.x - e.x), dist = Math.hypot(p.x - e.x, p.y - e.y);
      const active = (e.state === 'chase' || e.state === 'idle');
      // Phase II fires on any non-telegraph beat so a big hit during recovery still counts.
      if (ai.phase === 1 && e.hp <= e.maxHp * 0.55 && e.state !== 'phase' && e.state !== 'windup' && e.state !== 'attack') {
        ai.phase = 2;
        sfx('roar');
        emitBurst(state, e.x, e.y, '#ffb347', 28, 210);
        if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 7);
        emitToast(state, 'The Golem King’s core flares — its Royal Charge is unleashed!', '#ffb347');
        setState(e, 'phase', 1.0);
        return;
      }

      if (active) {
        e.faceAngle = ang;
        e.guarding = false;
        if (ai.t <= 0) {
          const opts = ['slam'];
          if (dist > 95) opts.push('fan');
          if (ai.phase >= 2 && dist > 100) opts.push('charge');
          const kind = opts[ai.nextPattern % opts.length];
          ai.nextPattern += 1;
          ai.pendingKind = kind;
          ai.moveKind = kind;
          if (kind === 'slam') {
            beginWindup(e, 'slam', 0.8, ang);
            e.isSlamWindup = true;
            e.tele = 0.8;
          } else if (kind === 'fan') {
            beginWindup(e, 'fan', 0.8, ang);
          } else {
            beginWindup(e, 'bossCharge', 0.9, ang);
          }
        } else {
          ai.t -= dt;
          // Drift toward player during brief between-pattern beat
          if (dist > 120) moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
        }
      } else if (e.state === 'windup') {
        updateWindupAim(e, p, dt, ai.moveKind === 'slam' ? 1 : 0.55);
        ai.t -= dt;
        if (ai.moveKind === 'slam') e.tele = Math.max(0, ai.t);
        if (ai.t <= 0) {
          if (ai.moveKind === 'slam') startAttackFromWindup(e, 'slam', 0.2);
          else if (ai.moveKind === 'fan') { ai.volleyLeft = 2; ai.volleyT = 0; startAttackFromWindup(e, 'fan', 0.95); }
          else startAttackFromWindup(e, 'bossCharge', 0.9);
        }
      } else if (e.state === 'attack') {
        ai.t -= dt;
        if (ai.moveKind === 'slam') {
          if (!ai.didHit) {
            ai.didHit = true;
            e.tele = 0;
            e.slamFx = 0.45;
            sfx('smash');
            if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 7);
            emitBurst(state, e.x, e.y, '#b0a488', 30, 220);
            if (Math.hypot(p.x - e.x, p.y - e.y) < 94 + 6) hurtsPlayer(state, 1.5);
            const n = ai.phase >= 2 ? 10 : 8;
            const offA = (ai.nextPattern * 0.37) % 1;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + offA;
              spawnShot(state, e, 'rock', 165, a, 1, 1.9, 18);
            }
          }
          if (ai.t <= 0) setState(e, 'recover', 1.65);
        } else if (ai.moveKind === 'fan') {
          ai.volleyT -= dt;
          if (ai.volleyLeft > 0 && ai.volleyT <= 0) {
            ai.volleyLeft -= 1;
            ai.volleyT = 0.38;
            for (let i = -2; i <= 2; i++) spawnShot(state, e, 'rock', 200, ai.aimAngle + i * 0.19, 1, 2.3);
            sfx('swing');
          }
          if (ai.t <= 0) setState(e, 'recover', 1.25);
        } else if (ai.moveKind === 'bossCharge') {
          const bx = e.x, by = e.y;
          moveEnemy(e, Math.cos(ai.aimAngle) * 285 * dt, Math.sin(ai.aimAngle) * 285 * dt, 'sol', state, true);
          const moved = Math.hypot(e.x - bx, e.y - by);
          if (!ai.didHit) {
            const wallHit = rayHit(state, e.x, e.y, ai.aimAngle, e.d.r + 14, 8);
            const reach = wallHit ? Math.min(e.d.r + 14, wallHit.dist) : e.d.r + 14;
            if (hitPlayerArc(state, e, reach, 1.4, ai.aimAngle, 1.5)) ai.didHit = true;
          }
          const hitWall = moved < 285 * dt * 0.4 && dt > 0;
          if (hitWall || ai.t <= 0) {
            e.slamFx = 0.35;
            sfx('smash');
            emitBurst(state, e.x, e.y, '#b0a488', 20, 180);
            if (hitWall) {
              for (let i = 0; i < 6; i++) spawnShot(state, e, 'rock', 150, (i / 6) * TAU, 0.5, 1.0, 20);
            }
            setState(e, 'recover', hitWall ? 1.8 : 1.45);
          }
        }
      } else if (e.state === 'recover') {
        ai.t -= dt;
        if (ai.t <= 0) { e.dazed = false; setState(e, 'chase', 0.35); ai.t = 0.35; }
      } else if (e.state === 'phase') {
        ai.t -= dt;
        if (ai.t <= 0) { setState(e, 'chase', 0.3); ai.t = 0.3; }
      }
    },

    demonKing(e, ctx) {
      const { dt, p, d, state } = ctx;
      const ai = e.ai;
      if (e.state === 'kneel') {
        e.tele = 0; e.guarding = false; e.vx = 0; e.vy = 0;
        syncPose(e);
        return;
      }
      // The King stays dormant until his throne room is entered (dkLock). If the player
      // somehow steps outside the arena mid-fight, he resets to the throne.
      const lock = state.flags && state.flags.dkLock;
      const inArena = Math.floor(p.x / tileSize()) >= ARENAS.demonKing.minTx && Math.floor(p.x / tileSize()) <= ARENAS.demonKing.maxTx &&
        Math.floor(p.y / tileSize()) >= ARENAS.demonKing.minTy && Math.floor(p.y / tileSize()) <= ARENAS.demonKing.maxTy;
      if (!lock || !inArena) {
        e.tele = 0;
        if (e.state !== 'idle' || Math.hypot(e.x - e.hx, e.y - e.hy) > 4) {
          resetEnemyTransient(e);
          e.x = e.hx; e.y = e.hy;
        }
        if (lock && !inArena && state.flags) state.flags.dkLock = false;
        syncPose(e);
        return;
      }

      const ratio = e.hp / e.maxHp;
      if (e.state !== 'phase' && e.state !== 'windup' && e.state !== 'attack') {
        if (ai.phase === 1 && ratio < 0.64) {
          ai.phase = 2;
          enterKingPhase(e, state, 'II — The Eclipse Unbound', 'Vael’Zaroth: “Two shapes in one soul… I remember that agony.”');
          return;
        } else if (ai.phase === 2 && ratio < 0.32) {
          ai.phase = 3;
          enterKingPhase(e, state, 'III — The First Curse-Bearer', 'Vael’Zaroth’s crown shatters its light — finish your chosen path!');
          return;
        }
      }

      const ang = Math.atan2(p.y - e.y, p.x - e.x), dist = Math.hypot(p.x - e.x, p.y - e.y);

      if (e.state === 'idle' || e.state === 'chase') {
        e.faceAngle = turnToward(e.faceAngle || ang, ang, dt * 4);
        // Slow menacing drift toward mid-range
        if (dist > 165) moveWithSeparation(e, Math.cos(ang) * d.spd, Math.sin(ang) * d.spd, dt, 'sol', state);
        else if (dist < 90) moveWithSeparation(e, -Math.cos(ang) * d.spd * 0.7, -Math.sin(ang) * d.spd * 0.7, dt, 'sol', state);
        ai.t -= dt;
        if (ai.t <= 0) {
          // Choose pattern pool by phase
          let pool = ['fan', 'blink', 'fan'];
          if (ai.phase === 2) pool = ['nova', 'fan', 'triplets', 'blink'];
          if (ai.phase === 3) pool = ['nova', 'triplets', 'blink', 'fan'];
          const kind = pool[ai.nextPattern % pool.length];
          ai.nextPattern += 1;
          ai.moveKind = kind;
          if (kind === 'fan') { ai.windupTotal = 0.65; beginWindup(e, 'fan', 0.65, ang); }
          else if (kind === 'nova') { ai.windupTotal = 0.95; ai.gapSeed = Math.floor(aiRandom() * 14); beginWindup(e, 'nova', 0.95, ang); }
          else if (kind === 'triplets') { ai.volleyLeft = ai.phase >= 3 ? 3 : 2; ai.windupTotal = 0.52; beginWindup(e, 'triplets', 0.52, ang); }
          else if (kind === 'blink') {
            // Pre-select safe landing spot and show ground target ring for full windup
            const dest = pickBlinkSpot(state, e, p, ai);
            ai.targetX = dest.x; ai.targetY = dest.y; ai.gapAngle = aiRandom() * TAU;
            ai.windupTotal = 0.95;
            beginWindup(e, 'blink', 0.95, ang);
          }
        }
      } else if (e.state === 'windup') {
        // Nova radiates from the King (no aim); every other pattern tracks the player briefly.
        if (ai.moveKind !== 'nova') updateWindupAim(e, p, dt, 0.6);
        e.tele = Math.min(0.5, Math.max(0.05, ai.t));
        ai.t -= dt;
        if (ai.t <= 0) {
          e.tele = 0;
          if (ai.moveKind === 'fan') startAttackFromWindup(e, 'fan', 0.12);
          else if (ai.moveKind === 'nova') startAttackFromWindup(e, 'nova', 0.14);
          else if (ai.moveKind === 'triplets') startAttackFromWindup(e, 'triplets', 0.12);
          else if (ai.moveKind === 'blink') {
            emitBurst(state, e.x, e.y, '#6a2aa8', 16, 120);
            e.x = ai.targetX; e.y = ai.targetY;
            clampToArena(e, state);
            emitBurst(state, e.x, e.y, '#a03ae0', 20, 150);
            sfx('magic');
            // 8-orb ring with 2-orb safe gap at ai.gapAngle
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * TAU;
              if (Math.abs(angleDiff(a, ai.gapAngle)) < 0.55) continue;
              spawnShot(state, e, 'orb', 178, a, 1, 2.4, 20);
            }
            startAttackFromWindup(e, 'blink', 0.14);
          }
        }
      } else if (e.state === 'attack') {
        if (!ai.didHit) {
          ai.didHit = true;
          if (ai.moveKind === 'fan') {
            const n = ai.phase >= 2 ? 5 : 3;
            for (let i = 0; i < n; i++) {
              const off = (i - (n - 1) / 2) * 0.24;
              spawnShot(state, e, 'orb', 208, ai.aimAngle + off, 1, 2.6);
            }
            sfx('magic');
          } else if (ai.moveKind === 'nova') {
            const total = 14;
            for (let i = 0; i < total; i++) {
              // Two opposite 2-orb safe wedges at gapSeed (and gapSeed + 7)
              const rel = (i - ai.gapSeed + total) % total;
              if (rel < 2 || rel >= total - 1 || rel === 7 || rel === 8) continue;
              spawnShot(state, e, 'orb', 182, (i / total) * TAU, 1, 2.9, 20);
            }
            sfx('roar');
            e.slamFx = 0.4;
          } else if (ai.moveKind === 'triplets') {
            spawnShot(state, e, 'orb', ai.phase >= 3 ? 268 : 242, ai.aimAngle - 0.06, 1, 2.2);
            spawnShot(state, e, 'orb', ai.phase >= 3 ? 268 : 242, ai.aimAngle + 0.06, 1, 2.2);
            sfx('magic');
          }
        }
        ai.t -= dt;
        if (ai.t <= 0) {
          if (ai.moveKind === 'triplets' && ai.volleyLeft > 1) {
            ai.volleyLeft -= 1;
            ai.windupTotal = 0.38;
            beginWindup(e, 'triplets', 0.38, Math.atan2(p.y - e.y, p.x - e.x));
          } else {
            setState(e, 'recover', ai.phase === 1 ? 1.15 : 0.98);
          }
        }
      } else if (e.state === 'recover') {
        ai.t -= dt;
        if (ai.t <= 0) { setState(e, 'chase', 0); ai.t = 0; }
      } else if (e.state === 'phase') {
        ai.t -= dt;
        if (ai.t <= 0) { setState(e, 'chase', 0.25); ai.t = 0.25; }
      }
    }
  };

  function enterKingPhase(e, state, label, line) {
    e.ai.phase = e.ai.phase; // already updated
    e.ai.phaseBanner = label;
    e.ai.summonCasts = e.ai.summonCasts || 0;
    setState(e, 'phase', 1.15);
    e.tele = 0;
    sfx('roar');
    emitBurst(state, e.x, e.y, e.ai.phase === 3 ? '#e05588' : '#a03ae0', 34, 240);
    if (!state.flags || !state.flags.reducedFlash) state.shake = Math.max(state.shake || 0, 7);
    state.bossIntro = Math.max(state.bossIntro || 0, 1.0);
    emitToast(state, line, '#d8a8ff');
    if (e.ai.phase === 2) summonWave(state, e, ['wraith', 'skeleton']);
    else if (e.ai.phase === 3) summonWave(state, e, ['wraith', 'imp']);
  }

  function pickBlinkSpot(state, e, p, ai) {
    const T = tileSize();
    const baseA = Math.atan2(e.y - p.y, e.x - p.x);
    const rot = (ai.nextPattern * 1.7) % TAU;
    for (let i = 0; i < 14; i++) {
      const a = baseA + rot + i * (TAU / 14);
      const nx = clamp(p.x + Math.cos(a) * 130, ARENAS.demonKing.minTx * T + 40, ARENAS.demonKing.maxTx * T - 40);
      const ny = clamp(p.y + Math.sin(a) * 130, ARENAS.demonKing.minTy * T + 40, ARENAS.demonKing.maxTy * T - 40);
      if (canStand(state, nx, ny, 'sol', 16)) return { x: nx, y: ny };
    }
    return { x: e.hx, y: e.hy };
  }

  /* ---------------- main update entry ---------------- */
  function updateEnemies(dt, state) {
    if (!state || !state.enemies || !state.p) return;
    state.projectiles = state.projectiles || [];
    if (wraithHintCooldown > 0) wraithHintCooldown -= dt;

    // Remove summoned minions once slain or dismissed (keeps spawn-id array stable)
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const s = state.enemies[i];
      if (s.summoned && (s.hp <= 0 || s.despawn)) state.enemies.splice(i, 1);
    }

    const p = state.p;
    const safe = isPlayerSanctuary(state);
    const T = tileSize();
    const playing = !state.mode || state.mode === 'play';

    for (let idx = 0; idx < state.enemies.length; idx++) {
      const e = state.enemies[idx];
      if (!e || !e.d) continue;
      ensureAi(e);
      const ai = e.ai;

      // Dead non-boss enemies remain as hp=0 data so saveGame deadIds/deadBosses work; sprites skip them.
      if (e.hp <= 0) { e.tele = 0; e.guarding = false; continue; }

      e.t += dt;
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
      if (e.blockFlash > 0) e.blockFlash = Math.max(0, e.blockFlash - dt);
      if (e.slamFx > 0) e.slamFx = Math.max(0, e.slamFx - dt);
      if (ai.twinSurgeFlash > 0) ai.twinSurgeFlash = Math.max(0, ai.twinSurgeFlash - dt);
      if (ai.surgeCd > 0) ai.surgeCd = Math.max(0, ai.surgeCd - dt);
      if (ai.boulderCd > 0) ai.boulderCd = Math.max(0, ai.boulderCd - dt);
      if (ai.chargeCd > 0) ai.chargeCd = Math.max(0, ai.chargeCd - dt);
      if (e.guardBrokenT > 0) e.guardBrokenT = Math.max(0, e.guardBrokenT - dt);
      ai.cool = ai.cool != null ? Math.max(0, ai.cool - dt) : Math.max(0, (e.cd || 0) - dt);

      // Summon portal emergence
      if (e.spawning > 0) {
        e.spawning = Math.max(0, e.spawning - dt);
        if (e.spawning === 0) e.state = 'chase';
        syncPose(e);
        continue;
      }

      const prof = PROFILES[e.type] || PROFILES.slime;
      const dx = p.x - e.x, dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const seen = dist < 380 ? hasLineOfSight(e.x, e.y, p.x, p.y, state) : false;
      const terrainForm = (e.type === 'bat' || e.type === 'wraith') ? 'luna' : 'sol';

      // Sleeping far-away non-boss enemies (performance + determinism)
      if (dist > SLEEP_DIST && !e.d.boss) {
        if (e.state !== 'idle' && e.state !== 'chase') { e.state = 'idle'; e.tele = 0; }
        continue;
      }

      // Knockback never pushes an enemy out of its own wind-up (slams, lanes, casts stay honest).
      if (e.state !== 'windup') applyKnockback(e, dt, terrainForm, state);

      // A wind-up is a pure telegraph: no contact or bump damage while it plays out.
      if (e.state === 'windup' && !e.d.boss) {
        if (e.stun > 0) { e.stun = Math.max(0, e.stun - dt); syncPose(e); continue; }
        if (!playing || safe || Math.hypot(e.x - (e.hx != null ? e.hx : e.x), e.y - (e.hy != null ? e.hy : e.y)) > prof.leash * 1.1) {
          setState(e, 'return', 0); e.guarding = false; syncPose(e); continue;
        }
        ai.t -= dt;
        const handler = BEHAVIORS[e.type] || BEHAVIORS.slime;
        handler(e, { dt, p, prof, d: e.d, ang, dist, state, seen, safe });
        syncPose(e);
        continue;
      }

      if (!e.d.boss) {
        // Stun interrupts active attacks and pauses windups
        if (e.stun > 0) {
          e.stun = Math.max(0, e.stun - dt);
          if (e.state === 'attack') setState(e, 'recover', 0.65);
          syncPose(e);
          continue;
        }

        const canSense = playing && !safe && dist < prof.aggro && (seen || dist < 46);
        const homeDist = Math.hypot(e.x - (e.hx != null ? e.hx : e.x), e.y - (e.hy != null ? e.hy : e.y));

        if (e.state === 'idle') {
          if (canSense) setState(e, 'chase', 0);
          else wanderHome(e, dt, terrainForm, state, 0.3);
        } else if (e.state === 'return') {
          const hx = e.hx != null ? e.hx : e.x, hy = e.hy != null ? e.hy : e.y;
          const dh = Math.hypot(hx - e.x, hy - e.y);
          if (dh < 18) { e.state = 'idle'; ai.cool = 0.4; }
          else {
            const ha = Math.atan2(hy - e.y, hx - e.x);
            moveWithSeparation(e, Math.cos(ha) * e.d.spd * 1.15, Math.sin(ha) * e.d.spd * 1.15, dt, terrainForm, state);
            e.faceAngle = ha;
          }
          // Returning enemies never deal damage and ignore new aggro until home
          syncPose(e);
          continue;
        } else {
          const disengage = !playing || safe || homeDist > prof.leash ||
            (e.state === 'chase' && !canSense && dist > prof.aggro * 1.15);
          if (disengage) {
            setState(e, 'return', 0);
            e.guarding = false;
            syncPose(e);
            continue;
          }

          if (e.state === 'windup' || e.state === 'attack' || e.state === 'recover') ai.t -= dt;
          const handler = BEHAVIORS[e.type] || BEHAVIORS.slime;
          handler(e, { dt, p, prof, d: e.d, ang, dist, state, seen, safe });

          // Gentle bump damage only during aggro chase (never windup or recovery!).
          // Melee types bump at half damage; ranged casters never bump so kiting stays fair.
          const bumps = e.type === 'slime' || e.type === 'bat' || e.type === 'skeleton' || e.type === 'golem' || e.type === 'knight' || e.type === 'boar';
          if (playing && e.state === 'chase' && bumps) {
            if (dist < e.d.r + 10) hurtsPlayer(state, Math.max(0.5, e.d.dmg * 0.5));
          }
          if (playing && e.type === 'wraith' && e.state === 'chase' && e.revealed && dist < e.d.r + 8) {
            hurtsPlayer(state, 0.5);
          }
        }
        syncPose(e);
      } else {
        // Boss branch: each boss handler owns its ai.t countdown, so nothing is
        // decremented here. A stunned boss simply pauses in place.
        if (e.stun > 0) {
          e.stun = Math.max(0, e.stun - dt);
          syncPose(e);
          continue;
        }
        const handler = BEHAVIORS[e.type];
        if (handler) handler(e, { dt, p, prof, d: e.d, ang, dist, state, seen, safe });
        syncPose(e);
      }
    }
  }

  /* ---------------- canvas overlays (purely visual, state read-only) ---------------- */
  function reducedFlash(state) {
    return Boolean(state.flags && state.flags.reducedFlash);
  }
  function viewVisible(x, y, state, pad) {
    if (!state.cam) return true;
    const vw = state.viewW || 960, vh = state.viewH || 640;
    const m = pad || 80;
    return x - state.cam.x > -m && y - state.cam.y > -m && x - state.cam.x < vw + m && y - state.cam.y < vh + m;
  }
  function lineDash(c, on, off) {
    if (c.setLineDash) c.setLineDash(on ? [off, off] : []);
  }

  function drawGroundFx(c, state) {
    if (!c || !state || !state.enemies || !state.p) return;
    const cam = state.cam || { x: 0, y: 0 };
    const p = state.p;
    const t = state.time || 0;
    const T = tileSize();
    c.save();

    // Luna spirit awareness / Spirit Sight aura ring
    const auraActive = p.form === 'luna' || skillOwned(state, 'spiritSight');
    if (auraActive && state.mode === 'play') {
      const radius = skillOwned(state, 'spiritSight') ? 340 : 290;
      c.strokeStyle = p.form === 'luna' ? 'rgba(143,232,220,0.22)' : 'rgba(143,232,220,0.14)';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(p.x - cam.x, p.y - cam.y, radius, 0, TAU); c.stroke();
    }

    for (const e of state.enemies) {
      if (!e || e.hp <= 0 || !e.ai) continue;
      const x = e.x - cam.x, y = e.y - cam.y;
      if (!viewVisible(e.x, e.y, state, 160)) continue;
      const ai = e.ai;
      const rf = reducedFlash(state);

      // Summon portal emergence rings
      if (e.spawning > 0) {
        c.strokeStyle = '#a03ae0'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, y, 8 + (0.9 - e.spawning) * 26, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(143,232,220,0.7)'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(x, y, 6 + (0.9 - e.spawning) * 20, t, t + Math.PI * 1.4); c.stroke();
        continue;
      }

      // Archer aim laser with lock progress
      if (e.type === 'archer' && e.state === 'windup') {
        const prog = 1 - clamp(ai.t / (ai.windupTotal || 0.8), 0, 1);
        const locked = prog >= 0.62;
        const len = 340;
        c.strokeStyle = locked ? (rf ? 'rgba(255,90,70,0.85)' : 'rgba(255,90,70,' + (0.55 + 0.35 * Math.sin(t * 24)) + ')') : 'rgba(255,200,120,0.55)';
        c.lineWidth = locked ? 2 : 1.5;
        lineDash(c, true, 6);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(ai.aimAngle) * len, y + Math.sin(ai.aimAngle) * len);
        c.stroke();
        lineDash(c, false, 0);
      }

      // Boar charge lane + arrowhead
      if (e.type === 'boar' && e.state === 'windup') {
        const prog = 1 - clamp(ai.t / (ai.windupTotal || 0.85), 0, 1);
        drawLane(c, x, y, ai.aimAngle, 285, 26, 'rgba(255,130,70,' + (0.14 + prog * 0.2) + ')', prog);
      }

      // Knight cleave arc or shield charge lane
      if (e.type === 'knight' && e.state === 'windup') {
        if (ai.moveKind === 'charge') {
          drawLane(c, x, y, ai.aimAngle, 150, 30, 'rgba(255,110,90,0.22)', 1 - clamp(ai.t / 0.72, 0, 1));
        } else {
          c.fillStyle = 'rgba(255,110,90,0.22)';
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, 62, ai.aimAngle - 1.1, ai.aimAngle + 1.1);
          c.closePath(); c.fill();
          c.strokeStyle = 'rgba(255,140,110,0.7)'; c.lineWidth = 1.5;
          c.beginPath(); c.arc(x, y, 62, ai.aimAngle - 1.1, ai.aimAngle + 1.1); c.stroke();
        }
      }

      // Golem & Golem King slam circles
      if ((e.type === 'golem' || e.type === 'golemKing') && e.state === 'windup' && ai.moveKind === 'slam') {
        const radius = e.type === 'golemKing' ? 94 : 72;
        const dur = ai.windupTotal || 0.8;
        const prog = 1 - clamp(ai.t / dur, 0, 1);
        c.fillStyle = 'rgba(255,120,60,' + (0.10 + prog * 0.16) + ')';
        c.beginPath(); c.arc(x, y, radius, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,140,70,0.85)'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, radius, 0, TAU); c.stroke();
        // Inner fill progress ring (shape-based timing cue, works with reduced flashes)
        c.strokeStyle = '#ffb347'; c.lineWidth = 3;
        c.beginPath(); c.arc(x, y, radius * prog, 0, TAU); c.stroke();
      }

      // Boss boulder fan preview cone
      if (e.type === 'golemKing' && e.state === 'windup' && ai.moveKind === 'fan') {
        c.strokeStyle = 'rgba(255,190,110,0.55)'; c.lineWidth = 1.5;
        for (let i = -2; i <= 2; i++) {
          const a = ai.aimAngle + i * 0.19;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 210, y + Math.sin(a) * 210); c.stroke();
        }
      }

      // Golem King royal charge lane
      if (e.type === 'golemKing' && e.state === 'windup' && ai.moveKind === 'bossCharge') {
        drawLane(c, x, y, ai.aimAngle, 255, 48, 'rgba(255,110,70,0.22)', 1 - clamp(ai.t / 0.9, 0, 1));
      }

      // Vael'Zaroth windup telegraphs
      if (e.type === 'demonKing' && e.state === 'windup') {
        if (ai.moveKind === 'blink') {
          // Destination ring with safe gap wedge
          const tx = (ai.targetX || e.x) - cam.x, ty = (ai.targetY || e.y) - cam.y;
          const prog = 1 - clamp(ai.t / (ai.windupTotal || 0.95), 0, 1);
          c.fillStyle = 'rgba(160,58,224,' + (0.14 + prog * 0.2) + ')';
          c.beginPath(); c.arc(tx, ty, 56, 0, TAU); c.fill();
          c.strokeStyle = '#c48aff'; c.lineWidth = 2.5;
          c.beginPath(); c.arc(tx, ty, 56, 0, TAU); c.stroke();
          // Safe gap arc highlighted in cyan
          c.strokeStyle = '#8fe8dc'; c.lineWidth = 4;
          c.beginPath(); c.arc(tx, ty, 56, (ai.gapAngle || 0) - 0.5, (ai.gapAngle || 0) + 0.5); c.stroke();
          c.fillStyle = '#8fe8dc'; c.font = 'bold 11px Georgia'; c.textAlign = 'center';
          c.fillText('safe gap', tx + Math.cos(ai.gapAngle || 0) * 74, ty + Math.sin(ai.gapAngle || 0) * 74 + 4);
        } else if (ai.moveKind === 'nova') {
          c.strokeStyle = 'rgba(196,138,255,0.85)'; c.lineWidth = 2;
          c.beginPath(); c.arc(x, y, 58, 0, TAU); c.stroke();
          // Preview the 14 orb lanes and safe wedges
          for (let i = 0; i < 14; i++) {
            const rel = (i - (ai.gapSeed || 0) + 14) % 14;
            const safe = rel < 2 || rel >= 13 || rel === 7 || rel === 8;
            const a = (i / 14) * TAU;
            c.strokeStyle = safe ? 'rgba(143,232,220,0.75)' : 'rgba(196,138,255,0.35)';
            c.lineWidth = safe ? 3 : 1.5;
            c.beginPath(); c.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); c.lineTo(x + Math.cos(a) * 135, y + Math.sin(a) * 135); c.stroke();
          }
        } else if (ai.moveKind === 'fan' || ai.moveKind === 'triplets') {
          c.strokeStyle = 'rgba(196,138,255,0.6)'; c.lineWidth = 1.5;
          lineDash(c, true, 5);
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ai.aimAngle) * 200, y + Math.sin(ai.aimAngle) * 200); c.stroke();
          lineDash(c, false, 0);
        }
      }

      // Wraith spirit-bolt windup line
      if (e.type === 'wraith' && e.state === 'windup' && e.revealed) {
        c.strokeStyle = 'rgba(143,232,220,0.65)'; c.lineWidth = 1.5;
        lineDash(c, true, 4);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ai.aimAngle) * 170, y + Math.sin(ai.aimAngle) * 170); c.stroke();
        lineDash(c, false, 0);
      }

      // Slime & skeleton & imp windup range ring
      if (e.state === 'windup' && (e.type === 'slime' || e.type === 'skeleton' || e.type === 'imp' || e.type === 'bat')) {
        const dur = ai.windupTotal || 0.45;
        const prog = 1 - clamp(ai.t / dur, 0, 1);
        c.strokeStyle = 'rgba(255,179,71,0.85)'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, e.d.r + 12, -Math.PI / 2, -Math.PI / 2 + TAU * prog); c.stroke();
      }
      void T;
    }
    c.restore();
  }

  function drawLane(c, x, y, angle, length, width, fill, prog) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = fill;
    c.fillRect(0, -width / 2, length, width);
    c.strokeStyle = 'rgba(255,150,100,0.75)';
    c.lineWidth = 1.5;
    c.strokeRect(0, -width / 2, length, width);
    // Fill bar along lane shows windup progress without flashing
    c.fillStyle = 'rgba(255,210,120,0.32)';
    c.fillRect(0, -width / 2, length * clamp(prog || 0, 0, 1), width);
    // Arrowhead
    c.fillStyle = 'rgba(255,190,110,0.85)';
    c.beginPath(); c.moveTo(length + 12, 0); c.lineTo(length - 4, -9); c.lineTo(length - 4, 9); c.closePath(); c.fill();
    c.restore();
  }

  function drawOverheadFx(c, state) {
    if (!c || !state || !state.enemies || !state.p) return;
    const cam = state.cam || { x: 0, y: 0 };
    const p = state.p;
    const t = state.time || 0;
    c.save();
    c.textAlign = 'center';

    for (const e of state.enemies) {
      if (!e || e.hp <= 0 || !e.ai || e.spawning > 0) continue;
      const x = e.x - cam.x, y = e.y - cam.y;
      if (!viewVisible(e.x, e.y, state, 80)) continue;
      const top = y - e.d.r - 22;
      const distP = Math.hypot(p.x - e.x, p.y - e.y);
      const ai = e.ai;

      // Boar dazed stars
      if (e.type === 'boar' && e.dazed) {
        for (let i = 0; i < 3; i++) {
          const a = t * 5 + i * (TAU / 3);
          c.fillStyle = '#ffd76a';
          c.beginPath(); c.arc(x + Math.cos(a) * 14, top + Math.sin(a) * 4, 3, 0, TAU); c.fill();
        }
      }

      // Knight broken-guard label
      if (e.type === 'knight' && !e.d.boss && e.guardBrokenT > 0) {
        c.fillStyle = '#ffb347'; c.font = 'bold 10px Georgia';
        c.fillText('GUARD BROKEN', x, top - 4);
      }

      // Knight directional shield arc (drawn in world coords, accurate center)
      if (e.type === 'knight' && !e.d.boss && e.guarding && e.guardBrokenT <= 0) {
        c.strokeStyle = e.blockFlash > 0 ? '#ffffff' : 'rgba(205,215,240,0.85)';
        c.lineWidth = e.blockFlash > 0 ? 4 : 3;
        const ga = e.guardAngle || 0;
        c.beginPath(); c.arc(x, y - 2, e.d.r + 6, ga - 0.95, ga + 0.95); c.stroke();
      }

      // Wraith spirit prompts near player
      if (e.type === 'wraith' && distP < 210 && state.mode === 'play') {
        c.font = 'bold 10px Georgia';
        if (e.veiled && p.form === 'sol' && distP < 170) {
          c.fillStyle = 'rgba(11,20,28,0.8)';
          c.fillRect(x - 40, top - 12, 80, 15);
          c.fillStyle = '#8fe8dc';
          c.fillText('Q: Luna + K bolt', x, top);
        } else if (e.revealed) {
          c.fillStyle = '#8fe8dc';
          c.fillText('✦ spirit', x, top);
        }
      }

      // Golem / boss exposed recovery indicator
      if ((e.type === 'golem' || e.type === 'golemKing') && e.state === 'recover' && distP < 220) {
        c.fillStyle = '#9fe89f'; c.font = 'bold 10px Georgia';
        c.fillText('OPEN!', x, top - 2);
      }

      // Vael'Zaroth Curse Resonance pips & phase tag
      if (e.type === 'demonKing' && e.state !== 'kneel' && (state.flags && state.flags.dkLock)) {
        const stacks = Math.min(3, Math.floor((ai.sameHits || 0) / 4));
        if (ai.lastHitForm) {
          c.font = 'bold 10px Georgia';
          c.fillStyle = ai.lastHitForm === 'sol' ? '#ffb347' : '#8fe8dc';
          const label = ai.lastHitForm === 'sol' ? '☀' : '☾';
          c.fillText(label + (stacks > 0 ? ' ward ' + stacks : ''), x, top - 12);
          for (let i = 0; i < stacks; i++) {
            c.fillRect(x - (stacks - 1) * 5 + i * 10 - 2, top - 8, 5, 3);
          }
        }
      }
    }
    c.restore();
  }

  /* ---------------- bestiary data for the journal tab ---------------- */
  function getBestiary(state) {
    const defs = getDefs() || {};
    const order = ['slime', 'bat', 'boar', 'skeleton', 'archer', 'wraith', 'imp', 'golem', 'knight', 'golemKing', 'demonKing'];
    return order.filter(t => defs[t]).map(t => {
      const prof = PROFILES[t];
      const d = defs[t];
      const kills = state && state.stats && state.stats.killsByType ? (state.stats.killsByType[t] || 0) : 0;
      return {
        type: t, name: d.name, color: d.color, boss: Boolean(d.boss),
        role: prof.role, weak: prof.weak, tip: prof.tip, kills: kills,
        formTag: t === 'wraith' ? 'LUNA (K)' : (t === 'golem' || t === 'skeleton' || t === 'golemKing' ? 'SOL FAVORED' : 'BOTH FORMS'),
        formColor: t === 'wraith' ? '#8fe8dc' : (t === 'golem' || t === 'skeleton' || t === 'golemKing' ? '#ffb347' : '#9fe89f')
      };
    });
  }

  const API = {
    version: '2.0.0',
    PROFILES,
    ARENAS,
    updateEnemies,
    modifyDamage,
    afterDamage,
    onBossKneel,
    resetOnRespawn,
    removeSummons,
    drawGroundFx,
    drawOverheadFx,
    hasLineOfSight,
    getBestiary,
    resetEnemyTransient,
    __setSeed: setSeed,
    __bindData: data => { boundData = data || null; }
  };

  root.AethelEnemies = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
