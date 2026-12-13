// render-scene.js — sky, hills, water, boat: the stage the fish perform on.
// Three zones, three moods: dawn ember, green mangrove shade, moonlit deep.
// The underwater half is always visible (depth bands labelled, species-
// coloured fish cruising their band) because choosing a depth is a decision
// the player should SEE, not a menu number.

import { zoneById, speciesById } from './species-data.js';
import { moonPhase } from './weather-and-tides.js';
import { drawFish } from './render-fish.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 408;
export const BAND_Y = { surface: 452, mid: 528, deep: 612 };
export const ROD_TIP = { x: 372, y: 238 };

function skyGradient(ctx, colours) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, colours[0]);
  grad.addColorStop(0.45, colours[1]);
  grad.addColorStop(0.78, colours[2]);
  grad.addColorStop(1, colours[3]);
  return grad;
}

function drawSun(ctx, zoneId, t) {
  if (zoneId === 'shoals') {
    const x = 930, y = 318;
    const halo = ctx.createRadialGradient(x, y, 10, x, y, 260);
    halo.addColorStop(0, 'rgba(255,214,140,0.85)');
    halo.addColorStop(0.35, 'rgba(255,160,90,0.35)');
    halo.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 280, y - 280, 560, 560);
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7dd';
    ctx.beginPath();
    ctx.arc(x, y, 40, 0, Math.PI * 2);
    ctx.fill();
  } else if (zoneId === 'mangrove') {
    const x = 1080, y = 110;
    const halo = ctx.createRadialGradient(x, y, 8, x, y, 170);
    halo.addColorStop(0, 'rgba(255,252,210,0.8)');
    halo.addColorStop(1, 'rgba(255,252,210,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 180, y - 180, 360, 360);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(ctx, day) {
  const { fullness, name } = moonPhase(day);
  const x = 1146, y = 158, r = 42;
  const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.4);
  halo.addColorStop(0, 'rgba(200,222,255,0.4)');
  halo.addColorStop(1, 'rgba(200,222,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  ctx.fillStyle = '#eef4ff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Shadow disc carves the phase; fullness 1 leaves the moon whole.
  const shadow = (1 - fullness) * r * 1.7;
  if (shadow > 2) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#0d1b3a';
    ctx.beginPath();
    ctx.arc(x - r * 1.7 + shadow, y - 4, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(220,234,255,0.9)';
  ctx.font = '600 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y + r + 26);
  ctx.textAlign = 'left';
}

function drawStars(ctx, t) {
  ctx.fillStyle = 'rgba(230,240,255,0.85)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 + 41) % W;
    const y = (i * 97 + 23) % 300;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * (1 - y / 340);
    ctx.fillRect(x, y, i % 5 === 0 ? 2.6 : 1.6, i % 5 === 0 ? 2.6 : 1.6);
  }
  ctx.globalAlpha = 1;
}

function hillLayer(ctx, colour, baseY, amp, seedOff) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp
      - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
}

function drawMangroves(ctx, t) {
  // Root tangles and canopy blobs framing the channel.
  for (const [x, s] of [[70, 1.15], [1150, 1.3], [980, 0.8]]) {
    ctx.strokeStyle = '#1c4633';
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 16 * s, SURFACE_Y + 6);
      ctx.quadraticCurveTo(x + i * 30 * s, SURFACE_Y - 70 * s, x + i * 8 * s, SURFACE_Y - 150 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#26573f';
    for (const [cx, cy, cr] of [[0, -190, 86], [-70, -160, 60], [72, -164, 64], [0, -232, 58]]) {
      ctx.beginPath();
      ctx.arc(x + cx * s, SURFACE_Y + cy * s, cr * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(143,208,178,0.5)';
    for (const [cx, cy, cr] of [[-30, -205, 34], [38, -188, 28]]) {
      ctx.beginPath();
      ctx.arc(x + cx * s, SURFACE_Y + cy * s, cr * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Hanging vines with a slow sway.
  ctx.strokeStyle = 'rgba(38,87,63,0.45)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const x = 240 + i * 140;
    const sway = Math.sin(t * 0.6 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, 60 + (i % 3) * 26);
    ctx.quadraticCurveTo(x + sway, 190, x + sway * 1.6, 300 + (i % 2) * 40);
    ctx.stroke();
  }
}

function drawWater(ctx, zone, t) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, zone.water[0]);
  grad.addColorStop(0.45, zone.water[1]);
  grad.addColorStop(1, zone.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Light shafts slanting into the water.
  ctx.save();
  ctx.globalAlpha = zone.id === 'deep' ? 0.07 : 0.13;
  ctx.fillStyle = zone.surface;
  for (let i = 0; i < 6; i++) {
    const x = 180 + i * 200 + Math.sin(t * 0.3 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 54, SURFACE_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Depth bands: dashed guides + labels the player fishes by.
  ctx.font = '700 16px Georgia, serif';
  for (const [depth, y] of Object.entries(BAND_Y)) {
    ctx.strokeStyle = 'rgba(220,240,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(392, y);
    ctx.lineTo(W - 16, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(230,244,255,0.85)';
    ctx.fillText(depth.toUpperCase(), W - 92, y - 8);
  }

  // Surface line with moving sparkle.
  ctx.strokeStyle = zone.surface;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + t * 1.6) * 2.4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 211 + Math.floor(t * 26)) % W;
    const y = SURFACE_Y + 6 + (i * 37) % 26;
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + i * 2.3));
    ctx.fillRect(x, y, 16, 2.4);
  }
  ctx.globalAlpha = 1;
}

function drawSeabed(ctx, zoneId, t) {
  // Rocks and weed along the bottom; mangrove roots reach down.
  ctx.fillStyle = 'rgba(6,18,32,0.55)';
  for (const [x, w, h] of [[430, 150, 34], [760, 210, 44], [1090, 180, 38]]) {
    ctx.beginPath();
    ctx.ellipse(x, H - 58, w / 2, h, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = zoneId === 'deep' ? 'rgba(90,160,220,0.5)' : 'rgba(70,190,140,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 420 + i * 54;
    const sway = Math.sin(t * 0.9 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H - 62);
    ctx.quadraticCurveTo(x + sway, H - 112, x + sway * 1.7, H - 148 - (i % 3) * 16);
    ctx.stroke();
  }
}

function drawHotSpots(ctx, state, t) {
  // Reading the water: expanding rings + a circling bird mark the hot spot.
  for (const spot of state.hotSpots) {
    for (let ring = 0; ring < 3; ring++) {
      const phase = (t * 0.45 + ring / 3) % 1;
      ctx.strokeStyle = `rgba(255,240,200,${0.75 * (1 - phase)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(spot.x, SURFACE_Y + 4, spot.radius * (0.3 + phase * 0.85), 9 + phase * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rising bubbles under the ring.
    ctx.fillStyle = 'rgba(230,248,255,0.8)';
    for (let i = 0; i < 5; i++) {
      const bx = spot.x + Math.sin(i * 2.4 + t) * spot.radius * 0.4;
      const by = SURFACE_Y + 44 - ((t * 26 + i * 19) % 40);
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // The bird that gives it away.
    const bx = spot.x + Math.cos(t * 0.8) * 58;
    const by = SURFACE_Y - 128 + Math.sin(t * 1.7) * 9;
    const flap = Math.sin(t * 9) * 9;
    ctx.strokeStyle = 'rgba(20,26,44,0.9)';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 17, by - flap);
    ctx.quadraticCurveTo(bx - 6, by + 4, bx, by);
    ctx.quadraticCurveTo(bx + 6, by + 4, bx + 17, by - flap);
    ctx.stroke();
  }
}

function drawSwimmers(ctx, view) {
  for (const swimmer of view.swimmers || []) {
    const species = speciesById(swimmer.speciesId);
    if (!species) continue;
    drawFish(ctx, species, swimmer.x, swimmer.y, swimmer.len, {
      flip: swimmer.flip, alpha: swimmer.alpha ?? 0.92,
      swim: view.t * 1.4 + swimmer.x * 0.01, angle: swimmer.angle || 0,
    });
    if (swimmer.label) {
      ctx.font = '700 17px Georgia, serif';
      ctx.textAlign = 'center';
      const w = ctx.measureText(swimmer.label).width + 18;
      ctx.fillStyle = 'rgba(8,20,38,0.72)';
      ctx.beginPath();
      ctx.roundRect(swimmer.x - w / 2, swimmer.y - swimmer.len * 0.42 - 30, w, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#eaf4ff';
      ctx.fillText(swimmer.label, swimmer.x, swimmer.y - swimmer.len * 0.42 - 12);
      ctx.textAlign = 'left';
    }
  }
}

export function drawBoat(ctx, t, rodBend = 0, lanternLevel = 0) {
  const bob = Math.sin(t * 1.1) * 3;
  ctx.save();
  ctx.translate(0, bob);
  // Lantern glow on the stern post — the thing you are saving to relight.
  const glowR = 90 + lanternLevel * 26;
  const glow = ctx.createRadialGradient(96, 300, 4, 96, 300, glowR);
  glow.addColorStop(0, 'rgba(255,196,92,0.75)');
  glow.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(96 - glowR, 300 - glowR, glowR * 2, glowR * 2);

  // Hull.
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath();
  ctx.moveTo(46, 392);
  ctx.lineTo(338, 392);
  ctx.quadraticCurveTo(318, 438, 262, 450);
  ctx.lineTo(112, 450);
  ctx.quadraticCurveTo(62, 436, 46, 392);
  ctx.fill();
  ctx.fillStyle = '#7a4e30';
  ctx.fillRect(46, 384, 292, 14);
  ctx.strokeStyle = 'rgba(30,18,10,0.5)';
  ctx.lineWidth = 2;
  for (const y of [406, 422, 436]) {
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(322, y - 4);
    ctx.stroke();
  }
  // Reflection shimmer.
  ctx.fillStyle = 'rgba(255,196,92,0.35)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(70 + i * 12, 458 + i * 9, 44 - i * 5, 3);
  }

  // Stern lantern post + lantern.
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(96, 392);
  ctx.lineTo(96, 292);
  ctx.stroke();
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(80, 272, 32, 40);
  ctx.fillStyle = '#ffd88a';
  ctx.fillRect(86, 278, 20, 28);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(96, 292, 5.5, 9 + Math.sin(t * 7) * 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // The angler: hat, coat, arms to the rod.
  ctx.fillStyle = '#274b63';
  ctx.beginPath(); // coat
  ctx.moveTo(196, 388);
  ctx.quadraticCurveTo(190, 322, 216, 306);
  ctx.quadraticCurveTo(246, 320, 248, 388);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b98a'; // head
  ctx.beginPath();
  ctx.arc(224, 288, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c45a2a'; // wide hat
  ctx.beginPath();
  ctx.ellipse(224, 276, 34, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(224, 268, 17, 11, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#274b63'; // arms reaching to the rod grip
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(238, 330);
  ctx.lineTo(292, 306);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(234, 348);
  ctx.lineTo(272, 322);
  ctx.stroke();

  // Rod, bending under tension.
  const tipX = ROD_TIP.x - rodBend * 46;
  const tipY = ROD_TIP.y + rodBend * 58;
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(262, 330);
  ctx.quadraticCurveTo(322, 282 - rodBend * 10, tipX, tipY);
  ctx.stroke();
  ctx.restore();
  return { x: tipX, y: tipY + bob };
}

function drawLineAndBobber(ctx, view, rodTip) {
  const target = view.lineTo;
  if (!target) return;
  ctx.strokeStyle = 'rgba(245,250,255,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  // Taut when fighting, a gentle sag when waiting.
  const sag = view.taut ? 4 : 46;
  ctx.quadraticCurveTo(
    (rodTip.x + target.x) / 2, Math.max(rodTip.y, target.y) + sag - 30,
    target.x, target.y,
  );
  ctx.stroke();

  if (view.bobber) {
    const { x, y, dip = 0 } = view.bobber;
    // Ripples around the bobber.
    for (let i = 0; i < 3; i++) {
      const phase = (view.t * 0.8 + i / 3) % 1;
      ctx.strokeStyle = `rgba(240,250,255,${0.65 * (1 - phase)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x, SURFACE_Y + 4, 16 + phase * 52, 5 + phase * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#e83a2a';
    ctx.beginPath();
    ctx.arc(x, y + dip, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y + dip, 11, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#26303f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + dip - 11);
    ctx.lineTo(x, y + dip - 24);
    ctx.stroke();
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(x, y + dip - 27, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Leader down to the lure at the chosen depth.
    if (view.lureY) {
      ctx.strokeStyle = 'rgba(240,250,255,0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x, y + dip + 8);
      ctx.lineTo(x, view.lureY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd84a';
      ctx.beginPath();
      ctx.ellipse(x, view.lureY, 13, 6, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e83a2a';
      ctx.beginPath();
      ctx.arc(x + 9, view.lureY - 3, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSplash(ctx, splash) {
  if (!splash) return;
  const { x, y, strength = 1, t = 0 } = splash;
  ctx.fillStyle = 'rgba(245,252,255,0.95)';
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI - Math.PI * 0.02;
    const dist = (26 + (i * 53) % 90) * strength;
    const px = x + Math.cos(a) * dist * 1.25;
    const py = y - Math.sin(a) * dist * (0.75 + ((i * 29) % 10) / 22) + t * 30;
    ctx.beginPath();
    ctx.arc(px, py, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245,252,255,0.85)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 92 * strength, 17 * strength, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 140 * strength, 25 * strength, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWeather(ctx, state, t) {
  if (state.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(200,228,255,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + Math.floor(t * 340)) % (W + 60) - 30;
      const y = (i * 89 + Math.floor(t * 560)) % SURFACE_Y;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    // Rain rings peppering the surface.
    ctx.strokeStyle = 'rgba(230,246,255,0.45)';
    for (let i = 0; i < 18; i++) {
      const x = (i * 173 + 60) % W;
      const phase = (t * 1.4 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.ellipse(x, SURFACE_Y + 8 + (i % 4) * 7, 5 + phase * 15, 2 + phase * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (state.weather.id === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = ((i * 271 + Math.floor(t * 260)) % (W + 240)) - 120;
      const y = 90 + (i * 41) % 240;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 52, y - 9, x + 108, y);
      ctx.stroke();
    }
  }
}

/**
 * Draw the whole stage. view carries the moment: t, swimmers, lineTo,
 * bobber, lureY, splash, heroFish {speciesId,x,y,len,angle}, rodBend, taut.
 */
export function drawScene(ctx, state, view) {
  const zone = zoneById(state.zoneId);
  ctx.fillStyle = skyGradient(ctx, zone.sky);
  ctx.fillRect(0, 0, W, SURFACE_Y);
  if (zone.id === 'deep') {
    drawStars(ctx, view.t);
    drawMoon(ctx, state.day);
  } else {
    drawSun(ctx, zone.id, view.t);
  }
  hillLayer(ctx, zone.hills[0], 352, 128, 1.3);
  hillLayer(ctx, zone.hills[1], 382, 92, 4.1);
  hillLayer(ctx, zone.hills[2], 402, 58, 7.7);
  if (zone.id === 'mangrove') drawMangroves(ctx, view.t);

  drawWater(ctx, zone, view.t);
  drawSeabed(ctx, zone.id, view.t);
  drawSwimmers(ctx, view);
  drawHotSpots(ctx, state, view.t);

  const rodTip = drawBoat(ctx, view.t, view.rodBend || 0, state.gear.boat);
  drawLineAndBobber(ctx, view, rodTip);
  drawSplash(ctx, view.splash);

  if (view.heroFish) {
    const hero = view.heroFish;
    drawFish(ctx, speciesById(hero.speciesId), hero.x, hero.y, hero.len, {
      angle: hero.angle, swim: view.t * 2.2, glow: true,
    });
  }
  drawWeather(ctx, state, view.t);
}
