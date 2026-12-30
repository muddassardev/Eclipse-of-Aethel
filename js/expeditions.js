(function () {
  'use strict';
  const { sites, chapters } = AethelExpeditionData;
  let session = null, shared = null, busy = false, previousMode = null, lastError = '';
  const panel = document.createElement('dialog');
  panel.id = 'expedition-panel';
  panel.innerHTML = `
    <form method="dialog"><button class="close-expedition" aria-label="Close expedition panel">×</button></form>
    <h2>Waylight Expeditions</h2>
    <p>Restore the old network. Approach a waylight in its required form and press <b>B</b>.</p>
    <section><h3>Cooperative world</h3>
      <p>Join the same room on the same game server to share waylights and see other travelers.</p>
      <div class="party-fields"><label>Traveler name <input id="party-name" maxlength="20" value="Ash"></label>
      <label>Room code <input id="party-code" maxlength="12" value="AETHEL"></label></div>
      <button type="button" id="party-join">Join room</button>
      <button type="button" id="party-leave" hidden>Leave room</button>
      <button type="button" id="party-ping" hidden>Send location ping</button>
      <p id="party-status" role="status">Solo expedition</p>
      <p id="party-host-note">For LAN play, open this server's address on each device. Combat and story saves remain individual.</p><p id="party-demo-note">This hosted demo supports solo play. For LAN rooms, run the Node server using the repository instructions.</p>
    </section><section><h3>Survey journal</h3><div id="survey-list"></div></section>`;
  document.body.appendChild(panel);
  const style = document.createElement('style');
  style.textContent = `
    #expedition-panel { background:#171b29;color:#e5e9f4;border:1px solid #64708d;
      width:min(620px,94vw);max-height:86vh;overflow:auto;padding:24px;border-radius:12px;
      font:15px/1.5 Georgia,serif;box-shadow:0 18px 70px #0009; }
    #expedition-panel::backdrop { background:#080b14bb; }
    #expedition-panel h2,#expedition-panel h3 { color:#ffd58c;margin:8px 0; }
    #expedition-panel section { border-top:1px solid #414b62;margin-top:16px;padding-top:8px; }
    #expedition-panel button,#expedition-panel input { font:inherit;color:inherit;background:#262e43;
      border:1px solid #586780;border-radius:5px;padding:6px 10px; }
    #expedition-panel button { cursor:pointer; }
    #expedition-panel .close-expedition { float:right; }
    .party-fields { display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px; }
    .party-fields label { display:grid;gap:4px; }
    .survey-chapter { margin:12px 0;padding:10px;border-left:3px solid #56617a;background:#202638; }
    .survey-chapter.complete { border-color:#8fe8b4; }
    .survey-chapter p { margin:4px 0; }
    .survey-site { font-size:13px;color:#b9c6df; }
    [hidden] { display:none !important; }`;
  document.head.appendChild(style);
  const el = id => document.getElementById(id);
  const state = () => {
    if (!G.expedition) G.expedition = { visited: [], claimed: [] };
    return G.expedition;
  };
  const visited = () => session && shared ? shared.visited : state().visited;
  const active = () => G && !['title','intro','ending','dead'].includes(panel.open && previousMode ? previousMode : G.mode);
  const distance = s => Math.hypot(G.p.x - center(s.x), G.p.y - center(s.y));
  const ready = s => sites.filter(t => t.chapter < s.chapter).every(t => visited().includes(t.id));
  function reward() {
    if (!active()) return;
    const st = state();
    let changed = false;
    chapters.forEach((c, i) => {
      if (c.sites.every(s => visited().includes(s.id)) && !st.claimed.includes(i)) {
        st.claimed.push(i); G.p.gold += 40; G.p.sp += 1; changed = true;
        toast(c.name + ' complete! +40 shards, +1 SP', '#8fe8b4');
      }
    });
    if (changed) saveGame();
  }
  function absorb(snapshot) {
    shared = snapshot;
    if (active()) {
      const st = state();
      const merged = [...new Set([...st.visited, ...snapshot.visited])];
      if (merged.length !== st.visited.length) { st.visited = merged; saveGame(); }
      reward();
    }
    lastError = '';
  }
  async function api(path, body) {
    const res = await fetch('/api/party/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'The room is unavailable.');
    return data;
  }
  function payload() {
    return { ...session, state: active() ? { x: G.p.x, y: G.p.y, form: G.p.form } : null };
  }
  async function poll() {
    if (!session || busy) return;
    busy = true;
    try { absorb(await api('tick', payload())); }
    catch (e) { lastError = e.message; }
    finally { busy = false; refresh(); }
  }
  function refresh() {
    el('party-status').textContent = window.AETHEL_STATIC_DEMO ? 'Solo browser demo' : lastError || (session
      ? 'Room ' + session.code + ' · ' + (1 + (shared ? shared.players.length : 0)) + '/8 travelers'
      : 'Solo expedition');
    el('party-join').hidden = Boolean(session);
    el('party-leave').hidden = !session;
    el('party-ping').hidden = !session;
    if (!panel.open) return;
    const list = el('survey-list');
    list.replaceChildren();
    chapters.forEach((c, i) => {
      const box = document.createElement('div');
      const done = c.sites.filter(s => visited().includes(s.id)).length;
      box.className = 'survey-chapter' + (done === c.sites.length ? ' complete' : '');
      const title = document.createElement('strong');
      title.textContent = (i + 1) + '. ' + c.name + ' (' + done + '/' + c.sites.length + ')';
      box.appendChild(title);
      const story = document.createElement('p'); story.textContent = c.story; box.appendChild(story);
      c.sites.forEach(s => {
        const line = document.createElement('div'); line.className = 'survey-site';
        line.textContent = (visited().includes(s.id) ? '✓ ' : '◇ ') + s.name +
          ' · ' + (s.form === 'sol' ? 'Sol' : 'Luna') + ' · tile ' + s.x + ', ' + s.y;
        box.appendChild(line);
      });
      list.appendChild(box);
    });
  }
  function open() {
    if (panel.open) return;
    previousMode = G ? G.mode : null;
    if (G && G.mode === 'play') G.mode = 'pause';
    panel.showModal(); refresh();
  }
  panel.addEventListener('close', () => {
    if (G && previousMode === 'play' && G.mode === 'pause') G.mode = 'play';
    previousMode = null;
  });
  // Keep typing and dialog keys out of the game input handler.
  window.addEventListener('keydown', e => {
    if (panel.open) { e.stopImmediatePropagation(); return; }
    if (e.repeat || !G || G.mode !== 'play') return;
    if (e.key.toLowerCase() === 'o') { e.preventDefault(); open(); }
    if (e.key.toLowerCase() === 'b') { e.preventDefault(); activate(); }
  }, true);
  el('party-join').addEventListener('click', async () => {
    if (session || busy) return;
    busy = true;
    try {
      session = await api('join', { code: el('party-code').value, name: el('party-name').value });
      shared = { players: [], visited: [], pings: [] };
    } catch (e) { lastError = e.message; }
    finally { busy = false; await poll(); refresh(); }
  });
  el('party-leave').addEventListener('click', async () => {
    if (!session || busy) return;
    const old = session; session = null; shared = null; lastError = '';
    try { await api('leave', old); } catch (e) { /* room may have expired */ }
    refresh();
  });
  el('party-ping').addEventListener('click', async () => {
    if (!session || busy || !active()) { lastError = 'Start playing before sending a ping.'; refresh(); return; }
    try { await api('tick', payload()); absorb(await api('ping', session)); }
    catch (e) { lastError = e.message; }
    refresh();
  });
  async function activate() {
    if (!active() || busy) return;
    const nearby = sites.filter(s => distance(s) <= 65).sort((a,b) => distance(a)-distance(b))[0];
    if (!nearby) { toast('No waylight nearby. Open the survey journal with O.', '#b9c6df'); return; }
    if (visited().includes(nearby.id)) { toast('This waylight is restored.', '#8fe8b4'); return; }
    if (!ready(nearby)) { toast('Complete earlier surveys first.', '#ffd58c'); return; }
    if (G.p.form !== nearby.form) { toast('Shift to ' + nearby.form + ' with Q.', '#ffd58c'); return; }
    if (session) {
      busy = true;
      try {
        await api('tick', payload());
        absorb(await api('activate', { ...session, siteId: nearby.id }));
      } catch (e) { toast(e.message, '#ff9b86'); }
      finally { busy = false; refresh(); }
      if (!shared || !shared.visited.includes(nearby.id)) return;
    } else {
      state().visited.push(nearby.id); reward(); saveGame();
    }
    toast(nearby.name + ' restored.', '#8fe8b4'); SFX.quest();
  }
  function draw() {
    if (!G || G.mode !== 'play') return;
    const list = visited();
    ctx.save();
    for (const s of sites) {
      const x = center(s.x) - G.cam.x, y = center(s.y) - G.cam.y;
      if (x < -50 || y < -50 || x > VIEW_W+50 || y > VIEW_H+50) continue;
      const done = list.includes(s.id);
      ctx.strokeStyle = done ? '#8fe8b4' : s.form === 'sol' ? '#ffbf65' : '#8fe8dc';
      ctx.fillStyle = done ? '#315c49' : '#282336';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x,y-17); ctx.lineTo(x+10,y); ctx.lineTo(x,y+12); ctx.lineTo(x-10,y); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (distance(s) < 100) {
        ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6';
        ctx.fillText(s.name + (done ? ' ✓' : ' · B'), x, y-23);
      }
    }
    if (shared) {
      for (const p of shared.players) {
        const x = p.x - G.cam.x, y = p.y - G.cam.y;
        const color = p.form === 'sol' ? '#ffb347' : '#8fe8dc';
        ctx.fillStyle = '#11182788'; ctx.beginPath(); ctx.ellipse(x,y+8,13,5,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#252337'; ctx.fillRect(x-7,y+2,5,9); ctx.fillRect(x+2,y+2,5,9);
        ctx.fillStyle = p.form === 'sol' ? '#a45d35' : '#486e9a';
        ctx.beginPath(); ctx.moveTo(x,y-13); ctx.lineTo(x+11,y+6); ctx.lineTo(x-11,y+6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = color; ctx.fillRect(x-8,y-8,16,3);
        ctx.fillStyle = '#dfba94'; ctx.fillRect(x-6,y-19,12,11);
        ctx.fillStyle = color; ctx.fillRect(x-7,y-21,14,4);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
        ctx.fillText(p.name,x,y-27);
      }
      for (const p of shared.pings) {
        ctx.strokeStyle = '#ffe090'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x-G.cam.x,p.y-G.cam.y,22+Math.sin(G.time*8)*5,0,Math.PI*2); ctx.stroke();
      }
    }
    ctx.restore();
  }
  window.AethelExpeditions = { open, draw, activate };
  setInterval(poll, 500);
})();
