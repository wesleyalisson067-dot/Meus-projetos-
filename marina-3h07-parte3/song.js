// Parte 3 — dark drone, a heartbeat, and a light sound for every movement.
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { DURATION, m, ev } = sc;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), bass = bus(), fx = bus(), hb = bus(), verb = bus();

for (const [midi, g] of [[m('D2'), 0.22], [m('A2'), 0.12], [m('Eb3'), 0.08]]) {
  const { L, R } = I.padNote(midi, DURATION, { cutoff: 380, attack: 1.2, release: 1.0 });
  pad.addStereo(L, R, 0, g);
}
{ const { L, R } = I.padNote(m('Gb3'), DURATION - ev.ripple, { cutoff: 900, attack: 0.6, release: 1.0 }); pad.addStereo(L, R, ev.ripple, 0.07); }
bass.addMono(I.bass(m('D1'), DURATION - 0.5, { bright: 0.1, sub: 1 }), 0.9, 0.1);

// heartbeat speeds up; a quiet gap before each hit so the hit is clear
const hits = [ev.hook, ev.msg, ev.ripple, ev.twist, ev.cta];
for (let t = 1.2; t < ev.cta; t += Math.max(0.55, 1.0 - (t - 1.2) * 0.04)) {
  if (hits.some((h) => t > h - 0.85 && t < h + 0.05)) continue;
  hb.addMono(I.heartbeat(), t, 0.5);
}

// the movements, one light sound each
fx.addMono(I.noiseSweep(0.4, 700, 220, { q: 0.8, pink: true }), ev.turn, 0.14); // cloth: she turns
fx.addMono(I.woodTick(520), ev.blink, 0.25); fx.addMono(I.woodTick(430), ev.blink + 0.22, 0.2); // the reflection blinks
fx.addMono(I.ting(m('Eb6'), { gap: 0.09 }), ev.smile, 0.11); // the smile
fx.addMono(I.noiseSweep(0.3, 500, 2500, { q: 1, pink: true }), ev.msg - 0.3, 0.2); // whoosh into the message
fx.addMono(I.noiseSweep(0.4, 160, 220, { q: 6 }), ev.msg + 0.4, 0.3); // her phone buzzes
for (const t of ev.rattle) fx.addMono(I.woodTick(380 + (t * 90) % 120), t, 0.3); // the door handle
fx.addMono(I.thud(60, 0.15), ev.lock, 0.35); // locked
fx.addMono(I.noiseSweep(0.3, 500, 2500, { q: 1, pink: true }), ev.ripple - 0.3, 0.2);
for (const [i, t] of [9.2, 9.45, 9.7, 9.95].entries()) fx.addMono(I.ting(m(['E6', 'G6', 'B6', 'E7'][i]), { gap: 0.09 }), t, 0.08); // water drops
fx.addMono(I.noiseSweep(0.3, 500, 2500, { q: 1, pink: true }), ev.twist - 0.3, 0.2);
fx.addMono(I.thud(55, 0.12), ev.grab, 0.4); fx.addMono(I.woodTick(300), ev.grab, 0.25); // the grab
for (const t of [ev.hook, ev.msg, ev.ripple, ev.twist]) { fx.addMono(I.subBoom(2.0, 70, 38), t + 0.03, 0.5); fx.addMono(I.thwack(), t, 0.9); }
fx.addMono(I.subBoom(1.8, 60, 34), ev.cta + 0.03, 0.5); fx.addMono(I.thwack(), ev.cta, 0.9);

const stems = { pad, bass, fx, hb, verb: reverb(verb, { room: 0.9, damp: 0.5 }) };
const GAIN = { pad: 2.2, bass: 1.2, fx: 1.0, hb: 0.9, verb: 1 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 22);
MIX.fadeOut(mix, DURATION - 0.5, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : null });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS` : ''})`);
