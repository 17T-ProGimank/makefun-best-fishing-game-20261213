// Keyboard + mouse/touch input, translated into game verbs. Discrete presses call
// world functions directly; held state is polled each frame by main.js.
import {
  startCharge, releaseCast, tryHook, setZone, sellCreel, buyUpgrade, nextDay, say,
} from './world.js';
import { buttons } from './hud.js';

export function createInput(g, canvas, hooks) {
  const state = { hold: false, steer: 0, aimX: null, keys: new Set() };

  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) / rect.width * 1280,
      y: (ev.clientY - rect.top) / rect.height * 720,
    };
  }

  function pressAction() {
    hooks.audio();
    if (g.paused || g.panel || g.phase === 'dayend') return;
    if (g.phase === 'aim') startCharge(g);
    else if (g.phase === 'wait' || g.phase === 'bite') tryHook(g);
    else if (g.phase === 'caught') { g.catchCardT = 0; }
  }

  function releaseAction() {
    if (g.phase === 'charge') releaseCast(g);
  }

  function togglePanel(name) {
    if (g.phase === 'dayend' && name !== 'shop') return;
    g.panel = g.panel === name ? null : name;
    hooks.save();
  }

  function activate(id) {
    hooks.audio();
    if (id.startsWith('zone:')) setZone(g, Number(id.slice(5)));
    else if (id.startsWith('bait:')) { g.bait = Number(id.slice(5)); hooks.save(); }
    else if (id.startsWith('panel:')) togglePanel(id.slice(6));
    else if (id.startsWith('buy:')) {
      const res = buyUpgrade(g, id.slice(4));
      if (!res.ok) say(g, res.why === 'maxed' ? 'That gear is already maxed.' : `Need ${res.cost}c — sell the creel or finish contracts.`, 2.8);
      else say(g, `Upgraded! Now Lv${res.level}.`, 2.4);
      hooks.save();
    } else if (id === 'sell') {
      const amount = sellCreel(g);
      say(g, amount ? `Sold the creel for ${amount}c.` : 'Creel is empty — go catch something.', 2.8);
      hooks.save();
    } else if (id === 'nextday') { nextDay(g); hooks.save(); }
    else if (id === 'close') {
      if (g.phase === 'dayend') { g.panel = null; say(g, 'The shop stays open — press B, or sail tomorrow from the shop.', 3); }
      else g.panel = null;
    }
  }

  canvas.addEventListener('pointermove', (ev) => { state.aimX = toGame(ev).x; });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toGame(ev);
    state.aimX = p.x;
    const hit = buttons(g).find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { activate(hit.id); return; }
    state.hold = true;
    pressAction();
  });
  window.addEventListener('pointerup', () => { state.hold = false; releaseAction(); });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown'].includes(key)) ev.preventDefault();
    if (ev.repeat) return;
    state.keys.add(key);
    hooks.audio();
    if (key === ' ' || key === 'enter') { state.hold = true; pressAction(); return; }
    if (key === 'p' || key === 'escape') {
      if (g.panel && key === 'escape') g.panel = null;
      else g.paused = !g.paused;
      return;
    }
    if (g.paused) return;
    if (key >= '1' && key <= '3') { g.bait = Number(key) - 1; hooks.save(); }
    else if (key === 'q') g.depth = Math.max(0, g.depth - 1);
    else if (key === 'e') g.depth = Math.min(2, g.depth + 1);
    else if (key === 'z') setZone(g, 0);
    else if (key === 'x') setZone(g, 1);
    else if (key === 'c') setZone(g, 2);
    else if (key === 'l') togglePanel('ledger');
    else if (key === 'b') togglePanel('shop');
    else if (key === 'h') togglePanel('help');
    else if (key === 'm') { g.muted = !g.muted; hooks.mute(g.muted); }
    else if (key === 'r') hooks.restartDay();
    else if (key === 's' && (g.panel === 'shop' || g.phase === 'dayend')) activate('sell');
    else if (key === 'n' && (g.panel === 'shop' || g.phase === 'dayend')) activate('nextday');
  });
  window.addEventListener('keyup', (ev) => {
    const key = ev.key.toLowerCase();
    state.keys.delete(key);
    if (key === ' ' || key === 'enter') { state.hold = false; releaseAction(); }
  });

  return {
    poll() {
      const left = state.keys.has('a') || state.keys.has('arrowleft');
      const right = state.keys.has('d') || state.keys.has('arrowright');
      state.steer = (right ? 1 : 0) - (left ? 1 : 0);
      return state;
    },
  };
}
