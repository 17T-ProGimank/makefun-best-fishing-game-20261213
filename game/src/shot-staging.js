// shot-staging.js — deterministic ?shot=cover|bite|ledger|shop&seed=
// tableaux for screenshots. One shared staged day-7 world, so coins, creel,
// cup points and almanac count agree across all four frames: 1,184c in
// pocket, a 9-fish creel worth 273c, 1,142 cup points (2nd, chasing Mira),
// 17/24 almanac — the pace the selftest's season simulation produces. The cover uses
// photo mode (H): clean HUD, one banner, the water carries the frame.
import { speciesById, catchValue, isTrophy } from './species-data.js';
import { WEATHERS } from './weather-and-tides.js';
import { cupPointsForCatch } from './lantern-cup.js';

export function stagedWorld() {
  const creelSpec = [
    ['ember-koi', 4.8], ['reef-drum', 3.1], ['ember-eel', 2.2],
    ['mangrove-snapper', 2.4], ['lanternfish', 0.8], ['cinder-perch', 1.2],
    ['ash-mullet', 1.4], ['dawn-darter', 0.7], ['spark-anchovy', 0.2],
  ];
  const creel = creelSpec.map(([id, kg]) => {
    const s = speciesById(id);
    return { speciesId: id, name: s.name, kg, value: catchValue(s, kg), trophy: isTrophy(s, kg) };
  });
  const almanac = {
    'ember-koi': 4.8, 'cinder-perch': 1.2, 'dawn-darter': 0.7, 'ash-mullet': 1.4,
    'ember-eel': 2.2, 'reef-drum': 3.1, 'spark-anchovy': 0.2,
    'mangrove-snapper': 2.4, 'root-catfish': 3.9, 'leaf-goby': 0.4,
    'brackish-bream': 1.1, 'prop-root-pike': 2.8, 'mudskipper': 0.3,
    'moon-mackerel': 1.7, 'lanternfish': 0.8, 'glass-squid': 1.2, 'comet-anchovy': 0.2,
  };
  const trophyPts = cupPointsForCatch({ rarity: 5, kg: 4.8, trophy: true, combo: 3 });
  return {
    day: 7, coins: 1184, creel, almanac, combo: 3, bestCombo: 4,
    spotId: 'first-light-reef', depth: 'surface', bait: 'crumb',
    gear: { rod: 1, reel: 0, line: 0, lantern: 0 },
    cup: { you: 1142, rivals: { mira: 1258, 'old-tam': 1021, pip: 896 } },
    conditions: { weather: WEATHERS[0], moon: 'crescent', tide: 'flooding',
      biteMul: 0.8, trophyMul: 1.0, label: 'Clear · crescent moon · tide flooding' },
    contract: { speciesId: 'reef-drum', name: 'Reef Drum', reward: 78 },
    contractDone: false, seasonOver: false, won: false,
    log: [
      `Ember Koi 4.8kg · +${trophyPts} cup pts`,
      'Reef Drum 3.1kg · +24 cup pts',
      'Ember Eel 2.2kg · +21 cup pts',
    ],
    trophyPts,
  };
}
export function parseShotQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? 1) || 1;
  return { shot: ['cover', 'bite', 'ledger', 'shop'].includes(shot) ? shot : null, seed };
}
