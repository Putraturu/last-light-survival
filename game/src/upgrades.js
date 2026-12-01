import { UPGRADES } from './config.js';

export function upgradeDef(id) {
  return UPGRADES.find((u) => u.id === id);
}

export function upgradeLevel(game, id) {
  return game.upgrades[id] ?? 0;
}

export function upgradeCost(id, level) {
  const def = upgradeDef(id);
  return Math.round(def.baseCost * Math.pow(def.scale, level));
}

export function canAfford(game, id) {
  const level = upgradeLevel(game, id);
  const def = upgradeDef(id);
  if (level >= def.max) return false;
  return game.scrap >= upgradeCost(id, level);
}

export function applyUpgrade(game, id, audio) {
  if (!canAfford(game, id)) return false;
  const def = upgradeDef(id);
  const level = upgradeLevel(game, id);
  if (level >= def.max) return false;
  game.scrap -= upgradeCost(id, level);
  game.upgrades[id] = level + 1;
  if (id === 'barricade') def.apply(game);
  else def.apply(game.player);
  if (audio && audio.upgrade) audio.upgrade();
  return true;
}

export function upgradeEntries(game) {
  return UPGRADES.map((def) => {
    const level = upgradeLevel(game, def.id);
    const cost = upgradeCost(def.id, level);
    return {
      id: def.id,
      name: def.name,
      desc: def.desc,
      level,
      max: def.max,
      cost,
      affordable: level < def.max && game.scrap >= cost,
    };
  });
}
