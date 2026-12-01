// Lumen Drift — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 18,
  speed: 340,
  accel: 2600,
  friction: 6.5,
  fireInterval: 0.16,
  overchargeInterval: 0.07,
  bulletSpeed: 720,
  bulletRadius: 6,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 0.9,
  invulnerable: 1.5,
  maxLives: 3,
};

export const ENEMY = {
  shard: { radius: 20, speed: 95, hp: 1, points: 10, color: '#ff4d8d' },
  dart: { radius: 16, speed: 150, lungeSpeed: 460, hp: 1, points: 25, color: '#ff9f1c' },
  spitter: { radius: 24, speed: 65, hp: 3, points: 40, color: '#b388ff' },
  orbSpeed: 150,
  orbRadius: 7,
};

export const ORB = { radius: 11, points: 10, magnetRadius: 130, life: 14 };

export const WAVE = {
  seconds: 20,
  baseSpawn: 0.8,
  spawnScale: 0.88,
  minSpawn: 0.32,
  speedPerWave: 9,
  maxWave: 99,
  swarmEvery: 5,
};

export const COMBO = { window: 3.0, max: 5 };

/** Close-range kill bonus: inside this distance a kill pays +50%. */
export const CLOSE_RANGE = 150;

export const PALETTE = {
  backdrop: '#070a18',
  skyTop: '#0b1030',
  skyBottom: '#070a18',
  star: '#cdd6ff',
  player: '#4df3ff',
  playerCore: '#e8feff',
  bullet: '#aefcff',
  orb: '#ffd94d',
  orbCore: '#fff6c9',
  shield: '#57e6ff',
  overcharge: '#ff5df2',
  panel: 'rgba(10, 16, 38, 0.72)',
  text: '#eef1ff',
  muted: '#9aa3c7',
  danger: '#ff4d6d',
  wave: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best';
