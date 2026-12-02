// Tiny sounds for Sunpatch Garden, synthesized with WebAudio.
//
// No audio files, no network: each effect is one or two oscillator blips.
// The context is created lazily on the first player gesture, and everything
// is a no-op when muted or when WebAudio is unavailable (headless shots).

let context = null;
let muted = false;

/** Mute or unmute all effects. */
export function setMuted(value) {
  muted = value;
}

function ac() {
  if (muted || typeof window === 'undefined') return null;
  try {
    if (!context) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function blip(freq, at, dur, type = 'sine', gain = 0.08) {
  const ctx = ac();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur);
  } catch {
    // Sound is garnish: a failure never breaks the game.
  }
}

/** Play a named effect: plant, water, harvest, net, buy, dusk. */
export function playSound(name) {
  if (!name) return;
  if (name === 'plant') blip(520, 0, 0.12, 'triangle');
  else if (name === 'water') {
    blip(300, 0, 0.1, 'sine', 0.06);
    blip(240, 0.09, 0.12, 'sine', 0.06);
  } else if (name === 'harvest') {
    blip(660, 0, 0.1, 'triangle');
    blip(880, 0.08, 0.14, 'triangle');
  } else if (name === 'net') blip(440, 0, 0.08, 'square', 0.05);
  else if (name === 'buy') blip(740, 0, 0.09, 'sine', 0.07);
  else if (name === 'dusk') {
    blip(392, 0, 0.18, 'sine', 0.06);
    blip(330, 0.14, 0.22, 'sine', 0.06);
  }
}
