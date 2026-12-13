// hud-panels.js — big type, few panels, nothing over the water it can avoid.
// Round 1's HUD was a cockpit; this one is a ledger margin: one top bar
// (coins / day / caught / weather), one bottom chip row (bait / depth /
// gear), and panels that only appear when opened. Everything is sized to
// stay legible when the contact sheet shrinks it to a quarter.

import { W, H } from './render-scene.js';
import { SPECIES, UPGRADES, GOAL_COINS, BEHAVIOURS, zoneById, speciesById } from './species-data.js';
import { creelValue, goalProgress } from './world-state.js';
import { tideAt } from './weather-and-tides.js';
import { drawFish } from './render-fish.js';

const INK = '#f4ecd8';
const PANEL = 'rgba(16,24,42,0.88)';
const GOLD = '#ffc46b';

function panel(ctx, x, y, w, h, radius = 16) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,196,107,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function coin(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f2b63c';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a10';
  ctx.font = `700 ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.42);
  ctx.textAlign = 'left';
}

/** Title block, top-left. The brand stays; the clutter goes. */
export function drawTitle(ctx, subtitle) {
  ctx.fillStyle = 'rgba(10,16,32,0.45)';
  ctx.beginPath();
  ctx.roundRect(18, 16, 392, 86, 14);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('TIDELEDGER II', 36, 58);
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillText(subtitle, 38, 86);
}

/** Top-right status: coins, day, caught, weather, casts left. One row. */
export function drawStatusBar(ctx, state) {
  panel(ctx, W - 612, 16, 594, 64, 14);
  coin(ctx, W - 578, 48, 13);
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(`${state.coins.toLocaleString('en-US')}`, W - 556, 59);
  ctx.font = '600 21px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,216,0.85)';
  ctx.fillText(`Day ${state.day}`, W - 436, 57);
  ctx.fillText(`Caught ${state.caughtTotal}`, W - 352, 57);
  ctx.fillText(`${state.weather.icon} ${state.weather.name}`, W - 222, 57);
  ctx.fillStyle = state.castsLeft <= 2 ? '#ff9a7a' : GOLD;
  ctx.fillText(`Casts ${state.castsLeft}`, W - 116, 57);
}

/** Bottom chip row: bait, depth, zone, tide, creel value. Icons + words. */
export function drawChips(ctx, state, baitName) {
  const tide = tideAt(state.castsToday);
  const chips = [
    `Bait: ${baitName}  [B]`,
    `Depth: ${state.depth}  [Q/E]`,
    `${zoneById(state.zoneId).name}  [1/2/3]`,
    `${tide.name} — ${tide.feeds} feeds`,
    `Creel ${creelValue(state)}c  [L] ledger  [P] shop`,
  ];
  ctx.font = '600 19px Georgia, serif';
  let x = 18;
  const y = H - 52;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 30;
    panel(ctx, x, y, w, 40, 20);
    ctx.fillStyle = INK;
    ctx.fillText(chip, x + 15, y + 27);
    x += w + 10;
  }
}

/** The one-line prompt that always says what to do next. */
export function drawPrompt(ctx, text) {
  if (!text) return;
  ctx.font = '700 23px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  panel(ctx, (W - w) / 2, H - 108, w, 44, 22);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 79);
  ctx.textAlign = 'left';
}

/** Big centre banner: trophy catches, day breaks, the win. */
export function drawBanner(ctx, title, subtitle, y = 128) {
  ctx.font = '700 46px Georgia, serif';
  const w = Math.max(ctx.measureText(title).width, 420) + 72;
  panel(ctx, (W - w) / 2, y, w, subtitle ? 108 : 78, 18);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.fillText(title, W / 2, y + 54);
  if (subtitle) {
    ctx.fillStyle = INK;
    ctx.font = '600 24px Georgia, serif';
    ctx.fillText(subtitle, W / 2, y + 90);
  }
  ctx.textAlign = 'left';
}

/** Tension bar: green ease, amber work, red snap — with the behaviour tell. */
export function drawTension(ctx, share, behaviour, warning, surging) {
  const x = 390, y = 142, w = 500, h = 30;
  panel(ctx, x - 14, y - 44, w + 28, 92, 14);
  const info = BEHAVIOURS[behaviour];
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = warning || surging ? '#ff9a7a' : INK;
  ctx.fillText(
    `${info.icon} ${info.label}${warning ? ' — about to surge, ease off!' : surging ? ' — SURGING!' : ` — ${info.tell}`}`,
    x, y - 14,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 15);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c46b');
  grad.addColorStop(0.62, '#f2b63c');
  grad.addColorStop(0.85, '#e85a2a');
  grad.addColorStop(1, '#c41f1f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(30, w * share), h, 15);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('LINE TENSION', x + 14, y + 22);
}

/** Cast power meter with the hot-spot sweet band marked. */
export function drawPower(ctx, power, sweetAt) {
  const x = 440, y = 150, w = 400, h = 26;
  panel(ctx, x - 14, y - 42, w + 28, 84, 14);
  ctx.fillStyle = INK;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('CAST POWER — release in the gold to land on the rings', x, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 13);
  ctx.fill();
  if (sweetAt !== null) {
    ctx.fillStyle = 'rgba(255,196,107,0.75)';
    ctx.fillRect(x + w * Math.max(0, sweetAt - 0.07), y, w * 0.14, h);
  }
  ctx.fillStyle = '#57c4e8';
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(24, w * power), h, 13);
  ctx.fill();
}

/** The bite moment: one enormous exclamation, impossible to miss. */
export function drawBiteMark(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 14) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e83a2a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 20);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(8,16,32,0.8)';
  ctx.lineWidth = 5;
  ctx.textAlign = 'center';
  ctx.strokeText('STRIKE! [SPACE]', x, y - 58);
  ctx.fillText('STRIKE! [SPACE]', x, y - 58);
  ctx.textAlign = 'left';
}

/** Trophy photo card: the catch, framed, with weight and payout. */
export function drawTrophyCard(ctx, species, kg, value, comboBonus) {
  const x = W - 356, y = 104, w = 322, h = 252;
  panel(ctx, x, y, w, h, 16);
  ctx.fillStyle = '#f7efdc';
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 14, w - 28, 138, 10);
  ctx.fill();
  const sky = ctx.createLinearGradient(0, y + 14, 0, y + 152);
  sky.addColorStop(0, '#8a3b63');
  sky.addColorStop(1, '#ffc46b');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 14, w - 28, 138, 10);
  ctx.clip();
  ctx.fillStyle = sky;
  ctx.fillRect(x + 14, y + 14, w - 28, 138);
  drawFish(ctx, species, x + w / 2, y + 86, 216, { swim: 1.2, angle: -0.12, glow: true });
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText(species.name.toUpperCase(), x + w / 2, y + 188);
  ctx.fillStyle = INK;
  ctx.font = '600 23px Georgia, serif';
  ctx.fillText(`${kg.toFixed(2)} kg   ·   +${value}c${comboBonus > 0 ? `  (combo +${Math.round(comboBonus * 100)}%)` : ''}`, x + w / 2, y + 220);
  ctx.textAlign = 'left';
}

/** Ledger: almanac grid with real species art, contracts, the day's worth. */
export function drawLedger(ctx, state) {
  const x = 56, y = 64, w = W - 112, h = 560;
  ctx.fillStyle = 'rgba(6,12,26,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 20);
  ctx.fillStyle = GOLD;
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('THE TIDELEDGER', x + 34, y + 52);
  ctx.fillStyle = INK;
  ctx.font = 'italic 600 20px Georgia, serif';
  const known = Object.keys(state.almanac).length;
  ctx.fillText(`almanac ${known}/18 species  ·  day ${state.day}  ·  ${state.weather.icon} ${state.weather.name}`, x + 420, y + 52);

  // Almanac: 6 columns x 3 rows, each cell a drawn fish + name + best.
  const cellW = 128, cellH = 118, gridX = x + 30, gridY = y + 76;
  SPECIES.forEach((species, i) => {
    const cx = gridX + (i % 6) * cellW;
    const cy = gridY + Math.floor(i / 6) * cellH;
    const entry = state.almanac[species.id];
    ctx.fillStyle = entry ? 'rgba(255,196,107,0.13)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(cx + 4, cy + 4, cellW - 8, cellH - 8, 12);
    ctx.fill();
    drawFish(ctx, species, cx + cellW / 2, cy + 44, 92, {
      swim: i * 0.7, alpha: entry ? 1 : 0.28,
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = entry ? INK : 'rgba(244,236,216,0.45)';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(entry ? species.name : '· · ·', cx + cellW / 2, cy + 92);
    ctx.font = '600 14px Georgia, serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(entry ? `×${entry.count}  best ${entry.bestKg.toFixed(2)}kg` : species.zone, cx + cellW / 2, cy + 110);
    ctx.textAlign = 'left';
  });

  // Right column: contracts + the day's worth + goal.
  const rx = x + w - 330;
  ctx.fillStyle = GOLD;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText("TODAY'S CONTRACTS", rx, y + 104);
  ctx.font = '600 20px Georgia, serif';
  state.contracts.forEach((contract, i) => {
    const cy = y + 140 + i * 62;
    const species = speciesById(contract.speciesId);
    drawFish(ctx, species, rx + 44, cy - 8, 76, { swim: i });
    ctx.fillStyle = contract.done ? '#8fe8a8' : INK;
    ctx.fillText(
      `${contract.speciesName}  ${contract.have}/${contract.need}`,
      rx + 96, cy,
    );
    ctx.fillStyle = 'rgba(244,236,216,0.75)';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(
      contract.done ? `done — +${contract.bonusEach * contract.need}c at the dock` : `bonus +${contract.bonusEach}c each`,
      rx + 96, cy + 24,
    );
    ctx.font = '600 20px Georgia, serif';
  });

  const worthY = y + 356;
  ctx.fillStyle = GOLD;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText("THE DAY'S WORTH", rx, worthY);
  ctx.fillStyle = INK;
  ctx.font = '600 21px Georgia, serif';
  ctx.fillText(`Creel: ${state.creel.length} fish, ${creelValue(state)}c`, rx, worthY + 36);
  ctx.fillText(`Sold today: ${state.soldToday}c`, rx, worthY + 66);
  ctx.fillText(`Best combo: ×${state.bestCombo} perfect hooks`, rx, worthY + 96);
  // Goal bar: relight the great lantern.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(rx, worthY + 116, 296, 22, 11);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(rx, worthY + 116, Math.max(22, 296 * goalProgress(state)), 22, 11);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`Lantern fund ${state.totalEarned} / ${GOAL_COINS}c`, rx, worthY + 164);
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,216,0.7)';
  ctx.fillText('[L] or [ESC] back to the water', x + 34, y + h - 24);
}

/** Shop at the dock: four upgrades with level pips, and the sell total. */
export function drawShop(ctx, state, selected) {
  const x = 250, y = 84, w = 780, h = 520;
  ctx.fillStyle = 'rgba(4,8,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 20);
  ctx.fillStyle = GOLD;
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('THE LANTERN DOCK', x + 36, y + 56);
  coin(ctx, x + w - 196, y + 44, 14);
  ctx.fillStyle = INK;
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText(`${state.coins.toLocaleString('en-US')}c`, x + w - 172, y + 56);

  UPGRADES.forEach((upgrade, i) => {
    const ry = y + 92 + i * 82;
    const level = state.gear[upgrade.id];
    const maxed = level >= upgrade.prices.length;
    const price = maxed ? null : upgrade.prices[level];
    if (i === selected) {
      ctx.fillStyle = 'rgba(255,196,107,0.16)';
      ctx.beginPath();
      ctx.roundRect(x + 22, ry - 8, w - 44, 72, 14);
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = '700 26px Georgia, serif';
    ctx.fillText(upgrade.name, x + 44, ry + 26);
    ctx.font = '600 19px Georgia, serif';
    ctx.fillStyle = 'rgba(244,236,216,0.78)';
    ctx.fillText(upgrade.blurb, x + 44, ry + 52);
    // Level pips.
    for (let pip = 0; pip < 3; pip++) {
      ctx.fillStyle = pip < level ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 470 + pip * 34, ry + 24, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'right';
    ctx.font = '700 27px Georgia, serif';
    ctx.fillStyle = maxed ? '#8fe8a8' : state.coins >= price ? GOLD : '#ff9a7a';
    ctx.fillText(maxed ? 'MAX' : `${price}c`, x + w - 44, ry + 32);
    ctx.textAlign = 'left';
  });

  const sellY = y + h - 78;
  ctx.fillStyle = 'rgba(87,196,107,0.18)';
  ctx.beginPath();
  ctx.roundRect(x + 22, sellY - 34, w - 44, 58, 14);
  ctx.fill();
  ctx.fillStyle = '#b8f0c4';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(
    `[V] Sell creel — ${state.creel.length} fish for ${creelValue(state)}c`,
    x + 44, sellY + 4,
  );
  ctx.fillStyle = 'rgba(244,236,216,0.7)';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('↑↓ choose · [ENTER] buy · [P] or [ESC] back', x + 36, y + h - 16 + 34 - 34);
}
