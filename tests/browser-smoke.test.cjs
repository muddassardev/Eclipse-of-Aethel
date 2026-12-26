const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('browser scripts boot in page order and render title and play frames', () => {
  const listeners = {};
  const elements = new Map();
  const context2d = new Proxy({}, { get(target, key) {
    if (!(key in target)) target[key] = key === 'measureText' ? text => ({width:String(text).length * 8}) :
      key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({addColorStop(){}}) : () => {};
    return target[key];
  }});
  function element() {
    return { open:false, style:{}, appendChild(){}, replaceChildren(){}, addEventListener(){},
      showModal(){this.open=true;}, close(){this.open=false;}, getAttribute(){return '';},
      getContext(){return context2d;}, getBoundingClientRect(){return {left:0,top:0,width:960,height:640};} };
  }
  const document = {
    body:element(), head:element(), createElement:element, querySelectorAll:() => [], querySelector:() => null,
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }
  };
  let frame;
  const sandbox = {
    document, console, Math, performance: require('node:perf_hooks').performance, setTimeout(){}, setInterval(){}, requestAnimationFrame(fn){frame=fn;},
    localStorage:{ getItem(){return null;}, setItem(){} },
    addEventListener(type, fn){ (listeners[type] ||= []).push(fn); }
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.ok(scripts.includes('js/expeditions.js'));
  for (const script of scripts) vm.runInContext(fs.readFileSync(path.join(root, script), 'utf8'), ctx, {filename:script});
  assert.equal(typeof frame, 'function');
  frame(16);
  vm.runInContext("G.mode = 'play'; update(0.016); render();", ctx);
  assert.equal(vm.runInContext('G.p.form',ctx), 'sol');
  assert.equal(vm.runInContext('typeof window.AethelTrials.tick',ctx), 'function');
  vm.runInContext("G.p.x = center(25); G.p.y = center(49); G.p.form = 'sol';",ctx);
  for (const fn of listeners.keydown) fn({key:'b', repeat:false, preventDefault(){}, stopImmediatePropagation(){}});
  assert.equal(vm.runInContext('G.expedition.visited.length',ctx), 1);
  vm.runInContext("G.expedition.visited = AethelExpeditionData.chapters[0].sites.map(s => s.id); G.p.x = center(60); G.p.y = center(49); window.AethelTrials.start();",ctx);
  assert.ok(vm.runInContext('G.enemies.filter(e => e.trialTag && e.hp > 0).length',ctx) > 0);
  vm.runInContext("for (let i=0;i<2;i++) { G.enemies.filter(e => e.trialTag).forEach(e => e.hp=0); window.AethelTrials.tick(2); }",ctx);
  assert.equal(vm.runInContext('G.expedition.trials.includes(0)',ctx), true);
});



