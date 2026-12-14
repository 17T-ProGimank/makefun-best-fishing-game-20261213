// line-and-rod.js — the geometry of feel: a rod that bends under load and a
// line that sags when slack, arcs taut when a fish runs, and shivers near
// breaking point. Pure maths; render-scene strokes the result.
export function rodTip(rodBase, rodLength, bend, castSwing = 0) {
  const angle = -0.62 + castSwing * 0.9 + bend * 0.55; // radians from vertical-ish
  return {
    x: rodBase.x + Math.sin(angle + 0.9) * rodLength * (1 - bend * 0.16),
    y: rodBase.y - Math.cos(angle) * rodLength * (1 - bend * 0.22),
    angle,
  };
}
// Control point for the quadratic line curve. Slack line sags below the
// chord; a running fish pulls it into a taut arc above the water; high
// tension adds a fine shiver so danger is visible before it snaps.
export function lineCurve(tip, target, tension, time = 0) {
  const midX = (tip.x + target.x) / 2;
  const midY = (tip.y + target.y) / 2;
  const slack = Math.max(0, 0.55 - tension);
  const sag = slack * 130;
  const lift = Math.max(0, tension - 0.55) * 46;
  const shiver = tension > 0.78 ? Math.sin(time * 47) * (tension - 0.78) * 14 : 0;
  return { x: midX + shiver, y: midY + sag - lift };
}
export function pointOnLine(tip, control, target, t) {
  const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
  return { x: a * tip.x + b * control.x + c * target.x, y: a * tip.y + b * control.y + c * target.y };
}
// Splash particles when a fish breaks the surface: deterministic given rng.
export function makeSplash(rng, x, y, strength = 1) {
  const drops = [];
  const count = Math.round(26 * strength);
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const speed = (90 + rng() * 260) * strength;
    drops.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0, maxLife: 0.45 + rng() * 0.5, r: 1.6 + rng() * 3.2 });
  }
  return drops;
}
export function stepSplash(drops, dt) {
  for (const d of drops) { d.life += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 720 * dt; }
  return drops.filter(d => d.life < d.maxLife);
}
