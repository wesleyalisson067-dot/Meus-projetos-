/* Animador — corpo humano inteiro por mistura de clipes (mocap + poses próprias) e correções físicas por cima.
   const a = new Animador(esq, corpo); (await Animador.carregar() antes, uma vez)
   a.estado: { vel:Vector3 local (x esquerda, y, z frente; m/s), giro rad/s, chao, velY, agachado, escalando:false|{modo:'parede'|'borda'|'pendurado',x,y,pegas}, nadando, mergulhado, planando, montado, passoMontaria 'passo'|'trote'|'galope',
     mirando, tensao 0..1, guarda, arma, olhar:Vector3 mundo|null, ferido 0..1, cansaco 0..1, inclinar, viga, quatroPatas, cobertura, carregando, porte:'normal'|'pesado'|'leve'|'bestial', metade:'cima'|null, fala 0..1, bebado }
   a.tocar(nome|[nomes em ordem de preferência], {camada:'corpo'|'tronco'|'bracoD'|'bracoE', vel, dur, fade, loop, segura, ao:[[seg,cb]], fim, inicio}) -> {nome,dur,parar()} ou null
   a.reagir(dirMundo, forca)  empurrão aditivo de golpe; a.queda(impulso) boneco de pano; a.levantarDaQueda()
   a.aoPisar = (lado 'l'|'r', forca) => {};  a.leve = true  (NPC distante: sem IK; chame a 10 Hz)
   a.pega('d'|'e') -> {pos,quat} da arma no osso da mão (y = lâmina, do lado do polegar; z = costas da mão) */
import * as THREE from 'three';
import { carregarBanco, banco, Pose, NB, O } from './anim_banco.js';
import { Rig, MAOS } from './anim_rig.js';
import { lim, suav, mist, PI, angDif, expo, mul, invMul, rot, rotInv, eixo, deVetor, paraVetor, slerp, mola, novaMola, ruido } from './anim_mat.js';
import { Boneco } from './anim_boneco.js';
import { CLIPES, APELIDOS, CONJ, GUARDA, INFO } from './anim_lista.js';
export { CLIPES, INFO, MAOS };
const mask = f => { const m = new Float32Array(NB); for (const [a, b, v] of f) for (let i = a; i <= b; i++)m[i] = v; return m; };
const M_TRONCO = mask([[1, 1, .45], [2, 2, .75], [3, 13, 1]]), M_BRACOS = mask([[3, 3, .3], [6, 13, 1]]), M_BD = mask([[10, 13, 1]]), M_BE = mask([[6, 9, 1]]), M_CORPO = mask([[0, NB - 1, 1]]), M_SUP = mask([[1, 13, 1]]);
const MASC = { corpo: M_CORPO, tronco: M_TRONCO, bracos: M_BRACOS, bracoD: M_BD, bracoE: M_BE };
const PORTE = { normal: { base: 0, curva: 0, bal: 1, abre: 0, baixo: 0, cad: 1 }, pesado: { base: .03, curva: .09, bal: 1.7, abre: .06, baixo: .03, cad: .86 }, leve: { base: -.014, curva: -.03, bal: .75, abre: -.03, baixo: 0, cad: 1.05 }, bestial: { base: .045, curva: .3, bal: 1.25, abre: .15, baixo: .09, cad: .96 } };
const pA = new Pose(), pB = new Pose(), pC = new Pose(), pD = new Pose(), rz = [0, 0, 0], T = new Float64Array(64), V1 = new THREE.Vector3(), Mi = new THREE.Matrix4(), QG = new THREE.Quaternion(), EU = new Float64Array(8), UM = [0, 0, 0];
const NIVELA = new Set(['normal', 'pesado', 'guarda', 'agachado', 'carregar', 'viga', 'montar']);
const existe = n => banco().c[n] || banco().c[APELIDOS[n]] || null;
const acha = n => { if (Array.isArray(n)) { for (const x of n) { const c = existe(x); if (c) return c; } n = n[0]; } let c = existe(n); if (c) return c; // variações: ataque_x_2 -> ataque_x_1 -> ataque_espada_2
  const p = n.split('_'); if (/^\d$/.test(p.at(-1))) c = existe([...p.slice(0, -1), 1].join('_')); if (!c && /^(ataque|pesado|carregar)$/.test(p[0])) c = existe([p[0], 'espada', ...p.slice(2)].join('_')); while (!c && p.length > 1) { p.pop(); c = existe(p.join('_')); } return c; };
let semente = 1;
// meio da maior fase sem apoio do clipe (0..1)
const vooDe = c => { if (c._voo !== undefined) return c._voo; let ini = -1, m = 0, v = .25; for (let i = 0; i <= 100; i++) { const u = i / 100, ar = i < 100 && !c.apoio(0, u) && !c.apoio(1, u); if (ar) { if (ini < 0) ini = i; } else if (ini >= 0) { if (i - ini > m) { m = i - ini; v = (ini + i) / 200; } ini = -1; } } return c._voo = v; };
export class Animador {
  static async carregar(url) { return carregarBanco(url); }
  static info(n) { const c = acha(n); return c && { nome: c.nome, dur: c.dur, vel: c.velo, loop: c.loop, ...INFO[c.nome], ev: c.ev }; }
  constructor(esq, corpo, pessoa) {
    this.pessoa = pessoa; this.esq = esq; this.rig = new Rig(esq); this.estado = { vel: new THREE.Vector3(), giro: 0, chao: true, agachado: false, escalando: false, nadando: false, planando: false, montado: false, mirando: false, guarda: false, arma: 'nenhuma', olhar: null, ferido: 0, porte: 'normal' };
    this.s = semente++ * 17.31; this.t = (this.s % 7); this.fase = (this.s * .37) % 1; this.tp = this.t; this.fogo = {}; // camadas ativas
    this.v = new THREE.Vector3(); this.ac = new THREE.Vector3(); this.vAnt = new THREE.Vector3(); this.conj = 'normal'; this.off = new Float64Array(NB * 3 + 3); this.ofv = new Float64Array(NB * 3 + 3); this.ult = new Pose(); this.ant = new Pose(); this.temUlt = 0; this.meia = .07; this.troca = 0;
    this.pe = { l: this._pe(), r: this._pe() }; this.quadY = novaMola(); this.olhar = { y: 0, p: 0, ey: 0, ep: 0, w: 0 }; this.pisca = { t: 1 + this.s % 3, k: 0 }; this.sac = { t: 0, y: 0, p: 0 }; this.imp = { sx: novaMola(), sz: novaMola(), sy: novaMola(), hx: novaMola(), hz: novaMola(), px: novaMola(), pz: novaMola(), py: novaMola() };
    this.incX = novaMola(); this.incZ = novaMola(); this.mao = { d: null, e: null }; this.pesoDuas = 0; this.pesoGuarda = 0; this.pesoMira = 0; this.pesoIK = { me: 0, md: 0, pe: 0, pd: 0 }; this.cans = 0; this.warp = 0; this.leve = false; this.aoPisar = null; this.apoioAnt = { l: true, r: true }; this.boneco = null; this.noAr = 0; this.lg = 0; this.raizD = { x: 0, z: 0, ry: 0 };
    this._pegas(); this.warpMed = 0; this.ocio = { t: 6 + this.s % 8, c: null }; this._res = [0, 0, 0]; this.porteK = { ...PORTE.normal }; this.fala = 0;
  }
  atualizarLeve(dt) { const l = this.leve; this.leve = true; this.atualizar(dt); this.leve = l; }
  reajustar() { this.rig.ligar(this.esq); this._pegas(); this.temUlt = 0; }
  _pegas() { const p = this.pessoa?.pegas; if (p) for (const [k, s] of [['d', 'r'], ['e', 'l']]) { const m = this.rig.mao[s], o = p[k]; if (!o || !m) continue; V1.set(0, 1, 0).applyQuaternion(o.quaternion); for (let i = 0; i < 3; i++) { m.pos[i] = o.position.getComponent(i); m.eixo[i] = V1.getComponent(i); } } } // usa a mesma pega em que a Pessoa prende a arma
  _pe() { return { preso: false, x: 0, y: 0, z: 0, g: 0, ox: 0, oz: 0, og: 0, passo: -1, px: 0, pz: 0, pg: 0, h: novaMola(), inc: 0, rol: 0, w: 0 }; }
  get clipe() { return this.fogo.corpo?.c.nome || null; }
  get tempo() { return this.fogo.corpo?.t ?? 0; }
  tocar(nome, o = {}) {
    const c = acha(nome); if (!c) return null; const inf = INFO[c.nome] || {}, cam = o.camada || inf.camada || 'corpo', loop = o.loop ?? c.loop, tr = inf.ini || 0, fi = inf.fim || c.dur, D = Math.max(.05, fi - tr), v = o.dur && !loop && !(o.par === 'vitima' && c.nome.endsWith('_vitima')) ? D / o.dur : (o.vel || 1) * (inf.vel || 1), ant = this.fogo[cam];
    if (loop && ant && ant.c === c && !ant.saindo) { ant.v = v; return ant.h; } // já está tocando
    const a = this.fogo[cam] = { c, t: o.inicio || 0, tr, fi, v, loop, w: cam === 'corpo' ? 1 : ant?.w || 0, fade: o.fade ?? (cam === 'corpo' ? .1 : .14), fim: o.fim, ao: (o.ao || []).map(x => [...x]), segura: o.segura ?? inf.segura ?? false, saindo: false, inf, cam }; a.h = { nome: c.nome, dur: D / v, parar: () => { if (this.fogo[cam] === a) this.parar(cam); } };
    if (cam === 'corpo') { this._transicao(a.fade); if (o.par) a.par = o.par; } else if (ant) this._transicao(a.fade); return a.h;
  }
  parar(cam, fade = .16) { if (!cam) { for (const k in this.fogo) this.parar(k, fade); return; } const a = this.fogo[cam]; if (!a) return; if (cam === 'corpo') { delete this.fogo.corpo; this._transicao(fade); } else { a.saindo = true; a.fade = fade; } }
  tocando(cam = 'corpo') { const a = this.fogo[cam]; return a && !a.saindo ? a.c.nome : null; }
  _transicao(f) { this.troca = Math.max(this.troca, .001); this.meia = Math.max(.02, f * .55); this._pend = true; }
  reagir(d, forca = 1) { const g = this.esq.raiz.parent, r = g ? g.rotation.y : 0, s = Math.sin(r), c = Math.cos(r), x = d.x * c - d.z * s, z = d.x * s + d.z * c, l = Math.hypot(x, z) || 1, k = lim(forca, .1, 3); this.imp.sx.v += z / l * k * 5.5; this.imp.sz.v += -x / l * k * 5.5; this.imp.sy.v += (Math.random() - .5) * k * 5; this.imp.hx.v -= z / l * k * 7; this.imp.hz.v += x / l * k * 7; this.imp.px.v += x / l * k * .7; this.imp.pz.v += z / l * k * .7; this.imp.py.v -= k * .35; }
  queda(impulso, o = {}) { this.boneco = new Boneco(this, impulso, o); return this.boneco; }
  levantarDaQueda() { if (!this.boneco) return; const costas = this.boneco.costas(); this.boneco = null; this._transicao(.35); return this.tocar(costas ? 'levantar_costas' : 'levantar'); }
  // ---------- locomoção
  _escolher() {
    const e = this.estado, por = e.porte || 'normal'; if (e.montado) return 'montar'; if (e.nadando || e.mergulhado) return e.mergulhado ? 'mergulho' : 'nadar'; if (e.escalando) return e.escalando.modo === 'borda' ? 'borda' : e.escalando.modo === 'pendurado' ? 'pendurado' : 'escalar'; if (e.planando) return 'planar'; if (!e.chao && this.noAr > .12) return 'ar';
    if (e.quatroPatas && Math.hypot(e.vel.x, e.vel.z) > .5) return 'quatro'; if (e.viga) return 'viga'; if (e.agachado) return 'agachado'; if (e.carregando) return 'carregar'; if (e.guarda || e.mirando) return 'guarda'; if (e.bebado) return 'bebado'; if (e.ferido > .72) return 'ferido'; if (por === 'pesado') return 'pesado'; return e.velho ? 'velho' : 'normal';
  }
  _faixa(L, s, P) { // mistura vizinhos por velocidade; devolve passada
    let i = 0; const n = L.length; while (i < n - 1 && s > L[i + 1].velo) i++; const a = L[i], b = L[Math.min(i + 1, n - 1)], k = a === b ? 0 : lim((s - a.velo) / (b.velo - a.velo), 0, 1); P.zerar(); a.amostrar(this.fase * a.dur, pD); P.somar(pD, 1 - k); if (k > 0) { b.amostrar(this.fase * b.dur, pD); P.somar(pD, k); } P.normalizar(); this._dom = k > .5 ? b : a; return a.passada * (1 - k) + b.passada * k;
  }
  _locomover(dt, R) {
    const C = CONJ[this.conj] || CONJ.normal, B = banco().c, L = d => C['_' + d] ||= (C[d] || []).map(n => existe(n)).filter(Boolean).sort((a, b) => a.velo - b.velo), e = this.estado; let vx = this.v.x, vz = this.v.z; if (C.plano === 'xy') { vx = (e.escalando.x || 0); vz = (e.escalando.y || 0); } const s = Math.hypot(vx, vz), f = L('f'), t = L('t'), es = L('e'), di = L('d'); let par = (C === CONJ.guarda && this.gn && this.pesoGuarda > .3 && this.gn) || existe(C.parado) || existe('parado');
    let w0 = 1, pas = 0; const esc = this.escalaPerna; R.zerar(); this.warp = 0; this._dom = null;
    if (f.length && s > .02) {
      const th = Math.atan2(vx, vz), a = Math.abs(th), dir = th > 0 ? es : di; let wf, wl = 0, wt = 0; const sl = suav((a - .62) / .5), st = suav((a - 2.0) / .5); if (dir.length) { wf = 1 - sl; wl = sl * (1 - st); wt = sl * st; } else { wf = a < PI / 2 ? 1 : 0; wt = 1 - wf; if (C.plano) { wf = 1; wt = 0; } } if (!t.length) { wf += wt; wt = 0; }
      const lista = this._ls ||= [[null, 0, 0], [null, 0, 0], [null, 0, 0]], l0 = lista[0], l1 = lista[1], l2 = lista[2]; l0[0] = f; l0[1] = wf; l1[0] = dir; l1[1] = wl; l1[2] = th > 0 ? PI / 2 : -PI / 2; l2[0] = t; l2[1] = wt; l2[2] = th > 0 ? PI : -PI; let v1 = 0, ww = 0; const S = s / esc; for (const [l, w] of lista) if (w > .001) v1 += l[0].velo * w;
      w0 = 1 - suav(lim(S / Math.max(.3, v1 * .8), 0, 1)); for (const [l, w, an] of lista) { if (w <= .001) continue; const p = this._faixa(l, S, pB); R.somar(pB, w); pas += p * w; ww += w; if (!C.plano) this.warp += w * angDif(th - an); } R.normalizar(); pas = pas / ww * esc * (1 - w0 * .75);
      const cad = C.livre ? 1 : this.porteK.cad; this.passadaK = 1 / cad; let vel = s / Math.max(pas, .08); let top = 0; for (const x of lista) if (x[1] > .3) top = Math.max(top, x[0].at(-1).velo); top *= esc; if (s > top && top) { const x = s / top; this.passadaK *= Math.sqrt(x); vel /= Math.sqrt(x); } this.fase = (this.fase + dt * lim(vel * cad, 0, 3.2)) % 1; this.cadencia = vel * cad;
    }
    if (w0 > .001 && par) { this.passadaK = mist(this.passadaK || 1, 1, w0); par.amostrar(this.tp, pB); if (C === CONJ.normal && this.ocio.c) { const u = this.ocio.u, k = suav(u / .5) * suav((this.ocio.c.dur - u) / .5); this.ocio.c.amostrar(u, pD); pC.copiar(pB); pB.sobre(pD, M_SUP, k, 0); } const w = 1 - w0; if (w > 0) { R.w = 1; pC.zerar(); pC.somar(R, w).somar(pB, w0); pC.normalizar(); R.copiar(pC); } else R.copiar(pB); }
    this.w0 = w0; return R;
  }
  _acao(a, dt, P) {
    const t0 = a.t; a.t += dt * a.v; const D = a.fi - a.tr; let ac = false; if (a.t >= D) { if (a.loop) a.t %= D; else { a.t = D; ac = true; } } for (const x of a.ao) if (!x[2] && a.t / a.v >= x[0]) { x[2] = 1; x[1](); } a.c.amostrar(a.tr + a.t, P, rz); a.r ||= [...rz]; if (a.t >= t0) { this.raizD.x = rz[0] - a.r[0]; this.raizD.z = rz[1] - a.r[1]; this.raizD.ry = rz[2] - a.r[2]; } a.r[0] = rz[0]; a.r[1] = rz[1]; a.r[2] = rz[2]; return ac;
  }
  // ---------- quadro
  atualizar(dt, fisica) {
    if (!banco() || !(dt > 0)) return; dt = Math.min(dt, .12); const e = this.estado, rig = this.rig; if (rig.corpo !== this.esq.corpo) rig.ligar(this.esq); const g = this.esq.raiz.parent, ik = !this.leve; this.escalaPerna = rig.perna / banco().perna; const B = banco(), cima = e.metade === 'cima'; this.t += dt; this.tp += dt;
    if (this.boneco) { this.boneco.atualizar(dt, fisica, g); return; }
    // a troca de fim de clipe vale no quadro seguinte: a diferença é medida já contra a pose nova (senão o corpo salta)
    if (this._depois) { this._transicao(this._depois); this._depois = 0; }
    // velocidade suave e aceleração (peso)
    const kv = expo(dt, .035); this.v.x += (e.vel.x - this.v.x) * kv; this.v.z += (e.vel.z - this.v.z) * kv; const ax = (this.v.x - this.vAnt.x) / dt, az = (this.v.z - this.vAnt.z) / dt, ka = expo(dt, .05); this.ac.x += (ax - this.ac.x) * ka; this.ac.z += (az - this.ac.z) * ka; this.vAnt.copy(this.v); const vel = Math.hypot(this.v.x, this.v.z);
    this.noAr = e.chao ? 0 : this.noAr + dt; if (e.chao && this.lg > 0) { if (this.quedaV < -2.5) { this.imp.py.v += this.quedaV * .16; this.imp.sx.v += -this.quedaV * .12; } this.lg = 0; } if (!e.chao) { this.lg += dt; this.quedaV = e.velY ?? e.vel.y ?? 0; }
    this.cans += ((e.cansaco ?? suav((vel - 3.5) / 3)) - this.cans) * expo(dt, e.cansaco == null ? 3.5 : .3); const Pk = PORTE[e.porte] || PORTE.normal; for (const k in Pk) this.porteK[k] += (Pk[k] - this.porteK[k]) * expo(dt, .15);
    const cj = this._escolher(); if (cj !== this.conj) { const rap = cj === 'ar' || this.conj === 'ar'; this.conj = cj; this._transicao(rap ? .14 : .26); if (cj === 'ar') this.tp = 0; }
    const oc = this.ocio; if (vel > .1 || this.fogo.corpo || cj !== 'normal' || e.fala || e.olhar) { oc.c = null; oc.t = 5 + Math.random() * 6; } else if (oc.c) { oc.u += dt; if (oc.u >= oc.c.dur) { oc.c = null; oc.t = 6 + Math.random() * 9; } } else if ((oc.t -= dt) < 0) { const l = ((e.arma || 'nenhuma') === 'nenhuma' ? ['parado_olhar', 'bracos_cruzados'] : ['parado_olhar']).map(existe).filter(Boolean); oc.c = l[Math.floor(Math.random() * l.length)] || null; oc.u = 0; if (!oc.c) oc.t = 9; }
    // base
    const P = pA, ca = this.fogo.corpo; let apoioL = true, apoioR = true, faseCont = true; this.raizD.x = this.raizD.z = this.raizD.ry = 0;
    if (ca) { const ac = this._acao(ca, dt, P); if (ca.inf.pernas && vel > .4) { this._locomover(dt, pC); P.sobre(pC, mask0, suav(vel / 1.6), suav(vel / 1.6)); } const u = (ca.tr + ca.t) / ca.c.dur; apoioL = ca.c.apoio(0, u); apoioR = ca.c.apoio(1, u); if (ac && !ca.segura) { if (this.fogo.corpo === ca) { delete this.fogo.corpo; this._depois = ca.inf.sai || .2; } ca.fim?.(); } else if (ac && ca.fim) { const f = ca.fim; ca.fim = null; f(); } }
    else if (cj === 'ar') { const c = this.quedaV > 1.5 ? existe('ar_subindo') || existe('cair') : existe('cair'), k = suav((-4 - (this.quedaV || 0)) / 6), s = existe('ar_subindo'); c.amostrar(this.tp, P); if (s) { s.amostrar(this.tp, pB); P.zerar(); c.amostrar(this.tp, pC); existe('cair').amostrar(this.tp, pC); P.somar(pC, k).somar(pB, 1 - k); P.normalizar(); }
      // salto correndo: passada aberta (fase de voo da corrida) que vira queda na descida
      const kc = suav((vel - 2.5) / 2.5) * (1 - suav((-(this.quedaV || 0) - 4) / 5)); if (kc > .01) { const r = existe('correr'); if (r) { r.amostrar(vooDe(r) * r.dur, pB); P.sobre(pB, M_CORPO, kc * .85, 0); } }
      apoioL = apoioR = false; }
    else { this._locomover(dt, P); if (this.w0 < .6 && this._dom) { apoioL = this._dom.apoio(0, this.fase); apoioR = this._dom.apoio(1, this.fase); } }
    if (!ca && this.w0 < .5 && e.chao && !e.escalando) { for (const s of ['l', 'r']) { const k = s === 'l' ? apoioL : apoioR; if (k && !this.apoioAnt[s]) this.aoPisar?.(s, lim(vel / 5, .15, 1)); this.apoioAnt[s] = k; } } else if (ca) for (const s of ['l', 'r']) { const k = s === 'l' ? apoioL : apoioR; if (k && !this.apoioAnt[s] && e.chao) this.aoPisar?.(s, .5); this.apoioAnt[s] = k; }
    // braços da arma (guarda ou porte) sobre a locomoção
    const arma = e.arma || 'nenhuma', gn = existe(e.mirando && arma === 'arco' ? 'arco_mirar' : GUARDA[arma] ? (e.guarda || e.mirando ? 'guarda_' + arma : GUARDA[arma].porte) : null), mexe = !ca && ['normal', 'pesado', 'guarda', 'agachado', 'viga', 'ferido', 'velho', 'montar'].includes(cj), alvoG = mexe && gn ? (e.guarda || e.mirando ? 1 : (GUARDA[arma].k ?? 1) * (1 - .35 * suav((vel - 3.5) / 3))) : 0; if (gn && gn !== this.gn) { this.gn = gn; if (this.pesoGuarda > .3) this._transicao(.2); } this.pesoGuarda += (alvoG - this.pesoGuarda) * expo(dt, .07);
    if (this.pesoGuarda > .01 && this.gn) { this.gn.amostrar(this.tp, pB); this._manterTronco(P, pB, e.guarda || e.mirando ? 1 : .7); P.sobre(pB, e.guarda || e.mirando ? M_SUP : M_BRACOS, this.pesoGuarda); }
    if (e.mirando && arma === 'arco') { const p = existe('arco_puxar'); if (p && !this.fogo.tronco) { p.amostrar(lim(e.tensao ?? 1, 0, 1) * p.dur, pB); this._manterTronco(P, pB, 1); P.sobre(pB, M_SUP, this.pesoGuarda); } }
    for (const cam of ['tronco', 'bracos', 'bracoD', 'bracoE']) { const a = this.fogo[cam]; if (!a) continue; const px = a.c.nome === 'arco_puxar'; if (px && !a.saindo) { if (!e.mirando && !e.tensao && a.t > .25) { a.saindo = true; a.fade = .2; } else if (e.tensao > 0) a.t = Math.max(0, Math.min(1, e.tensao) * (a.fi - a.tr) - dt * a.v); } const ac = this._acao(a, dt, pB); if (ac && !a.segura && !a.saindo) { a.saindo = true; a.fade = Math.max(a.fade, .2); a.fim?.(); } a.w = lim(a.w + dt / Math.max(a.fade, .01) * (a.saindo ? -1 : 1), 0, 1); if (a.saindo && a.w <= 0) { if (this.fogo[cam] === a) delete this.fogo[cam]; continue; } this._manterTronco(P, pB); P.sobre(pB, cam === 'tronco' ? (vel < .3 && !e.montado ? M_SUP : M_TRONCO) : MASC[cam], suav(a.w)); }
    this._inercia(dt, P); if (this.leve) { rig.limparAdd(); this._quadril(P); rig.fk(P, ...this._res); rig.gravar(cima); return; }
    this._aditivos(dt, P, vel, cj, ca); this._quadril(P); rig.fk(P, this._res[0] + this.imp.px.x, this._res[1] + Math.max(this.imp.py.x, -.3) - this.porteK.baixo * (cj === 'normal' || cj === 'pesado' || cj === 'guarda' ? 1 : .3), this._res[2] + this.imp.pz.x);
    if (g) { g.updateWorldMatrix(true, false); Mi.copy(g.matrixWorld).invert(); QG.setFromRotationMatrix(g.matrixWorld); }
    const semPe = cima || e.montado || e.nadando || e.mergulhado || e.planando || cj === 'quatro' || cj === 'ar' || !e.chao || (ca && ca.inf.semPe); if (!cima) if (e.escalando && !ca) this._escalar(dt, g); else this._pes(dt, fisica, g, vel, apoioL, apoioR, semPe, !!ca); if (!(e.escalando && !ca)) for (const k in this.pesoIK) this.pesoIK[k] *= 1 - expo(dt, .04);
    this._maos(dt, ca, arma, cj); this._apoiarCoxas(dt, ca, arma, cj); this._olhar(dt, g, ca, cj); rig.gravar(cima, null, this.t);
    this._rosto(dt);
  }
  // o tronco do clipe parcial é aplicado sobre o quadril da base sem herdar o giro dele
  _manterTronco(P, C, k = .7) { invMul(T, 0, P.q, 0, C.q, 0); mul(T, 4, T, 0, C.q, 4); slerp(C.q, 4, C.q, 4, T, 4, k); }
  _quadril(P) { const b = banco(), k = this.escalaPerna, r = this.rig.loc; this._res[0] = r[0] + (P.p[0] - b.pelvis[0]) * k; this._res[1] = r[1] + (P.p[1] - b.pelvis[1]) * k; this._res[2] = r[2] + (P.p[2] - b.pelvis[2]) * k; }
  _inercia(dt, P) { // guarda a diferença no instante da troca e a dissipa como mola crítica
    const { off, ofv, ult, ant } = this, q = P.q; if (this._pend) {
      this._pend = false; if (this.temUlt > 0) {
        for (let i = 0; i < NB; i++) { const k = i * 4, j = i * 3; invMul(T, 0, q, k, ult.q, k); paraVetor(off, j, T[0], T[1], T[2], T[3]); let l = Math.hypot(off[j], off[j + 1], off[j + 2]); if (this.temUlt > 1) { invMul(T, 4, ant.q, k, ult.q, k); paraVetor(T, 8, T[4], T[5], T[6], T[7]); for (let c = 0; c < 3; c++)ofv[j + c] = lim(T[8 + c] / this.dtU, -12, 12) * .6; } }
        for (let c = 0; c < 3; c++) { off[NB * 3 + c] = ult.p[c] - P.p[c]; ofv[NB * 3 + c] = this.temUlt > 1 ? lim((ult.p[c] - ant.p[c]) / this.dtU, -3, 3) * .6 : 0; } this.ativo = 1;
      }
    }
    if (this.ativo) { const y = 4 * .69314718 / this.meia / 2, ex = Math.exp(-y * dt); let m = 0; for (let i = 0; i < off.length; i++) { const j = ofv[i] + off[i] * y; off[i] = ex * (off[i] + j * dt); ofv[i] = ex * (ofv[i] - j * y * dt); m = Math.max(m, Math.abs(off[i])); } for (let i = 0; i < NB; i++) { const j = i * 3; deVetor(T, 0, off[j], off[j + 1], off[j + 2]); mul(q, i * 4, q, i * 4, T, 0); } for (let c = 0; c < 3; c++)P.p[c] += off[NB * 3 + c]; if (m < 1e-4) this.ativo = 0; }
    const x = this.ant; this.ant = this.ult; this.ult = x.copiar(P); this.dtU = dt; if (this.temUlt < 2) this.temUlt++;
  }
  _aditivos(dt, P, vel, cj, ca) {
    const r = this.rig, e = this.estado, t = this.t, K = this.porteK, I = this.imp, parado = this.w0 ?? 1; r.limparAdd(); const pe = cj === 'normal' || cj === 'pesado' || cj === 'guarda' || cj === 'agachado' || cj === 'ferido' || cj === 'velho' || cj === 'carregar';
    // respiração: costelas abrem, ombros sobem, cabeça compensa
    const fr = mist(.24, .62, this.cans), am = mist(.012, .042, this.cans); this.fr = (this.fr || this.s) + dt * fr; const x = Math.sin(this.fr * 2 * PI), re = (x + .25 * Math.sin(this.fr * 4 * PI + .6)) * am; r.girar(O.s2, -re * .9, 0, 0); r.girar(O.s3, -re, 0, 0); r.girar(O.neck, re * 1.3, 0, 0); r.girar(O.cl, 0, 0, re * 1.6); r.girar(O.cr, 0, 0, -re * 1.6); r.girar(O.ul, 0, 0, -re * 1.4); r.girar(O.ur, 0, 0, re * 1.4); if (this.cans > .3 && parado > .5) r.girar(O.s1, (this.cans - .3) * .14, 0, 0);
    // microoscilação de equilíbrio
    const a = .010 * (ca ? .4 : 1); r.girar(O.pelvis, ruido(t * .45, this.s) * a * .5, ruido(t * .31, this.s + 3) * a, ruido(t * .4, this.s + 5) * a * .6); r.girar(O.s2, ruido(t * .55, this.s + 7) * a, ruido(t * .37, this.s + 9) * a * 1.6, ruido(t * .5, this.s + 11) * a); r.girar(O.head, ruido(t * .6, this.s + 13) * a * 1.6, ruido(t * .42, this.s + 15) * a * 2.4, ruido(t * .35, this.s + 17) * a);
    // peso: aceleração e curva inclinam o corpo; o tronco contrapõe
    if (pe && !ca) { const lx = lim(this.ac.z * .021, -.2, .2), cz = lim(-(e.inclinar != null && e.inclinar ? e.inclinar * .8 : lim(e.giro * vel * .035, -.3, .3)), -.35, .35) + lim(-this.ac.x * .014, -.13, .13); mola(this.incX, lx, 2.1, .72, dt); mola(this.incZ, cz, 2.3, .8, dt); r.girar(O.pelvis, this.incX.x, 0, this.incZ.x); r.girar(O.s2, -this.incX.x * .25, lim(e.giro * .05, -.22, .22), -this.incZ.x * .3); r.girar(O.head, -this.incX.x * .5, 0, -this.incZ.x * .5); } else { mola(this.incX, 0, 2.1, .8, dt); mola(this.incZ, 0, 2.1, .8, dt); if (Math.abs(this.incX.x) + Math.abs(this.incZ.x) > .001) r.girar(O.pelvis, this.incX.x, 0, this.incZ.x); }
    if (pe && !ca) { this.warpMed += (this.warp * (1 - (this.w0 ?? 1)) - this.warpMed) * expo(dt, .05); if (Math.abs(this.warpMed) > .002) { r.girar(O.pelvis, 0, this.warpMed, 0); r.girar(O.s1, 0, -this.warpMed * .35, 0); r.girar(O.s2, 0, -this.warpMed * .35, 0); r.girar(O.s3, 0, -this.warpMed * .3, 0); } } else this.warpMed = 0;
    // porte
    if (pe || ca) { const c = K.curva * (ca ? .45 : 1); if (Math.abs(c) > .001) { r.girar(O.s1, c * .35, 0, 0); r.girar(O.s2, c * .4, 0, 0); r.girar(O.s3, c * .35, 0, 0); r.girar(O.neck, -c * .45, 0, 0); r.girar(O.head, -c * .55, 0, 0); } if (!ca && Math.abs(K.abre) > .001) { r.girar(O.ul, 0, 0, K.abre); r.girar(O.ur, 0, 0, -K.abre); } if (K.bal !== 1 && !ca && parado < .9) { const b = (K.bal - 1) * (1 - parado) * .05, f = this.fase * 2 * PI; r.girar(O.pelvis, 0, 0, -Math.sin(f) * b); r.girar(O.s2, 0, Math.cos(f) * b, Math.sin(f) * b * 1.7); } }
    if (e.ferido > .05 && !ca) { const k = lim(e.ferido, 0, 1); r.girar(O.s1, k * .11, 0, k * .05); r.girar(O.s2, k * .12, 0, k * .04); r.girar(O.head, k * .05, 0, 0); }
    // golpes recebidos: molas subamortecidas
    const sx = mola(I.sx, 0, 2.2, .42, dt), sz = mola(I.sz, 0, 2.2, .42, dt), sy = mola(I.sy, 0, 2, .45, dt), hx = mola(I.hx, 0, 2.8, .38, dt), hz = mola(I.hz, 0, 2.8, .38, dt); mola(I.px, 0, 1.9, .7, dt); mola(I.pz, 0, 1.9, .7, dt); mola(I.py, 0, 2.1, .62, dt); if (Math.abs(sx) + Math.abs(sz) + Math.abs(sy) + Math.abs(hx) + Math.abs(hz) > .002) { r.girar(O.pelvis, sx * .2, 0, sz * .2); r.girar(O.s1, sx * .3, sy * .3, sz * .3); r.girar(O.s2, sx * .35, sy * .4, sz * .35); r.girar(O.s3, sx * .3, sy * .4, sz * .3); r.girar(O.neck, hx * .5, 0, hz * .5); r.girar(O.head, hx * .5, sy * .3, hz * .5); r.girar(O.ul, -sx * .4, 0, Math.abs(sx) * .3); r.girar(O.ur, -sx * .4, 0, -Math.abs(sx) * .3); }
    // mira: coluna segue o alvo
    const m = e.mirando && e.olhar ? 1 : 0; this.pesoMira += (m - this.pesoMira) * expo(dt, .06); if (this.pesoMira > .01) { const o = this.olhar, y = lim(o.ay || 0, -1.2, 1.2) * this.pesoMira, p = lim(o.ap || 0, -1, 1) * this.pesoMira, ca2 = 1 / 3; for (const s of [O.s1, O.s2, O.s3]) { r.girar(s, 0, y * ca2, 0); r.girar(s, -p * ca2 * Math.cos(o.ay || 0), 0, p * ca2 * Math.sin(o.ay || 0)); } }
    if (e.cobertura && !ca) { r.girar(O.pelvis, 0, 0, e.cobertura * .06); r.girar(O.head, 0, e.cobertura * .5, 0); }
  }
  // pés: trava no mundo, chão irregular, passos de ajuste parado, quadril desce o necessário
  _pes(dt, F, g, vel, al, ar, sem, acao) {
    const r = this.rig, { G, P } = r, K = this.porteK, wm = suav(1 - (this.w0 ?? 1)), e = this.estado, alvo = this._al ||= { l: [0, 0, 0], r: [0, 0, 0] }, sk = acao ? 1 : mist(1, this.passadaK || 1, wm), gy = g ? g.matrixWorld.elements[13] : 0, mx = vel > .1 ? this.v.x / vel : 0, mz = vel > .1 ? this.v.z / vel : 1; let desce = 0;
    for (const s of ['l', 'r']) {
      const f = s === 'l' ? O.fl : O.fr, b = f + 1, c = f - 2, p = this.pe[s], A = alvo[s], k = s === 'l' ? al : ar, L = s === 'l' ? 1 : -1; let x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2]; const hx = P[c * 3], hz = P[c * 3 + 2];
      if (sk !== 1) { const d = (x - hx) * mx + (z - hz) * mz; x += mx * d * (sk - 1); z += mz * d * (sk - 1); } if (!acao && !e.escalando) x += L * K.base;
      V1.set(x, y, z); if (g) V1.applyMatrix4(g.matrixWorld); const wx = V1.x, wz = V1.z; let ox = 0, oz = 0, og = 0, dy = 0, h = 0, inc = 0; rot(T, 0, G, f * 4, 0, 0, 1); T[3] = 0; V1.set(T[0], 0, T[2]).applyQuaternion(QG); const yaw = Math.atan2(V1.x, V1.z);
      if (!sem) {
        const lmt = acao ? .1 : wm > .5 ? .13 : .11; if (p.passo >= 0) { p.passo += dt / .27; const u = suav(p.passo); p.ox = p.px * (1 - u); p.oz = p.pz * (1 - u); p.og = p.pg * (1 - u); dy = Math.sin(lim(p.passo, 0, 1) * PI) * .055; if (p.passo >= 1) { p.passo = -1; p.preso = false; } }
        else if (k) { if (!p.preso) { p.preso = true; p.x = wx + p.ox; p.z = wz + p.oz; p.g = yaw + p.og; } p.ox = p.x - wx; p.oz = p.z - wz; p.og = angDif(p.g - yaw); const d = Math.hypot(p.ox, p.oz), outro = this.pe[s === 'l' ? 'r' : 'l']; if (d > lmt || Math.abs(p.og) > .5) { if (wm < .3 && !acao) { if (outro.passo < 0 || d > .3) { p.passo = 0; p.px = p.ox; p.pz = p.oz; p.pg = p.og; if (d > .5) { p.px *= .5 / d; p.pz *= .5 / d; } } } else { p.preso = false; const q = lmt / Math.max(d, lmt); p.ox *= q; p.oz *= q; p.og = lim(p.og, -.5, .5); if (d > lmt) { p.x = wx + p.ox; p.z = wz + p.oz; } } } }
        else { p.preso = false; const q = 1 - expo(dt, .035); p.ox *= q; p.oz *= q; p.og *= q; }
        ox = p.ox; oz = p.oz; og = p.og;
        if (F) { const X = wx + ox, Z = wz + oz, sn = Math.sin(yaw + og), cs = Math.cos(yaw + og), h0 = F.chao(X, Z, gy + .45, .1, .04).y - gy, h1 = F.chao(X - sn * .16, Z - cs * .16, gy + .45, .1, .04).y - gy; if (Math.abs(h0) < .7) { h = h0; if (Math.abs(h1) < .7 && Math.abs(h1 - h0) < .1) { inc = Math.atan2(h1 - h0, .16); } else if (h1 > h0 && h1 - h0 < .3) h = h0; } else if (h0 < 0) h = 0; }
      } else { p.preso = false; p.passo = -1; p.ox *= .8; p.oz *= .8; p.og *= .8; }
      const kh = expo(dt, vel > 3 ? .03 : .045); p.w += (h - p.w) * kh; p.inc += (inc - p.inc) * kh; if (ox || oz) { V1.set(ox, 0, oz).applyQuaternion(QG.conjugate()); QG.conjugate(); x += V1.x; z += V1.z; }
      if (og || p.inc) { eixo(T, 0, 0, 1, 0, og); mul(G, f * 4, T, 0, G, f * 4); mul(G, b * 4, T, 0, G, b * 4); if (Math.abs(p.inc) > .003) { rot(T, 4, G, f * 4, 1, 0, 0); eixo(T, 0, T[4], T[5], T[6], p.inc); mul(G, f * 4, T, 0, G, f * 4); mul(G, b * 4, T, 0, G, b * 4); } }
      rot(T, 0, G, f * 4, r.loc[b * 3], r.loc[b * 3 + 1], r.loc[b * 3 + 2]); A[0] = x - T[0]; A[1] = y + p.w + dy - T[1]; A[2] = z - T[2]; if (!sem) { const mn = p.w + r.yBola - T[1]; if (y + p.w + dy < p.w + r.yBola - .004) A[1] = mn; } desce = Math.min(desce, p.w);
      const D = r.perna * mist(.985, .997, this.w0 ?? 0), dx = A[0] - P[c * 3], dz = A[2] - P[c * 3 + 2], ma = A[1] + Math.sqrt(Math.max(.02, D * D - dx * dx - dz * dz)); if (!sem && k) desce = Math.min(desce, Math.max(ma - P[c * 3 + 1], -.35));
    }
    const q = sem ? 0 : lim(desce, -.5, .05); this.qd = (this.qd || 0) + (q - (this.qd || 0)) * expo(dt, .04); if (Math.abs(this.qd) > 5e-4) for (let i = 1; i < NB * 3; i += 3)P[i] += this.qd;
    if (sem && sk === 1 && !K.base) return; for (const s of ['l', 'r']) { const f = s === 'l' ? O.fl : O.fr; rot(UM2, 0, G, f * 4, 0, 0, .35); r.ik(f - 2, ...alvo[s], 1, UM2, .06); }
  }
  // parede: mãos e pés nas pegas informadas; corpo balança para o lado que sustenta
  _escalar(dt, g) {
    const e = this.estado.escalando, H = e.pegas || this.estado.pegas, r = this.rig, { G, P } = r, W = this.pesoIK, k = expo(dt, .05); if (!H || !g) return; let sx = 0, sy = 0; const MM = this._mm ||= { me: [0, 0, 0], md: [0, 0, 0], pe: [0, 0, 0], pd: [0, 0, 0] }, M = this._mv ||= {}; M.me = M.md = M.pe = M.pd = null;
    for (const n of ['me', 'md', 'pe', 'pd']) { const m = H[n]; W[n] += ((m && !m.solto ? 1 : 0) - W[n]) * k; if (!m) continue; V1.set(m.x + (m.nx || 0) * (n[0] === 'm' ? .035 : .09), m.y, m.z + (m.nz || 0) * (n[0] === 'm' ? .035 : .09)).applyMatrix4(Mi); const q = M[n] = MM[n]; q[0] = V1.x; q[1] = V1.y; q[2] = V1.z; { const L = n[1] === 'e' ? 1 : -1, mn = n[0] === 'p' ? .13 : .07; if (M[n][0] * L < mn) M[n][0] = L * mn; } if (n[0] === 'p') { M[n][1] += .02; if (e.modo !== 'parede') M[n][1] = Math.min(M[n][1], P[O.fl * 3 - 5] - r.perna * .7); } const v = 1 - (m.movendo || 0); sx += V1.x * v * .25; sy += (m.movendo || 0) * (n[0] === 'm' ? (n === 'me' ? 1 : -1) : 0); }
    const pend = e.modo !== 'parede'; this.bx = (this.bx || 0) + (lim(sx, -.12, .12) - (this.bx || 0)) * expo(dt, .1); this.br = (this.br || 0) + (sy * .16 - (this.br || 0)) * expo(dt, .09); for (let i = 0; i < NB * 3; i += 3)P[i] += this.bx; // tronco gira com o alcance
    for (const s of ['l', 'r']) { const m = M[s === 'l' ? 'me' : 'md'], w = W[s === 'l' ? 'me' : 'md'], u = s === 'l' ? O.ul : O.ur, h = u + 2; if (m && w > .01) { const pl = this._maoParede(s, w, r); rot(T, 0, G, h * 4, ...r.mao[s].pos); r.ik(u, m[0] - T[0], m[1] - T[1], m[2] - T[2], w, s === 'l' ? POLO_ME : POLO_MD, .25); this._maoParede(s, w, r); rot(T, 0, G, h * 4, ...r.mao[s].pos); r.ik(u, m[0] - T[0], m[1] - T[1], m[2] - T[2], w, s === 'l' ? POLO_ME : POLO_MD, 0); }
      const p = M[s === 'l' ? 'pe' : 'pd'], wp = W[s === 'l' ? 'pe' : 'pd'] * (e.modo === 'pendurado' ? 0 : 1), f = s === 'l' ? O.fl : O.fr; if (p && wp > .01) { eixo(T, 0, 0, 1, 0, (s === 'l' ? 1 : -1) * .45); eixo(T, 4, 1, 0, 0, -.12); mul(T, 8, T, 0, T, 4); slerp(G, f * 4, G, f * 4, T, 8, wp); slerp(G, (f + 1) * 4, G, (f + 1) * 4, T, 8, wp); rot(T, 0, G, f * 4, r.loc[f * 3 + 3], r.loc[f * 3 + 4], r.loc[f * 3 + 5]); r.ik(f - 2, p[0] - T[0], p[1] - T[1], p[2] - T[2], wp, s === 'l' ? POLO_JE : POLO_JD, .35); } }
  }
  _maoParede(s, w, r) { // dedos para cima, palma para a parede
    const m = r.mao[s], h = s === 'l' ? O.hl : O.hr; if (!m.qp) { const a = new THREE.Matrix4().makeBasis(V1.fromArray(m.dir).clone(), new THREE.Vector3().fromArray(m.n), new THREE.Vector3().crossVectors(new THREE.Vector3().fromArray(m.dir), new THREE.Vector3().fromArray(m.n)).normalize()), d = new THREE.Vector3(s === 'l' ? -.12 : .12, 1, .35).normalize(), n = new THREE.Vector3(0, -.35, 1); n.addScaledVector(d, -n.dot(d)).normalize(); const b = new THREE.Matrix4().makeBasis(d, n, new THREE.Vector3().crossVectors(d, n)), q = new THREE.Quaternion().setFromRotationMatrix(b.multiply(a.transpose())); m.qp = [q.x, q.y, q.z, q.w]; } slerp(r.G, h * 4, r.G, h * 4, m.qp, 0, w);
  }
  _maos(dt, ca, arma, cj) {
    const r = this.rig, { G, P } = r, e = this.estado, tr = this.fogo.tronco, inf = ca?.inf || tr?.inf || {}, duas = arma === 'duas' || arma === 'lanca' || arma === 'cajado', k = expo(dt, .045), livre = e.escalando || cj === 'nadar' || cj === 'pendurado' || cj === 'quatro' || cj === 'mergulho'; const q = duas && !livre && inf.duas !== false && !this.fogo.bracoE && !this.fogo.bracoD && !e.quatroPatas && (ca ? inf.duas !== undefined ? inf.duas : /ataque|pesado|contra|aparar|bloqueio|dano|carregar/.test(ca.c.nome) : e.guarda || e.mirando || (GUARDA[arma]?.maos === 2 && Math.hypot(this.v.x, this.v.z) < 4.5)) ? 1 : 0; this.pesoDuas += (q - this.pesoDuas) * expo(dt, .06);
    if (this.pesoDuas > .02 && GUARDA[arma]?.cabo) { // mão esquerda agarra o cabo: projeta na linha da arma
      r.pegaPos('r', T, 20); r.pegaEixo('r', T, 24); r.pegaPos('l', T, 28); let d = (T[28] - T[20]) * T[24] + (T[29] - T[21]) * T[25] + (T[30] - T[22]) * T[26]; const [a, b] = GUARDA[arma].cabo; d = lim(d, a, b); if (Math.abs(d) < .13) d = a < 0 && (b <= 0 || d < 0) ? -.13 : .13; const h = O.hl, x = T[20] + T[24] * d, y = T[21] + T[25] * d, z = T[22] + T[26] * d; r.pegaEixo('l', T, 32); const sg = T[32] * T[24] + T[33] * T[25] + T[34] * T[26] < 0 && arma !== 'duas' ? -1 : 1; for (let i = 0; i < 2; i++) { r.pegaEixo('l', T, 32); entreG(T, 36, T[32], T[33], T[34], T[24] * sg, T[25] * sg, T[26] * sg); T[40] = 0; T[41] = 0; T[42] = 0; T[43] = 1; slerp(T, 44, T, 40, T, 36, this.pesoDuas); mul(G, h * 4, T, 44, G, h * 4); rot(T, 0, G, h * 4, ...r.mao.l.pos); r.ik(O.ul, x - T[0], y - T[1], z - T[2], this.pesoDuas, null); }
    }
    let d = this.mao.d || inf.md, es = this.mao.e || inf.me; const arm = arma !== 'nenhuma'; if (!d) d = e.escalando ? 'garra' : arma === 'arco' ? (e.mirando || tr?.c.nome === 'arco_puxar' ? 'corda' : 'relaxada') : arm && !livre ? 'pega' : e.guarda ? 'punho' : Math.hypot(this.v.x, this.v.z) > 3 ? 'pegaLeve' : 'relaxada'; if (!es) es = e.escalando ? 'garra' : arma === 'adagas' || arma === 'arco' ? 'pega' : this.pesoDuas > .5 ? 'pega' : e.guarda && arma === 'nenhuma' ? 'punho' : Math.hypot(this.v.x, this.v.z) > 3 ? 'pegaLeve' : 'relaxada'; r.dedos('r', d, k); r.dedos('l', es, k);
  }
  // agachado e parado: mãos e antebraços descansam sobre as coxas; andando, soltam. Com arma, só o braço livre apoia
  _apoiarCoxas(dt, ca, arma, cj) {
    const r = this.rig, { G, P } = r, e = this.estado, A = this.apoioC ||= { l: 0, r: 0 }, f = this.fogo, pode = !ca && cj === 'agachado' && e.chao && !e.guarda && !e.mirando && !f.tronco && !f.bracos && (this.w0 ?? 1) > .75 && Math.hypot(e.vel.x, e.vel.z) < .15;
    for (const s of ['l', 'r']) {
      const L = s === 'l' ? 1 : -1, q = pode && (s === 'l' ? !f.bracoE && arma !== 'duas' && arma !== 'adagas' && arma !== 'arco' : !f.bracoD && (arma === 'nenhuma' || arma === 'arco')) ? 1 : 0; A[s] = lim(A[s] + dt / (q ? .45 : .28) * (q ? 1 : -1), 0, 1); const w = suav(A[s]); if (w <= 0) continue;
      const t = s === 'l' ? O.tl : O.tr, u = s === 'l' ? O.ul : O.ur, h = u + 2, m = r.mao[s], a = t * 3, b = a + 3, k = r.perna / .86, C = COXA; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      // d = ao longo da coxa até o joelho (dedos um pouco para dentro); n = palma, para baixo contra a coxa
      let nx = y * x, ny = y * y - 1, nz = y * z; nx += L * .22; let c = nx * x + ny * y + nz * z; nx -= c * x; ny -= c * y; nz -= c * z; c = Math.hypot(nx, ny, nz) || 1; nx /= c; ny /= c; nz /= c; const R = l * C.pos, g = C.raio * k; const px = P[a] + x * R - nx * g, py = P[a + 1] + y * R - ny * g, pz = P[a + 2] + z * R - nz * g;
      x += -L * C.dentro; c = x * nx + y * ny + z * nz; x -= c * nx; y -= c * ny; z -= c * nz; c = Math.hypot(x, y, z) || 1; x /= c; y /= c; z /= c;
      if (!m.qb) m.qb = new THREE.Quaternion().setFromRotationMatrix(MA.makeBasis(V1.fromArray(m.dir), VA.fromArray(m.n).addScaledVector(V1, -VA.dot(V1)).normalize(), VB.crossVectors(V1, VA))).invert();
      MA.makeBasis(V1.set(x, y, z), VA.set(nx, ny, nz), VB.crossVectors(V1, VA)); QA.setFromRotationMatrix(MA).multiply(m.qb); T[16] = QA.x; T[17] = QA.y; T[18] = QA.z; T[19] = QA.w;
      const sobe = Math.sin(w * PI) * .05; for (let i = 0; i < 2; i++) { slerp(G, h * 4, G, h * 4, T, 16, i ? (w > .999 ? 1 : 0) : w); rot(T, 0, G, h * 4, m.pos[0], m.pos[1], m.pos[2]); r.ik(u, px - T[0], py - T[1] + sobe, pz - T[2], i ? (w > .999 ? 1 : 0) : w, s === 'l' ? POLO_CE : POLO_CD, .35 * w); }
      r.dedos(s, 'apoiada', expo(dt, .06));
    }
  }
  _olhar(dt, g, ca, cj) {
    const o = this.olhar, e = this.estado, r = this.rig, { G, P } = r, h = O.head; let y = 0, p = 0, w = 0; if (e.olhar && g && !(ca?.inf.semOlhar)) { V1.copy(e.olhar).applyMatrix4(Mi); const dx = V1.x - P[h * 3], dy = V1.y - P[h * 3 + 1] - .08, dz = V1.z - P[h * 3 + 2]; y = Math.atan2(dx, dz); p = Math.atan2(dy, Math.hypot(dx, dz)); if (!e.mirando) p = lim(dy < -1.1 ? Math.atan2(dy + 1.5, Math.hypot(dx, dz)) : p, -.3, .6); w = Math.abs(y) > 2.3 ? 0 : 1; if (ca) w *= .5; o.ay = (o.ay || 0) + (y - (o.ay || 0)) * expo(dt, .05); o.ap = (o.ap || 0) + (p - (o.ap || 0)) * expo(dt, .05); } else { o.ay = (o.ay || 0) * .9; o.ap = (o.ap || 0) * .9; }
    const s = this.sac; if ((s.t -= dt) < 0) { s.t = .5 + Math.random() * 2.4; const k = e.olhar ? .05 : .22; s.y = (Math.random() - .5) * 2 * k; s.p = (Math.random() - .5) * k; }
    o.w += (w - o.w) * expo(dt, .14); rot(T, 0, G, h * 4, 0, 0, 1); const y0 = Math.atan2(T[0], T[2]), p0 = Math.asin(lim(T[1], -1, 1)), dy = lim(angDif(y - y0), -1.25, 1.25) * o.w, ereto = !ca && !e.escalando && e.chao && NIVELA.has(cj) ? 1 : 0; o.n = (o.n || 0) + (ereto - (o.n || 0)) * expo(dt, .12); const dp = mist(lim(-p0, -.6, .6) * o.n * .7, lim(p - p0, -.75, .75), o.w); const kh = expo(dt, .07); o.y += (dy - o.y) * kh; o.p += (dp - o.p) * kh;
    if (Math.abs(o.y) + Math.abs(o.p) > .002) { const f = this.pesoMira; for (const [b, a] of [[O.neck, .32], [h, .46]]) { rot(T, 8, G, 0, 1, 0, 0); eixo(T, 0, 0, 1, 0, o.y * a); const n = Math.hypot(T[8], T[10]) || 1, cx = Math.cos(y0), sx = -Math.sin(y0); eixo(T, 4, cx, 0, sx, -o.p * a); mul(T, 0, T, 0, T, 4); mul(G, b * 4, T, 0, G, b * 4); if (b === O.neck) { mul(G, h * 4, T, 0, G, h * 4); r.refazer(h); } } }
    rot(T, 0, G, h * 4, 0, 0, 1); const ry = o.w > .1 ? lim(angDif(y - Math.atan2(T[0], T[2])), -.55, .55) * o.w : 0, rp = o.w > .1 ? lim(p - Math.asin(lim(T[1], -1, 1)), -.4, .4) * o.w : 0, ke = expo(dt, .018); o.ey += (ry + s.y - o.ey) * ke; o.ep += (rp + s.p - o.ep) * ke; for (const n of ['eye_l', 'eye_r']) { const b = r.extra[n]; if (b) b.quaternion.setFromEuler(E1.set(-o.ep, o.ey, 0, 'YXZ')); }
  }
  _rosto(dt) { const p = this.pisca, r = this.rig, f = this.estado.fala || 0; if ((p.t -= dt) < 0) { p.k = 1; p.t = Math.random() < .15 ? .28 : 2 + Math.random() * 4; } if (p.k > 0) { p.k -= dt / .17; } const u = p.k > 0 ? Math.sin(lim(p.k, 0, 1) * PI) : 0, morto = this.fogo.corpo?.inf.morte && this.fogo.corpo.t > .8 ? .8 : 0, c = Math.max(u, morto, this.olhosFechados || 0); for (const s of ['l', 'r']) { const a = r.extra['lid_up_' + s], b = r.extra['lid_lo_' + s]; if (a) a.quaternion.setFromEuler(E1.set(c * .5 + lim(-this.olhar.ep, -.1, .25) * .5, 0, 0)); if (b) b.quaternion.setFromEuler(E1.set(-c * .1, 0, 0)); } this.fala += (f - this.fala) * expo(dt, .05); const j = r.extra.jaw; if (j) j.quaternion.setFromEuler(E1.set(this.fala * (.07 + .07 * ruido(this.t * 7, this.s)) + this.cans * .05 + (this.boca || 0), 0, 0)); }
  pega(l) { const m = this.rig.mao[l === 'e' || l === 'l' ? 'l' : 'r'], y = new THREE.Vector3().fromArray(m.eixo), z = new THREE.Vector3().fromArray(m.n).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z); return { pos: new THREE.Vector3().fromArray(m.pos), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; }
}
import { entre as entreG } from './anim_mat.js';
const COXA = { pos: .93, raio: .1, dentro: .22 }, MA = new THREE.Matrix4(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), QA = new THREE.Quaternion(), POLO_CE = [.6, -.35, -.4], POLO_CD = [-.6, -.35, -.4];
const E1 = new THREE.Euler(), UM2 = new Float64Array(4), mask0 = mask([[0, 0, 1], [1, 1, .4], [14, 21, 1]]), POLO_ME = [.5, -.75, -.35], POLO_MD = [-.5, -.75, -.35], POLO_JE = [.34, 0, .2], POLO_JD = [-.34, 0, .2];
