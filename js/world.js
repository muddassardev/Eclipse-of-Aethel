'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   world.js : constants, seeded RNG, world map builder
   ============================================================ */

const TILE = 32, MAP_W = 120, MAP_H = 90, VIEW_W = 960, VIEW_H = 640;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- tile legend ----------
   .  grass           ,  path            s  sand
   T  tree            #  stone wall      w  dungeon wall
   ^  mountain rock   ~  water (Luna walks on it, Sol cannot)
   b  spirit bridge (Luna only)          n  narrow gap (Luna only)
   C  cracked wall (Sol smashes)         R  reinforced wall (Sol + Power Strike)
   g  tall grass (cut for shards)        *  flowers
   F  fence           d  dungeon floor   D  door (managed)   G  seal gate
----------------------------------- */

const map = [];
function buildMap() {
  const rnd = mulberry32(20261226);
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) row.push('.');
    map.push(row);
  }
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) map[y][x] = c; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) ? map[y][x] : 'T';
  const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
  const hollow = (x, y, w, h, c) => {
    for (let i = x; i < x + w; i++) { set(i, y, c); set(i, y + h - 1, c); }
    for (let j = y; j < y + h; j++) { set(x, j, c); set(x + w - 1, j, c); }
  };
  const hline = (x, y, w, c) => rect(x, y, w, 1, c);
  const vline = (x, y, h, c) => rect(x, y, 1, h, c);
  const clear = (x, y, r) => {
    for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) {
      const c = get(i, j);
      if (c === 'T' || c === '^' || c === '*' || c === 'g') set(i, j, '.');
    }
  };

  // world border
  rect(0, 0, MAP_W, 2, 'T'); rect(0, MAP_H - 2, MAP_W, 2, 'T');
  rect(0, 0, 2, MAP_H, 'T'); rect(MAP_W - 2, 0, 2, MAP_H, 'T');

  // scattered flowers
  for (let y = 2; y < MAP_H - 2; y++) for (let x = 2; x < MAP_W - 2; x++)
    if (rnd() < 0.03) set(x, y, '*');

  // ---- Whisperwood forest (south-west) ----
  for (let y = 60; y <= 86; y++) for (let x = 6; x <= 44; x++)
    if (rnd() < 0.45) set(x, y, 'T');
  vline(20, 57, 24, '.');            // path south from village
  hline(16, 74, 5, '.');             // path to grove
  hline(20, 80, 15, '.');            // path to chest clearing
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++)
    if (i * i + j * j <= 10) set(16 + i, 74 + j, '.');   // Elen's grove
  clear(34, 80, 2);

  // ---- Emberfall Village ----
  hollow(8, 36, 29, 21, 'F');
  set(20, 56, ','); set(36, 46, ',');            // south & east gates
  rect(10, 38, 6, 4, '#'); rect(9, 46, 6, 4, '#');
  rect(28, 46, 6, 4, '#'); rect(28, 38, 6, 4, '#');
  rect(18, 44, 8, 4, ',');                        // plaza
  vline(20, 47, 10, ','); hline(20, 46, 17, ',');
  vline(20, 38, 7, ',');

  // ---- the well chamber (locket) ----
  hollow(38, 52, 7, 7, '#');
  rect(39, 53, 5, 5, '.');
  set(38, 55, 'n');                               // narrow gap: Luna only

  // ---- Verdant Meadow ----
  for (let y = 38; y <= 58; y++) for (let x = 38; x <= 64; x++)
    if (get(x, y) === '.' && rnd() < 0.14) set(x, y, 'g');
  hline(36, 46, 25, ',');                         // road east
  vline(60, 46, 7, ','); hline(60, 52, 7, ',');   // road to ruins gate

  // ---- Frostspine Peaks ----
  rect(44, 6, 40, 28, '^');
  vline(56, 10, 24, '.');                         // main ascent
  set(56, 32, 'C'); set(56, 33, 'C');             // cracked boulder gate (Sol)
  hline(56, 10, 23, '.');                         // north ridge corridor
  rect(60, 12, 13, 9, '~');                       // lake
  rect(64, 15, 5, 3, '.');                        // island
  hline(57, 16, 7, 'b');                          // spirit bridge to island
  vline(76, 10, 17, '.');                         // east descent
  hline(66, 26, 13, '.');                         // south shelf
  rect(64, 22, 5, 4, '.'); vline(66, 20, 3, '.'); // pedestal terrace
  hollow(48, 22, 5, 5, '^'); rect(49, 23, 3, 3, '.');
  set(52, 24, 'n');                               // narrow cleft (Luna)
  hline(53, 24, 4, '.');
  rect(77, 7, 3, 3, '.'); vline(78, 8, 3, '.');   // summit cache nook
  // road from peaks around to the castle's south gate
  hline(78, 26, 12, ','); vline(88, 26, 11, ','); hline(88, 36, 9, ',');

  // ---- Sunken Ruins (dungeon) ----
  hollow(66, 44, 37, 31, 'w');
  rect(67, 45, 35, 29, 'd');
  vline(76, 45, 29, 'w'); set(76, 52, 'C');       // cracked inner wall
  vline(88, 45, 29, 'w'); set(88, 52, 'D');       // plate door to arena
  set(88, 58, 'R');                               // reinforced shortcut (Power Strike)
  hline(67, 60, 9, 'w'); set(72, 60, 'n');        // narrow gap to treasury
  set(66, 52, 'D');                               // keyed entrance

  // ---- Demon King's Castle ----
  hollow(90, 8, 27, 27, 'w');
  rect(91, 25, 25, 9, 's');                       // courtyard
  set(96, 34, 'G');                               // seal gate
  hollow(92, 10, 23, 15, 'w');
  rect(93, 11, 21, 13, 'd');                      // throne room
  set(103, 24, 'd');                              // keep entrance

  // clear space around every spawn / npc / object so nothing is buried
  const spots = [];
  SPAWNS.forEach(s => spots.push([s.x, s.y]));
  NPCS.forEach(n => spots.push([n.x, n.y]));
  CHESTS.forEach(c => spots.push([c.x, c.y]));
  CRYSTALS.forEach(c => spots.push([c.x, c.y]));
  BRAZIERS.forEach(b => spots.push([b.x, b.y]));
  spots.push([PEDESTAL.x, PEDESTAL.y], [66, 16], [50, 24], [76, 10], [20, 48], [24, 41]);
  spots.forEach(([x, y]) => clear(x, y, 1));
  // restore special tiles that clearing must not erase
  set(38, 55, 'n'); set(52, 24, 'n'); set(72, 60, 'n');
  set(56, 32, 'C'); set(56, 33, 'C'); set(76, 52, 'C'); set(88, 58, 'R');
  hline(57, 16, 7, 'b');
  set(66, 52, 'D'); set(88, 52, 'D'); set(96, 34, 'G'); set(103, 24, 'd');
}
