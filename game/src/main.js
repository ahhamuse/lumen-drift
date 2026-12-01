// Lumen Drift — boot and the frame loop. One job: wire input, world and
// renderer together, and freeze one deterministic frame for ?shot= screenshots.

import { FIELD, STEP, BEST_KEY } from './config.js';
import { createWorld, stepWorld, beginGame, loadBest, EVENT_OVER } from './world.js';
import { createInput, bindInput, consumeEdges } from './input.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { shotWorld } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

/** Fit the fixed 1280x720 field into the window, letterboxed. */
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = canvas.width + 'px';
  canvas.style.height = canvas.height + 'px';
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (status) status.textContent = text;
}

// ---- Screenshot mode: one frozen frame, no loop, no waiting. ----
if (shot) {
  const { world, screen } = shotWorld(shot, seed);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  render(ctx, world, screen, 3.2);
  announce(`Lumen Drift screenshot: ${shot}. Score ${world.score}, wave ${world.wave}.`);
} else {
  // ---- Normal play. ----
  const input = createInput();
  bindInput(input, canvas);
  let world = createWorld(20261201);
  world.best = loadBest();
  let screen = SCREEN_TITLE;
  let acc = 0;
  let last = performance.now();

  function restart() {
    world = createWorld((Math.random() * 1e9) | 0);
    world.best = loadBest();
    beginGame(world);
    screen = SCREEN_PLAY;
    sfx.unlock();
    announce('Lumen Drift: wave 1. Harvest orbs, dodge the void.');
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const edges = consumeEdges(input);
    if (edges.mute) setMuted(!isMuted());
    if (edges.pause && screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (edges.pause && screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    if (edges.restart && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) restart();
    if (screen === SCREEN_TITLE && input.anyKey && !edges.restart) {
      // Any key on the title starts the run (Enter/R handled above too).
      if (input.fire) restart();
    }
    if (screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        stepWorld(world, input, input.fire);
        if (world.event === EVENT_OVER) {
          screen = SCREEN_OVER;
          announce(`Game over. Final score ${world.score}, wave ${world.overWave}. Press Enter to fly again.`);
          break;
        }
      }
      if (screen === SCREEN_PLAY && world.bannerT > 0) {
        announce(`Wave ${world.wave}. Score ${world.score}.`);
      }
    }
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    render(ctx, world, screen, now / 1000);
    requestAnimationFrame(frame);
  }
  // Best score shown on the title even before the first run.
  world.best = loadBest();
  try {
    document.title = 'Lumen Drift — an original arcade game';
  } catch {
    // Title is cosmetic; a sandbox that blocks it still plays.
  }
  announce('Lumen Drift. Press Enter to fly.');
  requestAnimationFrame(frame);
}
