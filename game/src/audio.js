// WebAudio sound effects, synthesised live — no audio files.
// The context is created only after a user gesture; screenshot modes stay silent.

let ctx = null;
let enabled = true;

export function setAudioEnabled(value) {
  enabled = value;
}

// Call from a click/key handler so the browser allows the context to start.
export function unlockAudio() {
  if (!enabled || ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function sweep(from, to, start, dur, type = 'triangle', gain = 0.14) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0, 0.07, 'triangle', 0.06); },
  play() { sweep(300, 720, 0, 0.16); tone(880, 0.1, 0.1, 'triangle', 0.08); },
  flip() { sweep(500, 240, 0, 0.12, 'square', 0.05); },
  hit() { tone(140, 0, 0.18, 'sawtooth', 0.13); tone(90, 0.02, 0.22, 'sine', 0.16); },
  blocked() { tone(220, 0, 0.1, 'square', 0.07); },
  heal() { tone(523, 0, 0.12); tone(659, 0.09, 0.12); tone(784, 0.18, 0.18); },
  draw() { sweep(400, 900, 0, 0.1, 'triangle', 0.06); },
  discard() { sweep(700, 300, 0, 0.12, 'triangle', 0.06); },
  moonburst() {
    sweep(200, 1600, 0, 0.5, 'sawtooth', 0.1);
    tone(1046, 0.25, 0.3); tone(1318, 0.35, 0.3); tone(1568, 0.45, 0.4);
  },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle', 0.1)); },
};
