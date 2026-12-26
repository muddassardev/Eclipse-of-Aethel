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
  ctx.save(); ctx.translate(x, y);
  if (p.invuln > 0) {
    if (G.flags && G.flags.reducedFlash) ctx.globalAlpha = 0.55;
    else if (Math.floor(G.time * 12) % 2 === 0) ctx.globalAlpha = 0.42;
  }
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
  if (!e || !e.d || e.hp <= 0 || e.despawn) return;
  const x = e.x - G.cam.x, y = e.y - G.cam.y;
  if (x < -60 || y < -60 || x > VIEW_W + 60 || y > VIEW_H + 60) return;
  const d = e.d;
  ctx.save(); ctx.translate(x, y);
  if (e.spawning > 0) {
    ctx.globalAlpha = clamp(1 - e.spawning / 0.9, 0.18, 0.85);
    ctx.translate(0, e.spawning * 16);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, d.r * 0.8, d.r * 0.8, 4, 0, 0, Math.PI * 2); ctx.fill();
  const col = e.flash > 0 ? '#ffffff' : d.color;
  const rf = G.flags && G.flags.reducedFlash;
  if (e.type === 'slime') {
    let sq = 1 + Math.sin(e.t * 5) * 0.12;
    if (e.state === 'windup') sq = 0.68;            // flatten before hop
    else if (e.state === 'attack') sq = 1.3;        // stretch mid-lunge
    else if (e.state === 'recover') sq = 0.9;
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 3 + (1 - sq) * 8, d.r * sq, d.r / sq, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(-d.r * 0.3, -d.r * 0.3 + 3, d.r * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e4c1e'; ctx.fillRect(-5, 0, 3, 3); ctx.fillRect(3, 0, 3, 3);
  } else if (e.type === 'bat') {
    ctx.fillStyle = col;
    const rate = e.state === 'attack' ? 26 : 14;
    const w = Math.sin(e.t * rate) * 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-15, -5 - w); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, -5 - w); ctx.lineTo(6, 3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    // ears
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-3, -10); ctx.lineTo(-1, -5); ctx.moveTo(4, -4); ctx.lineTo(3, -10); ctx.lineTo(1, -5); ctx.fill();
    ctx.fillStyle = e.state === 'windup' ? '#ffd76a' : '#ff6a6a'; ctx.fillRect(-3, -2, 2, 2); ctx.fillRect(1, -2, 2, 2);
  } else if (e.type === 'wraith') {
    const baseA = e.veiled ? 0.38 : e.revealed ? 0.92 : 0.72;
    ctx.globalAlpha = rf ? baseA : baseA + Math.sin(e.t * 3) * 0.08;
    if (e.revealed) {
      ctx.strokeStyle = 'rgba(143,232,220,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 11, 13, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -4, 9, Math.PI, 0); ctx.lineTo(9, 8);
    for (let i = 0; i < 4; i++) ctx.lineTo(9 - i * 6 - 3, 8 + (i % 2 ? 4 : 0));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.veiled ? '#0e2c33' : '#07383c'; ctx.fillRect(-5, -6, 3, 4); ctx.fillRect(2, -6, 3, 4);
    if (e.state === 'windup') {
      ctx.fillStyle = '#8fe8dc';
      ctx.beginPath(); ctx.arc(0, -20, 3 + Math.sin(e.t * 20) * 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (e.type === 'golem' || e.type === 'golemKing') {
    const r = d.r;
    // legs
    ctx.fillStyle = '#6c6354'; ctx.fillRect(-r * 0.65, r * 0.55, r * 0.45, r * 0.35); ctx.fillRect(r * 0.2, r * 0.55, r * 0.45, r * 0.35);
    ctx.fillStyle = col; ctx.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4);
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#7a7060'; ctx.fillRect(-r * 0.5, -r * 1.1, r, r * 0.5);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(-r * 0.3, -r * 0.95, r * 0.2, r * 0.2); ctx.fillRect(r * 0.1, -r * 0.95, r * 0.2, r * 0.2);
    // fists: raised overhead in windup, dropped low in recovery
    const fistY = e.state === 'windup' ? -r * 1.25 : e.state === 'recover' ? r * 0.55 : -r * 0.2;
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#7a7060';
    ctx.fillRect(-r * 1.05, fistY, r * 0.42, r * 0.45);
    ctx.fillRect(r * 0.63, fistY, r * 0.42, r * 0.45);
    // rune core: cyan idle, hot amber windup, exposed bright green recovery
    ctx.fillStyle = (e.exposed || e.state === 'recover') ? '#9fe89f' : e.state === 'windup' ? '#ff7a3a' : '#5dc8c0';
    ctx.beginPath(); ctx.arc(0, 0, r * (e.exposed ? 0.32 : 0.24), 0, Math.PI * 2); ctx.fill();
    if (e.tele > 0) { ctx.strokeStyle = 'rgba(255,120,80,' + (rf ? 0.7 : (0.5 + Math.sin(G.time * 20) * 0.3)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, Math.max(2, 70 * (1 - e.tele / 0.8)), 0, Math.PI * 2); ctx.stroke(); }
  } else if (e.type === 'demonKing') {
    const r = d.r;
    if (e.state === 'kneel') { ctx.globalAlpha = 0.9; ctx.translate(0, 6); ctx.scale(1, 0.75); }
    // billowing cape
    ctx.fillStyle = col;
    const capeWave = e.state === 'windup' ? 5 : Math.sin(e.t * 4) * 2;
    ctx.beginPath(); ctx.moveTo(-r - capeWave, r * 0.85); ctx.lineTo(-r * 0.75, -r * 0.55); ctx.lineTo(0, -r * 0.85); ctx.lineTo(r * 0.75, -r * 0.55); ctx.lineTo(r + capeWave, r * 0.85); ctx.closePath(); ctx.fill();
    const headCol = e.flash > 0 ? '#fff' : (e.ai && e.ai.phase === 3 ? '#a82a5a' : e.ai && e.ai.phase === 2 ? '#6e229e' : '#5a1a8a');
    ctx.fillStyle = headCol; ctx.beginPath(); ctx.arc(0, -r * 0.7, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = e.state === 'kneel' ? '#8a7a4a' : '#e8d06a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.35, -r * 0.95); ctx.lineTo(-r * 0.65, -r * 1.55); ctx.moveTo(r * 0.35, -r * 0.95); ctx.lineTo(r * 0.65, -r * 1.55); ctx.stroke();
    ctx.fillStyle = '#ff4a6a'; ctx.fillRect(-r * 0.25, -r * 0.8, r * 0.16, r * 0.14); ctx.fillRect(r * 0.1, -r * 0.8, r * 0.16, r * 0.14);
    // casting orb in hands during windup
    if (e.state === 'windup') {
      ctx.fillStyle = '#d8a8ff';
      ctx.beginPath(); ctx.arc(0, -r * 0.1, 5 + (rf ? 1 : Math.sin(e.t * 22) * 1.5), 0, Math.PI * 2); ctx.fill();
    }
    if (e.tele > 0 && e.state !== 'kneel') { ctx.strokeStyle = 'rgba(160,58,224,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 40 + (rf ? 0 : Math.sin(G.time * 16) * 8), 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else if (e.type === 'imp') {
    // tail
    ctx.strokeStyle = e.flash > 0 ? '#fff' : '#7a3eb0'; ctx.lineWidth = 3;
    const tw = Math.sin(e.t * 9) * 4;
    ctx.beginPath(); ctx.moveTo(-7, 8); ctx.quadraticCurveTo(-16, 10 + tw, -14, 2 + tw); ctx.stroke();
    // body
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 1, 10, 11, 0, 0, Math.PI * 2); ctx.fill();
    // horns
    ctx.fillStyle = '#e8c878';
    ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-11, -16); ctx.lineTo(-3, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -6); ctx.lineTo(11, -16); ctx.lineTo(3, -9); ctx.closePath(); ctx.fill();
    // eyes + grin
    ctx.fillStyle = '#ffe066'; ctx.fillRect(-5, -4, 3, 3); ctx.fillRect(2, -4, 3, 3);
    ctx.fillStyle = '#3a1458'; ctx.fillRect(-4, 3, 8, 2);
    if (e.state === 'windup') {
      ctx.fillStyle = '#d896ff';
      ctx.beginPath(); ctx.arc(0, -20, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(216,150,255,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -20, 8, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (e.type === 'boar') {
    const fa = e.faceAngle != null ? e.faceAngle : 0;
    ctx.save(); ctx.rotate(fa);
    // legs
    ctx.fillStyle = '#3d271e';
    ctx.fillRect(-10, -12, 5, 4); ctx.fillRect(-10, 8, 5, 4); ctx.fillRect(7, -12, 5, 4); ctx.fillRect(7, 8, 5, 4);
    // body + bristle mane
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#422a20';
    ctx.fillRect(-11, -4, 18, 8);
    // snout
    ctx.fillStyle = e.flash > 0 ? '#fff' : '#8a5e48';
    ctx.fillRect(11, -6, 6, 12);
    ctx.fillStyle = '#2d1b14'; ctx.fillRect(15, -4, 2, 3); ctx.fillRect(15, 2, 2, 3);
    // tusks
    ctx.strokeStyle = '#f0ead8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, -6); ctx.quadraticCurveTo(18, -10, 19, -5);
    ctx.moveTo(12, 6); ctx.quadraticCurveTo(18, 10, 19, 5); ctx.stroke();
    // angry eyes
    ctx.fillStyle = e.state === 'windup' || e.state === 'attack' ? '#ff3b30' : '#ffb347';
    ctx.fillRect(7, -7, 3, 3); ctx.fillRect(7, 4, 3, 3);
    // pawing dust during windup
    if (e.state === 'windup' && !rf) {
      ctx.fillStyle = 'rgba(210,190,150,0.6)';
      ctx.beginPath(); ctx.arc(-16 - (e.t * 30 % 10), 8, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else {
    // humanoid: skeleton / archer / knight
    const fa = (e.aimAngle != null && (e.state === 'windup' || e.state === 'attack')) ? e.aimAngle : (e.faceAngle || 0);
    ctx.fillStyle = col; ctx.fillRect(-8, -4, 16, 16);
    ctx.beginPath(); ctx.arc(0, -10, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = e.type === 'knight' ? '#ff6a6a' : e.type === 'skeleton' ? '#1e1c1a' : '#2a2a2a';
    ctx.fillRect(-4, -12, 3, 3); ctx.fillRect(1, -12, 3, 3);
    if (e.type === 'archer') {
      ctx.save(); ctx.translate(0, -2); ctx.rotate(fa);
      const pull = e.state === 'windup' ? -3 : 0;
      ctx.strokeStyle = '#7a5c3a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(9, 0, 9, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(9 + Math.cos(-1.2) * 9, Math.sin(-1.2) * 9); ctx.lineTo(4 + pull, 0); ctx.lineTo(9 + Math.cos(1.2) * 9, Math.sin(1.2) * 9); ctx.stroke();
      ctx.restore();
    }
    if (e.type === 'knight') {
      // sword arm: raised in windup, lowered in recovery
      ctx.save(); ctx.translate(8, -2); ctx.rotate(e.state === 'windup' ? fa - 1.2 : e.state === 'recover' ? fa + 0.9 : fa);
      ctx.fillStyle = '#c8ccd8'; ctx.fillRect(2, -1.5, 15, 3); ctx.fillStyle = '#7a5c3a'; ctx.fillRect(0, -3, 3, 6);
      ctx.restore();
      // helmet crest
      ctx.fillStyle = '#8a8a96'; ctx.fillRect(-5, -18, 10, 4);
      // physical shield positioned on guard side
      const ga = e.guardAngle != null ? e.guardAngle : fa;
      const shieldOff = e.guarding ? 11 : 9;
      ctx.save(); ctx.translate(Math.cos(ga) * shieldOff, Math.sin(ga) * shieldOff); ctx.rotate(ga);
      ctx.fillStyle = e.blockFlash > 0 ? '#ffffff' : (e.guarding ? '#b8c4dc' : '#6e7282');
      ctx.fillRect(-2.5, -8, 5, 16);
      ctx.strokeStyle = '#3a3450'; ctx.lineWidth = 1.5; ctx.strokeRect(-2.5, -8, 5, 16);
      ctx.restore();
    }
    if (e.type === 'skeleton') {
      ctx.strokeStyle = '#8a867a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(-6, 5); ctx.lineTo(6, 5); ctx.stroke();
      // bone blade
      ctx.save(); ctx.translate(8, 0); ctx.rotate(e.state === 'windup' ? fa - 1.5 : e.state === 'recover' ? fa + 1.1 : fa + 0.2);
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  // hp bar for hurt non-boss enemies (shifted up during summon emergence)
  if (e.hp < e.maxHp && !d.boss && !(e.spawning > 0)) {
    ctx.fillStyle = '#222'; ctx.fillRect(x - 14, y - d.r - 14, 28, 4);
    ctx.fillStyle = '#e05555'; ctx.fillRect(x - 14, y - d.r - 14, 28 * (e.hp / e.maxHp), 4);
  }
}
