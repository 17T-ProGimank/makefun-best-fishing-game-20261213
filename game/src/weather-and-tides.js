// weather-and-tides.js — the day's conditions. Weather, moon phase and tide
// are rolled per day and genuinely move bite pace and trophy odds, so
// reading the sky is part of reading the water.
export const WEATHERS = [
  { id:'clear', name:'Clear', biteMul:1.0, trophyMul:1.0, note:'honest water' },
  { id:'breeze', name:'Sea breeze', biteMul:0.85, trophyMul:1.1, note:'surface fish feed' },
  { id:'rain', name:'Soft rain', biteMul:0.75, trophyMul:1.25, note:'big fish rise in rain' },
  { id:'still', name:'Glass still', biteMul:1.3, trophyMul:0.9, note:'slow, watch the line' },
  { id:'squall', name:'Squall edge', biteMul:0.9, trophyMul:1.45, note:'trophies, rough hands' },
];
export const MOONS = ['new', 'crescent', 'half', 'gibbous', 'full'];
export const TIDES = ['flooding', 'high slack', 'ebbing', 'low slack'];
export function conditionsForDay(rng, day) {
  const weather = WEATHERS[Math.floor(rng() * WEATHERS.length) % WEATHERS.length];
  const moon = MOONS[(day - 1) % MOONS.length];
  const tide = TIDES[Math.floor(rng() * TIDES.length) % TIDES.length];
  const moonTrophy = moon === 'full' ? 1.5 : moon === 'new' ? 1.3 : 1.0;
  const tideBite = tide === 'flooding' ? 0.8 : tide === 'low slack' ? 1.25 : 1.0;
  return {
    weather, moon, tide,
    biteMul: weather.biteMul * tideBite,
    trophyMul: weather.trophyMul * moonTrophy,
    label: `${weather.name} · ${moon} moon · tide ${tide}`,
  };
}
