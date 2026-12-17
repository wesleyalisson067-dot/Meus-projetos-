// THE FILM — Marina, 3h07. Pure function of t; every cue comes from score.js (shared with song.js).
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { ev, shot } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H;
  const K = W / 1080;

  const MARINA = {
    skin: Ch.SKIN_TONES ? Ch.SKIN_TONES[3] : '#B9835F', hair: '#1B1210', hairStyle: 'curly', outfit: 'hoodie', shirt: '#7D8590',
    bottoms: 'pants', shorts: '#2B3140', sleeves: 'long', build: 'regular', shoes: '#DDE3EA', freckles: true,
  };
  globalThis.CAST = { marina: MARINA };

  const inShot = (t, s) => t >= s[0] && t < s[1];
  const flick = (t, k) => 0.9 + 0.1 * U.noise1(t * k, 5);
  // cold phone-light on a face
  function glow(ctx, x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(150,200,255,${a})`); g.addColorStop(1, 'rgba(150,200,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }

  // ---------- the room (bedroom, blue LED strip) ----------
  const BED_TOP = Math.round(H * 0.54);
  function room(ctx, t, o = {}) {
    G.bg(ctx, '#07071A');
    // wall + LED strip
    ctx.fillStyle = '#0B1030'; ctx.fillRect(0, 0, W, BED_TOP + 40);
    const led = o.ledPulse ? 0.65 + 0.35 * U.noise1(t * 6, 2) : 1;
    ctx.save(); ctx.shadowColor = '#2F7BFF'; ctx.shadowBlur = 40;
    G.line(ctx, [[0, H * 0.17], [W, H * 0.17]], { color: `rgba(60,140,255,${led})`, lw: 10, seed: 3 }); ctx.restore();
    // posters (dark rectangles) so the wall is not empty
    G.rrect(ctx, W * 0.08, H * 0.22, 190 * K, 250 * K, 8, { fill: '#171D44', lw: 3, seed: 11 });
    G.rrect(ctx, W * 0.66, H * 0.25, 230 * K, 170 * K, 8, { fill: '#1A1440', lw: 3, seed: 12 });
    // floor
    G.poly(ctx, [[0, BED_TOP + 330 * K], [W, BED_TOP + 330 * K], [W, H], [0, H]], { fill: '#0A0A1C', lw: 4, seed: 4 });
    // bed: mattress, then the dark gap beneath it
    G.rrect(ctx, -60, BED_TOP, W + 120, 250 * K, 26, { fill: '#27346F', lw: 5, seed: 5 });
    G.rrect(ctx, -60, BED_TOP + 250 * K, W + 120, 80 * K, 10, { fill: '#10152F', lw: 4, seed: 6 }); // bed frame
    G.rrect(ctx, W * 0.34, BED_TOP + 255 * K, W * 0.5, 70 * K, 6, { fill: '#03030C', lw: 0, seed: 7 }); // the gap under the bed
    // clutter on the floor
    G.ellipse(ctx, W * 0.14, BED_TOP + 400 * K, 90 * K, 22 * K, { fill: '#171B3D', lw: 3, seed: 8 });
  }

  // the hidden phone, under the bed
  function hiddenPhone(ctx, t) {
    if (t < ev.twist) return;
    const k = clamp((t - ev.twist) / 0.25);
    const ringT = [...ev.ring].reverse().find((r) => r <= t);
    const buzz = ringT !== undefined ? Math.exp(-(t - ringT) * 5) : 0;
    const x = W * 0.59, y = BED_TOP + 262 * K, pw = 120 * K, ph = 92 * K;
    ctx.save();
    ctx.translate(x + U.noise1(t * 50, 3) * 5 * buzz, y);
    glow(ctx, 0, 0, 420 * K * (0.6 + 0.5 * k), 0.55 * k * (0.7 + 0.3 * buzz));
    G.rrect(ctx, -pw / 2, -ph / 2, pw, ph, 6, { fill: `rgba(210,235,255,${k})`, lw: 3, seed: 21 });
    if (k > 0.5) G.text(ctx, 'Meu número', 0, 6 * K, { size: 24 * K, color: '#06102A', align: 'center', boil: 0, fam: 'Patrick Hand', weight: 400 });
    ctx.restore();
    // rings pulsing out of the gap
    for (const r of ev.ring) {
      const a = (t - r) / 0.9;
      if (a < 0 || a > 1) continue;
      ctx.save(); ctx.globalAlpha = (1 - a) * 0.6; ctx.strokeStyle = '#9FD0FF'; ctx.lineWidth = 4 * K;
      ctx.beginPath(); ctx.ellipse(x, y, 60 * K + a * 260 * K, 30 * K + a * 110 * K, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }

  // ---------- shot A: the phone lights up (hook) ----------
  function phoneShot(ctx, t) {
    ctx.fillStyle = '#04040C'; ctx.fillRect(0, 0, W, H);
    const buzz = ev.buzz.reduce((a, b) => Math.max(a, t >= b ? Math.exp(-(t - b) * 6) : 0), 0);
    const cx = W * 0.5, cy = H * 0.42, pw = 620 * K, ph = 1080 * K;
    const lit = clamp((t - 0.3) / 0.12); // screen turns on with the first buzz
    ctx.save(); ctx.translate(cx + U.noise1(t * 60, 1) * 16 * buzz, cy + U.noise1(t * 60, 2) * 10 * buzz);
    glow(ctx, 0, 0, 900 * K, 0.5 * lit * flick(t, 8));
    G.rrect(ctx, -pw / 2, -ph / 2, pw, ph, 70 * K, { fill: '#0B0F1F', lw: 6, seed: 31 });
    ctx.save(); ctx.globalAlpha = lit;
    G.rrect(ctx, -pw / 2 + 24 * K, -ph / 2 + 24 * K, pw - 48 * K, ph - 48 * K, 50 * K, { fill: '#10265A', lw: 0, seed: 32 });
    G.text(ctx, '03:07', 0, -190 * K, { size: 210 * K, color: '#EAF4FF', align: 'center', fam: 'Bungee', weight: 400 });
    G.text(ctx, 'quarta-feira', 0, -90 * K, { size: 48 * K, color: '#A9C6F5', align: 'center', fam: 'Patrick Hand', weight: 400 });
    const pop = ease.outBack(clamp((t - 0.75) / 0.25), 2);
    G.rrect(ctx, -pw / 2 + 56 * K, 120 * K, pw - 112 * K, 150 * K * pop, 30 * K, { fill: '#1E3A80', lw: 3, seed: 33 });
    if (pop > 0.8) { G.text(ctx, '1 nova mensagem', -pw / 2 + 96 * K, 205 * K, { size: 44 * K, color: '#EAF4FF', fam: 'Patrick Hand', weight: 400, boil: 0 }); }
    ctx.restore(); ctx.restore();
  }

  // ---------- Marina ----------
  function marina(ctx, t, o) {
    Ch.toon(ctx, { style: { skin: '#C48A5E', hair: '#1C1311', shirt: '#7F8794' }, ...o });
  }

  // shot B: Marina in the room, reading the message
  function roomShot(ctx, t) {
    room(ctx, t);
    const reach = ease.outCubic(clamp((t - ev.rustle) / 0.6));
    const x = W * 0.27, y = BED_TOP + 20 * K;
    glow(ctx, x + 120 * K, y - 330 * K, 560 * K, 0.35 * flick(t, 9));
    marina(ctx, t, { x, y, s: 1.9 * K, gesture: 'phone', eyes: 'normal', brows: 'neutral', mouth: 'flat', look: 0.2, lookY: 0.4, headRot: 0.04 * Math.sin(t * 1.5) + (t > ev.msg ? 0.0 : 0) });
    // the message, as a big readable card
    const k = ease.outBack(clamp((t - ev.msg) / 0.3), 2.2);
    if (k > 0) {
      const cw = W * 0.43, ch = 330 * K, cx = W * 0.48, cy = S.SAFE.y + 90 * K;
      ctx.save(); ctx.translate(cx + cw / 2, cy + ch / 2); ctx.scale(k, k); ctx.translate(-cx - cw / 2, -cy - ch / 2);
      G.rrect(ctx, cx, cy, cw, ch, 34 * K, { fill: '#1B2F6B', lw: 4, seed: 41 });
      G.text(ctx, 'Meu número', cx + 30 * K, cy + 70 * K, { size: 38 * K, color: '#8FC1FF', fam: 'Patrick Hand', weight: 400, boil: 0 });
      G.text(ctx, 'Não olha', cx + 30 * K, cy + 170 * K, { size: 62 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
      G.text(ctx, 'pra trás.', cx + 30 * K, cy + 250 * K, { size: 62 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
      ctx.restore();
    }
  }

  // shot C and E: close on Marina's face
  function faceShot(ctx, t, scare) {
    ctx.fillStyle = '#05050F'; ctx.fillRect(0, 0, W, H);
    const room_ = scare ? 0.25 : 0.55;
    G.rrect(ctx, 0, 0, W, H * room_, 0, { fill: '#0B1030', lw: 0, seed: 51 });
    const z = scare ? lerp(3.7, 4.3, clamp((t - ev.scare) / 3)) : lerp(3.2, 3.7, clamp((t - shot.face[0]) / 3));
    const shake = scare ? U.noise1(t * 30, 6) * 4 : 0;
    const talk = scare ? clamp((t - ev.ask) / 0.15) * (t < ev.ask + 1.0 ? 1 : 0) : (t > 5.3 && t < 6.6 ? 1 : 0);
    const mouth = talk ? (Math.sin(t * 18) > 0 ? 'o' : 'flat') : (scare ? 'o' : 'flat');
    marina(ctx, t, {
      x: W * 0.5 + shake, y: H * 0.5 + 790 * K * (z / 3.4), s: z * K,
      eyes: 'wide', brows: 'worried', mouth, look: scare ? 0 : lerp(0, -0.5, clamp((t - 7.0) / 0.8)), lookY: 0, sweat: scare ? 1 : 0, blush: 0,
      handL: undefined,
    });
    glow(ctx, W * 0.5, H * 0.78, 900 * K, scare ? 0.12 : 0.3 * flick(t, 9));
  }

  // shot D: she looks back; the glow under the bed
  function underShot(ctx, t) {
    room(ctx, t, { ledPulse: t > ev.twist });
    const x = W * 0.27, y = BED_TOP + 20 * K;
    const turn = ease.inOutQuad(clamp((t - ev.turn) / 0.5));
    marina(ctx, t, { x, y, s: 1.9 * K, eyes: t > ev.twist ? 'wide' : 'normal', brows: t > ev.twist ? 'worried' : 'neutral', mouth: t > ev.twist ? 'o' : 'flat', look: lerp(0.3, 1, turn), lookY: lerp(0, 0.4, turn), headRot: -0.12 * turn, gesture: undefined });
    hiddenPhone(ctx, t);
    if (t >= ev.twist) { const f = Math.exp(-(t - ev.twist) * 10) * 0.7; if (f > 0.01) { ctx.fillStyle = `rgba(200,225,255,${f})`; ctx.fillRect(0, 0, W, H); } }
  }

  // end card
  function cta(ctx, t) {
    const k = t >= ev.cta ? 1 : 0; // hard cut on the marker
    if (k <= 0) return;
    ctx.fillStyle = `rgba(2,2,10,${0.72 * k})`; ctx.fillRect(0, 0, W, H);
    const y = S.SAFE.y + S.SAFE.h * 0.42;
    const sc = ease.outBack(clamp((t - ev.cta) / 0.3), 2.5);
    ctx.save(); ctx.translate(S.SAFE.x + S.SAFE.w / 2, y); ctx.scale(sc, sc);
    G.text(ctx, 'PARTE 2?', 0, 0, { size: 150 * K, color: '#FF4D6D', align: 'center', fam: 'Bungee', weight: 400 });
    ctx.restore();
    const a = clamp((t - ev.cta - 0.4) / 0.4);
    G.text(ctx, 'segue e comenta "parte 2"', S.SAFE.x + S.SAFE.w / 2, y + 130 * K, { size: 54 * K, color: '#EAF4FF', align: 'center', fam: 'Patrick Hand', weight: 400, alpha: a });
  }

  function captions(ctx, t) {
    const y = Math.round(H * 0.755);
    const common = { style: 'pop', size: Math.round(46 * K), y, x: S.SAFE.x + (S.SAFE.w) / 2, maxW: S.SAFE.w * 0.9 };
    Subs.draw(ctx, t, S.subtitles.filter((s) => s.who === 'n'), { ...common, color: '#FFFFFF', highlight: '#9FD0FF' });
    Subs.draw(ctx, t, S.subtitles.filter((s) => s.who === 'm'), { ...common, color: '#FFE27A', highlight: '#FFFFFF' });
  }

  Studio.film({
    draw(ctx, t) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      if (t < shot.phone[0]) return; // a beat of black before the hook
      if (inShot(t, shot.phone)) phoneShot(ctx, t);
      else if (inShot(t, shot.room)) roomShot(ctx, t);
      else if (inShot(t, shot.face)) faceShot(ctx, t, false);
      else if (inShot(t, shot.under)) underShot(ctx, t);
      else faceShot(ctx, t, true);
      cta(ctx, t);
      captions(ctx, t);
    },
    post: { vignette: 0.5, grain: 0.05, bloom: 0.25 },
    fadeOut: 0.35,
  });
})();
