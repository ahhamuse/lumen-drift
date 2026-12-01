// Lumen Drift — all sound is synthesized live with WebAudio: no audio files,
// no network, nothing to load. Each effect is one short oscillator/noise burst.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  unlock() {
    ensure();
  },
  shoot() {
    tone(720, 0.07, 'square', 0.05, 320);
  },
  hit() {
    noise(0.12, 0.16, 2400);
    tone(220, 0.1, 'sawtooth', 0.08, 90);
  },
  orb(combo) {
    tone(520 + combo * 70, 0.09, 'sine', 0.09, 780 + combo * 70);
  },
  dash() {
    noise(0.14, 0.1, 3600);
  },
  hurt() {
    tone(160, 0.3, 'sawtooth', 0.16, 55);
    noise(0.25, 0.2, 900);
  },
  wave() {
    tone(392, 0.16, 'triangle', 0.1, 523);
    setTimeout(() => tone(523, 0.2, 'triangle', 0.1, 659), 140);
  },
  over() {
    tone(392, 0.25, 'triangle', 0.12, 196);
    setTimeout(() => tone(262, 0.4, 'triangle', 0.12, 131), 220);
  },
  pickup() {
    tone(660, 0.1, 'sine', 0.1, 990);
    setTimeout(() => tone(990, 0.14, 'sine', 0.1, 1320), 90);
  },
};

export function setMuted(m) {
  muted = !!m;
}

export function isMuted() {
  return muted;
}
