export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_UPGRADE = 'upgrade';
export const SCREEN_OVER = 'over';

export const UPGRADE_LAYOUT = {
  panelX: 300,
  panelY: 150,
  panelW: 680,
  rowH: 74,
  startY: 260,
};

export function upgradeIndexAt(x, y) {
  const L = UPGRADE_LAYOUT;
  if (x < L.panelX || x > L.panelX + L.panelW) return -1;
  const first = L.startY;
  const last = first + 5 * L.rowH;
  if (y < first || y > last) return -1;
  return Math.floor((y - first) / L.rowH);
}

export function upgradeContinueRect() {
  return { x: 470, y: 640, w: 340, h: 44 };
}

export function isInsideRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
