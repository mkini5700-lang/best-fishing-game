// Keyboard and mouse input: one queue of actions per frame, plus the
// pointer position in canvas coordinates and whether the button is held.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOP = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clicks = [];
  let held = false;
  let pointer = { x: 0, y: 0 };

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'Enter') { actions |= ACTION_CONFIRM; e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    if (e.code === 'KeyS') actions |= ACTION_SHOP;
    if (e.code === 'KeyM') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => {
    pointer = toCanvas(e);
    held = true;
    clicks.push({ ...pointer });
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { held = false; });
  window.addEventListener('pointermove', (e) => { pointer = toCanvas(e); });

  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeClicks() { const c = clicks; clicks = []; return c; },
    isHeld() { return held || keys.has('Space'); },
    pointer() { return pointer; },
    key(code) { return keys.has(code); },
  };
}
