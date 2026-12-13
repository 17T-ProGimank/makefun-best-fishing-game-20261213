// Deterministic headless tests for the pure simulation in game/src/world.js.
// Run: node tools/selftest.mjs   (exits non-zero on any failure)
import {
  createGame, update, startCharge, releaseCast, tryHook, sellCreel, buyUpgrade,
  setZone, nextDay, serialize, restore, pickSpecies, rollCatch, zoneUnlocked,
} from '../game/src/world.js';
import { SPECIES, ZONES, BAITS, UPGRADES, RARITY, upgradeCost } from '../game/src/data.js';
import { makeRng } from '../game/src/rng.js';

let pass = 0, fail = 0;
function check(name, cond, detail = '') {
  if (cond) { pass++; console.log(`  ok  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// Play one cast with a sensible policy: charge ~0.7, strike mid-bite-window,
// reel while tension is safe, ease off in surges. Returns the resulting phase trail.
function playCast(g) {
  const seen = new Set();
  if (!startCharge(g)) return seen;
  for (let i = 0; i < 90 && g.phase === 'charge'; i++) { update(g, 1 / 60, {}); if (g.power >= 0.72) break; }
  releaseCast(g);
  for (let i = 0; i < 60 * 40; i++) {
    seen.add(g.phase);
    if (g.phase === 'bite' && g.biteWindow < 0.62) tryHook(g);
    const hold = g.phase === 'fight' && g.fight.tension < 0.62 && g.fight.surge < 0.55;
    update(g, 1 / 60, { hold, steer: 0 });
    if (g.phase === 'caught' || g.phase === 'aim' || g.phase === 'dayend') break;
  }
  seen.add(g.phase);
  if (g.phase === 'caught') { g.catchCardT = 0; update(g, 1 / 60, {}); }
  return seen;
}

console.log('data sanity');
check('15 species, all with zones/baits/weights', SPECIES.length === 15 &&
  SPECIES.every((s) => s.zones.length && BAITS.some((b) => b.id === s.bait) && s.maxW > s.minW && s.coins > 0));
check('every zone has fish', ZONES.every((z) => SPECIES.some((s) => s.zones.includes(z.id))));
check('rarity tiers ordered', RARITY.length === 4 && RARITY[3].mult > RARITY[0].mult);
check('upgrade costs grow', UPGRADES.every((u) => upgradeCost(u, 1) > upgradeCost(u, 0)));

console.log('rng determinism');
{
  const a = makeRng(42), b = makeRng(42);
  check('same seed same stream', [a.next(), a.next(), a.next()].join() === [b.next(), b.next(), b.next()].join());
}

console.log('full loop simulation (seeded)');
{
  const g = createGame(20261213);
  let caught = 0, snapped = 0, escaped = 0;
  for (let cast = 0; cast < 14; cast++) {
    const before = g.totalCaught;
    const seen = playCast(g);
    if (g.totalCaught > before) caught++;
    if (cast === 0) check('cast visits fly/wait/bite/fight', ['fly', 'wait', 'bite', 'fight'].every((p) => seen.has(p)), [...seen].join(','));
    if (g.phase === 'dayend') break;
  }
  check(`sensible policy lands fish (${caught}/14 casts)`, caught >= 6);
  check('creel holds value', g.creelValue > 0 && g.creelCount === caught, `${g.creelCount} fish ${g.creelValue}c`);
  check('ledger recorded species', Object.keys(g.ledger).length >= 2);
  const coinsBefore = g.coins, creel = g.creelValue;
  const sold = sellCreel(g);
  check('sell converts creel to coins + lifetime', sold === creel && g.coins === coinsBefore + creel && g.creelValue === 0);
  void snapped; void escaped;
}

console.log('determinism: same seed, same day');
{
  const run = () => {
    const g = createGame(777);
    for (let i = 0; i < 8; i++) playCast(g);
    return [g.totalCaught, g.creelValue, g.coins, Object.keys(g.ledger).sort().join('|')].join('/');
  };
  check('identical outcomes', run() === run(), run());
}

console.log('fight failure modes');
{
  const g = createGame(99);
  startCharge(g); g.power = 0.8; releaseCast(g);
  for (let i = 0; i < 60 * 20 && g.phase !== 'fight'; i++) {
    if (g.phase === 'bite') tryHook(g);
    update(g, 1 / 60, {});
  }
  check('reached fight', g.phase === 'fight');
  // Never reel: slack escape.
  for (let i = 0; i < 60 * 12 && g.phase === 'fight'; i++) update(g, 1 / 60, { hold: false });
  check('slack line loses the fish', g.phase === 'aim' || g.phase === 'dayend', g.phase);
}
{
  const g = createGame(1234);
  g.upgrades.line = 0;
  startCharge(g); g.power = 0.9; releaseCast(g);
  for (let i = 0; i < 60 * 20 && g.phase !== 'fight'; i++) {
    if (g.phase === 'bite') tryHook(g);
    update(g, 1 / 60, {});
  }
  let snapped = false;
  for (let i = 0; i < 60 * 20 && g.phase === 'fight'; i++) {
    update(g, 1 / 60, { hold: true }); // reckless: never ease off
    if (g.events.some((e) => e.type === 'snap')) snapped = true;
  }
  check('reckless reeling snaps or lands quickly', snapped || g.phase !== 'fight', g.phase);
}

console.log('economy + progression');
{
  const g = createGame(5);
  check('mangrove locked without boat', !zoneUnlocked(g, 1) && setZone(g, 1) === false);
  g.coins = 1000;
  const res = buyUpgrade(g, 'boat');
  check('buy boat lv1', res.ok && g.upgrades.boat === 1 && zoneUnlocked(g, 1));
  check('can sail to mangrove', setZone(g, 1) === true && g.zone === 1);
  check('cannot overspend', (() => { g.coins = 1; return buyUpgrade(g, 'rod').ok === false; })());
  g.coins = 100000;
  for (let i = 0; i < 6; i++) buyUpgrade(g, 'rod');
  check('rod caps at max', g.upgrades.rod === 5);
}

console.log('species selection respects bait/zone');
{
  const g = createGame(31337);
  g.zone = 2; g.bait = 2; g.depth = 2; g.upgrades.boat = 2; g.upgrades.lure = 5;
  const counts = {};
  for (let i = 0; i < 4000; i++) { const s = pickSpecies(g); counts[s.id] = (counts[s.id] || 0) + 1; }
  check('deep+glow favours deep species', (counts['moonfin'] || 0) + (counts['abyss-lamprey'] || 0) > (counts['cinder-sprat'] || 0) * 3,
    JSON.stringify(counts));
  check('legendary is rare but possible', (counts['harbor-leviathan'] || 0) > 0 && (counts['harbor-leviathan'] || 0) < 120,
    String(counts['harbor-leviathan']));
  const rolled = rollCatch(g, SPECIES[0]);
  check('rolled weight/value in range', rolled.weight >= SPECIES[0].minW && rolled.weight <= SPECIES[0].maxW && rolled.value >= 2);
}

console.log('contracts + day cycle + save');
{
  const g = createGame(2026);
  check('3 contracts generated', g.contracts.length === 3 && g.contracts.every((c) => c.need > 0 && c.reward > 0));
  g.castsLeft = 0; g.phase = 'aim';
  update(g, 1 / 60, {});
  // checkDayEnd fires via endFight/daylight; force through daylight:
  g.daylight = 0.001; update(g, 0.1, {});
  check('day ends when daylight runs out', g.phase === 'dayend', g.phase);
  const day = g.day;
  nextDay(g);
  check('next day resets casts/daylight/contracts', g.day === day + 1 && g.castsLeft > 0 && g.daylight > 0 && g.contracts.length === 3);
  g.coins = 321; g.ledger = { 'ember-koi': { count: 2, best: 4.2 } }; g.upgrades.boat = 2;
  const saved = serialize(g);
  const g2 = createGame(1);
  check('save round-trips', restore(g2, saved) && g2.coins === 321 && g2.ledger['ember-koi'].count === 2 && g2.upgrades.boat === 2);
  check('bad save rejected', restore(createGame(1), { v: 99 }) === false);
}

console.log(`\nselftest: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
