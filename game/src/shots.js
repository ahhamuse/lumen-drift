// Lumen Drift — the screenshot scenes behind ?shot=start|play|swarm|end.
// Each one plays the real rules forward from a fresh world for a fixed
// stretch, steered by a simple autopilot (kite away from the nearest threat,
// collect orbs, fire at the nearest creature, dash out when cornered), so the
// frame is what a real game looks like and the same seed always gives the
// same frame.

import { STEP } from './config.js';
import { createWorld, stepWorld, beginGame } from './world.js';
import { createInput } from './input.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

/** One autopilot decision: movement, aim and fire for this step. */
function autopilot(w, input) {
  const p = w.player;
  let tx = p.x;
  let ty = p.y;
  let nearest = null;
  let nearestD = Infinity;
  for (const e of w.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = e;
    }
  }
  // Aim at the nearest creature, or at the nearest orb.
  let aim = nearest;
  if (!aim) {
    let bestD = Infinity;
    for (const o of w.orbs) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestD) {
        bestD = d;
        aim = o;
      }
    }
  }
  if (aim) {
    input.mouseX = aim.x;
    input.mouseY = aim.y;
    input.fire = true;
  } else {
    input.fire = false;
  }
  // A threat close by: run away from it, dashing if it is very close.
  if (nearest && nearestD < 170) {
    const dx = p.x - nearest.x;
    const dy = p.y - nearest.y;
    const d = Math.hypot(dx, dy) || 1;
    tx = p.x + (dx / d) * 200;
    ty = p.y + (dy / d) * 200;
    input.dash = nearestD < 95;
  } else {
    // Otherwise drift toward the nearest orb.
    let orb = null;
    let bestD = Infinity;
    for (const o of w.orbs) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestD) {
        bestD = d;
        orb = o;
      }
    }
    if (orb) {
      tx = orb.x;
      ty = orb.y;
    } else if (nearest) {
      // No orb: hold range on the nearest creature and shoot it.
      tx = p.x + (p.x - nearest.x) * 0.1;
      ty = p.y + (p.y - nearest.y) * 0.1;
    }
    input.dash = false;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  input.left = dx < -8;
  input.right = dx > 8;
  input.up = dy < -8;
  input.down = dy > 8;
  if (d < 8) {
    input.left = input.right = input.up = input.down = false;
  }
}

/** Play `seconds` of autopilot from a fresh world. Returns the world. */
export function playFor(seed, seconds) {
  const w = createWorld(seed);
  beginGame(w);
  const input = createInput();
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (w.over) break;
    autopilot(w, input);
    stepWorld(w, input, input.fire);
    input.dash = false;
  }
  return w;
}

/**
 * Build the world for one shot name. Returns { world, screen }.
 * - start: title over a fresh field with a few orbs already floating.
 * - play: 12s of autopilot, wave 1 combat.
 * - swarm: 30s of autopilot, wave 2 with darts in the mix.
 * - end: autopilot until the skiff goes down (forced if it survives too long).
 */
export function shotWorld(name, seed) {
  if (name === 'start') {
    const w = createWorld(seed);
    w.best = 1250;
    // A quiet field behind the title: orbs and a shard drifting in.
    w.orbs.push({ x: 300, y: 220, vx: 0, vy: 0, t: 0, life: 14, kind: 'lumen' });
    w.orbs.push({ x: 980, y: 260, vx: 0, vy: 0, t: 0, life: 14, kind: 'lumen' });
    w.orbs.push({ x: 640, y: 520, vx: 0, vy: 0, t: 0, life: 14, kind: 'lumen' });
    return { world: w, screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    return { world: playFor(seed, 9), screen: SCREEN_PLAY };
  }
  if (name === 'swarm') {
    return { world: playFor(seed, 26), screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    const w = playFor(seed, 60);
    if (!w.over) {
      // The autopilot survived a full minute: put one dart on the skiff.
      w.lives = 1;
      w.player.invulnerable = 0;
      w.player.shield = false;
      w.enemies.push({
        kind: 'dart', x: w.player.x + 10, y: w.player.y - 10, vx: 0, vy: 0,
        radius: 13, hp: 1, speed: 150, points: 25, color: '#ff9f1c',
        t: 0, state: 'chase', stateT: 1, shootT: 3, flash: 0, seed: 0.5,
      });
      const input = createInput();
      for (let i = 0; i < 600 && !w.over; i++) {
        input.left = input.right = input.up = input.down = false;
        input.fire = false;
        stepWorld(w, input, false);
      }
    }
    return { world: w, screen: SCREEN_OVER };
  }
  return { world: playFor(seed, 12), screen: SCREEN_PLAY };
}
