// THE SOUND — dark drone, a heartbeat that speeds up, and a light sound for every movement.
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { DURATION, m, ev } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), bass = bus(), fx = bus(), hb = bus(), verb = bus();

// drone: a minor cluster (D2 + A2 + Eb3) that never resolves; opens up at the twist
for (const [midi, g] of [[m('D2'), 0.22], [m('A2'), 0.12], [m('Eb3'), 0.08]]) {
  const { L, R } = I.padNote(midi, DURATION, { cutoff: 380, attack: 1.2, release: 1.0 });
  pad.addStereo(L, R, 0, g);
}
for (const [midi, g] of [[m('Gb3'), 0.07], [m('Bb3'), 0.05]]) {
  const { L, R } = I.padNote(midi, DURATION - ev.twist, { cutoff: 900, attack: 0.4, release: 1.0 });
  pad.addStereo(L, R, ev.twist, g);
}
bass.addMono(I.bass(m('D1'), DURATION - 0.5, { bright: 0.1, sub: 1 }), 0.9, 0.1);

// heartbeat: slow from 3 s, faster at the twist (every beat is also a quiet sub thump)
const beats = [];
for (let t = 3.0; t < ev.twist - 0.3; t += 1.0 - (t - 3.0) * 0.07) beats.push(t);
for (let t = ev.twist + 0.45; t < ev.cta; t += 0.62 - (t - ev.twist) * 0.04) beats.push(t);
// keep a quiet gap before each hit, so the hit is clear (a thump right before it blurs the moment)
const hits = [sc.ev.buzz[0], ev.twist, ev.scare, ev.cta];
for (const t of beats) { if (hits.some((h) => t > h - 0.85 && t < h + 0.05)) continue; hb.addMono(I.heartbeat(), t, 0.5); }

// light sound for every movement (user request): each one is an event in score.js
for (const t of sc.ev.buzz) { fx.addMono(I.pop(300), t, 0.3); fx.addMono(I.noiseSweep(0.4, 140, 190, { q: 5 }), t, 0.35); fx.addMono(I.thud(60, 0.12), t, 0.3); } // phone vibrating
fx.addMono(I.noiseSweep(0.55, 1800, 700, { q: 0.8, pink: true }), ev.rustle, 0.14); // sheets
fx.addMono(I.woodTick(900), ev.tap, 0.28); // thumb on glass
fx.addMono(I.ting(m('E6'), { gap: 0.09 }), ev.msg, 0.12); // message ping, soft
fx.addMono(I.noiseSweep(0.9, 300, 1200, { q: 1, pink: true, shape: (x) => x * x }), ev.breathIn, 0.1); // breath in
fx.addMono(I.woodTick(380), ev.step, 0.32); // floor creak
fx.addMono(I.noiseSweep(0.35, 1400, 500, { q: 0.9, pink: true }), ev.turn, 0.14); // head turn
// the twist: sub boom + the hidden phone's buzzing
fx.addMono(I.subBoom(2.0, 70, 38), ev.twist + 0.12, 0.6);
fx.addMono(I.thwack(), ev.twist, 0.9);
for (const t of ev.ring) { fx.addMono(I.noiseSweep(0.55, 160, 220, { q: 6 }), t, 0.4); fx.addMono(I.ting(m('A5'), { gap: 0.11 }), t + 0.02, 0.1); verb.addMono(I.ting(m('A5'), { gap: 0.11 }), t + 0.02, 0.12); }
fx.addMono(I.noiseSweep(0.25, 600, 2500, { q: 1, pink: true }), ev.scare - 0.25, 0.22); // whoosh into the scare
fx.addMono(I.thud(70, 0.1), ev.scare, 0.7);
fx.addMono(I.thwack(), ev.scare, 0.9);
fx.addMono(I.subBoom(1.8, 60, 34), ev.cta + 0.03, 0.5); // final hit on "PARTE 2?"
fx.addMono(I.thwack(), ev.cta, 0.9);

const stems = { pad, bass, fx, hb, verb: reverb(verb, { room: 0.9, damp: 0.5 }) };
const GAIN = { pad: 2.2, bass: 1.2, fx: 1.0, hb: 0.9, verb: 1 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 22);
MIX.fadeOut(mix, DURATION - 0.5, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : null });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS` : ''})`);
