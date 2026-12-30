const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname,'..');

test('static build includes its relative assets and marks solo mode', () => {
  execFileSync(process.execPath, ['scripts/build-demo.cjs'], {cwd:root});
  const dist = path.join(root,'dist');
  const html = fs.readFileSync(path.join(dist,'index.html'),'utf8');
  assert.match(html, /window\.AETHEL_STATIC_DEMO = true/);
  assert.match(html, /<body data-demo>/);
  const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|svg))"/g)].map(m => m[1]);
  assert.ok(files.length > 10);
  for (const file of files) {
    assert.ok(!file.startsWith('/'), 'Project Pages paths must be relative: '+file);
    assert.ok(fs.existsSync(path.join(dist,file)), 'Missing demo asset: '+file);
  }
  assert.ok(fs.existsSync(path.join(dist,'.nojekyll')));
});

