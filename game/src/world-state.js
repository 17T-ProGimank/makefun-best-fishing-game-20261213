// world-state.js — the campaign: days, coins, creel, contracts, hot spots.
// Owns the save shape and every pure decision about what bites and what a
// catch pays. Rendering and input read this state; they never invent rules.

import { makeRng, range, weightedPick, clamp } from './rng.js';
import {
  SPECIES, GOAL_COINS, BASE_CASTS_PER_DAY, UPGRADES,
  fishValue, isTrophy, makeContracts,
} from './species-data.js';
import { rollWeather, tideAt, tideWeight, moonRarity } from './weather-and-tides.js';

export const SAVE_KEY = 'tideledger2-save-v1';

export function newCampaign(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    day: 1,
    coins: 60,
    totalEarned: 0,
    caughtTotal: 0,
    zoneId: 'shoals',
    baitId: 'shrimp',
    depth: 'mid',
    weather: rollWeather(rng),
    castsLeft: BASE_CASTS_PER_DAY,
    castsToday: 0,
    creel: [], // {speciesId, name, kg, value, trophy}
    contracts: makeContracts(rng, 1),
    gear: { rod: 0, line: 0, lure: 0, boat: 0 },
    almanac: {}, // speciesId -> {count, bestKg}
    combo: 0, // perfect-hook streak
    bestCombo: 0,
    soldToday: 0,
    won: false,
    hotSpots: rollHotSpots(rng, 0),
    message: 'Dawn on the Ember Shoals. Read the rings, cast to a hot spot.',
  };
  return state;
}

/**
 * Hot spots: surface rings where fish gather. They drift and re-form;
 * landing a cast inside one speeds the bite and fattens the rare tail.
 * x is in canvas pixels (water spans roughly 420..1240).
 */
export function rollHotSpots(rng, boatLevel) {
  const count = 2 + (boatLevel >= 2 ? 1 : 0);
  const spots = [];
  for (let i = 0; i < count; i++) {
    spots.push({
      x: range(rng, 520, 1180),
      radius: range(rng, 46, 78),
      strength: range(rng, 0.7, 1.3),
      drift: range(rng, -6, 6),
    });
  }
  return spots;
}

/** How hot is a landing x? 0 in dead water, ~1.3 in the best ring. */
export function hotnessAt(state, x) {
  let best = 0;
  for (const spot of state.hotSpots) {
    const d = Math.abs(x - spot.x);
    if (d < spot.radius) best = Math.max(best, spot.strength * (1 - d / spot.radius));
  }
  return best;
}

export function castsPerDay(state) {
  return BASE_CASTS_PER_DAY + state.gear.boat * 2;
}

export function creelValue(state) {
  return state.creel.reduce((sum, fish) => sum + fish.value, 0);
}

/**
 * The bite table for one cast: every species in the zone, re-weighted by
 * depth, bait, tide, weather, moon and hot spot. This is where "spots and
 * times matter" becomes arithmetic the player can feel.
 */
export function biteWeights(state, landingX) {
  const tide = tideAt(state.castsToday);
  const hot = hotnessAt(state, landingX);
  return SPECIES
    .filter((s) => s.zone === state.zoneId)
    .map((species) => {
      let w = species.weight;
      w *= species.depth === state.depth ? 2.5 : 0.42; // fish your band
      w *= species.bait === state.baitId ? 1.9 : 0.6; // feed them right
      w *= tideWeight(species, tide);
      if (species.weight <= 9) {
        // The rare tail fattens with weather, moonlight and hot water.
        w *= state.weather.rarity * moonRarity(state.zoneId, state.day) * (1 + hot * 1.6);
      } else {
        w *= 1 + hot * 0.5;
      }
      return { species, weight: w };
    });
}

/** Roll what bites: species + weight in kg (skewed small, trophies rare). */
export function rollCatch(rng, state, landingX) {
  const table = biteWeights(state, landingX);
  const chosen = weightedPick(rng, table, (entry) => entry.weight);
  const species = chosen.species;
  const skew = Math.pow(rng(), 1.6); // most fish are modest; giants are news
  const kg = Math.round((species.kg[0] + skew * (species.kg[1] - species.kg[0])) * 100) / 100;
  return { species, kg };
}

/** Seconds until the bite: hot water, right bait and rain all hurry it. */
export function biteDelay(rng, state, landingX) {
  const hot = hotnessAt(state, landingX);
  const lure = 1 - 0.15 * state.gear.lure;
  const base = range(rng, 2.2, 5.2);
  return clamp(base * lure / (state.weather.biteRate * (1 + hot * 0.9)), 0.9, 6.5);
}

/**
 * Bank a landed fish: combo bonus for perfect-hook streaks, contract
 * progress, almanac entry. Returns the payout breakdown for the banner.
 */
export function bankCatch(state, species, kg, perfectHook) {
  if (perfectHook) {
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
  } else {
    state.combo = 0;
  }
  const comboBonus = Math.min(state.combo, 5) * 0.1; // +10% per streak, cap +50%
  const base = fishValue(species, kg);
  const value = Math.round(base * (1 + comboBonus));
  const trophy = isTrophy(species, kg);

  state.creel.push({ speciesId: species.id, name: species.name, kg, value, trophy });
  state.caughtTotal += 1;
  const entry = state.almanac[species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  state.almanac[species.id] = entry;

  let contractBonus = 0;
  for (const contract of state.contracts) {
    if (!contract.done && contract.speciesId === species.id) {
      contract.have += 1;
      if (contract.have >= contract.need) {
        contract.done = true;
        contractBonus += contract.bonusEach * contract.need;
      }
    }
  }
  return { base, value, comboBonus, contractBonus, trophy };
}

/** Sell the whole creel at the dock. Returns coins gained (incl. contracts). */
export function sellCreel(state) {
  const fishCoins = creelValue(state);
  let contractCoins = 0;
  for (const contract of state.contracts) {
    if (contract.done && !contract.paid) {
      contract.paid = true;
      contractCoins += contract.bonusEach * contract.need;
    }
  }
  const total = fishCoins + contractCoins;
  state.coins += total;
  state.totalEarned += total;
  state.soldToday += total;
  state.creel = [];
  if (state.totalEarned >= GOAL_COINS) state.won = true;
  return { fishCoins, contractCoins, total };
}

/** Buy one upgrade level if affordable. Returns true when bought. */
export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  const level = state.gear[upgradeId];
  if (!upgrade || level >= upgrade.prices.length) return false;
  const price = upgrade.prices[level];
  if (state.coins < price) return false;
  state.coins -= price;
  state.gear[upgradeId] = level + 1;
  return true;
}

/** End the day: sell up, roll weather/contracts/hot spots, refill casts. */
export function advanceDay(state, rng) {
  const sold = sellCreel(state);
  state.day += 1;
  state.weather = rollWeather(rng);
  state.contracts = makeContracts(rng, state.day);
  state.hotSpots = rollHotSpots(rng, state.gear.boat);
  state.castsLeft = castsPerDay(state);
  state.castsToday = 0;
  state.soldToday = 0;
  state.combo = 0;
  return sold;
}

/** Goal progress 0..1 toward relighting the great lantern. */
export function goalProgress(state) {
  return clamp(state.totalEarned / GOAL_COINS, 0, 1);
}
