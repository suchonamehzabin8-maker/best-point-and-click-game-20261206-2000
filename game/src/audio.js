// WebAudio synth sounds for The Clockwork Conservatory. No audio files:
// every sound is oscillators and filtered noise created after the first
// user gesture, as browsers require.
let ctx = null;
let master = null;
let padNodes = null;
export let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.1, freq = 800, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08, 520); },
  step() { noiseBurst(0.05, 0.03, 500); },
  blip() { tone(880 + Math.random() * 120, 0.05, 'square', 0.02); },
  pickup() { tone(523, 0.12, 'triangle', 0.1); tone(784, 0.16, 'triangle', 0.1, null, 0.07); },
  snip() { noiseBurst(0.08, 0.12, 3000); tone(1400, 0.06, 'square', 0.05, 900); },
  clunk() { tone(120, 0.18, 'sine', 0.2, 70); noiseBurst(0.1, 0.08, 400); },
  drain() { noiseBurst(2.2, 0.14, 900); tone(220, 2.0, 'sine', 0.04, 90); },
  splash() { noiseBurst(0.5, 0.1, 1400); },
  unlock() { tone(392, 0.1, 'triangle', 0.1); tone(587, 0.14, 'triangle', 0.1, null, 0.09); },
  vault() { tone(98, 0.7, 'sine', 0.18, 65); noiseBurst(0.6, 0.06, 300, 0.1); },
  chime(i) { const notes = [523.25, 587.33, 659.25, 783.99]; tone(notes[i % 4], 0.9, 'sine', 0.16); tone(notes[i % 4] * 2, 0.4, 'sine', 0.05); },
  bell() { tone(196, 2.4, 'sine', 0.22); tone(294, 1.8, 'sine', 0.1); tone(392, 1.2, 'sine', 0.06); },
  success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.09)); },
  grow() { tone(330, 0.5, 'sine', 0.08, 660); },
  error() { tone(180, 0.2, 'square', 0.06, 140); },
};

// A soft two-oscillator ambient pad whose root changes per room.
export function setPad(room) {
  if (!ctx) return;
  const roots = [110, 98, 130.81];
  if (padNodes) {
    const old = padNodes;
    old.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    setTimeout(() => old.oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }), 900);
  }
  const gain = ctx.createGain(); gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.2);
  gain.connect(master);
  const oscs = [roots[room] || 110, (roots[room] || 110) * 1.5].map((f) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(gain); o.start(); return o;
  });
  padNodes = { gain, oscs };
}
