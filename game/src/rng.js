// rng.js — deterministic seeded random numbers, so a ?seed= replay and every
// screenshot staging are reproducible bit for bit.
export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function rngRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function rngPick(rng, list) { return list[Math.floor(rng() * list.length) % list.length]; }
export function weightedPick(rng, items, weightOf) {
  let total = 0;
  for (const it of items) total += Math.max(0, weightOf(it));
  if (total <= 0) return items[0];
  let roll = rng() * total;
  for (const it of items) { roll -= Math.max(0, weightOf(it)); if (roll <= 0) return it; }
  return items[items.length - 1];
}
