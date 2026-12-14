// render-scene.js — sky, water and the little lantern boat. Three moods:
// Ember Shoals at dawn, Mangrove Channel by day, Moonlit Deep at night.
// The interface stays out of this frame; hud-panels draws over it.
import { drawFish } from './render-fish.js';

export const VIEW = { w: 1280, h: 720, waterY: 402 };
export const PALETTES = {
  shoals: { skyTop:'#2b3a6e', skyMid:'#b4526b', skyLow:'#ffb26b', sun:'#ffd9a0', sunY:0.52,
    waterTop:'#3e7d8c', waterMid:'#26586e', waterDeep:'#173a52', hill:'#3c4468', hillFar:'#6b5a7d' },
  channel: { skyTop:'#7ec8e8', skyMid:'#bfe6f2', skyLow:'#eaf7ee', sun:'#fff3c4', sunY:0.2,
    waterTop:'#4fae9b', waterMid:'#2f7f78', waterDeep:'#1d5658', hill:'#2e6b4f', hillFar:'#5d9773' },
  deep: { skyTop:'#060d2b', skyMid:'#12234f', skyLow:'#27406e', sun:'#f4f1de', sunY:0.26,
    waterTop:'#1d4470', waterMid:'#122f57', waterDeep:'#081a38', hill:'#0d1c3d', hillFar:'#1a2f57' },
};
export function drawSkyAndWater(ctx, zoneId, time, weatherId) {
  const p = PALETTES[zoneId] || PALETTES.shoals;
  const { w, h, waterY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(0.62, p.skyMid); sky.addColorStop(1, p.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, waterY + 2);
  if (zoneId === 'deep') drawStars(ctx, time);
  // sun / moon with halo
  const sunX = zoneId === 'channel' ? w * 0.78 : w * 0.7;
  const sunY = waterY * p.sunY + (zoneId === 'shoals' ? 90 : 0);
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, zoneId === 'deep' ? 'rgba(230,238,255,0.5)' : 'rgba(255,214,150,0.75)');
  halo.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = p.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, zoneId === 'deep' ? 34 : 46, 0, Math.PI * 2); ctx.fill();
  if (zoneId === 'deep') { // crescent shadow + craters
    ctx.fillStyle = p.skyMid;
    ctx.beginPath(); ctx.arc(sunX + 18, sunY - 8, 30, 0, Math.PI * 2); ctx.fill();
  }
  drawHills(ctx, p, zoneId, time);
  // water body
  const water = ctx.createLinearGradient(0, waterY, 0, h);
  water.addColorStop(0, p.waterTop); water.addColorStop(0.45, p.waterMid); water.addColorStop(1, p.waterDeep);
  ctx.fillStyle = water; ctx.fillRect(0, waterY, w, h - waterY);
  // sun glitter path
  ctx.save();
  ctx.globalAlpha = zoneId === 'channel' ? 0.35 : 0.55;
  ctx.fillStyle = p.sun;
  for (let i = 0; i < 46; i++) {
    const yy = waterY + 8 + i * 6.4;
    const spread = 26 + i * 4.6;
    const xx = sunX + Math.sin(time * 1.7 + i * 2.39) * spread * 0.55;
    const len = 14 + ((i * 37) % 44);
    ctx.globalAlpha = (zoneId === 'channel' ? 0.3 : 0.5) * (1 - i / 60);
    ctx.fillRect(xx - len / 2, yy, len, 2.4);
  }
  ctx.restore();
  // surface wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = waterY + 4 + row * 26 + Math.sin(x * 0.02 + time * (1.4 + row * 0.3) + row * 2) * 2.6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.5 - row * 0.11; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (weatherId === 'rain' || weatherId === 'squall') drawRain(ctx, time);
  return p;
}
function drawStars(ctx, time) {
  ctx.fillStyle = '#dfe9ff';
  for (let i = 0; i < 130; i++) {
    const x = (i * 173.3) % VIEW.w, y = (i * 97.7) % (VIEW.waterY - 60);
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 0.9 + i * 1.7));
    ctx.fillRect(x, y, i % 9 === 0 ? 2.6 : 1.6, i % 9 === 0 ? 2.6 : 1.6);
  }
  ctx.globalAlpha = 1;
}
function drawHills(ctx, p, zoneId, time) {
  const { w, waterY } = VIEW;
  ctx.fillStyle = p.hillFar;
  ctx.beginPath(); ctx.moveTo(0, waterY);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, waterY - 46 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(w, waterY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.hill;
  ctx.beginPath(); ctx.moveTo(0, waterY);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, waterY - 14 - Math.max(0, Math.sin(x * 0.004 + 5)) * 52);
  ctx.lineTo(w, waterY); ctx.closePath(); ctx.fill();
  if (zoneId === 'channel') { // mangrove silhouettes with prop roots
    ctx.strokeStyle = '#1e4d38'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const tx of [70, 150, 1130, 1210]) {
      ctx.beginPath(); ctx.moveTo(tx, waterY + 4); ctx.lineTo(tx + 8, waterY - 92); ctx.stroke();
      ctx.fillStyle = '#2e6b4f';
      for (const [ox, oy, r] of [[0, -118, 46], [-38, -96, 34], [40, -100, 36]]) {
        ctx.beginPath(); ctx.arc(tx + 8 + ox, waterY + oy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineWidth = 4;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(tx, waterY - 26);
        ctx.quadraticCurveTo(tx + s * 26, waterY - 8, tx + s * 34, waterY + 16); ctx.stroke();
      }
      ctx.lineWidth = 7;
    }
  }
  if (zoneId === 'shoals') { // dawn birds
    ctx.strokeStyle = 'rgba(40,36,70,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const bx = 150 + i * 92 + Math.sin(time * 0.4 + i) * 14;
      const by = 92 + (i % 3) * 30 + Math.sin(time * 1.3 + i * 2) * 5;
      const flap = Math.sin(time * 6 + i * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
    }
  }
}
function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(210,230,255,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149.7 + time * 320) % (VIEW.w + 80)) - 40;
    const y = (i * 83.1 + time * 560) % VIEW.h;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}
// Faint depth bands + labels, used in the bite frame so depth reads at a glance.
export function drawDepthBands(ctx, activeDepth) {
  const bands = [
    { id:'surface', label:'SURFACE', y0: VIEW.waterY, y1: VIEW.waterY + 92 },
    { id:'midwater', label:'MIDWATER', y0: VIEW.waterY + 92, y1: VIEW.waterY + 196 },
    { id:'deep', label:'DEEP', y0: VIEW.waterY + 196, y1: VIEW.h },
  ];
  for (const b of bands) {
    if (b.id === activeDepth) { ctx.fillStyle = 'rgba(255,214,120,0.13)'; ctx.fillRect(0, b.y0, VIEW.w, b.y1 - b.y0); }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.setLineDash([7, 9]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, b.y1); ctx.lineTo(VIEW.w, b.y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = b.id === activeDepth ? 'rgba(255,226,160,0.95)' : 'rgba(255,255,255,0.55)';
    ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(b.label, 22, b.y0 + 30);
  }
}
// Ambient fish cruising their bands, labelled in the bite frame.
export function drawAmbientFish(ctx, fishList, time, labelled) {
  for (const f of fishList) {
    const x = f.x + Math.sin(time * f.speed + f.phase) * 46;
    const dir = Math.cos(time * f.speed + f.phase) >= 0 ? 1 : -1;
    drawFish(ctx, f.species, x, f.y + Math.sin(time * 1.6 + f.phase) * 7, f.size,
      { dir, time, phase: f.phase, silhouette: !labelled });
    if (labelled) {
      ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
      const label = f.species.name;
      const wdt = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(8,20,34,0.72)';
      roundRect(ctx, x - wdt / 2, f.y - f.size * 0.34 - 40, wdt, 28, 9); ctx.fill();
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, x, f.y - f.size * 0.34 - 20);
    }
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// The boat, the angler (face, scarf, hat), the lantern and its reflection.
// Returns the rod-base hand position for line-and-rod maths.
export function drawBoatAndAngler(ctx, time, lean = 0) {
  const bob = Math.sin(time * 1.5) * 4;
  const bx = 330, by = VIEW.waterY + 26 + bob;
  // lantern glow + reflection column
  const glow = ctx.createRadialGradient(bx - 128, by - 96, 4, bx - 128, by - 96, 150);
  glow.addColorStop(0, 'rgba(255,196,96,0.55)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow; ctx.fillRect(bx - 290, by - 260, 320, 320);
  ctx.fillStyle = 'rgba(255,196,96,0.35)';
  for (let i = 0; i < 12; i++) {
    const yy = by + 34 + i * 13, len = 34 - i * 1.6;
    ctx.globalAlpha = 0.4 - i * 0.028;
    ctx.fillRect(bx - 128 - len / 2 + Math.sin(time * 2.2 + i * 1.9) * 7, yy, len, 3);
  }
  ctx.globalAlpha = 1;
  // hull reflection
  ctx.fillStyle = 'rgba(10,24,40,0.35)';
  ctx.beginPath(); ctx.ellipse(bx, by + 52, 168, 17, 0, 0, Math.PI * 2); ctx.fill();
  // hull
  const hull = ctx.createLinearGradient(0, by - 16, 0, by + 46);
  hull.addColorStop(0, '#8a5a36'); hull.addColorStop(1, '#5b3a22');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(bx - 178, by - 18);
  ctx.quadraticCurveTo(bx - 150, by + 40, bx - 84, by + 44);
  ctx.lineTo(bx + 108, by + 44);
  ctx.quadraticCurveTo(bx + 168, by + 36, bx + 186, by - 26);
  ctx.quadraticCurveTo(bx, by - 2, bx - 178, by - 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3f2817'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(bx - 160 + i * 8, by + 2 + i * 13);
    ctx.quadraticCurveTo(bx, by + 16 + i * 12, bx + 162 - i * 10, by - 6 + i * 13); ctx.stroke();
  }
  ctx.fillStyle = '#c98d4e'; ctx.fillRect(bx - 178, by - 24, 364, 10); // gunwale
  // creel basket with fish tails
  ctx.fillStyle = '#a8763e';
  ctx.beginPath(); ctx.moveTo(bx - 96, by - 22); ctx.lineTo(bx - 34, by - 22);
  ctx.lineTo(bx - 42, by + 14); ctx.lineTo(bx - 88, by + 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c5527'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(bx - 94 + i * 3, by - 12 + i * 9); ctx.lineTo(bx - 36 - i * 3, by - 12 + i * 9); ctx.stroke(); }
  // lantern post + lantern
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx - 128, by - 18); ctx.lineTo(bx - 128, by - 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 128, by - 118); ctx.quadraticCurveTo(bx - 104, by - 128, bx - 96, by - 108); ctx.stroke();
  const sway = Math.sin(time * 1.8) * 3;
  ctx.save(); ctx.translate(bx - 96 + sway, by - 88);
  ctx.fillStyle = '#2e2a33'; roundRect(ctx, -17, -24, 34, 8, 3); ctx.fill();
  const lamp = ctx.createRadialGradient(0, 2, 2, 0, 2, 26);
  lamp.addColorStop(0, '#fff3c4'); lamp.addColorStop(0.55, '#ffb84d'); lamp.addColorStop(1, '#e07f2e');
  ctx.fillStyle = lamp; roundRect(ctx, -14, -16, 28, 38, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(46,42,51,0.8)'; ctx.lineWidth = 2.4;
  roundRect(ctx, -14, -16, 28, 38, 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 22); ctx.stroke();
  ctx.restore();
  // angler: seated, leaning into the fight
  const ax = bx + 46, ay = by - 22;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean * 0.1);
  ctx.strokeStyle = '#31435f'; ctx.lineWidth = 17; // legs
  ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(38, 2); ctx.lineTo(52, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(24, 8); ctx.lineTo(34, 24); ctx.stroke();
  const coat = ctx.createLinearGradient(0, -96, 0, 0);
  coat.addColorStop(0, '#c8553d'); coat.addColorStop(1, '#9c3d2c');
  ctx.fillStyle = coat; // torso
  ctx.beginPath();
  ctx.moveTo(-24, 2); ctx.quadraticCurveTo(-30, -58, -12, -88);
  ctx.quadraticCurveTo(10, -100, 24, -84);
  ctx.quadraticCurveTo(30, -44, 22, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-24, -14, 48, 9); // belt
  // scarf, fluttering
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(-14, -92); ctx.quadraticCurveTo(4, -102, 20, -90);
  ctx.quadraticCurveTo(4, -80, -14, -82); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  const flutter = Math.sin(time * 5.2) * 6;
  ctx.moveTo(-12, -88);
  ctx.quadraticCurveTo(-44, -84 + flutter, -62, -66 + flutter * 1.6);
  ctx.quadraticCurveTo(-40, -62, -16, -72); ctx.closePath(); ctx.fill();
  // head with face
  ctx.fillStyle = '#f0b98a';
  ctx.beginPath(); ctx.arc(4, -112, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b3a22'; // hair under hat
  ctx.beginPath(); ctx.arc(-4, -118, 17, Math.PI * 0.7, Math.PI * 1.65); ctx.fill();
  ctx.fillStyle = '#20303f'; // eye + brow
  ctx.beginPath(); ctx.arc(15, -114, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20303f'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(9, -122); ctx.lineTo(20, -120); ctx.stroke();
  ctx.strokeStyle = '#a8643c'; // nose + determined smile
  ctx.beginPath(); ctx.moveTo(24, -110); ctx.lineTo(27, -104); ctx.lineTo(23, -102); ctx.stroke();
  ctx.beginPath(); ctx.arc(14, -100, 7, 0.25, 1.9); ctx.stroke();
  ctx.fillStyle = 'rgba(232,120,90,0.55)'; // cheek
  ctx.beginPath(); ctx.arc(10, -103, 5.5, 0, Math.PI * 2); ctx.fill();
  // hat
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(2, -128, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -128, 19, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8553d'; ctx.fillRect(-17, -133, 38, 6);
  // arms to the rod grip
  ctx.strokeStyle = '#b34a34'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(16, -76); ctx.quadraticCurveTo(46, -62, 66, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -64); ctx.quadraticCurveTo(36, -48, 56, -32); ctx.stroke();
  ctx.fillStyle = '#f0b98a';
  ctx.beginPath(); ctx.arc(67, -43, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(57, -31, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { x: ax + 67, y: ay - 43, boatX: bx, boatY: by };
}
