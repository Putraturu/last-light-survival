import { BULLET, FIELD } from './config.js';
import { spawnBurst } from './enemies.js';
import { spawnMuzzle } from './particles.js';

export function createBullets() {
  return [];
}

export function spawnBullet(bullets, player, particles, audio) {
  if (!player.alive) return false;
  if (player.reloading || player.ammo <= 0 || player.fireCooldown > 0) return false;
  const c = Math.cos(player.angle);
  const s = Math.sin(player.angle);
  const x = player.x + c * (player.radius + 4);
  const y = player.y + s * (player.radius + 4);
  bullets.push({ x, y, vx: c * BULLET.speed, vy: s * BULLET.speed, life: BULLET.life, damage: player.damage, radius: BULLET.radius, fromPlayer: true });
  player.ammo -= 1;
  player.fireCooldown = player.fireInterval;
  player.flash = 0.07;
  spawnMuzzle(particles, x, y, player.angle);
  if (player.ammo <= 0 && player.reserve > 0) {
    player.reloading = true;
    player.reloadTimer = player.reloadTime;
  }
  if (audio && audio.shoot) audio.shoot();
  return true;
}

export function updateBullets(bullets, enemies, particles, game, audio) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.life -= 1 / 60;
    b.x += b.vx / 60;
    b.y += b.vy / 60;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      bullets.splice(i, 1);
      continue;
    }
    let hit = false;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const d = Math.hypot(enemy.x - b.x, enemy.y - b.y);
      if (d < enemy.radius + b.radius) {
        enemy.hp -= b.damage;
        enemy.flash = 0.1;
        spawnBurst(particles, b.x, b.y, 8, '#fde68a');
        game.shake = Math.max(game.shake || 0, 0.06);
        if (enemy.hp <= 0) {
          enemy.alive = false;
          game.score += enemy.scrap * 5;
          game.pickups.push({ type: 'scrap', x: enemy.x, y: enemy.y, value: enemy.scrap, life: 7, radius: 10 });
          if (game.rng() < 0.18) game.pickups.push({ type: 'food', x: enemy.x + 5, y: enemy.y - 5, value: 1, life: 7, radius: 10 });
          if (game.rng() < 0.22) game.pickups.push({ type: 'ammo', x: enemy.x - 5, y: enemy.y + 5, value: 1, life: 7, radius: 10 });
          spawnBurst(particles, enemy.x, enemy.y, 24, enemy.color);
          if (audio && audio.hit) audio.hit();
        }
        hit = true;
        break;
      }
    }
    if (hit) bullets.splice(i, 1);
  }
  // remove dead enemies
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    if (!enemies[i].alive) enemies.splice(i, 1);
  }
}
