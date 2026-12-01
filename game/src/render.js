// Cindervale II — rendering: the world, the nodes, the builds, the beasts,
// the player, the light of day and night, and the title / win / dead screens.
// Everything is drawn with canvas shapes; there are no image assets.

import {
  CAMPFIRE_LIGHT, CAMPFIRE_RADIUS, DAY_LENGTH, DAYLIGHT_END, DUSK_END,
  NODE_DEFS, TILE, VIEW_H, VIEW_W, WORLD_TILES,
} from './config.js';
import { clamp, distance, lerp } from './random.js';
import { groundColorAt } from './world.js';
import { drawParticles } from './particles.js';
import {
  drawCraftPanel, drawFloaters, drawHotbar, drawInventoryPanel,
  drawMessages, drawTopBar,
} from './hud.js';
import { drawMinimap } from './minimap.js';

/** Sky darkness 0 (bright noon) to 1 (deep night) for a time of day. */
export function darknessAt(timeOfDay) {
  if (timeOfDay < DAYLIGHT_END) return 0.08;
  if (timeOfDay < DUSK_END) return lerp(0.08, 0.62, (timeOfDay - DAYLIGHT_END) / (DUSK_END - DAYLIGHT_END));
  return 0.78;
}

/** Moon position for the night sky, drifting across the top of the screen. */
export function moonPosition(state) {
  const nightT = clamp((state.timeOfDay - DUSK_END) / (DAY_LENGTH - DUSK_END), 0, 1);
  return { x: 120 + nightT * (VIEW_W - 240), y: 66 - Math.sin(nightT * Math.PI) * 26 };
}

/** Draw the ground tiles in view, with tufts and the stone circle. */
export function drawGround(ctx, state, camera) {
  const x0 = Math.max(0, Math.floor(camera.x / TILE));
  const y0 = Math.max(0, Math.floor(camera.y / TILE));
  const x1 = Math.min(WORLD_TILES - 1, Math.ceil((camera.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_TILES - 1, Math.ceil((camera.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      ctx.fillStyle = groundColorAt(state, tx, ty);
      ctx.fillRect(tx * TILE - camera.x, ty * TILE - camera.y, TILE + 1, TILE + 1);
    }
  }
  // Grass tufts.
  ctx.strokeStyle = 'rgba(20, 60, 20, 0.5)';
  ctx.lineWidth = 1.5;
  for (const tuft of state.groundTufts) {
    const sx = tuft.x - camera.x;
    const sy = tuft.y - camera.y;
    if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
    ctx.beginPath();
    ctx.moveTo(sx - 3, sy);
    ctx.lineTo(sx - 4, sy - 7);
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 8);
    ctx.moveTo(sx + 3, sy);
    ctx.lineTo(sx + 4, sy - 7);
    ctx.stroke();
  }
  // The old stone circle at the valley's heart.
  const cx = 1024 - camera.x;
  const cy = 1024 - camera.y;
  if (cx > -120 && cx < VIEW_W + 120 && cy > -120 && cy < VIEW_H + 120) {
    ctx.strokeStyle = '#8d9aa5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 64, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = '#78909c';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 64, cy + Math.sin(a) * 64, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw the cave mouth and the wolf den as landmarks. */
export function drawLandmarks(ctx, state, camera) {
  drawCave(ctx, state.cave.x - camera.x, state.cave.y - camera.y);
  drawDen(ctx, state.den.x - camera.x, state.den.y - camera.y);
}

/** A dark cave mouth ringed with grey rock. */
export function drawCave(ctx, x, y) {
  if (x < -120 || x > VIEW_W + 120 || y < -120 || y > VIEW_H + 120) return;
  ctx.save();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 26);
  ctx.lineTo(x - 38, y - 34);
  ctx.lineTo(x, y - 52);
  ctx.lineTo(x + 38, y - 34);
  ctx.lineTo(x + 52, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141a20';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEAR CAVE', x, y - 62);
  ctx.restore();
}

/** The wolf den: a hollow log and a scatter of bones. */
export function drawDen(ctx, x, y) {
  if (x < -120 || x > VIEW_W + 120 || y < -120 || y > VIEW_H + 120) return;
  ctx.save();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.roundRect(x - 44, y - 12, 88, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.ellipse(x - 40, y + 1, 8, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#efebe9';
  ctx.fillRect(x + 18, y + 12, 12, 3);
  ctx.fillRect(x + 30, y + 16, 9, 3);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WOLF DEN', x, y - 24);
  ctx.restore();
}

/** Draw every gather node in view, each in its own shape and colour. */
export function drawNodes(ctx, state, camera) {
  for (const node of state.nodes) {
    const sx = node.x - camera.x;
    const sy = node.y - camera.y;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    if (node.amount <= 0) {
      // A depleted node shows as a faint stump.
      ctx.fillStyle = 'rgba(120, 120, 110, 0.5)';
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    drawNode(ctx, node, sx, sy);
  }
}

/** One node, drawn by kind: trees, rocks, bushes, veins, ponds… */
export function drawNode(ctx, node, x, y) {
  const def = NODE_DEFS[node.kind];
  const sway = Math.sin(node.wobble + Date.now() * 0.0004) * 1.5;
  ctx.save();
  ctx.fillStyle = def.color;
  if (node.kind === 'tree') {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x - 4, y - 2, 8, 18);
    ctx.fillStyle = '#1b5e20';
    ctx.beginPath();
    ctx.moveTo(x + sway, y - 46);
    ctx.lineTo(x - 20, y - 6);
    ctx.lineTo(x + 20, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(x + sway, y - 58);
    ctx.lineTo(x - 14, y - 26);
    ctx.lineTo(x + 14, y - 26);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'rock' || node.kind === 'ironVein' || node.kind === 'coalVein') {
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 10);
    ctx.lineTo(x - 10, y - 12);
    ctx.lineTo(x + 6, y - 16);
    ctx.lineTo(x + 16, y + 2);
    ctx.lineTo(x + 10, y + 12);
    ctx.closePath();
    ctx.fill();
    if (node.kind === 'ironVein') {
      ctx.fillStyle = '#eceff1';
      ctx.fillRect(x - 6, y - 6, 5, 5);
      ctx.fillRect(x + 3, y + 1, 4, 4);
    }
    if (node.kind === 'coalVein') {
      ctx.fillStyle = '#111111';
      ctx.fillRect(x - 7, y - 4, 6, 6);
      ctx.fillRect(x + 2, y + 2, 5, 5);
    }
  } else if (node.kind === 'bush') {
    ctx.beginPath();
    ctx.arc(x - 8, y - 2, 10, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 2, 10, 0, Math.PI * 2);
    ctx.arc(x, y - 10, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e91e63';
    ctx.beginPath();
    ctx.arc(x - 7, y - 8, 3, 0, Math.PI * 2);
    ctx.arc(x + 6, y - 4, 3, 0, Math.PI * 2);
    ctx.arc(x + 1, y - 12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'pond') {
    ctx.fillStyle = '#01579b';
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e1f5fe';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 2, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'crystalShard') {
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 8, y + 4);
    ctx.lineTo(x - 8, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b3e5fc';
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 4, y + 4);
    ctx.lineTo(x - 2, y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'shroom') {
    ctx.fillStyle = '#efebe9';
    ctx.fillRect(x - 2, y - 4, 4, 10);
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(x, y - 4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 4, y - 8, 2, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 10, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'bones' || node.kind === 'carcass') {
    ctx.fillStyle = node.kind === 'carcass' ? '#8d6e63' : '#efebe9';
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 8, y - 8, 14, 3);
  } else {
    // herbPatch, flax: low tufts with coloured tips.
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y + 6);
      ctx.lineTo(x + i * 5 + sway, y - 8);
      ctx.stroke();
    }
  }
  // Amount pips under the node, so a player can see what is left.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 12, y + 16, 24, 4);
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(x - 12, y + 16, 24 * (node.amount / node.maxAmount), 4);
  ctx.restore();
}

/** Draw every built object: campfire, wall, trap, shelter, furnace. */
export function drawBuilds(ctx, state, camera) {
  for (const build of state.builds) {
    if (build.hp <= 0 || build.broken) continue;
    const sx = build.x - camera.x;
    const sy = build.y - camera.y;
    if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) continue;
    ctx.save();
    if (build.kind === 'campfire') {
      drawCampfire(ctx, build, sx, sy);
    } else if (build.kind === 'wall') {
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(sx - 16, sy - 18, 32, 34);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(sx - 16, sy - 18, 32, 6);
      ctx.fillRect(sx - 16, sy - 2, 32, 4);
      ctx.fillRect(sx - 16, sy + 12, 32, 4);
      // Wall health bar.
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx - 16, sy - 26, 32, 5);
      ctx.fillStyle = '#aed581';
      ctx.fillRect(sx - 16, sy - 26, 32 * clamp(build.hp / build.maxHp, 0, 1), 5);
    } else if (build.kind === 'spike') {
      ctx.fillStyle = '#78909c';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 10 - 4, sy + 8);
        ctx.lineTo(sx + i * 10, sy - 12);
        ctx.lineTo(sx + i * 10 + 4, sy + 8);
        ctx.closePath();
        ctx.fill();
      }
    } else if (build.kind === 'shelter') {
      ctx.fillStyle = '#a1887f';
      ctx.beginPath();
      ctx.moveTo(sx - 34, sy + 16);
      ctx.lineTo(sx, sy - 30);
      ctx.lineTo(sx + 34, sy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3e2723';
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy + 16);
      ctx.lineTo(sx, sy - 6);
      ctx.lineTo(sx + 12, sy + 16);
      ctx.closePath();
      ctx.fill();
    } else if (build.kind === 'furnace') {
      ctx.fillStyle = '#546e7a';
      ctx.beginPath();
      ctx.roundRect(sx - 18, sy - 22, 36, 36, 6);
      ctx.fill();
      ctx.fillStyle = '#ff6d00';
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** A campfire: stone ring, logs, and a flickering flame. */
export function drawCampfire(ctx, build, x, y) {
  ctx.fillStyle = '#78909c';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 4);
  ctx.lineTo(x + 10, y - 4);
  ctx.moveTo(x + 10, y + 4);
  ctx.lineTo(x - 10, y - 4);
  ctx.stroke();
  const flick = Math.sin(Date.now() * 0.02 + build.x) * 3;
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 - flick);
  ctx.quadraticCurveTo(x + 10, y - 8, x + 4, y + 2);
  ctx.quadraticCurveTo(x - 4, y + 2, x - 10, y - 8);
  ctx.quadraticCurveTo(x - 6, y - 16, x, y - 26 - flick);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 - flick * 0.6);
  ctx.quadraticCurveTo(x + 5, y - 4, x, y + 2);
  ctx.quadraticCurveTo(x - 5, y - 4, x, y - 16 - flick * 0.6);
  ctx.fill();
}

/** Draw every living beast, each kind in its own shape and colour. */
export function drawBeasts(ctx, state, camera) {
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    const sx = beast.x - camera.x;
    const sy = beast.y - camera.y;
    if (sx < -70 || sx > VIEW_W + 70 || sy < -70 || sy > VIEW_H + 70) continue;
    ctx.save();
    if (beast.flashT > 0) ctx.globalAlpha = 0.55;
    drawBeastBody(ctx, beast, sx, sy);
    // Health bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx - 20, sy - 34, 40, 5);
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(sx - 20, sy - 34, 40 * clamp(beast.hp / beast.maxHp, 0, 1), 5);
    // Name tag.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 3;
    ctx.fillText(beast.name, sx, sy - 40);
    ctx.restore();
  }
}

/** One beast body, drawn by kind. */
export function drawBeastBody(ctx, beast, x, y) {
  const bob = Math.sin(Date.now() * 0.008 + beast.id * 2) * 2;
  ctx.fillStyle = beast.def.color;
  if (beast.kind === 'wolf') {
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 18, y - 8 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 16 + bob);
    ctx.lineTo(x + 15, y - 26 + bob);
    ctx.lineTo(x + 19, y - 16 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 20, y + bob);
    ctx.lineTo(x - 32, y - 8 + bob);
    ctx.lineTo(x - 28, y + 4 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(x + 21, y - 10 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (beast.kind === 'wraith') {
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y - 26 + bob);
    ctx.quadraticCurveTo(x + 16, y - 10, x + 12, y + 12 + bob);
    ctx.lineTo(x + 5, y + 4 + bob);
    ctx.lineTo(x, y + 14 + bob);
    ctx.lineTo(x - 5, y + 4 + bob);
    ctx.lineTo(x - 12, y + 12 + bob);
    ctx.quadraticCurveTo(x - 16, y - 10, x, y - 26 + bob);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 5, y - 12 + bob, 3, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 12 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#311b92';
    ctx.beginPath();
    ctx.arc(x - 5, y - 12 + bob, 1.5, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 12 + bob, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (beast.kind === 'bear') {
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 26, y - 10 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 18, y - 20 + bob, 5, 0, Math.PI * 2);
    ctx.arc(x + 32, y - 20 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(x + 30, y - 8 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7ccc8';
    ctx.beginPath();
    ctx.ellipse(x + 28, y - 2 + bob, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (beast.kind === 'spider') {
    ctx.beginPath();
    ctx.arc(x, y + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 13, y - 2 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = beast.def.color;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i += 1) {
      const a = -0.9 + i * 0.6;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + bob);
      ctx.lineTo(x - 22, y - 10 + Math.sin(a * 8) * 8 + bob);
      ctx.moveTo(x + 6, y + bob);
      ctx.lineTo(x + 22, y - 10 + Math.cos(a * 8) * 8 + bob);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(x + 15, y - 4 + bob, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 17, y - 1 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (beast.kind === 'boar') {
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 20, y - 6 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#efebe9';
    ctx.beginPath();
    ctx.moveTo(x + 28, y - 12 + bob);
    ctx.lineTo(x + 36, y - 8 + bob);
    ctx.lineTo(x + 28, y - 4 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(x + 23, y - 9 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 16 + bob);
    ctx.lineTo(x + 10, y - 24 + bob);
    ctx.moveTo(x + 24, y - 16 + bob);
    ctx.lineTo(x + 26, y - 24 + bob);
    ctx.stroke();
  }
}

/** Draw the survivor: a hooded figure with a cloak, axe or bow in hand. */
export function drawPlayer(ctx, state, camera) {
  const p = state.player;
  const x = p.x - camera.x;
  const y = p.y - camera.y;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#2e5d43';
  ctx.beginPath();
  ctx.moveTo(x, y - 18 + bob);
  ctx.quadraticCurveTo(x + 13, y - 4, x + 11, y + 14);
  ctx.lineTo(x - 11, y + 14);
  ctx.quadraticCurveTo(x - 13, y - 4, x, y - 18 + bob);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#1b4332';
  ctx.beginPath();
  ctx.arc(x, y - 14 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(x + Math.cos(p.dir) * 3, y - 13 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Torch glow in hand when lit.
  if (p.torchLit) {
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.arc(x - 12, y - 6 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(x - 12, y - 6 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Axe or bow, swinging when attacking.
  const swing = p.swingT > 0 ? Math.sin((0.28 - p.swingT) / 0.28 * Math.PI) * 1.2 : 0;
  const aim = p.dir + swing;
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + bob);
  ctx.lineTo(x + Math.cos(aim) * 22, y + Math.sin(aim) * 22 + bob);
  ctx.stroke();
  if (p.hasBow) {
    ctx.strokeStyle = '#6d4c41';
    ctx.beginPath();
    ctx.arc(x + Math.cos(aim) * 18, y + Math.sin(aim) * 18 + bob, 10, aim - 1.1, aim + 1.1);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath();
    ctx.arc(x + Math.cos(aim) * 24, y + Math.sin(aim) * 24 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name tag.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 3;
  ctx.fillText('YOU', x, y - 30 + bob);
  ctx.restore();
}

/** Draw arrows in flight. */
export function drawProjectiles(ctx, state, camera) {
  ctx.save();
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = 2;
  for (const a of state.projectiles) {
    const x = a.x - camera.x;
    const y = a.y - camera.y;
    const ang = Math.atan2(a.vy, a.vx);
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(ang) * 10, y - Math.sin(ang) * 10);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** An offscreen layer for the night darkness, so light holes erase only the dark. */
let lightCanvas = null;

/** Night darkness with holes of light around the player and every fire. */
export function drawLighting(ctx, state, camera) {
  const dark = darknessAt(state.timeOfDay);
  if (dark <= 0.1) return;
  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W;
  lightCanvas.height = VIEW_H;
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.fillStyle = `rgba(8, 10, 28, ${dark * 0.82})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const lights = [];
  lights.push({ x: state.player.x - camera.x, y: state.player.y - camera.y, r: state.player.torchLit ? 260 : 170 });
  for (const build of state.builds) {
    if (build.hp <= 0) continue;
    if (build.kind === 'campfire') lights.push({ x: build.x - camera.x, y: build.y - camera.y, r: CAMPFIRE_LIGHT });
    if (build.kind === 'furnace') lights.push({ x: build.x - camera.x, y: build.y - camera.y, r: 130 });
  }
  lctx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const grad = lctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    grad.addColorStop(0, 'rgba(0,0,0,0.95)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
}

/** Moon and stars over the night sky. */
export function drawNightSky(ctx, state) {
  const dark = darknessAt(state.timeOfDay);
  if (dark < 0.4) return;
  const moon = moonPosition(state);
  ctx.save();
  ctx.globalAlpha = clamp((dark - 0.4) * 1.6, 0, 1);
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6d9a8';
  ctx.beginPath();
  ctx.arc(moon.x - 8, moon.y - 5, 6, 0, Math.PI * 2);
  ctx.arc(moon.x + 9, moon.y + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 173 + 41) % VIEW_W;
    const sy = (i * 97 + 23) % 260;
    ctx.globalAlpha = 0.4 + ((i * 7) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

/** The title screen: name, premise, controls, and the call to begin. */
export function drawTitleScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#0d1a12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#1c2b1a';
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 211) % VIEW_W;
    const y = (i * 137) % VIEW_H;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('CINDERVALE II', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Survive 7 Nights', VIEW_W / 2, 200);
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Gather by day. Build by dusk. Hide from what hunts at night.', VIEW_W / 2, 244);
  ctx.fillText('12 resources  •  8 crafts  •  5 beasts  •  weather  •  2 fires of hope', VIEW_W / 2, 274);
  ctx.fillStyle = '#aed581';
  ctx.font = 'bold 18px system-ui, sans-serif';
  const lines = [
    'WASD / Arrows — move        E — gather        Q — crafting',
    'Space — attack        F — eat berry        1-5 — hotbar        Click — place',
    'Wolves come at dusk. Wraiths drift at night. The bear guards its cave.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 330 + i * 32));
  const pulse = 0.65 + Math.sin(Date.now() * 0.004) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('— Press ENTER or CLICK to begin —', VIEW_W / 2, 480);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#78909c';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Survive until the dawn of Day 8. No network, no account — just you and the valley.', VIEW_W / 2, 540);
  ctx.restore();
}

/** The win screen: dawn of Day 8, with the run's statistics. */
export function drawWinScreen(ctx, state) {
  const s = state.stats;
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#2c3e6b');
  grad.addColorStop(0.45, '#e8915a');
  grad.addColorStop(1, '#ffd54f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 300, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e1';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('DAWN OF DAY 8', VIEW_W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('— YOU SURVIVED —', VIEW_W / 2, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 20px system-ui, sans-serif';
  const rows = [
    `Nights survived: ${s.nightsSurvived} / 7`,
    `Gathered: ${s.gathered} resources  •  Crafted: ${s.crafted} items`,
    `Beasts slain: ${s.kills}  (wolves ${s.wolvesSlain}, wraiths ${s.wraithsSlain}, bears ${s.bearsSlain}, spiders ${s.spidersSlain}, boars ${s.boarsSlain})`,
    `Berries eaten: ${s.berriesEaten}  •  Bandages used: ${s.bandagesUsed}`,
    `Damage dealt: ${Math.round(s.damageDealt)}  •  Damage taken: ${Math.round(s.damageTaken)}`,
    `Fires built: ${s.firesBuilt}  •  Walls built: ${s.wallsBuilt}  •  Traps built: ${s.trapsBuilt}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 400 + i * 34));
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 640);
  ctx.restore();
}

/** The game-over screen: what killed the survivor, and the run's numbers. */
export function drawDeadScreen(ctx, state) {
  const s = state.stats;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 8, 12, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5252';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('THE VALLEY KEEPS YOU', VIEW_W / 2, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`You fell on Day ${state.day} — ${state.deathCause || 'the dark'}.`, VIEW_W / 2, 240);
  ctx.fillStyle = '#cfd8dc';
  ctx.font = '20px system-ui, sans-serif';
  const rows = [
    `Nights survived: ${s.nightsSurvived} / 7`,
    `Gathered: ${s.gathered}  •  Crafted: ${s.crafted}  •  Beasts slain: ${s.kills}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 310 + i * 34));
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 430);
  ctx.restore();
}

/** Fog overlay: a soft grey wash that hides the far treeline. */
export function drawFogOverlay(ctx, state) {
  if (state.weather.kind !== 'fog') return;
  ctx.save();
  ctx.fillStyle = 'rgba(176, 190, 197, 0.14)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

/** One full frame: world, entities, lighting, weather, HUD, overlays. */
export function renderFrame(ctx, state, phase, clockText) {
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  const camera = state.camera;
  drawGround(ctx, state, camera);
  drawLandmarks(ctx, state, camera);
  drawNodes(ctx, state, camera);
  drawBuilds(ctx, state, camera);
  drawBeasts(ctx, state, camera);
  drawPlayer(ctx, state, camera);
  drawProjectiles(ctx, state, camera);
  drawParticles(ctx, state, camera);
  drawLighting(ctx, state, camera);
  drawNightSky(ctx, state);
  drawFogOverlay(ctx, state);
  drawFloaters(ctx, state, camera);
  drawTopBar(ctx, state, phase, clockText);
  drawInventoryPanel(ctx, state);
  drawMinimap(ctx, state);
  drawHotbar(ctx, state);
  drawMessages(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.screen === 'win') drawWinScreen(ctx, state);
  if (state.screen === 'dead') drawDeadScreen(ctx, state);
}
