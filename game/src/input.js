// Cindervale II — input: keyboard and mouse, translated into game actions.
// Keys are tracked by lowercase code so WASD and arrows both work.

import { gatherNearest } from './world.js';
import { attackPlayer, eatBerry, useBandage } from './player.js';
import { craftRecipe } from './crafting.js';
import { playGatherSound } from './audio.js';

/** Attach keyboard and mouse listeners to the window and canvas. */
export function attachInput(state, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    state.keys[key] = true;
    handleKeyPress(state, key, callbacks);
  });
  window.addEventListener('keyup', (event) => {
    state.keys[event.key.toLowerCase()] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    state.mouse.x = (event.clientX - rect.left) * scaleX;
    state.mouse.y = (event.clientY - rect.top) * scaleY;
    state.mouse.worldX = state.mouse.x + state.camera.x;
    state.mouse.worldY = state.mouse.y + state.camera.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    state.mouse.down = true;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    state.mouse.x = (event.clientX - rect.left) * scaleX;
    state.mouse.y = (event.clientY - rect.top) * scaleY;
    state.mouse.worldX = state.mouse.x + state.camera.x;
    state.mouse.worldY = state.mouse.y + state.camera.y;
    handleMouseClick(state, callbacks);
  });
  window.addEventListener('mouseup', () => {
    state.mouse.down = false;
  });
  window.addEventListener('blur', () => {
    state.keys = {};
  });
}

/** One key press: start, gather, craft panel, eat, attack, hotbar, restart. */
export function handleKeyPress(state, key, callbacks) {
  if (key === 'enter' && state.screen === 'title') {
    callbacks.startGame();
    return;
  }
  if (key === 'r' && (state.screen === 'win' || state.screen === 'dead')) {
    callbacks.restartGame();
    return;
  }
  if (state.screen !== 'play') return;
  if (key === 'e') {
    const got = gatherNearest(state);
    if (got) playGatherSound(got);
    else if (callbacks.onNoGather) callbacks.onNoGather();
    return;
  }
  if (key === 'q') {
    state.craftOpen = !state.craftOpen;
    return;
  }
  if (key === 'f') {
    eatBerry(state);
    return;
  }
  if (key === ' ') {
    attackPlayer(state);
    return;
  }
  if (key >= '1' && key <= '5') {
    const index = Number(key) - 1;
    state.hotbarSelected = index;
    if (callbacks.onHotbar) callbacks.onHotbar(index);
    return;
  }
  if (state.craftOpen) {
    if (key === 'arrowup' || key === 'w') {
      state.craftSelected = (state.craftSelected + 7) % 8;
      return;
    }
    if (key === 'arrowdown' || key === 's') {
      state.craftSelected = (state.craftSelected + 1) % 8;
      return;
    }
    if (key === 'enter') {
      const recipe = callbacks.recipeAt ? callbacks.recipeAt(state.craftSelected) : null;
      if (recipe) craftRecipe(state, recipe.id);
    }
  }
}

/** A mouse click: start from the title, place the hotbar build, or craft. */
export function handleMouseClick(state, callbacks) {
  if (state.screen === 'title') {
    callbacks.startGame();
    return;
  }
  if (state.screen !== 'play') return;
  if (state.craftOpen && callbacks.onCraftClick) {
    if (callbacks.onCraftClick(state.mouse.x, state.mouse.y)) return;
  }
  if (callbacks.onPlace) callbacks.onPlace(state.mouse.worldX, state.mouse.worldY);
}

/** Which hotbar slot index a number key names, or -1. */
export function hotbarIndexForKey(key) {
  if (key >= '1' && key <= '5') return Number(key) - 1;
  return -1;
}
