// SIMULADOR — só para teste e equilíbrio (o jogo não importa). node testes/rpg.mjs ou node js/rpg/simulador.js (imprime tabelas).
import { Regras } from './regras.js';
import { MISSOES, posicaoDe } from './missoes.js';
import { INIMIGOS } from './inimigos.js';
import { CLASSES, PODERES } from './classes.js';
import { HABILIDADES } from './classes.js';
import { TIPOS_ARMA, ITENS } from './itens.js';
import { Sorte } from './nucleo.js';
const escolher = (no, modo, S) => { const o = (no.opcoes || []).map((x, i) => [x, i]).filter(([x]) => !x.off); return !o.length ? null : modo === 'primeira' ? o[0][1] : modo === 'ultima' ? o[o.length - 1][1] : S.um(o)[1]; };
export function falar(r, id, modo, S) { const c = r.missoes.conversa(id); let n = 0; while (c.no) { if (++n > 60) throw new Error('conversa sem fim: ' + id); c.escolher(escolher(c.no, n > 25 ? 'ultima' : modo, S)); } return n; }
// completa uma missão ativa só com os eventos que o jogo emitiria. Devolve segundos estimados de jogo.
export function completarMissao(r, id, { escolha = 'primeira', classe = 'guerreiro', S = new Sorte(1) } = {}) {
  const M = r.missoes; let seg = 0, n = 0;
  while (M.ativa(id)) { if (++n > 300) throw new Error('missão presa: ' + id + ' ' + JSON.stringify(M.objetivos(id))); const o = M.objetivos(id).find(x => !x.feito && !x.opcional); if (!o) throw new Error('etapa sem objetivo aberto: ' + id); const alvo = [].concat(o.alvo)[0];
    seg += viagem(r, o.lugar);
    switch (o.evento) {
      case 'falou': seg += falar(r, M.dialogoDe(alvo), escolha, S) * 7 + 25; if (!r.e.classe && r.e.poderes.length === 0 && o.dialogo === 'refugio_classe') r.escolherClasse(classe); break;
      case 'matou': { const t = alvo.startsWith('tag:') ? Object.keys(INIMIGOS).find(k => INIMIGOS[k].tags.includes(alvo.slice(4))) : alvo; r.emitir('matou', { alvo: t, nivel: M.def(id).nivel, furtivo: !!o.furtivo, lugar: o.lugar }); seg += INIMIGOS[t].chefe ? 200 : 16; break; }
      case 'sincronizou': if (!r.sincronizar(alvo)) throw new Error('torre ' + alvo); seg += 240; break;
      case 'tomou': { const p = alvo === '*' ? [1, 2, 3, 4, 5, 6].map(i => 'posto' + i).find(x => !r.e.postos.includes(x)) : alvo; r.tomarPosto(p, { furtivo: S.f() < 0.5 }); seg += 300; break; }
      case 'domou': r.domar(alvo === '*' ? 'cavalo' : alvo, { certo: true }); seg += 90; break;
      case 'aprendeu': r.emitir('aprendeu', { alvo: alvo === '*' ? 'grito' : alvo }); seg += 20; break;
      case 'chegou': r.emitir('chegou', { alvo }); if (posicaoFora(o.lugar)) { r.descobrir(o.lugar); } else seg += 30; break;
      default: r.emitir(o.evento, { alvo, qtd: 1, lugar: o.lugar }); seg += 25; } }
  return seg;
}
// tempo de estrada: distância com desvio de 25%, a 7 m/s (mistura de corrida, montaria e paradas)
function viagem(r, lugar) { const p = posicaoFora(lugar) && posicaoDe(lugar); if (!p) return 0; const a = r._onde || p; r._onde = p; return Math.hypot(p.x - a.x, p.z - a.z) * 1.25 / 7; }
const posicaoFora = l => l && !/^(masm|fort)_/.test(l);
// gasta pontos e veste o melhor, como um jogador comum faria
export function cuidar(r) {
  const e = r.e, C = CLASSES[e.classe]; if (!C) return; while (e.pontosAtr) r.subirAtributo(e.pontosAtr % 3 === 0 ? 'vigor' : C.principal === 'vigor' && e.pontosAtr % 3 === 1 ? 'forca' : C.principal);
  let m = true; while (e.pontos && m) { m = false; for (const h of Object.values(HABILIDADES)) if (h.classe === e.classe && r.aprender(h.id) === true) { m = true; break; } }
  const melhor = {}; for (const x of e.inv) { const d = ITENS[x.id]; if (!d.slot || r.naoServe(d) || (d.tipo === 'arma' && !C.armas.includes(d.arma))) continue; const v = d.tipo === 'arma' ? r.valorItem(x) / TIPOS_ARMA[d.arma].mult : d.tipo === 'amuleto' ? d.nivel : r.valorItem(x); if (!(melhor[d.slot]?.v >= v)) melhor[d.slot] = { v, x }; } for (const s in melhor) if (e.eq[s] !== melhor[s].x.uid) r.equipar(melhor[s].x.uid);
}
export function campanha({ povo = 'humano', classe = 'guerreiro', escolha = 'primeira', seed = 1, soPrincipais = false, log } = {}) {
  const r = new Regras(), S = new Sorte(seed * 77 + 1); let seg = 0, fim = null; r.armazem = { getItem: () => null, setItem() {}, removeItem() {} }; r.em('acao', a => { if (a.acao === 'final') fim = a.final; }); r.novo({ nome: 'Simulado', povo, seed }); r.missoes.comecar(); const curva = [];
  const mundo = n => { for (let i = 0; i < n; i++) { const g = r.sortearGrupo(regiao(r.e.nivel), S.f() < 0.4); for (const x of g) { r.emitir('matou', { alvo: x.id, nivel: x.nivel, elite: x.elite }); seg += 9; } seg += 45; if (S.f() < 0.4) r.abrirBau('b' + seg + i, S.f() < 0.2 ? 'bau_raro' : 'bau_comum'); } };
  const ord = L => L.sort((a, b) => a.nivel - b.nivel || (a.tipo === 'principal' ? -1 : 1));
  for (let volta = 0; volta < 1500; volta++) { // faz sempre a missão de menor nível à mão; se está fraco para ela, explora
    cuidar(r); const L = ord(Object.values(MISSOES).filter(m => (r.missoes.ativa(m.id) || r.missoes.disponivel(m.id)) && (!soPrincipais || m.tipo === 'principal'))), m = L[0];
    if (!m) { if (r.e.nivel < 40 && Object.values(MISSOES).some(m => !r.missoes.feita(m.id) && (!soPrincipais || m.tipo === 'principal'))) { mundo(1); r.missoes.verificarAutomaticas(); continue; } break; }
    if (m.nivel > r.e.nivel + 2) { mundo(1); continue; } const id = m.id; if (!r.missoes.ativa(id)) { r.missoes.iniciar(id); seg += 60; }
    const n0 = r.e.nivel; if (volta % 2) mundo(1); seg += completarMissao(r, id, { escolha, classe, S }) + 45; curva.push([id, MISSOES[id].nivel, n0, r.e.nivel, +(seg / 3600).toFixed(2)]); if (log) log(curva.at(-1)); }
  return { r, curva, final: fim, nivelFim: r.e.nivel, horas: seg / 3600, faltam: Object.keys(MISSOES).filter(i => !r.missoes.feita(i) && !(soPrincipais && MISSOES[i].tipo !== 'principal')) };
}
const regiao = n => n < 6 ? 'campina' : n < 13 ? 'floresta' : n < 17 ? 'picos' : n < 21 ? 'costa' : n < 25 ? 'pantano' : n < 30 ? 'deserto' : 'brasas';
// personagem típico de um nível: equipamento do nível -1, raridade média
export function personagem(classe, nivel, povo = 'humano', seed = 5) {
  const r = new Regras({ armazem: { getItem: () => null, setItem() {}, removeItem() {} } }); r.novo({ povo, seed }); r.escolherClasse(classe); r.e.nivel = nivel; r.e.pontosAtr = (nivel - 1) * 3; r.e.pontos = nivel; const C = CLASSES[classe], tipo = C.armas[0], ra = nivel < 8 ? 'comum' : nivel < 20 ? 'incomum' : nivel < 32 ? 'raro' : 'epico';
  const base = Object.values(ITENS).filter(d => d.tipo === 'arma' && d.arma === ITENS[C.arma].arma && d.nivel <= nivel && d.raridade !== 'lendario' && (d.elem === 'fisico')).sort((a, b) => b.nivel - a.nivel)[0]; void tipo; const w = r.criarItem(base.id, { nivel: Math.max(1, nivel - 1), raridade: ra }); w.afixos = []; w.melhoria = Math.min(4, Math.floor(nivel / 9)); r.e.inv.push(w); const conj = nivel < 14 ? 'miliciano' : 'korrun'; for (const s of ['cabeca', 'torso', 'maos', 'pernas', 'pes']) { const x = r.criarItem(`${conj}_${s}`, { nivel: Math.max(1, nivel - 1) }); x.afixos = []; r.e.inv.push(x); } r.mudou(); cuidar(r); r.equipar(w.uid); return r;
}
// luta passo a passo: jogador acerta parte do tempo, usa poder quando pode; inimigo ataca com as recargas dele e o jogador evita a maior parte
export function simularLuta({ classe, nivel, inimigo, povo = 'humano', seed = 5, habil = 0.62 }) {
  const r = personagem(classe, nivel, povo, seed), a = r.atributos(), I = r.criarInimigo(inimigo, { nivel, elite: false }), S = new Sorte(seed + 9), chefe = I.chefe, dt = 0.1; let vida = I.vida, eu = a.vidaMaxima, lume = a.energiaMaxima, t = 0, prox = 0.6, dado = 0; const rec = {}, cd = I.ataques.map(x => x.cd * 0.6), ps = r.e.poderes.map(p => r.poder(p)).filter(p => p.mult > 0); const uso = chefe ? habil * 0.72 : habil; let fase = 0;
  while (vida > 0 && t < 600) { t += dt; lume = Math.min(a.energiaMaxima, lume + a.regenEnergiaSeg * dt);
    if (t >= prox) { const p = ps.find(p => (rec[p.id] || 0) <= t && lume >= p.custo); if (p && S.f() < 0.35) { lume -= p.custo; rec[p.id] = t + p.recarga; vida -= r.dano({ tipo: 'magia', poder: p.id, mult: p.mult }, I).dano; prox = t + 1.1; } else { const pes = S.f() < 0.16; if (S.f() < 0.93) { vida -= r.dano({ tipo: pes ? 'pesado' : 'leve', mult: pes ? 1.9 : 1 }, I).dano; lume += 3; } prox = t + (pes ? 1.9 : 1) / a.velGolpe / uso; } }
    if (I.fases && fase + 1 < I.fases.length && vida / I.vidaMax < I.fases[fase + 1].ate) { fase++; prox = t + 5; }
    cd.forEach((c, i) => { if ((cd[i] -= dt) <= 0) { const q = I.ataques[i]; cd[i] = q.cd * S.entre(1, 1.5) * (chefe ? 1.4 : 1); if (S.f() > (q.tipo === 'leve' ? 0.62 : 0.72)) { const m = r.mitigar(I.dano * q.mult, { nivel, elem: q.elem }); eu -= m; dado += m; } } }); }
  return { tempo: t, danoSofrido: dado / a.vidaMaxima, vivo: eu > 0 };
}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('simulador.js')) {
  const L = { soldado: 6, bandido: 8, lobo_gigante: 12, bode: 16, corsario: 18, naga_oca: 22, sentinela_osso: 26, cavaleiro_boca: 35, carcereiro: 2, comandante_varga: 5, mae_loba: 11, rainha_oca: 18, afogado: 24, feitor_brasa: 33, rei_voraz: 37, vorhaz: 39 }; console.log('segundos para vencer / vidas perdidas'); console.log('classe'.padEnd(11), Object.keys(L).map(x => x.slice(0, 9).padEnd(10)).join('')); for (const c in CLASSES) console.log(c.padEnd(11), Object.entries(L).map(([i, n]) => { const R = [1, 2, 3, 4, 5, 6, 7, 8].map(seed => simularLuta({ classe: c, nivel: n, inimigo: i, seed })), md = k => R.reduce((a, x) => a + x[k], 0) / 8; return `${md('tempo').toFixed(0)}/${md('danoSofrido').toFixed(1)}`.padEnd(10); }).join(''));
  const c = campanha({ seed: 1 }); for (const l of c.curva) console.log(l.join('  ')); console.log('nível', c.nivelFim, 'horas', c.horas.toFixed(1), 'faltam', c.faltam);
}
