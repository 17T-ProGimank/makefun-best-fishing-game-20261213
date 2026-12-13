// audio-synth.js — WebAudio, no assets: plops, splashes, a singing line.
// Every sound is a few oscillators/noise bursts shaped by envelopes. The
// context only starts after the first key or click (autoplay rules), and
// shot staging never touches it.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type = 'sine', gain = 0.25, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, gain = 0.3, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  source.connect(filter).connect(env).connect(master);
  source.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 2400, 0.12); tone(700, 1500, 0.3, 'sine', 0.05); },
  plop() { tone(420, 90, 0.22, 'sine', 0.3); noiseBurst(0.18, 900, 0.2); },
  bite() { tone(1180, 1180, 0.09, 'square', 0.12); tone(1560, 1560, 0.12, 'square', 0.12, 0.09); },
  strike() { noiseBurst(0.25, 1600, 0.3); tone(300, 700, 0.18, 'triangle', 0.2); },
  splash(big = false) { noiseBurst(big ? 0.7 : 0.4, 1100, big ? 0.45 : 0.3); },
  reelTick() { tone(2100, 1900, 0.03, 'square', 0.04); },
  snap() { tone(1800, 200, 0.3, 'sawtooth', 0.2); noiseBurst(0.2, 3000, 0.2); },
  coin() { tone(1320, 1320, 0.08, 'square', 0.1); tone(1760, 1760, 0.16, 'square', 0.1, 0.08); },
  trophy() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.22, i * 0.11));
  },
  dayBreak() {
    [392, 523, 659].forEach((f, i) => tone(f, f, 0.5, 'sine', 0.16, i * 0.16));
  },
};
