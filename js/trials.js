(function () {
  'use strict';
  const { chapters } = AethelExpeditionData;
  const names = ['Ember Vigil', 'Frostspine Vigil', 'Sunken Vigil', 'Crown Vigil'];
  const waves = [
    [['slime','slime','bat'], ['slime','skeleton','bat']],
    [['bat','wraith','bat'], ['skeleton','wraith','wraith'], ['golem','bat']],
    [['skeleton','archer','wraith'], ['golem','skeleton','archer'], ['knight','wraith','golem']],
    [['knight','wraith','archer'], ['golem','knight','wraith'], ['knight','knight','golem','wraith']]
  ];
  let run = null;
  function state() {
    if (!G.expedition) G.expedition = { visited: [], claimed: [] };
    if (!G.expedition.trials) G.expedition.trials = [];
    return G.expedition;
  }
  function anchor(i) { return chapters[i].sites[chapters[i].sites.length - 1]; }
  function eligible(i) { return chapters[i].sites.every(s => state().visited.includes(s.id)); }
  function near(i) {
    const s = anchor(i);
    return dist(G.p.x, G.p.y, center(s.x), center(s.y)) <= 100;
  }
  function clear(r) {
    r.game.enemies = r.game.enemies.filter(e => e.trialTag !== r.tag);
  }
  function spawn(r) {
    let count = 0;
    const offsets = [[90,0],[-90,0],[0,90],[0,-90],[70,70],[-70,-70],[70,-70],[-70,70]];
    for (const type of waves[r.index][r.wave]) {
      const d = ENEMY_DEFS[type];
      const pos = offsets.find(([dx,dy]) => canWalkAt(r.x+dx, r.y+dy, 'sol', d.r * 0.55) &&
        !r.game.enemies.some(e => e.trialTag === r.tag && dist(e.x,e.y,r.x+dx,r.y+dy)<28));
      if (!pos) continue;
      const x = r.x + pos[0], y = r.y + pos[1];
      r.game.enemies.push({ id:r.tag+'-'+r.wave+'-'+count, trialTag:r.tag, type, d, x, y, hx:x, hy:y,
        hp:d.hp, maxHp:d.hp, t:0, flash:0, tele:0, state:'idle', cd:1, vx:0, vy:0, stun:0 });
      count++;
    }
    return count;
  }
  function start() {
    if (!G || G.mode !== 'play' || run) return;
    const i = chapters.findIndex((_, n) => near(n));
    if (i < 0) { toast('Visit a survey’s final waylight to start a vigil [H].'); return; }
    if (!eligible(i)) { toast('Restore this survey’s four waylights first.'); return; }
    if (state().trials.includes(i)) { toast('This vigil is already complete.'); return; }
    run = { game:G, index:i, wave:0, x:G.p.x, y:G.p.y, delay:0, tag:'vigil-'+i };
    if (!spawn(run)) { run = null; toast('Move to open ground and try again.'); return; }
    toast(names[i] + ' · Wave 1/' + waves[i].length, '#ffd58c');
    SFX.roar();
  }
  function tick(dt) {
    if (!run) return;
    const r = run;
    if (G !== r.game || G.mode === 'dead' || dist(G.p.x,G.p.y,r.x,r.y)>380) {
      clear(r); run = null; return;
    }
    if (G.mode !== 'play') return;
    if (r.game.enemies.some(e => e.trialTag === r.tag && e.hp > 0)) return;
    r.delay += dt;
    if (r.delay < 1.3) return;
    clear(r); r.delay = 0; r.wave++;
    if (r.wave >= waves[r.index].length) {
      state().trials.push(r.index); G.p.gold += 50; G.p.sp++;
      G.p.inv.potion++; run = null; saveGame();
      toast(names[r.index] + ' complete! +50 shards, +1 SP, +1 potion', '#8fe8b4'); SFX.chime();
    } else {
      if (!spawn(r)) { run = null; toast('Vigil ended. Try again on open ground.'); return; }
      toast(names[r.index] + ' · Wave ' + (r.wave+1) + '/' + waves[r.index].length, '#ffd58c');
    }
  }
  function draw() {
    if (!G || G.mode !== 'play') return;
    ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 12px Georgia';
    chapters.forEach((_,i) => {
      const s = anchor(i), x = center(s.x)-G.cam.x, y = center(s.y)-G.cam.y;
      if (!eligible(i) || state().trials.includes(i) || x < -50 || y < -50 || x > VIEW_W+50 || y > VIEW_H+50) return;
      ctx.fillStyle = '#eeb2ff'; ctx.fillText(names[i]+' [H]',x,y+27);
    });
    if (run && run.game === G) {
      ctx.fillStyle = '#ffe0ae'; ctx.fillText(names[run.index]+' · Wave '+(run.wave+1)+'/'+waves[run.index].length,VIEW_W/2,94);
    }
    ctx.restore();
  }
  window.addEventListener('keydown', e => {
    if (!e.repeat && e.key.toLowerCase() === 'h' && !(document.querySelector('dialog[open]'))) start();
  }, true);
  window.AethelTrials = { tick, draw, start, cancel() { if (run) { clear(run); run = null; } } };
})();


