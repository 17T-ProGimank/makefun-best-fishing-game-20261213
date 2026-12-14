// input-controls.js — keyboard + pointer, translated into game intents.
// Space casts / strikes / reels (hold), arrows pick spot and depth,
// B cycles bait, L ledger, P dock shop, H photo mode (clean HUD),
// N ends the day, M mutes. Pointer: press = space, tap spots to travel.
export function bindControls(canvas, handlers) {
  const held = { space: false };
  window.addEventListener('keydown', (e) => {
    if (e.repeat && e.code !== 'Space') return;
    switch (e.code) {
      case 'Space': e.preventDefault(); if (!held.space) { held.space = true; handlers.press(); } break;
      case 'ArrowLeft': handlers.moveSpot(-1); break;
      case 'ArrowRight': handlers.moveSpot(1); break;
      case 'ArrowUp': handlers.moveDepth(-1); break;
      case 'ArrowDown': handlers.moveDepth(1); break;
      case 'KeyB': handlers.cycleBait(); break;
      case 'KeyL': handlers.toggleLedger(); break;
      case 'KeyP': handlers.toggleShop(); break;
      case 'KeyH': handlers.togglePhoto(); break;
      case 'KeyN': handlers.endDay(); break;
      case 'KeyM': handlers.toggleMute(); break;
      case 'Enter': handlers.confirm(); break;
      case 'Digit1': case 'Digit2': case 'Digit3':
      case 'Digit4': case 'Digit5': case 'Digit6':
        handlers.number(Number(e.code.slice(5))); break;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { held.space = false; handlers.release(); }
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
    if (y > 0.9) handlers.number(Math.min(6, Math.floor(x * 6) + 1));
    else if (!held.space) { held.space = true; handlers.press(); }
  });
  window.addEventListener('pointerup', () => {
    if (held.space) { held.space = false; handlers.release(); }
  });
  return held;
}
