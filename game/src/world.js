// Cindervale II — the valley itself: fixed-seed generation of ground tiles
// and gather nodes, plus everything about gathering from a node.

import {
  NODE_DEFS, NODE_RESPAWN_SECONDS, RESOURCES, TILE, WORLD_SEED,
  WORLD_SIZE, WORLD_TILES,
} from './config.js';
import { clamp, distance, makeRng, randomFloat, randomInt } from './random.js';

// How many of each node kind the valley grows.
const NODE_COUNTS = {
  tree: 74, rock: 42, bush: 30, herbPatch: 26, ironVein: 18, coalVein: 16,
  flax: 26, carcass: 10, bones: 14, shroom: 22, crystalShard: 12, pond: 9,
};
// The stone circle at the valley's heart stays clear so the player can see.
const CLEAR_RADIUS = 170;

/** A cheap value-noise field, so the grass is never one flat colour. */
function makeGroundField(rng) {
  const coarse = 24;
  const grid = [];
  for (let y = 0; y <= coarse; y += 1) {
    const row = [];
    for (let x = 0; x <= coarse; x += 1) row.push(rng());
    grid.push(row);
  }
  return function groundShade(tx, ty) {
    const gx = (tx / WORLD_TILES) * coarse;
    const gy = (ty / WORLD_TILES) * coarse;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(coarse, x0 + 1);
    const y1 = Math.min(coarse, y0 + 1);
    const fx = gx - x0;
    const fy = gy - y0;
    const a = grid[y0][x0] * (1 - fx) + grid[y0][x1] * fx;
    const b = grid[y1][x0] * (1 - fx) + grid[y1][x1] * fx;
    return a * (1 - fy) + b * fy;
  };
}

/**
 * Grow the whole valley from the fixed seed: ground shades, the cave and the
 * den, and every gather node placed with room around the spawn circle.
 */
export function generateWorld(state) {
  const rng = makeRng(WORLD_SEED);
  state.groundShade = makeGroundField(rng);
  state.groundTufts = [];
  for (let i = 0; i < 900; i += 1) {
    state.groundTufts.push({
      x: randomFloat(rng, 0, WORLD_SIZE),
      y: randomFloat(rng, 0, WORLD_SIZE),
      kind: randomInt(rng, 0, 2),
      shade: randomFloat(rng, 0.5, 1),
    });
  }
  const cx = WORLD_SIZE / 2;
  const cy = WORLD_SIZE / 2;
  let nextId = 1;
  state.nodes = [];
  for (const kind of Object.keys(NODE_COUNTS)) {
    const def = NODE_DEFS[kind];
    let placed = 0;
    let guard = 0;
    while (placed < NODE_COUNTS[kind] && guard < 4000) {
      guard += 1;
      const x = randomFloat(rng, 60, WORLD_SIZE - 60);
      const y = randomFloat(rng, 60, WORLD_SIZE - 60);
      if (distance(x, y, cx, cy) < CLEAR_RADIUS) continue;
      if (distance(x, y, state.cave.x, state.cave.y) < 90) continue;
      if (distance(x, y, state.den.x, state.den.y) < 90) continue;
      let crowded = false;
      for (const other of state.nodes) {
        if (distance(x, y, other.x, other.y) < 46) { crowded = true; break; }
      }
      if (crowded) continue;
      state.nodes.push({
        id: nextId, kind, x, y,
        amount: def.hp, maxAmount: def.hp,
        radius: def.radius, respawnT: 0, wobble: randomFloat(rng, 0, Math.PI * 2),
      });
      nextId += 1;
      placed += 1;
    }
  }
}

/** The nearest node to (x, y) within `range` px that still has anything to give. */
export function nearestGatherableNode(state, x, y, range) {
  let best = null;
  let bestD = Infinity;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const d = distance(x, y, node.x, node.y);
    if (d > range + node.radius) continue; // out of reach
    if (d < bestD) { best = node; bestD = d; }
  }
  return best;
}

/**
 * Gather from a node: take one hit of its resource, add the floating text,
 * and when the node is empty start its respawn timer.
 */
export function gatherFromNode(state, node) {
  const def = NODE_DEFS[node.kind];
  const res = RESOURCES[def.resource];
  node.amount -= 1;
  state.inventory[def.resource] += res.gather;
  state.stats.gathered += res.gather;
  state.floaters.push({
    x: node.x, y: node.y - 18, text: `+${res.gather} ${res.name}`,
    color: res.color, t: 0, life: 1.1,
  });
  if (node.amount <= 0) node.respawnT = NODE_RESPAWN_SECONDS;
  return def.resource;
}

/**
 * Gather wood from the nearest tree, if one is in reach. Returns the
 * resource key gathered, or null when nothing is in reach.
 */
export function gatherWood(state) {
  const node = nearestGatherableNode(state, state.player.x, state.player.y, 52);
  if (!node) return null;
  return gatherFromNode(state, node);
}

/** Gather from whatever node is nearest the player, whatever it yields. */
export function gatherNearest(state) {
  const node = nearestGatherableNode(state, state.player.x, state.player.y, 56);
  if (!node) return null;
  return gatherFromNode(state, node);
}

/** Tick node respawns: an empty node grows back after its timer runs out. */
export function updateNodeRespawns(state, dt) {
  for (const node of state.nodes) {
    if (node.amount > 0) continue;
    node.respawnT -= dt;
    if (node.respawnT <= 0) {
      node.amount = node.maxAmount;
      node.respawnT = 0;
    }
  }
}

/** Ground colour for tile (tx, ty): shaded grass, darker in the deep woods. */
export function groundColorAt(state, tx, ty) {
  const shade = state.groundShade ? state.groundShade(tx, ty) : 0.5;
  const base = 44 + Math.floor(shade * 22);
  const g = 74 + Math.floor(shade * 26);
  const b = 34 + Math.floor(shade * 14);
  return `rgb(${base},${g},${b})`;
}

/** True when (x, y) is inside the world bounds, with a small margin. */
export function insideWorld(x, y) {
  return x > 24 && x < WORLD_SIZE - 24 && y > 24 && y < WORLD_SIZE - 24;
}

/** Clamp a point into the world bounds. */
export function clampToWorld(x, y) {
  return {
    x: clamp(x, 26, WORLD_SIZE - 26),
    y: clamp(y, 26, WORLD_SIZE - 26),
  };
}
