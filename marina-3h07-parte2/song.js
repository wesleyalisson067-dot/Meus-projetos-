// Parte 2 — dark drone, a heartbeat, and a light sound for every movement.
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
{ const { L, R } = I.padNote(m('Gb3'), DURATION - ev.msg, { cutoff: 900, attack: 0.4, release: 1.0 }); pad.addStereo(L, R, ev.msg, 0.07); }
bass.addMono(I.bass(m('D1'), DURATION - 0.5, { bright: 0.1, sub: 1 }), 0.9, 0.1);

// heartbeat gets faster; a quiet gap before each hit so the hit is clear
const hits = [ev.slide, ev.photo, ev.msg, ev.cta];
const beats = [];
for (let t = 2.2; t < ev.photo; t += 0.95 - (t - 2.2) * 0.05) beats.push(t);
for (let t = ev.photo + 0.5; t < ev.msg; t += 0.8 - (t - ev.photo) * 0.05) beats.push(t);
for (let t = ev.msg + 0.5; t < ev.cta; t += 0.6) beats.push(t);
for (const t of beats) { if (hits.some((h) => t > h - 0.85 && t < h + 0.05)) continue; hb.addMono(I.heartbeat(), t, 0.5); }

// the movements, one light sound each
fx.addMono(I.pop(300), ev.slide, 0.3); fx.addMono(I.thud(55, 0.12), ev.slide, 0.35);
fx.addMono(I.noiseSweep(0.5, 900, 250, { q: 0.8, pink: true }), ev.slide + 0.05, 0.14); // phone sliding on the floor
fx.addMono(I.ting(m('E6'), { gap: 0.09 }), ev.scan, 0.12); // face scan
fx.addMono(I.ting(m('A6'), { gap: 0.09 }), ev.unlock, 0.12); // unlocked
for (const t of ev.thumbs) fx.addMono(I.woodTick(700 + (t * 100) % 300), t, 0.22); // each photo appears
fx.addMono(I.noiseSweep(0.3, 500, 2500, { q: 1, pink: true }), ev.photo - 0.3, 0.2); // whoosh into the photo
fx.addMono(I.subBoom(2.0, 70, 38), ev.photo + 0.03, 0.5); fx.addMono(I.thwack(), ev.photo, 0.9);
fx.addMono(I.noiseSweep(0.4, 160, 220, { q: 6 }), ev.msg + 0.4, 0.3); // the phone buzzes after the message
fx.addMono(I.subBoom(2.0, 70, 38), ev.msg + 0.03, 0.5); fx.addMono(I.thwack(), ev.msg, 0.9);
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
