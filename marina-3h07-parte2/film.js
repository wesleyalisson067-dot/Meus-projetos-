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


  function marina(ctx, t, o) {
    Ch.toon(ctx, { style: { skin: '#C48A5E', hair: '#1C1311', shirt: '#7F8794' }, ...o });
  }

  // ---------- shot A: two identical phones ----------
  function phoneBody(ctx, t, cx, cy, pw, ph, lit, k) {
    ctx.save(); ctx.translate(cx, cy);
    glow(ctx, 0, 0, 760 * K, 0.42 * lit * flick(t, 8));
    G.rrect(ctx, -pw / 2, -ph / 2, pw, ph, 56 * K, { fill: '#0B0F1F', lw: 6, seed: 31 + k });
    G.rrect(ctx, -pw / 2 + 20 * K, -ph / 2 + 20 * K, pw - 40 * K, ph - 40 * K, 40 * K, { fill: '#12306E', lw: 0, seed: 32 + k });
    G.text(ctx, '03:07', 0, -120 * K, { size: 96 * K, color: '#EAF4FF', align: 'center', fam: 'Bungee', weight: 400 });
    // the same crack on both screens
    G.line(ctx, [[-pw * 0.18, ph * 0.5 - 30 * K], [-pw * 0.05, ph * 0.12], [pw * 0.08, ph * 0.02], [pw * 0.2, -ph * 0.14], [pw * 0.28, -ph * 0.2]], { color: 'rgba(255,255,255,0.8)', lw: 3, seed: 77 });
    G.line(ctx, [[pw * 0.08, ph * 0.02], [pw * 0.22, ph * 0.12], [pw * 0.3, ph * 0.2]], { color: 'rgba(255,255,255,0.6)', lw: 2, seed: 78 });
    // the same case sticker on both backs-of-the-eye: a small star on the bottom corner
    G.star(ctx, pw * 0.3, ph * 0.38, 22 * K, { fill: '#FF7AA8', seed: 90 });
    ctx.restore();
  }
  function phonesShot(ctx, t) {
    ctx.fillStyle = '#04040C'; ctx.fillRect(0, 0, W, H);
    const pw = 400 * K, ph = 760 * K, cy = H * 0.4;
    const slide = ease.outCubic(clamp((t - ev.slide) / 0.7));
    phoneBody(ctx, t, W * 0.28, cy, pw, ph, 1, 0); // hers
    phoneBody(ctx, t, lerp(W * 1.2, W * 0.67, slide), cy + lerp(260 * K, 0, slide), pw, ph, 1, 1); // the one from under the bed
    G.rrect(ctx, 0, cy + ph / 2 + 40 * K, W, H, 0, { fill: '#0A0A1C', lw: 0, seed: 40 });
  }

  // ---------- shot B: face scan, then one photo per night ----------
  function galleryShot(ctx, t) {
    ctx.fillStyle = '#04040C'; ctx.fillRect(0, 0, W, H);
    const cx = W * 0.5, cy = H * 0.42, pw = 640 * K, ph = 1120 * K;
    ctx.save(); ctx.translate(cx, cy);
    glow(ctx, 0, 0, 900 * K, 0.4 * flick(t, 8));
    G.rrect(ctx, -pw / 2, -ph / 2, pw, ph, 70 * K, { fill: '#0B0F1F', lw: 6, seed: 51 });
    G.rrect(ctx, -pw / 2 + 24 * K, -ph / 2 + 24 * K, pw - 48 * K, ph - 48 * K, 50 * K, { fill: '#10265A', lw: 0, seed: 52 });
    if (t < ev.unlock + 0.05) {
      // face scan: a face in a frame and a scan line
      const sy = lerp(-170, 170, clamp((t - ev.scan) / 0.7)) * K;
      ctx.strokeStyle = '#9FD0FF'; ctx.lineWidth = 6 * K; ctx.beginPath(); ctx.roundRect(-150 * K, -230 * K, 300 * K, 380 * K, 60 * K); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -70 * K, 90 * K, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-60 * K, -90 * K); ctx.lineTo(-60 * K, -80 * K); ctx.moveTo(60 * K, -90 * K); ctx.lineTo(60 * K, -80 * K); ctx.stroke();
      if (t >= ev.scan) { ctx.strokeStyle = '#7CFFB2'; ctx.beginPath(); ctx.moveTo(-170 * K, sy - 40 * K); ctx.lineTo(170 * K, sy - 40 * K); ctx.stroke(); }
      G.text(ctx, t < ev.scan ? 'Desbloqueie' : 'Reconhecendo...', 0, 300 * K, { size: 44 * K, color: '#EAF4FF', align: 'center', fam: 'Patrick Hand', weight: 400, boil: 0 });
    } else {
      G.text(ctx, 'Galeria', 0, -ph / 2 + 120 * K, { size: 60 * K, color: '#EAF4FF', align: 'center', fam: 'Patrick Hand', weight: 400, boil: 0 });
      const days = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
      ev.thumbs.forEach((tt, i) => {
        const k = ease.outBack(clamp((t - tt) / 0.22), 2);
        if (k <= 0) return;
        const col = i % 3, row = Math.floor(i / 3), tw = 170 * K, th = 200 * K;
        const x = (col - 1) * (tw + 20 * K), y = -ph / 2 + 230 * K + row * (th + 24 * K) + th / 2;
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        G.rrect(ctx, -tw / 2, -th / 2, tw, th, 18 * K, { fill: '#0A1030', lw: 3, seed: 60 + i });
        G.rrect(ctx, -tw / 2 + 16 * K, 4 * K, tw - 32 * K, 50 * K, 10 * K, { fill: '#27346F', lw: 2, seed: 70 + i }); // a bed
        G.ellipse(ctx, 0, -10 * K, 22 * K, 16 * K, { fill: '#C48A5E', lw: 2, seed: 80 + i }); // a sleeping head
        G.text(ctx, `${days[i]} 03:07`, 0, th / 2 - 18 * K, { size: 22 * K, color: '#9FC1FF', align: 'center', fam: 'Patrick Hand', weight: 400, boil: 0 });
        ctx.restore();
      });
    }
    ctx.restore();
  }

  // Marina seen from behind (hair cloud, hoodie, the glow of her phone)
  function marinaBack(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const INK = '#0B0B10';
    const disc = (cx, cy, r, f) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = f; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); };
    ctx.beginPath(); ctx.roundRect(-70, -210, 140, 250, 56); ctx.fillStyle = '#7F8794'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -214, 36, Math.PI, 0); ctx.fillStyle = '#6A7280'; ctx.fill(); ctx.stroke(); // hood
    for (const [cx, cy, r] of [[-70, -300, 40], [-30, -350, 44], [28, -352, 44], [72, -300, 40], [-86, -250, 30], [86, -250, 30], [0, -300, 60]]) disc(cx, cy, r, '#1C1311');
    ctx.restore();
  }

  // ---------- shot C: today's photo, taken from behind her ----------
  function photoShot(ctx, t) {
    ctx.fillStyle = '#04040C'; ctx.fillRect(0, 0, W, H);
    const z = lerp(1.0, 1.1, clamp((t - ev.photo) / 5));
    const cw = W * 0.76, ch = H * 0.5, cx = W * 0.47, cy = H * 0.4;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.03); ctx.scale(z, z);
    glow(ctx, 0, 0, 800 * K, 0.25);
    G.rrect(ctx, -cw / 2 - 26 * K, -ch / 2 - 26 * K, cw + 52 * K, ch + 100 * K, 10 * K, { fill: '#E9EEF8', lw: 4, seed: 91 }); // the print
    ctx.save(); ctx.beginPath(); ctx.rect(-cw / 2, -ch / 2, cw, ch); ctx.clip();
    ctx.fillStyle = '#0B1030'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.fillStyle = '#27346F'; ctx.fillRect(-cw / 2, ch * 0.14, cw, ch * 0.5); // bed
    ctx.fillStyle = '#10152F'; ctx.fillRect(-cw / 2, ch * 0.6, cw, ch * 0.4); // floor
    G.line(ctx, [[-cw / 2, -ch * 0.28], [cw / 2, -ch * 0.28]], { color: 'rgba(60,140,255,0.9)', lw: 7, seed: 92 }); // LED
    glow(ctx, 0, ch * 0.02, 380 * K, 0.5 * flick(t, 9)); // the glow of her phone
    marinaBack(ctx, 0, ch * 0.3, 0.8 * K * 1.15);
    ctx.restore();
    G.text(ctx, 'HOJE  03:07', cw / 2 - 10 * K, ch / 2 + 62 * K, { size: 54 * K, color: '#FF8A7A', align: 'right', fam: 'Patrick Hand', weight: 400, boil: 0 });
    ctx.restore();
  }

  // ---------- shot D: the new message ----------
  function msgShot(ctx, t) {
    room(ctx, t);
    const x = W * 0.5, y = BED_TOP + 20 * K;
    glow(ctx, x, y - 260 * K, 620 * K, 0.4 * flick(t, 9));
    marina(ctx, t, { x, y, s: 1.9 * K, gesture: 'phone', eyes: 'wide', brows: 'worried', mouth: t > ev.cta - 0.4 ? 'o' : 'flat', look: 0, lookY: 0.3, sweat: t > ev.msg + 0.6 ? 1 : 0 });
    const k = ease.outBack(clamp((t - ev.msg) / 0.3), 2.2);
    const cw = W * 0.8, chh = 330 * K, cx = S.SAFE.x + (S.SAFE.w - cw) / 2, cy = S.SAFE.y + 60 * K;
    ctx.save(); ctx.translate(cx + cw / 2, cy + chh / 2); ctx.scale(k, k); ctx.translate(-cx - cw / 2, -cy - chh / 2);
    G.rrect(ctx, cx, cy, cw, chh, 34 * K, { fill: '#3A1226', lw: 4, seed: 101 });
    G.text(ctx, 'Meu número', cx + 36 * K, cy + 76 * K, { size: 40 * K, color: '#FF9DB5', fam: 'Patrick Hand', weight: 400, boil: 0 });
    G.text(ctx, 'Agora você', cx + 36 * K, cy + 180 * K, { size: 72 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
    G.text(ctx, 'pode olhar.', cx + 36 * K, cy + 265 * K, { size: 72 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
    ctx.restore();
  }

  // end card
  function cta(ctx, t) {
    const k = t >= ev.cta ? 1 : 0; // hard cut on the marker
    if (k <= 0) return;
    ctx.fillStyle = `rgba(2,2,10,${0.72 * k})`; ctx.fillRect(0, 0, W, H);
    const y = S.SAFE.y + S.SAFE.h * 0.42;
    const sc = ease.outBack(clamp((t - ev.cta) / 0.3), 2.5);
    ctx.save(); ctx.translate(S.SAFE.x + S.SAFE.w / 2, y); ctx.scale(sc, sc);
    G.text(ctx, 'PARTE 3?', 0, 0, { size: 150 * K, color: '#FF4D6D', align: 'center', fam: 'Bungee', weight: 400 });
    ctx.restore();
    const a = clamp((t - ev.cta - 0.4) / 0.4);
    G.text(ctx, 'segue e comenta "parte 3"', S.SAFE.x + S.SAFE.w / 2, y + 130 * K, { size: 54 * K, color: '#EAF4FF', align: 'center', fam: 'Patrick Hand', weight: 400, alpha: a });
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
      if (t < shot.phones[0]) return;
      if (inShot(t, shot.phones)) phonesShot(ctx, t);
      else if (inShot(t, shot.gallery)) galleryShot(ctx, t);
      else if (inShot(t, shot.photo)) photoShot(ctx, t);
      else msgShot(ctx, t);
      if (t >= ev.photo && t < ev.photo + 0.18) { ctx.fillStyle = `rgba(230,240,255,${0.75 * (1 - (t - ev.photo) / 0.18)})`; ctx.fillRect(0, 0, W, H); } // camera flash
      cta(ctx, t);
      captions(ctx, t);
    },
    post: { vignette: 0.5, grain: 0.05, bloom: 0.25 },
    fadeOut: 0.35,
  });
})();
