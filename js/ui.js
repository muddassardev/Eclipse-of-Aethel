'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   ui.js : world objects, contextual prompts, title & overlay menus
   ============================================================ */

let UI_HITS = [];
let UI_INV_TAB = 0; // 0: Journal & Quests, 1: Relics & Items, 2: Controls & Access
let UI_SEL = 0;

function resetHits() { UI_HITS = []; }
function addHit(x, y, w, h, fn) { UI_HITS.push({ x, y, w, h, fn }); }

function drawObjects() {
  const t = G.time;
  // pressure plates
  for (const pl of PLATES) {
    const sx = pl.x * TILE - G.cam.x, sy = pl.y * TILE - G.cam.y;
    const pressed = isPlatePressed(pl);
    ctx.fillStyle = pressed ? '#8fe8a0' : '#7a7060';
    ctx.fillRect(sx + 4, sy + 4, TILE - 8, TILE - 8);
    ctx.strokeStyle = pressed ? '#e8fff0' : '#4a443c';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 5, sy + 5, TILE - 10, TILE - 10);
    ctx.fillStyle = pressed ? '#1b3a24' : '#3a342c';
    ctx.fillRect(sx + 11, sy + 11, 10, 10);
  }
  // pushable heavy blocks (Sol)
  for (const b of G.blocks) {
    const sx = b.x - TILE / 2 - G.cam.x, sy = b.y - TILE / 2 - G.cam.y;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(sx + 3, sy + 6, TILE - 4, TILE - 4);
    ctx.fillStyle = '#8b8378';
    ctx.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = '#575046';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 3, sy + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx + TILE / 2, sy + TILE / 2, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // braziers
  for (const b of BRAZIERS) {
    const sx = b.x * TILE - G.cam.x, sy = b.y * TILE - G.cam.y;
    const lit = G.braziers[b.id];
    ctx.fillStyle = '#4a4654';
    ctx.fillRect(sx + 8, sy + 14, 16, 14);
    ctx.fillStyle = '#6c6678';
    ctx.fillRect(sx + 6, sy + 10, 20, 6);
    if (lit) {
      const flick = Math.sin(t * 10 + b.x) * 2;
      ctx.fillStyle = '#ff9838';
      ctx.beginPath();
      ctx.arc(sx + 16, sy + 8 + flick * 0.4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8fe8dc';
      ctx.beginPath();
      ctx.arc(sx + 16, sy + 6 + flick * 0.6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#262432';
      ctx.fillRect(sx + 10, sy + 8, 12, 4);
    }
  }
  // wisdom pedestal
  {
    const sx = PEDESTAL.x * TILE - G.cam.x, sy = PEDESTAL.y * TILE - G.cam.y;
    const active = litCount() === 3;
    ctx.fillStyle = active ? '#5c6e80' : '#4a4a56';
    ctx.fillRect(sx + 6, sy + 10, 20, 18);
    ctx.strokeStyle = active ? '#8fe8dc' : '#2e2e3a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 6, sy + 10, 20, 18);
    if (active) {
      ctx.fillStyle = 'rgba(143,232,220,' + (0.35 + Math.sin(t * 4) * 0.15) + ')';
      ctx.beginPath(); ctx.arc(sx + 16, sy + 10, 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  // chests
  for (const ch of CHESTS) {
    const sx = ch.x * TILE - G.cam.x, sy = ch.y * TILE - G.cam.y;
    const opened = G.chests[ch.id];
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(sx + 4, sy + 10, 24, 16);
    ctx.strokeStyle = opened ? '#7a6852' : '#ffd76a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 5, sy + 11, 22, 14);
    ctx.fillStyle = opened ? '#281d15' : '#8a5a32';
    ctx.fillRect(sx + 4, sy + (opened ? 5 : 10), 24, 6);
    if (!opened) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(sx + 14, sy + 16, 4, 4); }
  }
  // save crystals
  for (const cr of CRYSTALS) {
    const sx = cr.x * TILE - G.cam.x, sy = cr.y * TILE - G.cam.y;
    const pulse = Math.sin(t * 3.5 + cr.x) * 0.15 + 0.85;
    const active = G.checkpoint && G.checkpoint.id === cr.id;
    ctx.fillStyle = 'rgba(95,184,232,' + (active ? 0.25 : 0.12) + ')';
    ctx.beginPath(); ctx.arc(sx + 16, sy + 16, 16 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = active ? '#8fe8dc' : '#5fb8e8';
    ctx.beginPath();
    ctx.moveTo(sx + 16, sy + 2);
    ctx.lineTo(sx + 25, sy + 16);
    ctx.lineTo(sx + 16, sy + 30);
    ctx.lineTo(sx + 7, sy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.moveTo(sx + 16, sy + 6);
    ctx.lineTo(sx + 20, sy + 15);
    ctx.lineTo(sx + 16, sy + 18);
    ctx.closePath();
    ctx.fill();
  }
  // signs
  for (const sg of SIGNS) {
    const sx = sg.x * TILE - G.cam.x, sy = sg.y * TILE - G.cam.y;
    ctx.fillStyle = '#5a4028'; ctx.fillRect(sx + 14, sy + 16, 4, 14);
    ctx.fillStyle = '#8b6844'; ctx.fillRect(sx + 6, sy + 8, 20, 12);
    ctx.strokeStyle = '#3e2b18'; ctx.lineWidth = 1.5; ctx.strokeRect(sx + 6, sy + 8, 20, 12);
  }
  // pickups
  for (const pk of G.pickups) {
    const sx = pk.x - G.cam.x, sy = pk.y - G.cam.y + Math.sin(t * 5 + pk.x) * 2.5;
    if (pk.kind === 'gold') {
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 5, sy); ctx.closePath(); ctx.fill();
    } else if (pk.kind === 'heart') {
      drawHeart(sx, sy - 4, 1);
    } else if (pk.kind === 'mana') {
      ctx.fillStyle = '#6ab8ff';
      ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
    } else if (pk.kind === 'relic') {
      const col = pk.relic === 'courage' ? '#e05555' : pk.relic === 'wisdom' ? '#5fb8e8' : '#8fe8a0';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sx, sy, 9 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.fillStyle = '#cfd6e4';
      ctx.fillRect(sx - 5, sy - 5, 10, 10);
    }
  }
  // NPCs
  for (const n of NPCS) {
    if (n.id === 'kaelen' && G.flags.kaelenState === 'slain') continue;
    const sx = center(n.x) - G.cam.x, sy = center(n.y) - G.cam.y;
    if (sx < -60 || sy < -60 || sx > VIEW_W + 60 || sy > VIEW_H + 60) continue;
    const hiddenSpirit = n.spiritOnly && G.p.form !== 'luna';
    ctx.save();
    ctx.translate(sx, sy);
    if (n.spiritOnly) ctx.globalAlpha = hiddenSpirit ? 0.24 + Math.sin(t * 3) * 0.1 : 0.85 + Math.sin(t * 3) * 0.1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 12, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n.cloak; ctx.fillRect(-8, -5, 16, 17);
    ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(0, -11, 6.5, 0, Math.PI * 2); ctx.fill();
    if (n.id === 'kaelen') { ctx.fillStyle = '#686278'; ctx.fillRect(-6, -18, 12, 5); }
    ctx.restore();
    // name tag / quest marker
    ctx.textAlign = 'center';
    ctx.font = '11px Georgia';
    if (!hiddenSpirit) {
      ctx.fillStyle = 'rgba(12,14,22,0.7)';
      const nw = ctx.measureText(n.name).width + 8;
      ctx.fillRect(sx - nw / 2, sy - 33, nw, 14);
      ctx.fillStyle = n.spiritOnly ? '#8fe8dc' : '#e6e8f0';
      ctx.fillText(n.name, sx, sy - 23);
    } else if (dist(G.p.x, G.p.y, center(n.x), center(n.y)) < 110) {
      ctx.fillStyle = '#8fe8dc';
      ctx.fillText('Whisper… (Q: Luna)', sx, sy - 24);
    }
    const marker = npcMarker(n.id);
    if (marker && !hiddenSpirit) {
      ctx.font = 'bold 15px Georgia';
      ctx.fillStyle = marker === '?' ? '#9fe89f' : '#ffd76a';
      ctx.fillText(marker, sx, sy - 38 + Math.sin(t * 5) * 2);
    }
  }
  // contextual obstacle prompt right near player
  if (G.mode === 'play') {
    const hint = contextualTerrainPrompt();
    if (hint) {
      ctx.font = 'bold 12px Georgia';
      ctx.textAlign = 'center';
      const w = ctx.measureText(hint.text).width + 18;
      const hx = clamp(G.p.x - G.cam.x, w / 2 + 12, VIEW_W - w / 2 - 12);
      const hy = clamp(G.p.y - G.cam.y - 44, 48, VIEW_H - 120);
      ctx.fillStyle = 'rgba(11,14,20,0.86)';
      ctx.fillRect(hx - w / 2, hy - 14, w, 20);
      ctx.strokeStyle = hint.color; ctx.lineWidth = 1.5;
      ctx.strokeRect(hx - w / 2, hy - 14, w, 20);
      ctx.fillStyle = hint.color;
      ctx.fillText(hint.text, hx, hy);
    }
  }
  // subtle visual reduced-flash ring on shift / denied
  if (G.flashHint && G.flashHint.t > 0) {
    ctx.strokeStyle = G.flashHint.color;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = clamp(G.flashHint.t * 2, 0, 0.85);
    ctx.beginPath();
    ctx.arc(G.p.x - G.cam.x, G.p.y - G.cam.y, 18 + (0.45 - G.flashHint.t) * 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function npcMarker(id) {
  const q = G.quests;
  if (id === 'rowan' && q.curse.status === 'locked') return '!';
  if (id === 'mira' && (q.slimes.status === 'locked' || (q.slimes.status === 'active' && q.slimes.progress >= 5))) return q.slimes.status === 'active' ? '?' : '!';
  if (id === 'finn' && (q.locket.status === 'locked' || (q.locket.status === 'active' && G.p.items.locket))) return q.locket.status === 'active' ? '?' : '!';
  if (id === 'ivy' && (q.beacon.status === 'locked' || (q.beacon.status === 'active' && G.p.items.wisdom))) return q.beacon.status === 'active' ? '?' : '!';
  if (id === 'elen' && !G.flags.spiritTruth) return '!';
  if (id === 'kaelen' && !G.flags.kaelenState) return '!';
  return null;
}

function drawPanel(x, y, w, h, title, borderCol) {
  ctx.fillStyle = 'rgba(11,14,22,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borderCol || '#46506b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  if (title) {
    ctx.font = 'bold 19px Georgia';
    ctx.fillStyle = '#f0e7cf';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 22, y + 32);
    ctx.strokeStyle = 'rgba(207,214,228,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 20, y + 42); ctx.lineTo(x + w - 20, y + 42); ctx.stroke();
  }
}

function drawButton(x, y, w, h, label, accent, enabled, fn) {
  ctx.fillStyle = enabled ? (accent ? 'rgba(255,179,71,0.18)' : 'rgba(32,38,56,0.95)') : 'rgba(22,26,38,0.7)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? (accent ? '#ffb347' : '#65708e') : '#343b4f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 14px Georgia';
  ctx.fillStyle = enabled ? (accent ? '#ffd784' : '#e6ebf5') : '#6f788f';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  if (enabled && fn) addHit(x, y, w, h, fn);
}

function renderTitle() {
  resetHits();
  const t = performance.now() / 1000;
  // twilight gradient sky
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#090c14');
  g.addColorStop(0.55, '#141a2b');
  g.addColorStop(1, '#1d1626');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // subtle stars
  for (let i = 0; i < 65; i++) {
    const sx = (i * 197) % VIEW_W;
    const sy = (i * 113) % (VIEW_H * 0.72);
    const a = 0.25 + 0.35 * Math.sin(t * 1.4 + i);
    ctx.fillStyle = 'rgba(232,238,255,' + a + ')';
    ctx.fillRect(sx, sy, (i % 5 === 0 ? 2 : 1.5), (i % 5 === 0 ? 2 : 1.5));
  }

  // eclipsed sun emblem
  const cx = VIEW_W / 2, cy = 205;
  const corona = ctx.createRadialGradient(cx, cy, 46, cx, cy, 132);
  corona.addColorStop(0, 'rgba(255,179,71,0.52)');
  corona.addColorStop(0.45, 'rgba(143,232,220,0.22)');
  corona.addColorStop(1, 'rgba(143,232,220,0)');
  ctx.fillStyle = corona;
  ctx.beginPath(); ctx.arc(cx, cy, 132, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 62, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.strokeStyle = '#8fe8dc'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 62, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#090b12';
  ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();

  // Sol / Luna labels flanking eclipse
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Georgia';
  ctx.fillStyle = '#ffb347'; ctx.fillText('SOL · Strength & Stone', cx - 185, cy + 5);
  ctx.fillStyle = '#8fe8dc'; ctx.fillText('LUNA · Spirit & Tide', cx + 185, cy + 5);

  // Title text
  ctx.font = 'bold 52px Georgia';
  ctx.fillStyle = '#f4ebd4';
  ctx.fillText('ECLIPSE OF AETHEL', cx, 338);
  ctx.font = 'italic 21px Georgia';
  ctx.fillStyle = '#9aa7c4';
  ctx.fillText('The Twofold Curse', cx, 372);

  const hasSave = hasSavedGame();
  const btnW = 220, btnH = 44;
  if (hasSave) {
    drawButton(cx - btnW - 10, 416, btnW, btnH, 'Continue Journey', true, true, continueGame);
    drawButton(cx + 10, 416, btnW, btnH, 'New Journey', false, true, startNewGame);
  } else {
    drawButton(cx - btnW / 2, 416, btnW, btnH, 'Start Journey', true, true, startNewGame);
  }

  // Presentation / pronoun toggle (spec: allow players to choose presentation & pronouns independently)
  const pLabels = { form: 'Form-based', they: 'They / Them', he: 'He / Him', she: 'She / Her' };
  const pOrder = ['form', 'they', 'he', 'she'];
  const curPronoun = (G && G.p && G.p.pronoun) || 'form';
  ctx.font = '13px Georgia';
  ctx.fillStyle = '#8a95ae';
  ctx.fillText('Ash’s pronouns: ' + pLabels[curPronoun], cx, 494);
  drawButton(cx - 105, 506, 210, 30, 'Cycle Pronouns (P)', false, true, () => {
    const idx = pOrder.indexOf(G.p.pronoun || 'form');
    G.p.pronoun = pOrder[(idx + 1) % pOrder.length];
    SFX.pickup();
  });

  // Bottom hint
  ctx.font = '12px Georgia';
  ctx.fillStyle = '#6f7b96';
  ctx.fillText('Enter or Click to begin  ·  Q shifts between Sol & Luna  ·  V mute  ·  F reduced flashes', cx, 578);
  ctx.fillStyle = '#535e78';
  ctx.fillText('Audio: ' + (muted ? 'Muted' : 'On') + '  ·  Reduced Flashes: ' + (G.flags.reducedFlash ? 'On' : 'Off'), cx, 600);
}

function renderIntro() {
  resetHits();
  ctx.fillStyle = 'rgba(8,10,16,0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const slide = INTRO_SLIDES[G.introIdx] || INTRO_SLIDES[0];
  drawPanel(120, 110, 720, 410, slide.title, G.introIdx === 1 ? '#8fe8dc' : '#ffb347');
  ctx.font = '18px Georgia';
  ctx.fillStyle = '#dde3f0';
  ctx.textAlign = 'left';
  wrapText(ctx, slide.text, 152, 198, 656, 30);

  ctx.textAlign = 'center';
  ctx.font = '13px Georgia';
  ctx.fillStyle = '#8f9ab5';
  ctx.fillText('Slide ' + (G.introIdx + 1) + ' / ' + INTRO_SLIDES.length, VIEW_W / 2, 448);

  const label = G.introIdx < INTRO_SLIDES.length - 1 ? 'Next (E / Enter)' : 'Enter Emberfall (E / Enter)';
  drawButton(VIEW_W / 2 - 125, 464, 250, 40, label, true, true, advanceIntro);
  drawButton(726, 124, 96, 28, 'Skip', false, true, () => { G.mode = 'play'; toast('Speak to Elder Rowan (!) north of the plaza.', '#ffd76a'); });
}

function renderDialogue() {
  resetHits();
  const dl = G.dlg;
  const x = 66, y = VIEW_H - 224, w = VIEW_W - 132, h = 204;
  drawPanel(x, y, w, h, dl.speaker || 'Traveler', '#687494');
  ctx.font = '16px Georgia';
  ctx.fillStyle = '#e6eaf2';
  ctx.textAlign = 'left';
  wrapText(ctx, dl.pages[dl.page] || '', x + 24, y + 74, w - 48, 24);

  if (dl.page >= dl.pages.length - 1 && dl.choices && dl.choices.length) {
    let cy = y + 122;
    dl.choices.forEach((ch, i) => {
      drawButton(x + 24, cy, w - 48, 26, (i + 1) + '.  ' + ch.label, i === 0, true, () => chooseDialogue(i));
      cy += 30;
    });
  } else {
    ctx.textAlign = 'right';
    ctx.font = 'italic 13px Georgia';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(dl.page < dl.pages.length - 1 ? 'Continue [E / Enter]' : 'Close [E / Enter]', x + w - 24, y + h - 18);
    addHit(x, y, w, h, advanceDialogue);
  }
}

function renderShop() {
  resetHits();
  const disc = G.flags.discount ? 0.8 : 1;
  drawPanel(130, 74, 700, 492, 'Mira’s Supply Stall' + (G.flags.discount ? '  —  20% Discount Active' : ''), '#ffb347');
  ctx.font = 'bold 15px Georgia';
  ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'right';
  ctx.fillText('Shards: ◆ ' + G.p.gold, 804, 106);

  let ry = 136;
  SHOP_ITEMS.forEach((it, i) => {
    const price = Math.round(it.price * disc);
    const buys = G.shopBuys[it.id] || 0;
    const soldOut = (it.once && G.p.items[it.item]) || (it.maxBuys && buys >= it.maxBuys);
    const afford = G.p.gold >= price && !soldOut;
    ctx.fillStyle = i === UI_SEL ? 'rgba(255,179,71,0.1)' : 'rgba(22,27,40,0.6)';
    ctx.fillRect(154, ry, 652, 48);
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px Georgia';
    ctx.fillStyle = soldOut ? '#6e778c' : '#eef1f8';
    ctx.fillText(it.name, 168, ry + 20);
    ctx.font = '12px Georgia';
    ctx.fillStyle = '#9aa5be';
    ctx.fillText(it.desc + (it.maxBuys ? '  (' + buys + '/' + it.maxBuys + ')' : ''), 168, ry + 38);
    const btnLbl = soldOut ? 'Owned' : '◆ ' + price;
    drawButton(682, ry + 8, 110, 32, btnLbl, afford, afford, () => buyShopItem(it.id));
    ry += 56;
  });

  drawButton(390, 520, 180, 34, 'Leave Shop [Esc]', false, true, () => { G.mode = 'play'; });
}

function renderSkills() {
  resetHits();
  drawPanel(54, 48, VIEW_W - 108, VIEW_H - 96, 'Twin Soul Skill Tree', '#8fe8dc');
  ctx.font = 'bold 15px Georgia';
  ctx.fillStyle = '#9fe89f';
  ctx.textAlign = 'right';
  ctx.fillText('Skill Points: ' + G.p.sp + ' SP   ·   Level ' + G.p.level, VIEW_W - 80, 80);

  const branches = [
    { key: 'sol', label: 'SOL — Strength & Stone', color: '#ffb347', x: 78 },
    { key: 'luna', label: 'LUNA — Spirit & Tide', color: '#8fe8dc', x: 368 },
    { key: 'concord', label: 'CONCORD — Harmony', color: '#9fe89f', x: 658 }
  ];

  branches.forEach(br => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.fillStyle = br.color;
    ctx.fillText(br.label, br.x + 114, 118);

    const list = SKILL_DEFS.filter(s => s.branch === br.key);
    // draw prerequisite link lines first
    list.forEach(s => {
      if (s.req) {
        const parent = list.find(p => p.id === s.req);
        if (parent) {
          ctx.strokeStyle = has(parent.id) ? br.color : '#3c445c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(br.x + 114, 134 + parent.row * 102 + 80);
          ctx.lineTo(br.x + 114, 134 + s.row * 102);
          ctx.stroke();
        }
      }
    });

    list.forEach(s => {
      const y = 134 + s.row * 102;
      const w = 228, h = 82;
      const learned = has(s.id);
      const reqOk = !s.req || has(s.req);
      const canBuy = !learned && reqOk && G.p.sp >= s.cost;
      ctx.fillStyle = learned ? 'rgba(40,64,58,0.62)' : reqOk ? 'rgba(24,29,44,0.92)' : 'rgba(18,21,32,0.7)';
      ctx.fillRect(br.x, y, w, h);
      ctx.strokeStyle = learned ? br.color : canBuy ? '#ffd76a' : '#3a4259';
      ctx.lineWidth = learned || canBuy ? 2 : 1;
      ctx.strokeRect(br.x, y, w, h);

      ctx.textAlign = 'left';
      ctx.font = 'bold 13px Georgia';
      ctx.fillStyle = learned ? br.color : reqOk ? '#eef1f8' : '#6f788f';
      ctx.fillText(s.name, br.x + 10, y + 20);
      ctx.textAlign = 'right';
      ctx.font = '11px Georgia';
      ctx.fillStyle = learned ? '#9fe89f' : canBuy ? '#ffd76a' : '#7a849e';
      ctx.fillText(learned ? 'LEARNED' : (reqOk ? s.cost + ' SP' : 'LOCKED'), br.x + w - 10, y + 20);

      ctx.textAlign = 'left';
      ctx.font = '11px Georgia';
      ctx.fillStyle = '#aeb8cf';
      wrapText(ctx, s.desc, br.x + 10, y + 40, w - 20, 15);
      if (canBuy) addHit(br.x, y, w, h, () => learnSkill(s.id));
    });
  });

  ctx.textAlign = 'center';
  ctx.font = '12px Georgia';
  ctx.fillStyle = '#808aa4';
  ctx.fillText('Click an available skill (gold border) to learn it  ·  Press T or Esc to close', VIEW_W / 2, VIEW_H - 64);
}

function renderInv() {
  resetHits();
  drawPanel(82, 56, VIEW_W - 164, VIEW_H - 112, 'Journal of Ash', '#cfd6e4');
  const tabs = ['Quests & Routes', 'Relics & Stats', 'Controls & Access', 'Bestiary'];
  tabs.forEach((lbl, i) => {
    drawButton(106 + i * 186, 110, 176, 32, lbl, UI_INV_TAB === i, true, () => { UI_INV_TAB = i; });
  });

  ctx.textAlign = 'left';
  if (UI_INV_TAB === 0) {
    let qy = 166;
    Object.keys(QUEST_DEFS).forEach(id => {
      const qd = QUEST_DEFS[id], qs = G.quests[id];
      const tag = qs.status === 'done' ? '[DONE]' : qs.status === 'active' ? '[ACTIVE]' : '[UNSTARTED]';
      const col = qs.status === 'done' ? '#9fe89f' : qs.status === 'active' ? '#ffd76a' : '#747f98';
      ctx.font = 'bold 14px Georgia'; ctx.fillStyle = col;
      ctx.fillText(tag + '  ' + qd.name + '  —  ' + qd.giver, 108, qy);
      ctx.font = '12px Georgia'; ctx.fillStyle = '#b8c1d6';
      qy = wrapText(ctx, qd.desc + (id === 'slimes' && qs.status === 'active' ? ' (' + qs.progress + '/5)' : '') + (id === 'beacon' && qs.status === 'active' ? ' (' + litCount() + '/3 lit)' : ''), 122, qy + 18, 720, 16) + 12;
    });
    // Ending routes summary
    ctx.font = 'bold 13px Georgia'; ctx.fillStyle = '#8fe8dc';
    ctx.fillText('Ending Paths:  Blade (Always)  ·  Seal (3 Relics: ' + relicCount() + '/3)  ·  Mercy (Truth: ' + (G.flags.spiritTruth ? 'Yes' : 'No') + ', Twin Harmony: ' + (has('twinHarmony') ? 'Yes' : 'No') + ')', 108, VIEW_H - 96);
  } else if (UI_INV_TAB === 1) {
    const p = G.p;
    ctx.font = 'bold 15px Georgia'; ctx.fillStyle = '#ffd76a';
    ctx.fillText('Relics Gathered (' + relicCount() + '/3 — 2 unseal Castle Gate)', 108, 174);
    ['courage', 'wisdom', 'mercy'].forEach((r, i) => {
      const own = Boolean(p.items[r]);
      ctx.fillStyle = own ? ['#e05555', '#5fb8e8', '#8fe8a0'][i] : '#454e66';
      ctx.beginPath(); ctx.arc(124 + i * 240, 206, 9, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 14px Georgia'; ctx.fillStyle = own ? '#f0f3fa' : '#6c768e';
      ctx.fillText(ITEM_NAMES[r] + (own ? ' (Held)' : ' (Missing)'), 142 + i * 240, 211);
    });
    ctx.font = 'bold 15px Georgia'; ctx.fillStyle = '#8fe8dc';
    ctx.fillText('Key Items & Upgrades', 108, 258);
    const items = ['key', 'locket', 'whetstone', 'talisman', 'crystal', 'charm'];
    items.forEach((id, idx) => {
      const own = Boolean(p.items[id]);
      ctx.font = '13px Georgia'; ctx.fillStyle = own ? '#e6eaf2' : '#5e6880';
      ctx.fillText((own ? '✓ ' : '· ') + ITEM_NAMES[id], 118 + (idx % 2) * 320, 286 + Math.floor(idx / 2) * 24);
    });
    ctx.font = 'bold 15px Georgia'; ctx.fillStyle = '#ffb347';
    ctx.fillText('Hero Stats', 108, 384);
    ctx.font = '13px Georgia'; ctx.fillStyle = '#cfd6e4';
    ctx.fillText('Level ' + p.level + '  ·  XP ' + p.xp + '/' + xpNeed() + '  ·  Skill Points: ' + p.sp + '  ·  Shards: ' + p.gold, 118, 412);
    ctx.fillText('HP: ' + p.hp + '/' + p.maxHp + '  ·  MP: ' + Math.round(p.mp) + '/' + p.maxMp + '  ·  Enemies defeated: ' + G.stats.kills + '  ·  Shifts: ' + G.stats.swaps, 118, 436);
    ctx.fillText('Checkpoint: ' + G.checkpoint.name, 118, 460);
  } else if (UI_INV_TAB === 2) {
    ctx.font = '14px Georgia'; ctx.fillStyle = '#dde3f0';
    const lines = [
      'WASD / Arrow Keys — Move Ash',
      'J / Z — Attack (Sol: heavy smash & block push · Luna: fast slash)',
      'K / X — Spirit Bolt (Luna only, lights braziers & harms wraiths)',
      'Q — Shift between Sol (strength) and Luna (agility & spirit)',
      'Shift — Phase Dash (Luna only)',
      'E / Enter — Interact, talk, open chests, touch save crystals',
      '1 / 2 — Drink Red Potion / Blue Ether',
      'T — Skill Tree   ·   I — Journal   ·   M — World Map   ·   Esc — Pause',
      'V — Toggle Mute   ·   F — Toggle Reduced Flashes'
    ];
    lines.forEach((l, i) => ctx.fillText(l, 114, 178 + i * 28));
    drawButton(114, 456, 220, 34, 'Audio: ' + (muted ? 'Muted' : 'On'), false, true, () => { muted = !muted; });
    drawButton(354, 456, 260, 34, 'Reduced Flashes: ' + (G.flags.reducedFlash ? 'On' : 'Off'), false, true, () => { G.flags.reducedFlash = !G.flags.reducedFlash; });
  } else if (UI_INV_TAB === 3 && window.AethelEnemies) {
    const list = window.AethelEnemies.getBestiary(G);
    list.forEach((b, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 108 + col * 384, y = 162 + row * 62, w = 374, h = 54;
      ctx.fillStyle = b.boss ? 'rgba(52,32,68,0.85)' : 'rgba(24,30,44,0.88)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = b.boss ? '#c48aff' : '#3c465e'; ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x + 16, y + 17, 7, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'left'; ctx.font = 'bold 13px Georgia'; ctx.fillStyle = '#eef1f8';
      ctx.fillText(b.name, x + 30, y + 21);
      ctx.font = '11px Georgia'; ctx.fillStyle = '#ffd76a';
      ctx.fillText('×' + b.kills, x + 32 + ctx.measureText(b.name).width + 8, y + 21);
      ctx.textAlign = 'right'; ctx.font = 'bold 10px Georgia'; ctx.fillStyle = b.formColor;
      ctx.fillText(b.formTag, x + w - 10, y + 20);
      ctx.textAlign = 'left'; ctx.font = '11px Georgia'; ctx.fillStyle = '#b8c2d8';
      ctx.fillText(b.weak, x + 12, y + 41);
    });
  }
  drawButton(VIEW_W / 2 - 80, VIEW_H - 86, 160, 28, 'Close [I / Esc]', false, true, () => { G.mode = 'play'; });
}

function renderMap() {
  resetHits();
  drawPanel(110, 44, 740, 552, 'Map of Aethel', '#8fe8dc');
  const scale = 5;
  const ox = 180, oy = 96;
  const colors = {
    '.': '#2f6831', '*': '#3d763a', 'g': '#478642', ',': '#9e885c', 's': '#b6a06c',
    'T': '#1c4424', '#': '#7a7568', 'w': '#3c3648', '^': '#585d6c', '~': '#2a5c9a',
    'b': '#5cc8c0', 'n': '#8fe8dc', 'C': '#d88c48', 'R': '#c8584a', 'F': '#7a5c3a',
    'd': '#4c4756', 'D': '#ffd76a', 'G': '#a03ae0'
  };
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      ctx.fillStyle = colors[tileAt(x, y)] || '#2f6831';
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
  // crystals
  CRYSTALS.forEach(c => {
    ctx.fillStyle = '#5fb8e8';
    ctx.fillRect(ox + c.x * scale - 2, oy + c.y * scale - 2, 6, 6);
  });
  // braziers
  BRAZIERS.forEach(b => {
    ctx.fillStyle = G.braziers[b.id] ? '#8fe8a0' : '#ffb347';
    ctx.beginPath(); ctx.arc(ox + b.x * scale, oy + b.y * scale, 4, 0, Math.PI * 2); ctx.fill();
  });
  // player marker
  const px = ox + (G.p.x / TILE) * scale, py = oy + (G.p.y / TILE) * scale;
  ctx.fillStyle = G.p.form === 'sol' ? '#ffb347' : '#8fe8dc';
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();

  // landmark labels
  ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
  LANDMARKS.forEach(l => {
    ctx.fillStyle = '#090b12';
    ctx.fillText(l.name, ox + l.x * scale + 1, oy + l.y * scale - 7);
    ctx.fillStyle = l.color;
    ctx.fillText(l.name, ox + l.x * scale, oy + l.y * scale - 8);
  });

  ctx.textAlign = 'center'; ctx.font = '12px Georgia'; ctx.fillStyle = '#9aa6bf';
  ctx.fillText('Blue ◇ Save Crystal  ·  Orange/Green ● Brazier  ·  Orange wall = Cracked (Sol)  ·  Teal = Cleft/Bridge (Luna)', VIEW_W / 2, 568);
  drawButton(734, 52, 96, 28, 'Close [M]', false, true, () => { G.mode = 'play'; });
}

function renderPause() {
  resetHits();
  ctx.fillStyle = 'rgba(8,10,16,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(290, 96, 380, 444, 'Paused', '#cfd6e4');
  const cx = 326, w = 308;
  drawButton(cx, 160, w, 38, 'Resume [Esc]', true, true, () => { G.mode = 'play'; });
  drawButton(cx, 208, w, 36, 'Save Progress', false, true, () => { saveGame(); toast('Progress saved.', '#9fe89f'); });
  drawButton(cx, 254, w, 36, 'Load Last Save', false, hasSavedGame(), () => { loadGame(); G.mode = 'play'; toast('Save loaded.', '#8fe8dc'); });
  drawButton(cx, 300, w, 36, 'Audio: ' + (muted ? 'Muted' : 'On') + ' [V]', false, true, () => { muted = !muted; });
  drawButton(cx, 346, w, 36, 'Reduced Flashes: ' + (G.flags.reducedFlash ? 'On' : 'Off') + ' [F]', false, true, () => { G.flags.reducedFlash = !G.flags.reducedFlash; });
  const pLabels = { form: 'Form-based', they: 'They / Them', he: 'He / Him', she: 'She / Her' };
  const pOrder = ['form', 'they', 'he', 'she'];
  drawButton(cx, 392, w, 36, 'Pronouns: ' + pLabels[G.p.pronoun || 'form'], false, true, () => {
    const idx = pOrder.indexOf(G.p.pronoun || 'form');
    G.p.pronoun = pOrder[(idx + 1) % pOrder.length];
  });
  drawButton(cx, 444, w, 36, 'Return to Title', false, true, () => { saveGame(); G.mode = 'title'; });
}

function renderChoice() {
  resetHits();
  ctx.fillStyle = 'rgba(10,6,18,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(110, 96, 740, 446, 'Vael’Zaroth Kneels — Choose the Fate of Aethel', '#c48aff');
  ctx.font = '15px Georgia'; ctx.fillStyle = '#dde3f0'; ctx.textAlign = 'left';
  wrapText(ctx, 'The Demon King lowers his broken crown before you. Both Sol and Luna resonate in your chest. How will Ash end the Eclipse?', 138, 166, 684, 22);
  const opts = getEndingOptions();
  let oy = 224;
  opts.forEach((opt, i) => {
    ctx.fillStyle = opt.unlocked ? 'rgba(26,30,46,0.94)' : 'rgba(18,20,30,0.72)';
    ctx.fillRect(138, oy, 684, 82);
    ctx.strokeStyle = opt.unlocked ? opt.color : '#3a4259';
    ctx.lineWidth = opt.unlocked ? 2 : 1;
    ctx.strokeRect(138, oy, 684, 82);
    ctx.font = 'bold 16px Georgia'; ctx.fillStyle = opt.unlocked ? opt.color : '#6d778f';
    ctx.textAlign = 'left';
    ctx.fillText((i + 1) + '.  ' + opt.title, 156, oy + 26);
    ctx.font = '12px Georgia'; ctx.fillStyle = opt.unlocked ? '#cfd6e4' : '#808aa4';
    ctx.fillText(opt.req, 156, oy + 46);
    ctx.fillStyle = '#9aa6bf';
    ctx.fillText(opt.note, 156, oy + 65);
    if (opt.unlocked) {
      drawButton(674, oy + 24, 130, 34, 'Choose', true, true, () => triggerEnding(opt.id));
    }
    oy += 96;
  });
}

function renderDead() {
  resetHits();
  ctx.fillStyle = 'rgba(24,6,12,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(260, 178, 440, 270, 'Your Light Fades', '#e05555');
  ctx.font = '15px Georgia'; ctx.fillStyle = '#d9cfd6'; ctx.textAlign = 'center';
  ctx.fillText('Both Sol and Luna faltered in the twilight.', VIEW_W / 2, 260);
  ctx.font = '13px Georgia'; ctx.fillStyle = '#9fa7bd';
  ctx.fillText('You will awaken at: ' + G.checkpoint.name, VIEW_W / 2, 290);
  drawButton(340, 326, 280, 40, 'Awaken at Checkpoint [E]', true, true, respawnAtCheckpoint);
  drawButton(340, 376, 280, 36, 'Return to Title', false, true, () => { G.mode = 'title'; });
}

function renderEnding() {
  resetHits();
  const end = ENDINGS[G.ending] || ENDINGS.blade;
  ctx.fillStyle = '#090c14';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(100, 74, 760, 492, end.title, end.color);
  ctx.font = '17px Georgia'; ctx.fillStyle = '#eaeef7'; ctx.textAlign = 'left';
  const nextY = wrapText(ctx, end.text, 132, 156, 696, 26);
  ctx.font = '13px Georgia'; ctx.fillStyle = '#9da8c2';
  ctx.fillText('Level ' + G.p.level + '  ·  Relics ' + relicCount() + '/3  ·  Enemies defeated ' + G.stats.kills + '  ·  Form shifts ' + G.stats.swaps, 132, Math.max(nextY + 26, 448));
  ctx.fillStyle = '#7e89a4';
  ctx.fillText('Your save remains intact so you may return and walk another path.', 132, Math.max(nextY + 50, 472));
  drawButton(248, 502, 224, 38, 'Return to Checkpoint', true, true, () => { respawnAtCheckpoint(); });
  drawButton(488, 502, 224, 38, 'Title Screen', false, true, () => { G.mode = 'title'; });
}
