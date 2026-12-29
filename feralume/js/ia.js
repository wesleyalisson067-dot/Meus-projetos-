// Inteligência de guardas, moradores e feras. Entidade comum do contrato: pos, ry, raio, altura, vida, time, receberDano(info), estado.
// info de dano: {dano, de, dir:{x,z}, tipo, forca:0..2, critico, silencioso, elem}
import * as THREE from 'three';
import { jeitoDe, habilidadeDe } from './rpg/inimigos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const dang = (a, b) => { a = (b - a) % (Math.PI * 2); return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
let NID = 0;
const o1 = V(), o2 = V(), d1 = V();
/* dados do tipo: {nome,vida,dano,defesa,vel:{andar,correr},visao,audicao,alcance,arma,comportamento:'guarda'|'arqueiro'|'bruto'|'capitao'|'mago'|'fera'|'presa'|'neutro'|'chefe',xp,ataques} */
export class Ser {
  constructor(J, o) {
    Object.assign(this, { J, id: 's' + (++NID), time: 'neutro', raio: .35, altura: 1.8, nivel: 1, estado: 'parado', alerta: 0, vel: V(), velY: 0, chao: true, ry: 0, atordoado: 0, postura: 1, tempo: 0, tAtaque: 1 + Math.random(), t: Math.random() * 9, tHab: 2 + Math.random() * 3, rota: null, iRota: 0, memoria: null, visivel: true, marcado: false, mover: {} }, o);
    this.pos = V(o.x ?? o.pos?.x, o.y ?? o.pos?.y, o.z ?? o.pos?.z); this.casa = this.pos.clone(); this.ryCasa = this.ry; const d = this.d = { vida: 100, dano: 12, defesa: 0, visao: 26, audicao: 14, alcance: 1.9, arma: 'espada', comportamento: 'guarda', xp: 20, ...o.d, vel: { andar: 1.35, correr: 4.6, ...o.d?.vel } };
    this.vidaMax = this.vida = o.vida ?? d.vida; this.est = { vel: V(), giro: 0, chao: true, agachado: false, guarda: false, arma: 'nenhuma', olhar: null, ferido: 0 }; this.lado = Math.random() < .5 ? -1 : 1; this.cor = .85 + Math.random() * .3;
  }
  get vivo() { return this.vida > 0; }
  get anim() { return this.pessoa?.anim; }
  // tipoRpg chega depois do construtor, por isso o jeito é lido na hora
  get jeito() { return this.d.jeito || jeitoDe(this.tipoRpg); }
  get habilidade() { return this.d.hab !== undefined ? this.d.hab : habilidadeDe(this.tipoRpg); }
  olho(v) { return v.set(this.pos.x, this.pos.y + this.altura * .92, this.pos.z); }
  dist(e) { return Math.hypot(this.pos.x - e.pos.x, this.pos.z - e.pos.z); }
  mudar(e) { if (this.estado === e) return; const a = this.estado; this.estado = e; this.tempo = 0; this.J.regras?.emitir?.('estadoInimigo', { ser: this, de: a, para: e }); }
  // ---- sentidos: devolve 0..1 de quanto percebe o alvo agora
  percebe(al) {
    if (!al?.vivo || al.invisivel || al.escondido) return 0; const dx = al.pos.x - this.pos.x, dz = al.pos.z - this.pos.z, D = Math.hypot(dx, dz), J = this.J; let p = 0;
    const cego = J.ceu ? 1 - .45 * (J.ceu.noite || 0) - (/neblina|areia|tempestade/.test(J.ceu.clima) ? .3 : 0) : 1, alc = this.d.visao * cego * (al.agachado ? .55 : 1) * (this.alerta > .9 ? 1.5 : 1) * (al.discricao ?? 1);
    if (D < alc) { const a = Math.abs(dang(this.ry, Math.atan2(dx, dz))); if (a < 1.05 || (this.alerta > .5 && a < 1.6) || D < 1.3) { if (this.J.fisica.visao(this.olho(o1), o2.set(al.pos.x, al.pos.y + (al.agachado ? .9 : 1.5), al.pos.z))) p = cl(1.25 - D / alc, .12, 1) * (a > .6 ? .6 : 1); } }
    const r = (al.ruido || 0) * this.d.audicao; if (D < r) p = Math.max(p, .35 * (1 - D / r) + .1); return p;
  }
  andarPara(x, z, v, dt, giro = 6) {
    let dx = x - this.pos.x, dz = z - this.pos.z; const D = Math.hypot(dx, dz); if (D < .05) { this.frear(dt); return D; } dx /= D; dz /= D;
    if (this.desvio > 0) { this.desvio -= dt; const a = this.ladoDesvio * 1.25, c = Math.cos(a), s = Math.sin(a), q = dx * c + dz * s; dz = -dx * s + dz * c; dx = q; }
    const f = Math.min(1, D / .8); this.alvoV(dx * v * f, dz * v * f, dt); this.ry += cl(dang(this.ry, Math.atan2(dx, dz)), -giro * dt, giro * dt); return D;
  }
  alvoV(x, z, dt) { const k = 1 - Math.exp(-7 * dt); this.vel.x += (x - this.vel.x) * k; this.vel.z += (z - this.vel.z) * k; }
  frear(dt) { this.alvoV(0, 0, dt); }
  virar(x, z, dt, v = 7) { this.ry += cl(dang(this.ry, Math.atan2(x - this.pos.x, z - this.pos.z)), -v * dt, v * dt); }
  fisica(dt) {
    const F = this.J.fisica, p = this.pos; if (this.vivo) this.separar();
    const x0 = p.x, z0 = p.z, T = this.J.terreno; p.x += this.vel.x * dt; p.z += this.vel.z * dt; const h = F.empurrar(p, this.raio, this.altura, .55);
    if (h.length && Math.hypot(this.vel.x, this.vel.z) > .5 && !(this.desvio > 0)) { this.desvio = .5 + Math.random() * .5; this.ladoDesvio = Math.random() < .5 ? -1 : 1; }
    const c = F.chao(p.x, p.z, p.y, this.chao ? .7 : .2); if (this.voando) { const alvo = c.y + (this.altVoo || 0); this.velY = 0; p.y += (alvo - p.y) * (1 - Math.exp(-2 * dt)); this.chao = false; return; }
    if (this.vivo && this.chao && c.y < p.y - 2.2 && this.estado !== 'caindo') { p.x = x0; p.z = z0; this.vel.x = this.vel.z = 0; this.desvio = .8; this.ladoDesvio = -this.ladoDesvio || 1; return; } // não pula de penhasco
    if (T?.agua && !this.d.nada && this.vivo && T.agua(p.x, p.z) > c.y + 1.1) { p.x = x0; p.z = z0; this.desvio = 1; return; }
    if (p.y > c.y + .05) { if (this.chao && p.y - c.y < .7) p.y = c.y; else { this.velY -= 18 * dt; p.y += this.velY * dt; this.chao = false; if (p.y <= c.y) { const q = -this.velY; p.y = c.y; this.velY = 0; this.chao = true; if (q > 11) this.receberDano({ dano: (q - 10) * 14, tipo: 'queda', forca: 2 }); } } } else { p.y = c.y; this.velY = 0; this.chao = true; } this.solo = c.solo;
  }
  // corpos não se atravessam: cada um sai meio caminho (a parede é resolvida logo depois, em fisica)
  separar() {
    for (const e of this.J.inimigos) { if (e === this || !e.vivo || e.preso || Math.abs(e.pos.y - this.pos.y) > 1.2) continue; let x = this.pos.x - e.pos.x, z = this.pos.z - e.pos.z, D = Math.hypot(x, z); const m = this.raio + e.raio + .15; if (D >= m) continue; if (D < .01) { x = this.lado; z = .3; D = Math.hypot(x, z); } const k = Math.min(.08, (m - Math.min(D, m)) * .5); this.pos.x += x / D * k; this.pos.z += z / D * k; }
  }
  // quanto há de livre numa direção, até max metros (parede, grade, móvel)
  livre(dx, dz, max = 2) { const q = this.J.fisica.raio?.(o2.set(this.pos.x, this.pos.y + 1, this.pos.z), d1.set(dx, 0, dz), max, true); return q ? q.dist : max; }
  receberDano(i) {
    if (!this.vivo) return { morto: true }; const J = this.J, de = i.de; let d = i.dano; const costas = de && Math.abs(dang(this.ry, Math.atan2(de.pos.x - this.pos.x, de.pos.z - this.pos.z))) > 2;
    if (this.est.guarda && !costas && i.tipo !== 'magia') {
      if (i.quebra) { this.est.guarda = false; this.atordoado = 1.2; this.anim?.tocar?.('dano_guarda'); }
      else { const escudo = this.jeito === 'bloqueador'; this.postura -= (escudo ? .16 : .25) * (1 + (i.forca || 0)); J.fx?.impacto?.(o1.set(this.pos.x, this.pos.y + 1.2, this.pos.z), i.dir, { tipo: 'metal', forca: 1 }); J.som?.tocar?.('espada_choque', { pos: this.pos }); this.anim?.tocar?.('bloqueio_impacto', { camada: 'tronco' }); if (i.dir) { this.vel.x += i.dir.x; this.vel.z += i.dir.z; } if (this.postura > 0) { if (escudo) this.tAtaque = Math.min(this.tAtaque, .2); return { bloqueado: true }; } this.est.guarda = false; this.atordoado = 1.6; this.anim?.tocar?.('dano_guarda'); }
    }
    d = Math.max(1, d * (100 / (100 + (this.d.defesa || 0)))); this.vida -= d; this.est.ferido = 1 - this.vida / this.vidaMax; this.alvo = de && de.time !== this.time ? de : this.alvo; if (!i.silencioso) this.alerta = 1; J.ui?.danoNumero?.(this, Math.round(d), i);
    if (this.vida <= 0) return this.morrer(i), { morto: true, dano: d };
    const peso = this.d.peso || 1, firme = this.atacando?.a.inaparavel && (i.forca || 0) < 2; // golpe vermelho não se interrompe com tapa
    this.pressao = this.t - (this.tApanhou ?? -9) < 1.6 ? (this.pressao || 0) + 1 : 1; this.tApanhou = this.t;
    if (this.pressao >= 3 && !firme && !i.quebra && (i.forca || 0) < 1.4 && !this.fera && this.d.comportamento !== 'chefe') { this.pressao = 0; this.recuo = .45; this.atacando = null; J.combate?.soltarFicha?.(this); } // apanhou demais: salta para trás
    if (!firme && ((i.forca || 0) >= peso || this.d.comportamento !== 'chefe' && Math.random() < .55)) { this.atordoado = Math.max(this.atordoado, .28 + .35 * (i.forca || 0) / peso); this.atacando = null; J.combate?.soltarFicha?.(this); }
    if (i.dir) { this.vel.x += i.dir.x * (i.forca || .4) * 3 / peso; this.vel.z += i.dir.z * (i.forca || .4) * 3 / peso; }
    this.anim?.tocar?.((i.forca || 0) > 1.4 ? 'derrubado' : costas ? 'dano_costas' : 'dano_peito', { camada: 'corpo' }); this.fera && (this.dFera = 1); this.pessoa?.efeito?.('dano', 1); J.som?.tocar?.(this.voz('dor'), { pos: this.pos, vol: .8 });
    if (!/neutro|presa/.test(this.d.comportamento)) { if (this.estado !== 'combate') this.mudar('combate'); this.avisar(18); } else this.mudar('fugir'); return { dano: d };
  }
  voz(q) { return this.fera ? `fera_${this.especie}_${q}` : `voz_${this.fem ? 'fem' : 'masc'}_${q}`; }
  morrer(i) {
    this.vida = 0; this.mudar('morto'); this.J.combate?.soltarFicha?.(this); this.atacando = null; if (!i.par) this.anim?.tocar?.(i.forca > 1.4 ? 'morte_impacto' : i.silencioso ? 'morte_silenciosa' : 'morte_frente', { camada: 'corpo', segura: true }); this.J.som?.tocar?.(this.voz('morte'), { pos: this.pos, vol: i.silencioso ? .15 : 1 });
    this.J.aoMorrer?.(this, i); if (!i.silencioso) this.avisar(16);
  }
  avisar(r) { for (const e of this.J.inimigos) if (e !== this && e.vivo && e.time === this.time && !e.fera === !this.fera && this.dist(e) < r) { e.alerta = Math.max(e.alerta, .8); e.memoria = (this.alvo || this.J.jogador)?.pos?.clone() || e.memoria; if (e.estado === 'parado' || e.estado === 'patrulha') e.mudar('procurar'); } }
  // ---- decisão
  pensar(dt) {
    const J = this.J, jg = J.jogador, c = this.d.comportamento; this.tempo += dt; this.t += dt; this.tHab -= dt; if (this.atordoado > 0) { this.atordoado -= dt; this.frear(dt); return; } this.postura = Math.min(1, this.postura + dt * .12);
    if (this.time === 'neutro' && c !== 'presa') return this.viver(dt);
    // percepção em ritmo reduzido, com fase própria
    this.tp = (this.tp || Math.random() * .2) - dt; if (this.tp <= 0) { this.tp = .16; let al = this.alvo?.vivo ? this.alvo : jg; if (c === 'fera' && this.time === 'fera' && !this.alvo) al = this.presaPerto() || jg; if (al && al.time !== this.time) { const p = this.percebe(al); this.p = p; if (p > 0) { this.alerta = cl(this.alerta + p * .16 * (c === 'capitao' ? 1.7 : 1.15)); if (p > .15) { this.memoria = (this.memoria || V()).copy(al.pos); this.visto = al; } if (this.alerta >= 1 || (this.estado === 'combate')) this.alvo = al; } else if (this.estado !== 'combate') this.alerta = cl(this.alerta - .016); } if (this.estado !== 'combate' && this.estado !== 'morto' && c !== 'presa') this.verCorpos(); }
    if (c === 'presa') { if (this.p > .1 || this.alerta > .3 || this.estado === 'fugir') return this.fugir(dt, this.alvo || jg); return this.vagar(dt); }
    switch (this.estado) {
      case 'combate': return this.lutar(dt);
      case 'procurar': return this.procurar(dt);
      case 'suspeita': this.virar(this.memoria.x, this.memoria.z, dt, 3); this.frear(dt); if (this.alerta >= 1) this.entrarCombate(); else if (this.tempo > 1.6 && this.alerta > .45) this.mudar('procurar'); else if (this.tempo > 4) this.mudar(this.rota ? 'patrulha' : 'parado'); return;
      case 'fugir': return this.fugir(dt, this.alvo || jg);
      case 'voltar': if (this.andarPara(this.casa.x, this.casa.z, this.d.vel.andar, dt) < .6) { this.mudar(this.rota ? 'patrulha' : 'parado'); } break;
      case 'patrulha': this.patrulhar(dt); break;
      default: this.rota ? this.mudar('patrulha') : c === 'fera' ? this.vagar(dt) : (this.frear(dt), this.guardar(dt));
    }
    if (this.alerta >= 1) this.entrarCombate(); else if (this.alerta > .3 && this.memoria) { this.mudar('suspeita'); if (!this.fera) J.som?.tocar?.(this.voz('suspeita'), { pos: this.pos }); }
  }
  entrarCombate() { this.mudar('combate'); this.J.som?.tocar?.(this.voz('alerta'), { pos: this.pos }); if (!this.fera) this.avisar(22); this.J.ui?.alerta?.(this.pos, 1); }
  verCorpos() { for (const e of this.J.inimigos) if (!e.vivo && !e.vistoMorto && !e.fera && !this.fera && this.dist(e) < 12 && !e.escondido) { const a = Math.abs(dang(this.ry, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))); if (a < 1 && this.J.fisica.visao(this.olho(o1), o2.set(e.pos.x, e.pos.y + .4, e.pos.z))) { e.vistoMorto = true; this.alerta = .85; this.memoria = e.pos.clone(); this.mudar('procurar'); this.avisar(20); } } }
  guardar(dt) { if (this.t % 7 < dt) this.olharRy = this.ryCasa + (Math.random() - .5) * 1.6; this.ry += cl(dang(this.ry, this.olharRy ?? this.ryCasa), -1.3 * dt, 1.3 * dt); if (Math.hypot(this.pos.x - this.casa.x, this.pos.z - this.casa.z) > 1.2) this.mudar('voltar'); }
  patrulhar(dt) { const p = this.rota[this.iRota]; if (this.espera > 0) { this.espera -= dt; this.frear(dt); return; } if (this.andarPara(p.x ?? p[0], p.z ?? p[p.length - 1], this.d.vel.andar, dt, 4) < .7) { this.iRota = (this.iRota + 1) % this.rota.length; this.espera = Math.random() < .5 ? 1.5 + Math.random() * 3 : 0; } }
  vagar(dt) { if (!this.dest || this.espera > 0) { this.espera = (this.espera || 0) - dt; this.frear(dt); if (this.espera <= 0) { const a = Math.random() * 6.283, r = 4 + Math.random() * (this.d.territorio || 16); this.dest = V(this.casa.x + Math.sin(a) * r, 0, this.casa.z + Math.cos(a) * r); this.tDest = 0; } return; } this.tDest += dt; if (this.andarPara(this.dest.x, this.dest.z, this.d.vel.andar, dt, 2.5) < 1 || this.tDest > 14) { this.dest = null; this.espera = 2 + Math.random() * 7; } }
  procurar(dt) { if (this.alerta >= 1) return this.entrarCombate(); if (this.tempo > 16) { this.memoria = null; this.alerta = .2; return this.mudar('voltar'); } if (!this.dest || this.tempo < dt * 1.5) this.dest = this.memoria?.clone() || this.casa.clone(); if (this.atrasDe(this.dest)) { this.frear(dt); this.virar(this.dest.x, this.dest.z, dt, 4); return; } if (this.andarPara(this.dest.x, this.dest.z, this.d.vel.andar * 1.5, dt, 5) < 1.4) { this.espera = (this.espera || 0) + dt; this.frear(dt); this.ry += Math.sin(this.t * 1.7) * 1.4 * dt; if (this.espera > 1.6) { this.espera = 0; const a = Math.random() * 6.283, r = 3 + Math.random() * 7; this.dest.set((this.memoria || this.pos).x + Math.sin(a) * r, 0, (this.memoria || this.pos).z + Math.cos(a) * r); } } }
  fugir(dt, de) { if (!de) return this.vagar(dt); const dx = this.pos.x - de.pos.x, dz = this.pos.z - de.pos.z, D = Math.hypot(dx, dz) || 1; if (D > 45) { this.alerta = 0; this.p = 0; this.casa.copy(this.pos); return this.mudar('parado'); } this.mudar('fugir'); const z = Math.sin(this.t * 1.3 + this.cor * 9) * .5; this.andarPara(this.pos.x + (dx / D + dz / D * z) * 8, this.pos.z + (dz / D - dx / D * z) * 8, this.d.vel.correr, dt, 7); }
  presaPerto() { let b = null, m = 30; for (const e of this.J.feras) if (e !== this && e.vivo && e.d.comportamento === 'presa') { const d = this.dist(e); if (d < m) { m = d; b = e; } } return b; }
  // aliado na frente, colado, indo para o mesmo lugar: espera atrás dele
  atrasDe(p) {
    const X = p.x - this.pos.x, Z = p.z - this.pos.z, D = Math.hypot(X, Z) || 1;
    for (const e of this.J.inimigos) { if (e === this || !e.vivo || e.time !== this.time || (e.estado !== 'combate' && e.estado !== 'procurar')) continue; const x = e.pos.x - this.pos.x, z = e.pos.z - this.pos.z, q = Math.hypot(x, z), f = (x * X + z * Z) / D; if (q < 1.6 && f > .35 && f > q * .6 && Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < D) return true; }
    return false;
  }
  // posição na fila: quantos aliados em combate estão mais perto do alvo
  vez(al) { let n = 0; const D = this.dist(al); for (const e of this.J.inimigos) if (e !== this && e.vivo && e.alvo === al && e.estado === 'combate' && e.d.comportamento !== 'arqueiro' && e.d.comportamento !== 'mago') { const q = e.dist(al); if (q < D || (q === D && e.id < this.id)) n++; } return n; }
  lutar(dt) {
    const J = this.J, al = this.alvo, d = this.d; if (!al?.vivo) { this.alvo = null; this.alerta = .5; return this.mudar('voltar'); }
    const D = this.dist(al), dy = al.pos.y - this.pos.y; this.semVer = this.p > 0 ? 0 : (this.semVer || 0) + dt; if (this.semVer > (this.fera ? 7 : 9) || D > (this.fera ? 60 : 90) || (this.fera && this.casa.distanceTo(this.pos) > 110 && d.comportamento !== 'chefe')) { this.alvo = null; this.alerta = .75; this.semVer = 0; J.combate?.soltarFicha?.(this); return this.mudar('procurar'); }
    if (d.covarde && this.vida < this.vidaMax * .25 && !this.jaFugiu) { this.jaFugiu = 1; return this.mudar('fugir'); }
    this.tAtaque -= dt; if (this.recuo > 0) { this.recuo -= dt; this.est.guarda = !this.fera; return this.recuar(dt, al, 4.5); }
    if (this.atacando) return this.golpear(dt); const px = this.semVer > 1.5 && this.memoria ? this.memoria : al.pos;
    if (d.comportamento === 'arqueiro' || d.comportamento === 'mago') return this.atiraDeLonge(dt, al, D, px);
    const jeito = this.jeito;
    if (this.tHab <= 0 && this.habilidade && this.semVer < .5 && this.usarHabilidade(al, D, dy)) return;
    if (D > 7) { this.est.guarda = false; if (this.atrasDe(px)) { this.frear(dt); this.virar(px.x, px.z, dt); } else this.andarPara(px.x, px.z, d.vel.correr, dt); if (Math.abs(dy) > 2.5 && D < 14 && !this.fera && this.tAtaque <= 0) this.arremessar(al); return; }
    // quem tem a ficha ataca; os outros formam fila (corredor) ou meia-lua (campo aberto)
    const ficha = J.combate?.pedirFicha ? J.combate.pedirFicha(this, al) : true, alc = this.ataqueAlcance(); this.virar(al.pos.x, al.pos.z, dt);
    const defende = !this.fera && d.arma !== 'nenhuma' && (jeito === 'bloqueador' ? this.t % 6 < 5 : jeito === 'agressivo' ? false : al.atacando || this.t % 3 < 1.7);
    if (ficha && this.tAtaque <= 0) { if (D > alc * .85 + al.raio) { this.est.guarda = jeito === 'bloqueador' && D < 4; if (this.atrasDe(al.pos)) this.frear(dt); else this.andarPara(al.pos.x, al.pos.z, d.vel.correr * (jeito === 'agressivo' ? .95 : jeito === 'bloqueador' ? .45 : .75), dt); } else this.iniciarAtaque(al); return; }
    this.est.guarda = defende;
    const vez = this.vez(al), ideal = alc + (jeito === 'agressivo' ? .5 : .8) + (ficha ? 0 : Math.min(vez, 4) * .9);
    const bx = (this.pos.x - al.pos.x) / (D || 1), bz = (this.pos.z - al.pos.z) / (D || 1), r = cl((D - ideal) * 1.2, -1, 1);
    this.tCorr = (this.tCorr ?? 0) - dt; if (this.tCorr <= 0) { this.tCorr = .4; this.estreito = this.livre(bz, -bx, 1.8) + this.livre(-bz, bx, 1.8) < 2.8; }
    let sx = -bx * r, sz = -bz * r;
    if (!this.estreito) { // afasta o ângulo dos colegas em volta do alvo
      let giro = 0; for (const e of J.inimigos) if (e !== this && e.vivo && e.alvo === al) { const a = dang(Math.atan2(e.pos.x - al.pos.x, e.pos.z - al.pos.z), Math.atan2(bx, bz)); if (Math.abs(a) < 1.1) giro += (Math.sign(a) || this.lado) * (1.1 - Math.abs(a)); }
      if (this.t % 4.5 < dt) this.lado = -this.lado; const v = giro ? cl(giro, -1, 1) : this.lado * .35; sx += bz * v; sz -= bx * v;
    } else if (r < 0 && this.livre(bx, bz, .8) < .6) sx = sz = 0; // encostado no fundo: fica
    this.alvoV(sx * d.vel.andar, sz * d.vel.andar, dt);
  }
  // arqueiro e mago: mantêm distância; sem espaço para trás, saem de lado; encurralados, lutam
  atiraDeLonge(dt, al, D, px) {
    const d = this.d; this.est.mirando = D < 34 && this.semVer < .5;
    if (D < 9) {
      const bx = (this.pos.x - al.pos.x) / (D || 1), bz = (this.pos.z - al.pos.z) / (D || 1); let x = bx, z = bz;
      if (this.livre(bx, bz, 1.5) < 1.2) { const e = this.livre(bz, -bx, 3), f = this.livre(-bz, bx, 3); if (Math.max(e, f) > 1.2) { const s = e > f ? 1 : -1; x = bz * s; z = -bx * s; } else x = z = 0; }
      if (x || z) { this.est.mirando = false; this.virar(al.pos.x, al.pos.z, dt); const v = d.vel.andar * (D < 4 ? 2.6 : 1.7); this.alvoV(x * v, z * v, dt); if (D > 6 && this.tAtaque <= 0) this.atirar(al); return; }
      if (D < 2.2) { this.virar(al.pos.x, al.pos.z, dt); this.frear(dt); if (this.tAtaque <= 0) this.iniciarAtaque(al); return; }
    }
    if (D > 26 || this.semVer > .8) this.andarPara(px.x, px.z, d.vel.correr * .8, dt); else { this.virar(al.pos.x, al.pos.z, dt); this.frear(dt); if (this.tAtaque <= 0) this.atirar(al); }
  }
  // habilidades de criatura e de bruto: avisadas antes, dá para esquivar
  usarHabilidade(al, D, dy) {
    const h = this.habilidade, J = this.J; if (Math.abs(dy) > 1.5) return false;
    const A = h === 'investida' && D > 4 && D < 12 ? { nome: 'investida', tempo: .9, dur: 2, alcance: 1.6, arco: 2, mult: 1.9, forca: 1.8, corre: 11, inaparavel: true }
      : h === 'bote' && D > 2.8 && D < 7 ? { nome: 'bote', tempo: .55, dur: 1.4, alcance: 1.6, arco: 2, mult: 1.6, forca: 1.4, corre: 9, inaparavel: true }
      : h === 'pisao' && D < 3.6 ? { nome: 'pisao', tempo: 1, dur: 1.9, alcance: 3.8, arco: 6.29, mult: 1.6, forca: 1.8, inaparavel: true, tipo: 'impacto' } : null;
    if (!A || (A.corre && this.livre(Math.sin(this.ry), Math.cos(this.ry), D) < D - .6) || (J.combate?.pedirFicha && !J.combate.pedirFicha(this, al))) return false;
    this.tHab = 7 + Math.random() * 5; this.virar(al.pos.x, al.pos.z, .2, 20); this.iniciarAtaque(al, A); return true;
  }
  recuar(dt, al, v) { const D = this.dist(al) || 1; this.virar(al.pos.x, al.pos.z, dt); this.alvoV((this.pos.x - al.pos.x) / D * v, (this.pos.z - al.pos.z) / D * v, dt); }
  ataqueAlcance() { return this.fera?.ataques?.length ? Math.min(...this.fera.ataques.map(a => a.alcance || 2)) + this.raio * .4 : this.d.alcance; }
  iniciarAtaque(al, forcado) {
    const d = this.d, fr = this.fera, jeito = this.jeito; let a = forcado; if (!a && fr?.ataques?.length) { const D = this.dist(al), L = fr.ataques.filter(q => D <= (q.alcance || 2) + al.raio + .5); a = L[Math.random() * L.length | 0] || fr.ataques[0]; } else if (!a) { const pes = Math.random() < (d.comportamento === 'bruto' || d.comportamento === 'capitao' || jeito === 'agressivo' ? .35 : .18); a = pes ? { nome: `pesado_${d.arma}`, tempo: .85, dur: 1.5, alcance: d.alcance + .4, arco: 1.6, mult: 1.8, forca: 1.6, inaparavel: d.comportamento === 'bruto' } : { nome: `ataque_${d.arma}_${1 + (Math.random() * 3 | 0)}`, tempo: .5, dur: 1, alcance: d.alcance, arco: 1.5, mult: 1, forca: .6 }; if (jeito === 'lanceiro') a = { ...a, alcance: a.alcance + .9, arco: .8, avanco: 1.6 }; if (jeito === 'bloqueador' && !pes && Math.random() < .3) a = { nome: 'bloqueio_empurra', tempo: .55, dur: 1.1, alcance: 1.8, arco: 1.8, mult: .6, forca: 1.6 }; }
    this.atacando = { a, t: 0, al, feito: false }; this.est.guarda = false; const tp = a.tempo ?? .5; this.J.ui?.avisoAtaque?.(this, a.inaparavel ? 'vermelho' : 'ouro', tp); if (fr) fr.atacar?.(a.nome); else this.anim?.tocar?.(a.nome, { camada: 'corpo' }); if (a.inaparavel || tp > .8) this.J.fx?.telegrafo?.(this.pos, { ry: this.ry, raio: a.alcance, arco: a.arco, tempo: tp });
  }
  golpear(dt) {
    const g = this.atacando, a = g.a, tp = a.tempo ?? .5; g.t += dt;
    if (a.corre && g.t >= tp) { // investida/bote: linha reta, acerta no contato, parede atordoa
      if (!g.feito) { const s = Math.sin(this.ry), c = Math.cos(this.ry); this.alvoV(s * a.corre, c * a.corre, dt * 3);
        if (this.livre(s, c, this.raio + .6) < this.raio + .4) { this.vel.x = this.vel.z = 0; this.atordoado = 1.8; this.atacando = null; this.tAtaque = 1.5; this.J.combate?.soltarFicha?.(this); this.anim?.tocar?.('dano_guarda'); return; }
        if (this.dist(g.al) < a.alcance + g.al.raio || g.t > tp + .8) { g.feito = true; this.acertar(a); } } else this.frear(dt);
    } else if (g.t < tp * .8) { this.virar(g.al.pos.x, g.al.pos.z, dt, 5); const D = this.dist(g.al); if (D > (a.alcance || 2) * .7) this.alvoV(Math.sin(this.ry) * (a.avanco || 2.4), Math.cos(this.ry) * (a.avanco || 2.4), dt); else this.frear(dt); } else this.frear(dt);
    if (!g.feito && g.t >= tp && !a.corre) { g.feito = true; this.J.som?.tocar?.(this.fera ? this.voz('ataque') : 'espada_zunido', { pos: this.pos }); if (this.acertar(a)) return; a.aoAcertar?.(this, g.al); }
    if (g.t >= (a.dur ?? tp + .7)) { this.atacando = null; const agr = this.jeito === 'agressivo'; this.tAtaque = (this.d.comportamento === 'chefe' ? .5 : agr ? .5 : 1) + Math.random() * (agr ? .7 : 1.4); if (agr && !g.segue && Math.random() < .5) { this.iniciarAtaque(g.al); if (this.atacando) { this.atacando.segue = true; return; } } this.J.combate?.soltarFicha?.(this); }
  }
  // aplica o golpe em quem está no arco; devolve true se foi aparado (o ataque acaba aqui)
  acertar(a) {
    for (const e of [this.J.jogador, ...this.J.aliados || []]) { if (!e?.vivo || e.time === this.time) continue; const D = this.dist(e); if (D < (a.alcance || 2) + e.raio && Math.abs(e.pos.y - this.pos.y) < this.altura + .8 && Math.abs(dang(this.ry, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))) < (a.arco || 1.4) / 2 + .15) { const r = e.receberDano({ dano: this.d.dano * (a.mult || a.dano && a.dano / 10 || 1), de: this, dir: { x: Math.sin(this.ry), z: Math.cos(this.ry) }, tipo: a.tipo || 'corte', forca: a.forca ?? .6, inaparavel: a.inaparavel }); if (r?.aparado) { this.atordoado = 1.3; this.postura -= .5; this.anim?.tocar?.('dano_guarda'); this.atacando = null; this.tAtaque = 1.8; return true; } if (r?.bloqueado) { this.vel.x -= Math.sin(this.ry) * 1.5; this.vel.z -= Math.cos(this.ry) * 1.5; } } }
    return false;
  }
  atirar(al) {
    const J = this.J, mago = this.d.comportamento === 'mago'; this.tAtaque = 2.2 + Math.random() * 1.6; this.anim?.tocar?.(mago ? 'magia_lancar' : 'arco_soltar', { camada: 'tronco' }); const D = this.dist(al), v = mago ? 20 : 36, t = D / v; this.olho(o1); o1.x += Math.sin(this.ry) * .6; o1.z += Math.cos(this.ry) * .6; const e = (1 - (this.d.mira ?? .7)) * D * .09;
    d1.set(al.pos.x + (al.vel?.x || 0) * t * .7 + (Math.random() - .5) * e, al.pos.y + 1.15 + (mago ? 0 : 4.9 * t * t), al.pos.z + (al.vel?.z || 0) * t * .7 + (Math.random() - .5) * e).sub(o1).normalize(); const acerta = x => { const q = x?.receberDano ? x : null; q?.receberDano({ dano: this.d.dano, de: this, dir: { x: d1.x, z: d1.z }, tipo: mago ? 'magia' : 'flecha', forca: .5 }); };
    J.ui?.avisoAtaque?.(this, 'flecha', t); if (J.fx?.flecha) J.fx.flecha(o1.clone(), d1.clone(), v, { dono: this, magia: mago, aoAcertar: acerta }); J.som?.tocar?.(mago ? 'magia_lancar' : 'arco_soltar', { pos: this.pos });
  }
  arremessar(al) { this.tAtaque = 3; this.anim?.tocar?.('arremessar', { camada: 'tronco' }); this.olho(o1); const D = this.pos.distanceTo(al.pos), t = D / 15; d1.set(al.pos.x, al.pos.y + 1 + 4.9 * t * t, al.pos.z).sub(o1).normalize(); this.J.fx?.flecha?.(o1.clone(), d1.clone(), 15, { dono: this, pedra: true, aoAcertar: x => x?.receberDano?.({ dano: this.d.dano * .5, de: this, dir: { x: d1.x, z: d1.z }, tipo: 'impacto', forca: 1 }) }); }
  // moradores: rotina simples por horário
  viver(dt) {
    const h = this.J.ceu?.hora ?? 12, jg = this.J.jogador; if (this.conversando) { this.frear(dt); this.virar(jg.pos.x, jg.pos.z, dt, 4); this.est.olhar = jg.pos; return; } const D = jg ? this.dist(jg) : 99; this.est.olhar = D < 4 ? jg.pos : null;
    if (this.estado === 'fugir') { if (this.tempo > 9) { this.mudar('voltar'); } else return this.fugir(dt, this.alvo || jg); } if (this.estado === 'voltar') { if (this.andarPara(this.casa.x, this.casa.z, this.d.vel.andar, dt) < .5) this.mudar('parado'); return; }
    const noite = h < 6 || h > 21; if (this.papel === 'campones' && !this.fixo && !noite) return this.vagar(dt); this.frear(dt); if (D > 5) this.ry += cl(dang(this.ry, this.ryCasa), -2 * dt, 2 * dt); const at = this.atividade; if (at && this.tAtv !== at && this.anim) { this.tAtv = at; this.anim.tocar(at, { camada: 'corpo', loop: true }); }
  }
  atualizar(dt, distCam) {
    if (this.vivo) this.pensar(dt); else { this.tempo += dt; this.frear(dt); } const longe = distCam > 70; if (!this.preso && (this.vivo || !this.chao) && (!longe || Math.abs(this.vel.x) + Math.abs(this.vel.z) > .05)) this.fisica(dt);
    const g = this.pessoa?.g || this.fera?.g; if (!g) return; g.position.copy(this.pos); g.rotation.y = this.ry; const s = Math.sin(this.ry), c = Math.cos(this.ry); this.est.vel.set(this.vel.x * c - this.vel.z * s, 0, this.vel.x * s + this.vel.z * c); this.est.chao = this.chao; this.est.arma = this.estado === 'combate' || this.alerta > .7 ? this.d.arma : 'nenhuma'; if (this.estado === 'combate' && this.alvo) this.est.olhar = this.alvo.pos;
    this.est.giro = dang(this.ryA ?? this.ry, this.ry) / Math.max(dt, .001); this.ryA = this.ry;
    if (this.pessoa) this.pessoa.atualizar(dt, this.est, this.J.fisica, this.J.ceu?.vento); else this.fera.atualizar(dt, { vel: this.vel, giro: this.est.giro, chao: this.J._alt, morto: !this.vivo, voando: !!this.voando, olhar: this.est.olhar, dano: this.dFera || 0, camera: this.J.camera }); if (this.dFera) this.dFera = 0;
  }
}
// fichas de ataque: no máximo n atacam o mesmo alvo ao mesmo tempo (usado se combate.js não trouxer o seu)
export class Fichas { constructor(n = 2) { this.n = n; this.m = new Map(); } pedirFicha(s) { if (this.m.has(s)) return true; for (const e of this.m.keys()) if (!e.vivo || e.estado !== 'combate') this.m.delete(e); if (this.m.size >= this.n) return false; this.m.set(s, 1); return true; } soltarFicha(s) { this.m.delete(s); } }
