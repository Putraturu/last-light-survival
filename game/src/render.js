import { FIELD, PALETTE, FONT, BARRICADE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_UPGRADE, SCREEN_OVER, UPGRADE_LAYOUT, upgradeContinueRect, isInsideRect } from './ui.js';
import { upgradeEntries } from './upgrades.js';

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_UPGRADE, SCREEN_OVER };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function worldFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const x = (cssX - (rect.width - FIELD.width * scale) / 2) / scale;
    const y = (cssY - (rect.height - FIELD.height * scale) / 2) / scale;
    return { x: Math.max(0, Math.min(FIELD.width, x)), y: Math.max(0, Math.min(FIELD.height, y)) };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawGround(player) {
    context.fillStyle = PALETTE.groundA;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const tile = 48;
    const ox = (player.x * 0.12) % tile;
    const oy = (player.y * 0.12) % tile;
    context.strokeStyle = PALETTE.grid;
    context.lineWidth = 1;
    for (let x = -tile; x <= FIELD.width + tile; x += tile) {
      context.beginPath();
      context.moveTo(x - ox, 0);
      context.lineTo(x - ox, FIELD.height);
      context.stroke();
    }
    for (let y = -tile; y <= FIELD.height + tile; y += tile) {
      context.beginPath();
      context.moveTo(0, y - oy);
      context.lineTo(FIELD.width, y - oy);
      context.stroke();
    }
    context.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 40; i += 1) {
      const bx = (i * 97 + player.x * 0.05) % FIELD.width;
      const by = (i * 53 + player.y * 0.05) % FIELD.height;
      context.fillRect(bx, by, 2, 2);
    }
  }

  function drawBarricade(game) {
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    const r = 130;
    const ratio = game.barricade.hp / game.barricade.maxHp;
    context.strokeStyle = `rgba(148,163,184,${0.25 + ratio * 0.45})`;
    context.lineWidth = 6;
    context.beginPath();
    context.arc(cx, cy, r, 0, Math.PI * 2);
    context.stroke();
    if (ratio < 0.5) {
      context.strokeStyle = `rgba(239,68,68,${0.6 - ratio})`;
      context.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const a = i * 1.05;
        context.beginPath();
        context.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        context.lineTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
        context.stroke();
      }
    }
  }

  function drawPickups(pickups) {
    for (const pk of pickups) {
      if (pk.type === 'scrap') {
        context.fillStyle = PALETTE.scrap;
        context.beginPath();
        context.moveTo(pk.x, pk.y - 8);
        context.lineTo(pk.x + 8, pk.y);
        context.lineTo(pk.x, pk.y + 8);
        context.lineTo(pk.x - 8, pk.y);
        context.closePath();
        context.fill();
      } else if (pk.type === 'food') {
        context.fillStyle = PALETTE.food;
        context.beginPath();
        context.arc(pk.x, pk.y, 7, 0, Math.PI * 2);
        context.fill();
      } else if (pk.type === 'ammo') {
        context.fillStyle = PALETTE.ammo;
        context.fillRect(pk.x - 6, pk.y - 6, 12, 12);
      }
    }
  }

  function drawBullets(bullets) {
    for (const b of bullets) {
      context.fillStyle = '#fde68a';
      context.beginPath();
      context.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(253,230,138,0.4)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(b.x, b.y);
      context.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
      context.stroke();
    }
  }

  function drawEnemy(enemy) {
    context.save();
    context.translate(enemy.x, enemy.y);
    const flash = enemy.flash > 0 ? 1 : 0;
    const base = flash ? '#ffffff' : enemy.color;
    if (enemy.type === 'crawler') {
      context.fillStyle = base;
      context.beginPath();
      context.ellipse(0, 0, enemy.radius * 1.3, enemy.radius * 0.7, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = base;
      context.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + enemy.age * 8;
        context.beginPath();
        context.moveTo(Math.cos(a) * 6, Math.sin(a) * 4);
        context.lineTo(Math.cos(a) * 12, Math.sin(a) * 8);
        context.stroke();
      }
    } else if (enemy.type === 'brute') {
      context.fillStyle = base;
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const r = enemy.radius + (i % 2 === 0 ? 4 : 0);
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
      context.fillStyle = '#0f172a';
      context.beginPath();
      context.arc(-6, -4, 3, 0, Math.PI * 2);
      context.arc(6, -4, 3, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = base;
      context.beginPath();
      context.moveTo(0, -enemy.radius * 1.2);
      context.lineTo(enemy.radius, 0);
      context.moveTo(0, -enemy.radius * 1.2);
      context.lineTo(-enemy.radius, 0);
      context.lineTo(0, enemy.radius);
      context.closePath();
      context.fill();
      context.strokeStyle = base;
      context.lineWidth = 2;
      const flap = Math.sin(enemy.age * 12) * 4;
      context.beginPath();
      context.moveTo(-enemy.radius, 0);
      context.lineTo(-enemy.radius - 8, -6 + flap);
      context.moveTo(enemy.radius, 0);
      context.lineTo(enemy.radius + 8, -6 - flap);
      context.stroke();
    }
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    context.fillStyle = 'rgba(0,0,0,0.5)';
    context.fillRect(-enemy.radius, -enemy.radius - 10, enemy.radius * 2, 3);
    context.fillStyle = '#ef4444';
    context.fillRect(-enemy.radius, -enemy.radius - 10, enemy.radius * 2 * ratio, 3);
    context.restore();
  }

  function drawPlayer(player) {
    const c = Math.cos(player.angle);
    const s = Math.sin(player.angle);
    const coneLen = 220;
    const coneWidth = 0.55;
    context.save();
    context.globalCompositeOperation = 'lighter';
    const grad = context.createRadialGradient(player.x, player.y, 8, player.x + c * coneLen * 0.6, player.y + s * coneLen * 0.6, coneLen);
    grad.addColorStop(0, 'rgba(255,244,180,0.45)');
    grad.addColorStop(1, 'rgba(255,244,180,0)');
    context.fillStyle = grad;
    context.beginPath();
    context.moveTo(player.x, player.y);
    context.lineTo(player.x + Math.cos(player.angle - coneWidth) * coneLen, player.y + Math.sin(player.angle - coneWidth) * coneLen);
    context.lineTo(player.x + Math.cos(player.angle + coneWidth) * coneLen, player.y + Math.sin(player.angle + coneWidth) * coneLen);
    context.closePath();
    context.fill();
    context.restore();

    const blink = player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
    if (!blink) {
      context.fillStyle = PALETTE.playerDark;
      context.beginPath();
      context.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.player;
      context.beginPath();
      context.arc(player.x, player.y, player.radius - 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#e2e8f0';
      context.beginPath();
      context.arc(player.x + c * 4, player.y + s * 4, 6, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#cbd5e1';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(player.x + c * player.radius, player.y + s * player.radius);
      context.lineTo(player.x + c * (player.radius + 12), player.y + s * (player.radius + 12));
      context.stroke();
    }
    if (player.flash > 0) {
      context.fillStyle = 'rgba(255,255,200,0.6)';
      context.beginPath();
      context.arc(player.x + c * (player.radius + 14), player.y + s * (player.radius + 14), 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      context.globalAlpha = a;
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawHud(game) {
    const hx = 24, hy = 24;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(hx, hy, 260, 18, 6);
    context.fill();
    const hr = Math.max(0, game.player.health / game.player.maxHealth);
    context.fillStyle = hr > 0.35 ? '#4ade80' : '#ef4444';
    roundRect(hx, hy, 260 * hr, 18, 6);
    context.fill();
    text('HEALTH', hx, hy - 6, 12, PALETTE.muted, 'left', 'alphabetic');
    text(`${Math.ceil(game.player.health)}/${game.player.maxHealth}`, hx + 268, hy + 14, 14, PALETTE.text, 'left');

    const ux = 24, uy = 52;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ux, uy, 260, 14, 5);
    context.fill();
    const ur = Math.max(0, game.player.hunger / game.player.maxHunger);
    context.fillStyle = '#fbbf24';
    roundRect(ux, uy, 260 * ur, 14, 5);
    context.fill();
    text('HUNGER', ux, uy - 4, 11, PALETTE.muted, 'left', 'alphabetic');

    text(`WAVE ${game.wave.number}`, FIELD.width / 2, 30, 26, PALETTE.text, 'center', 'alphabetic');
    const alive = game.enemies.length;
    text(`threats: ${alive}`, FIELD.width / 2, 52, 14, PALETTE.muted, 'center', 'alphabetic');

    text(`SCORE ${game.score}`, FIELD.width - 24, 30, 22, PALETTE.text, 'right', 'alphabetic');
    text(`SCRAP ${game.scrap}`, FIELD.width - 24, 56, 18, PALETTE.scrap, 'right', 'alphabetic');

    const ax = FIELD.width / 2 - 90;
    const ay = FIELD.height - 40;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ax, ay, 180, 28, 8);
    context.fill();
    text(`AMMO ${game.player.ammo}/${game.player.reserve}${game.player.reloading ? '  RELOADING' : ''}`, FIELD.width / 2, ay + 20, 16, PALETTE.text, 'center', 'alphabetic');

    text(`WALL ${Math.ceil(game.barricade.hp)}/${game.barricade.maxHp}`, 24, FIELD.height - 24, 14, PALETTE.barricade, 'left', 'alphabetic');

    const slotSize = 34;
    const slotGap = 6;
    const baseX = 24;
    const baseY = FIELD.height - 90;
    const items = [
      { label: 'Scrap', count: game.scrap, color: PALETTE.scrap },
      { label: 'Food', count: 0, color: PALETTE.food },
      { label: 'Ammo', count: game.player.reserve, color: PALETTE.ammo },
      { label: 'Med', count: 0, color: '#f472b6' },
    ];
    for (let i = 0; i < 4; i += 1) {
      const sx = baseX + i * (slotSize + slotGap);
      const sy = baseY;
      context.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(sx, sy, slotSize, slotSize, 6);
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.15)';
      context.lineWidth = 1;
      context.stroke();
      const it = items[i];
      context.fillStyle = it.color;
      context.beginPath();
      context.arc(sx + slotSize / 2, sy + slotSize / 2 - 4, 6, 0, Math.PI * 2);
      context.fill();
      text(String(it.count), sx + slotSize / 2, sy + slotSize - 4, 11, PALETTE.text, 'center', 'alphabetic');
    }
  }

  function drawTitle(game, best) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const cx = FIELD.width / 2;
    text('LAST LIGHT', cx, 170, 74, PALETTE.text, 'center', 'alphabetic');
    text('Hold the outpost until dawn. Then do it again.', cx, 215, 20, PALETTE.muted, 'center', 'alphabetic');
    text('WASD / Arrows move    Mouse aims    Click or Space shoots', cx, 300, 18, PALETTE.muted, 'center', 'alphabetic');
    text('R reloads    P pauses    Scrap buys upgrades between waves', cx, 326, 18, PALETTE.muted, 'center', 'alphabetic');
    text(`Best score: ${best}`, cx, 400, 22, PALETTE.accent, 'center', 'alphabetic');
    text('Press Space or click to start', cx, 500, 26, PALETTE.accent, 'center', 'alphabetic');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(0,0,0,0.5)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const cx = FIELD.width / 2;
    text('PAUSED', cx, FIELD.height / 2 - 20, 56, PALETTE.text, 'center', 'alphabetic');
    text('Press P or click to resume', cx, FIELD.height / 2 + 30, 22, PALETTE.accent, 'center', 'alphabetic');
  }

  function drawUpgrade(game) {
    context.fillStyle = 'rgba(0,0,0,0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const cx = FIELD.width / 2;
    text('UPGRADE', cx, 120, 44, PALETTE.text, 'center', 'alphabetic');
    text(`Scrap available: ${game.scrap}`, cx, 160, 20, PALETTE.scrap, 'center', 'alphabetic');
    const L = UPGRADE_LAYOUT;
    const entries = upgradeEntries(game);
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      const y = L.startY + i * L.rowH;
      context.fillStyle = e.affordable ? 'rgba(30,41,59,0.9)' : 'rgba(15,23,42,0.7)';
      roundRect(L.panelX, y, L.panelW, L.rowH - 8, 8);
      context.fill();
      context.strokeStyle = e.affordable ? PALETTE.accent : 'rgba(255,255,255,0.1)';
      context.lineWidth = 1.5;
      context.stroke();
      text(`${i + 1}. ${e.name}`, L.panelX + 16, y + 26, 20, PALETTE.text, 'left', 'alphabetic');
      text(e.desc, L.panelX + 16, y + 50, 13, PALETTE.muted, 'left', 'alphabetic');
      text(`Lv ${e.level}/${e.max}`, L.panelX + 360, y + 30, 16, PALETTE.muted, 'left', 'alphabetic');
      text(`Cost ${e.cost}`, L.panelX + 500, y + 30, 16, e.affordable ? PALETTE.scrap : PALETTE.muted, 'left', 'alphabetic');
    }
    const cr = { x: 470, y: 640, w: 340, h: 44 };
    context.fillStyle = PALETTE.accent;
    roundRect(cr.x, cr.y, cr.w, cr.h, 8);
    context.fill();
    text('Continue to next wave (Space/Click)', cr.x + cr.w / 2, cr.y + 28, 18, '#0f172a', 'center', 'alphabetic');
  }

  function drawGameOver(game, best) {
    context.fillStyle = 'rgba(0,0,0,0.65)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const cx = FIELD.width / 2;
    text('LIGHT LOST', cx, 200, 64, PALETTE.danger, 'center', 'alphabetic');
    text(`Score: ${game.score}`, cx, 280, 28, PALETTE.text, 'center', 'alphabetic');
    text(`Best: ${best}`, cx, 316, 22, PALETTE.accent, 'center', 'alphabetic');
    text(`Wave reached: ${game.wave.number}`, cx, 352, 20, PALETTE.muted, 'center', 'alphabetic');
    text('Press Space or click to restart', cx, 470, 24, PALETTE.accent, 'center', 'alphabetic');
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    const game = state;
    const shake = game.shake || 0;
    if (shake > 0) {
      const sx = (Math.random() - 0.5) * shake * 24;
      const sy = (Math.random() - 0.5) * shake * 24;
      context.setTransform(view.scale, 0, 0, view.scale, view.x + sx, view.y + sy);
    }
    const waveNum = game.wave?.number || 1;
    const tint = Math.min(0.72, 0.08 + waveNum * 0.065);

    drawGround(game.player || { x: FIELD.width / 2, y: FIELD.height / 2 });
    drawBarricade(game);
    drawPickups(game.pickups || []);
    drawBullets(game.bullets || []);
    for (const e of game.enemies || []) drawEnemy(e);
    drawParticles(game.particles || []);
    if (game.player) drawPlayer(game.player);

    context.fillStyle = `rgba(2,6,23,${tint})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const vg = context.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 200, FIELD.width / 2, FIELD.height / 2, 720);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    context.fillStyle = vg;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    if ((game.hitFlash || 0) > 0) {
      context.fillStyle = `rgba(239,68,68,${(game.hitFlash || 0) * 0.5})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (game.player) drawHud(game);

    if (screen === SCREEN_TITLE) drawTitle(game, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_UPGRADE) drawUpgrade(game);
    else if (screen === SCREEN_OVER) drawGameOver(game, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view, resize, worldFromClient };
}
