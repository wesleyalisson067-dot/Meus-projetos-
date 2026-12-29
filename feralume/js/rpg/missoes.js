/* MISSÕES — conteúdo reunido (MISSOES, DIALOGOS, EVENTOS_MUNDO) e o motor (class Missoes, em regras.missoes).
  regras.em('acao', a => executar(a));      // ANTES de comecar()/carregar()
  regras.missoes.comecar();                 // jogo novo: dispara o prólogo
  regras.missoes.retomar();                 // depois de carregar(): reenvia as ações de mundo (spawns que faltam, portas, npcs, objetos) da etapa atual
  regras.missoes.posicao(x,y,z);            // ~3x/s: descobre lugares, dispara 'chegou'
  Ao interagir com NPC:  await regras.missoes.falarCom('bento', no => ui.dialogo(no));      // escolhe o diálogo certo; no=null fecha
  HUD/mapa: regras.missoes.marcadores() -> [{id,x,z,y?,lugar,texto,tipo}] · objetivoAtual() -> {titulo,texto,x,z} (pronto para ui.hud)
  Falha (morreu numa missão): regras.missoes.reiniciarEtapa(id) refaz a etapa. Evento aleatório: regras.missoes.eventoMundo(regiao, noite) -> evento|null
  O motor trata sozinho darItem, tirarItem, liberarPoder, marca, reputacao, iniciarMissao, escolherClasse(id), salvar. TODAS as ações também chegam em 'acao'. */
import { LUGARES, MASMORRA } from '../mapa.js';
import { NPCS, LOCAIS } from './personagens.js';
import { INIMIGOS } from './inimigos.js';
import { ITENS } from './itens.js';
import { rotas, nomePovo, FALAS_RUA, POVOS_JOGO } from './povos.js';
import { final } from './historia.js';
import { DIALOGOS as D1 } from './dialogos.js';
import { PRINCIPAIS } from './principais.js';
import { SECUNDARIAS, DIALOGOS_SECUNDARIAS } from './secundarias.js';
import { CONTRATOS, EVENTOS_MUNDO } from './contratos.js';
import { CAMPO, DIALOGOS_CAMPO, CACADAS } from './cacadas.js';
import { premio } from './faz.js';
export { EVENTOS_MUNDO, CACADAS };
export const DIALOGOS = { ...D1, ...DIALOGOS_SECUNDARIAS, ...DIALOGOS_CAMPO };
export const MISSOES = Object.fromEntries([...PRINCIPAIS, ...SECUNDARIAS, ...CAMPO, ...CONTRATOS].map(m => [m.id, m]));
export const ORDEM_PRINCIPAL = PRINCIPAIS.map(m => m.id);
// mundo:true = o líder executa. Demais são tratadas aqui (e só anunciadas).
export const ACOES = {
  spawnar: { mundo: true, retoma: true, desc: '{tipo,lugar,qtd,ia?,elite?,nivel?,preso?} inimigo de INIMIGOS perto do lugar; ao morrer emita matou {alvo:tipo}' },
  abrirPorta: { mundo: true, retoma: true, desc: '{porta,aberta} -> construcoes.porta' }, objeto: { mundo: true, retoma: true, desc: '{id,lugar,texto,qtd} coisa para interagir ou pegar; emita interagiu/pegou/libertou {alvo:id} conforme `evento` (padrão interagiu)' },
  npc: { mundo: true, retoma: true, desc: '{npc,lugar} põe o personagem no lugar' }, acompanhar: { mundo: true, retoma: true, desc: '{npc,liga} segue o jogador' }, sumir: { mundo: true, desc: '{alvo} some da cena' },
  cena: { mundo: true, desc: '{cena} toca CENAS[id]' }, falar: { mundo: true, desc: '{quem,texto} legenda' }, dica: { mundo: true, desc: '{dica} DICAS[id]' }, clima: { mundo: true, retoma: true, desc: '{tipo,seg}' }, hora: { mundo: true, desc: '{hora}' }, musica: { mundo: true, desc: '{estado}' }, levar: { mundo: true, desc: '{lugar} teleporta com transição' },
  escolherClasse: { mundo: true, desc: 'sem id: abra ui.classe() e chame regras.escolherClasse(id)' }, final: { mundo: true, desc: '{final:{titulo,paragrafos}} tela de epílogo' },
  darItem: {}, tirarItem: {}, liberarPoder: {}, marca: {}, reputacao: {}, iniciarMissao: {}, salvar: {},
};
const LUG = Object.fromEntries(LUGARES.map(l => [l.id, l]));
// posição de qualquer lugar (mapa ou interno). LOCAIS[id].pos, se definido por Construções, vale mais.
export const AQUI = { p: null }; // ponto do evento em andamento (quem põe é historia_mundo.js)
export function posicaoDe(id) {
  if (id === 'aqui') return AQUI.p && { ...AQUI.p };
  const L = LUG[id]; if (L) return { x: L.x, y: L.y, z: L.z, r: L.r }; const l = LOCAIS[id]; if (!l) return null; if (l.pos) return { r: l.r, ...l.pos };
  const p = l.pai === 'masmorra' ? MASMORRA : LUG[l.pai]; return { x: p.x + l.dx, y: p.y + (l.dy || 0), z: p.z + l.dz, r: l.r };
}
// 'aqui' (só em eventos do mundo) = perto do jogador, onde ele estiver
export const lugarExiste = id => id === 'aqui' || !!(LUG[id] || LOCAIS[id]);
// condição declarativa: {marcas:{k:v}, sem:[k], povo:[..], classe:[..], nivel, rep:{povo:n}, feita:[missao], item, aliados:n}
export function cumpre(se, e) {
  if (!se) return true; const v = x => [].concat(x);
  if (se.marcas) for (const k in se.marcas) if ((e.marcas[k] ?? false) !== se.marcas[k]) return false;
  if (se.sem) for (const k of v(se.sem)) if (e.marcas[k]) return false; if (se.povo && !v(se.povo).includes(e.povo)) return false; if (se.classe && !v(se.classe).includes(e.classe)) return false;
  if (se.nivel && e.nivel < se.nivel) return false; if (se.rep) for (const p in se.rep) if ((e.rep[p] || 0) < se.rep[p]) return false;
  if (se.feita) for (const m of v(se.feita)) if (!e.missoes.feitas[m]) return false; if (se.item) for (const i of v(se.item)) if (!e.inv.some(x => x.id === i)) return false;
  if (se.aliados && Object.keys(e.marcas).filter(k => k.startsWith('aliado_') && e.marcas[k]).length < se.aliados) return false; return true;
}
const casa = (o, d, ev) => { // evento bate com objetivo?
  if (o.evento !== ev) return false; if (o.dialogo && d.dialogo && o.dialogo !== d.dialogo) return false; if (o.furtivo && !d.furtivo) return false; if (o.semLugar === false && o.lugar && d.lugar && d.lugar !== o.lugar) return false;
  return [].concat(o.alvo).some(a => a === '*' || a === d.alvo || (ev === 'matou' && a.startsWith('tag:') && INIMIGOS[d.alvo]?.tags.includes(a.slice(4))) || (ev === 'falou' && o.dialogo && o.dialogo === d.dialogo));
};
export class Missoes {
  constructor(r) { this.r = r; }
  get e() { return this.r.e; } get m() { return this.e.missoes; }
  texto(t) { return (t || '').replaceAll('{nome}', this.e?.nome ?? '').replaceAll('{povo}', this.e ? nomePovo(this.e.povo).toLowerCase() : ''); }
  nomeLugar(id) { return LUG[id]?.nome || LOCAIS[id]?.nome || ''; }
  def(id) { return MISSOES[id] || this.ev(id); } ev(id) { return EVENTOS_MUNDO.find(x => x.id === id) || CACADAS.find(x => x.id === id); }
  ativa(id) { return !!this.m.ativas[id]; } feita(id) { return !!this.m.feitas[id]; }
  get mundo() { return this.e.mundo ||= { portas: {}, npcs: {}, segue: null }; }
  comecar() { this.verificarAutomaticas(); }
  disponivel(id) { const m = this.def(id), e = this.e; if (!m || this.ativa(id) || this.feita(id)) return false; return e.nivel >= (m.nivelMin || 1) && cumpre(m.requer, e); }
  verificarAutomaticas() { for (const id of ORDEM_PRINCIPAL) if (MISSOES[id].auto !== false && this.disponivel(id)) this.iniciar(id); }
  iniciar(id) { const m = this.def(id); if (!m || this.ativa(id) || this.feita(id)) return false; this.m.ativas[id] = { etapa: -1, prog: [] }; if (!this.m.rastreada || (m.tipo === 'principal' && this.def(this.m.rastreada)?.tipo !== 'principal')) this.m.rastreada = id; this.r.avisar('missao', { id, nome: m.nome, estado: 'nova', tipo: m.tipo }); this.executar(m.aoIniciar, id); this.avancar(id); return true; }
  etapa(id) { const a = this.m.ativas[id]; return a && this.def(id).etapas[a.etapa]; }
  avancar(id) { const m = this.def(id), a = this.m.ativas[id]; if (!a) return; do a.etapa++; while (m.etapas[a.etapa] && !cumpre(m.etapas[a.etapa].se, this.e)); const E = m.etapas[a.etapa]; if (!E) return this.concluir(id); a.prog = E.objetivos.map(() => 0); this.r.avisar('objetivo', { id, etapa: E.id, texto: this.texto(E.texto), nova: true }); this.executar(E.aoIniciar, id); if (this.m.ativas[id] === a && m.etapas[a.etapa] === E) { E.objetivos.forEach((o, i) => { a.prog[i] = Math.max(a.prog[i], this.jaCumprido(o)); }); this.conferir(id); } }
  // mundo aberto: o que já foi feito antes da missão conta
  jaCumprido(o) { const e = this.e, um = [].concat(o.alvo); switch (o.evento) { case 'sincronizou': return e.torres.includes(o.alvo) ? 1 : 0; case 'tomou': return o.alvo === '*' ? Math.min(o.qtd, e.postos.length) : e.postos.includes(o.alvo) ? 1 : 0; case 'pegou': return Math.min(o.qtd, um.reduce((s, i) => s + (ITENS[i] ? this.r.conta(i) : 0), 0)); case 'domou': return e.feras.some(f => um.includes(f.especie) || um.includes('*')) ? 1 : 0; case 'aprendeu': return um.some(i => e.poderes.includes(i) || e.hab[i] || (i === '*' && e.poderes.length)) ? 1 : 0; default: return 0; } }
  conferir(id) { const E = this.etapa(id), a = this.m.ativas[id]; this._fecha ||= new Set(); if (!E || this._fecha.has(id) || !E.objetivos.every((o, i) => o.opcional || a.prog[i] >= o.qtd)) return false; this._fecha.add(id); try { this.executar(E.aoConcluir, id); } finally { this._fecha.delete(id); } if (this.m.ativas[id] === a) this.avancar(id); return true; }
  concluir(id) { const m = this.def(id), R = m.cacada ? this.premioCacada(m) : m.recompensa || {}; if (m.cacada) this.e.marcas.cacadas = (this.e.marcas.cacadas || 0) + 1; delete this.m.ativas[id]; if (m.repete) this.m.feitas[id] = undefined; else this.m.feitas[id] = this.e.dia; if (m.repete) delete this.m.feitas[id]; this.executar(m.aoConcluir, id); if (R.ouro) this.e.ouro += R.ouro; for (const [i, n] of Object.entries(R.itens || {})) this.r.darItem(i, n, ITENS[i].empilha ? {} : { nivel: this.e.nivel }); if (R.poder) this.r.liberarPoder(R.poder); this.r.avisar('missao', { id, nome: m.nome, estado: 'feita', tipo: m.tipo, recompensa: R }); if (R.xp) this.r.ganharXp(R.xp); if (this.m.rastreada === id) this.m.rastreada = this.escolherRastreada(); this.verificarAutomaticas(); }
  // caçada do quadro: prêmio no nível do jogador, dentro da faixa; a cada 5 cumpridas, um troféu
  premioCacada(m) { const n = Math.max(m.faixa[0], Math.min(m.faixa[1], this.e.nivel)), t = ((this.e.marcas.cacadas || 0) + 1) % 5 === 0; return premio(n, 0.3, { ...m.recompensa.itens, ...(t ? { trofeu: 1 } : {}) }); }
  cacadasDoDia() { const L = CACADAS.filter(m => this.e.nivel >= m.faixa[0] && this.e.nivel <= m.faixa[1] + 4 && !this.ativa(m.id) && cumpre(m.requer, this.e)), k = this.e.marcas.cacadas || 0; return L.length < 3 ? L : [L[k % L.length], L[(k + 1) % L.length]]; }
  escolherRastreada() { const l = Object.keys(this.m.ativas); return l.find(i => this.def(i)?.tipo === 'principal') || l[0] || null; }
  rastrear(id) { if (!this.ativa(id)) return false; this.m.rastreada = id; this.r.avisar('objetivo', { id }); return true; }
  abandonar(id) { if (!this.ativa(id) || this.def(id).tipo === 'principal') return false; delete this.m.ativas[id]; if (this.m.rastreada === id) this.m.rastreada = this.escolherRastreada(); return true; }
  reiniciarEtapa(id) { const E = this.etapa(id), a = this.m.ativas[id]; if (!E) return false; a.prog = E.objetivos.map(o => o.evento === 'matou' || o.evento === 'interagiu' || o.evento === 'chegou' || o.evento === 'escapou' ? 0 : this.jaCumprido(o)); this.retomar(id); return true; }
  temItem(d) { for (const id of Object.keys(this.m.ativas)) { const E = this.etapa(id), a = this.m.ativas[id]; if (!E) continue; let mudou = false; E.objetivos.forEach((o, i) => { if (o.evento !== 'pegou' || a.prog[i] >= o.qtd || ![].concat(o.alvo).includes(d.alvo)) return; if (o.ordem && E.objetivos.slice(0, i).some((p, k) => !p.opcional && a.prog[k] < p.qtd)) return; const n = this.jaCumprido(o); if (n > a.prog[i]) { a.prog[i] = n; mudou = true; this.r.avisar('objetivo', { id, texto: this.texto(o.texto), qtd: n, total: o.qtd, feito: n >= o.qtd }); } }); if (mudou) this.conferir(id); } }
  evento(ev, d) { if (!d) return; if (ev === 'temItem') return this.temItem(d); if (ev === 'pegou' && ITENS[d.alvo]) return; for (const id of Object.keys(this.m.ativas)) { const E = this.etapa(id), a = this.m.ativas[id]; if (!E) continue; let mudou = false; for (let i = 0; i < E.objetivos.length; i++) { const o = E.objetivos[i]; if (a.prog[i] >= o.qtd || !casa(o, d, ev)) continue; if (o.ordem && E.objetivos.slice(0, i).some((p, k) => !p.opcional && a.prog[k] < p.qtd)) continue; a.prog[i] = Math.min(o.qtd, a.prog[i] + (d.qtd || 1)); mudou = true; this.r.avisar('objetivo', { id, texto: this.texto(o.texto), qtd: a.prog[i], total: o.qtd, feito: a.prog[i] >= o.qtd }); } if (mudou) { E.objetivos.forEach((o, i) => { if (o.evento === 'pegou') a.prog[i] = Math.max(a.prog[i], this.jaCumprido(o)); }); this.conferir(id); } } }
  executar(lista, origem) {
    for (const a of lista || []) { if (a.se && !cumpre(a.se, this.e)) continue; const r = this.r;
      switch (a.acao) { case 'darItem': r.darItem(a.item, a.qtd || 1); break; case 'tirarItem': r.tirarItem(a.item, Math.min(a.qtd || 1, r.conta(a.item))); break; case 'liberarPoder': r.liberarPoder(a.poder); break; case 'marca': this.e.marcas[a.chave] = a.valor ?? true; break; case 'reputacao': r.reputacao(a.povo, a.valor); break; case 'iniciarMissao': this.iniciar(a.missao); break; case 'salvar': break; case 'abrirPorta': this.mundo.portas[a.porta] = a.aberta; break; case 'npc': this.mundo.npcs[a.npc] = a.lugar; break; case 'sumir': delete this.mundo.npcs[a.alvo]; break; case 'acompanhar': this.mundo.segue = a.liga ? a.npc : null; break; }
      if (a.acao === 'final') { r.avisar('acao', { ...a, final: final(this.e), origem }); continue; }
      r.avisar('acao', { ...a, texto: a.texto && this.texto(a.texto), origem }); if (a.acao === 'salvar') r.salvar(); }
  }
  // reenvia só o que é do mundo; desconta inimigos já mortos
  retomar(so) {
    const manda = x => this.r.avisar('acao', { ...x, retomada: true }), W = this.mundo;
    if (!so) { for (const p in W.portas) manda({ acao: 'abrirPorta', porta: p, aberta: W.portas[p] }); for (const n in W.npcs) manda({ acao: 'npc', npc: n, lugar: W.npcs[n] }); if (W.segue) manda({ acao: 'acompanhar', npc: W.segue, liga: true }); }
    for (const id of so ? [so] : Object.keys(this.m.ativas)) { const E = this.etapa(id), a = this.m.ativas[id], feito = {}; if (!E) continue; E.objetivos.forEach((o, i) => { if (['matou', 'interagiu', 'libertou', 'pegou'].includes(o.evento)) feito[o.alvo] = a.prog[i]; });
      for (const x of E.aoIniciar) { if (!['spawnar', 'objeto', 'clima'].includes(x.acao) || !cumpre(x.se, this.e)) continue; const k = x.tipo in feito && x.acao === 'spawnar' ? x.tipo : x.acao === 'objeto' ? x.id : null; let qtd = x.qtd; if (k && feito[k]) { const t = Math.min(qtd, feito[k]); feito[k] -= t; qtd -= t; if (!qtd) continue; } manda({ ...x, qtd, origem: id }); } }
  }
  sanear() { for (const id of Object.keys(this.m.ativas)) { const d = this.def(id), a = this.m.ativas[id]; if (!d || !d.etapas[a.etapa]) delete this.m.ativas[id]; else a.prog = d.etapas[a.etapa].objetivos.map((_, i) => a.prog[i] || 0); } if (!this.ativa(this.m.rastreada)) this.m.rastreada = this.escolherRastreada(); this.verificarAutomaticas(); }
  objetivos(id) { const E = this.etapa(id), a = this.m.ativas[id]; if (!E) return []; return E.objetivos.map((o, i) => ({ ...o, texto: this.texto(o.texto) + (o.opcional ? ' (opcional)' : ''), qtd: a.prog[i], total: o.qtd, feito: a.prog[i] >= o.qtd })); }
  lugarAtual(id) { const o = this.objetivos(id).find(x => !x.feito && x.lugar); let l = o?.lugar || this.def(id).lugar; if (LOCAIS[l]) l = LUG[LOCAIS[l].pai] ? LOCAIS[l].pai : 'saida'; return LUG[l] ? l : null; }
  lista() { return [...Object.keys(this.m.ativas).map(id => ({ m: this.def(id), feita: false })), ...Object.keys(this.m.feitas).map(id => ({ m: MISSOES[id], feita: true }))].filter(x => x.m); }
  marcadores() { const L = []; for (const id in this.m.ativas) for (const o of this.objetivos(id)) { if (o.feito || !o.marcador || !o.lugar) continue; const p = posicaoDe(o.lugar); if (p) L.push({ id: `${id}:${o.evento}:${[].concat(o.alvo)[0]}`, missao: id, rastreada: id === this.m.rastreada, tipo: this.def(id).tipo, texto: o.texto, lugar: o.lugar, ...p, rotas: rotas(this.e.povo, o.lugar) }); } for (const id in MISSOES) { const m = MISSOES[id]; if (m.dador && m.dador !== 'quadro' && this.disponivel(id)) { const p = posicaoDe(NPCS[m.dador].lugar); L.push({ id: 'oferta:' + id, missao: id, oferta: true, tipo: m.tipo, texto: m.nome, lugar: NPCS[m.dador].lugar, ...p }); } } const q = this.ofertas('quadro'); if (q.length) for (const l of ['valdouro', 'refugio']) L.push({ id: 'oferta:quadro:' + l, missao: q[0].id, oferta: true, tipo: 'contrato', texto: 'Quadro de contratos', lugar: l, ...posicaoDe(l) }); return L; }
  objetivoAtual() { const id = this.m.rastreada; if (!id || !this.ativa(id)) return null; const o = this.objetivos(id).find(x => !x.feito && !x.opcional) || this.objetivos(id)[0], p = o?.lugar && o.marcador !== false && posicaoDe(o.lugar), R = this.relogio?.id === id ? Math.ceil(this.relogio.resta) : 0; return { titulo: this.def(id).nome, texto: o ? o.texto + (o.total > 1 ? ` (${o.qtd}/${o.total})` : '') + (R ? ` · ${R / 60 | 0}:${String(R % 60).padStart(2, '0')}` : '') : '', x: p?.x, z: p?.z, lugar: o?.marcador === false ? undefined : o?.lugar }; }
  posicao(x, y, z) { let dentro = null; for (const l of LUGARES) if (y > -100 && (x - l.x) ** 2 + (z - l.z) ** 2 < l.r * l.r) { dentro = l.id; this.r.descobrir(l.id); } this.e.lugar = dentro; const quer = new Set(); for (const id in this.m.ativas) this.objetivos(id).forEach(o => { if (o.evento === 'chegou' && !o.feito) quer.add(o.alvo); }); for (const l of quer) { const p = posicaoDe(l); if (p && Math.abs(y - p.y) < (l in LOCAIS && !LOCAIS[l].campo ? 12 : 60) && (x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) this.r.emitir('chegou', { alvo: l }); } return dentro; }
  // ——— conversa
  npcsEm(lugar) { return Object.values(NPCS).filter(n => n.lugar === lugar && n.id !== 'quadro' && !(n.ate && cumpre({ marcas: n.ate }, this.e)) && cumpre(n.desde && { marcas: n.desde }, this.e)); }
  ofertas(npc) { const L = Object.values(MISSOES).filter(m => m.dador === npc && this.disponivel(m.id)); return npc === 'quadro' ? [...L.slice(0, 3), ...this.cacadasDoDia()] : L; }
  dialogoDe(npc) { const ids = Object.keys(this.m.ativas).sort((a, b) => (b === this.m.rastreada) - (a === this.m.rastreada)); for (const id of ids) for (const [i, o] of this.objetivos(id).entries()) if (o.evento === 'falou' && !o.feito && !(o.ordem && this.objetivos(id).slice(0, i).some(p => !p.opcional && !p.feito)) && [].concat(o.alvo).includes(npc)) return o.dialogo || 'solta:' + npc; const of = this.ofertas(npc); if (npc === 'quadro') return 'quadro'; if (of.length) return 'oferta:' + of[0].id; return 'solta:' + npc; }
  montarDialogo(id) {
    if (DIALOGOS[id]) return DIALOGOS[id]; const [t, x] = id.split(':');
    if (t === 'oferta') { const m = this.def(x), o = m.oferta; return { id, npc: m.dador, nos: { a: { t: o.texto, pp: o.pp, op: [[o.sim || 'Conte comigo.', 'sim', { faz: [{ acao: 'iniciarMissao', missao: x }] }], [o.nao || 'Agora não.', 'nao', { sai: true }]] }, sim: { t: o.aceita }, nao: { t: o.recusa } } }; }
    if (id === 'quadro') { const L = this.ofertas('quadro').slice(0, 5); return { id, npc: 'quadro', nos: { a: { t: L.length ? 'Papéis novos no mural. A tinta ainda mancha o dedo.' : 'Só pregos e o desenho de um bigode.', op: [...L.map((m, i) => [`${m.nome}, nível ${m.nivel}`, 'c' + i]), ['Deixar para depois', null, { sai: true }]] }, ...Object.fromEntries(L.map((m, i) => ['c' + i, { t: m.resumo, op: [['Arrancar o papel', null, { faz: [{ acao: 'iniciarMissao', missao: m.id }] }], ['Voltar', 'a', { sai: true }]] }])) } }; }
    if (t === 'solta') { const n = NPCS[x]; if (!n) return null; const vis = 'viu_' + x, primeira = !this.e.marcas[vis] && n.reacao?.[this.e.povo], f = primeira || (n.conversa.length ? n.conversa[(this.e.marcas['conta_' + x] || 0) % n.conversa.length] : '...'); return { id, npc: x, nos: { a: { t: f, faz: [{ acao: 'marca', chave: vis, valor: true }, { acao: 'marca', chave: 'conta_' + x, valor: (this.e.marcas['conta_' + x] || 0) + (primeira ? 0 : 1) }] } } }; }
    return null;
  }
  conversa(id) { const d = this.montarDialogo(id); return d && new Conversa(this, d); }
  async conversar(id, mostrar) { const c = this.conversa(id); if (!c) return false; let no; while ((no = c.no)) { const r = await mostrar(no); c.escolher(r); } await mostrar(null); return true; }
  falarCom(npc, mostrar) { return this.conversar(this.dialogoDe(npc), mostrar); }
  // comentário de rua: tipo 'povo' ou 'guarda'
  falaDeRua(tipo = 'povo') { const l = FALAS_RUA[this.e.povo][tipo]; return l[Math.floor(Math.random() * l.length)]; }
  eventoMundo(regiao, noite) { const L = EVENTOS_MUNDO.filter(x => (!x.regioes || x.regioes.includes(regiao)) && (x.noite === undefined || x.noite === noite) && !this.ativa(x.id) && (x.repete || !this.feita(x.id)) && this.e.nivel >= (x.nivelMin || 1) && cumpre(x.requer, this.e)); return L.length ? this.r.sorte.peso(L) : null; }
}
// Uma conversa em andamento. `no` já vem no formato de ui.dialogo; escolher(id|índice|null) avança. Ao fim emite 'falou'.
export class Conversa {
  constructor(M, d) { this.M = M; this.d = d; this.fim = false; this._ir('a'); }
  _ir(k) {
    const e = this.M.e, N = k && this.d.nos[k]; if (!N) { this.no = null; if (!this.fim) { this.fim = true; this.M.r.emitir('falou', { alvo: this.d.npc, dialogo: this.d.id }); } return; }
    this.N = N; const q = N.q === undefined ? this.d.npc : N.q, n = NPCS[q]; this.ops = (N.op || []).filter(o => cumpre(o[2]?.se, e) || o[2]?.mostra);
    this.no = { quem: q === 'eu' ? e.nome : n?.nome || '', papel: q === 'eu' ? '' : n?.papel || '', npc: q, texto: this.M.texto(N.pp?.[e.povo] ?? N.pc?.[e.classe] ?? N.t) };
    if (this.ops.length) this.no.opcoes = this.ops.map((o, i) => { const x = o[2] || {}, ok = cumpre(x.se, e), p = x.se?.povo && [].concat(x.se.povo).includes(e.povo) ? POVOS_JOGO[e.povo].nome : x.se?.classe ? 'Função' : undefined; return { id: 'o' + i, texto: this.M.texto(o[0]), marca: p, off: !ok || undefined, motivo: ok ? undefined : x.motivo, sai: x.sai }; });
    this.M.executar(N.faz, this.d.id);
  }
  escolher(r) { if (!this.no) return; if (!this.ops.length) return this._ir(this.N.vai); let i = typeof r === 'string' ? +r.slice(1) : r; if (!(i >= 0 && i < this.ops.length)) i = this.ops.length - 1; const o = this.ops[i]; if (!cumpre(o[2]?.se, this.M.e)) return; this.M.executar(o[2]?.faz, this.d.id); this._ir(o[1]); }
}
