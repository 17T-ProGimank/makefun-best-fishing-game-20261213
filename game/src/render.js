// Canvas scene rendering: sky, islands, water, boat + angler, line, fish, particles.
// HUD and panels live in hud.js; this file only paints the world.
import { W, H, WATER_Y, ANGLER, zoneOf } from './world.js';
import { clamp } from './rng.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, { size = 16, color = '#fff', weight = 700, align = 'left', font = 'system-ui, sans-serif', shadow = true } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(4,10,20,0.55)'; ctx.fillText(str, x + 1.5, y + 1.5); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

function gradient(ctx, y0, y1, stops) {
  const gr = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}

function drawSky(ctx, g) {
  const z = zoneOf(g);
  ctx.fillStyle = gradient(ctx, 0, WATER_Y, z.sky);
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Stars (deep zone) / drifting clouds (others), seeded positions so shots are stable.
  if (g.zone === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W, y = 66 + ((i * 97.7) % 240);
      const tw = 0.5 + 0.5 * Math.sin(g.t * 2 + i);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.6 : 1.6, i % 7 === 0 ? 2.6 : 1.6);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = g.zone === 0 ? 'rgba(255,190,160,0.35)' : 'rgba(255,255,255,0.30)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 260 + g.t * 7) % (W + 260)) - 130, y = 92 + (i % 3) * 44;
      for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
        ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.7, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Sun / moon with halo.
  const sunX = g.zone === 2 ? 1010 : 980;
  const halo = ctx.createRadialGradient(sunX, z.sunY, 8, sunX, z.sunY, 150);
  halo.addColorStop(0, g.zone === 2 ? 'rgba(200,220,255,0.55)' : 'rgba(255,190,110,0.65)');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 160, z.sunY - 160, 320, 320);
  ctx.fillStyle = z.sun;
  ctx.beginPath(); ctx.arc(sunX, z.sunY, g.zone === 2 ? 34 : 44, 0, Math.PI * 2); ctx.fill();
  if (g.zone === 2) { // moon craters + crescent shade
    ctx.fillStyle = 'rgba(160,175,210,0.5)';
    for (const [dx, dy, r] of [[-10, -6, 7], [12, 10, 5], [4, -16, 4]]) { ctx.beginPath(); ctx.arc(sunX + dx, z.sunY + dy, r, 0, Math.PI * 2); ctx.fill(); }
  }
  // Birds.
  ctx.strokeStyle = 'rgba(20,16,40,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 310 + g.t * 26) % (W + 120)) - 60, by = 120 + (i % 3) * 34 + Math.sin(g.t * 2 + i * 2) * 5;
    const flap = Math.sin(g.t * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  // Distant island silhouettes + harbor lantern tower (lit after victory).
  ctx.fillStyle = z.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 356); ctx.quadraticCurveTo(180, 300, 360, 352);
  ctx.quadraticCurveTo(560, 292, 760, 350); ctx.quadraticCurveTo(980, 306, 1280, 358);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = z.hill2;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 382); ctx.quadraticCurveTo(300, 338, 620, 380);
  ctx.quadraticCurveTo(940, 340, 1280, 386); ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  if (g.zone === 1) drawMangroves(ctx, g, z);
  // Lantern tower on the right headland.
  const lx = 1176, ly = 348;
  ctx.fillStyle = '#1c1430';
  ctx.fillRect(lx - 11, ly - 74, 22, 74);
  ctx.beginPath(); ctx.moveTo(lx - 17, ly - 74); ctx.lineTo(lx, ly - 98); ctx.lineTo(lx + 17, ly - 74); ctx.closePath(); ctx.fill();
  const lit = g.lanternLit || g.zone === 2;
  ctx.fillStyle = lit ? '#ffd166' : '#5a5170';
  ctx.fillRect(lx - 7, ly - 70, 14, 16);
  if (lit) {
    const beam = ctx.createRadialGradient(lx, ly - 62, 4, lx, ly - 62, 130);
    beam.addColorStop(0, 'rgba(255,209,102,0.5)'); beam.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = beam; ctx.fillRect(lx - 140, ly - 200, 280, 280);
  }
}

function drawMangroves(ctx, g, z) {
  ctx.strokeStyle = '#07271c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const bx of [60, 150, 1080, 1190]) {
    ctx.beginPath(); ctx.moveTo(bx, WATER_Y + 6); ctx.quadraticCurveTo(bx + 8, 330, bx - 6, 268); ctx.stroke();
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, WATER_Y); ctx.quadraticCurveTo(bx + s * 30, WATER_Y - 26, bx + s * 44, WATER_Y + 8); ctx.stroke(); }
    ctx.lineWidth = 7;
    ctx.fillStyle = '#0d4d33';
    for (const [dx, dy, r] of [[0, 250, 52], [-42, 272, 38], [42, 270, 40]]) {
      ctx.beginPath(); ctx.ellipse(bx + dx, dy, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(183,217,119,0.5)';
    ctx.beginPath(); ctx.ellipse(bx - 14, 238, 30, 14, -0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, g) {
  const z = zoneOf(g);
  ctx.fillStyle = gradient(ctx, WATER_Y, H, z.sea);
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun/moon glitter path.
  const sunX = g.zone === 2 ? 1010 : 980;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6.4;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(g.t * 2.4 + i) * 7;
    ctx.fillStyle = g.zone === 2 ? 'rgba(190,215,255,0.5)' : 'rgba(255,190,120,0.55)';
    ctx.globalAlpha = 0.55 - i * 0.009;
    ctx.fillRect(x, y, 16 + (i % 5) * 7, 2.6);
  }
  ctx.globalAlpha = 1;
  // Moving wave strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 22 + row * 40;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x / 90 + g.t * 1.7 + row * 1.9) * 3.4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Underwater light rays + rising bubbles.
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(g.t * 0.6 + i) * 16;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 54, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 20, H); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,245,255,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const x = (i * 211.7) % W;
    const y = H - ((g.t * (14 + (i % 5) * 5) + i * 61) % (H - WATER_Y - 18));
    ctx.beginPath(); ctx.arc(x + Math.sin(g.t * 3 + i) * 4, y, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  // Kelp / reef silhouettes along the bottom.
  ctx.strokeStyle = 'rgba(6,30,28,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 145;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(g.t + i) * 16, H - 62, x + Math.sin(g.t * 1.3 + i * 2) * 26, H - 116 - (i % 3) * 26);
    ctx.stroke();
  }
  // Surface highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, WATER_Y - 1.5, W, 3);
}

// A fish drawn facing +x when dir=1. size = body length in px.
export function drawFish(ctx, species, x, y, size, dir = 1, opts = {}) {
  const { alpha = 1, silhouette = false, wiggle = 0, angle = 0 } = opts;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const L = size, Hh = size * 0.42;
  const wag = Math.sin(wiggle) * size * 0.07;
  const body = silhouette ? 'rgba(8,24,38,0.78)' : species.body;
  const belly = silhouette ? 'rgba(8,24,38,0.78)' : species.belly;
  const fin = silhouette ? 'rgba(8,24,38,0.85)' : species.fin;
  // Tail.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * 0.72 + wag, -L * 0.66, -Hh * 0.86 + wag);
  ctx.quadraticCurveTo(-L * 0.52, wag * 0.4, -L * 0.66, Hh * 0.86 + wag);
  ctx.quadraticCurveTo(-L * 0.62, Hh * 0.72 + wag, -L * 0.38, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.38);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.22, -Hh * 0.36);
  ctx.quadraticCurveTo(0, -Hh * 0.5, -L * 0.18, -Hh * 0.38);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.62, L * 0.28, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.16, L * 0.54, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.2, L * 0.26, Hh * 0.44);
  ctx.quadraticCurveTo(-L * 0.12, Hh * 0.6, -L * 0.44, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.save(); ctx.clip();
    if (species.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(10,20,30,0.28)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.26 + i * L * 0.17, -Hh * 0.62, L * 0.07, Hh * 1.24);
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 9; i++) {
        const sx = -L * 0.34 + ((i * 37) % 70) / 100 * L, sy = -Hh * 0.3 + ((i * 53) % 55) / 100 * Hh;
        ctx.beginPath(); ctx.arc(sx, sy, size * 0.035, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.pattern === 'patches') {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (const [px, py, pr] of [[-0.16, -0.12, 0.16], [0.14, 0.1, 0.13], [0.3, -0.18, 0.09]]) {
        ctx.beginPath(); ctx.ellipse(px * L, py * Hh, pr * L, pr * Hh, 0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      const glow = ctx.createRadialGradient(L * 0.05, 0, 2, L * 0.05, 0, L * 0.42);
      glow.addColorStop(0, 'rgba(255,240,170,0.85)'); glow.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = glow; ctx.fillRect(-L * 0.5, -Hh, L, Hh * 2);
      ctx.fillStyle = '#fff6c8';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-L * 0.24 + i * L * 0.16, Hh * 0.08, size * 0.04, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    // Pectoral fin.
    ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath();
    ctx.moveTo(L * 0.08, Hh * 0.12);
    ctx.quadraticCurveTo(-L * 0.08, Hh * 0.55 + wag * 0.5, L * 0.16, Hh * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alpha;
    // Gill + eye + mouth.
    ctx.strokeStyle = 'rgba(10,20,30,0.4)'; ctx.lineWidth = Math.max(1.6, size * 0.022);
    ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.34, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, size * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101820'; ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.14, size * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,30,0.55)';
    ctx.beginPath(); ctx.moveTo(L * 0.54, Hh * 0.06); ctx.quadraticCurveTo(L * 0.46, Hh * 0.14, L * 0.4, Hh * 0.1); ctx.stroke();
    if (species.pattern === 'whiskers') {
      ctx.strokeStyle = 'rgba(240,230,210,0.9)'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.5, Hh * 0.1);
        ctx.quadraticCurveTo(L * 0.68, Hh * (0.1 + s * 0.22), L * 0.8, Hh * (0.16 + s * 0.34)); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function rodTip(g) {
  const bend = g.phase === 'fight' ? clamp(g.fight.tension, 0, 1) * 46 : g.phase === 'charge' ? g.power * 30 : 8;
  return { x: ANGLER.x + 128 - bend * 0.55, y: ANGLER.y - 168 + bend, bend };
}

function drawBoatAndAngler(ctx, g) {
  const bob = Math.sin(g.t * 1.6) * 3.4;
  const deckY = ANGLER.y + bob;
  // Hull.
  ctx.fillStyle = '#6b3b26';
  ctx.beginPath();
  ctx.moveTo(96, deckY + 6); ctx.lineTo(452, deckY + 6);
  ctx.quadraticCurveTo(428, deckY + 58, 356, deckY + 70);
  ctx.lineTo(180, deckY + 70); ctx.quadraticCurveTo(116, deckY + 56, 96, deckY + 6);
  ctx.fill();
  ctx.fillStyle = '#8a5133'; ctx.fillRect(96, deckY - 2, 356, 12);
  ctx.fillStyle = '#a86a42';
  for (let i = 0; i < 6; i++) ctx.fillRect(112 + i * 58, deckY + 16, 46, 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(274, deckY + 76, 196, 12, 0, 0, Math.PI); ctx.stroke();
  // Mast + lantern + creel crate + barrel.
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(150, deckY); ctx.lineTo(150, deckY - 150); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, deckY - 150); ctx.lineTo(430, deckY - 4); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(150, deckY - 138, 3, 150, deckY - 138, 54);
  lampGlow.addColorStop(0, 'rgba(255,205,110,0.8)'); lampGlow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(92, deckY - 196, 116, 116);
  ctx.fillStyle = '#2c1c10'; ctx.fillRect(141, deckY - 152, 18, 26);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(145, deckY - 148, 10, 17);
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(356, deckY - 34, 62, 34);
  ctx.strokeStyle = '#4a2c1a'; ctx.lineWidth = 3; ctx.strokeRect(356, deckY - 34, 62, 34);
  ctx.beginPath(); ctx.moveTo(356, deckY - 17); ctx.lineTo(418, deckY - 17); ctx.stroke();
  if (g.creelCount > 0) drawFish(ctx, { body: '#c9a24b', belly: '#f2dfa7', fin: '#8a6a24', pattern: 'stripes' }, 387, deckY - 40, 58, 1, { wiggle: g.t * 7 });
  ctx.fillStyle = '#5d3a22';
  ctx.beginPath(); ctx.ellipse(196, deckY - 22, 24, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33200f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(196, deckY - 22, 24, 24, 0, 0, Math.PI * 2); ctx.stroke();
  // Angler: legs, coat, head + hat, arms to the rod.
  const ax = ANGLER.x, ay = deckY;
  const lean = g.phase === 'fight' ? -8 - g.fight.tension * 10 : g.phase === 'charge' ? -g.power * 12 : 0;
  ctx.strokeStyle = '#24344d'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 16, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 52); ctx.lineTo(ax + 24, ay); ctx.stroke();
  ctx.fillStyle = '#141c2c';
  ctx.fillRect(ax - 26, ay - 6, 24, 8); ctx.fillRect(ax + 14, ay - 6, 26, 8); // boots
  ctx.fillStyle = '#c9542e'; // ember-orange coat
  ctx.beginPath();
  ctx.moveTo(ax - 20, ay - 46); ctx.quadraticCurveTo(ax - 24 + lean, ay - 104, ax - 6 + lean, ay - 118);
  ctx.lineTo(ax + 22 + lean, ay - 114); ctx.quadraticCurveTo(ax + 28, ay - 80, ax + 22, ay - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a03e20'; ctx.fillRect(ax - 20, ay - 58, 44, 9); // belt
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(ax + 8 + lean, ay - 132, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a5e'; // wide hat
  ctx.beginPath(); ctx.ellipse(ax + 8 + lean, ay - 144, 30, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 6 + lean, ay - 152, 17, 11, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(ax - 10 + lean, ay - 149, 34, 4);
  // Rod: butt at hands, bent tip.
  const tip = rodTip(g);
  const handX = ax + 34 + lean, handY = ay - 96;
  ctx.strokeStyle = '#3a2415'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean, ay - 78); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(handX + 78, handY - 62 - tip.bend * 0.4, tip.x, tip.y + bob);
  ctx.stroke();
  // Arms over the rod.
  ctx.strokeStyle = '#c9542e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 16 + lean, ay - 108); ctx.quadraticCurveTo(ax + 40, ay - 104, handX + 16, handY + 4); ctx.stroke();
  ctx.strokeStyle = '#b34a28';
  ctx.beginPath(); ctx.moveTo(ax + 12 + lean, ay - 100); ctx.quadraticCurveTo(ax + 30, ay - 84, handX - 4, handY + 8); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(handX + 16, handY + 4, 7, 0, Math.PI * 2); ctx.fill();
  // Reel.
  ctx.fillStyle = '#d9b45a'; ctx.beginPath(); ctx.arc(handX + 2, handY + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6a24'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(handX + 2, handY + 14, 9, 0, Math.PI * 2); ctx.stroke();
  return { tip: { x: tip.x, y: tip.y + bob }, bob };
}

function drawLineAndBobber(ctx, g, tip) {
  ctx.lineCap = 'round';
  const lineTo = (x, y, sag) => {
    ctx.strokeStyle = 'rgba(240,248,255,0.92)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) + sag, x, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,40,60,0.35)'; ctx.lineWidth = 4.4;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y + 2);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) + sag + 2, x, y + 2);
    ctx.stroke(); ctx.globalAlpha = 1;
  };
  if (g.phase === 'aim' || g.phase === 'charge') {
    // Aim marker + dotted cast arc preview.
    const tx = g.phase === 'charge' ? clamp(ANGLER.x + 240 + g.power * 620, 520, 1190) : g.aimX;
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, WATER_Y - 250, tx, WATER_Y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 4, 30 + Math.sin(g.t * 4) * 4, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(tx, WATER_Y - 26); ctx.lineTo(tx - 8, WATER_Y - 40); ctx.lineTo(tx + 8, WATER_Y - 40); ctx.closePath(); ctx.fill();
    lineTo(tip.x + 16, tip.y + 34 + Math.sin(g.t * 3) * 3, 26); // dangling lure
    ctx.fillStyle = '#ff6b4a'; ctx.beginPath(); ctx.arc(tip.x + 16, tip.y + 40 + Math.sin(g.t * 3) * 3, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (g.bobber && g.phase === 'fly') {
    lineTo(g.bobber.x, g.bobber.y, 30);
    drawBobber(ctx, g.bobber.x, g.bobber.y);
  } else if (g.bobber && (g.phase === 'wait' || g.phase === 'bite')) {
    const dip = g.phase === 'bite' ? 13 : Math.sin(g.t * 3.2) * 3;
    lineTo(g.bobber.x, g.bobber.y + dip, 42);
    drawBobber(ctx, g.bobber.x, g.bobber.y + dip);
    // Lure hanging under the bobber at chosen depth.
    const lureY = WATER_Y + 34 + g.depth * 58;
    ctx.strokeStyle = 'rgba(240,248,255,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(g.bobber.x, g.bobber.y + dip + 8); ctx.lineTo(g.bobber.x, lureY); ctx.stroke();
    ctx.fillStyle = ['#ff9d6b', '#d9c6ff', '#8ff5e2'][g.bait];
    ctx.beginPath(); ctx.ellipse(g.bobber.x, lureY + 5, 5, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    if (g.phase === 'bite') {
      const pulse = 1 + Math.sin(g.t * 18) * 0.14;
      ctx.save(); ctx.translate(g.bobber.x, WATER_Y - 58); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7a3c00'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(ctx, '!', 0, 2, { size: 36, color: '#5c2c00', align: 'center' });
      ctx.restore();
    }
  } else if (g.fight) {
    const f = g.fight;
    const mouthX = f.x - 46, mouthY = f.y - 4;
    lineTo(mouthX, mouthY, clamp(60 - f.tension * 70, 2, 60));
  }
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#e83a2e';
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff8ee';
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,30,0.5)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e83a2e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 20); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 22, 4, 0, Math.PI * 2); ctx.fill();
}

export function drawScene(ctx, g, speciesByIdFn) {
  drawSky(ctx, g);
  drawWater(ctx, g);
  // Approaching shadows under the bobber.
  for (const s of g.shadows) {
    const sp = speciesByIdFn(s.speciesId);
    drawFish(ctx, sp, s.x, s.y, 92 + sp.rarity * 16, s.dir, { silhouette: true, wiggle: g.t * 7 + s.wob });
  }
  // Ambient background fish for depth.
  for (let i = 0; i < 4; i++) {
    const x = ((i * 379 + g.t * (12 + i * 4)) % (W + 240)) - 120;
    const y = WATER_Y + 150 + i * 44;
    drawFish(ctx, { body: '#000', belly: '#000', fin: '#000', pattern: 'plain' }, x, y, 64 + i * 10, 1, { silhouette: true, alpha: 0.4, wiggle: g.t * 5 + i * 2 });
  }
  const { tip } = drawBoatAndAngler(ctx, g);
  // The hooked fish: big, coloured, unmistakable.
  if (g.fight) {
    const f = g.fight;
    const size = clamp(120 + f.weight * 13, 130, 300);
    const angle = f.leap > 0.05 ? -0.5 * f.leap : Math.sin(f.t * 4) * 0.08;
    if (f.leap > 0.1) { // spray crown under a leaping fish
      ctx.strokeStyle = 'rgba(230,248,255,0.85)'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(f.x + i * 22, WATER_Y + 4);
        ctx.quadraticCurveTo(f.x + i * 34, WATER_Y - 34 - Math.abs(i) * -6, f.x + i * 48, WATER_Y + 6);
        ctx.stroke();
      }
    }
    drawFish(ctx, f.species, f.x, f.y, size, -1, { wiggle: g.t * 11, angle });
    // Name tag on the hooked fish.
    const label = `${f.species.name} · ${f.weight} kg`;
    ctx.font = '800 17px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(6,16,28,0.72)';
    rr(ctx, f.x - tw / 2, f.y - size * 0.34 - 40, tw, 30, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, label, f.x, f.y - size * 0.34 - 24, { size: 17, align: 'center', color: '#ffe9a8' });
  }
  drawLineAndBobber(ctx, g, tip);
  // Ripples + particles.
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(230,248,255,${0.65 * (1 - r.t / 1.4)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.floaters) {
    ctx.globalAlpha = clamp(1 - f.t / 2.6, 0, 1);
    text(ctx, f.text, f.x, f.y, { size: 21, color: f.color, align: 'center', weight: 900 });
  }
  ctx.globalAlpha = 1;
}
