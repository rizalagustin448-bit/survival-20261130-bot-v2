// Cindervale II — the minimap: the whole valley shrunk into the top-right
// corner, with the player, the beasts, the fire and the cave marked.

import { MINIMAP_MARGIN, MINIMAP_SIZE, WORLD_SIZE } from './config.js';

/** Draw the minimap frame and everything on it. */
export function drawMinimap(ctx, state) {
  const size = MINIMAP_SIZE;
  const x = 1280 - size - MINIMAP_MARGIN;
  const y = MINIMAP_MARGIN;
  const scale = size / WORLD_SIZE;
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(12, 16, 22, 0.82)';
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, size + 8, size + 8, 10);
  ctx.fill();
  ctx.stroke();
  // Ground.
  ctx.fillStyle = '#2c4a26';
  ctx.fillRect(x, y, size, size);
  // Gather nodes as tiny dots.
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    ctx.fillStyle = nodeDotColor(node.kind);
    ctx.fillRect(x + node.x * scale - 1, y + node.y * scale - 1, 2, 2);
  }
  // Builds: campfires glow orange, walls brown, shelters tan.
  for (const build of state.builds) {
    if (build.hp <= 0) continue;
    ctx.fillStyle = build.kind === 'campfire' ? '#ff9800' : build.kind === 'wall' ? '#8d6e63' : '#d7ccc8';
    ctx.beginPath();
    ctx.arc(x + build.x * scale, y + build.y * scale, build.kind === 'campfire' ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The cave and the den.
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.arc(x + state.cave.x * scale, y + state.cave.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.arc(x + state.den.x * scale, y + state.den.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  // Beasts as red dots — the danger you can see coming.
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(x + beast.x * scale, y + beast.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // The player: a white dot with a gold ring, always on top.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + state.player.x * scale, y + state.player.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Viewport rectangle.
  const cam = state.camera;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + cam.x * scale, y + cam.y * scale, 1280 * scale, 720 * scale);
  // Label.
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CINDERVALE', x, y + size + 16);
  ctx.restore();
}

/** The minimap dot colour for one node kind. */
export function nodeDotColor(kind) {
  if (kind === 'tree') return '#1b5e20';
  if (kind === 'rock') return '#90a4ae';
  if (kind === 'bush') return '#c2185b';
  if (kind === 'herbPatch') return '#66bb6a';
  if (kind === 'ironVein') return '#b0bec5';
  if (kind === 'coalVein') return '#37474f';
  if (kind === 'flax') return '#d7ccc8';
  if (kind === 'carcass') return '#8d6e63';
  if (kind === 'bones') return '#efebe9';
  if (kind === 'shroom') return '#ef5350';
  if (kind === 'crystalShard') return '#4fc3f7';
  if (kind === 'pond') return '#0288d1';
  return '#ffffff';
}
