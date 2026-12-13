// species-data.js — the almanac: 18 species, 3 zones, 3 baits, 4 upgrades.
// Pure data plus the small pure functions that price a catch, so the
// self-test can audit the whole economy without a browser.
//
// A species says where it lives (zone), how deep it cruises (depth band),
// what it bites (bait), how it fights (behaviour) and what it is worth.
// The player's choices — zone, bait, depth, weather, moon, hot spot —
// re-weight this table; that re-weighting IS the game.

export const DEPTHS = ['surface', 'mid', 'deep'];

export const ZONES = [
  {
    id: 'shoals',
    name: 'Ember Shoals',
    tagline: 'dawn shallows, koi water',
    sky: ['#2b1b4d', '#8a3b63', '#e8835a', '#ffc46b'],
    hills: ['#4a2a5e', '#63355f', '#7d4460'],
    water: ['#2e6f8e', '#17456b', '#0b2a4a'],
    surface: '#ffd9a0',
  },
  {
    id: 'mangrove',
    name: 'Mangrove Channel',
    tagline: 'green shade, ambush water',
    sky: ['#bfe3d0', '#8fd0b2', '#5fae8d', '#3d8a6e'],
    hills: ['#2f6b4f', '#26573f', '#1c4633'],
    water: ['#3d8a7a', '#1f5f56', '#0f3d3a'],
    surface: '#eaffd8',
  },
  {
    id: 'deep',
    name: 'Moonlit Deep',
    tagline: 'night water, lantern fish',
    sky: ['#050914', '#0d1b3a', '#1b2f5e', '#2c4478'],
    hills: ['#0a1430', '#0e1c42', '#122452'],
    water: ['#16386e', '#0c2350', '#050f2c'],
    surface: '#cfe4ff',
  },
];

export const BAITS = [
  { id: 'worm', name: 'Ember Worm', icon: 'worm' },
  { id: 'shrimp', name: 'Glass Shrimp', icon: 'shrimp' },
  { id: 'lure', name: 'Lantern Lure', icon: 'lure' },
];

// family picks the silhouette in render-fish.js; colours are [back, belly,
// accent]. weight is the base share of bites before preferences apply.
// coinsPerKg prices the fish; trophyKg marks a banner-worthy catch.
export const SPECIES = [
  // --- Ember Shoals (dawn) ---
  { id: 'glass-minnow', name: 'Glass Minnow', zone: 'shoals', depth: 'surface', bait: 'worm',
    family: 'perch', colours: ['#9fd8e8', '#eafcff', '#4a9ec4'], weight: 30,
    kg: [0.08, 0.35], coinsPerKg: 14, behaviour: 'calm', trophyKg: 0.3 },
  { id: 'dawn-dace', name: 'Dawn Dace', zone: 'shoals', depth: 'surface', bait: 'worm',
    family: 'trout', colours: ['#e8a04a', '#ffe3b0', '#c46a2a'], weight: 26,
    kg: [0.2, 0.8], coinsPerKg: 16, behaviour: 'calm', trophyKg: 0.7 },
  { id: 'sun-perch', name: 'Sun Perch', zone: 'shoals', depth: 'mid', bait: 'shrimp',
    family: 'perch', colours: ['#f2b63c', '#fff0c0', '#d96f2a'], weight: 22,
    kg: [0.3, 1.1], coinsPerKg: 20, behaviour: 'thrasher', trophyKg: 1.0 },
  { id: 'reef-bass', name: 'Reef Bass', zone: 'shoals', depth: 'mid', bait: 'lure',
    family: 'bass', colours: ['#3f7d5a', '#cfe8c8', '#e8c84a'], weight: 16,
    kg: [0.6, 2.2], coinsPerKg: 24, behaviour: 'runner', trophyKg: 2.0 },
  { id: 'cinder-trout', name: 'Cinder Trout', zone: 'shoals', depth: 'deep', bait: 'lure',
    family: 'trout', colours: ['#7a4a8e', '#e8d0f0', '#ff8a5a'], weight: 12,
    kg: [0.5, 1.9], coinsPerKg: 30, behaviour: 'runner', trophyKg: 1.7 },
  { id: 'ember-koi', name: 'Ember Koi', zone: 'shoals', depth: 'mid', bait: 'shrimp',
    family: 'koi', colours: ['#e85a2a', '#fff3e0', '#b02a1a'], weight: 4,
    kg: [1.2, 5.2], coinsPerKg: 26, behaviour: 'thrasher', trophyKg: 3.5 },
  // --- Mangrove Channel (day) ---
  { id: 'mangrove-snapper', name: 'Mangrove Snapper', zone: 'mangrove', depth: 'mid', bait: 'shrimp',
    family: 'bass', colours: ['#c45a6e', '#ffd8d0', '#8e2a3f'], weight: 24,
    kg: [0.4, 1.6], coinsPerKg: 22, behaviour: 'thrasher', trophyKg: 1.4 },
  { id: 'needle-gar', name: 'Needle Gar', zone: 'mangrove', depth: 'surface', bait: 'lure',
    family: 'pike', colours: ['#5a8e6e', '#e0f0d8', '#2a5e3f'], weight: 18,
    kg: [0.5, 2.0], coinsPerKg: 24, behaviour: 'runner', trophyKg: 1.8 },
  { id: 'spotted-puffer', name: 'Spotted Puffer', zone: 'mangrove', depth: 'mid', bait: 'shrimp',
    family: 'puffer', colours: ['#d8b84a', '#fff6d8', '#7a5a1a'], weight: 14,
    kg: [0.3, 1.0], coinsPerKg: 34, behaviour: 'calm', trophyKg: 0.9 },
  { id: 'channel-catfish', name: 'Channel Catfish', zone: 'mangrove', depth: 'deep', bait: 'worm',
    family: 'catfish', colours: ['#4a5a7a', '#c8d4e8', '#2a3450'], weight: 16,
    kg: [0.8, 3.4], coinsPerKg: 20, behaviour: 'diver', trophyKg: 3.0 },
  { id: 'ribbon-eel', name: 'Ribbon Eel', zone: 'mangrove', depth: 'deep', bait: 'worm',
    family: 'eel', colours: ['#2a9ec4', '#d8f6ff', '#ffd84a'], weight: 11,
    kg: [0.4, 1.5], coinsPerKg: 38, behaviour: 'diver', trophyKg: 1.3 },
  { id: 'mangrove-pike', name: 'Mangrove Pike', zone: 'mangrove', depth: 'surface', bait: 'lure',
    family: 'pike', colours: ['#3f6e3a', '#e8f0c0', '#c8a83a'], weight: 5,
    kg: [1.0, 4.4], coinsPerKg: 27, behaviour: 'runner', trophyKg: 3.8 },
  // --- Moonlit Deep (night) ---
  { id: 'lanternfish', name: 'Lanternfish', zone: 'deep', depth: 'deep', bait: 'lure',
    family: 'lantern', colours: ['#2a3a6e', '#b8d0ff', '#ffd84a'], weight: 22,
    kg: [0.2, 0.9], coinsPerKg: 36, behaviour: 'calm', trophyKg: 0.8 },
  { id: 'ghost-eel', name: 'Ghost Eel', zone: 'deep', depth: 'deep', bait: 'shrimp',
    family: 'eel', colours: ['#b8c8e8', '#ffffff', '#7a9ec4'], weight: 14,
    kg: [0.5, 1.8], coinsPerKg: 42, behaviour: 'diver', trophyKg: 1.6 },
  { id: 'comet-trout', name: 'Comet Trout', zone: 'deep', depth: 'mid', bait: 'lure',
    family: 'trout', colours: ['#3a6ec4', '#d8ecff', '#ff9a5a'], weight: 13,
    kg: [0.6, 2.4], coinsPerKg: 40, behaviour: 'runner', trophyKg: 2.1 },
  { id: 'moon-ray', name: 'Moon Ray', zone: 'deep', depth: 'deep', bait: 'lure',
    family: 'ray', colours: ['#5a6ea8', '#e8f0ff', '#c8d8ff'], weight: 6,
    kg: [1.5, 5.5], coinsPerKg: 30, behaviour: 'diver', trophyKg: 4.8 },
  { id: 'abyss-sturgeon', name: 'Abyss Sturgeon', zone: 'deep', depth: 'deep', bait: 'worm',
    family: 'sturgeon', colours: ['#3a4458', '#a8b8c8', '#ffd84a'], weight: 4,
    kg: [2.0, 7.5], coinsPerKg: 32, behaviour: 'diver', trophyKg: 6.5 },
  { id: 'lantern-leviathan', name: 'Lantern Leviathan', zone: 'deep', depth: 'deep', bait: 'lure',
    family: 'lantern', colours: ['#1a2a5e', '#8fb8ff', '#ffe89a'], weight: 2,
    kg: [4.0, 11.0], coinsPerKg: 55, behaviour: 'thrasher', trophyKg: 8.0 },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const zoneById = (id) => ZONES.find((z) => z.id === id);

/** How a fight behaviour reads on screen: icon glyph + the tell to watch. */
export const BEHAVIOURS = {
  calm: { icon: '~', label: 'CALM', tell: 'steady pulls — reel freely' },
  runner: { icon: '»', label: 'RUNNER', tell: 'long surges — ease off, let it run' },
  diver: { icon: '↓', label: 'DIVER', tell: 'dives deep — tension spikes fast' },
  thrasher: { icon: '✦', label: 'THRASHER', tell: 'short bursts — feather the reel' },
};

/** Shop upgrades: 3 levels each. Effects are read by world-state/fish-fight. */
export const UPGRADES = [
  { id: 'rod', name: 'Emberglass Rod', blurb: 'reel 18% faster per level',
    prices: [120, 260, 520] },
  { id: 'line', name: 'Silksteel Line', blurb: 'line holds 22% more tension',
    prices: [100, 230, 470] },
  { id: 'lure', name: 'Bright Lure Kit', blurb: 'bites come 15% sooner',
    prices: [90, 200, 420] },
  { id: 'boat', name: 'Lantern Boat', blurb: '+2 casts a day, hotter spots',
    prices: [150, 320, 640] },
];

export const GOAL_COINS = 2500; // relight the great lantern
export const BASE_CASTS_PER_DAY = 12;

/** Coins for one fish before combo/contract bonuses. Trophy fish pay +50%. */
export function fishValue(species, kg) {
  const base = kg * species.coinsPerKg;
  const trophy = kg >= species.trophyKg ? 1.5 : 1;
  return Math.max(1, Math.round(base * trophy));
}

export function isTrophy(species, kg) {
  return kg >= species.trophyKg;
}

/**
 * Daily market contracts: three standing orders drawn from the almanac.
 * Deterministic from the day seed so the ledger shot and the self-test agree.
 */
export function makeContracts(rng, day) {
  const contracts = [];
  const used = new Set();
  while (contracts.length < 3) {
    const species = SPECIES[Math.floor(rng() * SPECIES.length)];
    if (used.has(species.id)) continue;
    used.add(species.id);
    const count = species.weight <= 8 ? 1 : 2 + Math.floor(rng() * 2);
    const bonusEach = Math.round(species.coinsPerKg * (species.kg[0] + species.kg[1]) * 0.45);
    contracts.push({
      day, speciesId: species.id, speciesName: species.name,
      need: count, have: 0, bonusEach, done: false,
    });
  }
  return contracts;
}
