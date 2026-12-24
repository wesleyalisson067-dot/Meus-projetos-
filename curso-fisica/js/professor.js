/* O professor: personagem 3D, lousa e tocador da aula falada. Usado por todas as aulas. */
(() => {
  const F = Curso.F, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);

  /* Personagem. Fica de frente para +z; o braço do lado +x aponta para a lousa e o carrinho. */
  F.Professor = class {
    constructor(cena, x, z) {
      const g = (this.g = new THREE.Group());
      g.position.set(x, 0, z);
      cena.add(g);
      const pele = F.plastico('#b5744c', { roughness: 0.6, clearcoat: 0.05 }), jaleco = F.plastico('#ffffff', { roughness: 0.75, clearcoat: 0 }), camisa = F.plastico('#1f45d8', { roughness: 0.7, clearcoat: 0 });
      const calca = F.plastico('#2b2d38', { roughness: 0.8, clearcoat: 0 }), preto = F.plastico('#15161c', { roughness: 0.5 }), cabelo = F.plastico('#2a1a12', { roughness: 0.75, clearcoat: 0.1 });
      const cap = (r, l, m, p) => F.malha(new THREE.CapsuleGeometry(r, l, 8, 20), m, p);
      for (const s of [-1, 1]) {
        g.add(cap(0.25, 1.5, calca, [s * 0.32, 1.1, 0]));
        const sap = cap(0.2, 0.32, preto, [s * 0.34, 0.18, 0.16]);
        sap.rotation.x = Math.PI / 2;
        g.add(sap);
      }
      const corpo = (this.corpo = new THREE.Group());
      g.add(corpo);
      // Camisa por dentro e jaleco aberto na frente, feitos girando um perfil.
      const perfil = [[0.62, 1.35], [0.66, 1.7], [0.6, 2.3], [0.7, 2.95], [0.72, 3.3], [0.55, 3.62], [0.26, 3.78]].map(([r, y]) => new THREE.Vector2(r, y));
      const cam = F.malha(new THREE.LatheGeometry(perfil, 40), camisa);
      cam.scale.set(0.96, 1, 0.66);
      const jp = [[0.86, 0.95], [0.76, 1.7], [0.68, 2.3], [0.77, 2.95], [0.79, 3.3], [0.62, 3.64], [0.34, 3.82]].map(([r, y]) => new THREE.Vector2(r, y));
      const jm = jaleco.clone();
      jm.side = THREE.DoubleSide;
      const jal = F.malha(new THREE.LatheGeometry(jp, 40, 0.42, Math.PI * 2 - 0.84), jm);
      jal.scale.set(1, 1, 0.72);
      const grav = F.malha(F.bloco(0.17, 1.15, 0.05, 0.05), F.plastico('#e0341f', { roughness: 0.7 }), [0, 3.05, 0.5]);
      grav.rotation.x = -0.06;
      corpo.add(cam, jal, grav, cap(0.2, 0.2, pele, [0, 3.86, 0]));
      for (const y of [1.6, 2.15]) corpo.add(F.malha(new THREE.SphereGeometry(0.045, 12, 10), preto, [0.42, y, 0.5]));

      const c = (this.cab = new THREE.Group());
      c.position.set(0, 4.12, 0.02);
      corpo.add(c);
      const crn = F.malha(new THREE.SphereGeometry(0.66, 40, 32), pele, [0, 0.42, 0]);
      crn.scale.set(0.9, 1.06, 0.92);
      const cab = F.malha(new THREE.SphereGeometry(0.7, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), cabelo, [0, 0.55, -0.07]);
      cab.scale.set(0.93, 0.98, 0.96);
      cab.rotation.x = -0.32;
      const topete = F.malha(new THREE.SphereGeometry(0.34, 24, 18), cabelo, [0.12, 1.08, 0.3]);
      topete.scale.set(1.35, 0.55, 0.8);
      const nariz = F.malha(new THREE.SphereGeometry(0.1, 20, 16), pele, [0, 0.34, 0.62]);
      nariz.scale.set(0.85, 1.05, 1.1);
      c.add(crn, cab, topete, nariz);
      for (const s of [-1, 1]) { const o = F.malha(new THREE.SphereGeometry(0.14, 20, 16), pele, [s * 0.6, 0.38, 0]); o.scale.set(0.5, 1, 0.8); c.add(o); }
      this.olhos = [];
      this.sobr = [];
      const arma = new THREE.TorusGeometry(0.185, 0.022, 10, 36);
      for (const s of [-1, 1]) {
        const o = new THREE.Group();
        o.position.set(s * 0.225, 0.47, 0.525);
        const br = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 18), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.25 }));
        br.scale.z = 0.5;
        const pup = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), new THREE.MeshStandardMaterial({ color: '#20110a', roughness: 0.1 }));
        pup.position.z = 0.05;
        o.add(br, pup);
        o.pup = pup;
        this.olhos.push(o);
        const oc = F.malha(arma, preto, [s * 0.225, 0.47, 0.63]);
        oc.rotation.y = s * 0.18;
        const sb = F.malha(new THREE.CapsuleGeometry(0.032, 0.17, 6, 10), cabelo, [s * 0.225, 0.74, 0.56]);
        sb.rotation.z = Math.PI / 2 - s * 0.16;
        sb.rotation.order = 'ZYX';
        this.sobr.push(sb);
        c.add(o, oc, sb);
      }
      const ponte = F.malha(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), preto, [0, 0.49, 0.65]);
      ponte.rotation.z = Math.PI / 2;
      this.boca = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 18), new THREE.MeshStandardMaterial({ color: '#5a1712', roughness: 0.5 }));
      this.boca.position.set(0, 0.12, 0.545);
      this.sorriso = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 10, 28, Math.PI * 0.62), this.boca.material);
      this.sorriso.rotation.z = Math.PI * 1.19;
      this.sorriso.position.set(0, 0.29, 0.6);
      c.add(ponte, this.boca, this.sorriso);

      this.bracos = [-1, 1].map((s) => {
        const b = { s, ombro: V(s * 0.78, 3.38, 0), alvo: V(s * 0.8, 1.9, 0.5), agora: V(s * 0.8, 1.9, 0.5), L1: 0.95, L2: 0.95 };
        b.sup = cap(0.19, 0.78, jaleco, [0, 0, 0]);
        b.inf = cap(0.165, 0.7, jaleco, [0, 0, 0]);
        b.mao = new THREE.Group();
        const palma = F.malha(new THREE.SphereGeometry(0.17, 20, 16), pele);
        palma.scale.set(0.85, 1.15, 0.6);
        b.dedo = cap(0.045, 0.24, pele, [0, 0.26, 0]);
        const pol = cap(0.045, 0.12, pele, [-s * 0.14, 0.08, 0]);
        pol.rotation.z = s * 0.7;
        b.mao.add(palma, b.dedo, pol);
        for (const k of [-1, 1]) b.mao.add(cap(0.042, 0.13, pele, [k * 0.08, 0.17, 0]));
        corpo.add(b.sup, b.inf, b.mao);
        return b;
      });
      this.olhar = V(0, 0, 0);
      this.rel = 0; this.voz = 0;
    }
    /* gesto: repouso | lousa | carro | voce | dedo | pensa. foco: ponto (mundo) da ação. */
    quadro(dt, gesto, voz, foco, camera) {
      this.rel += dt;
      const t = this.rel, k = 1 - Math.exp(-dt * 7);
      this.voz += (voz - this.voz) * (1 - Math.exp(-dt * 22));
      const v = this.voz, bal = Math.sin(t * 2.1) * 0.12, bal2 = Math.sin(t * 1.7 + 1) * 0.1;
      const loc = foco.clone().sub(this.g.position);
      const [E, D] = this.bracos;
      const fala = v > 0.05 ? 1 : 0.25;
      const solto = (s) => V(s * 0.62, 2.35 + (s > 0 ? bal : bal2) * fala + v * 0.18, 0.95);
      E.alvo.copy(solto(-1)); D.alvo.copy(solto(1));
      if (gesto === 'repouso') { E.alvo.set(-0.95, 1.65, 0.2); D.alvo.set(0.95, 1.65, 0.2); }
      if (gesto === 'lousa' || gesto === 'carro') {
        const dir = loc.clone().sub(D.ombro).normalize();
        D.alvo.copy(D.ombro).addScaledVector(dir, 1.84);
        D.alvo.y += bal * 0.4;
      }
      if (gesto === 'voce') { E.alvo.set(-1.05, 2.75 + bal, 1.0); D.alvo.set(1.05, 2.75 + bal2, 1.0); }
      if (gesto === 'dedo') D.alvo.set(0.95, 3.9 + bal * 0.5, 0.75);
      if (gesto === 'pensa') { D.alvo.set(0.22, 3.84, 0.78); E.alvo.set(0.3, 2.45, 0.8); }
      for (const b of this.bracos) {
        b.agora.lerp(b.alvo, k);
        const d = b.agora.clone().sub(b.ombro), L = Math.min(d.length(), b.L1 + b.L2 - 0.02);
        d.normalize();
        // Cotovelo por trigonometria (lei dos cossenos), dobrando para fora e para baixo.
        const pol = V(b.s * 0.5, -1, -0.35), ca = (b.L1 ** 2 + L * L - b.L2 ** 2) / (2 * b.L1 * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
        pol.addScaledVector(d, -pol.dot(d)).normalize();
        const cot = b.ombro.clone().addScaledVector(d, ca * b.L1).addScaledVector(pol, sa * b.L1), mao = b.ombro.clone().addScaledVector(d, L);
        const osso = (m, a, z) => { m.position.copy(a).add(z).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, z.clone().sub(a).normalize()); };
        osso(b.sup, b.ombro, cot); osso(b.inf, cot, mao);
        const dm = mao.clone().sub(cot).normalize();
        b.mao.position.copy(mao).addScaledVector(dm, 0.14);
        b.mao.quaternion.setFromUnitVectors(Y, gesto === 'dedo' && b.s > 0 ? Y : dm);
      }
      // Olha para a ação ao apontar, e para o aluno no resto do tempo.
      const p = gesto === 'lousa' || gesto === 'carro' ? foco.clone().lerp(camera, 0.35 + 0.35 * Math.sin(t * 0.9)) : camera.clone();
      p.sub(this.g.position).sub(V(0, 4.5, 0));
      const gy = F.limitar(Math.atan2(p.x, p.z), -0.95, 0.95), gx = F.limitar(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.3, 0.4);
      this.olhar.x += (gx - this.olhar.x) * k * 0.6;
      this.olhar.y += (gy - this.olhar.y) * k * 0.6;
      this.corpo.rotation.y = this.olhar.y * 0.3;
      this.corpo.position.y = Math.sin(t * 1.6) * 0.012;
      this.cab.rotation.set(this.olhar.x + v * 0.05 + Math.sin(t * 2.7) * 0.02 * fala, this.olhar.y * 0.7, Math.sin(t * 1.3) * 0.035 + (gesto === 'pensa' ? 0.12 : 0));
      const pisca = t % 3.7 < 0.13 ? 0.08 : 1;
      this.olhos.forEach((o) => { o.scale.y = pisca; o.pup.position.x = F.limitar((gy - this.olhar.y) * 0.1, -0.04, 0.04); });
      this.sobr.forEach((s) => (s.position.y = 0.74 + v * 0.045 + (gesto === 'pensa' || gesto === 'dedo' ? 0.05 : 0)));
      this.sorriso.visible = v < 0.14;
      this.boca.visible = !this.sorriso.visible;
      this.boca.scale.set(1.05 - v * 0.25, 0.13 + v * 0.62, 0.35);
    }
  };

  /* Lousa em que as linhas são escritas aos poucos. */
  F.Lousa = class {
    constructor(cena, x, y, z, w = 9, h = 4.5) {
      const mad = F.plastico('#8a4b20', { roughness: 0.6, clearcoat: 0.2 });
      cena.add(F.malha(F.bloco(w + 0.4, h + 0.4, 0.22, 0.08), mad, [x, y, z - 0.13]));
      cena.add(F.malha(F.bloco(w * 0.7, 0.1, 0.4, 0.04), mad, [x, y - h / 2 - 0.2, z + 0.12]));
      for (const s of [-1, 1]) cena.add(F.malha(new THREE.CylinderGeometry(0.09, 0.09, y + h / 2, 14), mad, [x + s * w * 0.42, (y + h / 2) / 2, z - 0.32]));
      this.cv = document.createElement('canvas');
      this.cv.width = 1440; this.cv.height = Math.round((1440 * h) / w);
      this.tx = new THREE.CanvasTexture(this.cv);
      this.tx.encoding = THREE.sRGBEncoding; this.tx.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tx }));
      m.position.set(x, y, z);
      cena.add(m);
      this.ponta = V(x, y, z);
      Object.assign(this, { x, y, z, w, h, ult: null });
    }
    // linhas: textos já cortados no ponto em que o giz está
    escrever(linhas) {
      const ch = linhas.join('\n');
      if (ch === this.ult) return;
      this.ult = ch;
      const c = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height, passo = Math.min(170, (H - 50) / Math.max(1, linhas.length));
      c.fillStyle = '#20242c'; c.fillRect(0, 0, W, H);
      c.textBaseline = 'middle';
      linhas.forEach((l, i) => {
        let tam = Math.min(132, passo * 0.86);
        const fonte = () => (c.font = `${tam}px "Patrick Hand", "Comic Sans MS", cursive`);
        fonte();
        const larg = c.measureText(l).width;
        if (larg > W - 120) { tam *= (W - 120) / larg; fonte(); }
        c.fillStyle = '#f6f4ea';
        const y = 40 + passo * (i + 0.5);
        c.fillText(l, 60, y);
        if (i === linhas.length - 1) this.ponta.set(this.x - this.w / 2 + ((60 + c.measureText(l).width) / W) * this.w, this.y + this.h / 2 - (y / H) * this.h, this.z);
      });
      this.tx.needsUpdate = true;
    }
  };

  /* Tocador. trechos: [{ nome, dur, audio?, boca?, falas: [[t, texto]] }]. aoPintar(i, t) desenha a cena.
     Sem arquivo de áudio, usa a voz do próprio navegador e espera cada frase terminar. */
  F.tocador = (el, trechos, { aoPintar }) => {
    el.innerHTML = `<div class="legenda" aria-live="off"><p></p></div>
      <div class="tempo"><button class="principal" data-a="tocar">Ouvir o professor</button><button data-a="ant">Trecho anterior</button><button data-a="prox">Próximo trecho</button>
      <label class="escolha">Fala <select id="prof-vel"><option value="0.8">Mais lenta</option><option value="1" selected>Normal</option><option value="1.25">Mais rápida</option><option value="1.5">1,5 vez</option></select></label></div>
      <div class="slider" style="margin-top:14px"><label for="prof-t"></label><output for="prof-t"></output><input type="range" id="prof-t" min="0" step="0.05" value="0"></div>
      <div class="linha capitulos">${trechos.map((k, i) => `<button data-i="${i}">${k.nome}</button>`).join('')}</div>`;
    const leg = el.querySelector('.legenda p'), bt = el.querySelector('[data-a=tocar]'), vel = el.querySelector('select'), sl = el.querySelector('input'), rot = el.querySelector('.slider label'), out = el.querySelector('output');
    const au = new Audio(), syn = window.speechSynthesis;
    au.preload = 'auto';
    let i = 0, T = 0, carregando = false, toca = false, frase = -1, falando = false, antes = 0, fim = null, comecou = false;
    const k = () => trechos[i], real = () => k().audio && !k().falhou;
    const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const qual = () => { let n = 0; k().falas.forEach(([t], j) => { if (T >= t - 0.05) n = j; }); return n; };
    const calar = () => { falando = false; frase = -1; syn?.cancel(); };
    const falar = (n) => {
      frase = n;
      if (!syn || !window.SpeechSynthesisUtterance) return;
      const u = new SpeechSynthesisUtterance((k().falas[n][2] || k().falas[n][1])), pt = syn.getVoices().filter((v) => /^pt/i.test(v.lang));
      u.lang = 'pt-BR'; u.rate = +vel.value;
      u.voice = pt.find((v) => /BR/i.test(v.lang)) || pt[0] || null;
      falando = u;
      const acabou = () => { if (falando === u) falando = false; };
      u.onend = u.onerror = acabou;
      setTimeout(acabou, 15000 / u.rate); // nunca trava se o navegador não avisar o fim
      syn.speak(u);
    };
    const mostrar = () => {
      const f = k().falas[qual()][1];
      if (leg.textContent !== f) leg.textContent = f;
      sl.max = k().dur; sl.value = T;
      rot.textContent = `${i + 1} de ${trechos.length}: ${k().nome}`;
      out.textContent = `${mmss(T)} de ${mmss(k().dur)}`;
      bt.textContent = toca ? 'Pausar' : comecou ? 'Continuar' : 'Ouvir o professor';
      el.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i));
    };
    const ir = (n, t = 0) => {
      i = F.limitar(n, 0, trechos.length - 1); T = t; fim = null;
      calar(); au.pause();
      if (toca) tocar(); else mostrar();
    };
    // Baixa o arquivo inteiro antes: assim dá para pular a qualquer ponto em qualquer servidor.
    const baixar = (q) => (q.url = q.url || fetch(q.audio).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))).catch(() => q.audio));
    const tocar = async () => {
      toca = comecou = true; antes = performance.now();
      mostrar();
      if (real()) {
        const q = k();
        if (au.dataset.i !== String(i)) {
          carregando = true;
          const url = await baixar(q);
          carregando = false;
          if (!toca || k() !== q) return; // o aluno pausou ou trocou de trecho enquanto baixava
          au.src = url; au.dataset.i = i;
        }
        if (Math.abs(au.currentTime - T) > 0.05) au.currentTime = T;
        if (trechos[i + 1]?.audio) baixar(trechos[i + 1]);
        au.playbackRate = +vel.value;
        au.play().catch((e) => { if (e.name === 'NotSupportedError') k().falhou = true; else if (e.name === 'NotAllowedError') { toca = false; mostrar(); } });
      }
      mostrar();
    };
    const pausar = () => { toca = false; au.pause(); calar(); mostrar(); };
    au.onerror = () => { if (au.src) { k().falhou = true; antes = performance.now(); } };
    const passo = () => {
      if (!toca) return;
      if (real() && (carregando || au.dataset.i !== String(i) || au.seeking)) { antes = performance.now(); return; }
      const agora = performance.now(), dt = ((agora - antes) / 1000) * +vel.value;
      antes = agora;
      if (fim !== null) { // respiro entre um trecho e outro
        fim -= dt;
        if (fim > 0) return;
        if (i < trechos.length - 1) return ir(i + 1);
        fim = null; toca = false; comecou = false; T = k().dur;
        return mostrar();
      }
      if (real()) T = au.currentTime;
      else {
        const n = qual(), lim = k().falas[n + 1]?.[0] ?? k().dur;
        if (n !== frase) falar(n);
        T = falando ? Math.min(T + dt, lim - 0.06) : T + dt;
      }
      if (real() ? au.ended : T >= k().dur) { T = k().dur; calar(); fim = 0.7; }
      mostrar();
    };
    const rel = setInterval(passo, 60);
    if (trechos[0].audio) baixar(trechos[0]); // pronto antes do primeiro toque, como o iPhone exige
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.i) { toca = true; ir(+b.dataset.i); }
      if (b.dataset.a === 'tocar') { if (toca) pausar(); else if (T >= k().dur - 0.05) { toca = true; ir(i === trechos.length - 1 ? 0 : i); } else tocar(); }
      if (b.dataset.a === 'ant') ir(T > 3 ? i : i - 1);
      if (b.dataset.a === 'prox') ir(i + 1);
    });
    sl.addEventListener('input', () => ir(i, +sl.value));
    vel.addEventListener('change', () => { au.playbackRate = +vel.value; if (!real()) calar(); });
    mostrar();
    return {
      // Volume da voz neste instante, de 0 a 1.
      voz() {
        if (!toca || fim !== null) return 0;
        if (real()) return +(k().boca?.[Math.floor(T * 20)] ?? 0) / 9;
        return falando ? 0.35 + 0.35 * Math.abs(Math.sin(performance.now() / 75)) * Math.abs(Math.sin(performance.now() / 210)) : 0;
      },
      // Tempo contínuo para a animação ficar lisa entre atualizações do áudio.
      pintar() { aoPintar(i, real() && toca && fim === null && !carregando && !au.seeking && au.dataset.i === String(i) ? au.currentTime : T); },
      ir: (n, t) => { toca = false; ir(n, t); },
      destruir() { clearInterval(rel); toca = false; au.pause(); au.removeAttribute('src'); syn?.cancel(); },
    };
  };
})();
