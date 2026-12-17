// Ch.toon — flat 2D webcomic-style character (round head, thick black outline, capsule body, stick limbs).
// Origin = hips (sitting on the bed edge). Same acting options as Ch.person: eyes, brows, mouth, look, lookY, headRot, sweat, gesture.
(function () {
  const Ch = globalThis.Ch;
  const INK = '#0B0B10';
  const outline = (ctx, lw) => { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
  const circle = (ctx, x, y, r, fill, lw = 7) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (lw) outline(ctx, lw); };
  const stick = (ctx, pts, lw = 9) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

  Ch.toon = function (ctx, o = {}) {
    const st = { skin: '#C48A5E', hair: '#1C1311', shirt: '#7F8794', pants: '#2C3243', shoes: '#E3E8EF', ...(o.style || {}) };
    const s = (o.s || 1) * 0.75;
    const { eyes = 'normal', brows = 'neutral', mouth = 'flat', look = 0, lookY = 0, headRot = 0, sweat = 0, gesture } = o;
    ctx.save();
    ctx.translate(o.x || 0, o.y || 0); ctx.scale(s, s);
    // legs (thin sticks, hanging off the bed) + shoes
    for (const sx of [-1, 1]) {
      stick(ctx, [[sx * 24, -4], [sx * 28, 100], [sx * 30, 205]], 12);
      ctx.beginPath(); ctx.ellipse(sx * 38, 214, 30, 15, 0, 0, Math.PI * 2); ctx.fillStyle = st.shoes; ctx.fill(); outline(ctx, 6);
    }
    // body: a capsule, with a hoodie pocket and drawstrings
    ctx.beginPath(); ctx.roundRect(-58, -236, 116, 246, 52); ctx.fillStyle = st.shirt; ctx.fill(); outline(ctx, 7);
    ctx.beginPath(); ctx.roundRect(-34, -88, 68, 40, 14); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 5; ctx.stroke();
    stick(ctx, [[-14, -226], [-14, -160]], 5); stick(ctx, [[14, -226], [14, -160]], 5);
    // arms: thin sticks with round hands
    const phone = gesture === 'phone';
    const hands = phone ? [[-26, -112], [26, -124]] : [[-76, -26], [76, -26]];
    [[-1, hands[0]], [1, hands[1]]].forEach(([sx, h]) => {
      stick(ctx, [[sx * 58, -206], [sx * 70, (-206 + h[1]) / 2 + 20], h], 9);
      circle(ctx, h[0], h[1], 13, st.skin, 6);
    });
    if (phone) { // the lit phone in her hands
      ctx.save(); ctx.translate(0, -140); ctx.beginPath(); ctx.roundRect(-18, -34, 36, 66, 7); ctx.fillStyle = '#CFE6FF'; ctx.fill(); outline(ctx, 5); ctx.restore();
      circle(ctx, -22, -108, 13, st.skin, 6); circle(ctx, 22, -112, 13, st.skin, 6);
    }
    // head (turns a little with headRot, around the neck)
    ctx.save(); ctx.translate(0, -238); ctx.rotate(headRot);
    const hc = [0, -84], R = 86;
    // curls behind the head: a cloud of circles
    const curls = [[-86, -96, 34], [-70, -150, 36], [-30, -176, 38], [18, -178, 38], [62, -152, 36], [86, -98, 34], [-96, -46, 26], [96, -46, 26], [0, -168, 34]];
    for (const [cx, cy, cr] of curls) circle(ctx, cx, cy, cr, st.hair, 7);
    circle(ctx, hc[0], hc[1], R, st.skin, 8); // the face
    // hairline: the hair comes down over the top of the forehead
    ctx.save(); ctx.beginPath(); ctx.arc(hc[0], hc[1], R - 3, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-100, hc[1] - 100); ctx.lineTo(100, hc[1] - 100); ctx.lineTo(100, hc[1] - 40);
    ctx.quadraticCurveTo(40, hc[1] - 62, 0, hc[1] - 48); ctx.quadraticCurveTo(-40, hc[1] - 62, -100, hc[1] - 40); ctx.closePath(); ctx.fillStyle = st.hair; ctx.fill(); ctx.restore();
    circle(ctx, hc[0], hc[1], R, null, 8);
    // eyes
    const ex = 30, ey = hc[1] + 6;
    for (const sx of [-1, 1]) {
      const x = sx * ex, px = x + look * 8, py = ey + lookY * 6;
      if (eyes === 'wide') { circle(ctx, x, ey, 22, '#FFFFFF', 6); circle(ctx, px, py, 7, INK, 0); }
      else if (eyes === 'closed') stick(ctx, [[x - 14, ey], [x + 14, ey]], 7);
      else { circle(ctx, px, py, 7, INK, 0); stick(ctx, [[x - 18, ey - 10], [x + 18, ey - 10]], 6); } // dot eye + heavy lid
    }
    // brows: worried = inner ends up; determined = inner ends down
    const bt = brows === 'worried' ? -14 : brows === 'determined' ? 12 : brows === 'up' ? -6 : 0;
    for (const sx of [-1, 1]) {
      const yo = eyes === 'wide' ? ey - 40 : ey - 28;
      stick(ctx, [[sx * ex + sx * 18, yo + (brows === 'up' ? -8 : 0)], [sx * ex - sx * 18, yo + bt]], 6);
    }
    // mouth
    const my = hc[1] + 50;
    if (mouth === 'o') { ctx.beginPath(); ctx.ellipse(0, my, 11, 15, 0, 0, Math.PI * 2); ctx.fillStyle = '#3A1214'; ctx.fill(); outline(ctx, 5); }
    else if (mouth === 'smile') { ctx.beginPath(); ctx.arc(0, my - 8, 22, 0.15 * Math.PI, 0.85 * Math.PI); outline(ctx, 6); }
    else stick(ctx, [[-17, my], [17, my + 1]], 6);
    if (sweat) { ctx.beginPath(); ctx.moveTo(R - 12, hc[1] - 34); ctx.quadraticCurveTo(R + 16, hc[1] - 6, R - 12, hc[1] + 8); ctx.quadraticCurveTo(R - 40, hc[1] - 6, R - 12, hc[1] - 34); ctx.fillStyle = '#9FD8FF'; ctx.fill(); outline(ctx, 4); }
    ctx.restore(); // head
    ctx.restore();
  };
})();
