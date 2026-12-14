// audio-synth.js — tiny WebAudio voices: cast whoosh, bite plip, reel
// clicks, splash, catch chime, line snap. No assets, created on first
// user gesture; every call is safe before audio exists.
let ctx = null, muted = false;
export function ensureAudio() {
  if (ctx || typeof window === 'undefined') return;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
function noiseBurst(dur, gain = 0.1, freq = 900) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination); src.start(t);
}
export const sfx = {
  cast() { noiseBurst(0.28, 0.07, 1400); },
  plip() { tone(620, 0.12, 'sine', 0.1, 240); },
  bite() { tone(880, 0.1, 'triangle', 0.14); setTimeout(() => tone(1174, 0.14, 'triangle', 0.14), 90); },
  reel() { tone(1900, 0.03, 'square', 0.025); },
  splash() { noiseBurst(0.4, 0.13, 700); },
  catch() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 95)); },
  snap() { noiseBurst(0.16, 0.16, 2600); tone(180, 0.25, 'sawtooth', 0.08, 60); },
  coin() { tone(1318, 0.09, 'square', 0.06); setTimeout(() => tone(1760, 0.16, 'square', 0.06), 70); },
};
