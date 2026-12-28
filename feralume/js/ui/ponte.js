// Ponte entre a interface e os dados/regras do jogo. As telas só falam com estas funções; se js/rpg mudar, muda-se aqui.
// As regras oferecem `J.regras.tela`, um objeto com as funções da lista F (assinaturas e retornos: simulado.js é o exemplo completo).
//  item de tela: {uid,id,qtd,raridade,nivel,melhoria, def (de ITENS), nome,tipo,slot,icone?,desc,preco,eq,usavel,naoServe?:'motivo',linhas?:[efeitos em texto]} — use Ponte.item(inst,{eq}) para montar
//  ficha() [{nome,v,un}] · previa(uid) a mesma lista com `novo` · equipar/usar/comprar... devolvem true, false ou {erro:'texto'} · slots() 4 poderes|null
//  missoes() [{id,nome,tipo:'principal'|'povo'|'lateral'|'contrato',nivel,lugar,desc,objetivos:[{texto,feito,qtd,total}],recompensa,feita,rastreada}]
// Dados de mentira só com new Ui({simulado:true}).
import { OP, mudar } from './nucleo.js';
import { LUGARES } from '../mapa.js';
const tenta = async u => { try { return await import(u); } catch (e) { if (!/Failed to fetch|Importing|error loading/i.test(e + '')) console.warn('ui: ' + u, e); return {}; } };
export const ICONE_SLOT = { cabeca: 'cabeca', torso: 'torso', maos: 'maos', pernas: 'pernas', pes: 'pes', costas: 'costas', cinto: 'cinto', amuleto: 'colar', arma: 'espada', arma2: 'escudo' };
export const NOME_SLOT = { arma: 'Arma', arma2: 'Segunda arma', cabeca: 'Cabeça', torso: 'Tronco', maos: 'Mãos', pernas: 'Pernas', pes: 'Pés', costas: 'Costas', cinto: 'Cinto', amuleto: 'Amuleto' };
export const ICONE_ARMA = { espada: 'espada', duas: 'guerreiro', lanca: 'lanca', arco: 'arco', cajado: 'cajado', machado: 'machado', adagas: 'adagas', escudo: 'escudo' };
export function iconeItem(d) {
  if (!d) return 'saco'; const s = (d.id + ' ' + d.nome).toLowerCase(); if (d.tipo === 'arma') return /ma[cç]a|corrente|clava|martelo/.test(s) ? 'clava' : ICONE_ARMA[d.arma] || 'espada'; if (d.tipo === 'roupa') return d.slot === 'cabeca' && /capuz|coifa|v[eé]u/.test(s) ? 'capuz' : ICONE_SLOT[d.slot] || 'traje'; if (d.tipo === 'amuleto') return /anel/.test(s) ? 'anel' : 'colar';
  for (const [r, i] of [[/essencia_(\w+)/, 0], [/po[cç][aã]o|frasco|\bch[aá]\b|licor|ant[ií]doto|[oó]leo|veneno/, 'pocao'], [/bomba|pote|bola/, 'nova_fogo'], [/flecha/, 'flecha'], [/faca/, 'assassino'], [/carne|ensopado|p[aã]o|ra[cç][aã]o|isca/, 'carne'], [/couro|escama|pele/, 'couro'], [/osso|presa|garra|dente/, 'osso'], [/ferro|a[cç]o|cobre|obsidiana|sal|pedra|cinza/, 'minerio'], [/erva|raiz|flor|cogumelo|casca/, 'erva'], [/chave/, 'chave'], [/\bcarta|lista|p[aá]gina|contrato|letra/, 'pergaminho'], [/madeira/, 'ferramenta'], [/pena/, 'voar'], [/cora[cç]|lasca|ovo/, 'gema'], [/pano|seda|manto/, 'costas']]) { const m = s.match(r); if (m) return i || m[1]; } return d.tipo === 'missao' ? 'pergaminho' : 'saco';
}
export class Ponte {
  constructor(ui) { this.ui = ui; this.D = {}; }
  async carregar(dados) {
    const L = ['../rpg/dados.js', '../rpg/nucleo.js', '../rpg/povos.js', '../rpg/classes.js', '../rpg/itens.js', '../rpg/criaturas.js', '../rpg/inimigos.js', '../gente/aparencia.js', '../gente/roupas_dados.js', '../gente/povos.js'], M = await Promise.all(L.map(tenta)), D = this.D;
    M.slice(0, 7).forEach(m => { for (const k in m) D[k] ??= m[k]; }); D.CATALOGO_APARENCIA = M[7].CATALOGO_APARENCIA || {}; D.TRAJES = M[8].CONJUNTOS || {}; D.ROUPAS = M[8].ROUPAS || {}; D.POVOS = M[9].POVOS || {}; Object.assign(D, dados);
    this.itens = D.ITENS || {}; if (this.ui.J.simulado) { const { Simulado } = await import('./simulado.js'); this.sim = new Simulado(this); }
  }
  get R() { return this.ui.J.regras; }
  // trajes para o criador: conjuntos simples de roupas.js; se ainda não houver, os do RPG
  trajesIniciais() {
    const T = this.D.TRAJES, K = this.D.CONJUNTOS || {}, bons = ['mateiro', 'miliciano', 'erudito', 'andarilho', 'sombra', 'bandido', 'prisioneiro'], ic = { mateiro: 'erva', miliciano: 'escudo', erudito: 'pergaminho', andarilho: 'pes', sombra: 'capuz', bandido: 'adagas', prisioneiro: 'correntes' };
    const ids = Object.keys(T).length ? bons.filter(b => T[b]).concat(Object.keys(T).filter(k => !bons.includes(k) && (T[k].inicial || !K[k]))).slice(0, 10) : bons.filter(b => K[b]);
    return ids.map(id => ({ id, nome: K[id]?.nome || T[id]?.nome || id, desc: K[id]?.desenho || T[id]?.desc || '', icone: ic[id], roupa: T[id]?.roupa || Object.fromEntries(Object.keys(K[id]?.pecas || {}).map(s => [s, `${id}_${s}`])) }));
  }
  dificuldades() { const d = this.D.DIFICULDADES || { historia: { nome: 'História', desc: 'Para viver o enredo.' }, normal: { nome: 'Aventura', desc: 'Equilibrado.' }, dificil: { nome: 'Voraz', desc: 'O rei não perdoa.' } }; return Object.entries(d).map(([id, x]) => ({ id, ...x })); }
  dificuldade(v) { if (v !== undefined) { mudar('dificuldade', v); this.R?.dificuldade?.(v); } const d = this.dificuldades(); return d.some(x => x.id === OP.dificuldade) ? OP.dificuldade : d[Math.min(1, d.length - 1)].id; }
  static item(x, ex) { const d = x.def || {}; return { icone: iconeItem(d), nome: d.nome, desc: d.desc, tipo: d.tipo, slot: d.tipo === 'arma' ? 'arma' : d.tipo === 'amuleto' ? 'amuleto' : d.slot, preco: d.preco || 0, usavel: !!d.uso && !d.uso.municao, ...x, ...ex }; }
  lugares() { return LUGARES; }
}
// cada tela chama ponte.x(); vai para o adaptador das regras (regras_ui.js) ou para o simulado
const VAZIO = { temSalvo: false, resumoJogo: { nome: '', sub: '', linhas: [] }, mochila: [], equipado: {}, ficha: [], arvore: { pontos: 0, pontosAtr: 0, ramos: [], atributos: [], nos: [], povo: [] }, slots: [null, null, null, null], missoes: [], bestiario: [], feras: [], receitas: [], melhorias: [], descoberto: false };
const F = ['temSalvo', 'resumoSalvo', 'salvar', 'resumoJogo', 'jogador', 'mochila', 'equipado', 'ficha', 'previa', 'equipar', 'desequipar', 'usar', 'largar', 'arvore', 'aprender', 'slots', 'porPoder', 'subirAtributo', 'missoes', 'rastrear', 'bestiario', 'feras', 'evoluir', 'ativarFera', 'loja', 'comprar', 'vender', 'receitas', 'forjar', 'melhorias', 'melhorar', 'descoberto', 'cfg'];
for (const f of F) Ponte.prototype[f] = function (...a) { const o = this.R?.tela || this.sim; return o?.[f] ? o[f](...a) : structuredClone(VAZIO[f] ?? null); };
