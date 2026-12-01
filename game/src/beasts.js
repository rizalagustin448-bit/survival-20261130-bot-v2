// Cindervale II — the five beasts: wolves at dusk, wraiths at night, the bear
// by its cave, spiders in the dark, boars charging by day. Each one spawns,
// hunts, attacks, and can be killed for loot.

import {
  BEAST_DEFS, MAX_BEASTS, WOLF_PACK_SIZE,
} from './config.js';
import { angleTo, clamp, distance, randomFloat } from './random.js';
import { damagePlayer, hurtBeast, pushMessage } from './player.js';

let nextBeastId = 1;

/** Make one beast of `kind` at (x, y), carrying its definition with it. */
export function makeBeast(kind, x, y) {
  const def = BEAST_DEFS[kind];
  return {
    id: nextBeastId,
    kind,
    name: def.name,
    def,
    x, y,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    attackCd: 0,
    state: 'hunt', // 'hunt' | 'charge' | 'windup' | 'flee'
    stateT: 0,
    tx: x, ty: y, // current target point
    flashT: 0,
    dead: false,
    webCd: 4,
    chargeDir: 0,
    wobble: randomFloat(Math.random, 0, Math.PI * 2),
  };
}

/** Spawn one beast near the player, at a random bearing and distance. */
export function spawnBeastNear(state, kind, minDist, maxDist) {
  if (state.beasts.filter((b) => b.hp > 0).length >= MAX_BEASTS) return null;
  const ang = Math.random() * Math.PI * 2;
  const dist = minDist + Math.random() * (maxDist - minDist);
  const x = state.player.x + Math.cos(ang) * dist;
  const y = state.player.y + Math.sin(ang) * dist;
  const beast = makeBeast(kind, x, y);
  state.beasts.push(beast);
  return beast;
}

/** Dusk: a pack of wolves closes in from the treeline. */
export function spawnWolfPack(state) {
  const pack = [];
  for (let i = 0; i < WOLF_PACK_SIZE; i += 1) {
    const wolf = spawnBeastNear(state, 'wolf', 420, 560);
    if (wolf) pack.push(wolf);
  }
  if (pack.length > 0) {
    pushMessage(state, 'Howls in the dusk — a wolf pack is closing in!');
  }
  return pack;
}

/** Night: wraiths drift out of the dark, slowed by firelight. */
export function spawnWraith(state) {
  const wraith = spawnBeastNear(state, 'wraith', 380, 520);
  if (wraith) pushMessage(state, 'A wraith drifts out of the dark…');
  return wraith;
}

/** Day: the bear lumbers out of its cave to guard its territory. */
export function spawnBear(state) {
  if (state.beasts.some((b) => b.kind === 'bear' && b.hp > 0)) return null;
  const bear = makeBeast('bear', state.cave.x + 40, state.cave.y + 30);
  state.beasts.push(bear);
  pushMessage(state, 'A bear stirs by the cave. Give it room — or an arrow.');
  return bear;
}

/** Night: a spider drops from the branches and starts spinning webs. */
export function spawnSpider(state) {
  const spider = spawnBeastNear(state, 'spider', 340, 480);
  if (spider) pushMessage(state, 'Something skitters in the dark — a spider!');
  return spider;
}

/** Day: a boar appears in the meadow and, if provoked, charges. */
export function spawnBoar(state) {
  const boar = spawnBeastNear(state, 'boar', 300, 460);
  if (boar) pushMessage(state, 'A boar snorts in the meadow. It charges!');
  return boar;
}

/** Move every living beast one step: hunt, charge, wind up, attack, flee. */
export function updateBeasts(state, dt, phase) {
  const p = state.player;
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    if (beast.flashT > 0) beast.flashT -= dt;
    if (beast.attackCd > 0) beast.attackCd -= dt;
    if (beast.webCd > 0) beast.webCd -= dt;
    const d = distance(beast.x, beast.y, p.x, p.y);
    // Wraiths hate firelight: they slow to a crawl inside a campfire's glow.
    let speed = beast.speed;
    if (beast.kind === 'wraith' && p.nearFire && d < 260) speed *= 0.45;
    // A hurt wolf pack member below a quarter health breaks off and flees.
    if (beast.kind === 'wolf' && beast.hp < beast.maxHp * 0.25 && beast.state !== 'flee') {
      beast.state = 'flee';
      beast.stateT = 2.5;
    }
    if (beast.state === 'flee') {
      beast.stateT -= dt;
      const away = angleTo(p.x, p.y, beast.x, beast.y);
      beast.x += Math.cos(away) * speed * 1.15 * dt;
      beast.y += Math.sin(away) * speed * 1.15 * dt;
      if (beast.stateT <= 0) beast.state = 'hunt';
      continue;
    }
    // Boars telegraph a charge, then rush in a straight line.
    if (beast.kind === 'boar' && beast.state === 'hunt' && d < 260 && d > 60) {
      beast.state = 'windup';
      beast.stateT = 0.7;
      beast.chargeDir = angleTo(beast.x, beast.y, p.x, p.y);
    } else if (beast.kind === 'boar' && beast.state === 'windup') {
      beast.stateT -= dt;
      if (beast.stateT <= 0) {
        beast.state = 'charge';
        beast.stateT = 0.9;
      }
    } else if (beast.kind === 'boar' && beast.state === 'charge') {
      beast.stateT -= dt;
      beast.x += Math.cos(beast.chargeDir) * beast.speed * 2.4 * dt;
      beast.y += Math.sin(beast.chargeDir) * beast.speed * 2.4 * dt;
      if (d < 30 && beast.attackCd <= 0) {
        damagePlayer(state, beast.def.damage, 'a boar charge');
        beast.attackCd = beast.def.attackCd;
      }
      if (beast.stateT <= 0) beast.state = 'hunt';
      continue;
    }
    // Spiders spin a web when close: the player is slowed for a few seconds.
    if (beast.kind === 'spider' && beast.webCd <= 0 && d < 220) {
      beast.webCd = 6;
      p.webSlowT = 3.5;
      pushMessage(state, 'Webbed! Your feet drag — shake it off!');
      spawnWebStrands(state, beast.x, beast.y);
    }
    // Every beast closes in, chews a wall in its way, or bites the player.
    const wall = wallBetween(state, beast, p);
    if (wall) {
      chewWall(state, wall, beast, dt);
      continue;
    }
    if (d > beast.def.attackRange) {
      const ang = angleTo(beast.x, beast.y, p.x, p.y);
      const wobble = beast.kind === 'wraith' ? Math.sin(state.totalTime * 2 + beast.wobble) * 0.4 : 0;
      beast.x += Math.cos(ang + wobble) * speed * dt;
      beast.y += Math.sin(ang + wobble) * speed * dt;
    } else if (beast.attackCd <= 0) {
      damagePlayer(state, beast.def.damage, `a ${beast.name.toLowerCase()} attack`);
      beast.attackCd = beast.def.attackCd;
    }
    // A spike trap underfoot wounds the beast.
    const trap = trapUnder(state, beast);
    if (trap) {
      hurtBeast(state, beast, 18);
      trap.hp -= 1;
      if (trap.hp <= 0) trap.broken = true;
    }
  }
  // Sweep away the dead and the beasts that wandered off at dawn.
  state.beasts = state.beasts.filter((b) => b.hp > 0);
}

/** A wall standing between a beast and the player, if any. */
export function wallBetween(state, beast, player) {
  for (const build of state.builds) {
    if (build.kind !== 'wall' || build.hp <= 0) continue;
    const dBeast = distance(beast.x, beast.y, build.x, build.y);
    const dPlayer = distance(player.x, player.y, build.x, build.y);
    const dDirect = distance(beast.x, beast.y, player.x, player.y);
    if (dBeast < 34 && dPlayer < dDirect + 40) return build;
  }
  return null;
}

/** A beast gnaws at a wall instead of walking through it. */
export function chewWall(state, wall, beast, dt) {
  wall.hp -= beast.def.damage * 0.35 * dt;
  if (Math.random() < dt * 2) {
    state.particles.push({
      kind: 'spark', x: wall.x, y: wall.y - 8,
      vx: (Math.random() - 0.5) * 60, vy: -40,
      t: 0, life: 0.4, size: 3, color: '#bcaaa4',
    });
  }
  if (wall.hp <= 0) {
    pushMessage(state, 'A wall was torn down!');
  }
}

/** A spike trap under a beast, if one is armed there. */
export function trapUnder(state, beast) {
  for (const build of state.builds) {
    if (build.kind !== 'spike' || build.hp <= 0 || build.broken) continue;
    if (distance(beast.x, beast.y, build.x, build.y) < 26) return build;
  }
  return null;
}

/** Pale strands burst where a spider spins its web. */
export function spawnWebStrands(state, x, y) {
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    state.particles.push({
      kind: 'web', x, y,
      vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
      t: 0, life: 0.8, size: 2, color: '#e1bee7',
    });
  }
}

/** How many living beasts of each kind are on the field. */
export function countBeasts(state) {
  const counts = { wolf: 0, wraith: 0, bear: 0, spider: 0, boar: 0 };
  for (const beast of state.beasts) {
    if (beast.hp > 0) counts[beast.kind] += 1;
  }
  return counts;
}

/** The nearest living beast to the player, or null when the field is clear. */
export function nearestBeast(state) {
  let best = null;
  let bestD = Infinity;
  for (const beast of state.beasts) {
    if (beast.hp <= 0) continue;
    const d = distance(state.player.x, state.player.y, beast.x, beast.y);
    if (d < bestD) { best = beast; bestD = d; }
  }
  return best;
}

/** Despawn beasts that lingered into bright day (wolves, wraiths, spiders). */
export function despawnDayBeasts(state) {
  const before = state.beasts.length;
  state.beasts = state.beasts.filter((b) => {
    if (b.kind === 'wolf' || b.kind === 'wraith' || b.kind === 'spider') return false;
    return b.hp > 0;
  });
  return before - state.beasts.length;
}
