// spot-map.js — six named fishing spots, two per zone. A spot is a real
// choice, not scenery: it bends the species mix, the trophy odds and how
// fast bites come, so where you anchor matters as much as what you cast.
import { SPECIES } from './species-data.js';
import { weightedPick } from './rng.js';

export const SPOTS = [
  { id:'first-light-reef', name:'First-Light Reef', zone:'shoals', x:0.16,
    blurb:'trophy water at dawn', trophyMul:2.2, biteMul:0.85, favour:['ember-koi','firstlight-ray','reef-drum'], favourMul:3.2 },
  { id:'cinder-flats', name:'Cinder Flats', zone:'shoals', x:0.38,
    blurb:'fast bites, small fish', trophyMul:0.6, biteMul:1.7, favour:['spark-anchovy','ash-mullet','dawn-darter'], favourMul:3.0 },
  { id:'prop-root-maze', name:'Prop-Root Maze', zone:'channel', x:0.55,
    blurb:'pike hide in the roots', trophyMul:1.3, biteMul:1.0, favour:['prop-root-pike','mangrove-snapper'], favourMul:3.4 },
  { id:'heron-bend', name:'Heron Bend', zone:'channel', x:0.70,
    blurb:'tarpon roll at the bend', trophyMul:1.6, biteMul:0.9, favour:['channel-tarpon','brackish-bream'], favourMul:3.0 },
  { id:'lantern-fall', name:'Lantern Fall', zone:'deep', x:0.84,
    blurb:'glow-worms draw the deep', trophyMul:1.5, biteMul:1.1, favour:['lanternfish','abyssal-ling','glass-squid'], favourMul:3.2 },
  { id:'crescent-trench', name:'Crescent Trench', zone:'deep', x:0.95,
    blurb:'shark water — bring nerve', trophyMul:2.6, biteMul:0.7, favour:['crescent-shark','starfall-tuna','midnight-grouper'], favourMul:3.6 },
];
export function spotById(id) { return SPOTS.find(s => s.id === id) || SPOTS[0]; }

// Weight of one species at a spot with the chosen depth + bait. Depth is a
// hard-ish filter (wrong band still bites, rarely); bait and spot favour
// multiply. Weather/moon multipliers arrive via ctx from weather-and-tides.
export function speciesWeight(species, spot, depth, bait, ctx = {}) {
  if (species.zone !== spot.zone) return 0;
  let w = 10 / species.rarity;
  w *= species.depth === depth ? 3.2 : 0.35;
  w *= species.bait === bait ? 2.6 : 0.8;
  if (spot.favour.includes(species.id)) w *= spot.favourMul;
  if (ctx.hotSpeciesId === species.id) w *= 2.4;
  if (ctx.weatherMul) w *= ctx.weatherMul(species);
  return w;
}
export function pickSpecies(rng, spot, depth, bait, ctx = {}) {
  const pool = SPECIES.filter(s => s.zone === spot.zone);
  return weightedPick(rng, pool, s => speciesWeight(s, spot, depth, bait, ctx));
}
// Seconds until the next bite: spot pace, weather and tide all move it.
export function biteDelaySeconds(rng, spot, ctx = {}) {
  const base = 3.4 / spot.biteMul;
  const weather = ctx.biteMul ?? 1;
  return Math.max(0.7, base * weather * (0.55 + rng() * 0.9));
}
// Trophy odds for a landed fish at this spot (before the weight roll).
export function trophyChance(spot, ctx = {}) {
  return Math.min(0.6, 0.09 * spot.trophyMul * (ctx.trophyMul ?? 1));
}
export function rollWeight(rng, species, spot, ctx = {}) {
  const [lo, hi] = species.kg;
  const trophy = rng() < trophyChance(spot, ctx);
  const frac = trophy ? 0.82 + rng() * 0.18 : Math.pow(rng(), 1.35) * 0.82;
  return Math.round((lo + (hi - lo) * frac) * 10) / 10;
}
