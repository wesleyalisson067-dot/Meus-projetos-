/* Ferramentas comuns a todas as aulas: palco 3D, setas, rótulos, relógio e gráfico.
   Depende de vendor/three.min.js (r147) e vendor/OrbitControls.js. */
window.Curso = window.Curso || { aulas: {} };
(() => {
  const F = {};
  F.COR = { palco: '#ffc62e', piso: '#ffce4a', tinta: '#15161c', a: '#1f45d8', b: '#e0341f', branco: '#ffffff', metal: '#c9ced8' };
  F.reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Número em português: vírgula decimal e sinal de menos verdadeiro.
  F.num = (n, casas = 0) => {
    const p = 10 ** casas, r = Math.round(n * p) / p || 0;
    return r.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).replace('-', '−');
  };
  // Número entre parênteses se for negativo, para escrever contas corretamente.
  F.par = (n, casas = 0) => (n < 0 ? `(${F.num(n, casas)})` : F.num(n, casas));
  F.limitar = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Palco 3D ---------- */
  F.Palco = class {
    constructor(el, { pos = [0, 7, 18], alvo = [0, 1, 0], distMin = 3, distMax = 140, piso = true } = {}) {
      this.el = el;
      this.cada = [];
      const T = THREE;
      T.ColorManagement.legacyMode = false;
      try {
        this.r = new T.WebGLRenderer({ antialias: true });
      } catch (e) {
        el.innerHTML = '<p class="sem3d">Este navegador não conseguiu abrir o 3D (WebGL). O texto, as contas e os gráficos continuam funcionando; para ver a cena, tente outro navegador ou ative a aceleração de vídeo.</p>';
        this.morto = true;
        return;
      }
      this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
      this.r.outputEncoding = T.sRGBEncoding;
      this.r.shadowMap.enabled = true;
      this.r.shadowMap.type = T.PCFSoftShadowMap;
      el.prepend(this.r.domElement);
      const cv = this.r.domElement;
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', el.dataset.descricao || 'Cena 3D interativa');

      this.cena = new T.Scene();
      this.cena.background = new T.Color(F.COR.palco);
      this.cena.environment = this.estudio();
      this.cam = new T.PerspectiveCamera(35, 1, 0.1, 600);
      this.cam.position.set(...pos);
      this.ctl = new T.OrbitControls(this.cam, cv);
      this.ctl.target.set(...alvo);
      Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.12, minDistance: distMin, maxDistance: distMax, maxPolarAngle: Math.PI * 0.49, enableZoom: false });
      this.ctl.update();
      this.ctl.saveState();
      // No celular, arrastar na vertical rola a página; na horizontal gira a câmera.
      cv.style.touchAction = 'pan-y';
      cv.addEventListener('pointerdown', () => (this.ctl.enableZoom = true));
      cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.ctl.enableZoom = false; });

      const sol = (this.sol = new T.DirectionalLight('#fff6e0', 1.5));
      sol.position.set(-14, 26, 16);
      sol.castShadow = true;
      sol.shadow.mapSize.set(2048, 2048);
      Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 90 });
      sol.shadow.bias = -0.0006;
      sol.shadow.normalBias = 0.03;
      this.cena.add(sol, sol.target);
      if (piso) {
        // O piso recebe só a sombra, então se funde ao fundo como um estúdio fotográfico.
        const p = new T.Mesh(new T.PlaneGeometry(900, 900), new T.ShadowMaterial({ color: '#6b3a00', opacity: 0.38 }));
        p.rotation.x = -Math.PI / 2;
        p.receiveShadow = true;
        this.cena.add(p);
      }
      new ResizeObserver(() => this.tamanho()).observe(el);
      this.tamanho();
      new IntersectionObserver((es) => { this.visivel = es[es.length - 1].isIntersecting; this.ligar(); }).observe(el);
      el.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => this.zoom(+b.dataset.zoom)));
    }
    // Um "estúdio" com janelas de luz, usado como reflexo nos metais e plásticos.
    estudio() {
      const T = THREE, s = new T.Scene();
      const caixa = (cor, k, t, p) => {
        const m = new T.Mesh(new T.BoxGeometry(...t), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(k), side: T.DoubleSide }));
        m.position.set(...p);
        s.add(m);
      };
      caixa('#d9c9a0', 0.55, [40, 24, 40], [0, 6, 0]);
      caixa('#ffffff', 5, [16, 0.2, 10], [0, 17, 0]);
      caixa('#ffffff', 3, [0.2, 9, 16], [-19, 6, 0]);
      caixa('#ffffff', 1.6, [0.2, 9, 12], [19, 6, 4]);
      const g = new T.PMREMGenerator(this.r), t = g.fromScene(s, 0.03).texture;
      g.dispose();
      return t;
    }
    tamanho() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h) return;
      this.r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      this.r.render(this.cena, this.cam);
    }
    zoom(k) {
      const d = this.cam.position.clone().sub(this.ctl.target);
      d.setLength(F.limitar(d.length() * k, this.ctl.minDistance, this.ctl.maxDistance));
      this.cam.position.copy(this.ctl.target).add(d);
    }
    // Desloca câmera e alvo juntos, preservando o ângulo escolhido pelo aluno.
    seguir(x, forca = 0.12) {
      const dx = (x - this.ctl.target.x) * forca;
      this.ctl.target.x += dx;
      this.cam.position.x += dx;
      this.sol.position.x += dx;
      this.sol.target.position.x += dx;
    }
    ligar() {
      if (this.morto || !this.visivel || this.rodando) return;
      this.rodando = true;
      let antes = performance.now();
      const laco = (agora) => {
        if (!this.visivel || !this.el.isConnected) { this.rodando = false; return; }
        const dt = Math.min((agora - antes) / 1000, 0.05);
        antes = agora;
        this.cada.forEach((f) => f(dt));
        this.ctl.update();
        this.r.render(this.cena, this.cam);
        requestAnimationFrame(laco);
      };
      requestAnimationFrame(laco);
    }
    destruir() {
      if (this.morto) return;
      this.visivel = false;
      this.r.dispose();
      this.r.forceContextLoss();
    }
  };

  F.plastico = (cor, extra = {}) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.55, ...extra });
  F.metal = (cor = F.COR.metal, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, metalness: 0.95, roughness: 0.28, ...extra });
  F.malha = (g, m, p = [0, 0, 0]) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(...p);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  // Caixa com cantos arredondados, centrada na origem.
  F.bloco = (w, h, d, r = 0.08) => {
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const b = r * 0.6;
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2 + b);
  };

  /* Seta horizontal no eixo x, de x1 até x2 (um vetor em uma dimensão). */
  F.Seta = class {
    constructor(cena, cor, raio = 0.07) {
      const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.5, envMapIntensity: 0.4 });
      this.raio = raio;
      this.g = new THREE.Group();
      this.haste = F.malha(new THREE.CylinderGeometry(raio, raio, 1, 16).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), m);
      this.ponta = F.malha(new THREE.ConeGeometry(raio * 3, raio * 7, 20).rotateZ(-Math.PI / 2).translate(-raio * 3.5, 0, 0), m);
      this.g.add(this.haste, this.ponta);
      cena.add(this.g);
    }
    de(x1, x2, y, z) {
      const d = x2 - x1, L = Math.abs(d);
      this.g.visible = L > 0.02;
      if (!this.g.visible) return;
      this.g.position.set(x1, y, z);
      this.g.rotation.y = d < 0 ? Math.PI : 0;
      const p = Math.min(1, L / (this.raio * 9));
      this.ponta.scale.setScalar(p);
      this.ponta.position.x = L;
      this.haste.scale.x = Math.max(0.001, L - this.raio * 6.5 * p);
    }
  };

  /* Rótulo que sempre encara a câmera, com tamanho constante na tela. */
  F.Rotulo = class {
    constructor(cena, { fundo = F.COR.tinta, cor = '#fff', alt = 0.052 } = {}) {
      Object.assign(this, { fundo, cor, alt });
      this.cv = document.createElement('canvas');
      this.tx = new THREE.CanvasTexture(this.cv);
      this.tx.encoding = THREE.sRGBEncoding;
      this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx, sizeAttenuation: false, depthTest: false, transparent: true }));
      this.s.renderOrder = 10;
      cena.add(this.s);
    }
    em(txt, x, y, z) {
      this.s.position.set(x, y, z);
      if (txt === this.txt) return;
      this.txt = txt;
      const c = this.cv.getContext('2d'), h = 72, fonte = '700 44px "Familjen Grotesk", Arial, sans-serif';
      c.font = fonte;
      const w = Math.ceil(c.measureText(txt).width) + 40;
      if (w !== this.cv.width || h !== this.cv.height) { this.cv.width = w; this.cv.height = h; this.tx.dispose(); }
      c.clearRect(0, 0, w, h);
      c.font = fonte;
      c.fillStyle = this.fundo;
      c.beginPath();
      c.moveTo(16, 0); c.arcTo(w, 0, w, h, 16); c.arcTo(w, h, 0, h, 16); c.arcTo(0, h, 0, 0, 16); c.arcTo(0, 0, w, 0, 16);
      c.fill();
      c.fillStyle = this.cor;
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillText(txt, w / 2, h / 2 + 3);
      this.tx.needsUpdate = true;
      this.s.scale.set((this.alt * w) / h, this.alt, 1);
    }
    set visivel(v) { this.s.visible = v; }
  };

  /* Gráfico de linhas em SVG com eixos no zero. Arrastar sobre ele muda o tempo. */
  F.Grafico = class {
    constructor(svg, { tx, ty, x, y, passoX, passosY = [1, 2, 5, 10, 20, 50], aoMover }) {
      Object.assign(this, { svg, tx, ty, x, y, passoX, passosY, series: [], t: 0 });
      new ResizeObserver(() => this.desenhar()).observe(svg);
      if (aoMover) {
        const mover = (e) => {
          const r = svg.getBoundingClientRect();
          aoMover(F.limitar(this.x[0] + ((e.clientX - r.left - this.m.l) / this.iw) * (this.x[1] - this.x[0]), ...this.x));
        };
        svg.style.touchAction = 'pan-y';
        svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); mover(e); });
        svg.addEventListener('pointermove', (e) => { if (e.buttons) mover(e); });
      }
    }
    // series: [{ nome, classe, f }]
    dados(series, y) { this.series = series; this.y = y; this.desenhar(); }
    desenhar() {
      const w = this.svg.clientWidth, h = this.svg.clientHeight;
      if (!w) return;
      const m = (this.m = { l: 44, r: 20, t: 26, b: 34 }), [x0, x1] = this.x, [y0, y1] = this.y;
      this.iw = w - m.l - m.r;
      const ih = h - m.t - m.b;
      const X = (this.X = (v) => m.l + ((v - x0) / (x1 - x0)) * this.iw);
      const Y = (this.Y = (v) => m.t + ih - ((v - y0) / (y1 - y0)) * ih);
      const py = this.passosY.find((p) => (y1 - y0) / p <= 8) || 50;
      let s = '';
      for (let v = Math.ceil(y0 / py) * py; v <= y1; v += py) s += `<line class="${v ? 'grade' : 'eixo'}" x1="${m.l}" x2="${w - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${F.num(v)}</text>`;
      for (let v = x0; v <= x1; v += this.passoX) s += `<line class="${v ? 'grade' : 'eixo'}" x1="${X(v)}" x2="${X(v)}" y1="${m.t}" y2="${m.t + ih}"/><text x="${X(v)}" y="${h - 14}" text-anchor="middle">${F.num(v)}</text>`;
      s += `<text x="${m.l}" y="14">${this.ty}</text><text x="${w - m.r}" y="${h - 1}" text-anchor="end">${this.tx}</text>`;
      this.series.forEach((k) => (s += `<line class="serie ${k.classe}" x1="${X(x0)}" y1="${Y(k.f(x0))}" x2="${X(x1)}" y2="${Y(k.f(x1))}"/>`));
      s += '<line class="cursor"/>' + this.series.map((k) => `<circle class="ponto ${k.classe}" r="6"/><text class="nome">${k.nome}</text>`).join('');
      this.svg.innerHTML = s;
      this.cur = this.svg.querySelector('.cursor');
      this.pts = [...this.svg.querySelectorAll('.ponto')];
      this.nomes = [...this.svg.querySelectorAll('.nome')];
      this.em(this.t);
    }
    em(t) {
      this.t = t;
      if (!this.cur) return;
      const x = this.X(t);
      this.cur.setAttribute('x1', x); this.cur.setAttribute('x2', x);
      this.cur.setAttribute('y1', this.Y(this.y[0])); this.cur.setAttribute('y2', this.Y(this.y[1]));
      const ys = this.series.map((k) => this.Y(k.f(t)));
      this.series.forEach((k, i) => {
        this.pts[i].setAttribute('cx', x); this.pts[i].setAttribute('cy', ys[i]);
        const lado = x > this.m.l + this.iw - 40 ? -1 : 1;
        const abaixo = this.series.length > 1 && (ys[i] > ys[1 - i] || (ys[i] === ys[1 - i] && i));
        this.nomes[i].setAttribute('x', x + 11 * lado);
        this.nomes[i].setAttribute('y', ys[i] + (abaixo ? 18 : -9));
        this.nomes[i].setAttribute('text-anchor', lado < 0 ? 'end' : 'start');
      });
    }
  };

  /* Barra de tempo padrão: tocar/pausar, quadro a quadro, reiniciar, velocidade. */
  F.barraTempo = (id, { passo = 'quadro' } = {}) => `
    <div class="tempo" id="${id}">
      <button data-a="tocar" class="principal">Pausar</button>
      <button data-a="menos" aria-label="Voltar um ${passo}">− 1 ${passo}</button>
      <button data-a="mais" aria-label="Avançar um ${passo}">+ 1 ${passo}</button>
      <button data-a="reiniciar">Reiniciar</button>
      <label class="escolha">Ritmo
        <select id="${id}-ritmo"><option value="1">Normal</option><option value="0.5">Metade</option><option value="0.25">Câmera lenta</option><option value="0.1">Superlenta</option><option value="2">Dobro</option></select>
      </label>
    </div>`;
  F.ligarTempo = (id, { aoPasso, aoReiniciar, aoTocar, inicia = true }) => {
    const el = document.getElementById(id), sel = el.querySelector('select'), bt = el.querySelector('[data-a=tocar]');
    const r = {
      get ritmo() { return +sel.value; },
      _t: inicia && !F.reduzido,
      get tocando() { return this._t; },
      set tocando(v) { this._t = v; bt.textContent = v ? 'Pausar' : 'Rodar'; },
    };
    r.tocando = r._t;
    el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'tocar') { r.tocando = !r.tocando; aoTocar?.(r.tocando); }
      if (a === 'menos' || a === 'mais') { r.tocando = false; aoPasso(a === 'mais' ? 1 : -1); }
      if (a === 'reiniciar') aoReiniciar();
    });
    return r;
  };
  F.slider = (id, rotulo, min, max, val, un = '', passo = 1) => `
    <div class="slider"><label for="${id}">${rotulo}</label><output for="${id}" data-un="${un}">${F.num(val)}${un && ' ' + un}</output>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${passo}" value="${val}"></div>`;
  // Liga um slider: devolve função para ler; ao mudar, atualiza o número ao lado.
  F.ligarSlider = (id, aoMudar, casas = 0) => {
    const i = document.getElementById(id), o = document.querySelector(`output[for="${id}"]`);
    const c = {
      get v() { return +i.value; },
      set v(n) { i.value = n; c.mostrar(); },
      mostrar() { o.textContent = F.num(+i.value, casas) + (o.dataset.un ? ' ' + o.dataset.un : ''); },
    };
    i.addEventListener('input', () => { c.mostrar(); aoMudar(); });
    return c;
  };
  Curso.F = F;
})();
