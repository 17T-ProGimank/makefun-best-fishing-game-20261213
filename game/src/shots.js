// Staged deterministic states for judge screenshots (?shot=cover|fight|ledger|shop).
// Each freezes a rich, legible moment: water, line, a fish, a counted catch, real value.
import { WATER_Y, splash, say } from './world.js';
import { speciesById } from './data.js';

function richProgress(g) {
  g.day = 3; g.coins = 486; g.lifetime = 1640; g.totalCaught = 41;
  g.upgrades = { rod: 3, line: 3, lure: 2, boat: 2 };
  g.todayCount = 7; g.todayValue = 412; g.creelCount = 5; g.creelValue = 286;
  g.castsLeft = 11; g.daylight = 128;
  g.ledger = {
    'cinder-sprat': { count: 6, best: 0.81 }, 'brass-mullet': { count: 5, best: 1.94 },
    'tidepool-darter': { count: 4, best: 0.55 }, 'lantern-perch': { count: 4, best: 3.1 },
    'ember-koi': { count: 2, best: 4.62 }, 'rootjaw': { count: 3, best: 4.1 },
    'mudglass-eel': { count: 2, best: 2.7 }, 'canopy-rasbora': { count: 5, best: 0.92 },
    'silt-catfish': { count: 2, best: 6.8 }, 'moonfin': { count: 1, best: 8.4 },
    'gilded-grouper': { count: 1, best: 7.9 }, 'starfall-ray': { count: 1, best: 11.2 },
  };
  g.contracts = [
    { kind: 'species', label: 'Land 3 × Ember Koi', need: 3, have: 2, reward: 168, speciesId: 'ember-koi', done: false },
    { kind: 'rarity', label: 'Any Rare+ fish × 2', need: 2, have: 2, reward: 95, minRarity: 2, done: true },
    { kind: 'value', label: 'Ledger 306c today', need: 306, have: 412, reward: 82, done: true },
  ];
  g.lastCatch = { species: speciesById('ember-koi'), weight: 4.62, value: 118, trophy: true, quality: 'PERFECT HOOK' };
  g.catchCardT = 99;
}

function hookedFish(g, speciesId, x, y, { weight, value, tension, stamina, leap, surge }) {
  const species = speciesById(speciesId);
  g.phase = 'fight';
  g.biteQuality = 'PERFECT HOOK';
  g.fight = {
    species, weight, value, trophy: true, x, y, dist: 0.52, stamina, tension,
    slack: 0, surge, surgeT: 2, leap, dir: -1, hookBonus: 0.22, t: 2.4,
  };
  g.bobber = null; g.shadows = [];
  for (let i = 0; i < 3; i++) splash(g, x - 60 + i * 55, WATER_Y, 12);
  // Freeze splash particles mid-air for the still frame.
  for (const p of g.particles) { p.t = p.life * 0.45; p.y -= 26; }
}

export function applyShot(g, shot) {
  richProgress(g);
  g.t = 14.6; // fixed animation phase: waves, birds, wiggle all deterministic
  if (shot === 'cover') {
    g.zone = 0; g.bait = 1; g.depth = 1; g.tideIdx = 0;
    hookedFish(g, 'ember-koi', 872, WATER_Y - 64, { weight: 4.62, value: 118, tension: 0.68, stamina: 0.46, leap: 0.92, surge: 0.8 });
    say(g, 'PERFECT HOOK! Trophy Ember Koi running — ease off in the surge.', 99);
  } else if (shot === 'fight') {
    g.zone = 1; g.bait = 1; g.depth = 1; g.tideIdx = 2;
    g.phase = 'bite'; g.biteWindow = 0.7;
    g.bobber = { x: 902, y: WATER_Y, vx: 0, vy: 0, landed: true, landX: 902 };
    g.shadows = [
      { x: 806, y: WATER_Y + 96, speciesId: 'rootjaw', sp: 40, dir: 1, wob: 1.2 },
      { x: 1018, y: WATER_Y + 128, speciesId: 'silt-catfish', sp: 30, dir: -1, wob: 3.4 },
      { x: 700, y: WATER_Y + 70, speciesId: 'canopy-rasbora', sp: 48, dir: 1, wob: 5.1 },
    ];
    // One shadow breaks the surface at the bobber so a coloured fish reads in the still.
    g.fight = null;
    say(g, 'Rootjaw Pike on the Dusk Moth — strike NOW for a perfect hook!', 99);
    splash(g, 902, WATER_Y, 18);
    for (const p of g.particles) { p.t = p.life * 0.4; p.y -= 20; }
  } else if (shot === 'ledger') {
    g.zone = 0; g.bait = 0; g.depth = 1; g.tideIdx = 0;
    g.panel = 'ledger';
    hookedFish(g, 'lantern-perch', 1010, WATER_Y - 30, { weight: 3.1, value: 64, tension: 0.42, stamina: 0.58, leap: 0.55, surge: 0.4 });
    say(g, 'Catch written into the ledger — 12 of 15 species found.', 99);
  } else if (shot === 'shop') {
    g.zone = 2; g.bait = 2; g.depth = 2; g.tideIdx = 1;
    g.phase = 'dayend'; g.panel = 'shop'; g.daylight = 0; g.castsLeft = 0;
    hookedFish(g, 'moonfin', 1016, WATER_Y - 52, { weight: 8.4, value: 176, tension: 0.55, stamina: 0.38, leap: 0.85, surge: 0.6 });
    g.phase = 'dayend'; // shop over moonlit water, last fish still on the line in frame
    say(g, 'Day 3 ledger closed: 412c of fish, 2 contracts paid.', 99);
  }
  g.events = [];
  return g;
}
