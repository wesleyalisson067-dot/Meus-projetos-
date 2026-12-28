// Combate: tempo (pausa de impacto e câmera lenta), golpes, alvo assistido, fila de ataque, flechas e tabela de armas.
// LÍDER: const dt = J.combate.tempo.passo(dtReal)  → use dt em tudo (menos na câmera e na tela); depois J.combate.atualizar(dt).
// IA:    J.combate.pedirFicha(ser, alvo) / soltarFicha(ser)  → só quem tem ficha ataca; golpe(J, ser, {...}) para golpes em arco.
// info de dano: {dano, de, dir:{x,z}, tipo:'corte'|'impacto'|'flecha'|'magia'|'lamina'|'queda', forca:0..2, critico, silencioso, elem, inaparavel, quebra, par}
import * as THREE from 'three';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const dang = (a, b) => { a = (b - a) % (Math.PI * 2); return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
/* Golpes por arma. dur total; ini..fim = janela em que a lâmina fere; cancela = quando o próximo golpe pode entrar;
   alcance em metros (corpo de 1,8 m); arco em radianos; mult de dano; avanco = passo máximo que cola no alvo; forca desequilibra; pausa = pausa de impacto */
const g = (dur, ini, fim, cancela, alcance, arco, mult, avanco, forca, pausa) => ({ dur, ini, fim, cancela, alcance, arco, mult, avanco, forca, pausa });
export const ARMAS_GOLPES = {
  nenhuma: { leves: [g(.46, .13, .21, .27, 1.35, 1.2, .45, 1.3, .3, .04), g(.46, .13, .21, .27, 1.35, 1.2, .45, 1.3, .3, .04), g(.55, .18, .27, .34, 1.45, 1.5, .55, 1.5, .5, .05), g(.8, .3, .4, .56, 1.6, 1.4, 1, 1.9, 1.1, .08)], pesado: g(1, .38, .5, .74, 1.6, 1.4, 1.5, 1.8, 1.4, .1), custo: 0 },
  espada: { leves: [g(.62, .2, .31, .38, 2.1, 2, 1, 2.3, .55, .055), g(.6, .18, .3, .37, 2.1, 2.1, 1, 2.1, .55, .055), g(.68, .22, .34, .44, 2.3, 1.1, 1.15, 2.6, .7, .06), g(.95, .36, .5, .66, 2.3, 2.6, 1.7, 2.6, 1.2, .1)], pesado: g(1.15, .46, .6, .84, 2.4, 1.9, 2.3, 2.6, 1.6, .12) },
  duas: { leves: [g(.88, .34, .5, .6, 2.6, 2.4, 1.45, 2.3, 1, .08), g(.84, .32, .48, .58, 2.6, 2.6, 1.45, 2.2, 1, .08), g(.95, .4, .54, .68, 2.7, 1.4, 1.7, 2.5, 1.2, .1), g(1.25, .54, .7, .92, 2.7, 3.2, 2.5, 2.8, 1.6, .13)], pesado: g(1.5, .64, .8, 1.1, 2.8, 2.2, 3.2, 2.6, 2, .15) },
  lanca: { leves: [g(.6, .2, .3, .38, 2.9, .7, 1, 1.9, .5, .05), g(.6, .2, .3, .38, 2.9, .7, 1, 1.9, .5, .05), g(.76, .26, .42, .5, 2.7, 2.6, 1.1, 1.8, .8, .06), g(.98, .4, .52, .7, 3.2, .8, 1.8, 3, 1.2, .1)], pesado: g(1.2, .5, .64, .88, 3.3, .8, 2.5, 3, 1.6, .12) },
  machado: { leves: [g(.74, .28, .4, .5, 2, 1.9, 1.2, 2, .8, .07), g(.74, .28, .4, .5, 2, 1.9, 1.2, 2, .8, .07), g(.84, .34, .46, .58, 2.1, 1.5, 1.4, 2.2, 1, .08), g(1.1, .46, .6, .8, 2.2, 2.4, 2.1, 2.4, 1.5, .12)], pesado: g(1.3, .55, .7, .96, 2.2, 1.7, 2.9, 2.2, 1.9, .14) },
  adagas: { leves: [g(.4, .11, .19, .23, 1.6, 1.4, .6, 2.6, .3, .035), g(.38, .1, .18, .22, 1.6, 1.4, .6, 2.4, .3, .035), g(.46, .13, .25, .29, 1.7, 1.8, .75, 2.6, .4, .04), g(.7, .24, .36, .46, 1.8, 2.4, 1.35, 3.2, .8, .07)], pesado: g(.9, .32, .44, .62, 1.8, 1.2, 2, 3.4, 1.1, .1) },
  cajado: { leves: [g(.66, .22, .34, .42, 2.3, 2, .8, 2, .6, .05), g(.64, .2, .32, .4, 2.3, 2.1, .8, 2, .6, .05), g(.74, .26, .38, .48, 2.5, 1, .95, 2.2, .8, .06), g(1, .4, .54, .7, 2.5, 3, 1.4, 2.2, 1.3, .1)], pesado: g(1.2, .5, .64, .88, 2.5, 3.2, 1.9, 2, 1.7, .12) },
  arco: { leves: [g(.5, .16, .24, .32, 1.5, 1.3, .4, 1.4, .5, .04), g(.5, .16, .24, .32, 1.5, 1.3, .4, 1.4, .5, .04), g(.6, .2, .3, .4, 1.5, 1.4, .5, 1.5, .7, .05), g(.8, .3, .4, .56, 1.6, 1.4, .8, 1.6, 1.2, .07)], pesado: g(1, .38, .5, .74, 1.6, 1.4, 1.2, 1.6, 1.3, .08) },
};
/* Perfis que dividem os clipes de outra categoria mas têm golpes, velocidade e alcance próprios.
   bloqueio = multiplica o fôlego gasto ao bloquear; aparo = janela do aparo perfeito (s). */
export const PERFIS_ARMA = {
  martelo: { leves: [g(.98, .42, .56, .7, 2, 1.7, 1.55, 1.7, 1.25, .1), g(.98, .42, .56, .7, 2, 1.7, 1.55, 1.7, 1.25, .1), g(1.12, .5, .64, .82, 2.1, 1.3, 1.85, 1.9, 1.6, .12), g(1.45, .66, .8, 1.08, 2.2, 3, 2.7, 2, 2.1, .15)], pesado: g(1.7, .78, .94, 1.3, 2.3, 4.2, 3.6, 1.6, 2.4, .17), bloqueio: .9, aparo: .18 },
  escudo: { leves: [g(.52, .16, .26, .32, 1.4, 1.6, .5, 1.6, 1.1, .06), g(.52, .16, .26, .32, 1.4, 1.6, .5, 1.6, 1.1, .06), g(.66, .24, .36, .44, 1.5, 1.8, .7, 1.8, 1.4, .08), g(.95, .4, .52, .7, 1.6, 2.2, 1.2, 2.2, 1.8, .11)], pesado: g(1.15, .48, .64, .9, 1.7, 1.8, 1.7, 3.6, 2.2, .13), bloqueio: .45, aparo: .3 },
};
const GUARDAS = { nenhuma: [1.5, .18], espada: [1, .23], duas: [.9, .23], lanca: [1.05, .22], machado: [.85, .2], adagas: [1.3, .28], cajado: [1.1, .22], arco: [1.6, .15] };
for (const k in ARMAS_GOLPES) { const [bloqueio, aparo] = GUARDAS[k]; Object.assign(ARMAS_GOLPES[k], { bloqueio, aparo }); }
// golpes da arma na mão: armaId manda (martelo, escudo), a categoria de animação é a reserva
export const golpesDe = (armaId, cat) => /^martelo/.test(armaId || '') ? PERFIS_ARMA.martelo : /^escudo/.test(armaId || '') ? PERFIS_ARMA.escudo : ARMAS_GOLPES[cat] || ARMAS_GOLPES.nenhuma;
// ---------- tempo do jogo
export class Tempo {
  constructor() { this.escala = 1; this.fator = 1; this._p = 0; this._l = 0; this._e = 1; this._f = 1; this.permitir = true; }
  pausa(s) { if (this.permitir) this._p = Math.max(this._p, Math.min(s, .18)); }
  // escala do mundo por seg reais; o jogador anda fator vezes mais rápido que o mundo
  lenta(escala, seg, fator = 1) { if (!this.permitir) return; this._l = seg; this._e = escala; this._f = fator; }
  passo(dt) {
    dt = Math.min(dt, .1); if (this._p > 0) { this._p -= dt; this.fator = 1; return dt * .04; } let al = 1, f = 1; if (this._l > 0) { this._l -= dt; al = this._e; f = this._f; }
    this.escala += (al - this.escala) * (1 - Math.exp(-dt * (al < this.escala ? 30 : 7))); this.fator = 1 + (f - 1) * cl((1 - this.escala) / Math.max(.01, 1 - this._e)); return dt * this.escala;
  }
}
// percorre todos os seres vivos que não são do time
export function cadaHostil(J, time, fn) { const f = L => { if (L) for (const e of L) if (e && e.vivo !== false && e.vida > 0 && e.time !== time) fn(e); }; f(J.inimigos); f(J.feras); f(J.npcs); const j = J.jogador; if (j && j.time !== time && j.vivo) fn(j); }
const hostil = e => e.time !== 'neutro' || !!e.fera; // bicho solto também é alvo (caça)
// categoria de golpes de um id de arma (mesma regra de ARMAS em gente/armas.js, sem puxar o three.js de lá para os testes)
export const tipoArma = id => !id ? 'nenhuma' : /^arco/.test(id) ? 'arco' : /^cajado/.test(id) ? 'cajado' : /^adagas|^lamina_oculta/.test(id) ? 'adagas' : /^(duas|espadas_irmas)/.test(id) ? 'duas' : /^(lanca|arpao|foice)/.test(id) ? 'lanca' : /^(machado|maca|martelo|corrente)/.test(id) ? 'machado' : /^escudo/.test(id) ? 'nenhuma' : 'espada';
const TRAS = new THREE.Vector3(-1, 0, 0); // a ponta da flecha de armas.js aponta para -x
// alvo assistido: quem está mais na direção pedida e perto. op {alcance, cone, prefere, soCombate}
export function alvoAssistido(J, de, dx, dz, op = {}) {
  const { alcance = 6, cone = 1.25, prefere = null, neutros = false, altura = 2.4 } = op, a0 = Math.atan2(dx, dz); let m = null, M = 1e9;
  cadaHostil(J, de.time, e => { if (e.escondido || (!neutros && !hostil(e)) || e.montadoPor || e.domada) return; const X = e.pos.x - de.pos.x, Z = e.pos.z - de.pos.z, D = Math.hypot(X, Z) - (e.raio || .4); if (D > alcance || Math.abs(e.pos.y - de.pos.y) > altura + (e.altura || 1.8) * .5) return; const a = Math.abs(dang(a0, Math.atan2(X, Z))); if (a > cone && D > .6) return; let n = D * .5 + a * 2.2; if (e === prefere) n -= 1.1; if (e.atacando) n -= .3; if (e.estado === 'combate') n -= .5; if (n < M) { M = n; m = e; } }); return m;
}
/* golpe em arco. o: {alcance, arco, dano, tipo, forca, atingidos:Set, critico, elem, quebra, inaparavel, silencioso, altura, max, aoAcertar(ent,res), regras:{mult,...}} → lista [{ent,res}] */
const SAIDA = [];
export function golpe(J, at, o) {
  SAIDA.length = 0; const { alcance = 2, arco = 1.6, atingidos = null, max = 6 } = o, sx = Math.sin(at.ry), cz = Math.cos(at.ry), H = at.altura || 1.8; let n = 0;
  cadaHostil(J, at.time, e => {
    if (n >= max || atingidos?.has(e) || e === at || (at.time === 'jogador' && (e.montadoPor || e.domada))) return; const X = e.pos.x - at.pos.x, Z = e.pos.z - at.pos.z, D = Math.hypot(X, Z); if (D > alcance + (e.raio || .35)) return;
    const dy = e.pos.y - at.pos.y; if (dy > H * .95 || dy < -(e.altura || 1.8) * .95) return; const a = D < .5 ? 0 : Math.abs(dang(at.ry, Math.atan2(X, Z))) - Math.atan2((e.raio || .35), D); if (a > arco / 2) return;
    v1.set(at.pos.x, at.pos.y + H * .65, at.pos.z); v2.set(e.pos.x, e.pos.y + (e.altura || 1.8) * .6, e.pos.z); if (J.fisica && !J.fisica.visao(v1, v2)) return;
    atingidos?.add(e); n++; SAIDA.push(e);
  });
  for (let i = 0; i < SAIDA.length; i++) { const e = SAIDA[i], X = e.pos.x - at.pos.x, Z = e.pos.z - at.pos.z, D = Math.hypot(X, Z) || 1; SAIDA[i] = { ent: e, res: ferir(J, at, e, o, D < .3 ? sx : X / D, D < .3 ? cz : Z / D) }; o.aoAcertar?.(e, SAIDA[i].res); } return SAIDA;
}
// aplica dano com todo o acabamento (regras, sangue, som, pausa, tremor)
export function ferir(J, at, e, o, dx, dz) {
  let dano = o.dano ?? 12, critico = !!o.critico, rouba = 0; const costas = Math.abs(dang(e.ry || 0, Math.atan2(at.pos.x - e.pos.x, at.pos.z - e.pos.z))) > 2; if (at.time === 'jogador' && o.calc) { const r = o.calc(e, costas); if (typeof r === 'number') dano = r; else if (r) { dano = r.dano ?? dano; critico ||= !!r.critico; rouba = r.roubaVida || 0; } }
  if (e.marcado > 0) dano = Math.round(dano * (1 + (e.vulneravel || .22))); // Marca do Caçador, Faro de Sangue
  const classe = at.time === 'jogador' ? J.regras?.e?.classe : null, agora = J.combate?.t || 0;
  if (classe === 'guerreiro' && o.tipo !== 'magia') dano = Math.round(dano * (1 + .02 * (agora - (at.tSeq ?? -9) < 4 ? Math.min(8, at.seq || 0) : 0)));
  const info = { dano, de: at, dir: { x: dx, z: dz }, tipo: o.tipo || 'corte', forca: o.forca ?? .6, critico, silencioso: !!o.silencioso, elem: o.elem, inaparavel: !!o.inaparavel, quebra: !!o.quebra || (/^martelo/.test(at.armaId || '') && (o.forca ?? .6) >= 1.5), par: o.par }, r = e.receberDano?.(info) || {};
  const h = o.y ?? e.pos.y + (e.altura || 1.8) * .62, p = v3.set(e.pos.x - dx * (e.raio || .3) * .8, h, e.pos.z - dz * (e.raio || .3) * .8); if (r.esquivou || r.imune) return r; if (classe) passiva(classe, at, info, r, agora); if (rouba && r.dano && at.vivo) at.vida = Math.min(at.vidaMax, at.vida + rouba);
  if (r.bloqueado || r.aparado) { J.combate?.tempo.pausa(.05); J.camera3?.tremer?.(.18); if (at.time === 'jogador') J.fx?.impacto?.(p, info.dir, { tipo: 'metal', forca: info.forca }); }
  else { J.fx?.impacto?.(p, info.dir, { tipo: o.elem && o.elem !== 'fisico' ? 'magia' : 'carne', forca: info.forca, cor: o.cor }); if (info.tipo !== 'magia') J.fx?.sangue?.(p, info.dir, info.forca); if (at.time === 'jogador') { J.combate?.tempo.pausa((o.pausa ?? .05) * (r.morto ? 1.5 : 1)); J.camera3?.tremer?.(.12 + info.forca * .16); J.som?.tocar?.(info.forca > 1 ? 'acerto_pesado' : 'acerto_carne', { pos: p }); } }
  return r;
}
// passivas de classe que dependem do acerto
function passiva(classe, at, info, r, agora) {
  if (!r.dano || r.bloqueado || r.aparado) { if (classe === 'guerreiro') at.seq = 0; return; }
  if (classe === 'guerreiro' && info.tipo !== 'magia') { at.seq = agora - (at.tSeq ?? -9) < 4 ? (at.seq || 0) + 1 : 1; at.tSeq = agora; }
  if (classe === 'mago' && info.tipo !== 'magia' && /^cajado/.test(at.armaId || '')) at.energia = Math.min(at.energiaMax, at.energia + 4);
  if (classe === 'cacador' && info.tipo === 'flecha' && info.critico) at.folego = Math.min(at.folegoMax, at.folego + 8);
  if (classe === 'assassino' && r.morto && (info.silencioso || at.estado === 'eliminar')) at.vida = Math.min(at.vidaMax, at.vida + at.vidaMax * .15);
}
// tabela inversa para o arco: direção que leva a flecha (velocidade v) de a até b. devolve em out (normalizada)
export function mirarBalistica(a, b, v, out, gr = 9.81) { const X = b.x - a.x, Z = b.z - a.z, D = Math.hypot(X, Z) || .01, y = b.y - a.y, v2 = v * v, q = v2 * v2 - gr * (gr * D * D + 2 * y * v2), an = q < 0 ? .7 : Math.atan((v2 - Math.sqrt(q)) / (gr * D)); return out.set(X / D * Math.cos(an), Math.sin(an), Z / D * Math.cos(an)); }
const MAXF = 24;
export class Combate {
  // n: quantos podem atacar o mesmo alvo juntos (2 normal, 1 fácil, 3 difícil)
  constructor(J, n = 2) { this.J = J; J.combate = this; this.tempo = new Tempo(); this.n = n; this.fichas = new Map(); this.t = 0; this.ultima = -9; this.flechas = []; for (let i = 0; i < MAXF; i++) this.flechas.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), viva: false, cravada: false, t: 0, o: null, m: null }); this.iF = 0; this.malhaFlecha = null;
    if (J.cena) import('./gente/armas.js').then(A => A.malhaFlecha()).then(m => this.malhaFlecha = m).catch(e => console.warn('flecha', e.message)); }
  // a flecha que se vê: voa e fica cravada por 30 s
  _desenhar(f, dt) {
    if (f.cravada) { f.t += dt; if (f.t > 30) f.cravada = false; } const ver = f.viva || f.cravada;
    if (!f.m) { if (!ver || !this.malhaFlecha || !this.J.cena) return; f.m = this.malhaFlecha.clone(); f.m.frustumCulled = false; this.J.cena.add(f.m); }
    f.m.visible = ver; if (!ver) return; v2.copy(f.v).normalize(); f.m.quaternion.setFromUnitVectors(TRAS, v2); f.m.position.copy(f.p).addScaledVector(v2, f.cravada ? -.64 : -.74);
  }
  // ---- fila de ataque
  pedirFicha(s, alvo = this.J.jogador) {
    const f = this.fichas.get(s); if (f) { f.t = this.t; return true; } let q = 0; for (const [e, i] of this.fichas) { if (!e.vivo || e.atordoado > .5 || this.t - i.t > 1.2 || (this.t - i.t0 > 7 && !e.atacando)) this.fichas.delete(e); else if (i.alvo === alvo) q += i.peso; }
    const chefe = s.d?.comportamento === 'chefe'; if (!chefe) { if (q >= this.n || this.t - this.ultima < .45) return false; const al = alvo; if (al?.estado === 'eliminar' || al?.estado === 'contra' || al?.estado === 'caido' || al?.estado === 'levantar') return false; if (al?.pos && s.pos && q === 0) { const d = Math.hypot(s.pos.x - al.pos.x, s.pos.z - al.pos.z); if (d > 9) return false; } }
    this.ultima = this.t; this.fichas.set(s, { t: this.t, t0: this.t, alvo, peso: 1 }); return true;
  }
  soltarFicha(s) { this.fichas.delete(s); }
  // ---- flechas próprias (usadas quando J.fx.flecha não existe). o,d Vector3; v m/s; op {dono, aoAcertar(ent,ponto), aoParar(ponto,hit)}
  flecha(o, d, v, op = {}) { if (this.J.fx?.flecha) return this.J.fx.flecha(o.clone(), d.clone(), v, op); const f = this.flechas[this.iF]; this.iF = (this.iF + 1) % MAXF; f.p.copy(o); f.v.copy(d).multiplyScalar(v); f.viva = true; f.cravada = false; f.t = 0; f.o = op; return f; }
  _flechas(dt) {
    const F = this.J.fisica; for (const f of this.flechas) {
      if (!f.viva) continue; f.t += dt; if (f.t > 8) { f.viva = false; continue; } const n = Math.max(1, Math.ceil(f.v.length() * dt / .6)), h = dt / n;
      for (let i = 0; i < n && f.viva; i++) {
        const V = f.v.length(); f.v.multiplyScalar(1 - .0022 * V * h); f.v.y -= 9.81 * h; const L = f.v.length() * h; v1.copy(f.v).normalize(); // arrasto ~ v²
        const q = F.raio(f.p, v1, L); let m = q ? q.dist : L, al = null; cadaHostil(this.J, f.o.dono?.time ?? 'jogador', e => { const X = e.pos.x - f.p.x, Z = e.pos.z - f.p.z, t = cl(X * v1.x + Z * v1.z, 0, m), y = f.p.y + v1.y * t; if (Math.hypot(X - v1.x * t, Z - v1.z * t) < (e.raio || .35) * .95 && y > e.pos.y && y < e.pos.y + (e.altura || 1.8) * 1.02) { m = t; al = e; } });
        f.p.addScaledVector(v1, m); if (al) { f.viva = false; f.o.aoAcertar?.(al, f.p); } else if (q) { f.viva = false; f.cravada = true; f.o.aoParar?.(f.p, q); this.J.fx?.impacto?.(f.p, v1, { tipo: q.corpo?.solo === 'madeira' ? 'madeira' : 'pedra', forca: .3 }); }
      }
    }
  }
  atualizar(dt) { this.t += dt; this._flechas(dt); if (this.J.cena) for (const f of this.flechas) this._desenhar(f, dt); }
}
