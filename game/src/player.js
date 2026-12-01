// Lumen Drift — the light-skiff: movement, aiming, firing and dashing.
// One job: turn input into motion and bullets. Damage lives in world.js.

import { FIELD, PLAYER, STEP } from './config.js';
import { moveVector } from './input.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invulnerable: 0,
    shield: false,
    overcharge: 0,
    alive: true,
  };
}

/**
 * Step the player for one fixed step. Returns 'shoot' when a bullet leaves,
 * 'dash' when a dash starts, else null. `fire` is the held fire state.
 */
export function stepPlayer(p, input, fire) {
  if (!p.alive) return null;
  if (p.invulnerable > 0) p.invulnerable -= STEP;
  if (p.dashCooldown > 0) p.dashCooldown -= STEP;
  if (p.overcharge > 0) p.overcharge -= STEP;

  // Aim at the mouse; the skiff's nose follows the cursor.
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

  const mv = moveVector(input);
  if (p.dashTimer > 0) {
    p.dashTimer -= STEP;
    p.vx = p.dashX * PLAYER.dashSpeed;
    p.vy = p.dashY * PLAYER.dashSpeed;
  } else {
    p.vx += mv.x * PLAYER.accel * STEP;
    p.vy += mv.y * PLAYER.accel * STEP;
    const damp = Math.exp(-PLAYER.friction * STEP);
    p.vx *= damp;
    p.vy *= damp;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.speed) {
      p.vx = (p.vx / speed) * PLAYER.speed;
      p.vy = (p.vy / speed) * PLAYER.speed;
    }
    if (input.dash && p.dashCooldown <= 0 && (mv.x !== 0 || mv.y !== 0)) {
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.dashX = mv.x;
      p.dashY = mv.y;
      p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.05);
      return 'dash';
    }
  }
  p.x += p.vx * STEP;
  p.y += p.vy * STEP;
  p.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, p.x));
  p.y = Math.max(PLAYER.radius, Math.min(FIELD.height - PLAYER.radius, p.y));

  p.fireTimer -= STEP;
  const interval = p.overcharge > 0 ? PLAYER.overchargeInterval : PLAYER.fireInterval;
  if (fire && p.fireTimer <= 0) {
    p.fireTimer = interval;
    return 'shoot';
  }
  return null;
}

/** A bullet fired from the skiff's nose toward its aim. */
export function fireBullet(p) {
  return {
    x: p.x + Math.cos(p.angle) * (PLAYER.radius + 6),
    y: p.y + Math.sin(p.angle) * (PLAYER.radius + 6),
    vx: Math.cos(p.angle) * PLAYER.bulletSpeed + p.vx * 0.25,
    vy: Math.sin(p.angle) * PLAYER.bulletSpeed + p.vy * 0.25,
    radius: PLAYER.bulletRadius,
    life: 1.1,
  };
}
