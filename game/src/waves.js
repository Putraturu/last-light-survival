import { WAVE } from './config.js';
import { spawnEnemyAtEdge } from './enemies.js';

export function createWaveState() {
  return { number: 0, active: false, spawning: false, queue: 0, spawned: 0, timer: 0, total: 0 };
}

export function startWave(game, audio) {
  game.wave.number += 1;
  const n = WAVE.baseCount + (game.wave.number - 1) * WAVE.perWave;
  game.wave.active = true;
  game.wave.spawning = true;
  game.wave.queue = n;
  game.wave.spawned = 0;
  game.wave.timer = 0.6;
  game.wave.total = n;
  if (audio && audio.wave) audio.wave();
}

export function updateWaves(game, dt, audio) {
  if (!game.wave.active) return;
  if (game.wave.spawning) {
    game.wave.timer -= dt;
    if (game.wave.timer <= 0 && game.wave.queue > 0) {
      const typeRoll = game.rng();
      let type = 'crawler';
      const bruteChance = Math.min(0.35, 0.1 + game.wave.number * 0.03);
      const flyerChance = Math.min(0.3, 0.12 + game.wave.number * 0.025);
      if (typeRoll < bruteChance) type = 'brute';
      else if (typeRoll < bruteChance + flyerChance) type = 'flyer';
      spawnEnemyAtEdge(game, type, game.wave.number);
      game.wave.queue -= 1;
      game.wave.spawned += 1;
      const interval = Math.max(WAVE.minInterval, WAVE.spawnInterval - (game.wave.number - 1) * WAVE.intervalDrop);
      game.wave.timer = interval;
    }
    if (game.wave.queue <= 0) game.wave.spawning = false;
  }
  const alive = game.enemies.some((e) => e.alive);
  if (!game.wave.spawning && !alive && game.wave.spawned > 0) {
    game.wave.active = false;
    game.wave.spawned = 0;
    game.upgradePending = true;
  }
}
