// Pure game state + simulation. No DOM here: the browser shell feeds it input,
// and tools/selftest.mjs drives the same code headlessly with a seeded RNG.
import { makeRng, clamp } from './rng.js';
import { ZONES, BAITS, SPECIES, RARITY, UPGRADES, TIDES, LANTERN_GOAL, speciesById, upgradeCost } from './data.js';

export const W = 1280, H = 720;
export const WATER_Y = 408;          // surface line
export const ANGLER = { x: 268, y: 398 }; // feet on the boat deck
export const DAY_SECONDS = 210;      // daylight per day
export const DAY_CASTS = 20;

export function createGame(seed = 20261213) {
  const g = {
    seed, rng: makeRng(seed), t: 0,
    phase: 'aim',           // aim|charge|fly|wait|bite|fight|caught|dayend
    panel: null,            // null|ledger|shop|help
    paused: false, muted: false, message: '', messageT: 0,
    zone: 0, bait: 0, depth: 1,
    aimX: 880, power: 0, powerDir: 1,
    bobber: null,           // {x,y,vx,vy,landed}
    shadows: [],            // approaching fish silhouettes {x,y,speciesId,sp}
    biteTimer: 0, biteWindow: 0, biteQuality: '',
    fight: null,            // {species, weight, value, x,y,dist,stamina,tension,slack,surge,surgeT,leap}
    lastCatch: null, catchCardT: 0,
    particles: [], ripples: [], floaters: [],
    day: 1, daylight: DAY_SECONDS, castsLeft: DAY_CASTS, tideIdx: 0,
    coins: 40, creelValue: 0, creelCount: 0, todayValue: 0, todayCount: 0,
    lifetime: 0, totalCaught: 0, lanternLit: false, victoryShown: false,
    upgrades: { rod: 0, line: 0, lure: 0, boat: 0 },
    ledger: {},             // speciesId -> {count, best}
    contracts: [],
    events: [],             // sound/visual cues drained by the shell
  };
  g.contracts = makeContracts(g);
  return g;
}

export function emit(g, type, data = {}) { g.events.push({ type, ...data }); }
export function say(g, text, secs = 3.2) { g.message = text; g.messageT = secs; }
export const zoneOf = (g) => ZONES[g.zone];
export const tideOf = (g) => TIDES[g.tideIdx % TIDES.length];
export const zoneUnlocked = (g, i) => g.upgrades.boat >= ZONES[i].unlockBoat;

export function makeContracts(g) {
  const rng = makeRng(g.seed * 31 + g.day * 1013);
  const zone = ZONES[Math.min(g.day - 1, 2)] && g.upgrades.boat > 0 ? ZONES[rng.int(0, g.upgrades.boat)] : ZONES[0];
  const pool = SPECIES.filter((s) => s.zones.includes(zone.id) && s.rarity <= 2);
  const sp = rng.pick(pool);
  const scale = 1 + (g.day - 1) * 0.35;
  return [
    { kind: 'species', label: `Land ${2 + (g.day > 2 ? 1 : 0)} × ${sp.name}`, need: 2 + (g.day > 2 ? 1 : 0), have: 0, reward: Math.round(sp.coins * 2.2 * scale), speciesId: sp.id, done: false },
    { kind: 'rarity', label: `Any ${g.day > 1 ? 'Rare+' : 'Uncommon+'} fish × ${g.day > 1 ? 2 : 2}`, need: 2, have: 0, reward: Math.round(70 * scale), minRarity: g.day > 1 ? 2 : 1, done: false },
    { kind: 'value', label: `Ledger ${Math.round(180 * scale)}c today`, need: Math.round(180 * scale), have: 0, reward: Math.round(60 * scale), done: false },
  ];
}

// Which species bites: zone fit, bait preference, depth, lure level and tide shape the odds.
export function pickSpecies(g) {
  const zone = zoneOf(g), bait = BAITS[g.bait];
  const lureBoost = 1 + g.upgrades.lure * 0.35;
  return g.rng.weighted(SPECIES, (s) => {
    let w = [100, 38, 9, 0.45][s.rarity];
    if (s.rarity >= 2) w *= lureBoost;
    w *= s.zones.includes(zone.id) ? 1 : 0.04;
    w *= s.bait === bait.id ? 2.0 : 0.55;
    w *= s.depth === g.depth ? 1.6 : (Math.abs(s.depth - g.depth) === 1 ? 0.8 : 0.35);
    return w;
  });
}

export function rollCatch(g, species) {
  const t = Math.pow(g.rng.next(), 1.6); // most fish modest, a few whoppers
  const weight = +(species.minW + t * (species.maxW - species.minW)).toFixed(2);
  const sizeFrac = (weight - species.minW) / Math.max(0.01, species.maxW - species.minW);
  const value = Math.max(2, Math.round(species.coins * (0.55 + sizeFrac * 1.5) * RARITY[species.rarity].mult / RARITY[species.rarity].mult * (0.8 + sizeFrac)));
  return { species, weight, value, trophy: sizeFrac > 0.85 };
}

export function startCharge(g) {
  if (g.phase !== 'aim' || g.castsLeft <= 0) return false;
  g.phase = 'charge'; g.power = 0; g.powerDir = 1;
  return true;
}

export function releaseCast(g) {
  if (g.phase !== 'charge') return false;
  const rodReach = 1 + g.upgrades.rod * 0.07;
  const targetX = clamp(ANGLER.x + 240 + g.power * 620 * rodReach, 520, 1190);
  const aimBias = clamp((g.aimX - 880) / 900, -0.18, 0.18);
  const landX = clamp(targetX * (1 + aimBias * 0.4), 500, 1205);
  g.bobber = { x: ANGLER.x + 96, y: ANGLER.y - 118, vx: (landX - (ANGLER.x + 96)) / 0.85, vy: -330 - g.power * 190, landed: false, landX };
  g.phase = 'fly'; g.castsLeft--; g.power = 0;
  emit(g, 'cast');
  return true;
}

function landBobber(g) {
  const b = g.bobber;
  b.landed = true; b.y = WATER_Y;
  g.phase = 'wait';
  const biteRate = zoneOf(g).bite * tideOf(g).bite * (1 + g.upgrades.lure * 0.12);
  g.biteTimer = g.rng.range(2.2, 6.5) / biteRate;
  g.shadows = [];
  const n = g.rng.int(2, 4);
  for (let i = 0; i < n; i++) {
    const sp = pickSpecies(g);
    g.shadows.push({ x: b.x + g.rng.range(-260, 260), y: WATER_Y + 46 + sp.depth * 62 + g.rng.range(-14, 14), speciesId: sp.id, sp: g.rng.range(26, 52), dir: 1, wob: g.rng.range(0, 6) });
  }
  splash(g, b.x, WATER_Y, 16);
  emit(g, 'splash');
  say(g, 'Bobber down. Watch for the dip — press SPACE / click on the !', 3.6);
}

export function splash(g, x, y, n = 14, color = '#dff6ff') {
  for (let i = 0; i < n; i++) {
    g.particles.push({ x, y, vx: g.rng.range(-90, 90), vy: g.rng.range(-190, -40), life: g.rng.range(0.35, 0.8), t: 0, r: g.rng.range(1.6, 3.6), color, grav: 520 });
  }
  g.ripples.push({ x, y: y + 3, r: 6, t: 0 });
}

export function tryHook(g) {
  if (g.phase === 'bite') {
    const frac = g.biteWindow / 0.85; // 1 = just dipped, 0 = about to spit it
    g.biteQuality = frac > 0.62 ? 'PERFECT HOOK' : frac > 0.3 ? 'Good hook' : 'Late hook';
    const species = pickSpecies(g);
    const rolled = rollCatch(g, species);
    const startDist = clamp((g.bobber.x - ANGLER.x) / 760, 0.35, 1);
    g.fight = {
      ...rolled, x: g.bobber.x, y: WATER_Y + 40 + species.depth * 55,
      dist: startDist, stamina: 1, tension: 0.25, slack: 0,
      surge: 0, surgeT: g.rng.range(1.2, 2.6), leap: 0, dir: 1,
      hookBonus: frac > 0.62 ? 0.22 : frac > 0.3 ? 0.08 : 0, t: 0,
    };
    g.fight.stamina = clamp(1 - g.fight.hookBonus, 0.4, 1);
    g.phase = 'fight';
    splash(g, g.fight.x, WATER_Y, 22);
    emit(g, 'hook', { quality: g.biteQuality });
    say(g, `${g.biteQuality}! Hold to reel — ease off when the line screams red.`, 3.4);
    return true;
  }
  if (g.phase === 'wait') { // struck too early: spook the shadows, keep waiting once
    g.biteTimer += 1.6;
    for (const s of g.shadows) s.x += (s.x < g.bobber.x ? -70 : 70);
    say(g, 'Too early — you spooked them. Wait for the !', 2.4);
    emit(g, 'spook');
    return false;
  }
  return false;
}

export function reelStep(g, dt, holding, steer) {
  const f = g.fight;
  if (!f) return;
  f.t += dt;
  const rodPower = 0.16 + g.upgrades.rod * 0.035;
  const lineMax = 1 + g.upgrades.line * 0.14;
  // Surge pattern: periodic runs that spike tension and pull line out.
  f.surgeT -= dt;
  if (f.surgeT <= 0) { f.surge = g.rng.range(0.7, 1.3) * f.species.strength; f.surgeT = g.rng.range(1.6, 3.4); emit(g, 'surge'); }
  f.surge = Math.max(0, f.surge - dt * 0.55);
  const pull = f.species.strength * (0.10 + f.surge * 0.22) * (0.35 + f.stamina * 0.65);
  if (holding) {
    f.dist -= rodPower * dt * (1 - f.surge * 0.45);
    f.tension += dt * (0.55 + f.species.strength * 0.75 + f.surge * 0.9) / lineMax;
    f.stamina -= dt * (0.10 + g.upgrades.rod * 0.018) * (f.surge > 0.25 ? 0.45 : 1);
    f.slack = 0;
  } else {
    f.tension -= dt * 1.5;
    f.dist += pull * dt * 0.55;
    f.stamina = Math.min(1, f.stamina + dt * 0.012);
    f.slack += dt;
  }
  f.dist += pull * dt * (holding ? 0.25 : 0);
  f.tension = clamp(f.tension, 0, 1.25);
  f.dist = clamp(f.dist, 0, 1.12);
  f.stamina = clamp(f.stamina, 0, 1);
  // Fish position follows distance + steering; leaps when surging near the surface.
  const targetX = ANGLER.x + 150 + f.dist * 700 + steer * 46;
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  f.leap = f.surge > 0.55 && f.species.depth < 2 ? Math.min(1, f.leap + dt * 3) : Math.max(0, f.leap - dt * 2.2);
  const baseY = WATER_Y + 34 + f.species.depth * 52;
  f.y = baseY - f.leap * 118 + Math.sin(f.t * 5.2) * 7;
  if (f.leap > 0.75 && g.rng.chance(dt * 6)) splash(g, f.x, WATER_Y, 8);
  if (f.tension >= 1.12) return endFight(g, 'snap');
  if (f.slack > 4.5) return endFight(g, 'escaped');
  if (f.dist >= 1.1) return endFight(g, 'escaped');
  if (f.dist <= 0.035 || (f.stamina <= 0 && f.dist < 0.3)) return endFight(g, 'caught');
}

export function endFight(g, how) {
  const f = g.fight;
  g.fight = null; g.bobber = null; g.shadows = [];
  if (how === 'caught' && f) {
    g.lastCatch = { species: f.species, weight: f.weight, value: f.value, trophy: f.trophy, quality: g.biteQuality };
    g.catchCardT = 5;
    g.creelValue += f.value; g.creelCount++; g.todayValue += f.value; g.todayCount++; g.totalCaught++;
    const rec = g.ledger[f.species.id] || { count: 0, best: 0 };
    rec.count++; rec.best = Math.max(rec.best, f.weight);
    g.ledger[f.species.id] = rec;
    updateContracts(g, f);
    splash(g, ANGLER.x + 190, WATER_Y, 26, '#ffe9a8');
    emit(g, 'caught', { species: f.species.name, value: f.value });
    say(g, `Landed a ${f.species.name} — ${f.weight} kg, worth ${f.value}c.`, 4);
    g.phase = 'caught';
  } else {
    emit(g, how);
    say(g, how === 'snap' ? 'The line snapped! Ease off during surges, or buy stronger line.' : 'It shook the hook and vanished. Keep some tension on.', 3.6);
    g.phase = 'aim';
  }
  checkDayEnd(g);
}

function updateContracts(g, f) {
  for (const c of g.contracts) {
    if (c.done) continue;
    if (c.kind === 'species' && c.speciesId === f.species.id) c.have++;
    if (c.kind === 'rarity' && f.species.rarity >= c.minRarity) c.have++;
    if (c.kind === 'value') c.have = g.todayValue;
    if (c.have >= c.need) {
      c.done = true; g.coins += c.reward; g.lifetime += c.reward;
      g.floaters.push({ x: 1010, y: 150, text: `Contract +${c.reward}c`, t: 0, color: '#ffd166' });
      emit(g, 'contract', { reward: c.reward });
    }
  }
  checkLantern(g);
}

export function checkLantern(g) {
  if (!g.lanternLit && g.lifetime >= LANTERN_GOAL) {
    g.lanternLit = true;
    emit(g, 'victory');
    say(g, 'The harbor lantern burns again — you are the Tidekeeper. Keep fishing!', 6);
  }
}

export function sellCreel(g) {
  if (g.creelValue <= 0) return 0;
  const amount = g.creelValue;
  g.coins += amount; g.lifetime += amount;
  g.creelValue = 0; g.creelCount = 0;
  emit(g, 'sell', { amount });
  checkLantern(g);
  return amount;
}

export function buyUpgrade(g, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = g.upgrades[id];
  if (!up || level >= up.max) return { ok: false, why: 'maxed' };
  const cost = upgradeCost(up, level);
  if (g.coins < cost) return { ok: false, why: 'coins', cost };
  g.coins -= cost; g.upgrades[id]++;
  emit(g, 'buy', { id, level: g.upgrades[id] });
  return { ok: true, cost, level: g.upgrades[id] };
}

export function checkDayEnd(g) {
  if ((g.castsLeft <= 0 || g.daylight <= 0) && ['aim', 'caught'].includes(g.phase)) {
    g.phase = 'dayend'; g.panel = 'shop';
    emit(g, 'dayend');
  }
}

export function nextDay(g) {
  sellCreel(g);
  g.day++; g.daylight = DAY_SECONDS; g.castsLeft = DAY_CASTS;
  g.todayValue = 0; g.todayCount = 0; g.tideIdx = (g.tideIdx + 1) % TIDES.length;
  g.contracts = makeContracts(g);
  g.phase = 'aim'; g.panel = null; g.bobber = null; g.fight = null; g.shadows = [];
  say(g, `Day ${g.day} on the Ember Shoals. New contracts on the board.`, 4);
  emit(g, 'newday');
}

export function setZone(g, i) {
  if (!zoneUnlocked(g, i)) { say(g, `${ZONES[i].name} needs Boat Lv${ZONES[i].unlockBoat} — see the shop (B).`, 3); return false; }
  if (['fly', 'wait', 'bite', 'fight'].includes(g.phase)) { say(g, 'Finish this cast before moving the boat.', 2.4); return false; }
  g.zone = i; g.phase = 'aim';
  say(g, `${ZONES[i].name} — ${ZONES[i].desc}`, 3.4);
  emit(g, 'zone');
  return true;
}

// input: {hold, steer, aimX} — discrete presses are handled by the shell calling the verbs above.
export function update(g, dt, input = {}) {
  if (g.paused) return;
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.catchCardT > 0) g.catchCardT -= dt;
  if (input.aimX != null && g.phase === 'aim') g.aimX = clamp(input.aimX, 520, 1205);
  if (input.steer && g.phase === 'aim') g.aimX = clamp(g.aimX + input.steer * dt * 420, 520, 1205);
  if (!['dayend'].includes(g.phase) && !g.panel) {
    g.daylight -= dt * (g.phase === 'aim' ? 0.55 : 1);
    g.tideIdx = Math.floor((DAY_SECONDS - g.daylight) / (DAY_SECONDS / TIDES.length)) % TIDES.length;
    if (g.daylight <= 0) { g.daylight = 0; checkDayEnd(g); }
  }
  if (g.phase === 'charge') {
    g.power += g.powerDir * dt * 1.15;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.phase === 'fly' && g.bobber) {
    const b = g.bobber;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 760 * dt;
    if (b.y >= WATER_Y && b.vy > 0) landBobber(g);
  } else if (g.phase === 'wait') {
    for (const s of g.shadows) {
      const dx = g.bobber.x - s.x;
      s.dir = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 26) s.x += Math.sign(dx) * s.sp * dt;
      s.y += Math.sin(g.t * 2 + s.wob) * 6 * dt;
    }
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      g.phase = 'bite'; g.biteWindow = 0.85;
      splash(g, g.bobber.x, WATER_Y, 10);
      emit(g, 'bite');
    }
  } else if (g.phase === 'bite') {
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) {
      g.phase = 'wait'; g.biteTimer = g.rng.range(2.5, 5);
      say(g, 'It spat the bait. Stay ready — another shadow is circling.', 2.8);
      emit(g, 'missed');
    }
  } else if (g.phase === 'fight') {
    reelStep(g, dt, !!input.hold, input.steer || 0);
  } else if (g.phase === 'caught') {
    if (g.catchCardT <= 0) { g.phase = 'aim'; checkDayEnd(g); }
  }
  // Ambient particles / ripples / floaters always tick.
  for (const p of g.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const r of g.ripples) { r.t += dt; r.r += dt * 46; }
  g.ripples = g.ripples.filter((r) => r.t < 1.4);
  for (const f of g.floaters) { f.t += dt; f.y -= dt * 26; }
  g.floaters = g.floaters.filter((f) => f.t < 2.6);
}

export function serialize(g) {
  return {
    v: 1, day: g.day, coins: g.coins, lifetime: g.lifetime, totalCaught: g.totalCaught,
    upgrades: g.upgrades, ledger: g.ledger, lanternLit: g.lanternLit, zone: g.zone, bait: g.bait,
  };
}

export function restore(g, data) {
  if (!data || data.v !== 1) return false;
  g.day = data.day || 1; g.coins = data.coins ?? 40; g.lifetime = data.lifetime || 0;
  g.totalCaught = data.totalCaught || 0; g.upgrades = { ...g.upgrades, ...(data.upgrades || {}) };
  g.ledger = data.ledger || {}; g.lanternLit = !!data.lanternLit;
  g.zone = zoneUnlocked(g, data.zone || 0) ? (data.zone || 0) : 0;
  g.bait = clamp(data.bait || 0, 0, BAITS.length - 1);
  g.contracts = makeContracts(g);
  return true;
}

export { speciesById };
