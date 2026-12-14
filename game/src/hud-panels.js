// hud-panels.js — the interface, kept at the edges: one slim top bar, a
// spot-map strip along the bottom, a tension gauge only while fighting,
// and full ledger / dock-shop panels with type big enough to read small.
import { VIEW, roundRect } from './render-scene.js';
import { SPOTS, spotById } from './spot-map.js';
import { SPECIES } from './species-data.js';
import { UPGRADES, creelValue, almanacCount, LANTERN_GOAL } from './world-state.js';
import { cupStandings, CUP_DAYS } from './lantern-cup.js';
import { drawFish } from './render-fish.js';

const INK = '#f7ecd2';
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,22,38,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.45)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}
export function drawTopBar(ctx, world) {
  const spot = spotById(world.spotId);
  panel(ctx, 18, 14, VIEW.w - 36, 58, 0.78);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd98a';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('TIDELEDGER III', 38, 52);
  ctx.fillStyle = INK; ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(`Day ${world.day}/${CUP_DAYS}`, 330, 52);
  ctx.fillText(`${world.coins.toLocaleString()}c / ${LANTERN_GOAL.toLocaleString()}c lantern`, 470, 52);
  ctx.fillText(`Creel ${world.creel.length} · ${creelValue(world)}c`, 830, 52);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Cup ${world.cup.you} pts`, 1068, 52);
  ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#e8dcc0';
  ctx.fillText(`${spot.name} — ${spot.blurb} · ${world.conditions.label} · bait ${world.bait} · ${world.depth}`, 38, 100);
}
export function drawSpotStrip(ctx, world) {
  const y = VIEW.h - 64;
  panel(ctx, 18, y, VIEW.w - 36, 50, 0.78);
  const slotW = (VIEW.w - 36) / SPOTS.length;
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * slotW;
    const active = spot.id === world.spotId;
    if (active) {
      ctx.fillStyle = 'rgba(255,196,96,0.28)';
      roundRect(ctx, x + 6, y + 6, slotW - 12, 38, 10); ctx.fill();
      ctx.strokeStyle = '#ffc460'; ctx.lineWidth = 2;
      roundRect(ctx, x + 6, y + 6, slotW - 12, 38, 10); ctx.stroke();
    }
    ctx.fillStyle = active ? '#ffe9bd' : '#b9c6d4';
    ctx.font = `${active ? '800' : '600'} 18px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} ${spot.name}`, x + slotW / 2, y + 33);
  });
  ctx.textAlign = 'left';
}
export function drawControlsHint(ctx, text) {
  ctx.font = '600 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 36;
  panel(ctx, VIEW.w / 2 - w / 2, VIEW.h - 112, w, 36, 0.7);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(text, VIEW.w / 2, VIEW.h - 88);
  ctx.textAlign = 'left';
}
export function drawTensionGauge(ctx, tension, moodLabel, gx = VIEW.w - 372, gy = 128) {
  const x = gx, y = gy, w = 344, h = 64; // wide enough + inset so label never clips
  panel(ctx, x, y, w, h, 0.85);
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  const label = `LINE TENSION · ${moodLabel}`;
  let fontPx = 20;
  ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
  while (fontPx > 13 && ctx.measureText(label).width > w - 36) {
    fontPx -= 1;
    ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
  }
  ctx.fillText(label, x + 18, y + 27);
  const grad = ctx.createLinearGradient(x + 18, 0, x + w - 18, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.62, '#f2c14e'); grad.addColorStop(0.85, '#e86a4a'); grad.addColorStop(1, '#d63c2e');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 18, y + 36, w - 36, 15, 7); ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x + 18, y + 36, Math.max(12, (w - 36) * Math.min(1, tension)), 15, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 18 + (w - 36) * 0.85, y + 33); ctx.lineTo(x + 18 + (w - 36) * 0.85, y + 54); ctx.stroke();
}
export function drawCatchBanner(ctx, title, subtitle, cx = VIEW.w / 2 + 130, top = 118) {
  ctx.textAlign = 'center';
  ctx.font = '900 50px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(title).width, 420) + 64;
  panel(ctx, cx - w / 2, top, w, 100, 0.82);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(title, cx, top + 50);
  ctx.fillStyle = INK; ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(subtitle, cx, top + 84);
  ctx.textAlign = 'left';
}
export function drawStrikeCallout(ctx) {
  ctx.save();
  ctx.translate(VIEW.w * 0.68, 210); ctx.rotate(-0.05);
  ctx.font = '900 76px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(10,22,38,0.85)';
  ctx.strokeText('STRIKE!', 0, 0);
  ctx.fillStyle = '#ffd23e'; ctx.fillText('STRIKE!', 0, 0);
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.lineWidth = 7; ctx.strokeText('SPACE — set the hook!', 0, 44);
  ctx.fillStyle = '#ffffff'; ctx.fillText('SPACE — set the hook!', 0, 44);
  ctx.restore(); ctx.textAlign = 'left';
}
// The ledger: almanac grid (24 species), Lantern Cup standings, and the
// day's worth — all in large type.
export function drawLedger(ctx, world) {
  panel(ctx, 54, 40, VIEW.w - 108, VIEW.h - 80, 0.94);
  ctx.fillStyle = '#ffd98a'; ctx.font = '900 40px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`THE TIDE-LEDGER · Day ${world.day} of ${CUP_DAYS}`, 92, 98);
  ctx.fillStyle = INK; ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText(`Almanac ${almanacCount(world)}/24 species · best combo ×${world.bestCombo} · contract: ${world.contract.name} (${world.contractDone ? 'paid' : world.contract.reward + 'c'})`, 92, 138);
  // almanac grid 8 x 3
  const gx = 92, gy = 162, cellW = 86, cellH = 104;
  SPECIES.forEach((s, i) => {
    const cx = gx + (i % 8) * cellW, cy = gy + Math.floor(i / 8) * cellH;
    const caught = world.almanac[s.id] !== undefined;
    ctx.fillStyle = caught ? 'rgba(255,214,140,0.14)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, cx + 3, cy + 3, cellW - 6, cellH - 6, 10); ctx.fill();
    drawFish(ctx, s, cx + cellW / 2, cy + 32, 50, { silhouette: !caught, time: 1.2, phase: i });
    ctx.fillStyle = caught ? '#ffe9bd' : '#7e8ea3';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    wrapName(ctx, caught ? s.name : '???', cx + cellW / 2, cy + 70, cellW - 10);
    if (caught) { ctx.font = '600 12.5px system-ui, sans-serif'; ctx.fillText(`${world.almanac[s.id].toFixed(1)}kg`, cx + cellW / 2, cy + 95); }
  });
  ctx.textAlign = 'left';
  // cup standings
  const sx = 812, sy = 162;
  ctx.fillStyle = '#ffd98a'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('LANTERN CUP', sx, sy + 30);
  ctx.fillStyle = '#e8dcc0'; ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`decided day ${CUP_DAYS} · trophies ×2.1`, sx, sy + 60);
  cupStandings(world.cup).forEach((row, i) => {
    const ry = sy + 86 + i * 56;
    if (row.you) { ctx.fillStyle = 'rgba(255,196,96,0.25)'; roundRect(ctx, sx - 10, ry - 32, 360, 48, 10); ctx.fill(); }
    ctx.fillStyle = row.you ? '#ffe9bd' : INK;
    ctx.font = `${row.you ? '900' : '700'} 27px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${row.name}`, sx, ry);
    ctx.textAlign = 'right'; ctx.fillText(`${row.pts} pts`, sx + 350, ry); ctx.textAlign = 'left';
  });
  // day's worth
  const wy = 524;
  ctx.fillStyle = '#ffd98a'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText("TODAY'S WORTH", 92, wy);
  ctx.fillStyle = INK; ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(`Creel ${world.creel.length} fish = ${creelValue(world)}c`, 92, wy + 42);
  ctx.fillText(`Coins ${world.coins.toLocaleString()}c → ${LANTERN_GOAL.toLocaleString()}c lantern goal`, 92, wy + 82);
  ctx.fillStyle = '#e8dcc0'; ctx.font = '600 21px system-ui, sans-serif';
  world.log.slice(0, 3).forEach((line, i) => ctx.fillText(`· ${line}`, 560, wy + 6 + i * 34));
  ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#b9c6d4';
  ctx.fillText('L close ledger · P dock shop · N end day', 92, VIEW.h - 66);
}
function wrapName(ctx, name, x, y, maxW) {
  if (ctx.measureText(name).width <= maxW) { ctx.fillText(name, x, y); return; }
  const parts = name.split(' ');
  const mid = Math.ceil(parts.length / 2);
  ctx.fillText(parts.slice(0, mid).join(' '), x, y - 7);
  ctx.fillText(parts.slice(mid).join(' '), x, y + 9);
}
// The dock shop: sell the creel, buy one of four upgrades, large type.
export function drawShop(ctx, world) {
  panel(ctx, 150, 56, VIEW.w - 300, VIEW.h - 112, 0.95);
  ctx.fillStyle = '#ffd98a'; ctx.font = '900 42px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THE DOCK SHOP', 200, 124);
  ctx.fillStyle = INK; ctx.font = '800 29px system-ui, sans-serif';
  ctx.fillText(`Coins ${world.coins.toLocaleString()}c · lantern goal ${LANTERN_GOAL.toLocaleString()}c`, 200, 170);
  // sell row
  ctx.fillStyle = 'rgba(87,199,133,0.22)';
  roundRect(ctx, 200, 196, VIEW.w - 400, 76, 14); ctx.fill();
  ctx.strokeStyle = '#57c785'; ctx.lineWidth = 2.4;
  roundRect(ctx, 200, 196, VIEW.w - 400, 76, 14); ctx.stroke();
  ctx.fillStyle = '#d9ffe6'; ctx.font = '900 31px system-ui, sans-serif';
  ctx.fillText(`[Enter] Sell creel: ${world.creel.length} fish`, 228, 246);
  ctx.textAlign = 'right';
  ctx.fillText(`+${creelValue(world)}c → ${(world.coins + creelValue(world)).toLocaleString()}c`, VIEW.w - 228, 246);
  ctx.textAlign = 'left';
  UPGRADES.forEach((up, i) => {
    const y = 300 + i * 82;
    const owned = world.gear[up.id] >= 1;
    const afford = world.coins >= up.cost;
    ctx.fillStyle = owned ? 'rgba(255,214,140,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, 200, y, VIEW.w - 400, 68, 14); ctx.fill();
    ctx.fillStyle = owned ? '#ffd98a' : afford ? INK : '#8fa0b5';
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillText(`[${i + 1}] ${up.name}`, 228, y + 32);
    ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = '#c9d6e4';
    ctx.fillText(up.note, 228, y + 58);
    ctx.textAlign = 'right';
    ctx.font = '900 29px system-ui, sans-serif';
    ctx.fillStyle = owned ? '#ffd98a' : afford ? '#a7e8c0' : '#8fa0b5';
    ctx.fillText(owned ? 'OWNED' : `${up.cost}c`, VIEW.w - 228, y + 44);
    ctx.textAlign = 'left';
  });
  ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = '#b9c6d4';
  ctx.fillText('P close shop · gear changes the cast, the fight and the night', 200, VIEW.h - 84);
}
