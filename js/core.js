'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   core.js : helpers, audio synth, input
   ============================================================ */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/* ---------------- helpers ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const tileOf = (px) => Math.floor(px / TILE);
const center = (t) => t * TILE + TILE / 2;
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }
function wrapText(c, text, x, y, maxW, lh) {
  const paras = String(text).split('\n');
  for (const p of paras) {
    if (p === '') { y += lh * 0.6; continue; }
    const words = p.split(' '); let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w; }
      else line = test;
    }
    if (line) { c.fillText(line, x, y); y += lh; }
  }
  return y;
}

/* ---------------- audio ---------------- */
let AC = null, muted = false;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function beep(f, dur, type, vol, slide) {
  if (muted) return; const ac = audio(); if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch (e) { /* audio unavailable */ }
}
const SFX = {
  swing: () => beep(220, 0.08, 'sawtooth', 0.04, -120),
  hit: () => beep(140, 0.1, 'square', 0.06, -60),
  hurt: () => beep(90, 0.25, 'sawtooth', 0.08, -40),
  magic: () => beep(620, 0.15, 'sine', 0.06, 240),
  swap: () => { beep(440, 0.12, 'sine', 0.06, 220); setTimeout(() => beep(660, 0.14, 'sine', 0.05, 180), 70); },
  pickup: () => beep(880, 0.09, 'square', 0.04, 160),
  gold: () => beep(1180, 0.07, 'square', 0.03, 120),
  quest: () => { beep(523, 0.12, 'sine', 0.06); setTimeout(() => beep(659, 0.12, 'sine', 0.06), 110); setTimeout(() => beep(784, 0.2, 'sine', 0.06), 220); },
  door: () => beep(70, 0.4, 'sawtooth', 0.07, 30),
  smash: () => beep(60, 0.3, 'sawtooth', 0.09, -20),
  dash: () => beep(300, 0.1, 'sine', 0.04, 300),
  denied: () => beep(160, 0.12, 'square', 0.05, -60),
  roar: () => beep(55, 0.8, 'sawtooth', 0.1, -25),
  level: () => { beep(523, 0.1, 'sine', 0.06); setTimeout(() => beep(784, 0.1, 'sine', 0.06), 90); setTimeout(() => beep(1046, 0.22, 'sine', 0.06), 180); },
  chime: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.35, 'sine', 0.05), i * 160)); }
};

/* ---------------- input ---------------- */
const keys = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!keys[k]) { keys[k] = true; onPress(k); }
  audio();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
