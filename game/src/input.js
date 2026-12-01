// Lumen Drift — keyboard and mouse state. The game reads this, never the DOM
// events directly, so the autopilot can drive the same fields in screenshots.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    dash: false,
    pause: false,
    restart: false,
    mute: false,
    mouseX: 640,
    mouseY: 360,
    mouseIn: false,
    anyKey: false,
  };
}

/** Attach DOM listeners that fill `input`. Returns a detach function. */
export function bindInput(input, canvas) {
  const keys = {};
  const down = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    input.anyKey = true;
    if (k === 'w' || k === 'arrowup') input.up = true;
    if (k === 's' || k === 'arrowdown') input.down = true;
    if (k === 'a' || k === 'arrowleft') input.left = true;
    if (k === 'd' || k === 'arrowright') input.right = true;
    if (k === ' ') {
      input.fire = true;
      e.preventDefault();
    }
    if (k === 'shift') input.dash = true;
    if (k === 'p') input.pause = true;
    if (k === 'enter' || k === 'r') input.restart = true;
    if (k === 'm') input.mute = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const up = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = false;
    if (k === 'w' || k === 'arrowup') input.up = false;
    if (k === 's' || k === 'arrowdown') input.down = false;
    if (k === 'a' || k === 'arrowleft') input.left = false;
    if (k === 'd' || k === 'arrowright') input.right = false;
    if (k === ' ') input.fire = false;
    if (k === 'shift') input.dash = false;
  };
  const mouse = (e) => {
    const r = canvas.getBoundingClientRect();
    const scaleX = 1280 / r.width;
    const scaleY = 720 / r.height;
    input.mouseX = (e.clientX - r.left) * scaleX;
    input.mouseY = (e.clientY - r.top) * scaleY;
    input.mouseIn = true;
  };
  const mouseDown = (e) => {
    mouse(e);
    input.fire = true;
    input.anyKey = true;
    if (e.button === 2) input.dash = true;
  };
  const mouseUp = (e) => {
    if (e.button === 0) input.fire = false;
    if (e.button === 2) input.dash = false;
  };
  const blur = () => {
    input.up = input.down = input.left = input.right = false;
    input.fire = false;
    input.dash = false;
  };
  const ctx = (e) => e.preventDefault();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('mousemove', mouse);
  canvas.addEventListener('mousedown', mouseDown);
  window.addEventListener('mouseup', mouseUp);
  canvas.addEventListener('contextmenu', ctx);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
    canvas.removeEventListener('mousemove', mouse);
    canvas.removeEventListener('mousedown', mouseDown);
    window.removeEventListener('mouseup', mouseUp);
    canvas.removeEventListener('contextmenu', ctx);
  };
}

/** Movement vector from the held keys, normalized. */
export function moveVector(input) {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(x, y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

/** Edge-triggered one-shot flags: call once per step, clears them. */
export function consumeEdges(input) {
  const edges = { pause: input.pause, restart: input.restart, mute: input.mute };
  input.pause = false;
  input.restart = false;
  input.mute = false;
  return edges;
}
