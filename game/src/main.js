// main.js — TIDELEDGER II: The Ember Shoals at First Light.
// You keep a lantern boat on three waters. Read the rings, the weather,
// the tide and the moon; cast to a hot spot; strike on the bite; then
// land the fish by reading its behaviour, not by mashing. Sell at the
// dock, fill the almanac, and earn 2,500c to relight the great lantern.
//
// This file is the conductor: state machine + frame loop. Rules live in
// world-state / fish-fight, art in render-*, panels in hud-panels.

import { makeRng, clamp } from './rng.js';
import { BAITS, DEPTHS, ZONES, speciesById } from './species-data.js';
import {
  newCampaign, rollCatch, biteDelay, bankCatch, sellCreel,
  buyUpgrade, advanceDay, hotnessAt, SAVE_KEY,
} from './world-state.js';
import { startFight, stepFight, tensionShare, surgeWarning } from './fish-fight.js';
import { drawScene, W, H, SURFACE_Y, BAND_Y } from './render-scene.js';
import {
  drawTitle, drawStatusBar, drawChips, drawPrompt, drawBanner,
  drawTension, drawPower, drawBiteMark, drawTrophyCard, drawLedger, drawShop,
} from './hud-panels.js';
import { bindInput } from './input-controls.js';
import { ensureAudio, sfx } from './audio-synth.js';
import { applyShot } from './shot-staging.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const rng = makeRng(seed ^ 0x5eed);

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const G = {
  seed,
  state: newCampaign(seed),
  phase: 'aim', // aim | charging | casting | waiting | bite | fight | landed
  t: 0,
  frozen: false,
  panel: null, // null | 'ledger' | 'shop'
  shopSel: 0,
  aimX: 846,
  power: null,
  powerDir: 1,
  bobber: null,
  lineTo: null,
  lureY: null,
  taut: false,
  rodBend: 0,
  heroFish: null,
  splash: null,
  swimmers: [],
  biteMark: null,
  tension: null,
  banner: null,
  bannerLeft: 0,
  trophyCard: null,
  prompt: null,
  // live-play scratch
  castAnim: null,
  waitLeft: 0,
  biteLeft: 0,
  biteWindow: 0,
  hooked: null,
  fight: null,
  landedLeft: 0,
  holding: false,
  reelTickAt: 0,
  muted: false,
};

function save() {
  if (G.frozen) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(G.state));
  } catch { /* private mode: play on without a save */ }
}

function load() {
  if (params.has('shot')) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) G.state = { ...newCampaign(seed), ...JSON.parse(raw) };
  } catch { /* a corrupt save should never sink the boat */ }
}

/** Ambient fish cruising their depth bands in the current zone. */
function refreshSwimmers() {
  const zoneSpecies = ['glass-minnow', 'dawn-dace', 'sun-perch', 'reef-bass', 'cinder-trout', 'ember-koi',
    'mangrove-snapper', 'needle-gar', 'spotted-puffer', 'channel-catfish', 'ribbon-eel', 'mangrove-pike',
    'lanternfish', 'ghost-eel', 'comet-trout', 'moon-ray', 'abyss-sturgeon', 'lantern-leviathan']
    .map(speciesById)
    .filter((s) => s.zone === G.state.zoneId);
  G.swimmers = zoneSpecies.slice(0, 5).map((species, i) => ({
    speciesId: species.id,
    x: 560 + ((i * 173) % 620),
    y: BAND_Y[species.depth] + (i % 2) * 14 - 7,
    len: 92 + (i % 3) * 26,
    flip: i % 2 === 1,
    speed: (i % 2 === 1 ? -1 : 1) * (14 + i * 4),
    label: null,
  }));
}

function setBanner(title, subtitle, seconds = 3.2) {
  G.banner = { title, subtitle };
  G.bannerLeft = seconds;
}

function baitName() {
  return BAITS.find((b) => b.id === G.state.baitId).name;
}

function promptForPhase() {
  const s = G.state;
  switch (G.phase) {
    case 'aim':
      return s.castsLeft <= 0
        ? 'Out of casts — [N] sleep, sell, and start a new day'
        : '←→ aim at the rings · hold SPACE to charge the cast';
    case 'charging': return 'Release in the gold band to land on the hot spot!';
    case 'casting': return '…';
    case 'waiting': return `${s.weather.note} — watch the bobber…`;
    case 'bite': return 'STRIKE! [SPACE]';
    case 'fight': return 'Hold SPACE to reel · release to ease the line';
    case 'landed': return 'In the creel! [L] ledger · [P] sell at the dock';
    default: return null;
  }
}

// ------------------------------------------------------------------- verbs

function holdStart() {
  ensureAudio();
  if (G.frozen || G.panel) return;
  G.holding = true;
  if (G.phase === 'aim' && G.state.castsLeft > 0) {
    G.phase = 'charging';
    G.power = 0;
    G.powerDir = 1;
  } else if (G.phase === 'bite') {
    strike();
  }
}

function holdEnd() {
  G.holding = false;
  if (G.frozen || G.panel) return;
  if (G.phase === 'charging') releaseCast();
}

function releaseCast() {
  const s = G.state;
  const drift = s.weather.castDrift * (0.6 + rng() * 0.8);
  const landingX = clamp(460 + G.power * 780 + drift, 440, 1246);
  G.power = null;
  s.castsLeft -= 1;
  s.castsToday += 1;
  G.phase = 'casting';
  G.castAnim = { fromX: 372, fromY: 238, toX: landingX, t: 0 };
  sfx.cast();
  save();
}

function landCast(landingX) {
  const s = G.state;
  G.bobber = { x: landingX, y: SURFACE_Y - 2, dip: 0 };
  G.lineTo = { x: landingX, y: SURFACE_Y - 14 };
  G.lureY = BAND_Y[s.depth];
  G.phase = 'waiting';
  G.waitLeft = biteDelay(rng, s, landingX);
  G.hooked = rollCatch(rng, s, landingX);
  const hot = hotnessAt(s, landingX);
  if (hot > 0.55) s.message = 'Right on the rings — something is coming.';
  sfx.plop();
}

function strike() {
  const perfect = G.biteLeft > G.biteWindow - 0.35;
  G.biteMark = null;
  G.phase = 'fight';
  G.fight = startFight(rng, G.hooked.species, G.hooked.kg, G.state.gear);
  G.fight.perfectHook = perfect;
  G.splash = { x: G.bobber.x, y: SURFACE_Y, strength: 0.8, t: 0 };
  sfx.strike();
  sfx.splash();
}

function endFight(outcome) {
  const s = G.state;
  const { species, kg } = G.hooked;
  G.tension = null;
  G.bobber = null;
  G.lureY = null;
  if (outcome === 'landed') {
    const payout = bankCatch(s, species, kg, G.fight.perfectHook);
    G.phase = 'landed';
    G.landedLeft = 3.4;
    G.heroFish = { speciesId: species.id, x: 760, y: 300, len: 300 + kg * 26, angle: -2.72 };
    G.lineTo = {
      x: 760 + Math.cos(-2.72) * (150 + kg * 13),
      y: 300 + Math.sin(-2.72) * (150 + kg * 13),
    };
    G.taut = true;
    G.splash = { x: 900, y: SURFACE_Y, strength: 1, t: 0 };
    G.trophyCard = { species, kg, value: payout.value, comboBonus: payout.comboBonus };
    if (payout.trophy) {
      setBanner(`TROPHY ${species.name} ${kg.toFixed(2)}kg`,
        `+${payout.value}c in the creel${payout.contractBonus ? ` · contract +${payout.contractBonus}c` : ''}`);
      sfx.trophy();
    } else {
      setBanner(`${species.name} ${kg.toFixed(2)}kg`, `+${payout.value}c in the creel`, 2.2);
      sfx.coin();
    }
    if (s.won) setBanner('THE GREAT LANTERN IS LIT!', '2,500c earned — the shoals glow again. Keep fishing!', 6);
  } else {
    G.phase = 'aim';
    G.lineTo = null;
    G.taut = false;
    s.combo = 0;
    setBanner(
      outcome === 'snapped' ? 'THE LINE SNAPPED!' : 'IT SLIPPED THE HOOK…',
      outcome === 'snapped'
        ? 'Ease off during a surge — watch the tell.'
        : 'Too much slack. Keep gentle tension on.',
      2.6,
    );
    if (outcome === 'snapped') sfx.snap();
    sfx.splash();
  }
  G.fight = null;
  save();
}

function endDay() {
  if (G.frozen) return;
  const sold = advanceDay(G.state, rng);
  G.phase = 'aim';
  G.panel = null;
  G.bobber = null;
  G.lineTo = null;
  G.trophyCard = null;
  refreshSwimmers();
  setBanner(
    `DAY ${G.state.day} — ${G.state.weather.icon} ${G.state.weather.name}`,
    `Sold ${sold.total}c at the dock · ${G.state.weather.note}`,
    4,
  );
  sfx.dayBreak();
  save();
}

// ------------------------------------------------------------------ update

function update(dt) {
  const s = G.state;
  G.t += dt;
  for (const spot of s.hotSpots) {
    spot.x += spot.drift * dt;
    if (spot.x < 500 || spot.x > 1200) spot.drift *= -1;
  }
  for (const swimmer of G.swimmers) {
    swimmer.x += (swimmer.speed || 0) * dt;
    if (swimmer.x > 1300) { swimmer.x = 430; swimmer.flip = false; swimmer.speed = Math.abs(swimmer.speed); }
    if (swimmer.x < 400) { swimmer.x = 1260; swimmer.flip = true; swimmer.speed = -Math.abs(swimmer.speed); }
  }
  if (G.bannerLeft > 0) {
    G.bannerLeft -= dt;
    if (G.bannerLeft <= 0) G.banner = null;
  }
  if (G.splash) {
    G.splash.t += dt;
    if (G.splash.t > 0.9) G.splash = null;
  }

  const aimDir = input.aimDirection();
  if (G.phase === 'aim' && aimDir !== 0) {
    G.aimX = clamp(G.aimX + aimDir * 340 * dt, 470, 1230);
  }

  switch (G.phase) {
    case 'charging': {
      G.power += G.powerDir * dt / 1.15;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    }
    case 'casting': {
      const anim = G.castAnim;
      anim.t += dt / 0.72;
      const t = Math.min(1, anim.t);
      const x = anim.fromX + (anim.toX - anim.fromX) * t;
      const y = anim.fromY + (SURFACE_Y - anim.fromY) * t - Math.sin(t * Math.PI) * 150;
      G.lineTo = { x, y };
      if (anim.t >= 1) landCast(anim.toX);
      break;
    }
    case 'waiting': {
      G.bobber.dip = Math.sin(G.t * 2.4) * 2.5;
      G.waitLeft -= dt;
      if (G.waitLeft <= 0) {
        G.phase = 'bite';
        G.biteWindow = 0.9;
        G.biteLeft = G.biteWindow;
        G.bobber.dip = 8;
        G.biteMark = { x: G.bobber.x, y: SURFACE_Y - 92 };
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      G.biteLeft -= dt;
      if (G.biteLeft <= 0) {
        G.biteMark = null;
        G.bobber = null;
        G.lureY = null;
        G.lineTo = null;
        G.phase = 'aim';
        s.combo = 0;
        setBanner('TOO SLOW…', 'Strike the instant the ! appears — early is a perfect hook.', 2.2);
        save();
      }
      break;
    }
    case 'fight': {
      const outcome = stepFight(G.fight, G.holding, dt);
      const fight = G.fight;
      const share = tensionShare(fight);
      G.tension = {
        share,
        behaviour: fight.behaviour,
        warning: surgeWarning(fight),
        surging: fight.phase === 'surge',
      };
      G.rodBend = share;
      G.taut = true;
      const fishX = clamp(430 + fight.distance * 17, 470, 1210);
      const fishY = BAND_Y[fight.species.depth] + Math.sin(G.t * 3) * 10
        - (fight.phase === 'surge' ? 26 : 0);
      G.fightFish = {
        speciesId: fight.species.id, x: fishX, y: fishY,
        len: 150 + fight.kg * 22, flip: true,
        label: `${fight.species.name} ${fight.kg.toFixed(2)}kg`,
      };
      G.lineTo = { x: fishX - (75 + fight.kg * 11), y: fishY - 6 };
      if (G.holding && G.t > G.reelTickAt) {
        G.reelTickAt = G.t + 0.09;
        sfx.reelTick();
      }
      if (outcome) endFight(outcome);
      break;
    }
    case 'landed': {
      G.landedLeft -= dt;
      if (G.heroFish) G.heroFish.y = 300 + Math.sin(G.t * 2.2) * 12;
      if (G.landedLeft <= 0) {
        G.heroFish = null;
        G.trophyCard = null;
        G.lineTo = null;
        G.taut = false;
        G.rodBend = 0;
        G.phase = 'aim';
        if (s.castsLeft <= 0) endDay();
      }
      break;
    }
    default:
      break;
  }
  if (G.phase !== 'fight') {
    G.fightFish = null;
    if (G.phase !== 'landed') G.rodBend = Math.max(0, G.rodBend - dt * 2);
  }
}

// ------------------------------------------------------------------ render

function render() {
  const s = G.state;
  const view = {
    t: G.t,
    swimmers: G.fightFish ? [...G.swimmers, G.fightFish] : G.swimmers,
    lineTo: G.lineTo,
    bobber: G.bobber,
    lureY: G.lureY,
    taut: G.taut,
    rodBend: G.rodBend,
    heroFish: G.heroFish,
    splash: G.splash,
  };
  drawScene(ctx, s, view);

  // Aim marker on the water while choosing a cast.
  if (!G.frozen && G.phase === 'aim' && !G.panel) {
    ctx.strokeStyle = 'rgba(255,216,74,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(G.aimX, SURFACE_Y + 5, 34, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.aimX, SURFACE_Y - 34);
    ctx.lineTo(G.aimX, SURFACE_Y - 12);
    ctx.stroke();
  }

  drawTitle(ctx, 'The Ember Shoals at First Light');
  drawStatusBar(ctx, s);
  if (G.tension) {
    drawTension(ctx, G.tension.share, G.tension.behaviour, G.tension.warning, G.tension.surging);
  }
  if (G.power !== null && G.phase === 'charging') {
    drawPower(ctx, G.power, clamp((G.aimX - 460) / 780, 0.04, 1));
  }
  if (G.banner) drawBanner(ctx, G.banner.title, G.banner.subtitle, G.bannerY || 128);
  if (G.trophyCard) {
    drawTrophyCard(ctx, G.trophyCard.species, G.trophyCard.kg, G.trophyCard.value, G.trophyCard.comboBonus);
  }
  if (G.biteMark) drawBiteMark(ctx, G.biteMark.x, G.biteMark.y, G.t);
  drawPrompt(ctx, G.frozen ? G.prompt : (G.panel ? null : promptForPhase()));
  drawChips(ctx, s, baitName());
  if (G.panel === 'ledger') drawLedger(ctx, s);
  if (G.panel === 'shop') drawShop(ctx, s, G.shopSel);
}

// ------------------------------------------------------------------- input

const input = bindInput({
  holdStart,
  holdEnd,
  cycleBait() {
    if (G.frozen || G.panel || G.phase !== 'aim') return;
    const at = BAITS.findIndex((b) => b.id === G.state.baitId);
    G.state.baitId = BAITS[(at + 1) % BAITS.length].id;
    save();
  },
  depthUp() { shiftDepth(-1); },
  depthDown() { shiftDepth(1); },
  zone0() { setZone(0); },
  zone1() { setZone(1); },
  zone2() { setZone(2); },
  toggleLedger() {
    if (G.frozen) return;
    G.panel = G.panel === 'ledger' ? null : 'ledger';
  },
  toggleShop() {
    if (G.frozen) return;
    G.panel = G.panel === 'shop' ? null : 'shop';
  },
  closePanels() { G.panel = null; },
  sellCreel() {
    if (G.frozen || G.panel !== 'shop') return;
    const sold = sellCreel(G.state);
    if (sold.total > 0) {
      setBanner(`SOLD FOR ${sold.total}c`, sold.contractCoins ? `contracts paid +${sold.contractCoins}c` : 'the dockmaster nods approvingly', 2.6);
      sfx.coin();
    }
    save();
  },
  endDay() { if (!G.panel) endDay(); },
  toggleMute() { G.muted = !G.muted; },
  menuUp() { if (G.panel === 'shop') G.shopSel = (G.shopSel + 3) % 4; },
  menuDown() { if (G.panel === 'shop') G.shopSel = (G.shopSel + 1) % 4; },
  confirm() {
    if (G.frozen || G.panel !== 'shop') return;
    const ids = ['rod', 'line', 'lure', 'boat'];
    if (buyUpgrade(G.state, ids[G.shopSel])) {
      sfx.coin();
      save();
    }
  },
  aimLeft() {},
  aimRight() {},
});

function shiftDepth(dir) {
  if (G.frozen || G.panel || G.phase !== 'aim') return;
  const at = DEPTHS.indexOf(G.state.depth);
  G.state.depth = DEPTHS[clamp(at + dir, 0, DEPTHS.length - 1)];
  save();
}

function setZone(index) {
  if (G.frozen || G.panel || G.phase !== 'aim') return;
  G.state.zoneId = ZONES[index].id;
  refreshSwimmers();
  save();
}

// -------------------------------------------------------------------- boot

load();
refreshSwimmers();
const shot = params.get('shot');
if (shot) applyShot(G, shot);
else if (G.state.caughtTotal === 0 && G.state.day === 1) {
  setBanner('TIDELEDGER II', 'Earn 2,500c to relight the great lantern', 4.5);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.frozen && !G.panel) update(dt);
  else if (!G.frozen && G.panel) G.t += dt * 0.25; // water idles behind panels
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
