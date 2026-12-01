export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 18,
  speed: 260,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 0.28,
  starveDamage: 4,
  ammo: 24,
  reserve: 72,
  reloadTime: 1.05,
  fireInterval: 0.17,
  bulletDamage: 12,
  invuln: 0.65,
  pickupRadius: 42,
};

export const BULLET = { speed: 760, radius: 4, life: 1.15 };

export const ENEMY_DEFS = {
  crawler: { radius: 14, speed: 135, health: 18, damage: 9, scrap: 4, color: '#6ee7b7' },
  brute: { radius: 26, speed: 74, health: 86, damage: 24, scrap: 14, color: '#f87171' },
  flyer: { radius: 12, speed: 175, health: 14, damage: 7, scrap: 7, color: '#c084fc' },
};

export const WAVE = {
  baseCount: 6,
  perWave: 2,
  spawnInterval: 0.95,
  minInterval: 0.24,
  intervalDrop: 0.06,
};

export const BARRICADE = { maxHp: 120 };

export const PICKUP = {
  scrapValue: 1,
  foodHeal: 28,
  ammoGive: 18,
  foodChance: 0.18,
  ammoChance: 0.22,
};

export const UPGRADES = [
  { id: 'damage', name: 'Damage', desc: '+3 bullet damage', baseCost: 22, scale: 1.55, max: 6, apply: (p) => { p.damage += 3; } },
  { id: 'fireRate', name: 'Fire Rate', desc: 'faster shooting', baseCost: 24, scale: 1.55, max: 6, apply: (p) => { p.fireInterval = Math.max(0.07, p.fireInterval * 0.84); } },
  { id: 'moveSpeed', name: 'Move Speed', desc: '+22 speed', baseCost: 18, scale: 1.5, max: 6, apply: (p) => { p.speed += 22; } },
  { id: 'maxHealth', name: 'Max Health', desc: '+20 health', baseCost: 26, scale: 1.6, max: 5, apply: (p) => { p.maxHealth += 20; p.health = Math.min(p.maxHealth, p.health + 20); } },
  { id: 'barricade', name: 'Repair Wall', desc: 'restore barricade', baseCost: 16, scale: 1.35, max: 99, apply: (g) => { g.barricade.hp = g.barricade.maxHp; } },
];

export const PALETTE = {
  backdrop: '#05080f',
  groundA: '#121a2a',
  groundB: '#0e1524',
  grid: 'rgba(120,170,255,0.05)',
  player: '#7dd3fc',
  playerDark: '#0ea5e9',
  flash: 'rgba(255,244,180,0.35)',
  enemy: '#f87171',
  scrap: '#fbbf24',
  food: '#4ade80',
  ammo: '#60a5fa',
  barricade: '#94a3b8',
  text: '#eef2ff',
  muted: '#94a3b8',
  accent: '#fbbf24',
  danger: '#ef4444',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'last-light.best';

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
