export function createParticles() {
  return [];
}

export function spawnBurst(particles, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 50 + Math.random() * 150;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.35, maxLife: 0.7, size: 2 + Math.random() * 3, color, drag: 0.9 });
  }
}

export function spawnMuzzle(particles, x, y, angle) {
  for (let i = 0; i < 8; i += 1) {
    const a = angle + (Math.random() - 0.5) * 0.6;
    const s = 120 + Math.random() * 180;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.12 + Math.random() * 0.1, maxLife: 0.22, size: 1.5 + Math.random() * 2, color: '#fff4b0', drag: 0.85 });
  }
}

export function spawnPickupSpark(particles, x, y, color) {
  for (let i = 0; i < 6; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 60;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.2, maxLife: 0.45, size: 1.5 + Math.random() * 2, color, drag: 0.9 });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
  }
}
