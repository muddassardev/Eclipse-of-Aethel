const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const jsDir = path.join(root, 'js');

test('every game script parses independently', () => {
  const files = fs.readdirSync(jsDir).filter(name => name.endsWith('.js'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', path.join(jsDir, file)], { encoding: 'utf8' });
    assert.equal(result.status, 0, file + ': ' + result.stderr);
  }
});

// The map builder receives fixture locations until the complete game data is loaded.
function makeWorld() {
  const context = vm.createContext({
    SPAWNS: [], NPCS: [], CHESTS: [], CRYSTALS: [], BRAZIERS: [],
    PEDESTAL: { x: 66, y: 24 }
  });
  const source = fs.readFileSync(path.join(jsDir, 'world.js'), 'utf8');
  vm.runInContext(source, context, { filename: 'world.js' });
  return vm.runInContext('buildMap(); ({ map, width: MAP_W, height: MAP_H })', context);
}

test('world has the expected dimensions and border', () => {
  const { map, width, height } = makeWorld();
  assert.equal(map.length, height);
  for (const row of map) assert.equal(row.length, width);
  assert.equal(map[0][0], 'T');
  assert.equal(map[height - 1][width - 1], 'T');
});

test('form barriers and major gates survive map generation', () => {
  const { map } = makeWorld();
  const landmarks = [
    [38, 55, 'n'], [52, 24, 'n'], [72, 60, 'n'],
    [56, 32, 'C'], [76, 52, 'C'], [88, 58, 'R'],
    [66, 52, 'D'], [88, 52, 'D'], [96, 34, 'G']
  ];
  for (const [x, y, tile] of landmarks) assert.equal(map[y][x], tile, 'tile ' + x + ',' + y);
  for (let x = 57; x <= 63; x++) assert.equal(map[16][x], 'b');
});

test('world generation is deterministic', () => {
  const first = makeWorld();
  const second = makeWorld();
  assert.equal(JSON.stringify(first.map), JSON.stringify(second.map));
});

