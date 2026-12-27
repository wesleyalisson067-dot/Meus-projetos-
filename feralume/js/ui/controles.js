// Controles: toque (analógico dinâmico, câmera, botões), teclado + mouse e controle físico.
// Uso: chame `controles.atualizar(dt)` UMA vez no começo do quadro; depois leia mov, cam, botao(), apertou(), soltou().
//  mov {x,y}: x direita+, y frente+ (módulo 0..1). cam {dx,dy}: radianos deste quadro (dx+ gira para a direita, dy+ olha para baixo). cam.zoom: -1..1 (pinça/roda).
//  Segurar "atacar" por 0,3 s dispara também "pesado". Analógico empurrado até o fim liga "correr".
//  Arrastar o dedo a partir de um botão de poder, ataque ou bloqueio também move a câmera (mira sem soltar o botão).
import { OP, cl, el, icone, vibrar, tocavel } from './nucleo.js';
import { adaptacao } from './povos_ui.js';

export const ACOES = ['atacar', 'pesado', 'esquiva', 'pular', 'agachar', 'bloquear', 'interagir', 'eliminar', 'travar', 'poder1', 'poder2', 'poder3', 'poder4', 'habilidade', 'montar', 'olhoFera', 'arma', 'cura', 'assobiar', 'mapa', 'inventario', 'habilidades', 'missoes', 'pausa', 'correr'];
export const NOMES = { atacar: 'Atacar', pesado: 'Golpe pesado', esquiva: 'Esquivar', pular: 'Pular e subir', agachar: 'Agachar', bloquear: 'Bloquear e aparar', interagir: 'Interagir', eliminar: 'Eliminar', travar: 'Travar alvo', poder1: 'Poder 1', poder2: 'Poder 2', poder3: 'Poder 3', poder4: 'Poder 4', habilidade: 'Dom do povo', montar: 'Montar', olhoFera: 'Olho de fera', arma: 'Trocar arma', cura: 'Beber poção', assobiar: 'Assobiar', mapa: 'Mapa', inventario: 'Inventário', habilidades: 'Habilidades', missoes: 'Missões', pausa: 'Pausa', correr: 'Correr', frente: 'Andar para a frente', tras: 'Andar para trás', esquerda: 'Andar para a esquerda', direita: 'Andar para a direita' };
export const TECLAS = { frente: 'KeyW', tras: 'KeyS', esquerda: 'KeyA', direita: 'KeyD', correr: 'ShiftLeft', pular: 'Space', agachar: 'KeyC', esquiva: 'KeyQ', atacar: 'Mouse0', bloquear: 'Mouse2', pesado: 'KeyT', travar: 'Mouse1', interagir: 'KeyE', eliminar: 'KeyF', habilidade: 'KeyX', assobiar: 'KeyB', poder1: 'Digit1', poder2: 'Digit2', poder3: 'Digit3', poder4: 'Digit4', olhoFera: 'KeyV', arma: 'KeyR', montar: 'KeyG', cura: 'KeyH', mapa: 'KeyM', inventario: 'KeyI', habilidades: 'KeyK', missoes: 'KeyJ', pausa: 'Escape' };
const EXTRA = { ArrowUp: 'frente', ArrowDown: 'tras', ArrowLeft: 'esquerda', ArrowRight: 'direita', Tab: 'travar', KeyP: 'pausa' };
const PAD = { 0: 'pular', 1: 'esquiva', 2: 'atacar', 3: 'interagir', 5: 'agachar', 6: 'bloquear', 7: 'pesado', 8: 'mapa', 9: 'pausa', 10: 'correr', 11: 'travar', 12: 'olhoFera', 13: 'montar', 14: 'arma', 15: 'cura' };
const PAD_LB = { 0: 'poder1', 1: 'poder2', 2: 'poder3', 3: 'poder4', 5: 'habilidade' }; // com LB (4) segurado
const PADTXT = { pular: 'A', esquiva: 'B', atacar: 'X', interagir: 'Y', eliminar: 'Y', agachar: 'RB', bloquear: 'LT', pesado: 'RT', travar: 'R3', olhoFera: 'Cima', montar: 'Baixo', arma: 'Esq.', cura: 'Dir.', habilidade: 'LB+RB', poder1: 'LB+A', poder2: 'LB+B', poder3: 'LB+X', poder4: 'LB+Y' };
const TXT = { Mouse0: 'Clique', Mouse1: 'Roda', Mouse2: 'Clique dir.', Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', AltLeft: 'Alt', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter', ArrowUp: 'Cima', ArrowDown: 'Baixo', ArrowLeft: 'Esquerda', ArrowRight: 'Direita', Backquote: "'", Comma: ',', Period: '.' };
export const textoTecla = c => TXT[c] || String(c || '').replace(/^(Key|Digit|Numpad)/, '');
const BT = [ // nome, ícone, classe
  ['atacar', 'espada', 'g'], ['esquiva', 'esquiva', ''], ['pular', 'pular', ''], ['bloquear', 'bloquear', ''], ['agachar', 'agachar', 'p'],
  ['poder1', 'raio', 'pd'], ['poder2', 'fogo', 'pd'], ['poder3', 'agua', 'pd'], ['poder4', 'luz', 'pd'], ['habilidade', 'patas', 'hb'],
  ['travar', 'travar', 'p'], ['cura', 'pocao', 'p'], ['arma', 'arma', 'p'], ['montar', 'montar', 'p'], ['olhoFera', 'olhoFera', 'p']];
const ARRASTA = new Set(['atacar', 'bloquear', 'poder1', 'poder2', 'poder3', 'poder4', 'habilidade', 'pesado']);

export class Controles {
  constructor(J, raiz) {
    this.J = J; this.mov = { x: 0, y: 0 }; this.cam = { dx: 0, dy: 0, zoom: 0 }; this.modo = tocavel() ? 'toque' : 'teclado'; this._ativo = false;
    this.seg = new Set(); this._ap = new Set(); this._so = new Set(); this._apP = new Set(); this._soP = new Set(); // segurados, apertados e soltos (este quadro / pendentes)
    this._acx = this._acy = this._acz = 0; this._tec = new Set(); this._pad = new Set(); this._tq = new Map(); this._tAt = -1; this._corre = false; this.contextos = [];
    this.mapaTeclas(); this.montar(raiz); this.ligar();
  }
  mapaTeclas() { const t = { ...TECLAS, ...OP.teclas }; this._mt = { ...EXTRA }; for (const a in t) this._mt[t[a]] = a; this.teclas = t; }
  definirTecla(acao, cod) { const t = { ...TECLAS, ...OP.teclas }, ant = Object.keys(t).find(a => t[a] === cod); const n = { ...OP.teclas, [acao]: cod }; if (ant && ant !== acao) n[ant] = t[acao]; OP.teclas = n; this.mapaTeclas(); return n; }
  // texto do botão/tecla de uma ação para o aparelho em uso ('' no toque)
  tecla(a) { return this.modo === 'toque' ? '' : this.modo === 'controle' ? (PADTXT[a] || '') : textoTecla(this.teclas[a]); }
  montar(raiz) {
    const r = this.r = el('controles', `<div class="alav repouso"><i></i></div>`, raiz); this.alav = r.firstChild; this.pino = this.alav.firstChild; this.b = {};
    for (const [n, ic, c] of BT) { const b = this.b[n] = el(`bc b-${n} ${c}`, `<svg class="anel" viewBox="0 0 48 48"><circle class="tr" cx="24" cy="24" r="22.4"/><circle class="rc" cx="24" cy="24" r="22.4" pathLength="100"/></svg><span class="icx">${icone(ic)}</span><b class="cd"></b><kbd></kbd>`, r); b.dataset.b = n; b._rc = b.querySelector('.rc'); b._cd = b.querySelector('.cd'); b._k = b.querySelector('kbd'); b._ic = b.querySelector('.icx'); b.setAttribute('aria-label', NOMES[n]); }
    this.ctx = el('contextos', '', r); this.rotulos();
  }
  rotulos() { for (const n in this.b) this.b[n]._k.textContent = this.tecla(n); if (this.contextos.length) this.contexto(this.contextos, true); }
  icone(n, ic, nome) { const b = this.b[n]; if (!b || b._i === ic) return; b._i = ic; b._ic.innerHTML = icone(ic); if (nome) b.setAttribute('aria-label', nome); }
  visivel(n, v) { const b = this.b[n]; if (b && b._v !== v) { b._v = v; b.classList.toggle('oculto', !v); if (!v) this.solta(n); } }
  recarga(n, k, seg = 0, pode = true) { // k: 0 pronto, 1 acabou de usar
    const b = this.b[n]; if (!b) return; const q = Math.round(cl(k) * 50), s = seg > 0 ? (seg < 1 ? '1' : '' + Math.ceil(seg)) : '';
    if (b._q !== q) { b._rc.style.strokeDashoffset = q * 2; b.classList.toggle('rec', q > 0); if (b._q > 0 && q === 0) { b.classList.remove('pronto'); void b.offsetWidth; b.classList.add('pronto'); } b._q = q; }
    if (b._s !== s) { b._s = s; b._cd.textContent = s; } if (b._p !== pode) { b._p = pode; b.classList.toggle('sem', !pode); }
  }
  // adapta botões ao povo: ícone do salto, corrida, dom próprio, se monta ou escala
  povo(id, dados) {
    const a = this.adapt = adaptacao(id, dados); this.icone('pular', a.pular[0], a.pular[1]); this.icone('agachar', a.agachar[0], a.agachar[1]); this.icone('habilidade', a.dom[0], a.dom[1]); this.podeMontar = a.monta;
    this.visivel('montar', a.monta); NOMES.pular = a.pular[1]; NOMES.agachar = a.agachar[1]; NOMES.habilidade = a.dom[1]; NOMES.correr = a.correr[1]; return a;
  }
  // [{acao:'interagir', texto:'Falar com Teo', icone:'npc'}]: até 3 opções perto do polegar direito. Só redesenha se mudar.
  contexto(l = [], forca) {
    l = l.slice(0, 3); const k = l.map(c => c.acao + c.texto).join('|') + this.modo; if (k === this._kc && !forca) return; this._kc = k; this.contextos = l;
    this.ctx.innerHTML = l.map((c, i) => `<div class="ctx ${i ? '' : 'pri'} ${c.acao === 'eliminar' ? 'mortal' : ''}" data-b="${c.acao}">${icone(c.icone || (c.acao === 'eliminar' ? 'eliminar' : 'interagir'))}<span></span>${this.modo === 'toque' ? '' : `<kbd>${this.tecla(c.acao)}</kbd>`}</div>`).join('');
    [...this.ctx.children].forEach((e, i) => e.children[1].textContent = l[i].texto);
  }
  get ativo() { return this._ativo; }
  set ativo(v) { if (v === this._ativo) return; this._ativo = v; this.r.classList.toggle('ligado', v); this.limpar(); if (!v) document.exitPointerLock?.(); }
  limpar() { for (const a of this.seg) this._soP.add(a); this.seg.clear(); this._tec.clear(); this._pad.clear(); this._corre = this._hc = false; for (const p of this._tq.values()) p.b?.classList.remove('on'); this._tq.clear(); this._acx = this._acy = this._acz = 0; this.mov.x = this.mov.y = 0; this.soltaAlav(); this._tAt = -1; }
  aperta(a) { if (!a || this.seg.has(a)) return; this.seg.add(a); this._apP.add(a); if (a === 'atacar') this._tAt = 0; if (this.modo !== 'teclado') vibrar(a === 'atacar' ? 9 : 6); }
  solta(a) { if (this.seg.delete(a)) { this._soP.add(a); if (a === 'atacar') { this._tAt = -1; this.solta('pesado'); } } }
  botao(n) { return this.seg.has(n); }
  apertou(n) { return this._ap.has(n); }
  soltou(n) { return this._so.has(n); }
  consumir(n) { this._ap.delete(n); }
  modoDe(m) { if (m === this.modo) return; this.modo = m; document.documentElement.dataset.modo = m; this.rotulos(); this.J.ui?.trocouModo?.(m); }
  soltaAlav() { this.alav.className = 'alav repouso'; this.alav.style.transform = ''; this.pino.style.transform = ''; }
  ligar() {
    const r = this.r, Q = this._tq; document.documentElement.dataset.modo = this.modo;
    r.addEventListener('pointerdown', e => {
      if (!this._ativo) return; if (e.pointerType === 'mouse') { if (!tocavel()) return; } else this.modoDe('toque'); e.preventDefault();
      const b = e.target.closest?.('[data-b]'), p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { r.setPointerCapture(e.pointerId); } catch { }
      if (b) { p.t = 'b'; p.a = b.dataset.b; p.b = b; b.classList.add('on'); this.aperta(p.a); }
      else if (e.clientX < innerWidth * .42 && ![...Q.values()].some(q => q.t === 'a')) {
        p.t = 'a'; const R = p.R = this.alav.offsetWidth / 2 || 60, m = R + 8; p.x0 = cl(p.x, m, innerWidth); p.y0 = cl(p.y, m, innerHeight - m); // origem onde o dedo pousou, sem sair da tela
        this.alav.className = 'alav'; this.alav.style.transform = `translate(${p.x0 - R}px,${p.y0 - R}px)`; this.moveAlav(p);
      } else p.t = 'c';
      Q.set(e.pointerId, p);
    });
    r.addEventListener('pointermove', e => {
      const p = Q.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (p.t === 'a') return this.moveAlav(p);
      const cs = [...Q.values()].filter(q => q.t === 'c'); if (p.t === 'c' && cs.length === 2) { const [a, b] = cs, d = Math.hypot(a.x - b.x, a.y - b.y); if (this._pin) this._acz += (this._pin - d) / 120; this._pin = d; return; }
      if (p.t === 'c' || ARRASTA.has(p.a)) this.gira(dx, dy, 3.4 / innerWidth * (.35 + 1.3 * OP.sensToque));
    });
    const fim = e => { const p = Q.get(e.pointerId); if (!p) return; Q.delete(e.pointerId); this._pin = 0; if (p.t === 'a') { this.mov.x = this.mov.y = 0; this._corre = false; this.soltaAlav(); } else if (p.t === 'b') { p.b.classList.remove('on'); this.solta(p.a); } else { const t = performance.now(); if (Math.hypot(p.x - p.x0, p.y - p.y0) < 12) { if (t - (this._tt || 0) < 300) { this._apP.add('travar'); this._soP.add('travar'); this._tt = 0; } else this._tt = t; } } };
    r.addEventListener('pointerup', fim); r.addEventListener('pointercancel', fim); r.addEventListener('contextmenu', e => e.preventDefault());
    // teclado e mouse
    addEventListener('keydown', e => { if (!this._ativo || e.target.tagName === 'INPUT') return; const a = this._mt[e.code]; if (!a) return; e.preventDefault(); if (e.repeat) return; this.modoDe('teclado'); this._tec.add(a); if (!['frente', 'tras', 'esquerda', 'direita'].includes(a)) this.aperta(a); });
    addEventListener('keyup', e => { const a = this._mt[e.code]; if (!a) return; this._tec.delete(a); this.solta(a); });
    const alvo = () => this.J.renderer?.domElement || document.body;
    addEventListener('mousedown', e => {
      if (!this._ativo || tocavel()) return; this.modoDe('teclado');
      if (!document.pointerLockElement) { try { const q = alvo().requestPointerLock?.(); q?.catch?.(() => { }); } catch { } if (!this.semTrava) return; }
      const a = this._mt['Mouse' + e.button]; if (a) { e.preventDefault(); this.aperta(a); }
    });
    addEventListener('mouseup', e => this.solta(this._mt['Mouse' + e.button]));
    addEventListener('mousemove', e => { if (this._ativo && document.pointerLockElement) this.gira(cl(e.movementX, -200, 200), cl(e.movementY, -200, 200), .0011 * (.35 + 2.2 * OP.sensibilidade)); });
    addEventListener('wheel', e => { if (this._ativo && !tocavel()) this._acz += Math.sign(e.deltaY) * .25; }, { passive: true });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this._ativo && this.modo === 'teclado' && !tocavel()) this.J.ui?.perdeuMouse?.(); });
    addEventListener('blur', () => this.limpar()); document.addEventListener('visibilitychange', () => document.hidden && this.limpar());
  }
  gira(dx, dy, k) { this._acx += dx * k; this._acy += dy * k * .8 * (OP.inverterY ? -1 : 1); }
  moveAlav(p) {
    let dx = p.x - p.x0, dy = p.y - p.y0, d = Math.hypot(dx, dy), R = p.R * .82; if (d > R * 1.25) { const k = 1 - R * 1.25 / d; p.x0 += dx * k; p.y0 += dy * k; dx = p.x - p.x0; dy = p.y - p.y0; d = R * 1.25; this.alav.style.transform = `translate(${p.x0 - p.R}px,${p.y0 - p.R}px)`; } // a base segue o polegar
    const f = Math.min(d, R), ux = d ? dx / d : 0, uy = d ? dy / d : 0, m = f / R, z = .14, v = m < z ? 0 : (m - z) / (1 - z); this.pino.style.transform = `translate(${ux * f}px,${uy * f}px)`;
    this.mov.x = ux * v; this.mov.y = -uy * v; const c = m > .96; if (c !== this._corre) { this._corre = c; this.alav.classList.toggle('correndo', c); if (c) vibrar(5); }
  }
  lerPad(dt) {
    let g = null; for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.buttons.length > 11) { g = p; break; } if (!g) return null;
    const z = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, a = g.axes, lb = g.buttons[4]?.pressed, novo = this._pn ||= new Set(); novo.clear();
    g.buttons.forEach((b, i) => { if (!(b.pressed || b.value > .4)) return; const n = (lb && PAD_LB[i]) || PAD[i]; if (n) novo.add(n); });
    if (novo.has('interagir') && this.contextos[0]) { novo.delete('interagir'); novo.add(this.contextos[0].acao); }
    const mx = z(a[0] || 0), my = -z(a[1] || 0), cx = z(a[2] || 0), cy = z(a[3] || 0); if (novo.size || mx || my || cx || cy) this.modoDe('controle');
    if (!this._ativo) return { novo, mx, my }; for (const n of novo) if (!this._pad.has(n)) { if (n === 'correr') this._hc = !this._hc; else this.aperta(n); }
    for (const n of this._pad) if (!novo.has(n)) this.solta(n); [this._pad, this._pn] = [novo, this._pad];
    const s = dt * 3.4 * (.5 + OP.sensibilidade); this._acx += cx * Math.abs(cx) * s; this._acy += cy * Math.abs(cy) * s * .7 * (OP.inverterY ? -1 : 1);
    return { mx, my };
  }
  atualizar(dt = 1 / 60) {
    if (this._tAt >= 0) { this._tAt += dt; if (this._tAt > .3) { this._tAt = -1; this.aperta('pesado'); } }
    const pad = this.lerPad(dt); if (!this._ativo) { this.cam.dx = this.cam.dy = this.cam.zoom = 0; this._ap.clear(); this._so.clear(); return this.padMenu(pad, dt); }
    let corre = this._corre; if (this.modo === 'teclado') { const T = this._tec; let x = T.has('direita') - T.has('esquerda'), y = T.has('frente') - T.has('tras'); const l = Math.hypot(x, y) || 1; this.mov.x = x / l; this.mov.y = y / l; corre = T.has('correr'); }
    else if (this.modo === 'controle') { const l = Math.max(1, Math.hypot(pad?.mx || 0, pad?.my || 0)); this.mov.x = (pad?.mx || 0) / l; this.mov.y = (pad?.my || 0) / l; if (!this.mov.x && !this.mov.y) this._hc = false; corre = this._hc; }
    if (corre && !this.seg.has('correr')) { this.seg.add('correr'); this._apP.add('correr'); } else if (!corre && this.seg.has('correr')) this.solta('correr');
    this.cam.dx = this._acx; this.cam.dy = this._acy; this.cam.zoom = cl(this._acz, -1, 1); this._acx = this._acy = this._acz = 0;
    let t = this._ap; this._ap = this._apP; this._apP = t; t.clear(); t = this._so; this._so = this._soP; this._soP = t; t.clear();
  }
  // controle físico dentro das telas: direcional move o foco, A confirma, B volta, LB/RB trocam de aba
  padMenu(p, dt) {
    if (!p?.novo) { this._pm = null; return; } const n = p.novo, u = this.J.ui, ant = this._pm || new Set(), ap = k => n.has(k) && !ant.has(k); this._rep = (this._rep || 0) - dt;
    const dx = n.has('cura') || p.mx > .6 ? 1 : n.has('arma') || p.mx < -.6 ? -1 : 0, dy = n.has('montar') || p.my < -.6 ? 1 : n.has('olhoFera') || p.my > .6 ? -1 : 0;
    if (!dx && !dy) this._rep = 0; else if (this._rep <= 0) { u?.navegar?.(dx, dx ? 0 : dy); this._rep = .18; }
    if (ap('pular')) document.activeElement?.click?.(); if (ap('esquiva')) u?.voltar?.(); if (ap('agachar')) u?.aba?.(1); if (ap('bloquear')) u?.aba?.(-1); if (ap('pausa')) u?.voltar?.(true); this._pm = new Set(n);
  }
}
