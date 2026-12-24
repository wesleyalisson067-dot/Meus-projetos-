/* Laboratório 3D de Física (Three.js).
   Piloto: lançamento oblíquo (alcance, altura máxima e tempo de voo).
   A trajetória é obtida integrando a 2ª lei de Newton (a = −g, com a velocidade
   atualizada a cada passo) e depois comparada com as fórmulas fechadas. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const RAD = Math.PI / 180;
const DT = 1 / 1200;                 // passo da integração numérica (s)
const FRAME_STEP = 1 / 30;           // avanço quadro a quadro (s)
const PT = (v, d = 2) => Number.isFinite(v) ? v.toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';

/* Integra o movimento: a = (0, −g). Euler semi-implícito, passo DT. */
function simulate(v0, th, g) {
  const a = th * RAD;
  let vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), x = 0, y = 0, t = 0;
  const ts = [0], xs = [0], ys = [0], vxs = [vx], vys = [vy];
  for (;;) {
    const vy2 = vy - g * DT, x2 = x + vx * DT, y2 = y + vy2 * DT;
    t += DT;
    if (y2 <= 0) {                   // atingiu o solo: interpola o instante exato do impacto
      const f = y / (y - y2);
      ts.push(t - DT + f * DT); xs.push(x + (x2 - x) * f); ys.push(0); vxs.push(vx); vys.push(vy2);
      break;
    }
    vy = vy2; x = x2; y = y2;
    ts.push(t); xs.push(x); ys.push(y); vxs.push(vx); vys.push(vy);
  }
  let H = 0;
  for (const v of ys) if (v > H) H = v;
  return {ts, xs, ys, vxs, vys, T: ts[ts.length - 1], A: xs[xs.length - 1], H};
}

/* Estado no instante t, por interpolação linear entre passos. */
function at(S, t) {
  const n = S.ts.length;
  const i = Math.min(Math.max(0, Math.floor(t / DT)), n - 2);
  const f = (t - S.ts[i]) / (S.ts[i + 1] - S.ts[i]);
  const L = (arr) => arr[i] + (arr[i + 1] - arr[i]) * f;
  return {x: L(S.xs), y: L(S.ys), vx: L(S.vxs), vy: L(S.vys)};
}

/* Fórmulas fechadas (ar desprezado, lançamento do solo). */
function formulas(v0, th, g) {
  const s = Math.sin(th * RAD), c = Math.cos(th * RAD);
  return {T: 2 * v0 * s / g, A: v0 * v0 * Math.sin(2 * th * RAD) / g, H: (v0 * s) ** 2 / (2 * g), c, s};
}

const CONTROLS_HTML = `
<div class="lab3-bar">
  <button type="button" data-a="play">❚❚ Pausar</button>
  <button type="button" data-a="slow" aria-pressed="false">Câmera lenta (¼)</button>
  <button type="button" data-a="step">Quadro a quadro (1/30 s)</button>
  <button type="button" data-a="reset">Reiniciar</button>
  <button type="button" data-a="fit">Enquadrar</button>
  <label><input type="checkbox" data-a="vec" checked> vetores</label>
  <label><input type="checkbox" data-a="pred" checked> trajetória prevista</label>
</div>
<div class="lab3-ctl">
  <label>Velocidade de lançamento v₀ <output data-o="v0"></output>
    <input type="range" data-p="v0" min="5" max="40" step="0.5" value="20"></label>
  <label>Ângulo com a horizontal θ <output data-o="th"></output>
    <input type="range" data-p="th" min="5" max="85" step="1" value="45"></label>
  <label>Gravidade g <output data-o="g"></output>
    <input type="range" data-p="g" min="1" max="25" step="0.1" value="9.8"></label>
  <div class="lab3-pre">Planeta:
    <button type="button" data-gp="1.6">Lua</button>
    <button type="button" data-gp="3.7">Marte</button>
    <button type="button" data-gp="9.8">Terra</button>
    <button type="button" data-gp="24.8">Júpiter</button>
  </div>
</div>
<div class="lab3-grid">
  <div class="lab3-live">
    <h4>Agora (valores ao vivo)</h4>
    <table>
      <tr><td>tempo t</td><td><b data-r="t"></b> s</td></tr>
      <tr><td>posição x</td><td><b data-r="x"></b> m</td></tr>
      <tr><td>altura y</td><td><b data-r="y"></b> m</td></tr>
      <tr><td>v<sub>x</sub> (constante)</td><td><b data-r="vx"></b> m/s</td></tr>
      <tr><td>v<sub>y</sub></td><td><b data-r="vy"></b> m/s</td></tr>
      <tr><td>|v|</td><td><b data-r="v"></b> m/s</td></tr>
    </table>
  </div>
  <div class="lab3-live">
    <h4>Resultado: fórmula × simulação</h4>
    <table>
      <tr><th></th><th>fórmula</th><th>simulação</th></tr>
      <tr><td>tempo de voo T</td><td><b data-f="T"></b> s</td><td data-s="T"></td></tr>
      <tr><td>alcance A</td><td><b data-f="A"></b> m</td><td data-s="A"></td></tr>
      <tr><td>altura máxima H</td><td><b data-f="H"></b> m</td><td data-s="H"></td></tr>
    </table>
    <p class="lab3-check" data-r="check"></p>
  </div>
</div>
<div class="lab3-graph"><canvas aria-label="Gráfico em tempo real de x(t) e y(t)"></canvas></div>
<p class="lab3-note"><b>Simplificações:</b> sem resistência do ar; solo plano; gravidade uniforme e constante; o lançamento parte do solo (y₀ = 0); a bola é tratada como um ponto material. Na Terra, com ar, o alcance real é menor que o previsto aqui.</p>`;

const LABS = {
  'Lançamento oblíquo: alcance': true,
  'Lançamento oblíquo: altura máxima': true,
  'Lançamento oblíquo: tempo de voo': true,
};

let inst = null;

function mount(el, F) {
  unmount();
  el.innerHTML = `<div class="lab3">
    <div class="lab3-view"><div class="lab3-canvas"></div><span class="lab3-tag" data-tag="ball"></span><span class="lab3-tag" data-tag="A"></span><span class="lab3-tag" data-tag="H"></span></div>
    ${CONTROLS_HTML}</div>`;
  const root = el.querySelector('.lab3');
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const host = $('.lab3-canvas');

  const P = {v0: 20, th: 45, g: 9.8};
  let S = null, F0 = null;                 // simulação e fórmulas atuais
  let t = 0, playing = true, slow = false, showVec = true, showPred = true;

  /* ---------- cena ---------- */
  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  scene.fog = new THREE.Fog(0x07090d, 800, 4000);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 10000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 0.5;
  controls.maxDistance = 8000;

  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1208, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(40, 120, 60);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({color: 0x12171f, roughness: 0.95}));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
  const grid = new THREE.GridHelper(6000, 600, 0x2b3648, 0x161d29);   // malha de 10 m
  grid.position.y = 0; scene.add(grid);

  const ballMat = new THREE.MeshStandardMaterial({color: 0xff6a3d, roughness: 0.35, metalness: 0.05});
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), ballMat);
  scene.add(ball);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);

  const dashed = (color, opacity = 0.9) => new THREE.LineDashedMaterial({color, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity});
  const mkLine = (pts, mat) => {
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const l = new THREE.Line(g, mat); l.computeLineDistances?.(); scene.add(l); return l;
  };
  const predLine = new THREE.Line(new THREE.BufferGeometry(), dashed(0xffffff, 0.35));
  scene.add(predLine);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 2), 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({color: 0xffb547}));
  scene.add(trail);
  const apexLines = [mkLine([new THREE.Vector3(), new THREE.Vector3()], dashed(0x6aa9ff)), mkLine([new THREE.Vector3(), new THREE.Vector3()], dashed(0x6aa9ff))];
  const target = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 12), new THREE.MeshStandardMaterial({color: 0xffd34d, emissive: 0x332600}));
  scene.add(target);

  const arrows = {
    v: new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xffffff, 1, 0.6),
    vx: new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x4fa3ff, 1, 0.6),
    vy: new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x4fd18b, 1, 0.6),
    g: new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xff4d4d, 1, 0.6),
  };
  Object.values(arrows).forEach((a) => scene.add(a));

  const tagEls = {ball: $('[data-tag="ball"]'), A: $('[data-tag="A"]'), H: $('[data-tag="H"]')};
  const chart = $('.lab3-graph canvas'), cctx = chart.getContext('2d');

  /* ---------- lógica ---------- */
  const scaleR = () => Math.max(F0 ? F0.A : 0, F0 ? 2 * F0.H : 0, 5);

  function recompute() {
    S = simulate(P.v0, P.th, P.g);
    F0 = formulas(P.v0, P.th, P.g);
    const R = scaleR();
    ball.scale.setScalar(Math.min(4, Math.max(0.25, R * 0.012)));
    target.position.set(S.A, 0, 0); target.scale.set(1, R * 0.12, 1); target.position.y = R * 0.06;
    apexLines[0].geometry.setFromPoints([new THREE.Vector3(F0.A / 2, 0, 0), new THREE.Vector3(F0.A / 2, F0.H, 0)]);
    apexLines[1].geometry.setFromPoints([new THREE.Vector3(0, F0.H, 0), new THREE.Vector3(F0.A / 2, F0.H, 0)]);
    apexLines.forEach((l) => l.computeLineDistances());
    const pts = []; const step = Math.max(1, Math.floor(S.xs.length / 1500));
    for (let i = 0; i < S.xs.length; i += step) pts.push(new THREE.Vector3(S.xs[i], S.ys[i], 0));
    pts.push(new THREE.Vector3(S.xs.at(-1), 0, 0));
    predLine.geometry.setFromPoints(pts); predLine.computeLineDistances();
    const trailN = S.xs.length;
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trailN * 3), 3));
    const ar = trailGeo.attributes.position.array;
    for (let i = 0; i < trailN; i++) { ar[3 * i] = S.xs[i]; ar[3 * i + 1] = S.ys[i]; ar[3 * i + 2] = 0; }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, 0);
    const outs = $$('[data-o]');
    outs.forEach((o) => o.textContent = PT(P[o.dataset.o], o.dataset.o === 'g' ? 1 : (o.dataset.o === 'th' ? 0 : 1)) + (o.dataset.o === 'v0' ? ' m/s' : o.dataset.o === 'th' ? '°' : ' m/s²'));
    $('[data-f="T"]').textContent = PT(F0.T); $('[data-f="A"]').textContent = PT(F0.A); $('[data-f="H"]').textContent = PT(F0.H);
    $('[data-s="T"]').textContent = PT(S.T); $('[data-s="A"]').textContent = PT(S.A); $('[data-s="H"]').textContent = PT(S.H);
    const err = Math.max(Math.abs(S.T - F0.T), Math.abs(S.A - F0.A), Math.abs(S.H - F0.H));
    $('[data-r="check"]').textContent = err < 0.05
      ? `Confere: a integração numérica coincide com as fórmulas (diferença máxima ${PT(err, 3)}).`
      : `Diferença máxima ${PT(err, 3)}: o passo de integração está grosso.`;
    t = Math.min(t, S.T);
    fit();
  }

  function fit() {
    const R = scaleR();
    const cx = (F0 ? F0.A : 0) / 2, cy = (F0 ? F0.H : 0) * 0.45;
    controls.target.set(cx, cy, 0);
    const aspect = Math.max(0.3, camera.aspect);
    const halfW = Math.max(R * 0.78, 4);
    const dist = Math.max(halfW / (Math.tan(camera.fov * RAD / 2) * aspect), 6);
    camera.position.set(cx + dist * 0.18, cy + dist * 0.22, dist);
    camera.updateProjectionMatrix();
    controls.update();
  }

  function frame(dtReal) {
    if (playing) {
      t += dtReal * (slow ? 0.25 : 1);
      if (t >= S.T) { t = S.T; playing = false; syncPlay(); }
    }
    const k = Math.min(Math.floor(t / DT), S.xs.length - 1);
    trailGeo.setDrawRange(0, Math.max(1, k + 1));
    const st = at(S, t);
    const v = Math.hypot(st.vx, st.vy);
    const R = scaleR();
    ball.position.set(st.x, Math.max(st.y, 0) + ball.scale.x, 0);
    shadow.position.set(st.x, 0.01, 0); shadow.scale.setScalar(Math.max(0.3, ball.scale.x * (1 - Math.min(st.y / (R + 1), 0.9)) * 1.1));
    predLine.visible = showPred;

    const L = (len) => Math.max(len, 1e-6);
    const kv = 0.22 * R / Math.max(P.v0, 1);
    const origin = ball.position.clone();
    const setArrow = (a, dir, len, on) => {
      a.visible = showVec && on && len > 1e-3;
      if (!a.visible) return;
      a.position.copy(origin);
      a.setDirection(dir.clone().normalize());
      a.setLength(L(len), Math.min(0.2 * L(len), R * 0.03), Math.min(0.12 * L(len), R * 0.02));
    };
    setArrow(arrows.v, new THREE.Vector3(st.vx, st.vy, 0), v * kv, true);
    setArrow(arrows.vx, new THREE.Vector3(st.vx, 0, 0), Math.abs(st.vx) * kv, true);
    setArrow(arrows.vy, new THREE.Vector3(0, st.vy, 0), Math.abs(st.vy) * kv, Math.abs(st.vy) > 1e-3);
    setArrow(arrows.g, new THREE.Vector3(0, -1, 0), 0.1 * R * (P.g / 9.8), true);
    arrows.g.position.copy(origin);

    tagEls.ball.textContent = `v = ${PT(v)} m/s`;
    tagEls.A.textContent = `A = ${PT(F0.A)} m`;
    tagEls.H.textContent = `H = ${PT(F0.H)} m`;
    const apexPos = new THREE.Vector3(F0.A / 2, F0.H, 0);
    const groundPos = new THREE.Vector3(F0.A, 0, 0);
    placeTag(tagEls.ball, ball.position, '-50%, 90%');
    placeTag(tagEls.A, groundPos, '-50%, 215%');
    placeTag(tagEls.H, apexPos, '-50%, -190%');

    $('[data-r="t"]').textContent = PT(t);
    $('[data-r="x"]').textContent = PT(st.x);
    $('[data-r="y"]').textContent = PT(Math.max(st.y, 0));
    $('[data-r="vx"]').textContent = PT(st.vx);
    $('[data-r="vy"]').textContent = PT(st.vy);
    $('[data-r="v"]').textContent = PT(v);

    drawChart();
  }

  function placeTag(el, world, off) {
    const p = world.clone().project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    const x = (p.x + 1) / 2 * r.width, y = (1 - p.y) / 2 * r.height;
    el.style.transform = `translate(${x}px, ${y}px) translate(${off})`;
    el.style.opacity = p.z > 1 ? 0 : 1;
  }

  function drawChart() {
    const d = Math.min(devicePixelRatio || 1, 2), W = chart.clientWidth, H = chart.clientHeight;
    if (chart.width !== Math.round(W * d) || chart.height !== Math.round(H * d)) { chart.width = Math.round(W * d); chart.height = Math.round(H * d); }
    const g = cctx; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const pad = {l: 44, r: 12, t: 10, b: 26};
    const ym = Math.max(F0.A, F0.H, 1) * 1.08, tx = (v) => pad.l + (W - pad.l - pad.r) * v / S.T, ty = (v) => H - pad.b - (H - pad.t - pad.b) * v / ym;
    g.strokeStyle = '#243044'; g.fillStyle = '#8a96ab'; g.font = '12px Inter, sans-serif'; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const yv = ym * i / 4, yy = ty(yv);
      g.beginPath(); g.moveTo(pad.l, yy); g.lineTo(W - pad.r, yy); g.stroke();
      g.textAlign = 'right'; g.fillText(PT(yv, 0), pad.l - 6, yy + 4);
    }
    g.textAlign = 'center';
    for (let i = 0; i <= 4; i++) { const tv = S.T * i / 4; g.fillText(PT(tv, 1) + ' s', tx(tv), H - 8); }
    const series = (arr, col) => {
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      const n = S.ts.length, step = Math.max(1, Math.floor(n / 600));
      for (let i = 0; i < n; i += step) { const X = tx(S.ts[i]), Y = ty(arr[i]); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.stroke();
    };
    series(S.xs, '#4fa3ff');
    series(S.ys, '#ffb547');
    const cx = tx(Math.min(t, S.T));
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, pad.t); g.lineTo(cx, H - pad.b); g.stroke();
    const st = at(S, t);
    g.fillStyle = '#4fa3ff'; g.beginPath(); g.arc(cx, ty(st.x), 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffb547'; g.beginPath(); g.arc(cx, ty(Math.max(st.y, 0)), 4, 0, Math.PI * 2); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#4fa3ff'; g.fillText('x(t)', pad.l + 6, pad.t + 14);
    g.fillStyle = '#ffb547'; g.fillText('y(t)', pad.l + 52, pad.t + 14);
  }

  /* ---------- controles ---------- */
  const ui = {
    play: $('[data-a="play"]'), slow: $('[data-a="slow"]'),
  };
  const syncPlay = () => { ui.play.textContent = playing ? '❚❚ Pausar' : '▶ Continuar'; };
  $$('[data-p]').forEach((inp) => {
    inp.value = P[inp.dataset.p];
    inp.addEventListener('input', () => { P[inp.dataset.p] = +inp.value; recompute(); });
    inp.addEventListener('change', fit);
  });
  $$('[data-gp]').forEach((b) => b.addEventListener('click', () => {
    P.g = +b.dataset.gp; $('[data-p="g"]').value = P.g; recompute(); fit();
  }));
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'play') { if (t >= S.T) { t = 0; } playing = !playing; syncPlay(); }
    if (act === 'slow') { slow = !slow; a.setAttribute('aria-pressed', slow); a.textContent = slow ? 'Velocidade normal' : 'Câmera lenta (¼)'; }
    if (act === 'step') { playing = false; syncPlay(); t = Math.min(S.T, t + FRAME_STEP); frame(0); }
    if (act === 'reset') { t = 0; playing = true; syncPlay(); fit(); }
    if (act === 'fit') fit();
  });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.a === 'vec') showVec = e.target.checked;
    if (e.target.dataset.a === 'pred') showPred = e.target.checked;
  });

  /* ---------- tamanho e laço ---------- */
  const resize = () => {
    const w = host.clientWidth, h = Math.max(260, Math.min(420, Math.round(w * 0.55)));
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host);
  let last = performance.now(), raf = 0, alive = true;
  const loop = (now) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    controls.update();
    frame(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };

  resize();
  recompute();
  syncPlay();
  raf = requestAnimationFrame(loop);

  inst = {
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose?.()); });
      controls.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}

function unmount() {
  if (inst) { inst.dispose(); inst = null; }
}

/* ---------- laboratório de vetores (aula 1.3) ---------- */
function vectorLab(el) {
  el.innerHTML = `<div class="lab3">
    <div class="lab3-view"><div class="lab3-canvas"></div><span class="lab3-tag" data-tag="A"></span><span class="lab3-tag" data-tag="B"></span><span class="lab3-tag" data-tag="S"></span></div>
    <div class="lab3-bar">
      <label><input type="checkbox" data-a="comp" checked> componentes (projeções)</label>
      <label><input type="checkbox" data-a="sum" checked> soma A + B</label>
      <button type="button" data-a="fit">Enquadrar</button>
    </div>
    <div class="lab3-ctl">
      <label>|A| <output data-o="ma"></output><input type="range" data-p="ma" min="0" max="10" step="0.1" value="6"></label>
      <label>θ de A (no chão) <output data-o="ta"></output><input type="range" data-p="ta" min="-180" max="180" step="1" value="30"></label>
      <label>φ de A (para cima) <output data-o="pa"></output><input type="range" data-p="pa" min="-90" max="90" step="1" value="20"></label>
      <label>|B| <output data-o="mb"></output><input type="range" data-p="mb" min="0" max="10" step="0.1" value="5"></label>
      <label>θ de B (no chão) <output data-o="tb"></output><input type="range" data-p="tb" min="-180" max="180" step="1" value="100"></label>
      <label>φ de B (para cima) <output data-o="pb"></output><input type="range" data-p="pb" min="-90" max="90" step="1" value="-15"></label>
    </div>
    <div class="lab3-grid">
      <div class="lab3-live"><h4>Componentes (x, y, z)</h4><table>
        <tr><td>A</td><td><b data-r="A"></b></td></tr>
        <tr><td>B</td><td><b data-r="B"></b></td></tr>
        <tr><td>A + B</td><td><b data-r="S"></b></td></tr></table></div>
      <div class="lab3-live"><h4>Módulos e produto escalar</h4><table>
        <tr><td>|A|</td><td><b data-r="mA"></b></td></tr>
        <tr><td>|B|</td><td><b data-r="mB"></b></td></tr>
        <tr><td>|A + B|</td><td><b data-r="mS"></b></td></tr>
        <tr><td>A · B</td><td><b data-r="dot"></b></td></tr>
        <tr><td>ângulo entre A e B</td><td><b data-r="ang"></b></td></tr></table>
        <p class="lab3-check" data-r="check"></p></div>
    </div>
    <p class="lab3-note"><b>Como ler:</b> x e y estão no chão, z aponta para cima. Com θ e φ, Aₓ = |A| cos φ cos θ, Aᵧ = |A| cos φ sen θ e A_z = |A| sen φ: a trigonometria da aula 1.3 em três dimensões. Arraste para girar e use a roda para aproximar.</p>
  </div>`;
  const root = el.querySelector('.lab3');
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const host = $('.lab3-canvas');
  const P = {ma: 6, ta: 30, pa: 20, mb: 5, tb: 100, pb: -15};
  let showComp = true, showSum = true;
  const pt = (x) => Number.isFinite(x) ? x.toLocaleString('pt-BR', {maximumFractionDigits: 2, minimumFractionDigits: 2}) : '—';
  const fmtV = (v) => `(${pt(v.x)}, ${pt(v.y)}, ${pt(v.z)})`;

  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 10000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1208, 1.1));
  camera.up.set(0, 0, 1);                       // z para cima, como na descrição da aula
  controls.object.up.set(0, 0, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(30, 40, 60); scene.add(sun);

  const grid = new THREE.GridHelper(24, 24, 0x2b3648, 0x161d29);
  grid.rotation.x = Math.PI / 2; scene.add(grid);
  const axisLine = (p, col) => new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), p]), new THREE.LineBasicMaterial({color: col}));
  scene.add(axisLine(new THREE.Vector3(12, 0, 0), 0xff5c5c), axisLine(new THREE.Vector3(0, 12, 0), 0x5cff8a), axisLine(new THREE.Vector3(0, 0, 12), 0x5ca8ff));

  const arrowA = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xff6a3d, 0.8, 0.5);
  const arrowB = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x4fd8ff, 0.8, 0.5);
  const arrowS = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xffffff, 0.8, 0.5);
  // haste e ponta com volume: a linha padrão do ArrowHelper tem só 1 pixel
  for (const arr of [arrowA, arrowB, arrowS]) {
    arr.cone.geometry = new THREE.CylinderGeometry(0, 0.5, 1, 24).translate(0, -0.5, 0);
    arr.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12).translate(0, 0.5, 0), arr.cone.material);
    arr.add(arr.shaft);
  }
  scene.add(arrowA, arrowB, arrowS);
  const compGroup = new THREE.Group(); scene.add(compGroup);
  const tags = {A: $('[data-tag="A"]'), B: $('[data-tag="B"]'), S: $('[data-tag="S"]')};

  const vecOf = (m, t, p) => {
    const T = t * Math.PI / 180, F = p * Math.PI / 180;
    return new THREE.Vector3(m * Math.cos(F) * Math.cos(T), m * Math.cos(F) * Math.sin(T), m * Math.sin(F));
  };
  const setArrow = (arr, v, on) => {
    const L = v.length();
    arr.visible = on && L > 1e-6;
    if (!arr.visible) return;
    arr.setDirection(v.clone().normalize());
    const head = Math.min(0.25 * L, 0.8);
    arr.setLength(L, head, Math.min(0.15 * L, 0.42));
    arr.shaft.scale.y = L - head;
  };
  const place = (tg, w, off) => {
    const p = w.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
    tg.style.transform = `translate(${(p.x + 1) / 2 * r.width}px, ${(1 - p.y) / 2 * r.height}px) translate(${off})`;
    tg.style.opacity = p.z > 1 ? 0 : 1;
  };

  let A, B, S;
  function update() {
    A = vecOf(P.ma, P.ta, P.pa); B = vecOf(P.mb, P.tb, P.pb); S = A.clone().add(B);
    setArrow(arrowA, A, true); setArrow(arrowB, B, true); setArrow(arrowS, S, showSum);
    // componentes: origem → eixo x → plano xy → ponta do vetor
    compGroup.clear();
    const addPath = (v) => {
      const ax = new THREE.Vector3(v.x, 0, 0), axy = new THREE.Vector3(v.x, v.y, 0);
      [[new THREE.Vector3(), ax, 0xff5c5c], [ax, axy, 0x5cff8a], [axy, v, 0x5ca8ff]].forEach(([a, b, col]) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({color: col, dashSize: 0.3, gapSize: 0.2}));
        l.computeLineDistances(); compGroup.add(l);
      });
    };
    if (showComp) { addPath(A); addPath(B); }
    $$('[data-o]').forEach((o) => {
      const k = o.dataset.o;
      o.textContent = pt(P[k]) + (k[0] === 'm' ? '' : '°');
    });
    $('[data-r="A"]').textContent = fmtV(A); $('[data-r="B"]').textContent = fmtV(B); $('[data-r="S"]').textContent = fmtV(S);
    const mA = A.length(), mB = B.length(), mS = S.length(), dot = A.dot(B);
    $('[data-r="mA"]').textContent = pt(mA); $('[data-r="mB"]').textContent = pt(mB); $('[data-r="mS"]').textContent = pt(mS);
    $('[data-r="dot"]').textContent = pt(dot);
    $('[data-r="ang"]').textContent = mA > 0 && mB > 0 ? pt(Math.acos(Math.max(-1, Math.min(1, dot / (mA * mB)))) * 180 / Math.PI) + '°' : '—';
    const lei = Math.abs(mS * mS - (mA * mA + mB * mB + 2 * dot));
    $('[data-r="check"]').textContent = lei < 1e-9
      ? 'Conferência: |A + B|² = |A|² + |B|² + 2·A·B. Vale exatamente.'
      : 'Conferência falhou.';
    tags.A.textContent = '|A| = ' + pt(mA); tags.B.textContent = '|B| = ' + pt(mB); tags.S.textContent = '|A + B| = ' + pt(mS);
  }

  function fit() {
    const R = Math.max(A.length(), B.length(), S.length(), 4);
    const c = S.clone().multiplyScalar(0.5);
    controls.target.copy(c);
    const dist = Math.max(R * 1.2, 6);
    camera.position.set(c.x + dist * 0.55, c.y - dist * 0.8, c.z + dist * 0.55);
    camera.updateProjectionMatrix(); controls.update();
  }

  root.addEventListener('input', (e) => {
    const k = e.target.dataset.p; if (!k) return;
    P[k] = +e.target.value; update();
  });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.a === 'comp') showComp = e.target.checked;
    if (e.target.dataset.a === 'sum') showSum = e.target.checked;
    update();
  });
  root.addEventListener('click', (e) => { if (e.target.dataset.a === 'fit') fit(); });

  const resize = () => {
    const w = host.clientWidth, h = Math.max(260, Math.min(420, Math.round(w * 0.55)));
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host);
  let alive = true, raf = 0;
  const loop = () => {
    if (!alive) return;
    controls.update();
    place(tags.A, A, '14px, 20%'); place(tags.B, B, '-50%, -150%'); place(tags.S, S, '-50%, -150%');
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  resize(); update(); fit(); raf = requestAnimationFrame(loop);

  return {
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose?.()); });
      controls.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}

function mountVectors(el) {
  unmount();
  inst = vectorLab(el);
}

window.LAB3D = {
  has: (name) => !!LABS[name],
  mount,
  unmount,
  mountKey: (el, key) => { if (key === 'vetores') mountVectors(el); },
};
document.dispatchEvent(new Event('lab3d-ready'));
