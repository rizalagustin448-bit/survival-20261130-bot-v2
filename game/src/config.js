// Cindervale II: Survive 7 Nights — every tunable number in one place.
// The world is a fixed-seed valley called Cindervale; the player must live
// through 7 nights and see the dawn of Day 8.

export const GAME_TITLE = 'Cindervale II: Survive 7 Nights';
export const WORLD_SEED = 20261130;
export const TILE = 32;
export const WORLD_TILES = 64;
export const WORLD_SIZE = TILE * WORLD_TILES; // 2048 px square
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DAY_LENGTH = 150; // seconds per day/night cycle
export const DAYLIGHT_END = 95; // seconds: bright day
export const DUSK_END = 112; // seconds: dusk, wolves come out
export const NIGHTS_TO_SURVIVE = 7;
export const WIN_DAY = NIGHTS_TO_SURVIVE + 1; // dawn of Day 8

// ---- player ----
export const PLAYER_SPEED = 165; // px per second
export const PLAYER_RADIUS = 14;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;
export const PLAYER_MAX_WARMTH = 100;
export const HUNGER_DRAIN_PER_SECOND = 0.1;
export const WARMTH_DRAIN_NIGHT_PER_SECOND = 0.55;
export const WARMTH_DRAIN_RAIN_PER_SECOND = 0.35;
export const WARMTH_DRAIN_SNOW_PER_SECOND = 0.25;
export const WARMTH_REGEN_FIRE_PER_SECOND = 6.0;
export const WARMTH_REGEN_DAY_PER_SECOND = 0.4;
export const STARVE_DAMAGE_PER_SECOND = 2.0;
export const FREEZE_DAMAGE_PER_SECOND = 2.5;
export const AXE_DAMAGE = 26;
export const AXE_RANGE = 52;
export const AXE_ARC = 1.9; // radians of swing
export const BOW_DAMAGE = 20;
export const BOW_RANGE = 320;
export const ARROW_SPEED = 520;
export const ATTACK_COOLDOWN = 0.42;

// ---- resources: the 12 gatherables of Cindervale ----
export const RESOURCES = {
  wood: { name: 'Wood', icon: '🪵', color: '#8b5a2b', gather: 2 },
  stone: { name: 'Stone', icon: '🪨', color: '#9aa0a6', gather: 2 },
  berry: { name: 'Berry', icon: '🫐', color: '#c94f7c', gather: 3 },
  herb: { name: 'Herb', icon: '🌿', color: '#4caf50', gather: 2 },
  iron: { name: 'Iron', icon: '⛏️', color: '#b0bec5', gather: 2 },
  coal: { name: 'Coal', icon: '⬛', color: '#37474f', gather: 2 },
  fiber: { name: 'Fiber', icon: '🧵', color: '#d7ccc8', gather: 2 },
  hide: { name: 'Hide', icon: '🦴', color: '#a1887f', gather: 1 },
  bone: { name: 'Bone', icon: '🦴', color: '#e8e0d0', gather: 1 },
  mushroom: { name: 'Mushroom', icon: '🍄', color: '#e57373', gather: 2 },
  crystal: { name: 'Crystal', icon: '💎', color: '#7fd4ff', gather: 1 },
  water: { name: 'Water', icon: '💧', color: '#4fc3f7', gather: 3 },
};
export const RESOURCE_KEYS = Object.keys(RESOURCES);

// Node kinds on the map and what they yield. Hide and bone also drop from beasts.
export const NODE_DEFS = {
  tree: { resource: 'wood', color: '#2e7d32', hp: 3, radius: 20, label: 'Pine' },
  rock: { resource: 'stone', color: '#78909c', hp: 3, radius: 18, label: 'Rock' },
  bush: { resource: 'berry', color: '#ad1457', hp: 2, radius: 14, label: 'Berry Bush' },
  herbPatch: { resource: 'herb', color: '#66bb6a', hp: 2, radius: 12, label: 'Herb Patch' },
  ironVein: { resource: 'iron', color: '#90a4ae', hp: 3, radius: 16, label: 'Iron Vein' },
  coalVein: { resource: 'coal', color: '#455a64', hp: 3, radius: 16, label: 'Coal Seam' },
  flax: { resource: 'fiber', color: '#d7ccc8', hp: 2, radius: 12, label: 'Flax' },
  carcass: { resource: 'hide', color: '#8d6e63', hp: 2, radius: 14, label: 'Carcass' },
  bones: { resource: 'bone', color: '#efebe9', hp: 2, radius: 12, label: 'Old Bones' },
  shroom: { resource: 'mushroom', color: '#ef5350', hp: 2, radius: 11, label: 'Mushrooms' },
  crystalShard: { resource: 'crystal', color: '#4fc3f7', hp: 2, radius: 13, label: 'Crystal' },
  pond: { resource: 'water', color: '#0288d1', hp: 4, radius: 22, label: 'Spring Pond' },
};
export const NODE_RESPAWN_SECONDS = 60;

// ---- crafting: the 8 crafts ----
export const RECIPES = [
  {
    id: 'campfire', name: 'Campfire', icon: '🔥',
    desc: 'Warmth + light. Keeps the cold and the wraiths back.',
    cost: { wood: 5, stone: 3 },
  },
  {
    id: 'wall', name: 'Wooden Wall', icon: '🧱',
    desc: 'Blocks beasts. Beasts chew through it, slowly.',
    cost: { wood: 4 },
  },
  {
    id: 'spike', name: 'Spike Trap', icon: '⚔️',
    desc: 'Hidden spikes wound any beast that steps on them.',
    cost: { wood: 3, iron: 2 },
  },
  {
    id: 'torch', name: 'Torch', icon: '🕯️',
    desc: 'A carried light. Warmth drains slower while lit.',
    cost: { wood: 2, coal: 1 },
  },
  {
    id: 'bow', name: 'Hunter Bow', icon: '🏹',
    desc: 'Ranged attack: Space fires an arrow when a bow is owned.',
    cost: { wood: 3, fiber: 2 },
  },
  {
    id: 'bandage', name: 'Bandage', icon: '🩹',
    desc: 'Press 5 (or click the hotbar) to heal 30 health.',
    cost: { fiber: 2, herb: 1 },
  },
  {
    id: 'shelter', name: 'Shelter', icon: '⛺',
    desc: 'A roof: hunger drains slower and warmth holds at night.',
    cost: { wood: 8, fiber: 4 },
  },
  {
    id: 'furnace', name: 'Furnace', icon: '♨️',
    desc: 'Smelts ore: each furnace turns 1 iron + 1 coal into 2 iron.',
    cost: { stone: 6, coal: 3 },
  },
];
export const BANDAGE_HEAL = 30;
export const BERRY_FOOD = 30;
export const CAMPFIRE_RADIUS = 150;
export const CAMPFIRE_LIGHT = 260;
export const WALL_HP = 60;
export const SPIKE_DAMAGE = 18;
export const SHELTER_RADIUS = 170;
export const FURNACE_RADIUS = 90;

// ---- beasts: the 5 threats of Cindervale ----
export const BEAST_DEFS = {
  wolf: {
    name: 'Wolf', icon: '🐺', color: '#6d7c8a', hp: 40, speed: 118,
    damage: 9, attackRange: 30, attackCd: 0.9, drop: { hide: 2, bone: 1 },
    desc: 'Hunts in packs at dusk.',
  },
  wraith: {
    name: 'Wraith', icon: '👻', color: '#b39ddb', hp: 55, speed: 82,
    damage: 13, attackRange: 34, attackCd: 1.2, drop: { crystal: 2, bone: 1 },
    desc: 'Drifts through the dark; firelight slows it.',
  },
  bear: {
    name: 'Bear', icon: '🐻', color: '#5d4037', hp: 140, speed: 62,
    damage: 20, attackRange: 40, attackCd: 1.4, drop: { hide: 4, bone: 2 },
    desc: 'Guards the cave by day. Very strong.',
  },
  spider: {
    name: 'Spider', icon: '🕷️', color: '#4a148c', hp: 35, speed: 96,
    damage: 7, attackRange: 28, attackCd: 0.8, drop: { fiber: 3, bone: 1 },
    desc: 'Spins webs that slow you down.',
  },
  boar: {
    name: 'Boar', icon: '🐗', color: '#795548', hp: 60, speed: 88,
    damage: 12, attackRange: 32, attackCd: 1.1, drop: { hide: 2, bone: 2 },
    desc: 'Charges in a straight line by day.',
  },
};
export const WOLF_PACK_SIZE = 3;
export const MAX_BEASTS = 14;
export const BEAST_DESPAWN_DAY_SECONDS = 20;

// ---- weather ----
export const WEATHER_KINDS = ['clear', 'rain', 'fog', 'snow'];
export const WEATHER_MIN_SECONDS = 25;
export const WEATHER_MAX_SECONDS = 55;

// ---- minimap ----
export const MINIMAP_SIZE = 168;
export const MINIMAP_MARGIN = 14;

// ---- scoring helpers for the end screen ----
export const NIGHT_CLEAR_BONUS = 100;
