import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    radius: PLAYER.radius,
    angle: -Math.PI / 2,
    speed: PLAYER.speed,
    health: PLAYER.maxHealth,
    maxHealth: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    maxHunger: PLAYER.maxHunger,
    ammo: PLAYER.ammo,
    reserve: PLAYER.reserve,
    magCapacity: PLAYER.ammo,
    reloadTime: PLAYER.reloadTime,
    fireInterval: PLAYER.fireInterval,
    damage: PLAYER.bulletDamage,
    invuln: 0,
    alive: true,
    reloading: false,
    reloadTimer: 0,
    fireCooldown: 0,
    flash: 0,
  };
}

export function resetPlayer(player) {
  player.x = FIELD.width / 2;
  player.y = FIELD.height / 2;
  player.angle = -Math.PI / 2;
  player.speed = PLAYER.speed;
  player.health = PLAYER.maxHealth;
  player.maxHealth = PLAYER.maxHealth;
  player.hunger = PLAYER.maxHunger;
  player.maxHunger = PLAYER.maxHunger;
  player.ammo = PLAYER.ammo;
  player.reserve = PLAYER.reserve;
  player.magCapacity = PLAYER.ammo;
  player.reloadTime = PLAYER.reloadTime;
  player.fireInterval = PLAYER.fireInterval;
  player.damage = PLAYER.bulletDamage;
  player.invuln = 0;
  player.alive = true;
  player.reloading = false;
  player.reloadTimer = 0;
  player.fireCooldown = 0;
  player.flash = 0;
}

export function movePlayer(player, dir, dt) {
  const len = Math.hypot(dir.x, dir.y);
  const nx = len > 1 ? dir.x / len : dir.x;
  const ny = len > 1 ? dir.y / len : dir.y;
  player.x += nx * player.speed * dt;
  player.y += ny * player.speed * dt;
  player.x = Math.max(player.radius, Math.min(FIELD.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(FIELD.height - player.radius, player.y));
}

export function aimPlayer(player, worldX, worldY) {
  player.angle = Math.atan2(worldY - player.y, worldX - player.x);
}

export function tickPlayer(player, dt) {
  if (!player.alive) return;
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) player.health -= PLAYER.starveDamage * dt;
  if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
  if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.flash > 0) player.flash = Math.max(0, player.flash - dt);

  if (player.reloading) {
    player.reloadTimer -= dt;
    if (player.reloadTimer <= 0) {
      const need = player.magCapacity - player.ammo;
      const take = Math.min(need, player.reserve);
      player.ammo += take;
      player.reserve -= take;
      player.reloading = false;
      player.reloadTimer = 0;
    }
  }
  if (player.health <= 0) {
    player.health = 0;
    player.alive = false;
  }
}

export function canShoot(player) {
  return player.alive && !player.reloading && player.ammo > 0 && player.fireCooldown <= 0;
}

export function consumeShot(player) {
  player.ammo -= 1;
  player.fireCooldown = player.fireInterval;
  player.flash = 0.08;
  if (player.ammo <= 0 && player.reserve > 0) startReload(player);
}

export function startReload(player) {
  if (player.reloading || player.reserve <= 0 || player.ammo >= player.magCapacity) return false;
  player.reloading = true;
  player.reloadTimer = player.reloadTime;
  return true;
}

export function damagePlayer(player, amount, invulnOverride) {
  if (player.invuln > 0) return 0;
  player.health = Math.max(0, player.health - amount);
  player.invuln = invulnOverride ?? PLAYER.invuln;
  if (player.health <= 0) player.alive = false;
  return amount;
}
