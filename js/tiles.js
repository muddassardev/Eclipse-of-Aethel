/* ---------------- rendering ---------------- */
function drawTile(c, tx, ty, sx, sy) {
  const t = G.time;
  const h = hash2(tx, ty);
  switch (c) {
    case '.': case '*': case 'g':
      ctx.fillStyle = h < 0.5 ? '#3a7d3a' : '#38773a'; ctx.fillRect(sx, sy, TILE, TILE);
      if (h > 0.7) { ctx.fillStyle = '#336f35'; ctx.fillRect(sx + 6, sy + 8, 3, 3); ctx.fillRect(sx + 20, sy + 20, 3, 3); }
      if (c === '*') { ctx.fillStyle = h < 0.3 ? '#e8d06a' : '#d88fb8'; ctx.fillRect(sx + 13, sy + 13, 5, 5); ctx.fillStyle = '#fff'; ctx.fillRect(sx + 15, sy + 15, 2, 2); }
      if (c === 'g') { ctx.strokeStyle = '#59a84f'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 4; i++) { const gx = sx + 5 + i * 7; ctx.moveTo(gx, sy + 26); ctx.lineTo(gx + 2, sy + 10 + (i % 2) * 4); } ctx.stroke(); }
      break;
    case ',': case 's':
      ctx.fillStyle = c === ',' ? '#b09a6a' : '#c8b078'; ctx.fillRect(sx, sy, TILE, TILE);
      if (h > 0.6) { ctx.fillStyle = c === ',' ? '#a08a5c' : '#b8a068'; ctx.fillRect(sx + 8, sy + 12, 5, 3); }
      break;
    case 'T':
      ctx.fillStyle = '#3a7d3a'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = '#5a4632'; ctx.fillRect(sx + 13, sy + 18, 6, 12);
      ctx.fillStyle = h < 0.5 ? '#1e5c2a' : '#226332';
      ctx.beginPath(); ctx.arc(sx + 16, sy + 12, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c7a3a'; ctx.beginPath(); ctx.arc(sx + 12, sy + 9, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case '#':
      ctx.fillStyle = '#8a8578'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#6e6a5e'; ctx.lineWidth = 2; ctx.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
      ctx.beginPath(); ctx.moveTo(sx, sy + 16); ctx.lineTo(sx + TILE, sy + 16); ctx.stroke();
      break;
    case 'w':
      ctx.fillStyle = '#4a4458'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#38334a'; ctx.lineWidth = 2; ctx.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
      ctx.beginPath(); ctx.moveTo(sx, sy + 16); ctx.lineTo(sx + TILE, sy + 16); ctx.moveTo(sx + 16, sy); ctx.lineTo(sx + 16, sy + 16); ctx.stroke();
      break;
    case '^':
      ctx.fillStyle = '#6e7280'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = '#5a5e6c'; ctx.beginPath(); ctx.moveTo(sx + 2, sy + 30); ctx.lineTo(sx + 16, sy + 4); ctx.lineTo(sx + 30, sy + 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a8ea0'; ctx.beginPath(); ctx.moveTo(sx + 10, sy + 14); ctx.lineTo(sx + 16, sy + 4); ctx.lineTo(sx + 22, sy + 14); ctx.closePath(); ctx.fill();
      break;
    case '~': {
      ctx.fillStyle = '#2a5c9a'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#4a80c0'; ctx.lineWidth = 2; ctx.beginPath();
      const ph = t * 2 + tx * 0.7 + ty * 1.3;
      ctx.moveTo(sx + 4, sy + 12 + Math.sin(ph) * 3); ctx.quadraticCurveTo(sx + 16, sy + 8 + Math.sin(ph + 1) * 3, sx + 28, sy + 12 + Math.sin(ph + 2) * 3);
      ctx.moveTo(sx + 4, sy + 24 + Math.sin(ph + 1) * 3); ctx.quadraticCurveTo(sx + 16, sy + 20 + Math.sin(ph + 2) * 3, sx + 28, sy + 24 + Math.sin(ph) * 3);
      ctx.stroke(); break;
    }
    case 'b':
      ctx.fillStyle = '#2a5c9a'; ctx.fillRect(sx, sy, TILE, TILE);
      if (G.p.form === 'luna') {
        ctx.fillStyle = 'rgba(143,232,220,' + (0.55 + Math.sin(t * 3 + tx) * 0.15) + ')';
        ctx.fillRect(sx + 2, sy + 6, TILE - 4, TILE - 12);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(sx + 6, sy + 14, 6, 3); ctx.fillRect(sx + 20, sy + 14, 6, 3);
      } else {
        ctx.fillStyle = 'rgba(143,232,220,0.10)'; ctx.fillRect(sx + 2, sy + 6, TILE - 4, TILE - 12);
      }
      break;
    case 'n':
      ctx.fillStyle = '#3a7d3a'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = '#7a7568'; ctx.fillRect(sx, sy, 10, TILE); ctx.fillRect(sx + 22, sy, 10, TILE);
      ctx.fillStyle = '#5a564c'; ctx.fillRect(sx + 2, sy + 4, 6, 8); ctx.fillRect(sx + 24, sy + 16, 6, 8);
      break;
    case 'C':
      ctx.fillStyle = '#9a948a'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#5e5a50'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + 6, sy + 4); ctx.lineTo(sx + 14, sy + 14); ctx.lineTo(sx + 8, sy + 26);
      ctx.moveTo(sx + 24, sy + 2); ctx.lineTo(sx + 18, sy + 16); ctx.lineTo(sx + 26, sy + 28); ctx.stroke();
      break;
    case 'R':
      ctx.fillStyle = '#5e6478'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#2e3242'; ctx.lineWidth = 3; ctx.strokeRect(sx + 3, sy + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = '#8a90a8'; ctx.fillRect(sx + 6, sy + 6, 4, 4); ctx.fillRect(sx + 22, sy + 6, 4, 4); ctx.fillRect(sx + 6, sy + 22, 4, 4); ctx.fillRect(sx + 22, sy + 22, 4, 4);
      break;
    case 'F':
      ctx.fillStyle = '#3a7d3a'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = '#7a5c3a'; ctx.fillRect(sx + 4, sy + 8, 4, 20); ctx.fillRect(sx + 24, sy + 8, 4, 20);
      ctx.fillRect(sx, sy + 12, TILE, 4); ctx.fillRect(sx, sy + 22, TILE, 4);
      break;
    case 'd':
      ctx.fillStyle = h < 0.5 ? '#5e5a68' : '#5a5664'; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = '#4a4654'; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
      break;
    case 'D': {
      const dr = doorAtTile(tx, ty); const open = dr && G.doors[dr.id];
      ctx.fillStyle = '#5e5a68'; ctx.fillRect(sx, sy, TILE, TILE);
      if (!open) {
        ctx.fillStyle = '#7a5c3a'; ctx.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 3;
        ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(sx + 8 + i * 8, sy + 2); ctx.lineTo(sx + 8 + i * 8, sy + 30); } ctx.stroke();
        ctx.fillStyle = '#ffd76a'; ctx.fillRect(sx + 14, sy + 14, 5, 5);
      } else { ctx.strokeStyle = '#7a5c3a'; ctx.lineWidth = 3; ctx.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4); }
      break;
    }
    case 'G': {
      ctx.fillStyle = '#38334a'; ctx.fillRect(sx, sy, TILE, TILE);
      if (!G.flags.gateOpen) {
        ctx.fillStyle = '#241f33'; ctx.fillRect(sx + 2, sy, TILE - 4, TILE);
        const cols = ['#e05555', '#5fb8e8', '#8fe8a0'];
        ['courage', 'wisdom', 'mercy'].forEach((r, i) => {
          ctx.fillStyle = G.p.items[r] ? cols[i] : '#4a4458';
          ctx.beginPath(); ctx.arc(sx + 8 + i * 8, sy + 16, 3.4, 0, Math.PI * 2); ctx.fill();
        });
      }
      break;
    }
    default:
      ctx.fillStyle = '#3a7d3a'; ctx.fillRect(sx, sy, TILE, TILE);
  }
}
