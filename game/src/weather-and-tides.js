// weather-and-tides.js — the day's sky and water, and what they do to bites.
// Weather is rolled once per day; the moon advances one phase per day and
// matters most in the Moonlit Deep; the tide turns every few casts and
// shifts which depth band feeds. Reading all three is the skill ceiling.

import { pick } from './rng.js';

export const WEATHERS = {
  calm: {
    id: 'calm', name: 'Calm', icon: '☀',
    biteRate: 1.0, castDrift: 0, rarity: 1.0,
    note: 'glass water — hot spots show clearly',
  },
  rain: {
    id: 'rain', name: 'Rain', icon: '☂',
    biteRate: 1.35, castDrift: 0, rarity: 1.15,
    note: 'rain rings hide you — bites come sooner',
  },
  wind: {
    id: 'wind', name: 'Wind', icon: '≋',
    biteRate: 0.9, castDrift: 46, rarity: 1.25,
    note: 'casts drift downwind — big fish move in',
  },
};

/** Roll the day's weather: calm half the time, rain and wind share the rest. */
export function rollWeather(rng) {
  const roll = rng();
  if (roll < 0.5) return WEATHERS.calm;
  if (roll < 0.78) return WEATHERS.rain;
  return WEATHERS.wind;
}

const MOON_NAMES = [
  'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
  'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
];

/** Moon phase for a day number: 0 new … 4 full … 7 waning crescent. */
export function moonPhase(day) {
  const phase = ((day % 8) + 8) % 8;
  return {
    phase,
    name: MOON_NAMES[phase],
    // 0 at new moon, 1 at full: how much light the Deep gets.
    fullness: 1 - Math.abs(phase - 4) / 4,
  };
}

/**
 * Night rarity multiplier: under a full moon the Deep's rare fish rise.
 * Only the deep zone cares; elsewhere the moon is scenery.
 */
export function moonRarity(zoneId, day) {
  if (zoneId !== 'deep') return 1;
  return 1 + moonPhase(day).fullness * 0.9;
}

export const TIDES = [
  { id: 'rising', name: 'Rising tide', feeds: 'surface' },
  { id: 'high', name: 'High tide', feeds: 'mid' },
  { id: 'falling', name: 'Falling tide', feeds: 'mid' },
  { id: 'low', name: 'Low tide', feeds: 'deep' },
];

/** The tide turns every 3 casts; the feeding band follows it. */
export function tideAt(castsToday) {
  return TIDES[Math.floor(castsToday / 3) % TIDES.length];
}

/** A species feeding at the tide's band bites twice as eagerly. */
export function tideWeight(species, tide) {
  return species.depth === tide.feeds ? 2.0 : 0.75;
}

/** Pick a weather by id (shot staging pins the sky it wants). */
export function weatherById(id) {
  return WEATHERS[id] || WEATHERS.calm;
}

export { pick };
