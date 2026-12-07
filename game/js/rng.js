// rng.js — a tiny seeded random stream so every kickoff plays the same way
// unless the player changes it. Determinism makes the game testable and fair.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function randomBetween(random, low, high) {
  return low + random() * (high - low);
}

// A small jitter around zero, handy for crowd wobble and loose touches.
export function randomJitter(random, amount) {
  return (random() - 0.5) * 2 * amount;
}
