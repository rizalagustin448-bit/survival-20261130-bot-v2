// Cindervale II — particles: embers from fires, sparks from hits, rain,
// snow, fog, and the drifting motes that make the valley feel alive.

import { clamp } from './random.js';

/** Spawn campfire embers above a burning build. */
export function spawnFireEmbers(state, build) {
  if (Math.random() < 0.6) {
    state.particles.push({
      kind: 'ember', x: build.x + (Math.random() - 0.5) * 22, y: build.y - 6,
      vx: (Math.random() - 0.5) * 16, vy: -34 - Math.random() * 30,
      t: 0, life: 0.9 + Math.random() * 0.5, size: 2 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ff9800' : '#ffc107',
    });
  }
}

/** Spawn drifting fireflies (day) or cold motes (night) near the camera. */
export function spawnAmbientMotes(state, camera, phase) {
  if (Math.random() > 0.08) return;
  state.particles.push({
    kind: 'mote',
    x: camera.x + (Math.random() - 0.5) * 1200,
    y: camera.y + (Math.random() - 0.5) * 700,
    vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 10,
    t: 0, life: 4 + Math.random() * 3, size: 2,
    color: phase === 'night' ? '#b39ddb' : '#fff59d',
  });
}

/** Move every particle one step and drop the ones whose life is spent. */
export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'snow') p.x += Math.sin(p.t * 2 + p.y * 0.01) * 12 * dt;
    if (p.kind === 'ember') p.vx += (Math.random() - 0.5) * 10 * dt;
    if (p.kind === 'fog') p.size += 6 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < f.life);
}

/** Draw every particle, with alpha fading over its life. */
export function drawParticles(ctx, state, camera) {
  ctx.save();
  for (const p of state.particles) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -120 || sx > 1400 || sy < -120 || sy > 840) continue;
    const alpha = clamp(1 - p.t / p.life, 0, 1);
    if (p.kind === 'fog') {
      ctx.globalAlpha = alpha * 0.16;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (p.kind === 'rain') {
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 4, sy + 14);
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
