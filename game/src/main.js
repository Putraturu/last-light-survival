import { FIELD, STEP, PLAYER, BEST_KEY, createRandom } from './config.js';
import { createInput } from './input.js';
import { createPlayer, resetPlayer, movePlayer, aimPlayer, tickPlayer, canShoot, consumeShot, startReload } from './player.js';
import { spawnEnemyAtEdge, updateEnemies, spawnBurst } from './enemies.js';
import { createWaveState, startWave, updateWaves } from './waves.js';
import { createBullets, spawnBullet, updateBullets } from './bullets.js';
import { createParticles, spawnBurst as spawnBurstP, spawnMuzzle, spawnPickupSpark, updateParticles } from './particles.js';
import { applyUpgrade, upgradeEntries, upgradeCost, upgradeLevel } from './upgrades.js';
import { createRenderer } from './render.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_UPGRADE, SCREEN_OVER, upgradeIndexAt, upgradeContinueRect, isInsideRect } from './ui.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer);
const audio = createAudio();
const rng = createRandom(seed);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch {}
}

const game = {
  player: createPlayer(),
  enemies: [],
  bullets: [],
  particles: [],
  pickups: [],
  barricade: { hp: 120, maxHp: 120 },
  wave: createWaveState(),
  upgrades: { damage: 0, fireRate: 0, moveSpeed: 0, maxHealth: 0, barricade: 0 },
  scrap: 0,
  score: 0,
  best: readBest(),
  screen: SCREEN_TITLE,
  upgradePending: false,
  gameOver: false,
  shake: 0,
  hitFlash: 0,
  rng,
};

function resetRun() {
  resetPlayer(game.player);
  game.enemies = [];
  game.bullets = [];
  game.particles = [];
  game.pickups = [];
  game.barricade = { hp: 120, maxHp: 120 };
  game.wave = createWaveState();
  game.upgrades = { damage: 0, fireRate: 0, moveSpeed: 0, maxHealth: 0, barricade: 0 };
  game.scrap = 0;
  game.score = 0;
  game.upgradePending = false;
  game.gameOver = false;
  game.shake = 0;
  game.hitFlash = 0;
}

function spawnPickupCollect(pk) {
  if (pk.type === 'scrap') {
    game.scrap += pk.value;
    game.score += pk.value * 3;
    audio.pickup();
    spawnPickupSpark(game.particles, pk.x, pk.y, '#fbbf24');
  } else if (pk.type === 'food') {
    game.player.hunger = Math.min(game.player.maxHunger, game.player.hunger + 28);
    audio.food();
    spawnPickupSpark(game.particles, pk.x, pk.y, '#4ade80');
  } else if (pk.type === 'ammo') {
    game.player.reserve += 18;
    audio.ammo();
    spawnPickupSpark(game.particles, pk.x, pk.y, '#60a5fa');
  }
}

function updatePickups(dt) {
  for (const pk of game.pickups) {
    pk.life -= dt;
    const d = Math.hypot(game.player.x - pk.x, game.player.y - pk.y);
    if (d < game.player.pickupRadius || pk.life <= 0) {
      if (d < game.player.pickupRadius) spawnPickupCollect(pk);
      pk.life = 0;
    }
  }
  for (let i = game.pickups.length - 1; i >= 0; i -= 1) {
    if (game.pickups[i].life <= 0) game.pickups.splice(i, 1);
  }
}

function updateGame(control, dt, audioRef) {
  if (game.screen !== SCREEN_PLAY) return;
  const p = game.player;
  aimPlayer(p, control.aim.x, control.aim.y);
  movePlayer(p, control.dir, dt);
  tickPlayer(p, dt);
  if (control.shooting) spawnBullet(game.bullets, p, game.particles, audioRef);
  if (control.reload) startReload(p);
  updateBullets(game.bullets, game.enemies, game.particles, game, audioRef);
  updateEnemies(game.enemies, p, dt, game.particles, game.pickups, game.barricade, game, audioRef);
  updatePickups(dt);
  updateParticles(game.particles, dt);
  updateWaves(game, dt, audioRef);
  game.shake = Math.max(0, game.shake - dt * 1.6);
  game.hitFlash = Math.max(0, game.hitFlash - dt * 3.2);
  if (!p.alive || p.health <= 0) {
    game.gameOver = true;
  }
}

function demoControl(weak) {
  let nearest = null;
  let nd = Infinity;
  for (const e of game.enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    if (d < nd) { nd = d; nearest = e; }
  }
  const aim = nearest ? { x: nearest.x, y: nearest.y } : { x: game.player.x, y: game.player.y - 100 };

  // movement away from threats
  let ax = 0, ay = 0;
  for (const e of game.enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    const radius = weak ? 120 : 180;
    if (d < radius && d > 0) {
      ax += (game.player.x - e.x) / d;
      ay += (game.player.y - e.y) / d;
    }
  }
  if (Math.hypot(ax, ay) < 0.1) {
    ax = FIELD.width / 2 - game.player.x;
    ay = FIELD.height / 2 - game.player.y;
  }
  const len = Math.hypot(ax, ay) || 1;
  const dir = { x: ax / len, y: ay / len };

  // shooting
  const shooting = !!nearest && nd < 520;

  return { dir, aim, shooting, reload: false };
}

function autoUpgrade() {
  const entries = upgradeEntries(game);
  // prefer affordable upgrades that help survival
  let chosen = entries.find((e) => e.affordable && e.id === 'maxHealth');
  if (!chosen) chosen = entries.find((e) => e.affordable && e.id === 'barricade');
  if (!chosen) chosen = entries.find((e) => e.affordable);
  if (chosen) applyUpgrade(game, chosen.id, audio);
}

function stageShot(name) {
  resetRun();
  const silentAudio = {};
  if (name === 'start') {
    // gentle backdrop
    for (let i = 0; i < 30; i += 1) updateParticles(game.particles, STEP);
    game.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: game.best };
  }

  const weak = name === 'end';
  const targetSeconds = name === 'end' ? 30 : 14;
  let elapsed = 0;
  while (elapsed < targetSeconds && !game.gameOver) {
    if (game.upgradePending) {
      autoUpgrade();
      game.upgradePending = false;
      startWave(game, silentAudio);
    }
    if (!game.wave.active && !game.upgradePending) startWave(game, silentAudio);

    const control = demoControl(weak);
    updateGame(control, STEP, silentAudio);
    elapsed += STEP;
  }

  if (name === 'end' && !game.gameOver) {
    game.player.health = 0;
    game.player.alive = false;
    game.gameOver = true;
  }

  if (game.upgradePending) {
    // keep mid-combat for play shot
    autoUpgrade();
    game.upgradePending = false;
    startWave(game, silentAudio);
    // run a bit more
    for (let i = 0; i < 60 && !game.gameOver; i += 1) {
      const control = demoControl(weak);
      updateGame(control, STEP, silentAudio);
    }
  }

  const screen = game.gameOver ? SCREEN_OVER : SCREEN_PLAY;
  game.screen = screen;
  if (game.gameOver && game.score > game.best) {
    game.best = game.score;
    saveBest(game.best);
  }
  return { screen, best: game.best };
}

function startGame() {
  resetRun();
  startWave(game, audio);
  game.screen = SCREEN_PLAY;
  audio.start();
}

function handleActions() {
  const actions = input.takeActions();
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) {
    if (actions & 1) startGame();
    return;
  }
  if (game.screen === SCREEN_PAUSED) {
    if (actions & (2 | 1)) {
      game.screen = SCREEN_PLAY;
    }
    return;
  }
  if (game.screen === SCREEN_UPGRADE) {
    // number keys upgrades
    const map = [16, 32, 64, 128, 256];
    for (let i = 0; i < 5; i += 1) {
      if (actions & map[i]) {
        const entries = upgradeEntries(game);
        if (entries[i] && entries[i].affordable) applyUpgrade(game, entries[i].id, audio);
      }
    }
    if (actions & 1) {
      const p = input.aim();
      const idx = upgradeIndexAt(p.x, p.y);
      if (idx >= 0 && idx < 5) {
        const entries = upgradeEntries(game);
        if (entries[idx] && entries[idx].affordable) applyUpgrade(game, entries[idx].id, audio);
      } else {
        const cr = upgradeContinueRect();
        if (isInsideRect(p.x, p.y, cr)) {
          game.upgradePending = false;
          game.screen = SCREEN_PLAY;
          startWave(game, audio);
        }
      }
    }
    return;
  }
  // play
  if (actions & 2) {
    game.screen = SCREEN_PAUSED;
    return;
  }
  if (actions & 4) {
    startReload(game.player);
    if (game.player.reloading) audio.reload();
  }
}

let accumulator = 0;
let last = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  if (shot) return;
  accumulator += Math.min((now - last) / 1000, 0.25);
  last = now;

  handleActions();

  // transition to upgrade screen
  if (game.upgradePending && game.screen === SCREEN_PLAY) {
    game.screen = SCREEN_UPGRADE;
  }

  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_PLAY) {
    while (accumulator >= STEP && (game.screen === SCREEN_TITLE || game.screen === SCREEN_PLAY)) {
      if (game.screen === SCREEN_TITLE) {
        updateParticles(game.particles, STEP);
      } else {
        const control = {
          dir: input.direction(),
          aim: input.aim(),
          shooting: input.shooting(),
          reload: false,
        };
        updateGame(control, STEP, audio);
        if (game.gameOver) {
          game.screen = SCREEN_OVER;
          audio.gameOver();
          if (game.score > game.best) {
            game.best = game.score;
            saveBest(game.best);
          }
        }
      }
      accumulator -= STEP;
    }
  } else {
    accumulator = 0;
  }

  renderer.draw(game, game.screen, game.best);
}

// handle reload action flag stored? We used actions & 4 in handleActions. Good.

if (shot) {
  const scene = stageShot(shot);
  game.screen = scene.screen;
  game.best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(game, game.screen, game.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}
