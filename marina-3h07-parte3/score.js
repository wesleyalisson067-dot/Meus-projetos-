// "Marina, 3h07" — PARTE 3 (15 s): o espelho. One timeline for sound AND picture.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock } = MU;
  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const clock = makeClock({ bpm: 60, offset: 0 });
  const { T, BEAT } = clock;
  const DURATION = 15;
  const STYLE = 'neon';

  const shot = {
    mirror: [0.3, 2.5], // A: she turns away, the reflection does not (hook)
    close: [2.5, 5.0], // B: close on the reflection: blink, smile, same phone
    door: [5.0, 8.8], // C: "Troca comigo." + the locked door
    ripple: [8.8, 11.0], // D: the glass ripples like water
    hand: [11.0, 15.0], // E: a hand comes out and grabs hers
  };
  const ev = {
    hook: 0.3,
    turn: 0.9, // she turns her head away
    blink: 2.7, // the reflection blinks out of time
    smile: 3.5, // ...and smiles, holding the same phone
    msg: 5.0, // "Troca comigo."
    rattle: [6.3, 6.6, 6.9, 7.2], // the door handle
    lock: 7.5,
    ripple: 8.8,
    twist: 11.0, // THE hit: the hand
    grab: 11.35,
    cta: 13.6,
  };
  const markers = {
    hook: { t: ev.hook, sync: 'av' },
    msg: { t: ev.msg, sync: 'av' },
    ripple: { t: ev.ripple, sync: 'av' },
    twist: { t: ev.twist, sync: 'av' },
    cta: { t: ev.cta, sync: 'av' },
  };
  const sub = (t, end, text, who) => ({ t, end, text, who });
  const subtitles = [
    sub(0.4, 2.4, 'Ela virou. O reflexo não.', 'n'),
    sub(2.7, 4.9, 'Piscou fora de hora. E sorriu.', 'n'),
    sub(5.7, 7.9, 'A porta estava trancada.', 'n'),
    sub(8.0, 10.8, 'O vidro começou a ondular.', 'n'),
    sub(11.3, 13.4, 'E uma mão saiu do espelho.', 'n'),
  ];
  const SCORE = { FPS, FORMAT, W, H, SAFE, DURATION, STYLE, clock, T, BEAT, m, shot, ev, markers, subtitles };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
