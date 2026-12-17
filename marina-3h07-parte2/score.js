// "Marina, 3h07" — PARTE 2 (15 s): o outro celular. One timeline for sound AND picture.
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
    phones: [0.25, 2.0], // A: two identical phones side by side (hook)
    gallery: [2.0, 6.0], // B: it unlocks with her face; one photo per night
    photo: [6.0, 11.0], // C: today's photo, taken from behind her
    msg: [11.0, 15.0], // D: the new message
  };
  const ev = {
    slide: 0.3, // the hidden phone slides into frame
    scan: 2.15, // face scan beep
    unlock: 2.9,
    thumbs: [3.0, 3.3, 3.6, 3.9, 4.2, 4.5, 4.8], // one photo per night
    photo: 6.0, // THE hit: today's photo
    msg: 11.0, // the twist: "Agora você pode olhar."
    cta: 13.6,
  };
  const markers = {
    hook: { t: ev.slide, sync: 'av' },
    photo: { t: ev.photo, sync: 'av' },
    msg: { t: ev.msg, sync: 'av' },
    cta: { t: ev.cta, sync: 'av' },
  };
  const sub = (t, end, text, who) => ({ t, end, text, who });
  const subtitles = [
    sub(0.4, 1.95, 'O outro celular era idêntico ao dela.', 'n'),
    sub(2.3, 5.9, 'Uma foto por noite. Sempre às 3h07.', 'n'),
    sub(6.3, 8.6, 'A última era de hoje.', 'n'),
    sub(8.9, 10.9, 'Tirada de trás dela.', 'n'),
  ];
  const SCORE = { FPS, FORMAT, W, H, SAFE, DURATION, STYLE, clock, T, BEAT, m, shot, ev, markers, subtitles };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
