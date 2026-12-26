function render() {
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (!G) return;
  if (G.mode === 'title') { renderTitle(); return; }
  if (G.mode === 'ending') { renderEnding(); return; }

  const shx = G.shake > 0 ? rnd(-G.shake, G.shake) : 0;
  const shy = G.shake > 0 ? rnd(-G.shake, G.shake) : 0;
  ctx.save(); ctx.translate(shx, shy);
  // tiles
  const x0 = tileOf(G.cam.x), y0 = tileOf(G.cam.y);
  const x1 = Math.min(MAP_W - 1, x0 + Math.ceil(VIEW_W / TILE) + 1);
  const y1 = Math.min(MAP_H - 1, y0 + Math.ceil(VIEW_H / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++)
    drawTile(tileAt(tx, ty), tx, ty, tx * TILE - G.cam.x, ty * TILE - G.cam.y);

  drawObjects();
  if (window.AethelEnemies) window.AethelEnemies.drawGroundFx(ctx, G);
  // living entities sorted by y
  const ents = G.enemies.filter(e => e.hp > 0).sort((a, b) => a.y - b.y);
  let playerDrawn = false;
  for (const e of ents) {
    if (!playerDrawn && e.y > G.p.y) { drawPlayer(); playerDrawn = true; }
    drawEnemy(e);
  }
  if (!playerDrawn) drawPlayer();

  // projectiles
  for (const pr of G.projectiles) {
    const x = pr.x - G.cam.x, y = pr.y - G.cam.y;
    if (pr.kind === 'bolt') { ctx.fillStyle = '#8fe8dc'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(143,232,220,0.4)'; ctx.beginPath(); ctx.arc(x - pr.vx * 0.02, y - pr.vy * 0.02, 7, 0, Math.PI * 2); ctx.fill(); }
    else if (pr.kind === 'arrow') { ctx.strokeStyle = '#c9b26a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - pr.vx * 0.03, y - pr.vy * 0.03); ctx.lineTo(x, y); ctx.stroke(); }
    else if (pr.kind === 'rock') { ctx.fillStyle = '#9a8f7a'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#a03ae0'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(160,58,224,0.35)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); }
  }
  // particles & texts
  for (const pa of G.particles) { ctx.globalAlpha = clamp(pa.t * 2.5, 0, 1); ctx.fillStyle = pa.color; ctx.fillRect(pa.x - G.cam.x - pa.size / 2, pa.y - G.cam.y - pa.size / 2, pa.size, pa.size); }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  for (const t of G.texts) { ctx.globalAlpha = clamp(t.t * 2, 0, 1); ctx.fillStyle = t.color; ctx.fillText(t.txt, t.x - G.cam.x, t.y - G.cam.y); }
  ctx.globalAlpha = 1;
  if (window.AethelEnemies) window.AethelEnemies.drawOverheadFx(ctx, G);
  ctx.restore();

  // eclipse tint
  ctx.fillStyle = 'rgba(20,10,40,0.16)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  renderHUD();

  if (G.mode === 'dialogue') renderDialogue();
  else if (G.mode === 'shop') renderShop();
  else if (G.mode === 'skills') renderSkills();
  else if (G.mode === 'inv') renderInv();
  else if (G.mode === 'map') renderMap();
  else if (G.mode === 'pause') renderPause();
  else if (G.mode === 'choice') renderChoice();
  else if (G.mode === 'dead') renderDead();
  else if (G.mode === 'intro') renderIntro();
}
function renderHUD() {
  const p = G.p;
  // hearts
  for (let i = 0; i < p.maxHp; i++) {
    const fill = clamp(p.hp - i, 0, 1);
    drawHeart(22 + (i % 10) * 20, 20 + Math.floor(i / 10) * 18, fill);
  }
  // mp bar
  ctx.fillStyle = '#1a2438'; ctx.fillRect(14, 44 + Math.floor(Math.max(0, p.maxHp - 1) / 10) * 18, 120, 8);
  ctx.fillStyle = '#5fb8e8'; ctx.fillRect(14, 44 + Math.floor(Math.max(0, p.maxHp - 1) / 10) * 18, 120 * (p.mp / p.maxMp), 8);
  // gold / level
  ctx.textAlign = 'left'; ctx.font = 'bold 14px Georgia';
  ctx.fillStyle = '#ffd76a'; ctx.fillText('◆ ' + p.gold, 14, 74);
  ctx.fillStyle = '#cfd6e4'; ctx.fillText('Lv ' + p.level, 80, 74);
  ctx.fillStyle = '#1a2438'; ctx.fillRect(125, 66, 70, 7);
  ctx.fillStyle = '#9fe89f'; ctx.fillRect(125, 66, 70 * (p.xp / xpNeed()), 7);
  if (p.sp > 0) { ctx.fillStyle = '#9fe89f'; ctx.fillText(p.sp + ' SP — press T', 210, 74); }
  // form badge
  const sol = p.form === 'sol';
  ctx.fillStyle = sol ? 'rgba(255,179,71,0.18)' : 'rgba(143,232,220,0.18)';
  ctx.fillRect(VIEW_W - 148, 12, 136, 30);
  ctx.strokeStyle = sol ? '#ffb347' : '#8fe8dc'; ctx.lineWidth = 2; ctx.strokeRect(VIEW_W - 148, 12, 136, 30);
  ctx.fillStyle = sol ? '#ffb347' : '#8fe8dc'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(sol ? '☀ SOL ♂' : '☾ LUNA ♀', VIEW_W - 80, 32);
  ctx.font = '10px Georgia'; ctx.fillStyle = '#8899aa'; ctx.fillText('Q to swap', VIEW_W - 80, 52);
  // potions
  ctx.textAlign = 'left'; ctx.font = '12px Georgia';
  ctx.fillStyle = '#ff8a8a'; ctx.fillText('1: Potion ×' + p.inv.potion, 14, 92);
  ctx.fillStyle = '#8ab8ff'; ctx.fillText('2: Ether ×' + p.inv.ether, 110, 92);
  // quest tracker
  const active = Object.keys(G.quests).find(q => G.quests[q].status === 'active');
  if (active) {
    const qd = QUEST_DEFS[active]; const qs = G.quests[active];
    let prog = '';
    if (active === 'slimes') prog = ' (' + qs.progress + '/5)';
    if (active === 'beacon') prog = ' (' + litCount() + '/3 lit)';
    ctx.textAlign = 'right'; ctx.font = 'italic 12px Georgia'; ctx.fillStyle = '#ffd76a';
    ctx.fillText('◈ ' + qd.name + prog, VIEW_W - 14, 70);
  }
  // relic count
  ctx.textAlign = 'right'; ctx.font = '12px Georgia';
  ['courage', 'wisdom', 'mercy'].forEach((r, i) => {
    ctx.fillStyle = p.items[r] ? ['#e05555', '#5fb8e8', '#8fe8a0'][i] : '#3a4254';
    ctx.fillText('●', VIEW_W - 60 + i * 18, 90);
  });
  ctx.fillStyle = '#8899aa'; ctx.fillText('Relics', VIEW_W - 74, 90);
  // boss bar
  const boss = G.enemies.find(e => e.d.boss && e.hp > 0 && ((e.type === 'golemKing' && G.flags.goLock) || (e.type === 'demonKing' && G.flags.dkLock)));
  if (boss) {
    ctx.fillStyle = 'rgba(10,8,16,0.75)'; ctx.fillRect(VIEW_W / 2 - 220, VIEW_H - 46, 440, 30);
    ctx.fillStyle = '#e8e2c8'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(boss.d.name, VIEW_W / 2, VIEW_H - 33);
    ctx.fillStyle = '#2a1a2a'; ctx.fillRect(VIEW_W / 2 - 200, VIEW_H - 28, 400, 8);
    ctx.fillStyle = boss.type === 'demonKing' ? '#a03ae0' : '#b0a488';
    ctx.fillRect(VIEW_W / 2 - 200, VIEW_H - 28, 400 * (boss.hp / boss.maxHp), 8);
  }
  if (G.bossIntro > 0) {
    ctx.fillStyle = 'rgba(160,58,224,' + clamp(G.bossIntro * 0.15, 0, 0.25) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // toasts
  ctx.textAlign = 'center'; ctx.font = '13px Georgia';
  G.toasts.forEach((t, i) => {
    ctx.globalAlpha = clamp(t.t, 0, 1);
    ctx.fillStyle = 'rgba(10,10,20,0.7)';
    const w = ctx.measureText(t.msg).width + 20;
    ctx.fillRect(VIEW_W / 2 - w / 2, VIEW_H - 90 - i * 24, w, 20);
    ctx.fillStyle = t.color; ctx.fillText(t.msg, VIEW_W / 2, VIEW_H - 76 - i * 24);
  });
  ctx.globalAlpha = 1;
  // interact hint
  if (G.mode === 'play') {
    const it = nearestInteract();
    if (it && it.kind !== 'npc') {
      ctx.fillStyle = '#ffd76a'; ctx.font = '11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('[E]', p.x - G.cam.x, p.y - G.cam.y - 26);
    }
  }
}
