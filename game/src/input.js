import { FIELD } from './config.js';

// Re-export action flags from ui.js? Instead define here to avoid cycle. We'll define locally.
// (ui.js imports SCREEN constants only from render? keep input self-contained)
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RELOAD = 4;
export const ACTION_INTERACT = 8;
export const ACTION_UPGRADE_1 = 16;
export const ACTION_UPGRADE_2 = 32;
export const ACTION_UPGRADE_3 = 64;
export const ACTION_UPGRADE_4 = 128;
export const ACTION_UPGRADE_5 = 256;

const KEYS_UP = new Set(['ArrowUp', 'KeyW']);
const KEYS_DOWN = new Set(['ArrowDown', 'KeyS']);
const KEYS_LEFT = new Set(['ArrowLeft', 'KeyA']);
const KEYS_RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RELOAD = new Set(['KeyR']);

export function createInput(canvas, renderer) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let mouseDown = false;
  let actions = 0;
  const keys = new Set();

  function updatePointer(clientX, clientY) {
    const p = renderer.worldFromClient(clientX, clientY);
    mouseX = p.x;
    mouseY = p.y;
  }

  window.addEventListener('keydown', (event) => {
    if (KEYS_LEFT.has(event.code)) left = true;
    else if (KEYS_RIGHT.has(event.code)) right = true;
    else if (KEYS_UP.has(event.code)) up = true;
    else if (KEYS_DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      keys.add('Space');
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RELOAD.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RELOAD;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_INTERACT;
    } else if (event.code === 'Digit1') { if (!event.repeat) actions |= ACTION_UPGRADE_1; }
    else if (event.code === 'Digit2') { if (!event.repeat) actions |= ACTION_UPGRADE_2; }
    else if (event.code === 'Digit3') { if (!event.repeat) actions |= ACTION_UPGRADE_3; }
    else if (event.code === 'Digit4') { if (!event.repeat) actions |= ACTION_UPGRADE_4; }
    else if (event.code === 'Digit5') { if (!event.repeat) actions |= ACTION_UPGRADE_5; }
    else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (KEYS_LEFT.has(event.code)) left = false;
    else if (KEYS_RIGHT.has(event.code)) right = false;
    else if (KEYS_UP.has(event.code)) up = false;
    else if (KEYS_DOWN.has(event.code)) down = false;
    else if (CONFIRM.has(event.code)) keys.delete('Space');
  });

  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false; mouseDown = false; keys.clear();
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      mouseDown = true;
      actions |= ACTION_CONFIRM;
      updatePointer(event.clientX, event.clientY);
    }
  });
  window.addEventListener('mousemove', (event) => {
    updatePointer(event.clientX, event.clientY);
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouseDown = false;
  });

  return {
    direction() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      return { x, y };
    },
    aim() { return { x: mouseX, y: mouseY }; },
    shooting() { return mouseDown || keys.has('Space'); },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
