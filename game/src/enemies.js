// Lumen Drift — the three void creatures and their bullets. One job: how each
// kind moves and attacks. Spawning and waves live in world.js.

import { ENEMY, FIELD } from './config.js';

/** Spawn one enemy of `kind` at the field edge nearest to (tx, ty)'s far side. */
export function spawnEnemy(kind, rng, wave, tx, ty) {
  const def = ENEMY[kind];
  const speed = def.speed + (wave - 1) * 9;
  const side = Math.floor(rng() * 4);
  let x;
  let y;
  if (side === 0) {
    x = rng() * FIELD.width;
    y = -30;
  } else if (side === 1) {
    x = FIELD.width + 30;
    y = rng() * FIELD.height;
  } else if (side === 2) {
    x = rng() * FIELD.width;
    y = FIELD.height + 30;
  } else {
    x = -30;
    y = rng() * FIELD.height;
  }
  const e = {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    speed,
    points: def.points,
    color: def.color,
    t: 0,
    state: 'chase',
    stateT: 0,
    shootT: 2 + rng() * 2,
    flash: 0,
    seed: rng(),
  };
  // Face the player at birth so the first frame already reads.
  const dx = tx - x;
  const dy = ty - y;
  const d = Math.hypot(dx, dy) || 1;
  e.vx = (dx / d) * speed;
  e.vy = (dy / d) * speed;
  return e;
}

/** Pick a kind for this wave: shards always, darts from wave 2, spitters from 3. */
export function pickKind(rng, wave) {
  const roll = rng();
  if (wave >= 3 && roll < 0.2) return 'spitter';
  if (wave >= 2 && roll < 0.45) return 'dart';
  return 'shard';
}

function chase(e, tx, ty, dt, speed) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.vx = (dx / d) * speed;
  e.vy = (dy / d) * speed;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}

/**
 * Step one enemy. Returns a void orb {x,y,vx,vy} when a spitter fires, else null.
 * Darts telegraph (slow, flashing) then lunge; spitters keep their distance.
 */
export function stepEnemy(e, tx, ty, dt, rng) {
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  if (e.kind === 'shard') {
    chase(e, tx, ty, dt, e.speed);
    return null;
  }
  if (e.kind === 'dart') {
    e.stateT += dt;
    if (e.state === 'chase') {
      chase(e, tx, ty, dt, e.speed);
      if (Math.hypot(tx - e.x, ty - e.y) < 260 && e.stateT > 0.8) {
        e.state = 'aim';
        e.stateT = 0;
      }
    } else if (e.state === 'aim') {
      // Telegraph: drift slowly, flashing, before the lunge.
      chase(e, tx, ty, dt, e.speed * 0.25);
      if (e.stateT > 0.55) {
        e.state = 'lunge';
        e.stateT = 0;
        const dx = tx - e.x;
        const dy = ty - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.vx = (dx / d) * ENEMY.dart.lungeSpeed;
        e.vy = (dy / d) * ENEMY.dart.lungeSpeed;
      }
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.stateT > 0.7) {
        e.state = 'chase';
        e.stateT = 0;
      }
    }
    // Darts bounce off the walls instead of leaving the field.
    if (e.x < e.radius || e.x > FIELD.width - e.radius) e.vx *= -1;
    if (e.y < e.radius || e.y > FIELD.height - e.radius) e.vy *= -1;
    e.x = Math.max(e.radius, Math.min(FIELD.width - e.radius, e.x));
    e.y = Math.max(e.radius, Math.min(FIELD.height - e.radius, e.y));
    return null;
  }
  // Spitter: hold ~280px away, strafe, fire a slow void orb every few seconds.
  e.shootT -= dt;
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = d < 240 ? -1 : d > 340 ? 1 : 0;
  const px = -dy / d;
  const py = dx / d;
  const strafe = Math.sin(e.t * 1.3 + e.seed * 6) > 0 ? 1 : -1;
  e.vx = (dx / d) * e.speed * want + px * e.speed * 0.6 * strafe;
  e.vy = (dy / d) * e.speed * want + py * e.speed * 0.6 * strafe;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.x = Math.max(e.radius, Math.min(FIELD.width - e.radius, e.x));
  e.y = Math.max(e.radius, Math.min(FIELD.height - e.radius, e.y));
  if (e.shootT <= 0 && d < 520) {
    e.shootT = 2.6 + rng() * 1.2;
    return {
      x: e.x,
      y: e.y,
      vx: (dx / d) * ENEMY.orbSpeed,
      vy: (dy / d) * ENEMY.orbSpeed,
      radius: ENEMY.orbRadius,
      life: 5,
    };
  }
  return null;
}
