// Cindervale II — weather: rain, fog and snow roll over the valley on a
// timer, each one changing how fast warmth drains and what the player sees.

import { WEATHER_KINDS, WEATHER_MAX_SECONDS, WEATHER_MIN_SECONDS } from './config.js';
import { clamp, randomFloat, randomPick } from './random.js';

/** Pick the next weather: clear is commonest, storms come and go. */
export function rollNextWeather(state, rng) {
  const roll = rng();
  if (roll < 0.45) return 'clear';
  if (roll < 0.68) return 'rain';
  if (roll < 0.86) return 'fog';
  return 'snow';
}

/** Tick the weather clock; when a front passes, roll a new one. */
export function updateWeather(state, dt, rng) {
  const w = state.weather;
  w.t -= dt;
  if (w.t > 0) return;
  const next = rollNextWeather(state, rng);
  w.kind = next;
  w.duration = randomFloat(rng, WEATHER_MIN_SECONDS, WEATHER_MAX_SECONDS);
  w.t = w.duration;
  if (next === 'rain') state.messages.push('Rain sweeps in — find fire, stay warm.');
  if (next === 'snow') state.messages.push('Snow falls over Cindervale. The cold bites.');
  if (next === 'fog') state.messages.push('Fog rolls down the valley. Watch the treeline.');
  if (next === 'clear') state.messages.push('The sky clears over Cindervale.');
  if (state.messages.length > 5) state.messages.shift();
}

/** How much the current weather chills the player, per second. */
export function weatherWarmthDrain(state) {
  if (state.weather.kind === 'rain') return 0.35;
  if (state.weather.kind === 'snow') return 0.25;
  return 0;
}

/** How far the player can see through the current weather (px). */
export function weatherVisibility(state) {
  if (state.weather.kind === 'fog') return 420;
  if (state.weather.kind === 'rain') return 640;
  if (state.weather.kind === 'snow') return 560;
  return 900;
}

/** Spawn one frame's worth of weather particles around the camera. */
export function spawnWeatherParticles(state, camera) {
  const kind = state.weather.kind;
  if (kind === 'clear') return;
  const count = kind === 'rain' ? 5 : kind === 'snow' ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    const x = camera.x + (Math.random() - 0.5) * 1400;
    const y = camera.y + (Math.random() - 0.5) * 800 - 100;
    if (kind === 'rain') {
      state.particles.push({
        kind: 'rain', x, y, vx: -60, vy: 520,
        t: 0, life: 1.6, size: 2, color: '#90caf9',
      });
    } else if (kind === 'snow') {
      state.particles.push({
        kind: 'snow', x, y, vx: -20 + Math.random() * 40, vy: 60 + Math.random() * 40,
        t: 0, life: 6, size: 3, color: '#ffffff',
      });
    } else {
      state.particles.push({
        kind: 'fog', x, y, vx: 12 + Math.random() * 18, vy: 0,
        t: 0, life: 5, size: 90 + Math.random() * 60, color: '#b0bec5',
      });
    }
  }
}

/** Human words for the weather, for the HUD. */
export function weatherLabel(state) {
  if (state.weather.kind === 'rain') return 'Rain';
  if (state.weather.kind === 'snow') return 'Snow';
  if (state.weather.kind === 'fog') return 'Fog';
  return 'Clear';
}

/** Is it raining right now (warmth drains, fires still burn)? */
export function isRaining(state) {
  return state.weather.kind === 'rain';
}

/** Is it snowing right now? */
export function isSnowing(state) {
  return state.weather.kind === 'snow';
}
