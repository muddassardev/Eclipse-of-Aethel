function drawHeart(x, y, fill) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 3); ctx.bezierCurveTo(-7, -4, -12, 3, 0, 11); ctx.bezierCurveTo(12, 3, 7, -4, 0, 3);
  ctx.fillStyle = '#3a2430'; ctx.fill();
  if (fill > 0) {
    ctx.save(); ctx.beginPath();
    if (fill < 1) ctx.rect(-12, -6, 12, 20);
    else ctx.rect(-12, -6, 24, 20);
    ctx.clip();
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-7, -4, -12, 3, 0, 11); ctx.bezierCurveTo(12, 3, 7, -4, 0, 3);
    ctx.fillStyle = '#e84a5f'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function drawPlayer() {
  const p = G.p;
  const x = p.x - G.cam.x, y = p.y - G.cam.y;
  if (p.invuln > 0 && Math.floor(G.time * 12) % 2 === 0) return;
  ctx.save(); ctx.translate(x, y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 13, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  const sol = p.form === 'sol';
  if (p.swapFlash > 0) { ctx.strokeStyle = sol ? 'rgba(255,179,71,' + p.swapFlash * 2 + ')' : 'rgba(143,232,220,' + p.swapFlash * 2 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20 + (0.35 - p.swapFlash) * 60, 0, Math.PI * 2); ctx.stroke(); }
  if (sol) {
    ctx.fillStyle = '#7a8296'; ctx.fillRect(-10, -6, 20, 18);           // armor body
    ctx.fillStyle = '#5a6276'; ctx.fillRect(-12, -6, 5, 10); ctx.fillRect(7, -6, 5, 10); // shoulders
    ctx.fillStyle = '#e8c8a0'; ctx.beginPath(); ctx.arc(0, -12, 7, 0, Math.PI * 2); ctx.fill(); // head
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-7, -19, 14, 5);            // hair
    ctx.fillStyle = '#ffb347'; ctx.fillRect(-3, 0, 6, 4);               // sun sigil
  } else {
    ctx.fillStyle = '#3a7a8a'; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(11, 12); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill(); // robe
    ctx.fillStyle = '#e8d0b8'; ctx.beginPath(); ctx.arc(0, -12, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3a5a'; ctx.fillRect(-7, -19, 14, 6); ctx.fillRect(-8, -14, 3, 14); ctx.fillRect(5, -14, 3, 14); // long hair
    ctx.fillStyle = '#8fe8dc'; ctx.fillRect(-2, 0, 4, 4);               // moon sigil
  }
  // weapon
  const fa = Math.atan2(p.fy, p.fx);
  if (p.atkAnim > 0) {
    const prog = 1 - p.atkAnim / 0.18;
    const range = sol ? 46 : 38;
    const arc = has('whirlwind') && sol ? Math.PI * 2 : Math.PI * 0.75;
    ctx.strokeStyle = sol ? 'rgba(255,220,150,0.85)' : 'rgba(180,240,235,0.85)';
    ctx.lineWidth = sol ? 6 : 4;
    ctx.beginPath();
    if (arc >= Math.PI * 2) ctx.arc(0, 0, range * (0.6 + prog * 0.4), 0, Math.PI * 2);
    else ctx.arc(0, 0, range * (0.6 + prog * 0.4), fa - arc / 2, fa + arc / 2);
    ctx.stroke();
  } else {
    ctx.save(); ctx.rotate(fa);
    if (sol) { ctx.fillStyle = '#c8ccd8'; ctx.fillRect(10, -2, 18, 4); ctx.fillStyle = '#7a5c3a'; ctx.fillRect(6, -3, 6, 6); }
    else { ctx.strokeStyle = '#8a6fd1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(20, -8); ctx.stroke(); ctx.fillStyle = '#8fe8dc'; ctx.beginPath(); ctx.arc(20, -8, 3.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}
function drawEnemy(e) {
  const x = e.x - G.cam.x, y = e.y - G.cam.y;
  if (x < -60 || y < -60 || x > VIEW_W + 60 || y > VIEW_H + 60) return;
  const d = e.d;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, d.r * 0.8, d.r * 0.8, 4, 0, 0, Math.PI * 2); ctx.fill();
  const col = e.flash > 0 ? '#ffffff' : d.color;
  if (e.type === 'slime') {
    const sq = 1 + Math.sin(e.t * 5) * 0.15;
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 2, d.r * sq, d.r / sq, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e4c1e'; ctx.fillRect(-5, -2, 3, 3); ctx.fillRect(3, -2, 3, 3);
  } else if (e.type === 'bat') {
    ctx.fillStyle = col;
    const w = Math.sin(e.t * 14) * 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -4 - w); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -4 - w); ctx.lineTo(6, 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6a6a'; ctx.fillRect(-3, -2, 2, 2); ctx.fillRect(1, -2, 2, 2);
  } else if (e.type === 'wraith') {
    ctx.globalAlpha = 0.75 + Math.sin(e.t * 3) * 0.15;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -4, 9, Math.PI, 0); ctx.lineTo(9, 8);
    for (let i = 0; i < 4; i++) ctx.lineTo(9 - i * 6 - 3, 8 + (i % 2 ? 4 : 0));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a2a30'; ctx.fillRect(-5, -6, 3, 4); ctx.fillRect(2, -6, 3, 4);
    ctx.globalAlpha = 1;
  } else if (e.type === 'golem' || e.type === 'golemKing') {
    const r = d.r;
    ctx.fillStyle = col; ctx.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4);
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#7a7060'; ctx.fillRect(-r * 0.5, -r * 1.1, r, r * 0.5);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(-r * 0.3, -r * 0.95, r * 0.2, r * 0.2); ctx.fillRect(r * 0.1, -r * 0.95, r * 0.2, r * 0.2);
    ctx.fillStyle = '#5dc8c0'; ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2); ctx.fill();
    if (e.tele > 0) { ctx.strokeStyle = 'rgba(255,120,80,' + (0.5 + Math.sin(G.time * 20) * 0.3) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 70 * (1 - e.tele / 0.8), 0, Math.PI * 2); ctx.stroke(); }
  } else if (e.type === 'demonKing') {
    const r = d.r;
    if (e.state === 'kneel') { ctx.globalAlpha = 0.9; ctx.translate(0, 6); ctx.scale(1, 0.75); }
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-r, r * 0.8); ctx.lineTo(-r * 0.7, -r * 0.5); ctx.lineTo(0, -r * 0.8); ctx.lineTo(r * 0.7, -r * 0.5); ctx.lineTo(r, r * 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#5a1a8a'; ctx.beginPath(); ctx.arc(0, -r * 0.7, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8d06a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.35, -r * 0.95); ctx.lineTo(-r * 0.6, -r * 1.5); ctx.moveTo(r * 0.35, -r * 0.95); ctx.lineTo(r * 0.6, -r * 1.5); ctx.stroke();
    ctx.fillStyle = '#ff4a6a'; ctx.fillRect(-r * 0.25, -r * 0.8, r * 0.16, r * 0.14); ctx.fillRect(r * 0.1, -r * 0.8, r * 0.16, r * 0.14);
    if (e.tele > 0) { ctx.strokeStyle = 'rgba(160,58,224,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(G.time * 16) * 8, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else {
    // humanoid: skeleton / archer / knight
    ctx.fillStyle = col; ctx.fillRect(-8, -4, 16, 16);
    ctx.beginPath(); ctx.arc(0, -10, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = e.type === 'knight' ? '#ff6a6a' : '#2a2a2a';
    ctx.fillRect(-4, -12, 3, 3); ctx.fillRect(1, -12, 3, 3);
    if (e.type === 'archer') { ctx.strokeStyle = '#7a5c3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(10, 0, 8, -1.2, 1.2); ctx.stroke(); }
    if (e.type === 'knight') { ctx.fillStyle = '#8a8a96'; ctx.fillRect(-10, -6, 4, 12); ctx.fillStyle = '#c8ccd8'; ctx.fillRect(8, -8, 3, 16); }
    if (e.type === 'skeleton') { ctx.strokeStyle = '#8a867a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(-6, 5); ctx.lineTo(6, 5); ctx.stroke(); }
  }
  ctx.restore();
  // hp bar for hurt non-boss enemies
  if (e.hp < e.maxHp && !d.boss) {
    ctx.fillStyle = '#222'; ctx.fillRect(x - 14, y - d.r - 12, 28, 4);
    ctx.fillStyle = '#e05555'; ctx.fillRect(x - 14, y - d.r - 12, 28 * (e.hp / e.maxHp), 4);
  }
}
