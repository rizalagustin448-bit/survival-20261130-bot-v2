// Cindervale II — the day/night clock: 150 seconds per day, dusk brings the
// wolves, night brings the wraiths, and dawn of Day 8 is the win.

import { DAY_LENGTH, DAYLIGHT_END, DUSK_END, NIGHTS_TO_SURVIVE } from './config.js';
import { despawnDayBeasts, spawnBear, spawnBoar, spawnSpider, spawnWolfPack, spawnWraith } from './beasts.js';
import { playWolfHowl, playWraithWhisper } from './audio.js';
import { pushMessage } from './player.js';

/** Which phase the clock is in: 'day', 'dusk' or 'night'. */
export function phaseAt(timeOfDay) {
  if (timeOfDay < DAYLIGHT_END) return 'day';
  if (timeOfDay < DUSK_END) return 'dusk';
  return 'night';
}

/** Clock text for the HUD, e.g. "09:24" across a 150-second day. */
export function clockTextAt(timeOfDay) {
  const hours = 6 + (timeOfDay / DAY_LENGTH) * 18; // 06:00 dawn to 24:00
  const hh = Math.floor(hours) % 24;
  const mm = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Advance the clock; returns true when a new day dawns. */
export function advanceDayNight(state, dt) {
  const before = state.timeOfDay;
  state.timeOfDay += dt;
  state.totalTime += dt;
  if (state.timeOfDay < DAY_LENGTH) return false;
  state.timeOfDay -= DAY_LENGTH;
  state.day += 1;
  state.spawnFlags = { duskPack: false, nightWraiths: false, dayBear: false, dayBoar: false, nightSpider: false };
  state.duskWarned = false;
  state.nightWarned = false;
  if (state.day > NIGHTS_TO_SURVIVE) {
    // Dawn of Day 8: the run is won.
    state.screen = 'win';
    state.stats.nightsSurvived = NIGHTS_TO_SURVIVE;
    pushMessage(state, 'Dawn of Day 8 — you survived Cindervale!');
    return true;
  }
  state.stats.nightsSurvived = state.day - 1;
  pushMessage(state, `Day ${state.day} dawns. ${NIGHTS_TO_SURVIVE - state.day + 1} night(s) left.`);
  return true;
}

/** The day's scheduled events: warnings, spawns, and dawn clean-up. */
export function updateDayEvents(state, phase) {
  const flags = state.spawnFlags;
  // Mid-morning: a boar wanders the meadow (Day 2 onwards).
  if (phase === 'day' && state.timeOfDay > 40 && !flags.dayBoar && state.day >= 2) {
    flags.dayBoar = true;
    spawnBoar(state);
  }
  // Late morning: the bear stirs by its cave (Day 2 onwards).
  if (phase === 'day' && state.timeOfDay > 60 && !flags.dayBear && state.day >= 2) {
    flags.dayBear = true;
    spawnBear(state);
  }
  // Dusk warning, then the wolf pack.
  if (phase === 'dusk' && !state.duskWarned) {
    state.duskWarned = true;
    pushMessage(state, 'Dusk falls. The wolves will come — light a fire!');
  }
  if (phase === 'dusk' && !flags.duskPack) {
    flags.duskPack = true;
    spawnWolfPack(state);
    playWolfHowl();
  }
  // Night warning, then wraiths and a spider.
  if (phase === 'night' && !state.nightWarned) {
    state.nightWarned = true;
    pushMessage(state, 'Night has fallen. Stay by the fire.');
  }
  if (phase === 'night' && !flags.nightWraiths && state.timeOfDay > DUSK_END + 4) {
    flags.nightWraiths = true;
    spawnWraith(state);
    playWraithWhisper();
  }
  if (phase === 'night' && !flags.nightSpider && state.timeOfDay > DUSK_END + 30) {
    flags.nightSpider = true;
    spawnSpider(state);
  }
  // Dawn: the night's hunters melt away.
  if (phase === 'day' && state.timeOfDay < 2 && state.day > 1) {
    despawnDayBeasts(state);
  }
}

/** How many nights are left to survive, including tonight. */
export function nightsLeft(state) {
  return Math.max(0, NIGHTS_TO_SURVIVE - state.day + 1);
}
