// main.js — TIDELEDGER III: The Lantern Cup. Cast from a lantern boat at
// six named spots, read the fight, fill the almanac, sell at the dock, and
// out-fish three rivals over 12 days to light the 2,500c lantern.
// This file owns the state machine; every system lives in its own module.
import { makeRng } from './rng.js';
import { BAITS, DEPTHS, speciesById, speciesInZone } from './species-data.js';
import { SPOTS, spotById, pickSpecies, biteDelaySeconds, rollWeight } from './spot-map.js';
import { freshWorld, bankCatch, sellCreel, buyUpgrade, gearEffects, endDay } from './world-state.js';
import { startFight, stepFight, currentMood, MOODS } from './fish-fight.js';
import { rodTip, lineCurve, makeSplash, stepSplash } from './line-and-rod.js';
import { VIEW, drawSkyAndWater, drawDepthBands, drawAmbientFish, drawBoatAndAngler } from './render-scene.js';
import { drawFish } from './render-fish.js';
import { drawTopBar, drawSpotStrip, drawControlsHint, drawTensionGauge, drawCatchBanner, drawStrikeCallout, drawLedger, drawShop } from './hud-panels.js';
import { bindControls } from './input-controls.js';
import { ensureAudio, toggleMute, sfx } from './audio-synth.js';
import { stagedWorld, parseShotQuery } from './shot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const { shot, seed } = parseShotQuery(location.search);
const rng = makeRng(seed * 7919 + 13);

const game = {
  world: shot ? stagedWorld() : freshWorld(rng),
  phase: 'idle', // idle | casting | waiting | bite | fight | caught | message
  time: 0, phaseTime: 0, biteIn: 0, biteWindow: 0,
  hooked: null, fight: null, banner: null, message: '',
  panel: null, photo: false, holding: false, splash: [],
  ambient: [], castFrom: null, perfectHook: false, reelClick: 0,
};
function spot() { return spotById(game.world.spotId); }
function depthY(depth) { return VIEW.waterY + { surface: 46, midwater: 142, deep: 248 }[depth]; }
function refreshAmbient() {
  const pool = speciesInZone(spot().zone);
  game.ambient = pool.slice(0, 6).map((s, i) => ({
    species: s,
    x: 620 + (i % 3) * 230 + rng() * 60,
    y: depthY(s.depth) + (rng() - 0.5) * 34,
    size: 74 + s.rarity * 9, speed: 0.14 + rng() * 0.12, phase: rng() * 6.28,
  }));
}
refreshAmbient();
function say(text) { if (statusEl) statusEl.textContent = text; }
function setPhase(phase) { game.phase = phase; game.phaseTime = 0; }

function cast() {
  ensureAudio(); sfx.cast();
  setPhase('casting'); say('Casting…');
}
function landCast() {
  sfx.plip();
  game.splash = makeSplash(rng, 884, VIEW.waterY + 6, 0.55);
  const w = game.world, fx = gearEffects(w);
  game.biteIn = biteDelaySeconds(rng, spot(), { biteMul: w.conditions.biteMul * fx.biteMul });
  setPhase('waiting'); say(`Line in at ${spot().name}. Watch the bobber.`);
}
function triggerBite() {
  const w = game.world;
  game.hooked = pickSpecies(rng, spot(), w.depth, w.bait, {});
  game.biteWindow = 1.15;
  setPhase('bite'); sfx.bite(); say('Bite! Press Space to strike.');
}
function strike() {
  const w = game.world, fx = gearEffects(w);
  const kg = rollWeight(rng, game.hooked, spot(), { trophyMul: w.conditions.trophyMul * (spot().zone === 'deep' ? fx.trophyMul : 1) });
  game.perfectHook = game.biteWindow > 0.72; // struck in the first beat
  game.fight = startFight(game.hooked, kg, fx);
  setPhase('fight'); sfx.splash();
  game.splash = makeSplash(rng, 900, VIEW.waterY + 4, 1);
  say(`Hooked a ${game.hooked.name}! Reel when it rests, ease off when it runs.`);
}
function finishFight() {
  const f = game.fight;
  if (f.done === 'landed') {
    const summary = bankCatch(game.world, f.species, f.kg, game.perfectHook && f.perfect);
    game.banner = {
      title: summary.trophy ? `TROPHY! ${f.species.name} ${f.kg.toFixed(1)}kg` : `${f.species.name} ${f.kg.toFixed(1)}kg`,
      subtitle: `+${summary.pts} cup pts · worth ${summary.value}c${summary.isNew ? ' · NEW in almanac!' : ''}${summary.combo >= 2 ? ` · combo ×${summary.combo}` : ''}`,
    };
    sfx.catch(); say(game.banner.title + ' ' + game.banner.subtitle);
  } else {
    game.world.combo = 0;
    game.banner = { title: f.done === 'snapped' ? 'Line snapped!' : 'It slipped away…',
      subtitle: f.done === 'snapped' ? 'Ease off when it runs — watch the tension' : 'The fish tired of the game first' };
    sfx.snap(); say(game.banner.title);
  }
  game.fight = null; game.hooked = null;
  setPhase('caught');
}
function update(dt) {
  game.time += dt; game.phaseTime += dt;
  game.splash = stepSplash(game.splash, dt);
  if (game.panel) return;
  switch (game.phase) {
    case 'casting': if (game.phaseTime > 0.75) landCast(); break;
    case 'waiting':
      game.biteIn -= dt;
      if (game.biteIn <= 0) triggerBite();
      break;
    case 'bite':
      game.biteWindow -= dt;
      if (game.biteWindow <= 0) {
        game.banner = { title: 'Too slow…', subtitle: 'The bobber settles. Cast again.' };
        game.hooked = null; setPhase('caught');
      }
      break;
    case 'fight': {
      const events = stepFight(game.fight, dt, { reeling: game.holding });
      if (game.holding) { game.reelClick += dt; if (game.reelClick > 0.09) { game.reelClick = 0; sfx.reel(); } }
      if (events.some(e => e.startsWith('mood:run') || e.startsWith('mood:dive')) && rng() < 0.7)
        game.splash = makeSplash(rng, fightFishPos().x, VIEW.waterY + 4, 0.8);
      if (game.fight.done) finishFight();
      break;
    }
    case 'caught': if (game.phaseTime > 3.2) { game.banner = null; setPhase('idle'); } break;
  }
}
function fightFishPos() {
  const f = game.fight;
  const frac = f ? Math.min(1, f.distance / 62) : 0.7;
  const leap = f && (currentMood(f) === 'thrash') ? Math.abs(Math.sin(game.time * 3.4)) * 74 : 0;
  return { x: 560 + frac * 430, y: VIEW.waterY + 34 - leap, leap };
}
function drawRodAndLine(hand, target, tension, swing = 0) {
  const tip = rodTip(hand, 238, tension, swing);
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hand.x - 26, hand.y + 30);
  ctx.quadraticCurveTo(hand.x + (tip.x - hand.x) * 0.55, hand.y + (tip.y - hand.y) * 0.72 - tension * 26, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c98d4e'; ctx.lineWidth = 2.4;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const gx = hand.x + (tip.x - hand.x) * t, gy = hand.y + (tip.y - hand.y) * t - tension * 26 * Math.sin(t * Math.PI);
    ctx.beginPath(); ctx.arc(gx, gy, 4.5, 0, Math.PI * 2); ctx.stroke();
  }
  const control = lineCurve(tip, target, tension, game.time);
  ctx.strokeStyle = tension > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(247,236,210,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(control.x, control.y, target.x, target.y);
  ctx.stroke();
  return tip;
}
function drawSplash() {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const d of game.splash) {
    ctx.globalAlpha = Math.max(0, 1 - d.life / d.maxLife);
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawBobber(x, y, dipped) {
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d63c2e';
  ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  const ripple = 20 + Math.sin(game.time * 3) * 5 + (dipped ? 16 : 0);
  ctx.beginPath(); ctx.ellipse(x, y + 8, ripple, ripple * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
}
function hintText() {
  if (game.panel === 'ledger') return 'L close · P dock shop · N end day';
  if (game.panel === 'shop') return 'Enter sell creel · 1–4 buy gear · P close';
  switch (game.phase) {
    case 'idle': return 'SPACE cast · ←→ spot · ↑↓ depth · B bait · L ledger · P shop · H photo';
    case 'waiting': return 'Wait for the bobber to dip…';
    case 'bite': return 'STRIKE with SPACE!';
    case 'fight': return 'HOLD space to reel · release when it RUNS or DIVES';
    default: return 'SPACE cast again · L ledger · P shop';
  }
}
function draw() {
  const w = game.world;
  drawSkyAndWater(ctx, spot().zone, game.time, w.conditions.weather.id);
  const labelled = shot === 'bite';
  if (labelled) drawDepthBands(ctx, w.depth);
  if (shot !== 'cover') drawAmbientFish(ctx, game.ambient, game.time, labelled);
  const lean = game.phase === 'fight' ? game.fight.tension : shot === 'cover' ? 0.8 : 0.15;
  const hand = drawBoatAndAngler(ctx, game.time, lean);
  if (shot === 'cover') return drawCover(hand);
  if (game.phase === 'casting') {
    const t = Math.min(1, game.phaseTime / 0.75);
    const target = { x: 480 + t * 404, y: VIEW.waterY - Math.sin(t * Math.PI) * 190 + t * 8 };
    drawRodAndLine(hand, target, 0.12, Math.sin(t * Math.PI));
    drawBobber(target.x, target.y, false);
  } else if (game.phase === 'waiting' || game.phase === 'bite') {
    const dipped = game.phase === 'bite';
    const bobY = VIEW.waterY + 8 + Math.sin(game.time * 2.4) * 3 + (dipped ? 15 : 0);
    drawRodAndLine(hand, { x: 884, y: bobY }, dipped ? 0.34 : 0.16);
    drawBobber(884, bobY, dipped);
    if (dipped) drawStrikeCallout(ctx);
  } else if (game.phase === 'fight' && game.fight) {
    const pos = fightFishPos();
    ctx.fillStyle = 'rgba(8,20,34,0.4)';
    ctx.beginPath(); ctx.ellipse(pos.x, VIEW.waterY + 52, 74, 13, 0, 0, Math.PI * 2); ctx.fill();
    drawFish(ctx, game.fight.species, pos.x, pos.y, 118 + game.fight.kg * 7,
      { dir: -1, time: game.time, angle: pos.leap > 8 ? -0.42 : 0.06 });
    drawRodAndLine(hand, { x: pos.x - 52, y: pos.y - 8 }, game.fight.tension);
    if (!game.photo) drawTensionGauge(ctx, game.fight.tension, MOODS[currentMood(game.fight)]);
  } else {
    drawRodAndLine(hand, { x: hand.x + 150, y: VIEW.waterY + 66 }, 0.08);
  }
  drawSplash();
  if (game.banner && !game.panel) drawCatchBanner(ctx, game.banner.title, game.banner.subtitle);
  if (!game.photo && !game.panel) {
    drawTopBar(ctx, w); drawSpotStrip(ctx, w);
    if (game.phase !== 'bite') drawControlsHint(ctx, hintText());
  }
  if (game.panel === 'ledger') drawLedger(ctx, w);
  if (game.panel === 'shop') drawShop(ctx, w);
  if (w.seasonOver && !game.panel) {
    drawCatchBanner(ctx, w.won ? 'The lantern is lit!' : 'Season over',
      `Cup ${w.cup.you} pts · ${w.coins}c · almanac ${Object.keys(w.almanac).length}/24`);
  }
}
// Cover tableau (photo mode): one leaping trophy, taut curved line, splash,
// reflection shadow, a single compact banner + tension gauge. Nothing else.
function drawCover(hand) {
  const w = game.world;
  const koi = speciesById('ember-koi');
  const fishX = 908, fishY = 322;
  ctx.fillStyle = 'rgba(8,20,34,0.42)';
  ctx.beginPath(); ctx.ellipse(fishX, VIEW.waterY + 54, 118, 16, 0, 0, Math.PI * 2); ctx.fill();
  // soft reflection shimmering under the leap
  ctx.save(); ctx.globalAlpha = 0.16;
  drawFish(ctx, koi, fishX, VIEW.waterY + 92, 210, { dir: -1, time: game.time, angle: 0.34, silhouette: true });
  ctx.restore();
  // ripple rings where the leap broke the surface
  ctx.save();
  for (const [rx, alpha] of [[118, 0.32], [82, 0.45], [48, 0.6]]) {
    ctx.strokeStyle = `rgba(235,248,255,${alpha})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(fishX - 24, VIEW.waterY + 12, rx, rx * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  drawFish(ctx, koi, fishX, fishY, 262, { dir: -1, time: game.time, angle: -0.4 });
  // splash droplets arcing from the exit point up to the koi's belly
  ctx.save(); ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const dx = (fishX - 96) + t * 118 + Math.sin(i * 12.9898) * 11;
    const dy = (VIEW.waterY + 8) - Math.sin(t * Math.PI * 0.72) * 52 - t * 6 + Math.cos(i * 7.233) * 9;
    ctx.globalAlpha = 0.3 + 0.55 * Math.sin(t * Math.PI);
    ctx.beginPath(); ctx.arc(dx, dy, 1.4 + Math.abs(Math.sin(i * 3.7)) * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i <= 14; i++) { // second, lower spray fan
    const t = i / 14;
    const dx = (fishX - 64) + t * 150 + Math.cos(i * 9.17) * 9;
    const dy = (VIEW.waterY + 6) - Math.sin(t * Math.PI) * 26 + Math.sin(i * 5.31) * 7;
    ctx.globalAlpha = 0.25 + 0.5 * Math.sin(t * Math.PI);
    ctx.beginPath(); ctx.arc(dx, dy, 1.3 + Math.abs(Math.cos(i * 2.9)) * 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // taut line ends exactly at the mouth/hook point: mirror drawFish's
  // transform (dir -1 flip, angle + wiggle) for the mouth local (115, 7)
  // of the 262px koi, so the line can never end in air above the fish.
  const wiggle = Math.sin(game.time * 6) * 0.06;
  const ang = -0.4 + wiggle * 0.4, mx = -115, my = 7;
  const mouth = {
    x: fishX + mx * Math.cos(ang) - my * Math.sin(ang),
    y: fishY + mx * Math.sin(ang) + my * Math.cos(ang),
  };
  drawRodAndLine(hand, mouth, 0.84);
  ctx.save(); // little hook seated in the mouth
  ctx.strokeStyle = '#2e2a33'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(mouth.x + 3, mouth.y + 5, 7, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawSplash();
  drawCatchBanner(ctx, 'TROPHY! Ember Koi 4.8kg',
    `+${w.trophyPts} Lantern Cup pts · combo ×3 · First-Light Reef`, 452, 52);
  drawTensionGauge(ctx, 0.84, 'THRASHING', VIEW.w - 372, VIEW.h - 98);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,22,38,0.8)';
  ctx.strokeText('TIDELEDGER III — The Lantern Cup', 34, VIEW.h - 34);
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('TIDELEDGER III — The Lantern Cup', 34, VIEW.h - 34);
}
const handlers = {
  press() {
    ensureAudio(); game.holding = true;
    if (game.panel || game.world.seasonOver) return;
    if (game.phase === 'idle' || game.phase === 'caught') cast();
    else if (game.phase === 'bite') strike();
  },
  release() { game.holding = false; },
  moveSpot(dir) {
    if (game.phase === 'fight') return;
    const i = SPOTS.findIndex(s => s.id === game.world.spotId);
    game.world.spotId = SPOTS[(i + dir + SPOTS.length) % SPOTS.length].id;
    refreshAmbient(); say(`Anchored at ${spot().name} — ${spot().blurb}.`);
  },
  moveDepth(dir) {
    const i = DEPTHS.indexOf(game.world.depth);
    game.world.depth = DEPTHS[Math.max(0, Math.min(2, i + dir))];
    say(`Depth: ${game.world.depth}.`);
  },
  cycleBait() {
    const i = BAITS.indexOf(game.world.bait);
    game.world.bait = BAITS[(i + 1) % BAITS.length];
    say(`Bait: ${game.world.bait}.`);
  },
  toggleLedger() { game.panel = game.panel === 'ledger' ? null : 'ledger'; },
  toggleShop() { game.panel = game.panel === 'shop' ? null : 'shop'; },
  togglePhoto() { game.photo = !game.photo; say(game.photo ? 'Photo mode: clean HUD.' : 'HUD back.'); },
  toggleMute() { say(toggleMute() ? 'Muted.' : 'Sound on.'); },
  confirm() {
    if (game.panel === 'shop') {
      const total = sellCreel(game.world);
      if (total > 0) { sfx.coin(); say(`Sold the creel for ${total}c.`); }
    }
  },
  number(n) {
    if (game.panel === 'shop' && n >= 1 && n <= 4) {
      const ids = ['rod', 'reel', 'line', 'lantern'];
      if (buyUpgrade(game.world, ids[n - 1])) { sfx.coin(); say('Upgrade bought.'); }
      return;
    }
    if (n >= 1 && n <= 6 && game.phase !== 'fight') {
      game.world.spotId = SPOTS[n - 1].id; refreshAmbient();
      say(`Anchored at ${spot().name} — ${spot().blurb}.`);
    }
  },
  endDay() {
    if (game.world.seasonOver) return;
    endDay(game.world, rng); game.panel = null; setPhase('idle');
    say(`Day ${game.world.day}. ${game.world.conditions.label}.`);
  },
};
bindControls(canvas, handlers);

if (shot) {
  game.time = 2.4;
  if (shot === 'cover') {
    game.photo = true;
    game.splash = makeSplash(makeRng(42), 908, VIEW.waterY + 6, 1.7)
      .map(d => ({ ...d, life: 0.18, x: d.x + d.vx * 0.18, y: d.y + d.vy * 0.18 }));
  } else if (shot === 'bite') {
    game.phase = 'bite';
    game.ambient = [
      { species: speciesById('ember-koi'), x: 672, y: depthY('surface'), size: 100, speed: 0, phase: 1 },
      { species: speciesById('cinder-perch'), x: 1010, y: depthY('midwater'), size: 86, speed: 0, phase: 3 },
      { species: speciesById('reef-drum'), x: 730, y: 612, size: 104, speed: 0, phase: 5 },
      { species: speciesById('spark-anchovy'), x: 1112, y: depthY('surface') - 4, size: 60, speed: 0, phase: 2 },
    ];
  } else if (shot === 'ledger') game.panel = 'ledger';
  else if (shot === 'shop') game.panel = 'shop';
  draw();
  requestAnimationFrame(() => draw());
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
