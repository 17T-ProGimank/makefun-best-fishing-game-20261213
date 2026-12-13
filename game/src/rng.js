// rng.js — one deterministic random stream for the whole game.
// Every roll (weather, species, weight, fight surges) comes from a seeded
// generator, so a screenshot staged with ?seed= renders identically forever
// and the self-test can replay whole fights byte for byte.

/** Mulberry32: tiny, fast, good enough for fish. Returns floats in [0, 1). */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [lo, hi). */
export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** An integer in [lo, hi], both ends included. */
export function intRange(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Pick one entry of a list. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/**
 * Weighted pick: entries are objects, weightOf(entry) is their share.
 * Returns null only when every weight is zero.
 */
export function weightedPick(rng, entries, weightOf) {
  let total = 0;
  for (const entry of entries) total += Math.max(0, weightOf(entry));
  if (total <= 0) return null;
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= Math.max(0, weightOf(entry));
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
}

/** Clamp a number into [lo, hi]. */
export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

/** Linear interpolation, t in [0, 1]. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
