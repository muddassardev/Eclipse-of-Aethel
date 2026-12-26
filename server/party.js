const { randomUUID } = require('node:crypto');
const { sites, chapters } = require('../js/expedition-data.js');

function createPartyStore(now = Date.now) {
  const rooms = new Map();
  const ttl = 15000;
  function prune() {
    for (const [code, room] of rooms) {
      for (const [id, p] of room.players) if (now() - p.seen > ttl) room.players.delete(id);
      if (!room.players.size) rooms.delete(code);
    }
  }
  function join(code, name) {
    prune();
    code = String(code || '').trim().toUpperCase();
    name = String(name || '').trim().slice(0, 20);
    if (!/^[A-Z0-9]{3,12}$/.test(code) || !name) throw new Error('Enter a name and a 3–12 character room code.');
    if (!rooms.has(code)) rooms.set(code, { players: new Map(), visited: new Set(), pings: [] });
    const room = rooms.get(code);
    if (room.players.size >= 8) throw new Error('This room has eight players.');
    const id = randomUUID();
    room.players.set(id, { id, name, x: 0, y: 0, form: 'sol', active: false, seen: now() });
    return { id, code };
  }
  function find(code, id) {
    prune();
    const room = rooms.get(code);
    const player = room && room.players.get(id);
    if (!player) throw new Error('Session expired. Join the room again.');
    return { room, player };
  }
  function snapshot(room, id) {
    return {
      players: [...room.players.values()].filter(p => p.id !== id && p.active)
        .map(({ id, name, x, y, form }) => ({ id, name, x, y, form })),
      visited: [...room.visited],
      pings: room.pings.filter(p => now() - p.time < 4000).map(({ x, y }) => ({ x, y }))
    };
  }
  function tick(code, id, state) {
    const { room, player } = find(code, id);
    player.seen = now();
    if (state && Number.isFinite(state.x) && Number.isFinite(state.y) &&
        state.x >= 0 && state.x < 3840 && state.y >= 0 && state.y < 2880 &&
        ['sol', 'luna'].includes(state.form)) {
      Object.assign(player, { x: state.x, y: state.y, form: state.form, active: true });
    } else player.active = false;
    return snapshot(room, id);
  }
  function activate(code, id, siteId) {
    const { room, player } = find(code, id);
    const site = sites.find(s => s.id === siteId);
    if (!site || !player.active || player.form !== site.form ||
        Math.hypot(player.x - (site.x * 32 + 16), player.y - (site.y * 32 + 16)) > 65)
      throw new Error('Move close to the waylight in the required form.');
    if (sites.some(s => s.chapter < site.chapter && !room.visited.has(s.id)))
      throw new Error('Finish the earlier survey first.');
    room.visited.add(site.id);
    return snapshot(room, id);
  }
  function ping(code, id) {
    const { room, player } = find(code, id);
    if (!player.active || now() - (player.lastPing ?? -Infinity) < 3000) throw new Error('Ping is on cooldown.');
    player.lastPing = now();
    room.pings = room.pings.filter(p => now() - p.time < 4000);
    room.pings.push({ x: player.x, y: player.y, time: now() });
    return snapshot(room, id);
  }
  function leave(code, id) {
    const { room } = find(code, id);
    room.players.delete(id);
    if (!room.players.size) rooms.delete(code);
  }
  return { join, tick, activate, ping, leave };
}

function attachPartyRoutes(app, express) {
  const store = createPartyStore();
  app.use('/api/party', express.json({ limit: '4kb' }));
  const route = fn => (req, res) => {
    try { res.json(fn(req.body || {})); }
    catch (e) { res.status(400).json({ error: e.message }); }
  };
  app.post('/api/party/join', route(b => store.join(b.code, b.name)));
  app.post('/api/party/tick', route(b => store.tick(b.code, b.id, b.state)));
  app.post('/api/party/activate', route(b => store.activate(b.code, b.id, b.siteId)));
  app.post('/api/party/ping', route(b => store.ping(b.code, b.id)));
  app.post('/api/party/leave', route(b => { store.leave(b.code, b.id); return { ok: true }; }));
}
module.exports = { createPartyStore, attachPartyRoutes };

