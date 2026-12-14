// fish-fight.js — landing a fish is reading it, not mashing reel. Each
// behaviour cycles through moods: RUNNING (reeling spikes tension — ease
// off), RESTING (reel hard), DIVING (give line or the hook tears),
// THRASHING (short safe windows). Tension past the red snaps the line.
export const MOODS = { run:'RUNNING', rest:'RESTING', dive:'DIVING', thrash:'THRASHING', calm:'STEADY' };
const PATTERNS = {
  calm:     [['calm', 2.6], ['rest', 1.6]],
  runner:   [['run', 1.5], ['rest', 1.3], ['run', 1.1], ['rest', 1.7]],
  diver:    [['dive', 1.4], ['rest', 1.2], ['calm', 1.0], ['dive', 1.0], ['rest', 1.6]],
  thrasher: [['thrash', 0.9], ['rest', 0.9], ['thrash', 0.7], ['rest', 1.4]],
};
export function startFight(species, kg, gear = {}) {
  const power = 0.55 + species.rarity * 0.13 + Math.min(0.7, kg * 0.09);
  return {
    species, kg, power,
    distance: 20 + power * 17,       // metres of line to win back
    tension: 0.32, moodIndex: 0, moodTime: 0, time: 0,
    reelPower: gear.reel ?? 1, lineStrength: gear.line ?? 1,
    perfect: true, done: null,       // done: 'landed' | 'snapped' | 'escaped'
  };
}
export function currentMood(fight) {
  const pattern = PATTERNS[fight.species.fight] || PATTERNS.calm;
  return pattern[fight.moodIndex % pattern.length][0];
}
// Advance one step. input: { reeling:boolean }. Returns events for sound/UI.
export function stepFight(fight, dt, input) {
  if (fight.done) return [];
  const events = [];
  fight.time += dt; fight.moodTime += dt;
  const pattern = PATTERNS[fight.species.fight] || PATTERNS.calm;
  const [mood, moodLength] = pattern[fight.moodIndex % pattern.length];
  if (fight.moodTime >= moodLength) {
    fight.moodTime = 0; fight.moodIndex++;
    events.push('mood:' + currentMood(fight));
  }
  const reeling = !!input.reeling;
  // Tension rate while reeling, per mood: resting fish let the line relax,
  // running/diving fish load it fast. Reading the mood is the whole game.
  const strain = { run: 0.78, dive: 0.62, thrash: 0.64, calm: 0.03, rest: -0.34 }[mood];
  if (reeling) {
    fight.tension += dt * strain * fight.power / fight.lineStrength;
    const gain = mood === 'rest' ? 9.5 : mood === 'calm' ? 6.2 : mood === 'thrash' ? 2.1 : 0.8;
    fight.distance -= dt * gain * fight.reelPower;
    if (mood === 'run' || mood === 'dive') fight.perfect = false;
  } else {
    fight.tension -= dt * 0.55;
    if (mood === 'run') fight.distance += dt * 3.4 * fight.power;
    if (mood === 'dive') fight.distance += dt * 2.0 * fight.power;
  }
  fight.tension = Math.max(0.02, fight.tension);
  fight.distance = Math.min(70, fight.distance);
  if (fight.tension >= 1) { fight.done = 'snapped'; events.push('snapped'); }
  else if (fight.distance <= 0) { fight.done = 'landed'; events.push('landed'); }
  else if (fight.time > 75) { fight.done = 'escaped'; events.push('escaped'); }
  return events;
}
// Headless policy used by the selftest: a reader reels only in safe moods,
// a masher never lets go. The gap between them is the game's skill test.
export function simulateFight(species, kg, policy, gear = {}) {
  const fight = startFight(species, kg, gear);
  let guard = 0;
  while (!fight.done && guard++ < 20000) {
    const mood = currentMood(fight);
    const reeling = policy === 'masher' ? true
      : (mood === 'rest' || mood === 'calm' || (mood === 'thrash' && fight.tension < 0.55));
    stepFight(fight, 1 / 30, { reeling });
  }
  return fight;
}
