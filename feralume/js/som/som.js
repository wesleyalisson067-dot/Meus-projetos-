/* SOM — class Som(J). Uso do líder: J.som = new Som(J). O resto é automático: espera o primeiro toque para abrir o áudio
   e, num relógio próprio, lê o jogo (J) para escolher música, ambiente, bichos, cascos e poderes.
   API: iniciar() · tocar(nome,{pos,vol,tom}) · passo(solo,forca,pos) · musica(estado) · bioma(id,{noite,clima,dentro,agua}) · ouvinte(camera) · volume
   Volumes vêm das opções (volume, musica, efeitos, vozes). Tudo sintetizado: efeitos.js e musica.js. */
import { OP, aoMudar } from '../ui/nucleo.js';
import { LUGARES } from '../mapa.js';
import { EFEITOS, PASSOS, ELEMENTO, falaHumana, amostraVoz, fera, fonteRuido, ru, to, sorte } from './efeitos.js';
import { TEMAS, colcheia } from './musica.js';

const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const ALCANCE = 55;
const TEMA_LUGAR = { cidade: 'vila', vila: 'vila', posto: 'vila', acampamento: 'vila', fortaleza: 'fortaleza', altar: 'torre', templo: 'sagrado', ruina: 'sagrado', arena: 'sagrado', ninho: 'sagrado' };
const TOM = { floresta: -3, picos: -5, brasas: -7, deserto: 2, pantano: -4, costa: 3, elfo: 5, anao: -5, chacal: 2, naga: -2, minotauro: -7, centauro: -2, satiro: 3 };

export class Som {
  constructor(J = null, op = {}) {
    this.J = J; if (J) J.som = this; this.c = null; this.estado = 'menu'; this.pedido = null; this.tema = null; this.ult = {}; this.fim = []; this.amb = { dentro: false, noite: 0, clima: 'limpo', id: 'campina', agua: 0, mar: 0 }; this.cam = J?.camera || null; this.tCombate = 0; this.tAmb = 0; this.tCasco = 0;
    if (op.ctx) { this.montar(op.ctx); return; } // testes (OfflineAudioContext)
    const toque = () => this.iniciar(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, toque, { capture: true, passive: true });
    aoMudar(() => this.volumes());
    document.addEventListener('visibilitychange', () => { if (this.c) document.hidden ? this.c.suspend() : this.c.resume(); });
  }
  get volume() { return OP.volume; } set volume(v) { OP.volume = cl(v); this.volumes(); }
  iniciar() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.montar(new AC({ latencyHint: 'interactive' })); } catch (e) { console.warn('som', e); return; }
    this.c.resume?.().catch(() => { });
    let ant = performance.now(); this.relogio = setInterval(() => { const t = performance.now(), dt = Math.min(.5, (t - ant) / 1000); ant = t; try { this.atualizar(dt); } catch (e) { if (!this.erro) console.warn('som', this.erro = e); } }, 90);
  }
  montar(c) {
    this.c = c;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .25;
    const lim = c.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) k[i] = Math.tanh((i / 512 - 1) * 1.3) * .97; lim.curve = k; // nunca passa de 1
    comp.connect(lim); lim.connect(c.destination);
    const bus = (d = comp) => { const g = c.createGain(); g.connect(d); return g; };
    this.geral = bus(); this.bM = bus(this.geral); this.bE = bus(this.geral); this.bV = bus(this.geral); this.bA = bus(this.bE); this.volumes();
    // ambientes contínuos: ruído filtrado com ganho ajustado conforme o lugar
    const laco = (tipo, f, q) => { const s = fonteRuido(c), b = c.createBiquadFilter(), g = c.createGain(); b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.bA); s.start(0, sorte(0, 1.9)); return { g: g.gain, f: b.frequency }; };
    this.L = { vento: laco('bandpass', 420, .9), chuva: laco('highpass', 2600, .5), chuvaGrave: laco('lowpass', 500, .5), agua: laco('bandpass', 750, .8), mar: laco('lowpass', 600, .7) };
  }
  volumes() { if (!this.c) return; const v = (g, x) => g.gain.setTargetAtTime(cl(x), this.c.currentTime, .05); this.geral.gain.setTargetAtTime(cl(OP.volume) * 1.7, this.c.currentTime, .05); v(this.bM, OP.musica); v(this.bE, OP.efeitos); v(this.bV, OP.vozes); }
  ouvinte(cam) { this.cam = cam; }
  // saída com volume, distância e lado conforme a câmera
  _saida(pos, vol, bus) {
    let v = vol, pan = 0; const m = this.cam?.matrixWorld?.elements;
    if (pos && m) { const dx = pos.x - m[12], dy = (pos.y || 0) - m[13], dz = pos.z - m[14], d = Math.hypot(dx, dy, dz); if (d > ALCANCE) return null; v *= 1 / (1 + Math.max(0, d - 4) * .12) * cl((ALCANCE - d) / 10); if (d > 1) pan = cl((dx * m[0] + dy * m[1] + dz * m[2]) / d, -1, 1) * .8; }
    if (v < .005) return null;
    const g = this.c.createGain(); g.gain.value = v; let fim = g;
    if (pan && this.c.createStereoPanner) { const p = this.c.createStereoPanner(); p.pan.value = pan; g.connect(p); fim = p; }
    fim.connect(bus); return g;
  }
  _cabe(chave, dur = .6, min = .045) { const t = this.c.currentTime; if (t - (this.ult[chave] ?? -9) < min) return false; this.fim = this.fim.filter(f => f > t); if (this.fim.length > 28) return false; this.ult[chave] = t; this.fim.push(t + dur); return true; }
  tocar(nome, { pos = null, vol = 1, tom = 1 } = {}) {
    if (!this.c || (this.c.state !== 'running' && this.c.startRendering === undefined) || !nome) return;
    if (!this._cabe(nome)) return; const t = this.c.currentTime + .005;
    let m;
    if ((m = /^voz_(masc|fem)_(\w+)$/.exec(nome))) { const o = this._saida(pos, vol, this.bV); if (o) falaHumana(this.c, o, t, m[1], m[2], tom); }
    else if (nome === 'voz_dor') { const o = this._saida(pos, vol * .9, this.bV); if (o) falaHumana(this.c, o, t, this._fem() ? 'fem' : 'masc', 'dor', tom); }
    else if (nome.startsWith('voz_')) { const o = this._saida(pos, vol, this.bV); if (o) amostraVoz(this.c, o, t, nome.slice(4), tom); }
    else if ((m = /^fera_(.+)_(\w+)$/.exec(nome))) { const o = this._saida(pos, vol, this.bE); if (o) fera(this.c, o, t, m[1], m[2]); }
    else { const f = EFEITOS[nome]; if (!f) return; const o = this._saida(pos, vol, this.bE); if (o) f(this.c, o, t, tom * sorte(.94, 1.06)); }
  }
  _fem() { const p = this.J?.jogador?.pessoa; return (p?.cfg?.corpo?.fem ?? p?.corpo?.p?.fem ?? 0) > .5; }
  passo(solo, forca = 1, pos = null) {
    if (!this.c || !this._cabe('passo', .2, .08)) return;
    const o = this._saida(pos, cl(forca, 0, 1.5) * .55, this.bE); if (o) (PASSOS[solo] || PASSOS.terra)(this.c, o, this.c.currentTime + .005, sorte(.88, 1.14));
  }
  // pedido da história; 'explorar' devolve a escolha ao automático
  musica(estado) { this.pedido = estado === 'explorar' || !TEMAS[estado] ? null : estado; this.tPedido = 0; if (!this.J?.jogando) this._tema(TEMAS[estado] ? estado : 'menu'); }
  bioma(id, o = {}) { Object.assign(this.amb, o, { id }); }
  _tema(nome, tom = 0) {
    this.estado = nome; if (!this.c || (this.tema && this.tema.nome === nome && this.tema.tom === tom)) return;
    const t = this.c.currentTime, rapido = nome === 'combate' || nome === 'chefe';
    if (this.tema) { const g = this.tema.g; g.gain.setTargetAtTime(0, t, rapido ? .3 : 1); setTimeout(() => g.disconnect(), 6000); }
    const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (rapido ? .4 : 2.5)); g.connect(this.bM);
    this.tema = { nome, tom, g, i: 0, t: t + .1 };
  }
  _agendar(ate) { const m = this.tema; if (!m) return; if (m.t < this.c.currentTime - .5) m.t = this.c.currentTime + .05; while (m.t < ate) m.t += colcheia(this.c, m.g, TEMAS[m.nome], m.i++, m.t, m.tom); }
  atualizar(dt = .09) {
    if (!this.c) return;
    const J = this.J, jog = J?.jogando && J.jogador;
    if (!jog) { if (!this.tema) this._tema(this.estado); } else this._ler(dt, J, jog);
    const t = this.c.currentTime; this._agendar(t + .35); this._ambiente(dt, !!jog && !J.ui?.pausado);
  }
  _ler(dt, J, jog) {
    const p = jog.pos, A = this.amb, dentro = p.x > 2500; this.cam = J.camera; this._ligarPoderes(J);
    A.dentro = dentro; A.noite = J.ceu?.noite || 0; A.clima = J.ceu?.clima || 'limpo'; A.id = dentro ? 'masmorra' : J.terreno?.bioma?.(p.x, p.z) || 'campina';
    if ((this.tAmb -= dt) <= 0 && !dentro && J.terreno?.agua) { // água e mar em volta
      this.tAmb = .7; let perto = 0; for (const r of [1, 6, 14, 26]) { for (let i = 0; i < 8; i++) { const x = p.x + Math.cos(i * .785) * r, z = p.z + Math.sin(i * .785) * r; if (J.terreno.agua(x, z) > J.terreno.altura(x, z) + .03) { perto = 1 - r / 34; break; } } if (perto) break; }
      A.agua = p.z > 1500 ? 0 : perto; A.mar = cl((p.z - 1350) / 250);
    }
    if (dentro) A.agua = A.mar = 0;
    let luta = false, alerta = false, chefe = false;
    for (const L of [J.inimigos, J.feras]) for (const s of L || []) {
      if (!(s.vida > 0) || s.domada) continue; const d = s.pos.distanceTo(p);
      if (s.estado === 'combate' && d < 35 && s.time !== 'presa') { luta = true; if (s.d?.comportamento === 'chefe') chefe = true; }
      else if ((s.estado === 'suspeita' || s.estado === 'procurar') && d < 30) alerta = true;
    }
    if (J.ui?._hud?._ch) chefe = true;
    this.tCombate = luta ? 6 : Math.max(0, this.tCombate - dt); this.tPedido = (this.tPedido || 0) + dt;
    if (this.pedido === 'chefe' && !chefe && !luta && this.tPedido > 45) this.pedido = null;
    if (this.pedido === 'combate' && !luta && this.tPedido > 60) this.pedido = null;
    let lugar = null; if (!dentro) for (const l of LUGARES) if (Math.hypot(l.x - p.x, l.z - p.z) < l.r * 1.15 + 6) { lugar = l; break; }
    const nome = chefe || this.pedido === 'chefe' ? 'chefe' : this.tCombate > 0 || this.pedido === 'combate' ? 'combate' : alerta || (jog.agachado && dentro) ? 'furtivo' : this.pedido || (dentro ? 'furtivo' : lugar && TEMA_LUGAR[lugar.tipo] ? TEMA_LUGAR[lugar.tipo] : A.noite > .6 ? 'noite' : 'explorar');
    this._tema(nome, nome === 'combate' || nome === 'chefe' ? 0 : TOM[lugar?.povo] ?? TOM[A.id] ?? 0);
    if (J.ui?.pausado) return;
    // cascos da montaria e chamados dos bichos
    const v = jog.vM || 0; if (jog.estado === 'montado' && v > .8 && !jog.montaria?.voando && (this.tCasco -= dt) <= 0) { this.tCasco = cl(1.7 / v, .16, .7); for (let i = 0; i < (v > 6 ? 3 : 1); i++) setTimeout(() => this.tocar('casco', { pos: p, vol: .6, tom: sorte(.85, 1.15) }), i * 75); }
    for (const s of J.feras || []) if (s.vivo && s.especie && s.estado !== 'combate' && Math.random() < dt / 55 && s.pos.distanceTo(p) < 45) { this.tocar(`fera_${s.especie}_chamado`, { pos: s.pos, vol: .7 }); break; }
  }
  // envolve J.fx.magia (jogador e inimigos) para o poder soar sem mexer em fx.js
  _ligarPoderes(J) {
    const fx = J.fx; if (!fx?.magia || fx._comSom) return; fx._comSom = true; const orig = fx.magia;
    fx.magia = (nome, o) => { try { this.tocar('poder_' + (ELEMENTO[nome] || 'luz'), { pos: o?.dono?.pos || o?.pos }); } catch { } return orig.call(fx, nome, o); };
  }
  _ambiente(dt, vivo) {
    const c = this.c, t = c.currentTime, A = this.amb, L = this.L, J = this.J, on = J?.jogando ? 1 : 0, fora = A.dentro ? 0 : on, abafa = J?.construcoes?.dentro ? .35 : 1;
    const por = (p, v) => p.setTargetAtTime(v, t, .8);
    const tempestade = A.clima === 'tempestade', chove = A.clima === 'chuva' || tempestade, forte = J?.ceu?.vento?.length?.() ?? .5, alto = { picos: .09, deserto: .05, brasas: .04 }[A.id] || 0;
    const rajada = .7 + .3 * Math.sin(t * .37) * Math.sin(t * .91 + 1);
    por(L.vento.g, fora * abafa * (.035 + alto + cl(forte / 8) * .12 + (tempestade ? .12 : 0) + (A.clima === 'neve' || A.clima === 'areia' ? .1 : 0)) * rajada); por(L.vento.f, 280 + 380 * rajada);
    por(L.chuva.g, fora && chove ? (tempestade ? .2 : .11) * abafa : 0); por(L.chuvaGrave.g, fora && chove ? (tempestade ? .22 : .1) : 0);
    por(L.agua.g, fora * A.agua * .2 * (.8 + .2 * Math.sin(t * 2.3))); por(L.mar.g, fora * A.mar * .35 * (.45 + .55 * Math.max(0, Math.sin(t * .7)) ** 2));
    if (!vivo) return;
    const q = prob => Math.random() < prob * dt, solta = (dur, f) => { if (!this._cabe('amb' + (this.nAmb = (this.nAmb || 0) + 1), dur, 0)) return; const g = c.createGain(), pan = c.createStereoPanner?.(); if (pan) { pan.pan.value = sorte(-.8, .8); g.connect(pan); pan.connect(this.bA); } else g.connect(this.bA); g.gain.value = sorte(.35, 1); f(c, g, t + .01); };
    if (A.dentro) { if (q(.35)) solta(.3, EFEITOS.gota); if (q(.03)) solta(1.5, EFEITOS.corrente); return; }
    if (tempestade && q(.07)) solta(3.5, (c, o, t) => { ru(c, o, t, sorte(2, 3.5), { f: 500, f2: 60, tipo: 'lowpass', v: .9, a: .05 }); ru(c, o, t, .3, { f: 2500, f2: 300, v: .4 }); });
    if (A.agua > .2 && q(3 * A.agua)) solta(.1, (c, o, t) => to(c, o, t, .06, { f: sorte(400, 900), f2: sorte(900, 1600), v: .05 }));
    if (chove) return;
    const verde = A.id === 'campina' || A.id === 'floresta' || A.id === 'costa';
    if (A.noite < .5 && verde && q(A.id === 'floresta' ? .5 : .25)) solta(1, (c, o, t) => { const f = sorte(2200, 4200), n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) to(c, o, t + i * .13, .09, { f: f * sorte(.9, 1.15), f2: f * sorte(.8, 1.3), v: .07, a: .02 }); });
    if (A.noite > .5 && A.id !== 'picos' && q(.8)) solta(.6, (c, o, t) => { for (let i = 0; i < 8; i++) to(c, o, t + i * .045, .03, { f: 4600, v: .025, a: .005 }); });
    if (A.id === 'pantano' && q(.45)) solta(.5, (c, o, t) => { for (let i = 0; i < 2; i++) to(c, o, t + i * .2, .14, { f: 160, f2: 240, w: 'square', v: .06, lp: 900, vib: .2, vf: 35 }); });
    if (A.noite > .6 && verde && q(.025)) solta(2, (c, o, t) => { to(c, o, t, .35, { f: 420, f2: 370, v: .08, a: .08 }); to(c, o, t + .5, .8, { f: 390, f2: 330, v: .09, a: .1, vib: .02 }); });
    if (A.id === 'costa' && A.noite < .5 && A.mar > .3 && q(.12)) solta(1, (c, o, t) => { for (let i = 0; i < 3; i++) to(c, o, t + i * .3, .22, { f: 1500, f2: 900, w: 'sawtooth', v: .035, lp: 2500, a: .04 }); });
    if (A.id === 'brasas' && q(.15)) solta(.8, (c, o, t) => ru(c, o, t, .8, { f: 120, tipo: 'lowpass', v: .5, a: .3 }));
  }
}
