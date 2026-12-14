// render-fish.js — species-like fish drawn from shape recipes: a koi is
// round-finned and patched, a pike is a long jaw, a ray is a wing, a squid
// trails tentacles. One drawFish() serves the water, the leap and the
// almanac grid, so a fish looks like itself everywhere.
const BODY = {
  koi:     { len: 1.0,  deep: 0.42, tail: 'fan',   fin: 'round', patch: true },
  perch:   { len: 0.9,  deep: 0.46, tail: 'fork',  fin: 'spiky', stripes: 4 },
  dart:    { len: 1.15, deep: 0.24, tail: 'fork',  fin: 'small' },
  mullet:  { len: 1.05, deep: 0.32, tail: 'fork',  fin: 'small', stripes: 2 },
  eel:     { len: 1.7,  deep: 0.17, tail: 'point', fin: 'ribbon' },
  drum:    { len: 0.95, deep: 0.52, tail: 'fan',   fin: 'round', stripes: 3 },
  ray:     { len: 1.1,  deep: 0.16, tail: 'whip',  fin: 'wings' },
  snapper: { len: 1.0,  deep: 0.44, tail: 'fork',  fin: 'spiky' },
  catfish: { len: 1.25, deep: 0.34, tail: 'fan',   fin: 'round', whiskers: true },
  tarpon:  { len: 1.3,  deep: 0.3,  tail: 'deepfork', fin: 'small', shine: true },
  goby:    { len: 0.8,  deep: 0.38, tail: 'fan',   fin: 'round' },
  bream:   { len: 0.9,  deep: 0.52, tail: 'fork',  fin: 'round', stripes: 3 },
  pike:    { len: 1.45, deep: 0.24, tail: 'fork',  fin: 'back', jaw: true },
  mackerel:{ len: 1.2,  deep: 0.28, tail: 'deepfork', fin: 'small', stripes: 6 },
  lantern: { len: 0.95, deep: 0.4,  tail: 'fan',   fin: 'round', glow: true },
  tuna:    { len: 1.25, deep: 0.4,  tail: 'crescent', fin: 'sickle', shine: true },
  squid:   { len: 1.0,  deep: 0.34, tail: 'tentacles', fin: 'wings' },
  grouper: { len: 1.05, deep: 0.5,  tail: 'fan',   fin: 'round', patch: true },
  shark:   { len: 1.5,  deep: 0.32, tail: 'crescent', fin: 'sickle', jaw: true },
};
export function drawFish(ctx, species, x, y, size, opts = {}) {
  const recipe = BODY[species.shape] || BODY.dart;
  const dir = opts.dir ?? 1;
  const wiggle = Math.sin((opts.time ?? 0) * 6 + (opts.phase ?? 0)) * 0.06;
  const L = size * recipe.len, D = size * recipe.deep;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.angle ?? 0) + wiggle * 0.4);
  ctx.scale(dir, 1);
  const hue = species.hue;
  const bodyGrad = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
  bodyGrad.addColorStop(0, `hsl(${hue} 72% ${opts.silhouette ? 16 : 58}%)`);
  bodyGrad.addColorStop(0.55, `hsl(${hue} 78% ${opts.silhouette ? 12 : 46}%)`);
  bodyGrad.addColorStop(1, `hsl(${hue} 65% ${opts.silhouette ? 9 : 72}%)`);
  const finFill = `hsla(${hue} 80% ${opts.silhouette ? 14 : 52}% / 0.85)`;
  if (recipe.glow && !opts.silhouette) {
    const glow = ctx.createRadialGradient(L * 0.32, D * 0.1, 2, L * 0.32, D * 0.1, size * 0.85);
    glow.addColorStop(0, 'hsla(45 100% 72% / 0.85)');
    glow.addColorStop(1, 'hsla(45 100% 72% / 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(L * 0.32, D * 0.1, size * 0.85, 0, Math.PI * 2); ctx.fill();
  }
  // tail
  ctx.fillStyle = finFill;
  ctx.beginPath();
  const tx = -L / 2, tailSwing = Math.sin((opts.time ?? 0) * 7 + (opts.phase ?? 0)) * D * 0.22;
  if (recipe.tail === 'tentacles') {
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(-L * 0.18, i * D * 0.12);
      ctx.quadraticCurveTo(-L * 0.55, i * D * 0.2 + tailSwing, -L * 0.72, i * D * 0.3 + tailSwing * 1.6);
      ctx.lineWidth = Math.max(2, size * 0.035); ctx.strokeStyle = finFill; ctx.stroke();
    }
  } else if (recipe.tail === 'whip') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.5, tailSwing, tx - L * 0.85, tailSwing * 2.2);
    ctx.lineWidth = Math.max(2, size * 0.03); ctx.strokeStyle = finFill; ctx.stroke();
  } else {
    const spread = recipe.tail === 'fan' ? 0.62 : recipe.tail === 'crescent' ? 0.78 : 0.55;
    ctx.moveTo(tx + L * 0.04, 0);
    ctx.lineTo(tx - L * 0.3, -D * spread + tailSwing);
    ctx.quadraticCurveTo(tx - L * 0.16, tailSwing, tx - L * 0.3, D * spread + tailSwing);
    ctx.closePath(); ctx.fill();
  }
  // body
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  if (recipe.fin === 'wings') { // ray / squid mantle: wide wing diamond
    ctx.moveTo(L / 2, 0);
    ctx.quadraticCurveTo(L * 0.05, -D * 1.5, -L / 2, -D * 0.2);
    ctx.quadraticCurveTo(-L * 0.2, 0, -L / 2, D * 0.2);
    ctx.quadraticCurveTo(L * 0.05, D * 1.5, L / 2, 0);
  } else {
    ctx.moveTo(L / 2, 0);
    ctx.quadraticCurveTo(L * 0.18, -D * 0.62, -L * 0.28, -D * 0.4);
    ctx.quadraticCurveTo(-L / 2, -D * 0.12, -L / 2, 0);
    ctx.quadraticCurveTo(-L / 2, D * 0.12, -L * 0.28, D * 0.4);
    ctx.quadraticCurveTo(L * 0.18, D * 0.62, L / 2, 0);
  }
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = finFill;
  ctx.beginPath();
  if (recipe.fin === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const fx = L * 0.22 - i * L * 0.11;
      ctx.moveTo(fx, -D * 0.42); ctx.lineTo(fx - L * 0.05, -D * (0.85 - i * 0.07)); ctx.lineTo(fx - L * 0.1, -D * 0.4);
    }
  } else if (recipe.fin === 'sickle') {
    ctx.moveTo(L * 0.12, -D * 0.42);
    ctx.quadraticCurveTo(-L * 0.02, -D * 1.15, -L * 0.22, -D * 0.95);
    ctx.quadraticCurveTo(-L * 0.08, -D * 0.55, -L * 0.18, -D * 0.38);
  } else if (recipe.fin === 'back') {
    ctx.moveTo(-L * 0.18, -D * 0.36);
    ctx.quadraticCurveTo(-L * 0.3, -D * 0.85, -L * 0.44, -D * 0.3);
  } else if (recipe.fin !== 'wings') {
    ctx.moveTo(L * 0.16, -D * 0.44);
    ctx.quadraticCurveTo(-L * 0.05, -D * 0.92, -L * 0.26, -D * 0.38);
    ctx.quadraticCurveTo(-L * 0.05, -D * 0.5, L * 0.16, -D * 0.44);
  }
  ctx.fill();
  // pectoral fin
  if (recipe.fin !== 'wings') {
    ctx.beginPath();
    ctx.moveTo(L * 0.18, D * 0.14);
    ctx.quadraticCurveTo(L * 0.02, D * 0.62, -L * 0.14, D * 0.52);
    ctx.quadraticCurveTo(L * 0.02, D * 0.28, L * 0.18, D * 0.14);
    ctx.fill();
  }
  if (!opts.silhouette) {
    if (recipe.stripes) {
      ctx.fillStyle = `hsla(${hue} 70% 26% / 0.5)`;
      for (let i = 0; i < recipe.stripes; i++) {
        const sx = L * 0.28 - i * (L * 0.62 / recipe.stripes);
        ctx.beginPath();
        ctx.ellipse(sx, 0, size * 0.035, D * 0.4, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (recipe.patch) {
      ctx.fillStyle = `hsla(${(hue + 320) % 360} 85% 88% / 0.75)`;
      ctx.beginPath(); ctx.ellipse(L * 0.08, -D * 0.14, L * 0.17, D * 0.26, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-L * 0.22, D * 0.1, L * 0.12, D * 0.2, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    if (recipe.shine) {
      ctx.fillStyle = 'hsla(210 90% 92% / 0.55)';
      ctx.beginPath(); ctx.ellipse(L * 0.05, D * 0.22, L * 0.34, D * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (recipe.whiskers) {
      ctx.strokeStyle = `hsl(${hue} 40% 30%)`; ctx.lineWidth = Math.max(1.6, size * 0.022);
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.46, D * 0.08 * s);
        ctx.quadraticCurveTo(L * 0.66, D * 0.3 * s, L * 0.8, D * 0.18 * s); ctx.stroke();
      }
    }
    // gill + eye + mouth
    ctx.strokeStyle = `hsla(${hue} 60% 24% / 0.65)`; ctx.lineWidth = Math.max(1.6, size * 0.02);
    ctx.beginPath(); ctx.arc(L * 0.3, 0, D * 0.34, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#10151d';
    ctx.beginPath(); ctx.arc(L * 0.36, -D * 0.13, Math.max(2.2, size * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.375, -D * 0.16, Math.max(0.9, size * 0.016), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,21,29,0.7)';
    ctx.beginPath();
    if (recipe.jaw) { ctx.moveTo(L * 0.5, D * 0.02); ctx.lineTo(L * 0.28, D * 0.16); }
    else ctx.arc(L * 0.44, D * 0.06, size * 0.05, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}
