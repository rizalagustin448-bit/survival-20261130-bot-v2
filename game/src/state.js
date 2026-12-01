// Cindervale II — the single game state object. Every module reads and
// writes this one plain object, so a screenshot stage, a save file and the
// live game all describe the same thing.

import {
  PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER, PLAYER_MAX_WARMTH,
  RESOURCE_KEYS, WORLD_SIZE,
} from './config.js';

/** A fresh, empty inventory: every one of the 12 resources at zero. */
export function createEmptyInventory() {
  const inv = {};
  for (const key of RESOURCE_KEYS) inv[key] = 0;
  return inv;
}

/** The statistics shown on the win and game-over screens. */
export function createEmptyStats() {
  return {
    gathered: 0,
    crafted: 0,
    kills: 0,
    nightsSurvived: 0,
    damageDealt: 0,
    damageTaken: 0,
    berriesEaten: 0,
    bandagesUsed: 0,
    wolvesSlain: 0,
    wraithsSlain: 0,
    bearsSlain: 0,
    spidersSlain: 0,
    boarsSlain: 0,
    firesBuilt: 0,
    wallsBuilt: 0,
    trapsBuilt: 0,
  };
}

/**
 * Build a brand-new game state: title screen, Day 1 morning, the player in
 * the middle of the valley, nothing gathered, nothing built, nothing hunting.
 */
export function createInitialState() {
  return {
    screen: 'title', // 'title' | 'play' | 'win' | 'dead'
    day: 1,
    timeOfDay: 18, // seconds into the current day (day starts at dawn)
    totalTime: 0,
    paused: false,
    // The player starts at the valley's heart, beside the old stone circle.
    player: {
      x: WORLD_SIZE / 2,
      y: WORLD_SIZE / 2,
      vx: 0,
      vy: 0,
      dir: 0, // facing angle, radians
      moving: false,
      health: PLAYER_MAX_HEALTH,
      hunger: PLAYER_MAX_HUNGER,
      warmth: PLAYER_MAX_WARMTH,
      attackCd: 0,
      swingT: 0,
      swingDir: 0,
      webSlowT: 0,
      sheltered: false,
      nearFire: false,
      hasBow: false,
      torchLit: false,
      torchT: 0,
      walkPhase: 0,
    },
    inventory: createEmptyInventory(),
    hotbar: ['torch', 'campfire', 'wall', 'spike', 'bandage'],
    hotbarSelected: 0,
    nodes: [],
    beasts: [],
    builds: [],
    projectiles: [],
    particles: [],
    floaters: [], // floating "+2 Wood" pickup texts
    weather: { kind: 'clear', t: 40, duration: 40 },
    craftOpen: false,
    craftSelected: 0,
    craftMessage: '',
    craftMessageT: 0,
    messages: [], // toast log, newest last
    messageT: 0,
    stats: createEmptyStats(),
    camera: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 },
    mouse: { x: 640, y: 360, worldX: WORLD_SIZE / 2, worldY: WORLD_SIZE / 2, down: false },
    keys: {},
    cave: { x: WORLD_SIZE * 0.22, y: WORLD_SIZE * 0.24 },
    den: { x: WORLD_SIZE * 0.78, y: WORLD_SIZE * 0.72 },
    spawnFlags: { duskPack: false, nightWraiths: false, dayBear: false, dayBoar: false, nightSpider: false },
    duskWarned: false,
    nightWarned: false,
    saveT: 0,
    winStats: null,
    deathCause: '',
    shotMode: null, // 'cover' | 'night' | 'craft' | 'dawn' while staging a screenshot
  };
}

/** Reset a state object back to a fresh Day 1 game, keeping the object. */
export function resetState(state) {
  const fresh = createInitialState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** Total resources carried, across all 12 kinds. */
export function totalCarried(state) {
  let total = 0;
  for (const key of RESOURCE_KEYS) total += state.inventory[key];
  return total;
}

/** True while the clock is in the bright part of the day. */
export function isDaytime(state, dayLength, daylightEnd) {
  return state.timeOfDay < daylightEnd;
}

/** True while the clock is in dusk (wolves) or night. */
export function isNight(state, dayLength, duskEnd) {
  return state.timeOfDay >= duskEnd;
}

/** True while the clock is in the dusk band between day and night. */
export function isDusk(state, daylightEnd, duskEnd) {
  return state.timeOfDay >= daylightEnd && state.timeOfDay < duskEnd;
}
