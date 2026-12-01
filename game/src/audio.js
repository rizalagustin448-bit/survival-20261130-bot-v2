// Cindervale II — sound: everything is synthesized with WebAudio, no audio
// files. Wind, fire crackle, wolf howls, gather pops, hurt thuds and the
// win fanfare are all little oscillators and noise buffers.

let audioCtx = null;
let windGain = null;
let windSource = null;
let fireGain = null;
let muted = false;

/** Create (or return) the shared AudioContext, after a user gesture. */
export function ensureAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Start the ambient wind loop (filtered noise, always quiet). */
export function startWindAudio() {
  const ctx = ensureAudio();
  if (!ctx || windSource) return;
  try {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    windSource = ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    windSource.connect(filter).connect(windGain).connect(ctx.destination);
    windSource.start();
  } catch {
    windSource = null;
  }
}

/** Wind gets louder in rain and at night, quieter on a clear day. */
export function setWindLevel(level) {
  if (windGain && audioCtx) {
    windGain.gain.setTargetAtTime(0.03 + level * 0.06, audioCtx.currentTime, 0.5);
  }
}

/** Start the campfire crackle loop (short noise bursts, random timing). */
export function startFireAudio() {
  const ctx = ensureAudio();
  if (!ctx || fireGain) return;
  try {
    fireGain = ctx.createGain();
    fireGain.gain.value = 0.0;
    fireGain.connect(ctx.destination);
    const crackle = () => {
      if (!fireGain || muted) return;
      if (fireGain.gain.value > 0.01 && Math.random() < 0.7) {
        playNoiseBurst(ctx, fireGain, 0.02 + Math.random() * 0.05, 1200 + Math.random() * 1800);
      }
      setTimeout(crackle, 60 + Math.random() * 220);
    };
    crackle();
  } catch {
    fireGain = null;
  }
}

/** Fire crackle follows how close the player is to a fire. */
export function setFireLevel(level) {
  if (fireGain && audioCtx) {
    fireGain.gain.setTargetAtTime(level * 0.12, audioCtx.currentTime, 0.3);
  }
}

/** One short filtered noise burst, for crackles and thuds. */
export function playNoiseBurst(ctx, destination, duration, frequency) {
  try {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(filter).connect(gain).connect(destination);
    source.start();
  } catch {
    // Sound is garnish; a failure never stops the game.
  }
}

/** A single oscillator note with an envelope. */
export function playTone(frequency, duration, type, volume, slideTo) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume ?? 0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio failures.
  }
}

/** The wolf howl: a long falling sine with a little vibrato. */
export function playWolfHowl() {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + 1.1);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 6;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.4);
    lfo.start();
    lfo.stop(ctx.currentTime + 1.4);
  } catch {
    // Ignore audio failures.
  }
}

/** The wraith's whisper: a cold, high, sliding tone. */
export function playWraithWhisper() {
  playTone(880, 0.9, 'sine', 0.08, 1240);
  setTimeout(() => playTone(1174, 0.7, 'sine', 0.05, 1568), 180);
}

/** A gather pop: short and bright, pitch varies by resource. */
export function playGatherSound(resourceKey) {
  const base = resourceKey === 'crystal' ? 980 : resourceKey === 'wood' ? 320 : 520;
  playTone(base, 0.12, 'triangle', 0.16, base * 1.4);
}

/** A hit thud when the axe or an arrow lands. */
export function playHitSound() {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  playNoiseBurst(ctx, ctx.destination, 0.08, 300);
  playTone(140, 0.1, 'square', 0.1, 90);
}

/** A hurt thud when the player takes damage. */
export function playHurtSound() {
  playTone(110, 0.18, 'sawtooth', 0.14, 70);
}

/** A warm chime when something is crafted. */
export function playCraftSound() {
  playTone(523, 0.14, 'triangle', 0.14);
  setTimeout(() => playTone(659, 0.14, 'triangle', 0.14), 110);
  setTimeout(() => playTone(784, 0.2, 'triangle', 0.14), 220);
}

/** The dawn fanfare on the win screen: a rising major arpeggio. */
export function playWinFanfare() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((n, i) => setTimeout(() => playTone(n, 0.5, 'triangle', 0.16), i * 160));
}

/** A low drone when the player dies. */
export function playDeathDrone() {
  playTone(98, 1.6, 'sawtooth', 0.12, 49);
}

/** Toggle all sound on and off. */
export function toggleMute() {
  muted = !muted;
  if (windGain && audioCtx) windGain.gain.value = muted ? 0 : 0.05;
  return muted;
}

/** Is sound currently muted? */
export function isMuted() {
  return muted;
}
