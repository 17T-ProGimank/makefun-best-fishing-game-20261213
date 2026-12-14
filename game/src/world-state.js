// world-state.js — one day on the water: coins, creel, almanac, gear,
// contracts and the Lantern Cup, plus the 2,500-coin lantern goal that
// ends the season. Pure state + economy; rendering lives elsewhere.
import { SPECIES, catchValue, isTrophy } from './species-data.js';
import { SPOTS } from './spot-map.js';
import { conditionsForDay } from './weather-and-tides.js';
import { freshCup, cupPointsForCatch, rivalDayPoints, RIVALS, CUP_DAYS } from './lantern-cup.js';

export const LANTERN_GOAL = 2500;
export const UPGRADES = [
  { id:'rod', name:'Bamboo rod → Carbon rod', cost:320, note:'casts further, spots bite sooner' },
  { id:'reel', name:'Wooden reel → Brass reel', cost:450, note:'wins line back 45% faster' },
  { id:'line', name:'Hemp line → Silk line', cost:380, note:'tension climbs 40% slower' },
  { id:'lantern', name:'Paper lantern → Storm lantern', cost:520, note:'night trophies +60% odds' },
];
export function freshWorld(rng) {
  return {
    day: 1, coins: 140, creel: [], almanac: {}, combo: 0, bestCombo: 0,
    spotId: SPOTS[0].id, depth: 'surface', bait: 'crumb',
    gear: { rod: 0, reel: 0, line: 0, lantern: 0 },
    cup: freshCup(), conditions: conditionsForDay(rng, 1),
    contract: rollContract(rng), contractDone: false,
    seasonOver: false, won: false, log: [],
  };
}
export function rollContract(rng) {
  const s = SPECIES[Math.floor(rng() * SPECIES.length) % SPECIES.length];
  return { speciesId: s.id, name: s.name, reward: 30 + s.rarity * 12 };
}
export function creelValue(world) { return world.creel.reduce((sum, c) => sum + c.value, 0); }
export function almanacCount(world) { return Object.keys(world.almanac).length; }
// Bank a landed catch: coins value into the creel, cup points now,
// almanac + contract progress. Returns a summary for the banner.
export function bankCatch(world, species, kg, perfectHook) {
  const trophy = isTrophy(species, kg);
  world.combo = perfectHook ? world.combo + 1 : 0;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const value = catchValue(species, kg);
  const pts = cupPointsForCatch({ rarity: species.rarity, kg, trophy, combo: Math.max(1, world.combo) });
  world.creel.push({ speciesId: species.id, name: species.name, kg, value, trophy });
  world.cup.you += pts;
  const isNew = !world.almanac[species.id];
  if (isNew || kg > world.almanac[species.id]) world.almanac[species.id] = kg;
  let contractPaid = 0;
  if (!world.contractDone && world.contract.speciesId === species.id) {
    world.contractDone = true; contractPaid = world.contract.reward; world.coins += contractPaid;
  }
  const note = `${species.name} ${kg.toFixed(1)}kg · +${pts} cup pts`;
  world.log.unshift(note); world.log = world.log.slice(0, 6);
  return { trophy, value, pts, isNew, contractPaid, combo: world.combo };
}
export function sellCreel(world) {
  const total = creelValue(world);
  world.coins += total; world.creel = [];
  if (world.coins >= LANTERN_GOAL) { world.won = true; }
  return total;
}
export function buyUpgrade(world, id) {
  const up = UPGRADES.find(u => u.id === id);
  if (!up || world.gear[id] >= 1 || world.coins < up.cost) return false;
  world.coins -= up.cost; world.gear[id] = 1;
  return true;
}
export function gearEffects(world) {
  return {
    reel: world.gear.reel ? 1.45 : 1,
    line: world.gear.line ? 1.4 : 1,
    biteMul: world.gear.rod ? 0.8 : 1,
    trophyMul: world.gear.lantern ? 1.6 : 1,
  };
}
// End the day: rivals fish, conditions re-roll, contract refreshes.
// Day 12 decides the cup; reaching the lantern goal wins the season.
export function endDay(world, rng) {
  for (const rival of RIVALS) world.cup.rivals[rival.id] += rivalDayPoints(rng, rival, world.day);
  world.day += 1; world.combo = 0; world.contractDone = false;
  world.contract = rollContract(rng);
  world.conditions = conditionsForDay(rng, Math.min(world.day, CUP_DAYS));
  if (world.day > CUP_DAYS) world.seasonOver = true;
  return world;
}
