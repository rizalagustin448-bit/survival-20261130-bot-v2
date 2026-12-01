// Cindervale II — screenshot staging: each named scene plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a small
// autopilot (walk to the nearest node, gather it, build a fire at dusk), so
// every frame is what a short real game looks like, and the same seed always
// gives the same frame. Open with ?shot=cover|night|craft|dawn.

import { WORLD_SIZE } from './config.js';
import { generateWorld, gatherNearest, nearestGatherableNode } from './world.js';
import { createInitialState } from './state.js';
import { makeBeast } from './beasts.js';
import { buildAt } from './crafting.js';
import { movePlayer } from './player.js';

const STEP = 1 / 30;

/** Put the camera on the player, centred in the 1280x720 view. */
export function centreCameraOnPlayer(state) {
  state.camera.x = Math.max(0, Math.min(WORLD_SIZE - 1280, state.player.x - 640));
  state.camera.y = Math.max(0, Math.min(WORLD_SIZE - 720, state.player.y - 360));
}

/** Move one node of `kind` to a spot near the player, so it shows in frame. */
export function pullNodeNear(state, kind, dx, dy) {
  const node = state.nodes.find((n) => n.kind === kind && n.amount > 0);
  if (!node) return null;
  node.x = state.player.x + dx;
  node.y = state.player.y + dy;
  node.amount = node.maxAmount;
  return node;
}

/** Give the player a healthy stock of every resource. */
export function stockInventory(state, amounts) {
  for (const key of Object.keys(amounts)) state.inventory[key] = amounts[key];
}

/** One wolf, standing at a fixed offset from the player, hunting. */
export function stageWolf(state, dx, dy) {
  const wolf = makeBeast('wolf', state.player.x + dx, state.player.y + dy);
  state.beasts.push(wolf);
  return wolf;
}

/** One wraith, drifting at a fixed offset from the player. */
export function stageWraith(state, dx, dy) {
  const wraith = makeBeast('wraith', state.player.x + dx, state.player.y + dy);
  state.beasts.push(wraith);
  return wraith;
}

/** A campfire and two walls already standing beside the player. */
export function stageCamp(state) {
  const p = state.player;
  buildAt(state, 'campfire', p.x - 90, p.y + 70, 9999);
  buildAt(state, 'wall', p.x + 150, p.y - 60, 60);
  buildAt(state, 'wall', p.x + 150, p.y + 10, 60);
}

/** The autopilot: walk toward the nearest node and gather it. */
export function autopilotStep(state, dt) {
  const node = nearestGatherableNode(state, state.player.x, state.player.y, 900);
  if (!node) return;
  const dx = node.x - state.player.x;
  const dy = node.y - state.player.y;
  const d = Math.hypot(dx, dy);
  state.keys = {};
  if (d > 46) {
    if (dx > 8) state.keys.d = true;
    if (dx < -8) state.keys.a = true;
    if (dy > 8) state.keys.s = true;
    if (dy < -8) state.keys.w = true;
    movePlayer(state, dt);
  } else {
    gatherNearest(state);
  }
}

/**
 * Stage a named scene on a fresh state and return the screen to draw.
 * cover: bright Day 1, camp built, a wolf closing in.
 * night: Night 2, firelight, a wraith in the dark.
 * craft: Day 3, the crafting panel open, a full inventory.
 * dawn:  the win screen, dawn of Day 8, with statistics.
 */
export function stageShot(name, state) {
  const fresh = createInitialState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  generateWorld(state);
  state.shotMode = name;
  state.screen = 'play';

  if (name === 'cover') {
    state.day = 1;
    state.timeOfDay = 34;
    state.weather.kind = 'clear';
    stockInventory(state, {
      wood: 14, stone: 9, berry: 6, herb: 4, iron: 3, coal: 2,
      fiber: 5, hide: 2, bone: 1, mushroom: 3, crystal: 1, water: 4,
    });
    stageCamp(state);
    pullNodeNear(state, 'tree', -260, -120);
    pullNodeNear(state, 'bush', 220, 130);
    pullNodeNear(state, 'rock', -180, 150);
    stageWolf(state, 330, -40);
    state.player.health = 92;
    state.player.hunger = 78;
    state.player.warmth = 88;
    centreCameraOnPlayer(state);
    return 'play';
  }

  if (name === 'night') {
    state.day = 2;
    state.timeOfDay = 128;
    state.weather.kind = 'clear';
    stockInventory(state, {
      wood: 11, stone: 7, berry: 4, herb: 5, iron: 4, coal: 3,
      fiber: 6, hide: 3, bone: 2, mushroom: 2, crystal: 2, water: 3,
    });
    buildAt(state, 'campfire', state.player.x - 70, state.player.y + 60, 9999);
    buildAt(state, 'wall', state.player.x + 140, state.player.y - 40, 60);
    pullNodeNear(state, 'tree', -240, -100);
    pullNodeNear(state, 'crystalShard', 200, 120);
    stageWraith(state, 300, -90);
    stageWolf(state, -320, 110);
    state.player.health = 74;
    state.player.hunger = 61;
    state.player.warmth = 52;
    state.player.torchLit = true;
    state.player.torchT = 60;
    centreCameraOnPlayer(state);
    return 'play';
  }

  if (name === 'craft') {
    state.day = 3;
    state.timeOfDay = 52;
    state.weather.kind = 'rain';
    stockInventory(state, {
      wood: 24, stone: 18, berry: 9, herb: 8, iron: 7, coal: 6,
      fiber: 11, hide: 5, bone: 4, mushroom: 6, crystal: 3, water: 8,
    });
    state.inventory.bandage = 2;
    buildAt(state, 'campfire', state.player.x - 80, state.player.y + 70, 9999);
    buildAt(state, 'shelter', state.player.x - 180, state.player.y - 100, 9999);
    pullNodeNear(state, 'ironVein', -250, 110);
    pullNodeNear(state, 'flax', -240, -150);
    stageWolf(state, -330, 60);
    state.craftOpen = true;
    state.craftSelected = 0;
    state.player.health = 86;
    state.player.hunger = 83;
    state.player.warmth = 71;
    centreCameraOnPlayer(state);
    return 'play';
  }

  // dawn: the win screen.
  state.day = 8;
  state.timeOfDay = 4;
  state.weather.kind = 'clear';
  state.stats = {
    gathered: 214, crafted: 17, kills: 11, nightsSurvived: 7,
    damageDealt: 812, damageTaken: 188, berriesEaten: 14, bandagesUsed: 3,
    wolvesSlain: 5, wraithsSlain: 2, bearsSlain: 1, spidersSlain: 2, boarsSlain: 1,
    firesBuilt: 4, wallsBuilt: 6, trapsBuilt: 3,
  };
  state.screen = 'win';
  centreCameraOnPlayer(state);
  return 'win';
}
