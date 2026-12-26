const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createPartyStore } = require('../server/party.js');
const { sites, chapters } = require('../js/expedition-data.js');

function at(site) {
  return { x: site.x * 32 + 16, y: site.y * 32 + 16, form: site.form };
}
test('party shares survey progress and validates form and proximity', () => {
  const store = createPartyStore();
  const a = store.join('test123', 'Ash'), b = store.join('TEST123', 'River');
  store.tick(a.code, a.id, at(sites[0]));
  store.tick(b.code, b.id, at(sites[1]));
  assert.equal(store.tick(a.code, a.id, at(sites[0])).players[0].name, 'River');
  assert.throws(() => store.activate(a.code, a.id, sites[1].id));
  store.activate(a.code, a.id, sites[0].id);
  assert.deepEqual(store.tick(b.code, b.id, at(sites[1])).visited, [sites[0].id]);
  store.tick(b.code, b.id, { ...at(sites[1]), form: 'sol' });
  assert.throws(() => store.activate(b.code, b.id, sites[1].id));
  store.tick(b.code, b.id, at(sites[1]));
  store.activate(b.code, b.id, sites[1].id);
});
test('chapters unlock in order and support full cooperative completion', () => {
  const store = createPartyStore(), p = store.join('survey', 'Ash');
  store.tick(p.code, p.id, at(sites[4]));
  assert.throws(() => store.activate(p.code, p.id, sites[4].id));
  let snap;
  for (const s of sites) {
    store.tick(p.code, p.id, at(s));
    snap = store.activate(p.code, p.id, s.id);
  }
  assert.equal(snap.visited.length, sites.length);
  assert.equal(chapters.length, 4);
});
test('rooms cap at eight, isolate progress and expire inactive travelers', () => {
  let time = 0;
  const store = createPartyStore(() => time);
  const players = Array.from({length: 8}, (_, i) => store.join('party', 'P' + i));
  assert.throws(() => store.join('party', 'Ninth'));
  const other = store.join('other', 'Else');
  store.tick(players[0].code, players[0].id, at(sites[0]));
  store.activate(players[0].code, players[0].id, sites[0].id);
  assert.deepEqual(store.tick(other.code, other.id, null).visited, []);
  time = 15001;
  assert.throws(() => store.tick(players[0].code, players[0].id, null));
});
test('location pings expire and have a cooldown', () => {
  let time = 0;
  const store = createPartyStore(() => time), a = store.join('ping', 'Ash'), b = store.join('ping', 'B');
  store.tick(a.code, a.id, at(sites[0]));
  assert.equal(store.ping(a.code, a.id).pings.length, 1);
  assert.throws(() => store.ping(a.code, a.id));
  assert.equal(store.tick(b.code, b.id, null).pings.length, 1);
  time = 4001;
  assert.equal(store.tick(b.code, b.id, null).pings.length, 0);
});
test('waylights are on traversable terrain', () => {
  const ctx = vm.createContext({});
  for (const f of ['world.js', 'data.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
  }
  const map = vm.runInContext('buildMap(); map', ctx);
  for (const s of sites) {
    assert.ok(!'T#w^FCRDG'.includes(map[s.y][s.x]), s.name + ' is on a blocked tile');
    if ('~bn'.includes(map[s.y][s.x])) assert.equal(s.form, 'luna', s.name);
  }
});

