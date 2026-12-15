/*
 * Cena procedural "NOVA" — uma esfera de partículas que se forma a partir de
 * uma nebulosa, se abre em camadas revelando um núcleo de luz, ganha anéis
 * orbitais e se fecha na pose final do produto.
 *
 * drawScene(ctx, w, h, t, variant) é determinística: o mesmo t sempre gera a
 * mesma imagem. Isso permite renderizar os frames offline (tools/render-frames.mjs)
 * e depois controlá-los 100% pelo scroll no site.
 *
 * Este arquivo roda dentro do Chromium (Playwright), não no bundle do site.
 */
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (t, a, b) => clamp((t - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  // PRNG determinístico (mulberry32)
  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  const N = 3200;
  const rand = rng(1337);
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    // posição espalhada (nebulosa)
    const u = rand() * Math.PI * 2;
    const v = Math.acos(2 * rand() - 1);
    const d = 1.8 + Math.pow(rand(), 0.7) * 3.2;
    pts.push({
      x: Math.cos(th) * r,
      y,
      z: Math.sin(th) * r,
      sx: Math.sin(v) * Math.cos(u) * d,
      sy: Math.cos(v) * d * 0.6,
      sz: Math.sin(v) * Math.sin(u) * d,
      size: 0.6 + rand() * 1.3,
      delay: rand() * 0.35,
      tw: rand(),
    });
  }

  const RINGS = [
    { n: 520, r: 1.55, tilt: 1.15, spin: 1.0 },
    { n: 640, r: 1.95, tilt: -0.85, spin: -0.7 },
    { n: 760, r: 2.4, tilt: 0.35, spin: 0.45 },
  ];
  const ringPts = RINGS.map((ring) => {
    const arr = [];
    for (let i = 0; i < ring.n; i++) arr.push({ a: (i / ring.n) * Math.PI * 2, j: (rand() - 0.5) * 0.05, s: 0.5 + rand() });
    return arr;
  });

  const stars = [];
  for (let i = 0; i < 260; i++) stars.push({ x: rand(), y: rand(), s: rand() * 1.2 + 0.2, a: rand() * 0.5 + 0.1, z: rand() });

  // Paleta: azul gelo -> violeta -> dourado
  function palette(k) {
    const stops = [
      [0.0, [120, 190, 255]],
      [0.45, [170, 140, 255]],
      [0.75, [255, 170, 120]],
      [1.0, [255, 214, 150]],
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [a, ca] = stops[i];
      const [b, cb] = stops[i + 1];
      if (k <= b) {
        const f = (k - a) / (b - a);
        return [lerp(ca[0], cb[0], f), lerp(ca[1], cb[1], f), lerp(ca[2], cb[2], f)];
      }
    }
    return stops[stops.length - 1][1];
  }

  function drawScene(ctx, w, h, t, variant) {
    const macro = variant === 'macro';
    const portrait = h > w;
    const unit = Math.min(w, h) * (portrait ? 0.7 : 0.56);
    const cx = w / 2;
    const cy = h / 2;

    // ---- linha do tempo (fases) ----
    const assemble = macro ? 1 : easeInOut(range(t, 0.0, 0.3));
    const split = macro ? 0.35 + 0.35 * Math.sin(t * Math.PI) : easeInOut(range(t, 0.32, 0.5)) * (1 - easeInOut(range(t, 0.72, 0.88)));
    const core = macro ? 0.35 + 0.3 * t : easeOut(range(t, 0.36, 0.55)) * (1 - 0.55 * range(t, 0.85, 1));
    const rings = macro ? 1 : easeInOut(range(t, 0.5, 0.66)) * (1 - 0.7 * easeInOut(range(t, 0.86, 1)));
    const color = macro ? 0.55 + 0.45 * t : easeInOut(range(t, 0.25, 0.95));
    const rotY = (macro ? 2.6 : 0) + t * Math.PI * (macro ? 1.4 : 2.4) + (macro ? 0 : -easeInOut(range(t, 0.85, 1)) * 0.4);
    const rotX = macro ? lerp(0.9, -0.2, t) : lerp(0.15, 0.42, easeInOut(t)) - 0.25 * easeInOut(range(t, 0.85, 1));
    // câmera: aproximação nas fases centrais; no "macro", atravessa a esfera
    const camZ = macro ? lerp(4.6, 1.25, easeInOut(t)) : lerp(5.4, 4.3, easeInOut(range(t, 0.3, 0.7))) + 0.6 * easeInOut(range(t, 0.8, 1));
    const fov = 2.4;

    // ---- fundo ----
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#030305';
    ctx.fillRect(0, 0, w, h);
    const [br, bg, bb] = palette(color);
    const bgGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
    bgGlow.addColorStop(0, `rgba(${br | 0},${bg | 0},${bb | 0},${0.06 + core * 0.08})`);
    bgGlow.addColorStop(0.5, `rgba(${br | 0},${bg | 0},${bb | 0},0.025)`);
    bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';

    // estrelas com parallax
    for (const s of stars) {
      const px = ((s.x + t * 0.08 * (0.3 + s.z)) % 1) * w;
      const py = s.y * h;
      ctx.fillStyle = `rgba(200,210,255,${s.a * (0.4 + 0.6 * s.z)})`;
      ctx.fillRect(px, py, s.s, s.s);
    }

    const cY = Math.cos(rotY), sY = Math.sin(rotY);
    const cX = Math.cos(rotX), sX = Math.sin(rotX);
    function project(x, y, z) {
      // rotação Y depois X
      let x1 = x * cY + z * sY;
      let z1 = -x * sY + z * cY;
      let y1 = y * cX - z1 * sX;
      let z2 = y * sX + z1 * cX;
      const depth = camZ - z2;
      if (depth <= 0.05) return null;
      const k = fov / depth;
      return { x: cx + x1 * k * unit, y: cy - y1 * k * unit, k, z: z2 };
    }

    // ---- núcleo de luz ----
    if (core > 0.001) {
      const p = project(0, 0, 0);
      if (p) {
        const rad = unit * p.k * (0.3 + core * 0.5);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * core})`);
        g.addColorStop(0.12, `rgba(${br | 0},${bg | 0},${bb | 0},${0.6 * core})`);
        g.addColorStop(0.45, `rgba(${br | 0},${bg | 0},${bb | 0},${0.12 * core})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- partículas da esfera ----
    const sizeBase = Math.max(1, unit / 120);
    for (let i = 0; i < N; i++) {
      const q = pts[i];
      const a = easeInOut(clamp((assemble - q.delay) / (1 - q.delay)));
      let x = lerp(q.sx, q.x, a);
      let y = lerp(q.sy, q.y, a);
      let z = lerp(q.sz, q.z, a);
      // abertura em três bandas
      if (q.y > 0.33) y += split * 0.5;
      else if (q.y < -0.33) y -= split * 0.5;
      else {
        const s = 1 + split * 0.35;
        x *= s;
        z *= s;
      }
      // respiração sutil
      const breathe = 1 + Math.sin(t * 18 + q.tw * 6.28) * 0.012;
      const p = project(x * breathe, y * breathe, z * breathe);
      if (!p) continue;
      const front = clamp((p.z + 1.2) / 2.4);
      const tint = palette(clamp(color + (q.y * 0.15)));
      const alpha = (0.25 + 0.75 * front) * (0.45 + 0.55 * a);
      const size = Math.min(q.size * sizeBase * p.k, sizeBase * 3.2);
      ctx.fillStyle = `rgba(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0},${alpha})`;
      if (size < 1.6) ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- anéis orbitais ----
    if (rings > 0.001) {
      RINGS.forEach((ring, ri) => {
        const ct = Math.cos(ring.tilt), st = Math.sin(ring.tilt);
        const off = t * Math.PI * 2 * ring.spin;
        const reveal = clamp(rings * 1.3 - ri * 0.15);
        for (const rp of ringPts[ri]) {
          const ang = rp.a + off;
          if (rp.a / (Math.PI * 2) > reveal) continue;
          const rr = ring.r * (1 + rp.j) * lerp(0.6, 1, rings);
          const x = Math.cos(ang) * rr;
          const z0 = Math.sin(ang) * rr;
          const y = z0 * st;
          const z = z0 * ct;
          const p = project(x, y, z);
          if (!p) continue;
          const tint = palette(clamp(color + 0.1));
          const front = clamp((p.z + 2) / 4);
          ctx.fillStyle = `rgba(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0},${(0.25 + 0.7 * front) * rings})`;
          const s = Math.min(rp.s * sizeBase * p.k * 0.8, sizeBase * 2.5);
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      });
    }

    // ---- vinheta cinematográfica ----
    ctx.globalCompositeOperation = 'source-over';
    const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.35, cx, cy, Math.max(w, h) * 0.8);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  window.drawScene = drawScene;
})();
