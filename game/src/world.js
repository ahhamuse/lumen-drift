// Lumen Drift — the world: waves, scoring, orbs, pickups, collisions and
// death. One job: the rules. Drawing lives in render.js, input in input.js.

import { FIELD, STEP, PLAYER, ORB, WAVE, COMBO, CLOSE_RANGE, BEST_KEY } from './config.js';
import { makeRng, randRange } from './random.js';
import { createPlayer, stepPlayer, fireBullet } from './player.js';
import { spawnEnemy, pickKind, stepEnemy } from './enemies.js';
import { sfx } from './audio.js';

export const EVENT_OVER = 'over';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.6 + rng() * 1.6, tw: rng() * 6.28 });
  }
  return {
    seed,
    rng,
    stars,
    player: createPlayer(),
    bullets: [],
    enemies: [],
    orbs: [],
    pickups: [],
    particles: [],
    floaters: [],
    score: 0,
    best: 0,
    lives: PLAYER.maxLives,
    wave: 1,
    waveT: 0,
    spawnT: 0.8,
    combo: 1,
    comboT: 0,
    kills: 0,
    orbsCollected: 0,
    nearMisses: 0,
    closeKills: 0,
    shake: 0,
    time: 0,
    over: false,
    overReason: '',
    overWave: 0,
    started: false,
    banner: '',
    bannerT: 0,
    event: null,
  };
}

/** Best score for this browser (localStorage, guarded for sandboxes). */
export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(v) {
  try {
    window.localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Sandboxed preview: best simply does not persist.
  }
}

function addScore(w, base, x, y, label) {
  const gained = Math.round(base * w.combo);
  w.score += gained;
  w.floaters.push({ x, y, text: `+${gained}${label ? ' ' + label : ''}`, t: 0, life: 0.9, color: '#ffd94d' });
}

function burst(w, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const s = speed * (0.4 + Math.random() * 0.8);
    w.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.35 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
  }
}

function dropOrb(w, x, y) {
  w.orbs.push({ x, y, vx: randRange(w.rng, -40, 40), vy: randRange(w.rng, -40, 40), t: 0, life: ORB.life, kind: 'lumen' });
}

function dropPickup(w, x, y) {
  const kind = w.rng() < 0.5 ? 'shield' : 'overcharge';
  w.pickups.push({ x, y, kind, t: 0, life: 12 });
}

function startWave(w) {
  w.banner = `WAVE ${w.wave}`;
  w.bannerT = 1.6;
  w.spawnT = 0.5;
  if (w.wave > 1) sfx.wave();
}

export function beginGame(w) {
  w.started = true;
  w.best = loadBest();
  startWave(w);
}

function endGame(w, reason) {
  w.over = true;
  w.overReason = reason;
  w.overWave = w.wave;
  w.event = EVENT_OVER;
  if (w.score > w.best) {
    w.best = w.score;
    saveBest(w.score);
  }
  sfx.over();
}

function hurtPlayer(w, reason) {
  const p = w.player;
  if (p.invulnerable > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = 1.2;
    w.shake = 10;
    burst(w, p.x, p.y, '#57e6ff', 18, 260);
    w.floaters.push({ x: p.x, y: p.y - 30, text: 'SHIELD DOWN', t: 0, life: 1, color: '#57e6ff' });
    sfx.hit();
    return;
  }
  w.lives -= 1;
  w.shake = 16;
  burst(w, p.x, p.y, '#ff4d6d', 26, 320);
  sfx.hurt();
  if (w.lives <= 0) {
    p.alive = false;
    endGame(w, reason);
  } else {
    p.invulnerable = PLAYER.invulnerable;
    w.floaters.push({ x: p.x, y: p.y - 30, text: reason, t: 0, life: 1.2, color: '#ff8fa3' });
  }
}

/** One fixed simulation step. `fire` is the held fire state. */
export function stepWorld(w, input, fire) {
  if (w.over) return;
  w.time += STEP;
  w.waveT += STEP;
  if (w.bannerT > 0) w.bannerT -= STEP;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - STEP * 30);
  if (w.comboT > 0) {
    w.comboT -= STEP;
    if (w.comboT <= 0) w.combo = 1;
  }

  // Wave clock: a new wave every WAVE.seconds, plus a swarm on every 5th.
  if (w.waveT >= WAVE.seconds) {
    w.waveT = 0;
    w.wave += 1;
    startWave(w);
    if (w.wave % WAVE.swarmEvery === 0) {
      for (let i = 0; i < 6; i++) w.enemies.push(spawnEnemy('shard', w.rng, w.wave, w.player.x, w.player.y));
      w.floaters.push({ x: FIELD.width / 2, y: 200, text: 'SWARM!', t: 0, life: 1.4, color: '#ff4d8d' });
    }
  }

  // Spawning: faster and denser as waves climb.
  w.spawnT -= STEP;
  if (w.spawnT <= 0) {
    const interval = Math.max(WAVE.minSpawn, WAVE.baseSpawn * Math.pow(WAVE.spawnScale, w.wave - 1));
    w.spawnT = interval;
    const cap = 5 + w.wave * 2;
    if (w.enemies.length < cap) {
      w.enemies.push(spawnEnemy(pickKind(w.rng, w.wave), w.rng, w.wave, w.player.x, w.player.y));
    }
  }

  const p = w.player;
  const act = stepPlayer(p, input, fire);
  if (act === 'shoot') {
    w.bullets.push(fireBullet(p));
    sfx.shoot();
  } else if (act === 'dash') {
    sfx.dash();
    burst(w, p.x, p.y, '#4df3ff', 10, 160);
  }

  // Bullets fly, expire off-field.
  for (const b of w.bullets) {
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.life -= STEP;
  }
  w.bullets = w.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

  // Enemies move; spitters may fire void orbs (stored in pickups-adjacent list via orbs? no: enemyBullets).
  if (!w.enemyBullets) w.enemyBullets = [];
  for (const e of w.enemies) {
    const orb = stepEnemy(e, p.x, p.y, STEP, w.rng);
    if (orb) w.enemyBullets.push(orb);
  }
  for (const b of w.enemyBullets) {
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.life -= STEP;
  }
  w.enemyBullets = w.enemyBullets.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

  // Bullets vs enemies.
  for (const b of w.bullets) {
    for (const e of w.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.radius + b.radius) {
        b.life = 0;
        e.hp -= 1;
        e.flash = 0.09;
        burst(w, b.x, b.y, e.color, 6, 180);
        if (e.hp <= 0) killEnemy(w, e);
        else sfx.hit();
        break;
      }
    }
  }
  w.bullets = w.bullets.filter((b) => b.life > 0);

  // Enemies vs player: a touch hurts, and a near-miss while dashing pays.
  for (const e of w.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < e.radius + PLAYER.radius) {
      hurtPlayer(w, e.kind === 'dart' ? 'Hit by a Void Dart' : e.kind === 'spitter' ? 'Hit by a Spitter' : 'Hit by a Void Shard');
      if (w.over) return;
      // Knock the enemy back so one touch is one hit, not a drain.
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      e.x = p.x + Math.cos(a) * (e.radius + PLAYER.radius + 6);
      e.y = p.y + Math.sin(a) * (e.radius + PLAYER.radius + 6);
    } else if (d < e.radius + PLAYER.radius + 26 && p.dashTimer > 0 && !e.countedNear) {
      e.countedNear = true;
      w.nearMisses += 1;
      addScore(w, 15, e.x, e.y - 20, 'NEAR MISS');
      sfx.orb(w.combo);
    }
  }
  w.enemies = w.enemies.filter((e) => e.hp > 0);

  // Void orbs vs player.
  for (const b of w.enemyBullets) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < b.radius + PLAYER.radius) {
      b.life = 0;
      hurtPlayer(w, 'Hit by a void orb');
      if (w.over) return;
    }
  }
  w.enemyBullets = w.enemyBullets.filter((b) => b.life > 0);

  // Lumen orbs drift, magnet toward the player, expire.
  for (const o of w.orbs) {
    o.t += STEP;
    o.life -= STEP;
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < ORB.magnetRadius) {
      o.vx += ((p.x - o.x) / (d || 1)) * 900 * STEP;
      o.vy += ((p.y - o.y) / (d || 1)) * 900 * STEP;
    }
    o.x += o.vx * STEP;
    o.y += o.vy * STEP;
    if (d < PLAYER.radius + ORB.radius) {
      o.life = 0;
      w.orbsCollected += 1;
      w.combo = Math.min(COMBO.max, w.combo + 1);
      w.comboT = COMBO.window;
      addScore(w, ORB.points, o.x, o.y - 14, '');
      sfx.orb(w.combo);
    }
  }
  w.orbs = w.orbs.filter((o) => o.life > 0);

  // Pickups: shield or overcharge, collected on touch.
  for (const pk of w.pickups) {
    pk.t += STEP;
    pk.life -= STEP;
    const d = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (d < PLAYER.radius + 16) {
      pk.life = 0;
      if (pk.kind === 'shield') {
        p.shield = true;
        w.floaters.push({ x: p.x, y: p.y - 30, text: 'SHIELD UP', t: 0, life: 1.1, color: '#57e6ff' });
      } else {
        p.overcharge = 6;
        w.floaters.push({ x: p.x, y: p.y - 30, text: 'OVERCHARGE!', t: 0, life: 1.1, color: '#ff5df2' });
      }
      sfx.pickup();
    }
  }
  w.pickups = w.pickups.filter((pk) => pk.life > 0);

  // Particles and floating score text fade.
  for (const pt of w.particles) {
    pt.t += STEP;
    pt.x += pt.vx * STEP;
    pt.y += pt.vy * STEP;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
  }
  w.particles = w.particles.filter((pt) => pt.t < pt.life);
  for (const f of w.floaters) f.t += STEP;
  w.floaters = w.floaters.filter((f) => f.t < f.life);
}

function killEnemy(w, e) {
  const p = w.player;
  const d = Math.hypot(e.x - p.x, e.y - p.y);
  const close = d < CLOSE_RANGE;
  if (close) w.closeKills += 1;
  w.kills += 1;
  w.combo = Math.min(COMBO.max, w.combo + 1);
  w.comboT = COMBO.window;
  const base = e.points * (close ? 1.5 : 1);
  addScore(w, base, e.x, e.y - 18, close ? 'CLOSE!' : '');
  burst(w, e.x, e.y, e.color, 16, 280);
  sfx.hit();
  dropOrb(w, e.x, e.y);
  if (e.kind === 'spitter' || w.rng() < 0.08) dropPickup(w, e.x, e.y);
}

export function resetWorld(seed) {
  return createWorld(seed);
}
