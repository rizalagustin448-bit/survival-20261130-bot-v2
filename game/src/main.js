// Cindervale II: Survive 7 Nights — entry point. Wires input, the clock,
// the beasts, the weather and the renderer into one game loop, and exposes
// the state for playtesting at window.__cinder.

import { DAY_LENGTH, RECIPES, TILE, VIEW_H, VIEW_W, WORLD_SIZE } from './config.js';
import { createInitialState } from './state.js';
import { generateWorld } from './world.js';
import { attachInput } from './input.js';
import {
  attackPlayer, movePlayer, updateFireProximity, updateHunger,
  updatePlayerTimers, updateProjectiles, updateWarmth, useBandage,
} from './player.js';
import { updateBeasts } from './beasts.js';
import { updateWeather, spawnWeatherParticles } from './weather.js';
import { updateNodeRespawns } from './world.js';
import { craftRecipe, sweepBrokenBuilds, updateFurnaces } from './crafting.js';
import { advanceDayNight, clockTextAt, phaseAt, updateDayEvents } from './daynight.js';
import { renderFrame } from './render.js';
import { drawCraftPanel } from './hud.js';
import { spawnAmbientMotes, spawnFireEmbers, updateParticles } from './particles.js';
import {
  ensureAudio, playCraftSound, playDeathDrone, playGatherSound,
  playWinFanfare, setFireLevel, setWindLevel, startFireAudio, startWindAudio,
} from './audio.js';
import { loadSavedGame, applySave, saveGame } from './save.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createInitialState();
generateWorld(state);

const weatherRng = makeRng(20261130 + 777);
let lastTime = performance.now();
let audioStarted = false;
let winFanfarePlayed = false;
let deathDronePlayed = false;
window.__cinder = { state, errors: [] };
window.addEventListener('error', (event) => {
  window.__cinder.errors.push(String(event.message || event.error));
});

/** Start a fresh run from the title screen, or resume a saved run. */
export function startGame() {
  if (state.savedRun) {
    const saved = state.savedRun;
    state.savedRun = null;
    applySave(state, saved);
    state.screen = 'play';
  } else {
    state.screen = 'play';
  }
  startAudioOnce();
}

/** Restart after a win or a death: fresh world, fresh Day 1. */
export function restartGame() {
  const fresh = createInitialState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  generateWorld(state);
  state.screen = 'play';
  winFanfarePlayed = false;
  deathDronePlayed = false;
  startAudioOnce();
}

/** Audio starts only after a gesture, and only once. */
export function startAudioOnce() {
  if (audioStarted) return;
  audioStarted = true;
  ensureAudio();
  startWindAudio();
  startFireAudio();
}

/** Use the selected hotbar slot. */
export function useHotbar(index) {
  const slots = ['torch', 'campfire', 'wall', 'spike', 'bandage'];
  const key = slots[index];
  if (!key) return;
  if (key === 'bandage') {
    useBandage(state);
    return;
  }
  if (key === 'torch') {
    craftRecipe(state, 'torch');
    return;
  }
  craftRecipe(state, key);
}

/** Place the selected hotbar build at the clicked world position. */
export function placeAt(worldX, worldY) {
  const slots = ['torch', 'campfire', 'wall', 'spike', 'bandage'];
  const key = slots[state.hotbarSelected];
  if (!key) return;
  if (key === 'bandage') {
    useBandage(state);
    return;
  }
  if (key === 'torch') {
    craftRecipe(state, 'torch');
    return;
  }
  // Clicking places the build near the click, snapped to the tile grid.
  const tx = Math.round(worldX / TILE) * TILE;
  const ty = Math.round(worldY / TILE) * TILE;
  state.mouse.worldX = tx;
  state.mouse.worldY = ty;
  craftRecipe(state, key);
}

/** Click inside the crafting panel: craft the row that was clicked. */
export function craftClickAt(sx, sy) {
  const panelW = 430;
  const panelH = 470;
  const px = VIEW_W - panelW - 200;
  const py = (VIEW_H - panelH) / 2;
  if (sx < px || sx > px + panelW || sy < py || sy > py + panelH) return false;
  const rowY = py + 82;
  const index = Math.floor((sy - (rowY - 18)) / 48);
  if (index < 0 || index >= RECIPES.length) return true;
  state.craftSelected = index;
  const ok = craftRecipe(state, RECIPES[index].id);
  if (ok) playCraftSound();
  return true;
}

attachInput(state, canvas, {
  startGame,
  restartGame,
  onHotbar: useHotbar,
  onPlace: placeAt,
  onCraftClick: craftClickAt,
  recipeAt: (i) => RECIPES[i],
  onNoGather: () => {
    state.messages.push('Nothing to gather here — walk to a tree, rock or bush.');
    if (state.messages.length > 5) state.messages.shift();
  },
});

/** One simulation step: clock, player, beasts, weather, particles. */
export function stepGame(dt) {
  const phase = phaseAt(state.timeOfDay);
  advanceDayNight(state, dt);
  if (state.screen === 'win' && !winFanfarePlayed) {
    winFanfarePlayed = true;
    playWinFanfare();
  }
  if (state.screen === 'dead' && !deathDronePlayed) {
    deathDronePlayed = true;
    playDeathDrone();
  }
  if (state.screen !== 'play') return;
  updateDayEvents(state, phase);
  movePlayer(state, dt);
  updatePlayerTimers(state, dt);
  updateFireProximity(state);
  updateHunger(state, dt);
  updateWarmth(state, dt, phaseAt(state.timeOfDay));
  updateBeasts(state, dt, phaseAt(state.timeOfDay));
  updateProjectiles(state, dt);
  updateWeather(state, dt, weatherRng);
  updateNodeRespawns(state, dt);
  updateFurnaces(state, dt);
  sweepBrokenBuilds(state);
  spawnWeatherParticles(state, state.camera);
  for (const build of state.builds) {
    if (build.kind === 'campfire') spawnFireEmbers(state, build);
  }
  spawnAmbientMotes(state, state.camera, phaseAt(state.timeOfDay));
  updateParticles(state, dt);
  // Camera follows the player, clamped to the valley.
  const p = state.player;
  state.camera.x = Math.max(0, Math.min(WORLD_SIZE - VIEW_W, p.x - VIEW_W / 2));
  state.camera.y = Math.max(0, Math.min(WORLD_SIZE - VIEW_H, p.y - VIEW_H / 2));
  // Autosave every 30 seconds.
  state.saveT += dt;
  if (state.saveT > 30) {
    state.saveT = 0;
    saveGame(state);
  }
  // Ambient audio follows the world.
  if (audioStarted) {
    setWindLevel(state.weather.kind === 'clear' ? 0.3 : 0.9);
    setFireLevel(state.player.nearFire ? 0.8 : 0);
  }
  if (state.craftMessageT > 0) state.craftMessageT -= dt;
  if (state.messageT > 0) state.messageT += dt;
}

/** One rendered frame, for the current screen and clock. */
export function render() {
  const phase = phaseAt(state.timeOfDay);
  renderFrame(ctx, state, phase, clockTextAt(state.timeOfDay));
}

/** The main loop: fixed-clamped steps, then a frame. */
export function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.screen === 'play' && !state.paused) stepGame(dt);
  render();
  requestAnimationFrame(gameLoop);
}

// ---- screenshot staging (?shot=cover|night|craft|dawn) ----
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, state);
  render();
  // Keep re-rendering the staged frame so headless capture sees it settled.
  requestAnimationFrame(function shotLoop() {
    render();
    requestAnimationFrame(shotLoop);
  });
} else {
  // Offer to resume a saved run from the title screen.
  const saved = loadSavedGame(state);
  if (saved) {
    state.messages.push('A saved run was found — press ENTER to continue it.');
    state.savedRun = saved;
  }
  requestAnimationFrame(gameLoop);
}

// Expose the loop helpers for the playtest harness.
window.__cinder.startGame = startGame;
window.__cinder.restartGame = restartGame;
window.__cinder.stepGame = stepGame;
window.__cinder.render = render;
window.__cinder.stageShot = (name) => stageShot(name, state);
