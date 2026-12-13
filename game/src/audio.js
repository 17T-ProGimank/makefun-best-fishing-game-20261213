// Synthesized WebAudio: no assets. Created lazily on first user gesture; every cue is a
// few oscillators / filtered noise so the game stays a handful of text files.
let ctx = null, master = null, ambientNodes = null;

export function ensureAudio(muted) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.14, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export function playCue(type) {
  if (!ctx) return;
  switch (type) {
    case 'cast': noise(0.35, { freq: 500, slideTo: 1800, gain: 0.10 }); break;
    case 'splash': noise(0.4, { freq: 1100, slideTo: 380, gain: 0.16 }); tone(220, 0.18, { slideTo: 90, gain: 0.08 }); break;
    case 'bite': tone(880, 0.09, { type: 'triangle', gain: 0.18 }); tone(1320, 0.12, { type: 'triangle', gain: 0.16, delay: 0.07 }); break;
    case 'hook': tone(520, 0.14, { type: 'triangle', slideTo: 980, gain: 0.18 }); noise(0.25, { freq: 1400, gain: 0.10 }); break;
    case 'surge': noise(0.5, { freq: 700, slideTo: 240, gain: 0.13 }); break;
    case 'caught': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.09 })); break;
    case 'snap': noise(0.12, { freq: 2600, q: 4, gain: 0.2 }); tone(1400, 0.3, { slideTo: 300, gain: 0.08 }); break;
    case 'escaped': case 'missed': tone(420, 0.3, { slideTo: 190, gain: 0.12 }); break;
    case 'spook': noise(0.2, { freq: 900, gain: 0.08 }); break;
    case 'contract': [784, 988].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.15, delay: i * 0.08 })); break;
    case 'sell': [988, 1175, 1568].forEach((f, i) => tone(f, 0.14, { type: 'square', gain: 0.05, delay: i * 0.06 })); break;
    case 'buy': tone(659, 0.14, { type: 'triangle', gain: 0.15 }); tone(880, 0.2, { type: 'triangle', gain: 0.15, delay: 0.08 }); break;
    case 'zone': noise(0.7, { freq: 420, slideTo: 900, gain: 0.09 }); break;
    case 'dayend': [392, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.13, delay: i * 0.16 })); break;
    case 'newday': [262, 392, 523].forEach((f, i) => tone(f, 0.26, { type: 'triangle', gain: 0.13, delay: i * 0.12 })); break;
    case 'victory': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.16, delay: i * 0.13 })); break;
  }
}

export function reelClick() { tone(1900, 0.03, { type: 'square', gain: 0.035 }); }

// Gentle looping waves: filtered noise with a slow LFO on gain + filter frequency.
export function startAmbient() {
  if (!ctx || ambientNodes) return;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 480;
  const g = ctx.createGain(); g.gain.value = 0.10;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.05;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
  ambientNodes = { src, lfo };
}
