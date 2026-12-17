// THE FILM — Marina, 3h07, parte 3: o espelho. Pure function of t; every cue comes from score.js (shared with song.js).
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { ev, shot } = S;
  const { clamp, lerp, ease } = U;
  const W = G.W, H = G.H;
  const K = W / 1080;
  const inShot = (t, s) => t >= s[0] && t < s[1];
  const flick = (t, k) => 0.9 + 0.1 * U.noise1(t * k, 5);
  const STYLE = { skin: '#C48A5E', hair: '#1C1311', shirt: '#7F8794' };
  const marina = (ctx, o) => Ch.toon(ctx, { style: STYLE, ...o });

  function glow(ctx, x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(150,200,255,${a})`); g.addColorStop(1, 'rgba(150,200,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }

  // ---------- layout ----------
  const FLOOR = Math.round(H * 0.68);
  const SC = 1.45 * K; // both Marinas are drawn at this scale (toon draws at s*0.75)
  const HIPS = FLOOR - 229 * 0.75 * SC; // hips y for a figure standing on the floor
  const MIR = { x: W * 0.5, w: W * 0.38, top: H * 0.2 };
  MIR.h = FLOOR - MIR.top; MIR.cx = MIR.x + MIR.w / 2; MIR.cy = MIR.top + MIR.h / 2;
  const REAL_X = W * 0.24;

  function wall(ctx) {
    G.bg(ctx, '#07071A');
    ctx.fillStyle = '#07071A'; ctx.fillRect(-W, -H, 3 * W, 3 * H);
    ctx.fillStyle = '#0B1030'; ctx.fillRect(-W, -H, 3 * W, FLOOR + H);
    ctx.save(); ctx.shadowColor = '#2F7BFF'; ctx.shadowBlur = 40;
    G.line(ctx, [[-W, H * 0.13], [2 * W, H * 0.13]], { color: 'rgba(60,140,255,1)', lw: 10, seed: 3 }); ctx.restore();
    G.poly(ctx, [[-W, FLOOR], [2 * W, FLOOR], [2 * W, 2 * H], [-W, 2 * H]], { fill: '#0A0A1C', lw: 4, seed: 4 });
  }

  // what is inside the glass: Marina's reflection
  function reflectionScene(ctx, t, o = {}) {
    ctx.fillStyle = '#0E1B4A'; ctx.fillRect(MIR.x, MIR.top, MIR.w, MIR.h);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.moveTo(MIR.x + MIR.w * 0.1, MIR.top); ctx.lineTo(MIR.x + MIR.w * 0.3, MIR.top); ctx.lineTo(MIR.x + MIR.w * 0.05, MIR.top + MIR.h); ctx.lineTo(MIR.x - MIR.w * 0.15, MIR.top + MIR.h); ctx.fill(); ctx.restore();
    const blink = t >= ev.blink && t < ev.blink + 0.25;
    const smile = t >= ev.smile;
    marina(ctx, {
      x: MIR.cx, y: HIPS, s: SC, eyes: blink ? 'closed' : 'normal', brows: smile ? 'determined' : 'neutral', mouth: smile ? 'smile' : 'flat',
      look: 0, lookY: 0, gesture: t >= ev.smile + 0.1 ? 'phone' : undefined,
    });
    if (smile) glow(ctx, MIR.cx, HIPS - 140 * SC * 0.75, 260 * K, 0.35);
  }

  function mirrorFrame(ctx, t, amp = 0) {
    G.rrect(ctx, MIR.x - 22 * K, MIR.top - 22 * K, MIR.w + 44 * K, MIR.h + 44 * K, 24 * K, { fill: '#1B2158', lw: 6, seed: 21 });
    ctx.save(); ctx.beginPath(); ctx.rect(MIR.x, MIR.top, MIR.w, MIR.h); ctx.clip();
    if (amp <= 0) reflectionScene(ctx, t);
    else { // the glass ripples like water: the reflection is drawn in wobbling strips
      const bands = 36, bh = MIR.h / bands;
      for (let i = 0; i < bands; i++) {
        ctx.save(); ctx.beginPath(); ctx.rect(MIR.x, MIR.top + i * bh, MIR.w, bh + 1); ctx.clip();
        ctx.translate(amp * Math.sin(t * 9 + i * 0.55), 0);
        reflectionScene(ctx, t); ctx.restore();
      }
      // rings spreading from the middle
      ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 4 * K;
      for (let k = 0; k < 4; k++) {
        const p = ((t * 0.9 + k * 0.25) % 1);
        ctx.globalAlpha = (1 - p) * 0.8; ctx.beginPath(); ctx.ellipse(MIR.cx, MIR.cy, 40 * K + p * 330 * K, 60 * K + p * 480 * K, 0, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    G.rrect(ctx, MIR.x, MIR.top, MIR.w, MIR.h, 6 * K, { fill: null, lw: 4, seed: 22 });
  }

  function realMarina(ctx, t, o = {}) {
    const e = ease.inOutCubic(clamp((t - ev.turn) / 0.4));
    marina(ctx, { x: REAL_X, y: HIPS, s: SC, eyes: 'normal', brows: e > 0.5 ? 'worried' : 'neutral', mouth: 'flat', look: lerp(1, -1, e), lookY: 0, headRot: lerp(0, -0.3, e), ...o });
  }

  // ---------- A: she turns away, the reflection does not ----------
  function mirrorShot(ctx, t) {
    wall(ctx);
    mirrorFrame(ctx, t);
    realMarina(ctx, t);
  }
  // ---------- B: close on the reflection ----------
  function closeShot(ctx, t) {
    const z = lerp(1.35, 1.45, clamp((t - shot.close[0]) / 2.5));
    ctx.save(); ctx.translate(W * 0.5, H * 0.38); ctx.scale(z, z); ctx.translate(-MIR.cx, -MIR.cy);
    wall(ctx); mirrorFrame(ctx, t);
    ctx.restore();
  }
  // ---------- C: "Troca comigo." and the locked door ----------
  function doorShot(ctx, t) {
    wall(ctx);
    const dx = W * 0.62, dw = W * 0.26, dtop = H * 0.34;
    const rat = ev.rattle.some((r) => t >= r && t < r + 0.18);
    ctx.save(); ctx.translate(rat ? 4 * K * Math.sin(t * 90) : 0, 0);
    G.rrect(ctx, dx, dtop, dw, FLOOR - dtop, 8 * K, { fill: '#161B45', lw: 6, seed: 31 });
    G.rrect(ctx, dx + 24 * K, dtop + 40 * K, dw - 48 * K, (FLOOR - dtop) * 0.38, 6 * K, { fill: '#10153A', lw: 3, seed: 32 });
    const hx = dx + 36 * K, hy = dtop + (FLOOR - dtop) * 0.55;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(rat ? 0.35 : 0);
    G.rrect(ctx, -12 * K, -8 * K, 84 * K, 16 * K, 8 * K, { fill: '#C9CFE0', lw: 3, seed: 33 }); ctx.restore();
    if (t >= ev.lock) { // padlock
      const lx = dx + dw / 2, ly = hy + 120 * K;
      ctx.strokeStyle = '#0B0B10'; ctx.lineWidth = 16 * K; ctx.beginPath(); ctx.arc(lx, ly - 30 * K, 34 * K, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = '#FFC857'; ctx.lineWidth = 9 * K; ctx.beginPath(); ctx.arc(lx, ly - 30 * K, 34 * K, Math.PI, 0); ctx.stroke();
      G.rrect(ctx, lx - 52 * K, ly - 30 * K, 104 * K, 84 * K, 14 * K, { fill: '#FFC857', lw: 5, seed: 34 });
    }
    ctx.restore();
    const scared = t > ev.msg + 0.6;
    glow(ctx, W * 0.28, HIPS - 250 * K, 520 * K, 0.35 * flick(t, 9));
    marina(ctx, { x: W * 0.28, y: FLOOR - 229 * 0.75 * 1.2 * K, s: 1.2 * K, gesture: t < ev.rattle[0] ? 'phone' : undefined, eyes: 'wide', brows: 'worried', mouth: scared ? 'o' : 'flat', look: 0.6, lookY: 0.3, sweat: scared ? 1 : 0 });
    // the message
    const k = ease.outBack(clamp((t - ev.msg) / 0.3), 2.2);
    const cw = W * 0.8, chh = 330 * K, cx = S.SAFE.x + (S.SAFE.w - cw) / 2, cy = S.SAFE.y + 60 * K;
    ctx.save(); ctx.translate(cx + cw / 2, cy + chh / 2); ctx.scale(k, k); ctx.translate(-cx - cw / 2, -cy - chh / 2);
    G.rrect(ctx, cx, cy, cw, chh, 34 * K, { fill: '#3A1226', lw: 4, seed: 101 });
    G.text(ctx, 'Meu número', cx + 36 * K, cy + 76 * K, { size: 40 * K, color: '#FF9DB5', fam: 'Patrick Hand', weight: 400, boil: 0 });
    G.text(ctx, 'Troca', cx + 36 * K, cy + 180 * K, { size: 72 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
    G.text(ctx, 'comigo.', cx + 36 * K, cy + 265 * K, { size: 72 * K, color: '#FFFFFF', fam: 'Patrick Hand', weight: 400, boil: 0 });
    ctx.restore();
  }
  // ---------- D: the glass ripples ----------
  function rippleShot(ctx, t) {
    const z = lerp(1.3, 1.45, clamp((t - ev.ripple) / 2.2));
    ctx.save(); ctx.translate(W * 0.5, H * 0.38); ctx.scale(z, z); ctx.translate(-MIR.cx, -MIR.cy);
    wall(ctx); mirrorFrame(ctx, t, 12 * K * clamp((t - ev.ripple) / 0.5));
    ctx.restore();
  }
  // ---------- E: a hand comes out and grabs hers ----------
  function handShot(ctx, t) {
    wall(ctx);
    const m = { x: W * 0.05, top: MIR.top, w: W * 0.4, h: MIR.h };
    // mirror (re-laid on the left) with the smiling reflection
    ctx.save(); ctx.translate(m.x - MIR.x, 0);
    mirrorFrame(ctx, t, 8 * K); ctx.restore();
    const my = HIPS, mx = W * 0.74, sc = SC * 0.75;
    const e = ease.outCubic(clamp((t - ev.twist) / (ev.grab - ev.twist)));
    const hx = mx - 76 * sc, hy = my - 26 * sc; // her hand
    const sx = m.x + m.w * 0.55, sy = hy; // the glass surface
    const tipx = lerp(sx, hx, e);
    marina(ctx, { x: mx, y: my, s: SC, eyes: 'wide', brows: 'worried', mouth: 'o', look: -1, lookY: 0, sweat: 1, headRot: 0.1 });
    // the arm: pale, thin, stick-like, outlined like everything else
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, c] of [[34 * K, '#0B0B10'], [22 * K, '#D9C9BD']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sx, sy + 6 * K); ctx.quadraticCurveTo((sx + tipx) / 2, sy - 36 * K * (1 - e) + 6 * K, tipx, hy); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(tipx, hy, 24 * K, 0, 7); ctx.fillStyle = '#D9C9BD'; ctx.fill(); ctx.lineWidth = 6 * K; ctx.strokeStyle = '#0B0B10'; ctx.stroke();
    if (e >= 1) { // grabbed: squeeze marks
      ctx.strokeStyle = '#EAF4FF'; ctx.lineWidth = 5 * K;
      for (const a of [-0.9, -0.3, 0.3]) { ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * 44 * K, hy - 40 * K + Math.sin(a) * 30 * K); ctx.lineTo(hx + Math.cos(a) * 70 * K, hy - 40 * K + Math.sin(a) * 52 * K); ctx.stroke(); }
    }
  }

  function cta(ctx, t) {
    if (t < ev.cta) return;
    ctx.fillStyle = 'rgba(2,2,10,0.72)'; ctx.fillRect(0, 0, W, H);
    const y = S.SAFE.y + S.SAFE.h * 0.42;
    const sc = ease.outBack(clamp((t - ev.cta) / 0.3), 2.5);
    ctx.save(); ctx.translate(S.SAFE.x + S.SAFE.w / 2, y); ctx.scale(sc, sc);
    G.text(ctx, 'PARTE 4?', 0, 0, { size: 150 * K, color: '#FF4D6D', align: 'center', fam: 'Bungee', weight: 400 });
    ctx.restore();
    G.text(ctx, 'segue e comenta "parte 4"', S.SAFE.x + S.SAFE.w / 2, y + 130 * K, { size: 54 * K, color: '#EAF4FF', align: 'center', fam: 'Patrick Hand', weight: 400, alpha: clamp((t - ev.cta - 0.4) / 0.4) });
  }

  function captions(ctx, t) {
    const y = Math.round(H * 0.755);
    const common = { style: 'pop', size: Math.round(46 * K), y, x: S.SAFE.x + S.SAFE.w / 2, maxW: S.SAFE.w * 0.9 };
    Subs.draw(ctx, t, S.subtitles.filter((s) => s.who === 'n'), { ...common, color: '#FFFFFF', highlight: '#9FD0FF' });
  }

  Studio.film({
    draw(ctx, t) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      if (t < shot.mirror[0]) return;
      if (inShot(t, shot.mirror)) mirrorShot(ctx, t);
      else if (inShot(t, shot.close)) closeShot(ctx, t);
      else if (inShot(t, shot.door)) doorShot(ctx, t);
      else if (inShot(t, shot.ripple)) rippleShot(ctx, t);
      else handShot(ctx, t);
      cta(ctx, t);
      captions(ctx, t);
    },
    post: { vignette: 0.5, grain: 0.05, bloom: 0.25 },
    fadeOut: 0.35,
  });
})();
