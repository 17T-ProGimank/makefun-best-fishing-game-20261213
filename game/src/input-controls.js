// input-controls.js — keyboard and mouse, translated into game verbs.
// main.js supplies handlers; this file only knows keys. Holding SPACE (or
// the mouse) is the one continuous verb: charge the cast, then reel.

export function bindInput(handlers) {
  const held = new Set();

  function press(action) {
    if (handlers[action]) handlers[action]();
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(key);
    if (key === ' ') press('holdStart');
    else if (key === 'b') press('cycleBait');
    else if (key === 'q') press('depthUp');
    else if (key === 'e') press('depthDown');
    else if (key === '1') press('zone0');
    else if (key === '2') press('zone1');
    else if (key === '3') press('zone2');
    else if (key === 'l') press('toggleLedger');
    else if (key === 'p') press('toggleShop');
    else if (key === 'v') press('sellCreel');
    else if (key === 'n') press('endDay');
    else if (key === 'm') press('toggleMute');
    else if (key === 'escape') press('closePanels');
    else if (key === 'arrowleft' || key === 'a') press('aimLeft');
    else if (key === 'arrowright' || key === 'd') press('aimRight');
    else if (key === 'arrowup' || key === 'w') press('menuUp');
    else if (key === 'arrowdown' || key === 's') press('menuDown');
    else if (key === 'enter') press('confirm');
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    held.delete(key);
    if (key === ' ') press('holdEnd');
  });

  window.addEventListener('pointerdown', () => press('holdStart'));
  window.addEventListener('pointerup', () => press('holdEnd'));

  return {
    isHeld: (key) => held.has(key),
    aimDirection() {
      let dir = 0;
      if (held.has('arrowleft') || held.has('a')) dir -= 1;
      if (held.has('arrowright') || held.has('d')) dir += 1;
      return dir;
    },
  };
}
