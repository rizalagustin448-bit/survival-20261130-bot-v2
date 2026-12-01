// Cindervale II — the survivor: movement, hunger, warmth, eating, healing,
// attacking, and everything the cold and the dark do to a body.

import {
  ARROW_SPEED, ATTACK_COOLDOWN, AXE_ARC, AXE_DAMAGE, AXE_RANGE,
  BANDAGE_HEAL, BERRY_FOOD, BOW_DAMAGE, BOW_RANGE, CAMPFIRE_RADIUS,
  FREEZE_DAMAGE_PER_SECOND, HUNGER_DRAIN_PER_SECOND, PLAYER_MAX_HEALTH,
  PLAYER_MAX_HUNGER, PLAYER_MAX_WARMTH, PLAYER_RADIUS, PLAYER_SPEED,
  SHELTER_RADIUS, STARVE_DAMAGE_PER_SECOND, WARMTH_DRAIN_NIGHT_PER_SECOND,
  WARMTH_DRAIN_RAIN_PER_SECOND, WARMTH_DRAIN_SNOW_PER_SECOND,
  WARMTH_REGEN_DAY_PER_SECOND, WARMTH_REGEN_FIRE_PER_SECOND,
} from './config.js';
import { clamp, distance } from './random.js';
import { clampToWorld } from './world.js';

/** Move the player by the held keys, blocked by walls and the world edge. */
export function movePlayer(state, dt) {
  const p = state.player;
  const keys = state.keys;
  let dx = 0;
  let dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (len === 0) { p.vx = 0; p.vy = 0; return; }
  dx /= len;
  dy /= len;
  p.dir = Math.atan2(dy, dx);
  let speed = PLAYER_SPEED;
  if (p.webSlowT > 0) speed *= 0.45; // spider webs drag the feet
  const nx = p.x + dx * speed * dt;
  const ny = p.y + dy * speed * dt;
  const blocked = isBlockedByWall(state, nx, ny);
  if (!blocked.x) p.x = nx;
  if (!blocked.y) p.y = ny;
  const clamped = clampToWorld(p.x, p.y);
  p.x = clamped.x;
  p.y = clamped.y;
  p.walkPhase += dt * 9;
}

/** Which axes a wall blocks at (x, y): walls are solid to the player. */
export function isBlockedByWall(state, x, y) {
  const out = { x: false, y: false };
  for (const build of state.builds) {
    if (build.kind !== 'wall' || build.hp <= 0) continue;
    if (Math.abs(x - build.x) < 26 && Math.abs(y - build.y) < 26) {
      out.x = Math.abs(x - build.x) > Math.abs(state.player.x - build.x) - 2;
      out.y = Math.abs(y - build.y) > Math.abs(state.player.y - build.y) - 2;
      if (!out.x && !out.y) out.x = true;
    }
  }
  return out;
}

/** Drain hunger over time; starving hurts. Sheltered players burn slower. */
export function updateHunger(state, dt) {
  const p = state.player;
  let drain = HUNGER_DRAIN_PER_SECOND;
  if (p.sheltered) drain *= 0.55;
  p.hunger = clamp(p.hunger - drain * dt, 0, PLAYER_MAX_HUNGER);
  if (p.hunger <= 0) {
    damagePlayer(state, STARVE_DAMAGE_PER_SECOND * dt, 'starvation');
  }
}

/** Warmth falls at night and in bad weather, rises by fire and by day. */
export function updateWarmth(state, dt, phase) {
  const p = state.player;
  let change = 0;
  if (phase === 'night') change -= WARMTH_DRAIN_NIGHT_PER_SECOND;
  if (state.weather.kind === 'rain') change -= WARMTH_DRAIN_RAIN_PER_SECOND;
  if (state.weather.kind === 'snow') change -= WARMTH_DRAIN_SNOW_PER_SECOND;
  if (phase === 'day') change += WARMTH_REGEN_DAY_PER_SECOND;
  if (p.nearFire) change += WARMTH_REGEN_FIRE_PER_SECOND;
  if (p.sheltered && phase === 'night') change += 0.35;
  if (p.torchLit) change += 0.5;
  p.warmth = clamp(p.warmth + change * dt, 0, PLAYER_MAX_WARMTH);
  if (p.warmth <= 0) {
    damagePlayer(state, FREEZE_DAMAGE_PER_SECOND * dt, 'the cold');
  }
}

/** Is the player near a burning campfire, furnace or shelter right now? */
export function updateFireProximity(state) {
  const p = state.player;
  p.nearFire = false;
  p.sheltered = false;
  for (const build of state.builds) {
    if (build.hp <= 0) continue;
    const d = distance(p.x, p.y, build.x, build.y);
    if ((build.kind === 'campfire' || build.kind === 'furnace') && d < CAMPFIRE_RADIUS) p.nearFire = true;
    if (build.kind === 'shelter' && d < SHELTER_RADIUS) p.sheltered = true;
  }
}

/** Eat one berry: +30 hunger. Returns true when a berry was eaten. */
export function eatBerry(state) {
  const p = state.player;
  if (state.inventory.berry <= 0) {
    pushMessage(state, 'No berries — gather from a berry bush (E).');
    return false;
  }
  if (p.hunger >= PLAYER_MAX_HUNGER) {
    pushMessage(state, 'Already full.');
    return false;
  }
  state.inventory.berry -= 1;
  p.hunger = clamp(p.hunger + BERRY_FOOD, 0, PLAYER_MAX_HUNGER);
  state.stats.berriesEaten += 1;
  state.floaters.push({ x: p.x, y: p.y - 26, text: `+${BERRY_FOOD} Hunger`, color: '#ff8fb3', t: 0, life: 1.1 });
  pushMessage(state, 'Ate a berry. Sweet, and it keeps you going.');
  return true;
}

/** Use one bandage from the hotbar: +30 health. Returns true when used. */
export function useBandage(state) {
  const p = state.player;
  if (state.inventory.bandage <= 0) {
    pushMessage(state, 'No bandages — craft one (Q): 2 fiber + 1 herb.');
    return false;
  }
  if (p.health >= PLAYER_MAX_HEALTH) {
    pushMessage(state, 'Already at full health.');
    return false;
  }
  state.inventory.bandage -= 1;
  p.health = clamp(p.health + BANDAGE_HEAL, 0, PLAYER_MAX_HEALTH);
  state.stats.bandagesUsed += 1;
  state.floaters.push({ x: p.x, y: p.y - 26, text: `+${BANDAGE_HEAL} Health`, color: '#81d4fa', t: 0, life: 1.1 });
  pushMessage(state, 'Bandaged up. The bleeding stops.');
  return true;
}

/** Brew a bandage straight from the hotbar key, if the recipe is affordable. */
export function brewBandage(state) {
  return useBandage(state);
}

/** Hurt the player; at zero health the game ends with the cause named. */
export function damagePlayer(state, amount, cause) {
  const p = state.player;
  if (state.screen !== 'play') return;
  p.health -= amount;
  state.stats.damageTaken += amount;
  if (p.health <= 0) {
    p.health = 0;
    state.screen = 'dead';
    state.deathCause = cause;
    state.winStats = null;
  }
}

/** Heal the player by `amount`, never above the maximum. */
export function healPlayer(state, amount) {
  state.player.health = clamp(state.player.health + amount, 0, PLAYER_MAX_HEALTH);
}

/** Swing the axe (or loose an arrow with a bow): hit beasts in front. */
export function attackPlayer(state) {
  const p = state.player;
  if (p.attackCd > 0 || state.screen !== 'play') return false;
  p.attackCd = ATTACK_COOLDOWN;
  p.swingT = 0.28;
  p.swingDir = p.dir;
  if (p.hasBow) {
    fireArrow(state);
    return true;
  }
  let hitAny = false;
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    const d = distance(p.x, p.y, beast.x, beast.y);
    if (d > AXE_RANGE + 14) continue;
    const ang = Math.atan2(beast.y - p.y, beast.x - p.x);
    let diff = Math.abs(ang - p.dir);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > AXE_ARC / 2 + 0.35) continue;
    hurtBeast(state, beast, AXE_DAMAGE);
    hitAny = true;
  }
  if (hitAny) spawnHitSparks(state, p.x + Math.cos(p.dir) * 34, p.y + Math.sin(p.dir) * 34);
  return hitAny;
}

/** Loose one arrow toward the facing direction. */
export function fireArrow(state) {
  const p = state.player;
  state.projectiles.push({
    x: p.x + Math.cos(p.dir) * 20,
    y: p.y + Math.sin(p.dir) * 20,
    vx: Math.cos(p.dir) * ARROW_SPEED,
    vy: Math.sin(p.dir) * ARROW_SPEED,
    damage: BOW_DAMAGE,
    range: BOW_RANGE,
    travelled: 0,
  });
}

/** Damage one beast; a kill drops loot and counts in the statistics. */
export function hurtBeast(state, beast, amount) {
  beast.hp -= amount;
  beast.flashT = 0.12;
  state.stats.damageDealt += amount;
  if (beast.hp <= 0) {
    beast.hp = 0;
    beast.dead = true;
    state.stats.kills += 1;
    const key = `${beast.kind}Slain`;
    if (key === 'wolfSlain') state.stats.wolvesSlain += 1;
    if (key === 'wraithSlain') state.stats.wraithsSlain += 1;
    if (key === 'bearSlain') state.stats.bearsSlain += 1;
    if (key === 'spiderSlain') state.stats.spidersSlain += 1;
    if (key === 'boarSlain') state.stats.boarsSlain += 1;
    dropBeastLoot(state, beast);
    pushMessage(state, `Slain: ${beast.name}. Its spoils are yours.`);
  }
}

/** A slain beast drops its hide, bone, crystal or fiber at its feet. */
export function dropBeastLoot(state, beast) {
  const def = beast.def;
  if (!def || !def.drop) return;
  for (const key of Object.keys(def.drop)) {
    state.inventory[key] += def.drop[key];
    state.stats.gathered += def.drop[key];
  }
  state.floaters.push({
    x: beast.x, y: beast.y - 20,
    text: Object.entries(def.drop).map(([k, v]) => `+${v} ${k}`).join(' '),
    color: '#ffd54f', t: 0, life: 1.4,
  });
}

/** Move arrows; an arrow that reaches a beast wounds it and vanishes. */
export function updateProjectiles(state, dt) {
  for (const arrow of state.projectiles) {
    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    arrow.travelled += Math.hypot(arrow.vx, arrow.vy) * dt;
    for (const beast of state.beasts) {
      if (beast.hp <= 0) continue;
      if (distance(arrow.x, arrow.y, beast.x, beast.y) < 20) {
        hurtBeast(state, beast, arrow.damage);
        arrow.travelled = arrow.range + 1;
        spawnHitSparks(state, arrow.x, arrow.y);
        break;
      }
    }
  }
  state.projectiles = state.projectiles.filter((a) => a.travelled <= a.range);
}

/** Little yellow sparks where a hit lands. */
export function spawnHitSparks(state, x, y) {
  for (let i = 0; i < 8; i += 1) {
    const a = Math.random() * Math.PI * 2;
    state.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
      t: 0, life: 0.35, size: 3, color: '#ffd54f',
    });
  }
}

/** Add a toast message to the log, keeping the last few. */
export function pushMessage(state, text) {
  state.messages.push(text);
  if (state.messages.length > 5) state.messages.shift();
  state.messageT = 0;
}

/** Cooldowns and short timers tick down each frame. */
export function updatePlayerTimers(state, dt) {
  const p = state.player;
  if (p.attackCd > 0) p.attackCd -= dt;
  if (p.swingT > 0) p.swingT -= dt;
  if (p.webSlowT > 0) p.webSlowT -= dt;
  if (p.torchT > 0) {
    p.torchT -= dt;
    if (p.torchT <= 0) p.torchLit = false;
  }
}
