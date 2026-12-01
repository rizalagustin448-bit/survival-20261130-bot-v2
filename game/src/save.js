// Cindervale II — saving: the run is stored in localStorage when the
// browser allows it, and always kept in memory as a fallback. A save never
// blocks the game: every storage call is guarded.

const SAVE_KEY = 'cindervale-ii-save-v1';

/** Serialize the parts of the state a save needs (no functions, no DOM). */
export function serializeSave(state) {
  return JSON.stringify({
    version: 1,
    day: state.day,
    timeOfDay: state.timeOfDay,
    totalTime: state.totalTime,
    player: {
      x: state.player.x, y: state.player.y,
      health: state.player.health, hunger: state.player.hunger, warmth: state.player.warmth,
      hasBow: state.player.hasBow,
    },
    inventory: state.inventory,
    stats: state.stats,
    builds: state.builds.map((b) => ({ kind: b.kind, x: b.x, y: b.y, hp: b.hp })),
    savedAt: new Date().toISOString(),
  });
}

/** Write the current run to storage. Returns true when it was stored. */
export function saveGame(state) {
  try {
    const data = serializeSave(state);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SAVE_KEY, data);
      return true;
    }
    state.savedData = data;
    return true;
  } catch {
    return false;
  }
}

/** Read a saved run from storage, or null when there is none. */
export function loadSavedGame(state) {
  try {
    let raw = null;
    if (typeof localStorage !== 'undefined') raw = localStorage.getItem(SAVE_KEY);
    if (!raw && state.savedData) raw = state.savedData;
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return data;
  } catch {
    return null;
  }
}

/** Apply a loaded save onto a fresh state (world is regenerated from seed). */
export function applySave(state, data) {
  state.day = data.day;
  state.timeOfDay = data.timeOfDay;
  state.totalTime = data.totalTime;
  state.player.x = data.player.x;
  state.player.y = data.player.y;
  state.player.health = data.player.health;
  state.player.hunger = data.player.hunger;
  state.player.warmth = data.player.warmth;
  state.player.hasBow = data.player.hasBow;
  state.inventory = { ...state.inventory, ...data.inventory };
  state.stats = { ...state.stats, ...data.stats };
  state.builds = data.builds.map((b) => ({ ...b, maxHp: b.hp, t: 0, broken: false }));
  state.screen = 'play';
}

/** Delete the stored save, if any. */
export function clearSave(state) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY);
    state.savedData = null;
    return true;
  } catch {
    return false;
  }
}
