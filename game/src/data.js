// Static game data: zones, species, baits, upgrades, ranks. All names are original.

export const ZONES = [
  {
    id: 'shoals', name: 'Ember Shoals', sub: 'dawn shallows', unlockBoat: 0,
    sky: ['#2b1d4e', '#7a2e5a', '#e86a4a', '#ffb36b'], sun: '#ffd9a0', sunY: 300,
    sea: ['#1d4e5e', '#123a4d', '#0a2436'], hill: '#3a2350', hill2: '#241538',
    accent: '#ffb36b', bite: 1.0, desc: 'Warm sand flats. Forgiving fish, honest coins.',
  },
  {
    id: 'mangrove', name: 'Mangrove Channel', sub: 'green labyrinth', unlockBoat: 1,
    sky: ['#123b33', '#1d5c46', '#3f8f5f', '#b7d977'], sun: '#fff3c4', sunY: 150,
    sea: ['#14532d', '#0d3b2e', '#07271f'], hill: '#0f3d2c', hill2: '#082a1e',
    accent: '#b7d977', bite: 1.15, desc: 'Roots and shade. Ambush fish, richer contracts.',
  },
  {
    id: 'deep', name: 'Moonlit Deep', sub: 'lantern water', unlockBoat: 2,
    sky: ['#050914', '#101b3d', '#24356e', '#4a5fa5'], sun: '#eef2ff', sunY: 120,
    sea: ['#10294f', '#0a1c38', '#050f22'], hill: '#0d1730', hill2: '#060d20',
    accent: '#9fd8ff', bite: 0.9, desc: 'Cold black water. Rare giants under the moon.',
  },
];

export const BAITS = [
  { id: 'shrimp', name: 'Ember Shrimp', key: '1', color: '#ff9d6b', desc: 'All-round; shoals fish love it.' },
  { id: 'moth', name: 'Dusk Moth', key: '2', color: '#d9c6ff', desc: 'Surface lure; mangrove ambushers.' },
  { id: 'glow', name: 'Glow Minnow', key: '3', color: '#8ff5e2', desc: 'Deep lure; rare fish notice it.' },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary
export const RARITY = [
  { name: 'Common', color: '#cfd8dc', mult: 1 },
  { name: 'Uncommon', color: '#7fe0a8', mult: 1.6 },
  { name: 'Rare', color: '#6fc3ff', mult: 2.8 },
  { name: 'Legendary', color: '#ffd166', mult: 6 },
];

// zones/bait are preference lists; depth 0 shallow, 1 mid, 2 deep.
export const SPECIES = [
  { id: 'cinder-sprat', name: 'Cinder Sprat', rarity: 0, zones: ['shoals'], bait: 'shrimp', depth: 0, minW: 0.2, maxW: 0.9, coins: 6, strength: 0.25, body: '#e8875a', belly: '#ffd9a8', fin: '#b34a2e', pattern: 'spots', blurb: 'Flickers like a coal in the shallows.' },
  { id: 'brass-mullet', name: 'Brass Mullet', rarity: 0, zones: ['shoals', 'mangrove'], bait: 'shrimp', depth: 0, minW: 0.5, maxW: 2.2, coins: 10, strength: 0.35, body: '#c9a24b', belly: '#f2dfa7', fin: '#8a6a24', pattern: 'stripes', blurb: 'Scales that ring faintly in the creel.' },
  { id: 'tidepool-darter', name: 'Tidepool Darter', rarity: 0, zones: ['shoals'], bait: 'moth', depth: 0, minW: 0.1, maxW: 0.6, coins: 7, strength: 0.2, body: '#5fb8a6', belly: '#d8fff2', fin: '#2e7d6b', pattern: 'stripes', blurb: 'Darts first, thinks later.' },
  { id: 'lantern-perch', name: 'Lantern Perch', rarity: 1, zones: ['shoals', 'deep'], bait: 'glow', depth: 1, minW: 0.8, maxW: 3.4, coins: 22, strength: 0.5, body: '#f0a24a', belly: '#ffe9bd', fin: '#c96a1e', pattern: 'glow', blurb: 'Its flank carries a harbor-light glow.' },
  { id: 'ember-koi', name: 'Ember Koi', rarity: 2, zones: ['shoals'], bait: 'moth', depth: 1, minW: 1.5, maxW: 5.5, coins: 55, strength: 0.65, body: '#e84f35', belly: '#fff1d6', fin: '#ffb36b', pattern: 'patches', blurb: 'A slow flame circling the sand flats.' },
  { id: 'rootjaw', name: 'Rootjaw Pike', rarity: 1, zones: ['mangrove'], bait: 'moth', depth: 1, minW: 1.2, maxW: 4.8, coins: 30, strength: 0.7, body: '#4d7c3a', belly: '#d7e8a8', fin: '#2c4d20', pattern: 'stripes', blurb: 'Waits in the roots. Then it does not wait.' },
  { id: 'mudglass-eel', name: 'Mudglass Eel', rarity: 1, zones: ['mangrove', 'deep'], bait: 'shrimp', depth: 2, minW: 0.7, maxW: 3.0, coins: 28, strength: 0.55, body: '#6b7f8c', belly: '#cfdde6', fin: '#3c4c57', pattern: 'plain', blurb: 'Slips through fingers and ledgers alike.' },
  { id: 'canopy-rasbora', name: 'Canopy Rasbora', rarity: 0, zones: ['mangrove'], bait: 'moth', depth: 0, minW: 0.2, maxW: 1.0, coins: 9, strength: 0.3, body: '#7ac74f', belly: '#eaffd0', fin: '#3f7d2a', pattern: 'spots', blurb: 'Falls for anything that flutters.' },
  { id: 'silt-catfish', name: 'Silt Catfish', rarity: 1, zones: ['mangrove', 'shoals'], bait: 'shrimp', depth: 2, minW: 2.0, maxW: 7.5, coins: 38, strength: 0.8, body: '#7a6a55', belly: '#d9cbb2', fin: '#4d4030', pattern: 'whiskers', blurb: 'Heavy, patient, worth the argument.' },
  { id: 'moonfin', name: 'Moonfin Tuna', rarity: 2, zones: ['deep'], bait: 'glow', depth: 1, minW: 3.0, maxW: 11.0, coins: 85, strength: 0.95, body: '#3a5f9e', belly: '#dbe9ff', fin: '#223f6e', pattern: 'stripes', blurb: 'A crescent of muscle in black water.' },
  { id: 'abyss-lamprey', name: 'Abyss Lamprey', rarity: 2, zones: ['deep'], bait: 'glow', depth: 2, minW: 0.9, maxW: 3.6, coins: 70, strength: 0.6, body: '#5a3d7a', belly: '#cbb6e8', fin: '#37234d', pattern: 'glow', blurb: 'Old as the channel, twice as rude.' },
  { id: 'starfall-ray', name: 'Starfall Ray', rarity: 2, zones: ['deep', 'shoals'], bait: 'shrimp', depth: 2, minW: 4.0, maxW: 14.0, coins: 110, strength: 1.05, body: '#46548c', belly: '#e6ebff', fin: '#2a3560', pattern: 'spots', blurb: 'A fallen constellation that swims.' },
  { id: 'gilded-grouper', name: 'Gilded Grouper', rarity: 1, zones: ['deep', 'mangrove'], bait: 'shrimp', depth: 2, minW: 2.5, maxW: 9.0, coins: 48, strength: 0.9, body: '#b8862e', belly: '#f7e3ae', fin: '#7a5514', pattern: 'patches', blurb: 'Sits on gold it cannot spend.' },
  { id: 'harbor-leviathan', name: 'Harbor Leviathan', rarity: 3, zones: ['deep'], bait: 'glow', depth: 2, minW: 12.0, maxW: 30.0, coins: 320, strength: 1.5, body: '#1f7a6d', belly: '#bff5e4', fin: '#0f4d44', pattern: 'glow', blurb: 'The reason the lantern was built.' },
  { id: 'dawn-heronfish', name: 'Dawn Heronfish', rarity: 3, zones: ['shoals', 'mangrove'], bait: 'moth', depth: 0, minW: 2.0, maxW: 6.0, coins: 240, strength: 1.15, body: '#f2e6d8', belly: '#ffffff', fin: '#e86a4a', pattern: 'patches', blurb: 'Leaps at first light, gone by second.' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Rod', max: 5, base: 60, desc: 'Cast farther, reel stronger.', icon: 'rod' },
  { id: 'line', name: 'Line', max: 5, base: 50, desc: 'Higher tension before it snaps.', icon: 'line' },
  { id: 'lure', name: 'Lure Box', max: 5, base: 70, desc: 'Faster bites, rarer fish.', icon: 'lure' },
  { id: 'boat', name: 'Boat', max: 2, base: 150, desc: 'Lv1 Mangrove Channel, Lv2 Moonlit Deep.', icon: 'boat' },
];

export const RANKS = [
  { name: 'Deckhand', at: 0 },
  { name: 'Creel Runner', at: 250 },
  { name: 'Shoal Reader', at: 700 },
  { name: 'Contract Keeper', at: 1400 },
  { name: 'Tidekeeper', at: 2500 },
];

export const LANTERN_GOAL = 2500; // lifetime earnings that relight the harbor lantern
export const TIDES = [
  { name: 'Flood tide', bite: 1.25, note: 'fish moving in' },
  { name: 'High slack', bite: 1.0, note: 'calm water' },
  { name: 'Ebb tide', bite: 1.15, note: 'fish feeding out' },
  { name: 'Low slack', bite: 0.8, note: 'slow bite' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const upgradeCost = (up, level) => Math.round(up.base * Math.pow(1.75, level));
export function rankFor(lifetime) {
  let r = RANKS[0], next = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (lifetime >= RANKS[i].at) { r = RANKS[i]; next = RANKS[i + 1] || null; }
  }
  return { current: r, next };
}
