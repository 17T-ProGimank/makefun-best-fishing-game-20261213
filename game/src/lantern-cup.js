// lantern-cup.js — the Lantern Cup: a 12-day contest against three rival
// anglers. Every catch banks cup points (trophies and perfect-hook combos
// weigh most); rivals fish their own water each day, so the ledger
// standings move whether you watch them or not. Decided on day 12.
export const CUP_DAYS = 12;
export const RIVALS = [
  { id:'mira', name:'Mira the Heron', style:'patient trophy hunter', skill:1.18, hue:160 },
  { id:'old-tam', name:'Old Tam', style:'never misses a dawn', skill:1.0, hue:35 },
  { id:'pip', name:'Pip Quickcast', style:'fast hands, small fish', skill:0.86, hue:280 },
];
// Points for one catch: base by rarity, trophy and combo multipliers,
// a small weight kicker. Pure function — the selftest checks the maths.
export function cupPointsForCatch({ rarity, kg, trophy, combo }) {
  let pts = 4 + rarity * 3 + Math.min(10, Math.round(kg * 1.2));
  if (trophy) pts = Math.round(pts * 2.1);
  if (combo >= 2) pts += (combo - 1) * 4;
  return pts;
}
// What a rival banks in a day of fishing (seeded rng in, points out).
export function rivalDayPoints(rng, rival, day) {
  const catches = 5 + Math.floor(rng() * 5);
  let pts = 0;
  for (let i = 0; i < catches; i++) {
    const rarity = 1 + Math.floor(Math.pow(rng(), 1.6) * 6);
    pts += cupPointsForCatch({
      rarity, kg: 0.3 + rng() * 4.5,
      trophy: rng() < 0.07 * rival.skill,
      combo: rng() < 0.25 ? 2 : 1,
    }) * rival.skill;
  }
  // Late-cup pressure: everyone fishes harder as day 12 nears.
  return Math.round(pts * (1 + Math.max(0, day - 8) * 0.06));
}
export function freshCup() {
  return { you: 0, rivals: Object.fromEntries(RIVALS.map(r => [r.id, 0])) };
}
export function cupStandings(cup) {
  const rows = [{ id:'you', name:'You', pts: cup.you, you: true },
    ...RIVALS.map(r => ({ id: r.id, name: r.name, pts: cup.rivals[r.id] ?? 0, you: false }))];
  return rows.sort((a, b) => b.pts - a.pts);
}
export function cupLeaderGap(cup) {
  const rows = cupStandings(cup);
  const leader = rows[0];
  return { leader: leader.name, gap: leader.pts - cup.you, yourRank: rows.findIndex(r => r.you) + 1 };
}
