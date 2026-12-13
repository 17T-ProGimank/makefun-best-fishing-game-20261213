// HUD + panels: top stats bar, zone tabs, contract board, bait/gear chips, fight meters,
// catch card, and the ledger / shop / help overlays. Panels sit left so water, line and
// fish stay visible on the right. buttons() is the single source for click targets.
import { W, H, DAY_SECONDS, zoneUnlocked, tideOf } from './world.js';
import { ZONES, BAITS, SPECIES, RARITY, UPGRADES, LANTERN_GOAL, upgradeCost, rankFor } from './data.js';
import { rr, text, drawFish } from './render.js';
import { clamp } from './rng.js';

const PANEL = 'rgba(7,17,30,0.88)';
const PANEL_EDGE = 'rgba(255,209,102,0.55)';
const INK = '#f4f8ff', DIM = '#b9c9dc', GOLD = '#ffd166';

function panel(ctx, x, y, w, h, edge = PANEL_EDGE) {
  ctx.fillStyle = PANEL; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.8; ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.16)') {
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0.01) { ctx.fillStyle = color; rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill(); }
}

export function buttons(g) {
  const list = [];
  ZONES.forEach((z, i) => list.push({ id: `zone:${i}`, x: 14 + i * 178, y: 66, w: 168, h: 40 }));
  BAITS.forEach((b, i) => list.push({ id: `bait:${i}`, x: 24 + i * 118, y: 624, w: 110, h: 34 }));
  list.push({ id: 'panel:ledger', x: 384, y: 624, w: 104, h: 34 });
  list.push({ id: 'panel:shop', x: 496, y: 624, w: 104, h: 34 });
  list.push({ id: 'panel:help', x: 608, y: 624, w: 84, h: 34 });
  if (g.panel === 'shop' || g.phase === 'dayend') {
    UPGRADES.forEach((u, i) => list.push({ id: `buy:${u.id}`, x: 470, y: 196 + i * 74, w: 150, h: 46 }));
    list.push({ id: 'sell', x: 40, y: 516, w: 190, h: 48 });
    list.push({ id: 'nextday', x: 246, y: 516, w: 190, h: 48 });
    list.push({ id: 'close', x: 452, y: 516, w: 168, h: 48 });
  }
  if (g.panel === 'ledger' || g.panel === 'help') list.push({ id: 'close', x: 520, y: 556, w: 140, h: 44 });
  return list;
}

function drawTopBar(ctx, g) {
  ctx.fillStyle = 'rgba(5,12,22,0.9)'; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 58, W, 2.5);
  text(ctx, 'TIDELEDGER', 16, 22, { size: 24, weight: 900, color: GOLD });
  const rank = rankFor(g.lifetime);
  text(ctx, `${rank.current.name} · lantern ${Math.min(g.lifetime, LANTERN_GOAL)}/${LANTERN_GOAL}c`, 16, 46, { size: 13.5, color: DIM });
  const stats = [
    [`◉ ${g.coins}c`, 'coins'],
    [`Day ${g.day}`, tideOf(g).name],
    [`Casts ${g.castsLeft}`, 'left today'],
    [`Caught ${g.todayCount}`, `${g.todayValue}c today`],
    [`Creel ${g.creelValue}c`, `${g.creelCount} fish to sell`],
    [`Ledger ${Object.keys(g.ledger).length}/${SPECIES.length}`, 'species found'],
  ];
  stats.forEach(([big, small], i) => {
    const x = 330 + i * 158;
    text(ctx, big, x, 21, { size: 20, weight: 900, color: i === 0 ? GOLD : INK });
    text(ctx, small, x, 45, { size: 13, color: DIM, weight: 600 });
  });
  // Daylight bar under the stats.
  bar(ctx, 330, 52, 920, 5, g.daylight / DAY_SECONDS, g.daylight < 35 ? '#ff6b4a' : '#ffb36b');
}

function drawZoneTabs(ctx, g) {
  ZONES.forEach((z, i) => {
    const x = 14 + i * 178, unlocked = zoneUnlocked(g, i), active = g.zone === i;
    ctx.fillStyle = active ? 'rgba(255,179,107,0.92)' : 'rgba(7,17,30,0.82)';
    rr(ctx, x, 66, 168, 40, 11); ctx.fill();
    ctx.strokeStyle = active ? '#fff2d8' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, unlocked ? z.name : `🔒 ${z.name}`, x + 84, 81, { size: 15.5, align: 'center', color: active ? '#3a1c05' : unlocked ? INK : DIM, weight: 900, shadow: !active });
    text(ctx, unlocked ? z.sub : `Boat Lv${z.unlockBoat} in shop`, x + 84, 98, { size: 12, align: 'center', color: active ? '#6b3a12' : DIM, weight: 600, shadow: !active });
  });
}

function drawContracts(ctx, g) {
  const x = 982, y = 66, w = 284;
  panel(ctx, x, y, w, 138);
  text(ctx, '📜 MARKET CONTRACTS', x + 14, y + 19, { size: 15, weight: 900, color: GOLD });
  text(ctx, `Day ${g.day}`, x + w - 14, y + 19, { size: 13, align: 'right', color: DIM });
  g.contracts.forEach((c, i) => {
    const cy = y + 46 + i * 31;
    text(ctx, c.done ? '✓' : '○', x + 16, cy, { size: 16, color: c.done ? '#7fe0a8' : DIM, weight: 900 });
    text(ctx, c.label, x + 36, cy - 6, { size: 13.5, color: c.done ? '#7fe0a8' : INK, weight: 700 });
    bar(ctx, x + 36, cy + 5, 126, 6, c.have / c.need, c.done ? '#7fe0a8' : '#ffb36b');
    text(ctx, `${Math.min(c.have, c.need)}/${c.need} · +${c.reward}c`, x + w - 12, cy + 3, { size: 12.5, align: 'right', color: GOLD, weight: 800 });
  });
}

function drawBaitGear(ctx, g) {
  panel(ctx, 14, 612, 688, 58);
  BAITS.forEach((b, i) => {
    const x = 24 + i * 118, active = g.bait === i;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.10)';
    rr(ctx, x, 624, 110, 34, 9); ctx.fill();
    ctx.strokeStyle = active ? '#fff2d8' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x + 15, 641, 6.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${b.key} ${b.name.split(' ')[1] || b.name}`, x + 27, 641, { size: 14, color: active ? '#3a1c05' : INK, weight: 900, shadow: !active });
  });
  const chips = [['panel:ledger', '📖 Ledger L'], ['panel:shop', '🛠 Shop B'], ['panel:help', '? Help H']];
  chips.forEach(([id, label], i) => {
    const x = [384, 496, 608][i], w = [104, 104, 84][i];
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(ctx, x, 624, w, 34, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, label, x + w / 2, 641, { size: 14, align: 'center', color: INK, weight: 800 });
  });
  text(ctx, `Bait 1–3 · Depth ${['shallow', 'mid', 'deep'][g.depth]} (Q/E) · Rod Lv${g.upgrades.rod} · Line Lv${g.upgrades.line} · Lure Lv${g.upgrades.lure} · Boat Lv${g.upgrades.boat}`,
    16, 600, { size: 13.5, color: '#ffe9a8', weight: 800 });
}

function drawPrompt(ctx, g) {
  const prompts = {
    aim: 'Aim with mouse / A·D — HOLD Space or mouse to charge the cast',
    charge: 'Release to cast!',
    fly: 'Away it goes…',
    wait: 'Shadows circling… strike on the !',
    bite: 'NOW! Press SPACE / click to hook!',
    fight: 'HOLD to reel · release in surges · A/D steer',
    caught: 'Into the creel it goes.',
    dayend: 'Day over — sell the creel, upgrade, sail tomorrow.',
  };
  const label = prompts[g.phase] || '';
  ctx.font = '800 17px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 36;
  const x = W / 2 - w / 2, y = g.fight ? 548 : 574;
  ctx.fillStyle = g.phase === 'bite' ? 'rgba(255,209,102,0.96)' : 'rgba(7,17,30,0.85)';
  rr(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, W / 2, y + 17, { size: 17, align: 'center', color: g.phase === 'bite' ? '#5c2c00' : INK, weight: 800 });
  if (g.phase === 'charge') {
    const bx = W / 2 - 190, by = 520;
    panel(ctx, bx - 14, by - 30, 408, 62);
    text(ctx, 'CAST POWER', bx, by - 14, { size: 13, weight: 900, color: GOLD });
    bar(ctx, bx, by, 380, 16, g.power, g.power > 0.82 ? '#ff6b4a' : '#ffb36b');
    text(ctx, `${Math.round(g.power * 100)}%`, bx + 380, by - 14, { size: 14, align: 'right', color: INK, weight: 900 });
  }
  if (g.message && g.messageT > 0) {
    ctx.font = '700 16px system-ui, sans-serif';
    const mw = Math.min(760, ctx.measureText(g.message).width + 34);
    ctx.fillStyle = 'rgba(7,17,30,0.82)';
    rr(ctx, W / 2 - mw / 2, 116, mw, 32, 16); ctx.fill();
    text(ctx, g.message, W / 2, 132, { size: 16, align: 'center', color: '#ffe9a8' });
  }
}

function drawFightMeters(ctx, g) {
  if (!g.fight) return;
  const f = g.fight, x = W / 2 - 230, y = 592, w = 460;
  panel(ctx, x - 16, y - 12, w + 32, 84);
  const danger = f.tension > 0.78;
  text(ctx, danger ? '⚠ LINE TENSION — EASE OFF!' : 'LINE TENSION', x, y + 4, { size: 14, weight: 900, color: danger ? '#ff8a6b' : GOLD });
  bar(ctx, x, y + 14, w, 15, f.tension / 1.12, danger ? '#ff4a2e' : f.tension > 0.55 ? '#ffb36b' : '#7fe0a8');
  // Snap marker.
  ctx.fillStyle = '#ff4a2e'; ctx.fillRect(x + w * (1 / 1.12), y + 11, 3, 21);
  text(ctx, 'snap', x + w * (1 / 1.12) + 6, y + 21, { size: 11.5, color: '#ff8a6b', weight: 800 });
  text(ctx, 'FISH STAMINA', x, y + 44, { size: 14, weight: 900, color: '#9fd8ff' });
  bar(ctx, x, y + 54, w, 13, f.stamina, '#6fc3ff');
  text(ctx, f.surge > 0.3 ? 'IT IS RUNNING!' : `${Math.round(f.dist * 100)}% line out`, x + w, y + 44,
    { size: 14, align: 'right', color: f.surge > 0.3 ? '#ff8a6b' : DIM, weight: 900 });
}

export function drawCatchCard(ctx, g, x = 884, y = 486) {
  const c = g.lastCatch;
  if (!c) return;
  const w = 382, h = 118;
  panel(ctx, x, y, w, h, RARITY[c.species.rarity].color);
  text(ctx, c.quality || 'CAUGHT!', x + 16, y + 20, { size: 14, weight: 900, color: GOLD });
  text(ctx, `+${c.value}c`, x + w - 16, y + 22, { size: 24, align: 'right', weight: 900, color: GOLD });
  drawFish(ctx, c.species, x + 82, y + 68, 128, 1, { wiggle: g.t * 9 });
  text(ctx, c.species.name, x + 162, y + 48, { size: 21, weight: 900, color: INK });
  text(ctx, `${RARITY[c.species.rarity].name} · ${c.weight} kg${c.trophy ? ' · ★ TROPHY' : ''}`, x + 162, y + 72,
    { size: 14.5, color: RARITY[c.species.rarity].color, weight: 800 });
  text(ctx, `Creel now ${g.creelCount} fish · ${g.creelValue}c`, x + 162, y + 94, { size: 13.5, color: DIM, weight: 700 });
}

function drawLedger(ctx, g) {
  const x = 14, y = 112, w = 660, h = 492;
  panel(ctx, x, y, w, h);
  text(ctx, '📖 CATCH LEDGER', x + 20, y + 28, { size: 21, weight: 900, color: GOLD });
  text(ctx, `${Object.keys(g.ledger).length}/${SPECIES.length} species · ${g.totalCaught} landed all-time`, x + w - 20, y + 28,
    { size: 14, align: 'right', color: DIM, weight: 700 });
  const cols = 5, cw = (w - 40) / cols, ch = 138;
  SPECIES.forEach((s, i) => {
    const cx = x + 20 + (i % cols) * cw, cy = y + 48 + Math.floor(i / cols) * ch;
    const rec = g.ledger[s.id];
    ctx.fillStyle = rec ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    rr(ctx, cx + 3, cy + 3, cw - 6, ch - 8, 10); ctx.fill();
    ctx.strokeStyle = rec ? RARITY[s.rarity].color : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.4; ctx.stroke();
    if (rec) drawFish(ctx, s, cx + cw / 2, cy + 34, 92, 1, { wiggle: g.t * 6 + i });
    else text(ctx, '? ? ?', cx + cw / 2, cy + 36, { size: 22, align: 'center', color: DIM, weight: 900 });
    text(ctx, rec ? s.name : 'Undiscovered', cx + cw / 2, cy + 70, { size: 12.5, align: 'center', color: rec ? INK : DIM, weight: 900 });
    text(ctx, RARITY[s.rarity].name, cx + cw / 2, cy + 90, { size: 12, align: 'center', color: RARITY[s.rarity].color, weight: 800 });
    text(ctx, rec ? `×${rec.count} · best ${rec.best} kg` : `${s.zones[0]} · ${s.bait}`,
      cx + cw / 2, cy + 108, { size: 11.5, align: 'center', color: DIM, weight: 700 });
  });
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, 520, 556, 140, 44, 10); ctx.fill();
  text(ctx, 'Close (L)', 590, 578, { size: 16, align: 'center', weight: 900 });
}

function drawShop(ctx, g) {
  const x = 14, y = 112, w = 640, h = 492;
  panel(ctx, x, y, w, h);
  const dayEnd = g.phase === 'dayend';
  text(ctx, dayEnd ? `🌙 DAY ${g.day} LEDGER — harbor shop` : '🛠 HARBOR SHOP', x + 20, y + 28, { size: 22, weight: 900, color: GOLD });
  text(ctx, `◉ ${g.coins}c`, x + w - 20, y + 28, { size: 22, align: 'right', weight: 900, color: GOLD });
  text(ctx, `Today: ${g.todayCount} fish · ${g.todayValue}c ledgered · contracts ${g.contracts.filter((c) => c.done).length}/3 done · creel ${g.creelCount} fish worth ${g.creelValue}c`,
    x + 20, y + 56, { size: 14.5, color: DIM, weight: 700 });
  UPGRADES.forEach((u, i) => {
    const uy = 196 + i * 74, level = g.upgrades[u.id], maxed = level >= u.max;
    const cost = maxed ? null : upgradeCost(u, level);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(ctx, 34, uy - 6, 600, 64, 11); ctx.fill();
    text(ctx, `${u.name}`, 52, uy + 14, { size: 19, weight: 900 });
    text(ctx, u.desc, 52, uy + 38, { size: 13.5, color: DIM, weight: 600 });
    for (let p = 0; p < u.max; p++) {
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(336 + p * 22, uy + 16, 7.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, `Lv${level}/${u.max}`, 336, uy + 40, { size: 13, color: DIM, weight: 800 });
    const afford = !maxed && g.coins >= cost;
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.14)' : afford ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.14)';
    rr(ctx, 470, uy, 150, 46, 10); ctx.fill();
    text(ctx, maxed ? 'MAXED' : `Buy · ${cost}c`, 545, uy + 23,
      { size: 17, align: 'center', weight: 900, color: afford ? '#3a1c05' : DIM, shadow: !afford });
  });
  const row = [
    [40, 190, `Sell creel +${g.creelValue}c`, g.creelValue > 0],
    [246, 190, dayEnd ? `Sail to Day ${g.day + 1} →` : 'End day →', true],
    [452, 168, dayEnd ? 'Keep browsing' : 'Close (B)', true],
  ];
  for (const [bx, bw, label, hot] of row) {
    ctx.fillStyle = hot ? 'rgba(127,224,168,0.92)' : 'rgba(255,255,255,0.14)';
    rr(ctx, bx, 516, bw, 48, 11); ctx.fill();
    text(ctx, label, bx + bw / 2, 540, { size: 16.5, align: 'center', weight: 900, color: hot ? '#0c2e1c' : DIM, shadow: !hot });
  }
}

function drawHelp(ctx, g) {
  const x = 180, y = 112, w = 920, h = 492;
  panel(ctx, x, y, w, h);
  text(ctx, 'HOW TO FISH THE EMBER SHOALS', x + 28, y + 34, { size: 24, weight: 900, color: GOLD });
  const lines = [
    ['Cast', 'Aim with the mouse or A/D. HOLD Space / mouse to charge power, release to cast.'],
    ['Bait & depth', 'Keys 1–3 pick bait, Q/E set lure depth. Species have favourite zones, baits and depths.'],
    ['Hook', 'Fish shadows circle the bobber. When it dips with a !, press Space / click fast —'],
    ['', 'a perfect hook tires the fish before the fight even starts.'],
    ['Fight', 'HOLD Space / mouse to reel. Watch tension: red means ease off or the line snaps.'],
    ['', 'Fish surge in runs — release then, reel between runs. A/D steers. Slack too long and it escapes.'],
    ['Ledger', 'Every catch is written into the almanac (L). Fill all 15 species, chase trophy weights.'],
    ['Contracts', 'Three market contracts a day (top right) pay bonus coins the moment they complete.'],
    ['Shop', 'Sell the creel and upgrade rod, line, lures and boat (B). Boat Lv1 opens the Mangrove'],
    ['', 'Channel, Lv2 the Moonlit Deep, where the Harbor Leviathan waits.'],
    ['Goal', `Earn ${LANTERN_GOAL}c over your career to relight the harbor lantern and become Tidekeeper.`],
    ['Keys', 'P/Esc pause · M mute · R restart day · Z/X/C switch zone · ?seed=123 for a seeded run.'],
  ];
  lines.forEach(([k, v], i) => {
    const ly = y + 76 + i * 33;
    if (k) text(ctx, k, x + 28, ly, { size: 16, weight: 900, color: '#9fd8ff' });
    text(ctx, v, x + 150, ly, { size: 16, color: INK, weight: 600 });
  });
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, 520, 556, 140, 44, 10); ctx.fill();
  text(ctx, 'Close (H)', 590, 578, { size: 16, align: 'center', weight: 900 });
}

export function drawHud(ctx, g) {
  drawTopBar(ctx, g);
  drawZoneTabs(ctx, g);
  drawContracts(ctx, g);
  if (g.panel === 'ledger') drawLedger(ctx, g);
  if (g.panel === 'shop' || g.phase === 'dayend') drawShop(ctx, g);
  if (g.panel === 'help') drawHelp(ctx, g);
  if (!g.panel && g.phase !== 'dayend') {
    if (g.phase !== 'fight') drawBaitGear(ctx, g);
    drawPrompt(ctx, g);
    drawFightMeters(ctx, g);
  }
  if (g.lastCatch && g.phase !== 'dayend' && (g.catchCardT > 0 || g.panel === 'ledger')) {
    drawCatchCard(ctx, g, g.panel === 'ledger' ? 884 : 884, g.panel === 'ledger' ? 486 : 486);
  }
  if (g.lanternLit && g.phase !== 'dayend') {
    ctx.fillStyle = 'rgba(255,209,102,0.16)';
    rr(ctx, W / 2 - 330, 66, 660, 0.1, 1); ctx.fill(); // lantern glow strip under tabs
  }
  if (g.paused) {
    ctx.fillStyle = 'rgba(4,10,20,0.62)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 24, { size: 54, align: 'center', weight: 900, color: GOLD });
    text(ctx, 'Press P or Esc to keep fishing', W / 2, H / 2 + 26, { size: 20, align: 'center', color: INK });
  }
  // Footer controls strip.
  ctx.fillStyle = 'rgba(5,12,22,0.92)'; ctx.fillRect(0, H - 32, W, 32);
  text(ctx, 'Mouse/A·D aim · HOLD Space cast & reel · 1–3 bait · Q/E depth · Z/X/C zone · L ledger · B shop · H help · P pause · M mute · R restart day',
    W / 2, H - 16, { size: 14.5, align: 'center', color: DIM, weight: 700 });
  if (g.muted) text(ctx, '🔇 muted', W - 16, H - 48, { size: 14, align: 'right', color: DIM, weight: 800 });
}
