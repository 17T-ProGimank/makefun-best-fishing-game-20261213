// selftest.mjs — node tools/selftest.mjs
// Audits the pure logic the game runs on: the species table, the bite
// weights (choices must matter), the fight simulation (reading beats
// mashing, deterministically), weather/moon/tide, and the economy
// (a competent angler can relight the lantern; a careless one cannot).

import { makeRng } from '../game/src/rng.js';
import {
  SPECIES, ZONES, BAITS, UPGRADES, GOAL_COINS, fishValue, isTrophy, speciesById,
} from '../game/src/species-data.js';
import {
  rollWeather, moonPhase, moonRarity, tideAt, WEATHERS,
} from '../game/src/weather-and-tides.js';
import {
  newCampaign, biteWeights, rollCatch, bankCatch, sellCreel,
  buyUpgrade, advanceDay, creelValue, hotnessAt,
} from '../game/src/world-state.js';
import { startFight, stepFight, tensionShare } from '../game/src/fish-fight.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ok   ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

console.log('species table');
check('18 species', SPECIES.length === 18);
check('6 species per zone', ZONES.every((z) => SPECIES.filter((s) => s.zone === z.id).length === 6));
check('every species has a real bait/depth/behaviour',
  SPECIES.every((s) => BAITS.some((b) => b.id === s.bait)
    && ['surface', 'mid', 'deep'].includes(s.depth)
    && ['calm', 'runner', 'diver', 'thrasher'].includes(s.behaviour)));
check('weight ranges sane, trophy inside range',
  SPECIES.every((s) => s.kg[0] > 0 && s.kg[1] > s.kg[0] && s.trophyKg <= s.kg[1]));
check('cover banner math: 4.62kg Ember Koi = 180c',
  fishValue(speciesById('ember-koi'), 4.62) === 180 && isTrophy(speciesById('ember-koi'), 4.62),
  `got ${fishValue(speciesById('ember-koi'), 4.62)}c`);

console.log('choices matter (bite weights)');
{
  const state = newCampaign(42);
  state.zoneId = 'shoals';
  const shareOf = (table, id) => {
    const total = table.reduce((n, e) => n + e.weight, 0);
    return table.find((e) => e.species.id === id).weight / total;
  };
  state.depth = 'mid'; state.baitId = 'shrimp';
  const koiRight = shareOf(biteWeights(state, 846), 'ember-koi');
  state.depth = 'surface'; state.baitId = 'worm';
  const koiWrong = shareOf(biteWeights(state, 846), 'ember-koi');
  check('right depth+bait multiplies koi share >5x', koiRight > koiWrong * 5,
    `${(koiRight * 100).toFixed(1)}% vs ${(koiWrong * 100).toFixed(1)}%`);
  state.depth = 'mid'; state.baitId = 'shrimp';
  const hot = shareOf(biteWeights(state, state.hotSpots[0].x), 'ember-koi');
  const cold = shareOf(biteWeights(state, 440), 'ember-koi');
  check('hot spot fattens the rare tail', hot > cold, `${(hot * 100).toFixed(1)}% vs ${(cold * 100).toFixed(1)}%`);
  check('hotness is 0 in dead water', hotnessAt(state, 440) === 0 || hotnessAt(state, 440) < 0.2);
}

console.log('weather, moon, tide');
{
  const rng = makeRng(7);
  const counts = { calm: 0, rain: 0, wind: 0 };
  for (let i = 0; i < 4000; i++) counts[rollWeather(rng).id]++;
  check('weather mix ~50/28/22', counts.calm > 1800 && counts.rain > 900 && counts.wind > 700,
    JSON.stringify(counts));
  check('rain hurries bites, wind drifts casts',
    WEATHERS.rain.biteRate > 1 && WEATHERS.wind.castDrift > 0);
  check('day 12 is a full moon', moonPhase(12).name === 'Full Moon' && moonPhase(12).fullness === 1);
  check('full moon lifts Deep rarity only',
    moonRarity('deep', 12) > 1.8 && moonRarity('shoals', 12) === 1);
  check('tide turns every 3 casts', tideAt(0).id !== tideAt(3).id && tideAt(12).id === tideAt(0).id);
}

console.log('the fight: reading beats mashing');
function simulateFight(species, kg, policy, seed) {
  const rng = makeRng(seed);
  const fight = startFight(rng, species, kg, { rod: 1, line: 1 });
  let outcome = null;
  for (let t = 0; t < 90 && !outcome; t += 1 / 60) {
    outcome = stepFight(fight, policy(fight), 1 / 60);
  }
  return outcome || 'timeout';
}
{
  const reader = (f) => f.phase === 'rest' && tensionShare(f) < 0.72;
  const masher = () => true;
  const sleeper = () => false;
  for (const id of ['ember-koi', 'mangrove-pike', 'moon-ray', 'lantern-leviathan']) {
    const species = speciesById(id);
    const kg = (species.kg[0] + species.kg[1]) / 2;
    let readWins = 0;
    let mashWins = 0;
    for (let seed = 1; seed <= 40; seed++) {
      if (simulateFight(species, kg, reader, seed * 31) === 'landed') readWins++;
      if (simulateFight(species, kg, masher, seed * 31) === 'landed') mashWins++;
    }
    check(`${species.name}: reader lands most, masher few`,
      readWins >= 30 && mashWins <= 12, `reader ${readWins}/40, masher ${mashWins}/40`);
  }
  check('never reeling loses the fish',
    simulateFight(speciesById('sun-perch'), 0.7, sleeper, 5) === 'escaped');
  const a = simulateFight(speciesById('ember-koi'), 4.62, reader, 99);
  const b = simulateFight(speciesById('ember-koi'), 4.62, reader, 99);
  check('fight sim is deterministic', a === b, a);
}

console.log('economy: the lantern is reachable, not given');
{
  // A competent angler: fishes the right band/bait per zone rotation,
  // lands what the reader policy lands, sells nightly, upgrades greedily.
  const rng = makeRng(20261214);
  const state = newCampaign(20261214);
  const reader = (f) => f.phase === 'rest' && tensionShare(f) < 0.72;
  let days = 0;
  while (!state.won && days < 40) {
    days++;
    const zonePlan = [
      { zoneId: 'shoals', depth: 'mid', baitId: 'shrimp' },
      { zoneId: 'mangrove', depth: 'surface', baitId: 'lure' },
      { zoneId: 'deep', depth: 'deep', baitId: 'lure' },
    ][days % 3];
    Object.assign(state, zonePlan);
    while (state.castsLeft > 0) {
      state.castsLeft--;
      state.castsToday++;
      const landingX = state.hotSpots[0].x;
      const { species, kg } = rollCatch(rng, state, landingX);
      const fight = startFight(rng, species, kg, state.gear);
      let outcome = null;
      for (let t = 0; t < 90 && !outcome; t += 1 / 60) {
        outcome = stepFight(fight, reader(fight), 1 / 60);
      }
      if (outcome === 'landed') bankCatch(state, species, kg, rng() < 0.5);
    }
    advanceDay(state, rng);
    for (const upgrade of UPGRADES) buyUpgrade(state, upgrade.id);
  }
  check(`competent angler relights the lantern within 40 days`,
    state.won, `won on day ${days}, earned ${state.totalEarned}c, caught ${state.caughtTotal}`);
  check('goal is 2500c', GOAL_COINS === 2500);

  const broke = newCampaign(1);
  broke.coins = 10;
  check('cannot buy what you cannot afford', buyUpgrade(broke, 'rod') === false && broke.coins === 10);
  const seller = newCampaign(2);
  bankCatch(seller, speciesById('sun-perch'), 0.8, false);
  const before = creelValue(seller);
  const sold = sellCreel(seller);
  check('selling pays the creel value and empties it',
    sold.fishCoins === before && seller.creel.length === 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
