// fish-fight.js — the catch is a reading exercise, not a mash.
// Pure simulation: stepFight(fight, reeling, dt) advances tension, stamina
// and distance. Hold to reel: the fish comes closer and tires, but tension
// climbs — violently during a surge. Release to bleed tension while the
// fish rests or runs. Snap the line (tension 100) or let it reach slack
// water for too long and it is gone. Each behaviour surges differently:
//
//   runner    long, telegraphed surges; ease off and let it run
//   diver     short deep dives; tension spikes fastest of all
//   thrasher  rapid short bursts; feather the reel between them
//   calm      gentle pulls; a breather fish
//
// The same step function drives the game and the self-test's replayed
// fights, so balance numbers here are the numbers in methodology.md.

import { clamp } from './rng.js';

const SURGE_PLANS = {
  calm: { rest: [1.6, 2.6], surge: [0.5, 0.9], power: 0.55 },
  runner: { rest: [1.1, 1.9], surge: [1.4, 2.2], power: 1.15 },
  diver: { rest: [1.3, 2.1], surge: [0.7, 1.1], power: 1.45 },
  thrasher: { rest: [0.55, 1.0], surge: [0.35, 0.6], power: 1.25 },
};

/**
 * Start a fight. strength scales with weight; gear levels soften it.
 * distance is metres of line out; stamina is the fish's will to run.
 */
export function startFight(rng, species, kg, gear) {
  const plan = SURGE_PLANS[species.behaviour] || SURGE_PLANS.calm;
  return {
    species, kg, behaviour: species.behaviour,
    distance: 26 + kg * 3.2,
    stamina: 42 + kg * 16,
    maxStamina: 42 + kg * 16,
    tension: 34,
    slackTime: 0,
    phase: 'rest', // 'rest' | 'surge' | 'warn'
    phaseLeft: plan.rest[0] + rng() * (plan.rest[1] - plan.rest[0]),
    warnLeft: 0,
    surgePower: plan.power,
    reelSpeed: 3.4 * (1 + 0.18 * gear.rod),
    lineLimit: 100 * (1 + 0.22 * gear.line),
    outcome: null, // 'landed' | 'snapped' | 'escaped'
    rng,
  };
}

function nextPhase(fight) {
  const plan = SURGE_PLANS[fight.behaviour] || SURGE_PLANS.calm;
  const tired = 1 - fight.stamina / fight.maxStamina;
  if (fight.phase === 'surge') {
    fight.phase = 'rest';
    // A tired fish rests longer and surges weaker: the fight tilts to you.
    fight.phaseLeft = (plan.rest[0] + fight.rng() * (plan.rest[1] - plan.rest[0])) * (1 + tired * 0.8);
  } else {
    fight.phase = 'warn';
    fight.warnLeft = 0.45; // the tell: line sings, fish turns — read it
    fight.phaseLeft = (plan.surge[0] + fight.rng() * (plan.surge[1] - plan.surge[0])) * (1 - tired * 0.35);
  }
}

/**
 * Advance the fight dt seconds. reeling is whether the player holds.
 * Returns the outcome when the fight ends, else null.
 */
export function stepFight(fight, reeling, dt) {
  if (fight.outcome) return fight.outcome;
  const tired = 1 - fight.stamina / fight.maxStamina;
  const surge = fight.phase === 'surge' ? fight.surgePower * (1 - tired * 0.45) : 0;

  // Phase clock: warn (the tell) -> surge -> rest -> warn …
  if (fight.phase === 'warn') {
    fight.warnLeft -= dt;
    if (fight.warnLeft <= 0) fight.phase = 'surge';
  } else {
    fight.phaseLeft -= dt;
    if (fight.phaseLeft <= 0) nextPhase(fight);
  }

  if (reeling) {
    // Reeling gains line and drains stamina; against a surge it also
    // loads the line hard. That trade is the whole decision.
    const gain = fight.reelSpeed * (fight.phase === 'surge' ? 0.25 : 1);
    fight.distance = Math.max(0, fight.distance - gain * dt);
    fight.stamina = Math.max(0, fight.stamina - (7.5 + fight.kg) * dt);
    fight.tension += (16 + surge * 46) * dt;
    fight.slackTime = 0;
  } else {
    // Easing off bleeds tension; a surging fish takes line back.
    fight.tension -= 30 * dt;
    if (fight.phase === 'surge') {
      fight.distance += 2.6 * surge * dt;
      fight.stamina = Math.max(0, fight.stamina - 2.2 * dt);
    } else {
      fight.stamina = Math.min(fight.maxStamina, fight.stamina + 1.1 * dt);
    }
    if (fight.tension < 6) fight.slackTime += dt;
    else fight.slackTime = Math.max(0, fight.slackTime - dt);
  }

  fight.tension = clamp(fight.tension, 0, fight.lineLimit + 40);

  if (fight.tension >= fight.lineLimit) fight.outcome = 'snapped';
  else if (fight.slackTime > 2.4) fight.outcome = 'escaped';
  else if (fight.distance <= 0.4 || fight.stamina <= 0) fight.outcome = 'landed';
  return fight.outcome;
}

/** Tension as a 0..1 share of what the line can hold (for the HUD bar). */
export function tensionShare(fight) {
  return clamp(fight.tension / fight.lineLimit, 0, 1);
}

/** Is the fish about to surge? The HUD flashes the behaviour tell. */
export function surgeWarning(fight) {
  return fight.phase === 'warn';
}
