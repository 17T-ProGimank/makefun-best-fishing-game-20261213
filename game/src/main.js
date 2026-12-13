// Browser shell: canvas sizing, fixed-step loop, save/load, sound cues, status line.
// All rules live in world.js; all painting in render.js + hud.js.
import { createGame, update, serialize, restore, say, DAY_SECONDS, DAY_CASTS, makeContracts } from './world.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';
import { speciesById } from './data.js';
import { ensureAudio, setMuted, playCue, reelClick, startAmbient } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const SAVE_KEY = 'tideledger-save-v1';

const g = createGame(seed);
if (shot) {
  applyShot(g, shot);
} else {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved && restore(g, saved)) say(g, `Welcome back, angler. Day ${g.day}, ${g.coins}c in the purse.`, 4);
  } catch { /* private mode: play unsaved */ }
}

function save() {
  if (shot) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(g))); } catch { /* ignore */ }
}

const input = createInput(g, canvas, {
  audio() { ensureAudio(g.muted); startAmbient(); },
  mute(m) { setMuted(m); },
  save,
  restartDay() {
    g.daylight = DAY_SECONDS; g.castsLeft = DAY_CASTS;
    g.todayCount = 0; g.todayValue = 0; g.phase = 'aim'; g.panel = null;
    g.bobber = null; g.fight = null; g.shadows = [];
    g.contracts = makeContracts(g);
    say(g, `Day ${g.day} restarted — fresh daylight, fresh contracts.`, 3.4);
    save();
  },
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let lastStatus = '';
function announce() {
  const s = `${g.phase} day ${g.day} coins ${g.coins} caught today ${g.todayCount} creel ${g.creelValue}c`;
  if (s !== lastStatus) { lastStatus = s; if (statusEl) statusEl.textContent = s; }
}

let reelClock = 0;
function drainEvents(dt) {
  for (const ev of g.events) {
    playCue(ev.type);
    if (ev.type === 'caught' || ev.type === 'sell' || ev.type === 'buy' || ev.type === 'contract') save();
  }
  g.events = [];
  if (g.phase === 'fight' && input.poll().hold) {
    reelClock += dt;
    if (reelClock > 0.09) { reelClock = 0; reelClick(); }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  if (!shot) {
    const state = input.poll();
    // Fixed substeps keep the fight simulation stable on slow frames.
    let remaining = dt;
    while (remaining > 0) {
      const step = Math.min(remaining, 1 / 120);
      update(g, step, state);
      remaining -= step;
    }
    drainEvents(dt);
  }
  // Letterbox the 1280×720 stage into whatever window we get.
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05090f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - 1280 * scale) / 2, (canvas.height - 720 * scale) / 2);
  drawScene(ctx, g, speciesById);
  drawHud(ctx, g);
  announce();
  requestAnimationFrame(frame);
}
frame.last = performance.now();
requestAnimationFrame(frame);

// Exposed for debugging / automated checks; not used by gameplay.
window.__tideledger = g;
