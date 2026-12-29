// Fauna: animais soltos do mundo. Nascem por região longe da vista, pastam em bando, fogem, caçam e podem ser caçados e montados.
//   J.fauna = new Fauna(J); await J.fauna.carregar(); a cada quadro (fora de pausa): J.fauna.atualizar(dt)
// Os bichos ficam em J.feras (são Ser de ia.js): flechas, golpes e eliminação já os encontram.
// Abater conta como 'matou' nas regras; carne e couro vêm ao esfolar a caça (botão de interagir). Cavalo: chegue de mansinho e acalme.
import * as THREE from 'three';
import { Ser } from './ia.js';
import { Fera } from './feras/fera.js';
import { TODAS as ESPECIES, CRIATURAS, carregar as carregarCriatura, criarCorpo } from './feras/criaturas.js';
import { relogio } from './feras/monstros/monstro.js';
import { Aves } from './feras/aves.js';
import { criarSela } from './feras/sela.js';
import { LUGARES } from './mapa.js';
import { ITENS } from './rpg/itens.js';
import { Rastros } from './feras/rastros.js';

const LIMITE = { baixa: 7, media: 12, alta: 18 }, SOME = 175, FUNDO = 2500; // x > FUNDO = masmorra
const NOITE = { lobo: 2.4, cervo: .5, cavalo: .3, javali: .8, urso: .7, rato: 1.6 };
const TONS = { cavalo: ['#ffffff', '#8d807a', '#ffeccb', '#c4aa98'], lobo: ['#ffffff', '#b9b2ad', '#ecdcc4', '#9a9490'], cervo: ['#e6eaf2', '#dcdcdc', '#c8ccd2'], javali: ['#ffffff', '#e8d0b4', '#b8aca6'], urso: ['#ffffff', '#dcbc9c', '#b0a6a4'], rato: ['#ffffff', '#d2bca4'] };
const sorte = (a, b) => a + Math.random() * (b - a), inteiro = (a, b) => a + (Math.random() * (b - a + 1) | 0), um = l => l[Math.random() * l.length | 0];
const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _e = new THREE.Sphere();

class Bicho extends Ser {
  get especieDados() { return ESPECIES[this.especie]; }
  mudar(e) {
    if (this.estado === e) return; super.mudar(e); if (e === 'parado') this.alvo = null;
    if (!this.bando || (e !== 'fugir' && e !== 'combate')) return; // o susto (ou a caçada) se espalha pelo bando
    for (const o of this.bando) if (o !== this && o.vivo && !o.domada && o.estado !== e && this.dist(o) < 40) { o.alvo = this.alvo || this.J.jogador; o.alerta = 1; o.mudar(e); }
  }
  pensar(dt) {
    this.fera.pastar = false; if (this.montadoPor) return; if (this.domada) return this.seguirDono(dt);
    this.fome -= dt; const presa = this.d.comportamento === 'presa';
    if (presa && (this.tMedo -= dt) < 0) { this.tMedo = .5; for (const p of this.J.feras) if (p.vivo && p.time === 'fera' && p.estado === 'combate' && this.dist(p) < 18) { this.alvo = p; this.alerta = 1; this.mudar('fugir'); break; } }
    if (this.especie === 'lobo') this.d.vel.correr = this.alvo?.time === 'presa' ? 10.6 : ESPECIES.lobo.ia.correr; // arranque atrás da caça
    super.pensar(dt);
    if (presa && this.estado === 'parado' && this.alerta < .12) this.fera.pastar = this.espera > 0 && (this.t + this.cor * 40) % 17 < 12;
  }
  vagar(dt) { const l = this.bando?.find(b => b.vivo); if (l && l !== this) this.casa.copy(l.pos); super.vagar(dt); }
  presaPerto() { return this.fome > 0 || this.especie !== 'lobo' ? null : super.presaPerto(); }
  lutar(dt) { // atrás da caça não há roda de combate: corre e morde
    const al = this.alvo; if (al?.time !== 'presa' || !al.vivo || this.atacando) return super.lutar(dt);
    const D = this.dist(al); if (D > 60 || this.tempo > 35) { this.fome = sorte(60, 160); this.alvo = null; this.alerta = 0; return this.mudar('voltar'); }
    this.tAtaque -= dt; this.andarPara(al.pos.x, al.pos.z, this.d.vel.correr, dt, 7); if (D < 1.6 + al.raio && this.tAtaque <= 0) this.iniciarAtaque(al);
  }
  golpear(dt) { // Ser só fere o jogador e os aliados; aqui o lobo também alcança a caça
    const g = this.atacando, antes = g.feito; super.golpear(dt); const al = g.al; if (!g.feito && al.time === 'presa') { const v = this.d.vel.correr; this.vel.x = Math.sin(this.ry) * v; this.vel.z = Math.cos(this.ry) * v; }
    if (!antes && g.feito && al !== this.J.jogador && !this.J.aliados?.includes(al) && al.vivo && this.dist(al) < (g.a.alcance || 1.5) + al.raio + 1.2) { al.receberDano({ dano: this.d.dano * 1.6, de: this, dir: { x: Math.sin(this.ry), z: Math.cos(this.ry) }, tipo: 'corte', forca: .8 }); if (!al.vivo) this.fome = sorte(150, 400); }
  }
  receberDano(i) { if (this.domada && i.de === this.J.jogador) return { imune: true }; const cheia = this.vida >= this.vidaMax; const r = super.receberDano(i); if (cheia && !this.vivo) this.limpo = true; // um golpe só: couro inteiro
    if (this.vivo && this.d.comportamento === 'presa') this.alerta = 1; return r; }
  morrer(i) {
    this.avisouMorte = true; super.morrer(i); this.tMorto = 0; const J = this.J, tipo = this.especieDados.rpg;
    if (tipo && (i.de === J.jogador || i.de?.time === 'jogador')) J.regras?.emitir?.('matou', { alvo: tipo, nivel: this.nivel > 1 ? this.nivel : undefined, furtivo: !!i.silencioso, semSaque: true, pos: this.pos });
    if (this.domada) { this.domada = false; J.ui?.aviso?.('Seu cavalo caiu.'); }
  }
  seguirDono(dt) {
    const jg = this.J.jogador, D = this.dist(jg); this.t += dt; if (this.vida < this.vidaMax) this.vida = Math.min(this.vidaMax, this.vida + dt * 2);
    if (this.folego < this.folegoMax) { this.folego = Math.min(this.folegoMax, this.folego + dt * 14); if (this.folego > 30) this.cansado = false; }
    if (D > 26) this.chamado = true; if (this.chamado && D < 3.6) this.chamado = false;
    if (this.chamado) this.andarPara(jg.pos.x, jg.pos.z, D > 9 ? this.d.vel.correr : this.d.vel.andar * 1.6, dt, 4); else { this.frear(dt); this.fera.pastar = D > 4 && this.t % 23 < 13; }
    this.est.olhar = D < 7 && !this.fera.pastar ? jg.pos : null;
  }
}

export class Fauna {
  constructor(J) { this.J = J; J.feras ||= []; this.max = LIMITE[J.q?.nivel] || 12; if (J.q?.ultra) this.max += 6; this.ids = new Set(); this.t = 0; this.tNasce = 0; this.inicio = 1; this.seed = 11; this.pAnt = new THREE.Vector3(1e9, 0, 0); this.lista = []; this.pronta = false; this.aves = J.q?.nivel === 'baixa' ? null : new Aves(J); this.rastros = new Rastros(J); }
  // primeiro os de caça; o resto chega em segundo plano sem segurar a entrada no jogo
  async carregar() {
    const poe = async ids => { await Fera.carregar(ids); ids.forEach(i => this.ids.add(i)); };
    const bicho = async id => { await carregarCriatura(id); this.ids.add(id); };
    await poe(['cervo', 'lobo', 'javali']); this.pronta = true; poe(['cavalo', 'urso', 'rato']).then(() => Promise.all(Object.keys(CRIATURAS).map(bicho))).catch(e => console.warn('fauna', e));
    const J = this.J; (J.interacoes ||= []).push(() => { const a = this.acao(); return a && { texto: a.texto, icone: a.icone, nome: a.nome, x: a.s.pos.x, y: a.s.pos.y - .6, z: a.s.pos.z }; });
    J.aoChamarMontaria = f => { f.chamado = true; if (f.dist(J.jogador) > 60) this.trazer(f, 34); };
    J.aoAssobiar = () => { this.tCavalo = 0; this.assobiou = true; }; // cavalo sumido ou caído volta ao assobio
  }
  // ---------- criar e tirar
  criar(id, x, z, op = {}) {
    const J = this.J, E = ESPECIES[id], y = op.y ?? J.terreno.altura(x, z), filhote = !!op.filhote, escala = (op.escala || sorte(.93, 1.08)) * (filhote ? .58 : 1);
    const nova = CRIATURAS[id]; let ficha = null, nivel = 1; if (E.rpg && J.regras?.e) try { nivel = J.regras.nivelInimigo(E.rpg, J.terreno.bioma(x, z)); ficha = J.regras.criarInimigo(E.rpg, { nivel, elite: false }); } catch { /* região sem faixa de nível */ }
    const comp = E.temperamento === 'presa' ? 'presa' : 'fera', k = filhote ? .5 : 1;
    const s = new Bicho(J, { x, y, z, ry: sorte(-3.1, 3.1), time: comp === 'presa' ? 'presa' : 'fera', nome: E.nome, nivel, especie: id,
      d: { vida: Math.round((ficha?.vida || E.ia.vida) * (nova && !nova.monstro ? 1.3 : 1) * k), dano: ficha?.dano || E.ia.dano, ...(nova?.hab && { hab: nova.hab }), arma: 'nenhuma', comportamento: comp, visao: E.ia.visao, audicao: E.ia.audicao, covarde: id === 'lobo' || id === 'javali', peso: id === 'urso' || id === 'penedo' ? 2.2 : id === 'cavalo' || id === 'lagarto_lava' ? 1.6 : 1, territorio: op.bando?.length ? 7 : 20, vel: { andar: E.ia.andar, correr: E.ia.correr } } });
    s.fera = nova ? criarCorpo(id, { escala, seed: ++this.seed, q: J.q }) : new Fera(id, { escala, seed: ++this.seed, tom: um(TONS[id] || ['#ffffff']), femea: op.femea || filhote }); s.raio = s.fera.raio; s.altura = s.fera.altura; s.tMedo = Math.random(); s.fome = sorte(20, 160); s.espera = sorte(0, 6); s.dFauna = 0; s.acum = 0;
    s.bando = op.bando || null; op.bando?.push(s); s.fera.g.position.copy(s.pos); J.cena.add(s.fera.g); J.feras.push(s); this.lista.push(s); return s;
  }
  tirar(s) { const f = this.J.feras, i = f.indexOf(s), j = this.lista.indexOf(s), b = s.bando?.indexOf(s) ?? -1; if (i >= 0) f.splice(i, 1); if (j >= 0) this.lista.splice(j, 1); if (b >= 0) s.bando.splice(b, 1); s.vida = 0; s.fera.dispose(); }
  // ---------- onde pode nascer: chão firme, sem estrada, água, lugar ou barranco
  serve(x, z) {
    const T = this.J.terreno; if (Math.abs(x) > 1950 || Math.abs(z) > 1950) return false; for (const l of LUGARES) if (Math.hypot(l.x - x, l.z - z) < l.r + 14) return false;
    const h = T.altura(x, z); if (T.agua?.(x, z) > h - .3 || T.lava?.(x, z) || T.estrada?.(x, z) > .3) return false;
    return Math.abs(T.altura(x + 3, z) - T.altura(x - 3, z)) < 3.4 && Math.abs(T.altura(x, z + 3) - T.altura(x, z - 3)) < 3.4;
  }
  nascer(perto) {
    const J = this.J, P = J.jogador.pos, a = Math.random() * 6.283, r = perto ? sorte(26, 85) : sorte(62, 125), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (!this.serve(x, z)) return false;
    if (!perto && r < 100) { _m.multiplyMatrices(J.camera.projectionMatrix, J.camera.matrixWorldInverse); _f.setFromProjectionMatrix(_m); _e.center.set(x, J.terreno.altura(x, z) + 1, z); _e.radius = 6; if (_f.intersectsSphere(_e)) return false; }
    const reg = J.terreno.bioma(x, z), n = J.ceu?.noite || 0, L = []; let soma = 0; const conta = i => this.lista.filter(s => s.especie === i && s.vivo && !s.domada).length;
    for (const id of this.ids) { const p = (ESPECIES[id].regioes[reg] || 0) * (1 + ((NOITE[id] || 1) - 1) * n) / (1 + conta(id) * .6); if (p > 0 && !(conta(id) >= ESPECIES[id].max) && !(ESPECIES[id].temperamento === 'bravo' && r < 45) && !(id === 'urso' && (conta(id) || r < 60)) && !(id === 'lobo' && r < 50)) { L.push([id, p]); soma += p; } }
    if (!L.length) return false; let q = Math.random() * soma, id = L[0][0]; for (const [i, p] of L) { if ((q -= p) <= 0) { id = i; break; } }
    const [g0, g1] = ESPECIES[id].grupo, qt = inteiro(g0, g1), bando = []; for (let i = 0; i < qt; i++) { const b = i * 2.4, d = i ? sorte(3, 8) : 0, X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d; if (!i || this.serve(X, Z)) this.criar(id, X, Z, { bando, femea: id === 'cervo' && i > 0, filhote: !CRIATURAS[id] && id !== 'lobo' && i > 1 && Math.random() < .4 }); }
    return true;
  }
  // ratazanas entre os pontos da masmorra
  masmorra() {
    const J = this.J, P = J.jogador.pos, pts = (J.construcoes?.pontos || []).filter(p => p.lugar === 'masmorra' && /patrulha|guarda|bau|prisao/.test(p.tipo) && Math.hypot(p.x - P.x, p.z - P.z) > 9 && Math.hypot(p.x - P.x, p.z - P.z) < 45); if (!pts.length || !this.ids.has('rato')) return;
    const p = um(pts), y = J.fisica.chao(p.x, p.z, p.y + .6, .3).y; if (y > -900) this.criar('rato', p.x + sorte(-.4, .4), p.z + sorte(-.4, .4), { y, escala: sorte(1, 1.4) }).d.territorio = 3;
  }
  // montaria do jogador perto dele
  trazer(f, d) { const P = this.J.jogador.pos, c = this.J.camera.position; for (let i = 0; i < 14; i++) { const a = Math.atan2(c.x - P.x, c.z - P.z) + sorte(-1, 1) * (.4 + i * .2), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (i < 13 && !this.serve(x, z)) continue; f.pos.set(x, this.J.terreno.altura(x, z), z); f.vel.set(0, 0, 0); f.fera.pAnt.ok = 0; return; } }
  selar(s) { const J = this.J; s.domada = true; s.time = 'jogador'; s.d.comportamento = 'neutro'; s.bando?.splice(s.bando.indexOf(s), 1); s.bando = null; s.alerta = 0; s.p = 0; s.alvo = null; s.estado = 'parado'; Object.assign(s.d.vel, { andar: 1.7, correr: 7.5, galope: 13 }); s.nome = J.regras?.fera?.(J.regras.e?.feraAtiva)?.nome || 'Cavalo'; if (!s.arreio) { s.arreio = criarSela(); s.fera.sela.add(s.arreio); } }
  // ---------- interagir
  acao() {
    const jg = this.J.jogador, P = jg?.pos; if (!P || jg.montaria) return null; let m = null, M = 1.7;
    for (const s of this.lista) { const morto = !s.vivo; if (morto ? s.esfolado : s.especie !== 'cavalo' || s.domada || !jg.mover?.montaria) continue; if (Math.abs(s.pos.y - P.y) > 2.2) continue; const d = s.dist(jg) - s.raio - (morto ? 0 : 1); if (d < M) { M = d; m = s; } }
    if (!m) { const r = jg.agachado && this.rastros.perto(P, 1.5); return r ? { s: { pos: r }, rastro: true, texto: 'Examinar rastro', icone: 'olhoFera', nome: ESPECIES[r.especie].nome, fazer: () => this.rastros.examinar(r, ESPECIES[r.especie].nome) } : null; }
    const nome = ESPECIES[m.especie].nome; return m.vivo ? { s: m, texto: 'Acalmar', icone: 'montar', nome, fazer: () => this.acalmar(m) } : { s: m, texto: 'Esfolar', icone: 'interagir', nome, fazer: () => this.esfolar(m) };
  }
  interagir(rastro = false) { const a = this.acao(); if (!a || !!a.rastro !== rastro) return false; a.fazer(); return true; }
  esfolar(s) {
    const { J } = this, R = J.regras; s.esfolado = true; s.tMorto = 0; J.jogador.tocar?.(['colher', 'abrir_bau'], { camada: 'corpo' }); J.som?.tocar?.('esfolar', { pos: s.pos });
    const itens = []; for (const [id, a, b, ch] of ESPECIES[s.especie].saque) if (ITENS[id] && Math.random() < ch) { const qtd = Math.max(1, Math.round(inteiro(a, b) * (s.fera.esc < .7 ? .5 : 1))) + (s.limpo && id === 'couro' ? 1 : 0); itens.push(R.criarItem(id, { qtd })); }
    R.receber({ ouro: 0, itens }); R.avisar('saque', { ouro: 0, itens, alvo: ESPECIES[s.especie].rpg, pos: s.pos }); for (const x of itens) R.emitir('pegou', { alvo: x.id, qtd: x.qtd, jaTem: true });
  }
  acalmar(s) {
    const { J } = this, R = J.regras, isca = R.conta?.('isca_raiz') > 0 ? 'isca_raiz' : undefined; s.frear(1);
    if (R.domar('cavalo', { calma: J.jogador.agachado ? 1 : .55, isca, nivel: 10, adulta: true })) { const f = R.e.feras[R.e.feras.length - 1]; R.e.feraAtiva = f.uid; for (const o of [...this.lista]) if (o.domada) this.tirar(o); this.selar(s); s.chamado = false; J.ui?.anuncio?.(f.nome, 'Agora é sua montaria. Assobie para chamar'); }
    else { s.alvo = J.jogador; s.alerta = 1; s.mudar('fugir'); J.ui?.aviso?.('Ele se assustou. Chegue abaixado e devagar.'); }
  }
  // ---------- quadro
  atualizar(dt) {
    const { J } = this, jg = J.jogador; if (!this.pronta || !jg || !dt) return; const P = jg.pos, dentro = P.x > FUNDO, C = J.camera.position; this.t += dt;
    if (!this.ligado) { this.ligado = true; const ant = jg.aoInteragir; jg.aoInteragir = () => this.interagir() || ant?.() || this.interagir(true); }
    if (P.distanceTo(this.pAnt) > 90) this.inicio = 1; this.pAnt.copy(P); // chegou agora: povoa em volta sem esperar
    for (let i = this.lista.length - 1; i >= 0; i--) { const s = this.lista[i]; if (!s.domada && (s.dist(jg) > SOME || (s.pos.x > FUNDO) !== dentro)) this.tirar(s); }
    if ((this.tNasce -= dt) <= 0) {
      this.tNasce = .7; const vivos = this.lista.filter(s => s.vivo && !s.domada).length;
      if (dentro) { if (vivos < 4) this.masmorra(); }
      else { const v = this.inicio ? 40 : 3; for (let i = 0, n = vivos; i < v && n < this.max; i++) if (this.nascer(!!this.inicio)) n = this.lista.length; this.inicio = 0; }
      const f = J.regras?.fera?.(J.regras.e?.feraAtiva); if (!dentro && f?.especie === 'cavalo' && this.ids.has('cavalo') && jg.mover?.montaria && !this.lista.some(s => s.domada && s.vivo) && !(this.t < (this.tCavalo || 0))) { this.assobiou = false; const s = this.criar('cavalo', P.x, P.z, { escala: 1 }); this.trazer(s, 14); this.selar(s); s.vida = s.vidaMax; this.tCavalo = this.t + 120; }
    }
    for (let i = this.lista.length - 1; i >= 0; i--) {
      const s = this.lista[i], D = s.dist(jg); if (!s.vivo) { s.tMorto += dt; if (s.esfolado ? s.tMorto > 25 && D > 12 : s.tMorto > 240 || D > 140) { this.tirar(s); continue; } }
      if (s.domada && s.vivo) { if (s.montadoPor) { /* o jogador move */ } else if (dentro) { s.fera.g.visible = false; continue; } else if (D > 150) this.trazer(s, 40); s.fera.g.visible = true; }
      const d = s.pos.distanceTo(C), n = d < 17 ? 0 : d < 48 ? 1 : 2; if (s.nLod !== n) s.fera.lod(s.nLod = n);
      s.acum += dt; if (d > 60 && !s.montadoPor && (this.quadro + i) % (d > 110 ? 4 : 2)) continue; const h = Math.min(.2, s.acum); s.acum = 0; s.atualizar(h, d);
    }
    if (this.assobiou) { this.assobiou = false; if (!this.lista.some(s => s.domada && s.vivo)) J.ui?.aviso?.('Nenhum cavalo responde.'); else this.tNasce = 0; }
    this.rastros.atualizar(dt, this.lista, ESPECIES);
    this.quadro = (this.quadro || 0) + 1 | 0; relogio(dt); this.aves?.atualizar(dt);
  }
}
