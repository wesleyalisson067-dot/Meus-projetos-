// THE SCORE — "Marina, 3h07": 15 s vertical horror teaser. One timeline for sound AND picture.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 60, offset: 0 }); // 1 beat = 1 s: times below are plain seconds
  const { T, BEAT } = clock;
  const DURATION = 15;
  const STYLE = 'neon';

  // ---------- shots (hard cuts) ----------
  const shot = {
    phone: [0.25, 2.0], // A: close on the phone lighting up in the dark (hook)
    room: [2.0, 5.0], // B: Marina reads the message
    face: [5.0, 8.0], // C: close on her face
    under: [8.0, 12.0], // D: she looks back, the glow under the bed (twist)
    scare: [12.0, 15.0], // E: she turns to the camera, "parte 2"
  };

  // ---------- the events, read by song.js AND film.js ----------
  const ev = {
    buzz: [0.3, 0.8, 1.3], // the phone vibrates (hook)
    rustle: 2.35, // she moves in the bed
    tap: 3.05, // her thumb on the screen
    msg: 3.1, // the message card pops in
    step: 6.0, // a floor creak
    breathIn: 5.4, // a held breath
    turn: 8.35, // she turns her head back
    twist: 9.0, // the glow under the bed: THE hit
    ring: [9.3, 10.15, 11.0, 11.85], // the hidden phone rings
    scare: 12.0, // cut to her scared face
    ask: 12.3, // "Isso... é meu?"
    cta: 13.6, // PARTE 2? card
    end: 14.0,
  };

  const markers = {
    hook: { t: ev.buzz[0], sync: 'av' },
    msg: ev.msg,
    twist: { t: ev.twist, sync: 'av' },
    scare: { t: ev.scare, sync: 'av' },
    cta: { t: ev.cta, sync: 'av' },
  };

  // Captions, word by word (no narration in this version: the narrator's lines are shown as text).
  // who: 'n' = narrador (branco), 'm' = Marina (amarelo)
  const sub = (t, end, text, who) => ({ t, end, text, who });
  const subtitles = [
    sub(0.35, 4.2, 'Às 3h07, a Marina recebeu uma mensagem.', 'n'),
    sub(4.25, 5.65, 'Do próprio número.', 'n'),
    sub(5.75, 7.0, 'Quem tá aí?', 'm'),
    sub(8.3, 11.8, 'O celular tocava... debaixo da cama.', 'n'),
    sub(12.3, 13.5, 'Isso... é meu?', 'm'),
  ];

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, STYLE, clock, T, BEAT, m, shot, ev, markers, subtitles };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
