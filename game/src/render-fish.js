// render-fish.js — every species drawn as itself, no image assets.
// Silhouettes differ by family: koi with whiskers and a fan tail, pike with
// a long toothed jaw, catfish broad-headed and whiskered, eel a ribbon,
// ray a flat diamond, puffer a spiked ball, lanternfish with its lure lit.
// Gradient bodies, scale arcs, fin detail and an eye highlight keep them
// readable at contact-sheet size, which is where the game is judged.

function bodyGradient(ctx, len, colours) {
  const grad = ctx.createLinearGradient(0, -len * 0.22, 0, len * 0.22);
  grad.addColorStop(0, colours[0]);
  grad.addColorStop(0.55, colours[1]);
  grad.addColorStop(1, colours[1]);
  return grad;
}

/** A tapered fish body outline, nose at +x, tail joint at -x. */
function bodyPath(ctx, len, depth) {
  const h = len * depth;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.18, -h * 0.92, -len * 0.42, -h * 0.28);
  ctx.lineTo(-len * 0.42, h * 0.28);
  ctx.bezierCurveTo(-len * 0.18, h * 0.92, len * 0.28, h, len * 0.5, 0);
  ctx.closePath();
}

function tailFan(ctx, len, depth, colour, spread = 1) {
  const h = len * depth * 1.22 * spread;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, 0);
  ctx.bezierCurveTo(-len * 0.62, -h * 0.7, -len * 0.72, -h, -len * 0.66, -h * 0.25);
  ctx.bezierCurveTo(-len * 0.6, 0, -len * 0.6, 0, -len * 0.66, h * 0.25);
  ctx.bezierCurveTo(-len * 0.72, h, -len * 0.62, h * 0.7, -len * 0.4, 0);
  ctx.fill();
}

function dorsalFin(ctx, len, depth, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -len * depth * 0.92);
  ctx.quadraticCurveTo(-len * 0.08, -len * depth * 1.75, -len * 0.3, -len * depth * 0.8);
  ctx.quadraticCurveTo(-len * 0.05, -len * depth * 0.62, len * 0.12, -len * depth * 0.92);
  ctx.fill();
}

function pectoralFin(ctx, len, depth, colour, flap) {
  ctx.save();
  ctx.translate(len * 0.16, len * depth * 0.35);
  ctx.rotate(0.7 + flap * 0.35);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(-len * 0.08, 0, len * 0.1, len * 0.042, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Scale arcs clipped to the body — texture that survives shrinking. */
function scaleArcs(ctx, len, depth, colour) {
  ctx.save();
  bodyPath(ctx, len, depth);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.globalAlpha *= 0.35;
  ctx.lineWidth = Math.max(1, len * 0.008);
  const r = len * 0.075;
  for (let row = -2; row <= 2; row++) {
    for (let col = 0; col < 7; col++) {
      const x = len * 0.34 - col * r * 1.25 + (row % 2) * r * 0.6;
      const y = row * r * 0.95;
      ctx.beginPath();
      ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function eye(ctx, x, y, r) {
  ctx.fillStyle = '#10141f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y - r * 0.35, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
}

function whiskers(ctx, len, colour, pairs = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1.4, len * 0.012);
  ctx.lineCap = 'round';
  for (let i = 0; i < pairs; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, side * len * (0.03 + i * 0.035));
      ctx.quadraticCurveTo(
        len * 0.6, side * len * (0.07 + i * 0.05),
        len * 0.57, side * len * (0.13 + i * 0.06),
      );
      ctx.stroke();
    }
  }
}

/** Koi patches: bold accent blotches, the Ember Koi's ember map. */
function koiPatches(ctx, len, depth, colour) {
  ctx.save();
  bodyPath(ctx, len, depth);
  ctx.clip();
  ctx.fillStyle = colour;
  const blobs = [[0.3, -0.05, 0.16], [0.02, 0.06, 0.2], [-0.24, -0.04, 0.14], [0.42, 0.05, 0.1]];
  for (const [bx, by, br] of blobs) {
    ctx.beginPath();
    ctx.ellipse(len * bx, len * by, len * br, len * br * 0.62, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEel(ctx, len, species, swim) {
  const [back, belly, accent] = species.colours;
  ctx.lineCap = 'round';
  for (const [width, colour] of [[0.085, back], [0.05, belly]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = len * width;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = len * (0.5 - t);
      const y = Math.sin(t * 5.2 + swim * 2) * len * 0.09 * t;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Ribbon fin along the back, in the accent colour.
  ctx.strokeStyle = accent;
  ctx.lineWidth = len * 0.02;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = len * (0.44 - t * 0.9);
    const y = Math.sin(t * 5.2 + swim * 2) * len * 0.09 * t - len * 0.055;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  eye(ctx, len * 0.44, -len * 0.02, len * 0.028);
}

function drawRay(ctx, len, species, swim) {
  const [back, belly, accent] = species.colours;
  const flap = Math.sin(swim * 2.2) * 0.16;
  // Long whip tail first, behind the disc.
  ctx.strokeStyle = back;
  ctx.lineWidth = len * 0.016;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-len * 0.3, 0);
  ctx.quadraticCurveTo(-len * 0.75, len * 0.12, -len * 1.05, -len * 0.05);
  ctx.stroke();
  // The diamond disc, wings lifting with the flap.
  const grad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  grad.addColorStop(0, back);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.42, 0);
  ctx.bezierCurveTo(len * 0.1, -len * (0.34 + flap), -len * 0.2, -len * (0.3 + flap), -len * 0.34, 0);
  ctx.bezierCurveTo(-len * 0.2, len * (0.3 + flap), len * 0.1, len * (0.34 + flap), len * 0.42, 0);
  ctx.fill();
  // Moon spots.
  ctx.fillStyle = accent;
  for (const [sx, sy, sr] of [[0.12, -0.12, 0.035], [-0.05, 0.1, 0.045], [0.24, 0.06, 0.028], [-0.16, -0.08, 0.03]]) {
    ctx.beginPath();
    ctx.arc(len * sx, len * sy, len * sr, 0, Math.PI * 2);
    ctx.fill();
  }
  eye(ctx, len * 0.3, -len * 0.05, len * 0.026);
}

function drawPuffer(ctx, len, species, swim) {
  const [back, belly, accent] = species.colours;
  const r = len * 0.3 * (1 + Math.sin(swim * 3) * 0.03);
  // Spikes all round.
  ctx.strokeStyle = accent;
  ctx.lineWidth = len * 0.014;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    if (Math.cos(a) > 0.82) continue; // keep the face clear
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.lineTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r * 1.15);
  grad.addColorStop(0, belly);
  grad.addColorStop(0.6, back);
  grad.addColorStop(1, accent);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  for (const [sx, sy] of [[-0.12, -0.1], [0.02, 0.12], [-0.2, 0.08], [0.1, -0.16]]) {
    ctx.beginPath();
    ctx.arc(len * sx, len * sy, len * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  tailFan(ctx, len * 0.8, 0.12, accent, 0.7);
  eye(ctx, len * 0.18, -len * 0.07, len * 0.045);
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = len * 0.016;
  ctx.beginPath();
  ctx.arc(len * 0.26, len * 0.05, len * 0.045, 0, Math.PI * 2);
  ctx.stroke();
}

const FAMILY_DEPTH = {
  koi: 0.21, pike: 0.13, catfish: 0.2, bass: 0.24, perch: 0.27,
  trout: 0.18, sturgeon: 0.17, lantern: 0.24,
};

/**
 * Draw one fish centred at (x, y), nose toward +x before rotation.
 * opts: { angle, flip, alpha, swim (phase), glow }
 */
export function drawFish(ctx, species, x, y, len, opts = {}) {
  const { angle = 0, flip = false, alpha = 1, swim = 0, glow = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha *= alpha;

  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, len * 0.1, 0, 0, len * 0.85);
    halo.addColorStop(0, 'rgba(255,216,120,0.35)');
    halo.addColorStop(1, 'rgba(255,216,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  if (species.family === 'eel') { drawEel(ctx, len, species, swim); ctx.restore(); return; }
  if (species.family === 'ray') { drawRay(ctx, len, species, swim); ctx.restore(); return; }
  if (species.family === 'puffer') { drawPuffer(ctx, len, species, swim); ctx.restore(); return; }

  const [back, belly, accent] = species.colours;
  const depth = FAMILY_DEPTH[species.family] || 0.2;
  const wag = Math.sin(swim * 4) * 0.12;

  ctx.save();
  ctx.rotate(wag * 0.4);
  tailFan(ctx, len, depth, accent, species.family === 'koi' ? 1.18 : 1);
  ctx.restore();
  dorsalFin(ctx, len, depth, back);

  bodyPath(ctx, len, depth);
  ctx.fillStyle = bodyGradient(ctx, len, species.colours);
  ctx.fill();

  if (species.family === 'koi') koiPatches(ctx, len, depth, accent);
  if (species.family === 'perch' || species.family === 'bass') {
    // Vertical bars for perch/bass.
    ctx.save();
    bodyPath(ctx, len, depth);
    ctx.clip();
    ctx.fillStyle = back;
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(len * (0.22 - i * 0.17), -len * depth, len * 0.055, len * depth * 2);
    }
    ctx.restore();
  }
  if (species.family === 'trout' || species.family === 'sturgeon') {
    ctx.save();
    bodyPath(ctx, len, depth);
    ctx.clip();
    ctx.fillStyle = accent;
    for (let i = 0; i < 14; i++) {
      const sx = len * (0.36 - (i % 7) * 0.12);
      const sy = len * depth * ((i * 37) % 10 / 10 - 0.5) * 1.3;
      ctx.beginPath();
      ctx.arc(sx, sy, len * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  scaleArcs(ctx, len, depth, back);

  // Gill curve.
  ctx.strokeStyle = 'rgba(10,16,28,0.35)';
  ctx.lineWidth = Math.max(1.2, len * 0.01);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, len * depth * 0.95, -1.1, 1.1);
  ctx.stroke();

  pectoralFin(ctx, len, depth, accent, Math.sin(swim * 4));

  if (species.family === 'pike') {
    // Long duck-bill jaw with teeth — the ambush silhouette.
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.moveTo(len * 0.34, len * 0.015);
    ctx.lineTo(len * 0.68, len * 0.045);
    ctx.lineTo(len * 0.36, len * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const tx = len * (0.44 + i * 0.04);
      ctx.beginPath();
      ctx.moveTo(tx, len * 0.03);
      ctx.lineTo(tx + len * 0.012, len * 0.065);
      ctx.lineTo(tx + len * 0.024, len * 0.03);
      ctx.fill();
    }
  }
  if (species.family === 'catfish') whiskers(ctx, len, belly, 2);
  if (species.family === 'koi') whiskers(ctx, len, '#fff3e0', 1);
  if (species.family === 'sturgeon') {
    // Armoured scutes along the flank.
    ctx.fillStyle = accent;
    for (let i = 0; i < 7; i++) {
      const sx = len * (0.3 - i * 0.1);
      ctx.beginPath();
      ctx.moveTo(sx, -len * 0.035);
      ctx.lineTo(sx + len * 0.045, 0);
      ctx.lineTo(sx, len * 0.035);
      ctx.lineTo(sx - len * 0.045, 0);
      ctx.fill();
    }
  }
  if (species.family === 'lantern') {
    // The lure: a stalk arcing over the head, tipped with light.
    ctx.strokeStyle = back;
    ctx.lineWidth = Math.max(1.6, len * 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -len * depth * 0.8);
    ctx.quadraticCurveTo(len * 0.52, -len * 0.42, len * 0.66, -len * 0.3);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(len * 0.66, -len * 0.3, 1, len * 0.66, -len * 0.3, len * 0.16);
    lamp.addColorStop(0, 'rgba(255,240,180,1)');
    lamp.addColorStop(0.35, 'rgba(255,216,74,0.85)');
    lamp.addColorStop(1, 'rgba(255,216,74,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(len * 0.66, -len * 0.3, len * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Needle teeth in an underbite grin.
    ctx.fillStyle = '#eaf4ff';
    for (let i = 0; i < 7; i++) {
      const tx = len * (0.3 + i * 0.032);
      ctx.beginPath();
      ctx.moveTo(tx, len * depth * 0.55);
      ctx.lineTo(tx + len * 0.01, len * depth * 0.28);
      ctx.lineTo(tx + len * 0.02, len * depth * 0.55);
      ctx.fill();
    }
  }

  eye(ctx, len * 0.36, -len * depth * 0.32, Math.max(2, len * 0.032));
  ctx.restore();
}
