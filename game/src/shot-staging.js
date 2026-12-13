// shot-staging.js — deterministic screenshot states (?shot=cover|bite|
// ledger|shop&seed=20261214). Each shot is a real game state, frozen at a
// flattering instant: the hero koi mid-leap, the bite about to be struck,
// the ledger mid-campaign, the dock under a full moon. No mock-ups — the
// same render path draws these and live play.

import { makeRng } from './rng.js';
import { speciesById } from './species-data.js';
import { weatherById } from './weather-and-tides.js';
import { BAND_Y, SURFACE_Y } from './render-scene.js';

/** A mid-campaign state shared by the shots, so numbers agree across them. */
function campaignState(G, seed) {
  const rng = makeRng(seed);
  const s = G.state;
  s.day = 4;
  s.coins = 1240;
  s.totalEarned = 1240;
  s.caughtTotal = 17;
  s.castsLeft = 7;
  s.castsToday = 5;
  s.soldToday = 214;
  s.bestCombo = 4;
  s.combo = 3;
  s.gear = { rod: 2, line: 1, lure: 1, boat: 1 };
  s.almanac = {
    'glass-minnow': { count: 4, bestKg: 0.31 },
    'dawn-dace': { count: 3, bestKg: 0.72 },
    'sun-perch': { count: 3, bestKg: 1.02 },
    'reef-bass': { count: 2, bestKg: 1.86 },
    'cinder-trout': { count: 1, bestKg: 1.44 },
    'ember-koi': { count: 1, bestKg: 4.62 },
    'mangrove-snapper': { count: 2, bestKg: 1.38 },
    'needle-gar': { count: 1, bestKg: 1.62 },
    'channel-catfish': { count: 1, bestKg: 2.9 },
    'lanternfish': { count: 2, bestKg: 0.74 },
    'comet-trout': { count: 1, bestKg: 1.95 },
  };
  s.creel = [
    { speciesId: 'sun-perch', name: 'Sun Perch', kg: 0.94, value: 19, trophy: false },
    { speciesId: 'reef-bass', name: 'Reef Bass', kg: 1.86, value: 45, trophy: false },
    { speciesId: 'ember-koi', name: 'Ember Koi', kg: 4.62, value: 180, trophy: true },
    { speciesId: 'cinder-trout', name: 'Cinder Trout', kg: 1.44, value: 43, trophy: false },
    { speciesId: 'dawn-dace', name: 'Dawn Dace', kg: 0.72, value: 17, trophy: true },
  ];
  s.contracts = [
    { day: 4, speciesId: 'ember-koi', speciesName: 'Ember Koi', need: 1, have: 1, bonusEach: 75, done: true },
    { day: 4, speciesId: 'sun-perch', speciesName: 'Sun Perch', need: 3, have: 2, bonusEach: 15, done: false },
    { day: 4, speciesId: 'comet-trout', speciesName: 'Comet Trout', need: 1, have: 0, bonusEach: 60, done: false },
  ];
  s.hotSpots = [
    { x: 846, radius: 66, strength: 1.2, drift: 0 },
    { x: 1120, radius: 54, strength: 0.9, drift: 0 },
  ];
  void rng;
  return s;
}

function stageCover(G) {
  const s = campaignState(G, G.seed);
  s.zoneId = 'shoals';
  s.weather = weatherById('calm');
  s.baitId = 'shrimp';
  s.depth = 'mid';
  G.phase = 'fight';
  G.t = 2.35;
  // The hero: a trophy Ember Koi leaping toward the boat on a taut line.
  G.heroFish = { speciesId: 'ember-koi', x: 838, y: 318, len: 408, angle: -2.68 };
  const mouth = {
    x: 838 + Math.cos(-2.68) * 204,
    y: 318 + Math.sin(-2.68) * 204,
  };
  G.lineTo = mouth;
  G.taut = true;
  G.rodBend = 0.72;
  G.splash = { x: 1006, y: SURFACE_Y, strength: 1.15, t: 0 };
  G.swimmers = [
    { speciesId: 'sun-perch', x: 1136, y: BAND_Y.mid + 10, len: 112, flip: true, label: 'Sun Perch' },
    { speciesId: 'dawn-dace', x: 560, y: BAND_Y.surface + 4, len: 100 },
    { speciesId: 'cinder-trout', x: 548, y: BAND_Y.deep, len: 126, label: 'Cinder Trout' },
  ];
  G.tension = { share: 0.68, behaviour: 'thrasher', warning: false, surging: true };
  G.banner = { title: 'TROPHY Ember Koi 4.62kg', subtitle: '+180c in the creel · combo ×3 · contract done!' };
  G.bannerY = 494;
  G.prompt = 'Hold SPACE to reel — ease off when it thrashes!';
}

function stageBite(G) {
  const s = campaignState(G, G.seed);
  s.zoneId = 'mangrove';
  s.weather = weatherById('rain');
  s.baitId = 'shrimp';
  s.depth = 'mid';
  s.castsLeft = 9;
  s.castsToday = 3;
  G.phase = 'bite';
  G.t = 5.1;
  G.bobber = { x: 846, y: SURFACE_Y - 2, dip: 7 };
  G.lineTo = { x: 846, y: SURFACE_Y - 16 };
  G.lureY = BAND_Y.mid;
  G.rodBend = 0.18;
  G.biteMark = { x: 846, y: SURFACE_Y - 92 };
  G.swimmers = [
    { speciesId: 'mangrove-snapper', x: 716, y: BAND_Y.mid - 6, len: 168, label: 'Mangrove Snapper' },
    { speciesId: 'needle-gar', x: 1064, y: BAND_Y.surface, len: 176, flip: true, label: 'Needle Gar' },
    { speciesId: 'channel-catfish', x: 528, y: BAND_Y.deep, len: 156, label: 'Channel Catfish' },
    { speciesId: 'ribbon-eel', x: 1096, y: BAND_Y.deep + 8, len: 172, flip: true },
    { speciesId: 'spotted-puffer', x: 1010, y: BAND_Y.mid + 22, len: 96 },
  ];
  G.prompt = 'Rain rings hide you — the snapper is on the lure. STRIKE!';
}

function stageLedger(G) {
  const s = campaignState(G, G.seed);
  s.zoneId = 'shoals';
  s.weather = weatherById('calm');
  G.phase = 'aim';
  G.t = 1.4;
  G.panel = 'ledger';
  G.swimmers = [
    { speciesId: 'ember-koi', x: 880, y: BAND_Y.mid, len: 150 },
    { speciesId: 'sun-perch', x: 620, y: BAND_Y.mid + 20, len: 110, flip: true },
  ];
  G.prompt = null;
}

function stageShop(G) {
  const s = campaignState(G, G.seed);
  s.zoneId = 'deep';
  s.day = 12; // full moon over the Deep
  s.weather = weatherById('calm');
  s.baitId = 'lure';
  s.depth = 'deep';
  G.phase = 'aim';
  G.t = 3.7;
  G.panel = 'shop';
  G.shopSel = 0;
  G.swimmers = [
    { speciesId: 'lanternfish', x: 1118, y: BAND_Y.deep + 2, len: 118, flip: true, label: 'Lanternfish' },
    { speciesId: 'moon-ray', x: 920, y: BAND_Y.deep + 30, len: 200, alpha: 0.85 },
    { speciesId: 'comet-trout', x: 1162, y: BAND_Y.mid + 6, len: 128, flip: true, label: 'Comet Trout' },
  ];
  G.prompt = null;
}

const STAGES = { cover: stageCover, bite: stageBite, ledger: stageLedger, shop: stageShop };

/** Apply a named shot to the game object and freeze it there. */
export function applyShot(G, name) {
  const stage = STAGES[name];
  if (!stage) return false;
  G.frozen = true;
  G.panel = null;
  G.banner = null;
  G.bannerY = null;
  G.trophyCard = null;
  G.tension = null;
  G.biteMark = null;
  G.bobber = null;
  G.lineTo = null;
  G.lureY = null;
  G.heroFish = null;
  G.splash = null;
  G.power = null;
  stage(G);
  void speciesById;
  return true;
}
