// Lumen Drift — everything drawn: starfield, skiff, creatures, orbs, HUD and
// screens. One job: what the player sees. No rules live here.

import { FIELD, PLAYER, PALETTE, FONT, ORB } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,77,109,0.22)';
  ctx.fill();
  ctx.restore();
}

function drawSkiff(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.invulnerable > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Engine glow.
  const flame = 10 + Math.sin(t * 30) * 4;
  ctx.fillStyle = 'rgba(77,243,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fill();
  // Hull: a sharp dart.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, 6.283);
  ctx.fill();
  ctx.restore();
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(87,230,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 9, 0, 6.283);
    ctx.stroke();
    ctx.restore();
  }
  if (p.dashTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(77,243,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 16, 0, 6.283);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  ctx.strokeStyle = flash ? '#ffffff' : e.color;
  if (e.kind === 'shard') {
    ctx.rotate(t * 1.5 + e.seed * 6);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius * 0.8, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, 6.283);
    ctx.fill();
  } else if (e.kind === 'dart') {
    const aim = Math.atan2(e.vy, e.vx);
    ctx.rotate(aim);
    if (e.state === 'aim') ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 24);
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.75);
    ctx.lineTo(-e.radius * 0.3, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(3, 0, 3.5, 0, 6.283);
    ctx.fill();
  } else {
    // Spitter: hexagon with a pulsing core.
    ctx.rotate(Math.sin(t + e.seed * 6) * 0.2);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      const x = Math.cos(a) * e.radius;
      const y = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(179,136,255,0.25)';
    ctx.fill();
    ctx.fillStyle = '#e6d6ff';
    ctx.beginPath();
    ctx.arc(0, 0, 5 + Math.sin(t * 5) * 1.5, 0, 6.283);
    ctx.fill();
    // HP pips.
    for (let i = 0; i < e.hp; i++) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(-9 + i * 8, -e.radius - 12, 6, 3);
    }
  }
  ctx.restore();
}

function drawHud(ctx, w) {
  const p = w.player;
  // Top bar: score dead centre, lives top-left, wave top-right.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 34px ' + FONT;
  ctx.fillText(String(w.score).padStart(6, '0'), FIELD.width / 2, 42);
  ctx.font = '600 12px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 60);
  ctx.font = '600 13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`BEST ${w.best}`, FIELD.width / 2, 78);

  ctx.textAlign = 'left';
  ctx.font = '700 15px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('HULL', 24, 30);
  for (let i = 0; i < PLAYER.maxLives; i++) drawHeart(ctx, 40 + i * 30, 48, 22, i < w.lives);
  if (p.shield) {
    ctx.fillStyle = '#57e6ff';
    ctx.font = '700 13px ' + FONT;
    ctx.fillText('SHIELD', 24, 78);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 22px ' + FONT;
  ctx.fillText(`WAVE ${w.wave}`, FIELD.width - 24, 36);
  ctx.font = '600 13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  if (w.combo > 1) {
    ctx.fillStyle = PALETTE.wave;
    ctx.font = '700 16px ' + FONT;
    ctx.fillText(`COMBO x${w.combo}`, FIELD.width - 24, 60);
  } else {
    ctx.fillText('COMBO x1', FIELD.width - 24, 60);
  }
  // Dash cooldown bar under the wave number.
  const frac = p.dashCooldown <= 0 ? 1 : 1 - p.dashCooldown / 0.9;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, FIELD.width - 124, 70, 100, 7, 3);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#4df3ff' : '#7d8db5';
  rr(ctx, FIELD.width - 124, 70, 100 * frac, 7, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 11px ' + FONT;
  ctx.fillText(frac >= 1 ? 'DASH READY' : 'DASH…', FIELD.width - 24, 92);
  if (p.overcharge > 0) {
    ctx.fillStyle = '#ff5df2';
    ctx.font = '700 14px ' + FONT;
    ctx.fillText(`OVERCHARGE ${p.overcharge.toFixed(0)}s`, FIELD.width - 24, 112);
  }
  ctx.restore();
}

function drawCenterPanel(ctx, lines) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, FIELD.width / 2 - 330, FIELD.height / 2 - 150, 660, 300, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(77,243,255,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, FIELD.width / 2 - 330, FIELD.height / 2 - 150, 660, 300, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  let y = FIELD.height / 2 - 108;
  for (const line of lines) {
    ctx.fillStyle = line.color || PALETTE.text;
    ctx.font = line.font || ('600 16px ' + FONT);
    ctx.fillText(line.text, FIELD.width / 2, y);
    y += line.gap || 30;
  }
  ctx.restore();
}

/** Draw the whole frame for `screen` ('title' | 'play' | 'pause' | 'over'). */
export function render(ctx, w, screen, t) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  // Sky.
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  // Stars.
  for (const s of w.stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.8 + s.tw));
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lumen orbs: gold, pulsing, with a soft halo.
  for (const o of w.orbs) {
    const pulse = 1 + Math.sin(t * 6 + o.x) * 0.15;
    ctx.save();
    ctx.globalAlpha = Math.min(1, o.life / 3);
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath();
    ctx.arc(o.x, o.y, ORB.radius * 2.1 * pulse, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = PALETTE.orb;
    ctx.beginPath();
    ctx.arc(o.x, o.y, ORB.radius * pulse, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = PALETTE.orbCore;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3.5, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
  // Pickups.
  for (const pk of w.pickups) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6);
    ctx.strokeStyle = pk.kind === 'shield' ? '#57e6ff' : '#ff5df2';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, 15, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(pk.kind === 'shield' ? 'S' : 'O', pk.x, pk.y + 5);
    ctx.restore();
  }
  // Enemy bullets: dark void orbs with a magenta rim.
  for (const b of w.enemyBullets || []) {
    ctx.save();
    ctx.fillStyle = '#2a0a2e';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#ff4d8d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  // Enemies, then bullets, then the player.
  for (const e of w.enemies) drawEnemy(ctx, e, t);
  for (const b of w.bullets) {
    ctx.save();
    ctx.fillStyle = PALETTE.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = 'rgba(174,252,255,0.4)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 2, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
  for (const pt of w.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
  if (w.player.alive) drawSkiff(ctx, w.player, t);

  // Floating score text.
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of w.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color;
    ctx.font = '700 15px ' + FONT;
    ctx.fillText(f.text, f.x, f.y - f.t * 30);
  }
  ctx.restore();

  // Wave banner.
  if (w.bannerT > 0 && screen === SCREEN_PLAY) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, w.bannerT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.wave;
    ctx.font = '800 44px ' + FONT;
    ctx.fillText(w.banner, FIELD.width / 2, 190);
    ctx.restore();
  }

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, w);

  if (screen === SCREEN_TITLE) {
    drawCenterPanel(ctx, [
      { text: 'LUMEN DRIFT', font: '800 52px ' + FONT, color: '#4df3ff', gap: 62 },
      { text: 'Harvest the light. Dodge the void.', font: '600 17px ' + FONT, color: PALETTE.muted, gap: 34 },
      { text: 'WASD move  ·  Mouse aim  ·  Click / Space fire  ·  Shift dash', font: '600 15px ' + FONT, gap: 28 },
      { text: 'Gold orbs chain your combo — close kills pay +50%', font: '600 15px ' + FONT, gap: 28 },
      { text: 'Darts telegraph before they lunge. Spitters shoot back.', font: '600 15px ' + FONT, gap: 38 },
      { text: 'Press ENTER to fly', font: '700 20px ' + FONT, color: PALETTE.wave, gap: 28 },
      { text: 'P pause  ·  M mute  ·  Best ' + w.best, font: '600 13px ' + FONT, color: PALETTE.muted },
    ]);
  }
  if (screen === SCREEN_PAUSE) {
    drawCenterPanel(ctx, [
      { text: 'PAUSED', font: '800 40px ' + FONT, color: PALETTE.text, gap: 52 },
      { text: 'Press P to keep flying', font: '600 16px ' + FONT, color: PALETTE.muted },
    ]);
  }
  if (screen === SCREEN_OVER) {
    drawCenterPanel(ctx, [
      { text: 'GAME OVER', font: '800 46px ' + FONT, color: '#ff4d6d', gap: 56 },
      { text: w.overReason || 'The void took your skiff', font: '600 16px ' + FONT, color: PALETTE.muted, gap: 36 },
      { text: 'FINAL SCORE  ' + w.score, font: '800 30px ' + FONT, color: PALETTE.wave, gap: 40 },
      { text: `Wave ${w.overWave}  ·  ${w.kills} void creatures down  ·  ${w.orbsCollected} orbs  ·  Best ${w.best}`, font: '600 15px ' + FONT, gap: 38 },
      { text: 'Press ENTER to fly again', font: '700 19px ' + FONT, color: '#4df3ff' },
    ]);
    // Keep the HUD visible behind the panel so the final score reads twice.
    drawHud(ctx, w);
  }
  ctx.restore();
}
