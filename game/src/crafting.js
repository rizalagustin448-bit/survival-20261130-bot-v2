// Cindervale II — crafting and building: the 8 recipes, the crafting panel,
// and placing campfires, walls, traps, shelters and furnaces on the ground.

import {
  BANDAGE_HEAL, CAMPFIRE_RADIUS, FURNACE_RADIUS, RECIPES, WALL_HP,
} from './config.js';
import { clamp, distance } from './random.js';
import { addResource, canAfford, hasResources, removeResources } from './inventory.js';
import { pushMessage } from './player.js';

/** The recipe object for a craft id, or undefined. */
export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

/** True when the player can afford the recipe right now. */
export function canCraft(state, recipeId) {
  const recipe = recipeById(recipeId);
  if (!recipe) return false;
  return hasResources(state.inventory, recipe.cost);
}

/** Human-readable cost line, e.g. "5 Wood + 3 Stone". */
export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([key, amount]) => `${amount} ${key[0].toUpperCase()}${key.slice(1)}`)
    .join(' + ');
}

/**
 * Craft a recipe: pay its cost, then either place the build at the player's
 * feet, add the item to the inventory, or grant the bow. Returns true on
 * success, false with a message when unaffordable.
 */
export function craftRecipe(state, recipeId) {
  const recipe = recipeById(recipeId);
  if (!recipe) return false;
  if (!hasResources(state.inventory, recipe.cost)) {
    state.craftMessage = `Need ${costText(recipe)} — gather more first.`;
    state.craftMessageT = 2.5;
    return false;
  }
  removeResources(state.inventory, recipe.cost);
  state.stats.crafted += 1;
  if (recipeId === 'campfire') return placeCampfire(state);
  if (recipeId === 'wall') return placeWall(state);
  if (recipeId === 'spike') return placeSpikeTrap(state);
  if (recipeId === 'shelter') return placeShelter(state);
  if (recipeId === 'furnace') return placeFurnace(state);
  if (recipeId === 'torch') return craftTorch(state);
  if (recipeId === 'bow') return craftBow(state);
  if (recipeId === 'bandage') return craftBandage(state);
  return false;
}

/** Place a campfire at the player's feet: warmth and light, and a safe ring. */
export function placeCampfire(state) {
  const p = state.player;
  const build = buildAt(state, 'campfire', p.x + 44, p.y + 20, 9999);
  state.stats.firesBuilt += 1;
  state.craftMessage = 'Campfire built! Warmth returns near the flames.';
  state.craftMessageT = 2.5;
  pushMessage(state, 'Campfire lit — the dark feels further away now.');
  spawnBuildPoof(state, build.x, build.y, '#ff9800');
  return true;
}

/** Build a wooden wall at the player's feet, facing the mouse. */
export function buildWall(state) {
  const p = state.player;
  const ang = Math.atan2(state.mouse.worldY - p.y, state.mouse.worldX - p.x);
  const build = buildAt(state, 'wall', p.x + Math.cos(ang) * 46, p.y + Math.sin(ang) * 46, WALL_HP);
  state.stats.wallsBuilt += 1;
  state.craftMessage = 'Wall raised! Beasts must chew through it first.';
  state.craftMessageT = 2.5;
  spawnBuildPoof(state, build.x, build.y, '#8d6e63');
  return true;
}

/** Place a wall from the crafting panel (same cost, same result). */
export function placeWall(state) {
  return buildWall(state);
}

/** Lay a spike trap at the player's feet; beasts that step on it bleed. */
export function placeSpikeTrap(state) {
  const p = state.player;
  const build = buildAt(state, 'spike', p.x + 40, p.y + 34, 3);
  state.stats.trapsBuilt += 1;
  state.craftMessage = 'Spike trap set. Something will regret stepping here.';
  state.craftMessageT = 2.5;
  spawnBuildPoof(state, build.x, build.y, '#90a4ae');
  return true;
}

/** Raise a shelter: a roof that slows hunger and holds warmth at night. */
export function placeShelter(state) {
  const p = state.player;
  const build = buildAt(state, 'shelter', p.x + 60, p.y + 40, 9999);
  state.craftMessage = 'Shelter raised! Hunger drains slower under a roof.';
  state.craftMessageT = 2.5;
  pushMessage(state, 'Shelter up — a roof over your head at last.');
  spawnBuildPoof(state, build.x, build.y, '#a1887f');
  return true;
}

/** Build a furnace: it smelts 1 iron + 1 coal into 2 iron, passively. */
export function placeFurnace(state) {
  const p = state.player;
  const build = buildAt(state, 'furnace', p.x + 56, p.y + 26, 9999);
  state.craftMessage = 'Furnace built! It smelts iron + coal into extra iron.';
  state.craftMessageT = 2.5;
  spawnBuildPoof(state, build.x, build.y, '#78909c');
  return true;
}

/** Craft a torch: a carried light that slows the night's chill. */
export function craftTorch(state) {
  const p = state.player;
  p.torchLit = true;
  p.torchT = 90;
  state.craftMessage = 'Torch lit! Warmth drains slower while it burns.';
  state.craftMessageT = 2.5;
  return true;
}

/** Craft the hunter bow: Space now looses arrows instead of swinging. */
export function craftBow(state) {
  state.player.hasBow = true;
  state.craftMessage = 'Hunter bow strung! Space fires arrows now.';
  state.craftMessageT = 2.5;
  pushMessage(state, 'Bow ready — hunt from a distance now.');
  return true;
}

/** Brew a bandage into the inventory (press 5 to use it). */
export function craftBandage(state) {
  addResource(state.inventory, 'bandage', 1);
  state.craftMessage = 'Bandage brewed! Press 5 to heal 30 health.';
  state.craftMessageT = 2.5;
  return true;
}

/** Register one built object on the field and return it. */
export function buildAt(state, kind, x, y, hp) {
  const build = { kind, x, y, hp, maxHp: hp, t: 0, broken: false };
  state.builds.push(build);
  return build;
}

/** Little dust-and-spark poof where something was just built. */
export function spawnBuildPoof(state, x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    state.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 30,
      t: 0, life: 0.5, size: 3, color,
    });
  }
}

/** Smelt passively: each furnace turns 1 iron + 1 coal into 2 iron. */
export function updateFurnaces(state, dt) {
  for (const build of state.builds) {
    if (build.kind !== 'furnace' || build.hp <= 0) continue;
    build.t += dt;
    if (build.t < 20) continue;
    build.t = 0;
    const p = state.player;
    if (distance(p.x, p.y, build.x, build.y) > FURNACE_RADIUS) continue;
    if (state.inventory.iron >= 1 && state.inventory.coal >= 1) {
      state.inventory.iron -= 1;
      state.inventory.coal -= 1;
      state.inventory.iron += 2;
      pushMessage(state, 'Furnace smelted: 1 iron + 1 coal → 2 iron.');
    }
  }
}

/** Remove broken builds (chewed walls, spent traps) from the field. */
export function sweepBrokenBuilds(state) {
  state.builds = state.builds.filter((b) => b.hp > 0 && !b.broken);
}

/** Count the player's standing builds of one kind. */
export function countBuilds(state, kind) {
  let n = 0;
  for (const build of state.builds) if (build.kind === kind && build.hp > 0) n += 1;
  return n;
}
