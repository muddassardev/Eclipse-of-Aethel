const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

test('two browsers can join a hosted room and share a waylight', async () => {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT:'0', HOST:'127.0.0.1' }, stdio:['ignore','pipe','pipe']
  });
  try {
    const base = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Server startup timed out')), 10000);
      child.once('error', e => { clearTimeout(timer); reject(e); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: '+code)); });
      child.stdout.on('data', chunk => {
        const match = String(chunk).match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) { clearTimeout(timer); resolve('http://127.0.0.1:'+match[1]); }
      });
    });
    const post = async (route, body) => {
      const res = await fetch(base+'/api/party/'+route, { method:'POST',
        headers:{'content-type':'application/json'}, body:JSON.stringify(body) });
      assert.equal(res.status, 200);
      return res.json();
    };
    assert.equal((await fetch(base)).status, 200);
    const a = await post('join', {code:'room123', name:'Ash'});
    const b = await post('join', {code:'room123', name:'River'});
    await post('tick', {...a, state:{x:25*32+16,y:49*32+16,form:'sol'}});
    await post('activate', {...a,siteId:'0-0'});
    const view = await post('tick', {...b, state:{x:39*32+16,y:49*32+16,form:'luna'}});
    assert.deepEqual(view.visited, ['0-0']);
    assert.equal(view.players[0].name, 'Ash');
    await post('leave', a); await post('leave', b);
  } finally { child.kill(); }
});

