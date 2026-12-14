// species-data.js — the 24 fish of the tide-ledger: where each lives (zone +
// depth band), what it likes (bait), how it fights, and what it is worth.
// shape picks the silhouette drawn by render-fish.js; hue is its body colour.
export const ZONES = [
  { id: 'shoals', name: 'Ember Shoals', time: 'dawn' },
  { id: 'channel', name: 'Mangrove Channel', time: 'day' },
  { id: 'deep', name: 'Moonlit Deep', time: 'night' },
];
export const BAITS = ['crumb', 'shrimp', 'glow-worm', 'silver-lure'];
export const DEPTHS = ['surface', 'midwater', 'deep'];
// fight: calm | runner | diver | thrasher — read it, don't just hold reel.
export const SPECIES = [
  { id:'ember-koi',    name:'Ember Koi',     zone:'shoals', depth:'surface',  bait:'crumb',      fight:'thrasher', shape:'koi',     hue:24,  kg:[0.8,5.2],  coins:95,  rarity:5 },
  { id:'cinder-perch', name:'Cinder Perch',  zone:'shoals', depth:'midwater', bait:'shrimp',     fight:'calm',     shape:'perch',   hue:38,  kg:[0.3,1.6],  coins:34,  rarity:2 },
  { id:'dawn-darter',  name:'Dawn Darter',   zone:'shoals', depth:'surface',  bait:'silver-lure',fight:'runner',   shape:'dart',    hue:48,  kg:[0.2,0.9],  coins:28,  rarity:2 },
  { id:'ash-mullet',   name:'Ash Mullet',    zone:'shoals', depth:'midwater', bait:'crumb',      fight:'runner',   shape:'mullet',  hue:210, kg:[0.4,2.0],  coins:30,  rarity:1 },
  { id:'ember-eel',    name:'Ember Eel',     zone:'shoals', depth:'deep',     bait:'glow-worm',  fight:'diver',    shape:'eel',     hue:16,  kg:[0.6,3.4],  coins:72,  rarity:4 },
  { id:'reef-drum',    name:'Reef Drum',     zone:'shoals', depth:'deep',     bait:'shrimp',     fight:'thrasher', shape:'drum',    hue:350, kg:[1.0,4.6],  coins:80,  rarity:4 },
  { id:'firstlight-ray',name:'First-Light Ray',zone:'shoals',depth:'deep',     bait:'silver-lure',fight:'diver',    shape:'ray',     hue:275, kg:[2.0,9.0],  coins:150, rarity:6 },
  { id:'spark-anchovy',name:'Spark Anchovy', zone:'shoals', depth:'surface',  bait:'crumb',      fight:'calm',     shape:'dart',    hue:190, kg:[0.05,0.3], coins:9,   rarity:1 },
  { id:'mangrove-snapper',name:'Mangrove Snapper',zone:'channel',depth:'midwater',bait:'shrimp',  fight:'thrasher', shape:'snapper', hue:8,   kg:[0.7,3.8],  coins:66,  rarity:3 },
  { id:'root-catfish', name:'Root Catfish',  zone:'channel',depth:'deep',     bait:'glow-worm',  fight:'diver',    shape:'catfish', hue:150, kg:[1.2,6.5],  coins:88,  rarity:4 },
  { id:'channel-tarpon',name:'Channel Tarpon',zone:'channel',depth:'surface', bait:'silver-lure',fight:'runner',   shape:'tarpon',  hue:200, kg:[1.5,8.0],  coins:120, rarity:5 },
  { id:'leaf-goby',    name:'Leaf Goby',     zone:'channel',depth:'deep',     bait:'crumb',      fight:'calm',     shape:'goby',    hue:110, kg:[0.1,0.6],  coins:16,  rarity:1 },
  { id:'brackish-bream',name:'Brackish Bream',zone:'channel',depth:'midwater',bait:'crumb',     fight:'calm',     shape:'bream',   hue:90,  kg:[0.4,1.8],  coins:32,  rarity:2 },
  { id:'prop-root-pike',name:'Prop-Root Pike',zone:'channel',depth:'midwater',bait:'silver-lure',fight:'runner', shape:'pike',    hue:130, kg:[0.9,4.2],  coins:74,  rarity:4 },
  { id:'mudskipper',   name:'Mudskipper',    zone:'channel',depth:'surface',  bait:'shrimp',     fight:'thrasher', shape:'goby',    hue:60,  kg:[0.1,0.5],  coins:20,  rarity:2 },
  { id:'tide-pool-tetra',name:'Tide-Pool Tetra',zone:'channel',depth:'surface',bait:'crumb',    fight:'calm',     shape:'dart',    hue:175, kg:[0.05,0.25],coins:11,  rarity:1 },
  { id:'moon-mackerel',name:'Moon Mackerel', zone:'deep',   depth:'surface',  bait:'silver-lure',fight:'runner',   shape:'mackerel',hue:230, kg:[0.5,2.6],  coins:58,  rarity:3 },
  { id:'lanternfish',  name:'Lanternfish',   zone:'deep',   depth:'midwater', bait:'glow-worm',  fight:'calm',     shape:'lantern', hue:45,  kg:[0.2,1.1],  coins:52,  rarity:3 },
  { id:'abyssal-ling', name:'Abyssal Ling',  zone:'deep',   depth:'deep',     bait:'glow-worm',  fight:'diver',    shape:'eel',     hue:260, kg:[1.4,7.2],  coins:110, rarity:5 },
  { id:'starfall-tuna',name:'Starfall Tuna', zone:'deep',   depth:'midwater', bait:'silver-lure',fight:'runner',   shape:'tuna',    hue:215, kg:[2.0,11.0], coins:165, rarity:6 },
  { id:'glass-squid',  name:'Glass Squid',   zone:'deep',   depth:'midwater', bait:'shrimp',     fight:'thrasher', shape:'squid',   hue:300, kg:[0.3,1.9],  coins:64,  rarity:4 },
  { id:'midnight-grouper',name:'Midnight Grouper',zone:'deep',depth:'deep',    bait:'shrimp',     fight:'thrasher', shape:'grouper', hue:245, kg:[1.8,9.5],  coins:140, rarity:5 },
  { id:'comet-anchovy',name:'Comet Anchovy', zone:'deep',   depth:'surface',  bait:'glow-worm',  fight:'calm',     shape:'dart',    hue:55,  kg:[0.05,0.3], coins:14,  rarity:2 },
  { id:'crescent-shark',name:'Crescent Shark',zone:'deep',   depth:'deep',     bait:'silver-lure',fight:'runner',   shape:'shark',   hue:220, kg:[3.0,14.0], coins:220, rarity:7 },
];
export function speciesById(id) { return SPECIES.find(s => s.id === id); }
export function speciesInZone(zoneId) { return SPECIES.filter(s => s.zone === zoneId); }
// A catch is a trophy when it lands in the top slice of its weight range.
export function isTrophy(species, kg) {
  const [lo, hi] = species.kg;
  return kg >= lo + (hi - lo) * 0.82;
}
export function catchValue(species, kg) {
  const [lo, hi] = species.kg;
  const frac = hi > lo ? (kg - lo) / (hi - lo) : 0.5;
  return Math.round(species.coins * (0.22 + frac * 0.45) * (isTrophy(species, kg) ? 1.5 : 1));
}
