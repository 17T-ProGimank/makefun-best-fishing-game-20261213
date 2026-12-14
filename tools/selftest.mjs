// selftest.mjs — measured checks on the pure game modules: species/spot
// counts, spot modifiers actually bending the bite mix, Lantern Cup maths,
// reader-vs-masher fight outcomes, and a 12-day economy simulation.
// Run: node tools/selftest.mjs   (exit 1 on any failure)
import { makeRng } from '../game/src/rng.js';
import { SPECIES, speciesById, catchValue, isTrophy } from '../game/src/species-data.js';
import { SPOTS, spotById, pickSpecies, trophyChance, rollWeight, biteDelaySeconds } from '../game/src/spot-map.js';
import { cupPointsForCatch, rivalDayPoints, RIVALS, cupStandings } from '../game/src/lantern-cup.js';
import { simulateFight } from '../game/src/fish-fight.js';
import { freshWorld, bankCatch, sellCreel, creelValue, endDay, LANTERN_GOAL } from '../game/src/world-state.js';
import { stagedWorld } from '../game/src/shot-staging.js';

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures++;
}
// 1. Content counts
check('species count', SPECIES.length === 24, `${SPECIES.length} species`);
check('spot count', SPOTS.length === 6, `${SPOTS.length} named spots, 2 per zone`);
check('every zone has 8 species',
  ['shoals', 'channel', 'deep'].every(z => SPECIES.filter(s => s.zone === z).length === 8),
  SPECIES.map(s => s.zone).join(',').split(',').length + ' total');
// 2. Spot modifiers bend the mix: favoured species share at its spot vs elsewhere
function shareAt(spotId, depth, bait, targetId, trials = 4000) {
  const rng = makeRng(1234);
  const spot = spotById(spotId);
  let hits = 0;
  for (let i = 0; i < trials; i++) if (pickSpecies(rng, spot, depth, bait).id === targetId) hits++;
  return hits / trials;
}
const koiReef = shareAt('first-light-reef', 'surface', 'crumb', 'ember-koi');
const koiFlats = shareAt('cinder-flats', 'surface', 'crumb', 'ember-koi');
check('spot favour bends mix', koiReef > koiFlats * 2,
  `Ember Koi share ${(koiReef * 100).toFixed(1)}% at First-Light Reef vs ${(koiFlats * 100).toFixed(1)}% at Cinder Flats`);
const sharkTrench = shareAt('crescent-trench', 'deep', 'silver-lure', 'crescent-shark');
const sharkLantern = shareAt('lantern-fall', 'deep', 'silver-lure', 'crescent-shark');
check('trench favours sharks', sharkTrench > sharkLantern * 1.8,
  `Crescent Shark share ${(sharkTrench * 100).toFixed(1)}% at Crescent Trench vs ${(sharkLantern * 100).toFixed(1)}% at Lantern Fall`);
// bite pace + trophy odds differ by spot
const rngB = makeRng(7);
const avgDelay = (spot) => Array.from({ length: 600 }, () => biteDelaySeconds(rngB, spot)).reduce((a, b) => a + b, 0) / 600;
const flatsDelay = avgDelay(spotById('cinder-flats'));
const trenchDelay = avgDelay(spotById('crescent-trench'));
check('bite pace differs by spot', flatsDelay < trenchDelay * 0.6,
  `avg bite wait ${flatsDelay.toFixed(2)}s Cinder Flats vs ${trenchDelay.toFixed(2)}s Crescent Trench`);
check('trophy odds differ by spot',
  trophyChance(spotById('crescent-trench')) > trophyChance(spotById('cinder-flats')) * 3,
  `trophy chance ${(trophyChance(spotById('crescent-trench')) * 100).toFixed(0)}% trench vs ${(trophyChance(spotById('cinder-flats')) * 100).toFixed(0)}% flats`);
// 3. Lantern Cup maths
const plain = cupPointsForCatch({ rarity: 2, kg: 1.0, trophy: false, combo: 1 });
const trophyCombo = cupPointsForCatch({ rarity: 5, kg: 4.8, trophy: true, combo: 3 });
check('cup points: trophy+combo outweigh plain', trophyCombo > plain * 4,
  `plain catch ${plain} pts, trophy koi combo x3 ${trophyCombo} pts`);
const rngR = makeRng(99);
const rivalAvg = RIVALS.map(r => {
  let sum = 0; for (let d = 1; d <= 12; d++) sum += rivalDayPoints(rngR, r, d);
  return `${r.name} ~${sum} pts/12d`;
});
check('rivals bank real points', rivalAvg.every(s => !s.includes('~0 ')), rivalAvg.join(' · '));
// 4. Fight: reading beats mashing
for (const [id, kg] of [['channel-tarpon', 5.0], ['abyssal-ling', 4.5], ['ember-koi', 4.0], ['crescent-shark', 9.0]]) {
  const s = speciesById(id);
  const reader = simulateFight(s, kg, 'reader');
  const masher = simulateFight(s, kg, 'masher');
  check(`fight ${s.name} ${kg}kg (${s.fight})`, reader.done === 'landed' && masher.done !== 'landed',
    `reader ${reader.done} in ${reader.time.toFixed(1)}s, masher ${masher.done} in ${masher.time.toFixed(1)}s`);
}
const calmReader = simulateFight(speciesById('cinder-perch'), 1.0, 'reader');
check('calm fish is gentle', calmReader.done === 'landed', `Cinder Perch ${calmReader.done} in ${calmReader.time.toFixed(1)}s`);
// 5. Economy: a competent 12-day season (10 casts/day, best spot rotation)
function simulateSeason(seed) {
  const rng = makeRng(seed);
  const world = freshWorld(rng);
  const rotation = ['first-light-reef', 'heron-bend', 'lantern-fall'];
  for (let day = 1; day <= 12; day++) {
    world.spotId = rotation[day % 3];
    const spot = spotById(world.spotId);
    for (let castN = 0; castN < 10; castN++) {
      const species = pickSpecies(rng, spot, speciesDepthGuess(spot), bestBaitGuess(spot));
      const kg = rollWeight(rng, species, spot, { trophyMul: world.conditions.trophyMul });
      const fight = simulateFight(species, kg, 'reader');
      if (fight.done === 'landed') bankCatch(world, species, kg, rng() < 0.5);
    }
    sellCreel(world);
    if (day < 12) endDay(world, rng);
  }
  return world;
}
function speciesDepthGuess(spot) { return spot.zone === 'deep' ? 'midwater' : 'surface'; }
function bestBaitGuess(spot) { return spot.zone === 'deep' ? 'glow-worm' : spot.zone === 'channel' ? 'shrimp' : 'crumb'; }
const seasons = [11, 22, 33].map(simulateSeason);
for (const [i, w] of seasons.entries()) {
  const standings = cupStandings(w.cup);
  console.log(`  season ${i + 1}: coins ${w.coins}c (goal ${LANTERN_GOAL}c), cup you ${w.cup.you} pts, ` +
    `leader ${standings[0].name} ${standings[0].pts}, almanac ${Object.keys(w.almanac).length}/24`);
}
check('economy: goal reachable but not trivial',
  seasons.every(w => w.coins > 1200) && seasons.some(w => w.coins >= LANTERN_GOAL),
  `final coins ${seasons.map(w => w.coins).join(', ')}`);
check('cup is contested', seasons.every(w => w.cup.you > 300),
  `your cup points ${seasons.map(w => w.cup.you).join(', ')}`);
// 6. Staged screenshot world reconciles
const staged = stagedWorld();
check('staged world consistent',
  staged.coins === 1184 && staged.creel.length === 9 && staged.cup.you === 1142 &&
  Object.keys(staged.almanac).length === 17 && staged.trophyPts === trophyCombo,
  `coins ${staged.coins}c, creel ${staged.creel.length} fish = ${creelValue(staged)}c, ` +
  `sell total ${staged.coins + creelValue(staged)}c, cup ${staged.cup.you} pts, trophy banner +${staged.trophyPts} pts`);
check('trophy flag on staged koi', isTrophy(speciesById('ember-koi'), 4.8) &&
  catchValue(speciesById('ember-koi'), 4.8) === staged.creel[0].value,
  `koi value ${staged.creel[0].value}c`);

console.log(failures === 0 ? '\nALL CHECKS PASS' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
