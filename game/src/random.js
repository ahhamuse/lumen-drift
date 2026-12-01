// Lumen Drift — a small seeded random source, so a screenshot seed always
// replays the same field. mulberry32: tiny, deterministic, good enough here.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a rng. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A float in [min, max) from a rng. */
export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array from a rng. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
