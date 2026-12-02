// Seeded random numbers for Sunpatch Garden.
//
// Every chance in the game (which plots get aphids at dusk, which seed the
// shop discounts) comes from one mulberry32 stream, so a game with the same
// seed plays the same way every time. Nothing here reads the clock.

/** Make a mulberry32 generator from a 32-bit seed. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [0, n) from a generator. */
export function randomInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Shuffle a copy of an array with a generator (Fisher-Yates). */
export function shuffle(rng, array) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
