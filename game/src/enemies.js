import { ENEMY_DEFS, FIELD, PICKUP, WAVE } from './config.js';
import { createRandom } from './config.js';

export const ENEMY_TYPES = ['crawler', 'brute', 'flyer'];

export function spawnEnemy(type, wave, x, y) {
  const def = ENEMY_DEFS[type];
  const hp = def.health * (1 + (wave - 1) * 0.15);
  const speed = def.speed * (1 + (wave - 1) * 0.06);
  return {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp,
    maxHp: hp,
    speed,
    damage: def.damage * (1 + (wave - 1) * 0.1),
    scrap: def.scrap,
    color: def.color,
    alive: true,
    flash: 0,
    age: 0,
    wave,
  };
}

export function edgeSpawnPosition(rng) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: rng() * FIELD.width, y: -20 };
  if (side === 1) return { x: FIELD.width + 20, y: rng() * FIELD.height };
  if (side === 2) return { x: rng() * FIELD.width, y: FIELD.height + 20 };
  return { x: -20, y: rng() * FIELD.height };
}

export function spawnEnemyAtEdge(game, type, wave) {
  const pos = edgeSpawnPosition(game.rng);
  const enemy = spawnEnemy(type, wave, pos.x, pos.y);
  game.enemies.push(enemy);
  return enemy;
}

export function updateEnemies(enemies, player, dt, particles, pickups, barricade, game, audio) {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.age += dt;
    if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    let mx = dx / dist;
    let my = dy / dist;
    if (enemy.type === 'flyer') {
      const perp = Math.sin(enemy.age * 6) * 0.8;
      const px = -my * perp;
      const py = mx * perp;
      mx += px;
      my += py;
      const n = Math.hypot(mx, my) || 1;
      mx /= n;
      my /= n;
    }
    enemy.x += mx * enemy.speed * dt;
    enemy.y += my * enemy.speed * dt;

    const d = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (d < enemy.radius + player.radius) {
      const damage = enemy.damage;
      let playerDamage = damage;
      let wallDamage = 0;
      if (barricade.hp > 0) {
        wallDamage = damage * 0.55;
        playerDamage = damage * 0.45;
        barricade.hp = Math.max(0, barricade.hp - wallDamage);
      }
      player.health = Math.max(0, player.health - playerDamage);
      player.invuln = Math.max(player.invuln, 0.35);
      enemy.alive = false;
      game.shake = Math.max(game.shake || 0, 0.35);
      game.hitFlash = 0.35;
      spawnBurst(particles, enemy.x, enemy.y, 20, enemy.color);
      if (audio && audio.hit) audio.hit();
      if (player.health <= 0) player.alive = false;
    }
  }
  // remove dead
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    if (!enemies[i].alive) enemies.splice(i, 1);
  }
}

export function damageEnemy(enemy, amount, game, audio) {
  if (!enemy || !enemy.alive) return false;
  enemy.hp -= amount;
  enemy.flash = 0.12;
  if (enemy.hp <= 0) {
    enemy.alive = false;
    game.score += enemy.scrap * 5;
    game.pickups.push({ type: 'scrap', x: enemy.x, y: enemy.y, value: enemy.scrap, life: 6, radius: 10 });
    if (game.rng() < PICKUP.foodChance) game.pickups.push({ type: 'food', x: enemy.x + 4, y: enemy.y - 4, value: 1, life: 6, radius: 10 });
    if (game.rng() < PICKUP.ammoChance) game.pickups.push({ type: 'ammo', x: enemy.x - 4, y: enemy.y + 4, value: 1, life: 6, radius: 10 });
    return true;
  }
  return false;
}

// placeholder import to avoid circular; particles imported by caller? We'll export helper below.
export function spawnBurst(particles, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 120;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, maxLife: 0.7, size: 2 + Math.random() * 3, color, drag: 0.92 });
  }
}
