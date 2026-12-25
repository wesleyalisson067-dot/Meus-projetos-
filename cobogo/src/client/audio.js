// Sons sintetizados na hora: nenhum arquivo para baixar.
import { RIFLE, SHOTGUN, SNIPER, PISTOL } from '../shared/config.js';

let ctx = null, master = null, noise = null, volume = 0.7;
export const ear = { x: 0, y: 0, z: 0, yaw: 0 };

export function unlock() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ctx = new A();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = volume;
    master.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setVolume(v) { volume = v; if (master) master.gain.value = v; }

/** Destino com volume e lado conforme a posição em relação ao ouvinte. */
function out(gain, at) {
  const g = ctx.createGain(); let k = gain;
  if (at) {
    const dx = at.x - ear.x, dz = at.z - ear.z, d = Math.hypot(dx, dz, at.y - ear.y);
    k *= 1 / (1 + (d / 14) ** 1.6);
    const p = ctx.createStereoPanner(), side = (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / (d + 2);
    p.pan.value = Math.max(-0.85, Math.min(0.85, side));
    g.connect(p); p.connect(master);
  } else g.connect(master);
  g.gain.value = k;
  return g;
}
function hiss(dst, dur, type, f0, f1, gain, q = 0.8, delay = 0) {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5, dur + 0.02);
}
function tone(dst, dur, type, f0, f1, gain, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
}

const SOUNDS = {
  [`shot${RIFLE}`]: (d) => { hiss(d, 0.13, 'lowpass', 5200, 500, 0.7); tone(d, 0.1, 'square', 190, 55, 0.28); },
  [`shot${SHOTGUN}`]: (d) => { hiss(d, 0.38, 'lowpass', 3600, 180, 1.2); tone(d, 0.24, 'sawtooth', 130, 34, 0.6); hiss(d, 0.07, 'bandpass', 1500, 900, 0.3, 3, 0.36); hiss(d, 0.07, 'bandpass', 900, 1700, 0.3, 3, 0.5); },
  [`shot${SNIPER}`]: (d) => { hiss(d, 0.6, 'lowpass', 8000, 160, 1.2); tone(d, 0.3, 'sawtooth', 240, 30, 0.6); hiss(d, 0.08, 'bandpass', 2000, 1100, 0.25, 4, 0.65); },
  [`shot${PISTOL}`]: (d) => { hiss(d, 0.11, 'bandpass', 2600, 700, 0.9, 0.7); tone(d, 0.09, 'triangle', 320, 70, 0.5); },
  empty: (d) => hiss(d, 0.03, 'highpass', 3000, 4000, 0.25),
  reload: (d) => { hiss(d, 0.05, 'bandpass', 1800, 900, 0.4, 3); hiss(d, 0.06, 'bandpass', 1100, 2300, 0.4, 3, 0.16); },
  ready: (d) => hiss(d, 0.05, 'bandpass', 2400, 1300, 0.45, 4),
  switch: (d) => hiss(d, 0.05, 'bandpass', 1300, 2100, 0.22, 3),
  build: (d) => { tone(d, 0.09, 'triangle', 210, 130, 0.5); hiss(d, 0.05, 'bandpass', 1400, 700, 0.35, 2); },
  edit: (d) => { tone(d, 0.06, 'triangle', 420, 620, 0.35); hiss(d, 0.08, 'bandpass', 900, 2200, 0.2, 2); },
  tick: (d) => tone(d, 0.03, 'square', 900, 800, 0.08),
  break: (d) => { hiss(d, 0.32, 'bandpass', 2300, 380, 0.75, 0.9); hiss(d, 0.12, 'highpass', 4200, 2600, 0.3, 1, 0.05); },
  crack: (d) => hiss(d, 0.06, 'bandpass', 1900, 900, 0.32, 2),
  impact: (d) => hiss(d, 0.05, 'bandpass', 3000, 1300, 0.25, 2),
  hit: (d) => tone(d, 0.06, 'sine', 880, 700, 0.35),
  head: (d) => { tone(d, 0.09, 'sine', 1500, 1180, 0.42); tone(d, 0.09, 'sine', 2250, 1800, 0.2); },
  shield: (d) => { hiss(d, 0.22, 'highpass', 5200, 2500, 0.35); tone(d, 0.22, 'triangle', 1300, 420, 0.25); },
  hurt: (d) => { tone(d, 0.13, 'sawtooth', 170, 80, 0.32); hiss(d, 0.07, 'lowpass', 900, 300, 0.4); },
  kill: (d) => [660, 880, 1320].forEach((f, i) => tone(d, 0.16, 'triangle', f, f, 0.35, i * 0.07)),
  death: (d) => tone(d, 0.6, 'sawtooth', 220, 42, 0.32),
  step: (d) => hiss(d, 0.05, 'lowpass', 700, 220, 0.4),
  jump: (d) => hiss(d, 0.1, 'bandpass', 500, 1100, 0.18),
  land: (d) => hiss(d, 0.08, 'lowpass', 500, 140, 0.55),
  slide: (d) => hiss(d, 0.5, 'bandpass', 1300, 480, 0.3, 0.7),
  count: (d) => tone(d, 0.12, 'triangle', 520, 520, 0.4),
  go: (d) => { tone(d, 0.34, 'triangle', 1040, 1040, 0.45); tone(d, 0.34, 'sine', 780, 780, 0.25); },
  win: (d) => [523, 659, 784, 1047].forEach((f, i) => tone(d, 0.4, 'triangle', f, f, 0.32, i * 0.12)),
  lose: (d) => [440, 370, 311, 220].forEach((f, i) => tone(d, 0.4, 'triangle', f, f * 0.98, 0.3, i * 0.15)),
  ui: (d) => tone(d, 0.05, 'triangle', 640, 760, 0.18),
};
const last = {};
/** Toca um som; `at` posiciona no mundo. */
export function play(name, at, gain = 1) {
  if (!ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
  const t = ctx.currentTime;
  if (t - (last[name] || -1) < 0.02) return; // evita empilhar sons idênticos no mesmo quadro
  last[name] = t;
  SOUNDS[name](out(gain, at));
}
