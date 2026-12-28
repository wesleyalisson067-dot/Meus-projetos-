// TELA — adaptador que as telas (js/ui/ponte.js) usam: `regras.tela`. Só lê e chama Regras; não guarda estado.
import { ITENS, IDENTIDADE, nomeItem, TIPOS_ARMA } from './itens.js';
import { CLASSES, HABILIDADES, PODERES, LIBERA, LIGADAS, DADIVAS, descreverEfeito } from './classes.js';
import { INIMIGOS, BESTIARIO_DEGRAUS, DICAS_INIMIGO, SAQUES } from './inimigos.js';
import { CRIATURAS, ESTAGIOS, EVOLUCAO } from './criaturas.js';
import { LOJAS, RECEITAS, DE_ACAMPAMENTO, custoMelhoria, MELHORIA_MAX, MELHORIA_PASSO } from './economia.js';
import { ELEMENTOS, RARIDADES, xpPara, NIVEL_MAX } from './nucleo.js';
import { NPCS } from './personagens.js';
import { nomePovo, faixaRep } from './povos.js';
import { LUGARES } from '../mapa.js';
export const NOME_ATRIBUTO = { forca: 'Força', destreza: 'Destreza', vigor: 'Vigor', espirito: 'Espírito', instinto: 'Instinto' };
// ícone de item (mesmos nomes de js/ui/icones.js; igual a iconeItem da ponte, copiado para não puxar a interface em node)
const ICONE_SLOT = { cabeca: 'cabeca', torso: 'torso', maos: 'maos', pernas: 'pernas', pes: 'pes', costas: 'costas', cinto: 'cinto' }, ICONE_ARMA = { espada: 'espada', duas: 'guerreiro', lanca: 'lanca', arco: 'arco', cajado: 'cajado', machado: 'machado', adagas: 'adagas', escudo: 'escudo' };
function iconeItem(d) {
  if (!d) return 'saco'; const s = (d.id + ' ' + d.nome).toLowerCase(); if (d.tipo === 'arma') return /ma[cç]a|corrente|clava|martelo/.test(s) ? 'clava' : ICONE_ARMA[d.arma] || 'espada'; if (d.tipo === 'roupa') return d.slot === 'cabeca' && /capuz|coifa|v[eé]u/.test(s) ? 'capuz' : ICONE_SLOT[d.slot] || 'traje'; if (d.tipo === 'amuleto') return /anel/.test(s) ? 'anel' : 'colar';
  for (const [r, i] of [[/essencia_(\w+)/, 0], [/po[cç][aã]o|frasco|\bch[aá]\b|licor|ant[ií]doto|[oó]leo|veneno/, 'pocao'], [/bomba|pote|bola/, 'nova_fogo'], [/flecha/, 'flecha'], [/faca/, 'assassino'], [/carne|ensopado|p[aã]o|ra[cç][aã]o|isca/, 'carne'], [/couro|escama|pele/, 'couro'], [/osso|presa|garra|dente/, 'osso'], [/ferro|a[cç]o|cobre|obsidiana|sal|pedra|cinza/, 'minerio'], [/erva|raiz|flor|cogumelo|casca/, 'erva'], [/chave/, 'chave'], [/\bcarta|lista|p[aá]gina|contrato|letra/, 'pergaminho'], [/madeira/, 'ferramenta'], [/pena/, 'voar'], [/cora[cç]|lasca|ovo/, 'gema'], [/pano|seda|manto/, 'costas']]) { const m = s.match(r); if (m) return i || m[1]; } return d.tipo === 'missao' ? 'pergaminho' : 'saco';
}
const pct = v => Math.round(v * 1000) / 10;
const TIPO_MISSAO = { principal: 'principal', povo: 'povo', secundaria: 'lateral', contrato: 'contrato' };
export class Tela {
  constructor(r) { this.r = r; }
  get e() { return this.r.e; }
  cfg() { return this.e?.cfg; }
  temSalvo() { return this.r.vagas().some(Boolean); }
  resumoSalvo() { const v = this.r.vagas().filter(Boolean).sort((a, b) => b.quando - a.quando)[0]; return v ? `${v.nome}, ${nomePovo(v.povo)}${v.classe ? ', ' + CLASSES[v.classe].nome : ''}, nível ${v.nivel}. ${v.lugar || ''}` : ''; }
  async salvar() { return this.r.salvar(); }
  resumoJogo() {
    const e = this.e, m = Math.floor(e.stats.tempo / 60), c = e.classe && CLASSES[e.classe].nome;
    return { nome: e.nome, sub: `${nomePovo(e.povo)}${c ? ', ' + c : ''}, nível ${e.nivel}`, linhas: [['Lugar', LUGARES.find(l => l.id === e.lugar)?.nome || 'Estrada'], ['Tempo de jornada', `${Math.floor(m / 60)} h ${m % 60} min`], ['Lugares conhecidos', `${e.lugares.length} de ${LUGARES.length}`], ['Torres acesas', `${e.torres.length} de 6`], ['Lume das torres', e.torres.map(t => PODERES[DADIVAS[t.slice(6)].poder].nome).join(', ') || 'Nenhuma torre acesa'], ['Postos tomados', `${e.postos.length} de 6`], ['Povos aliados', String(this.r.aliados().length)], ['Libertos', String(e.stats.libertos)], ['Ouro', String(e.ouro)]] };
  }
  jogador() { const e = this.e; return { nome: e.nome, povo: e.povo, classe: e.classe, nivel: e.nivel, xp: e.xp, xpProx: e.nivel >= NIVEL_MAX ? e.xp || 1 : xpPara(e.nivel), ouro: e.ouro, pontos: e.pontos, pontosAtr: e.pontosAtr, atributos: this.r.atributosBase() }; }
  ver(x, preco) {
    const d = ITENS[x.id], r = this.r, linhas = [];
    if (d.tipo === 'arma') { linhas.push(`Dano ${Math.round(r.valorItem(x))}`, `${TIPOS_ARMA[d.arma].nome}, ${d.vel.toString().replace('.', ',')} golpes por segundo`); if (d.elem !== 'fisico') linhas.push(`Elemento: ${ELEMENTOS[d.elem].nome}`); }
    if (d.tipo === 'roupa') { linhas.push(`Armadura ${Math.round(r.valorItem(x))}`); const c = r.CONJUNTOS[d.conjunto]; const n = r.pecasConjunto(d.conjunto); for (const k of [3, 5]) { const t = descreverEfeito(c.bonus[k]); if (t.length) linhas.push(`${n >= k ? '●' : '○'} ${k} peças: ${t.join(', ')}`); } }
    if (d.efeito) linhas.push(...descreverEfeito(d.efeito)); for (const a of x.afixos || []) linhas.push(...descreverEfeito({ [a.stat]: a.valor }));
    if (d.uso) { const u = d.uso; if (u.cura) linhas.push(`Cura ${pct(u.cura)}% da vida`); if (u.energia) linhas.push(`Devolve ${pct(u.energia)}% do lume`); if (u.folego) linhas.push('Enche o fôlego'); if (u.doma) linhas.push(`Ajuda a domar (${u.tipo})`); }
    const slot = d.slot;
    // comparação direta com o que está vestido no mesmo lugar (dano da arma ou armadura da peça)
    let contra;
    if (slot && (d.tipo === 'arma' || d.tipo === 'roupa')) { const a = this.r.item(this.e.eq[slot]); if (a?.uid !== x.uid) { const antes = a ? r.valorItem(a) : 0, agora = r.valorItem(x); contra = { nome: a ? nomeItem(a) : 'nada', rot: d.tipo === 'arma' ? 'Dano' : 'Armadura', antes, agora, dif: agora - antes }; } }
    return { contra, id_item: x.id, historia: IDENTIDADE[x.id], ...x, def: d, icone: iconeItem(d), nome: d.empilha ? d.nome : nomeItem(x), tipo: d.tipo, slot, desc: d.desc, preco: preco ?? r.precoVenda(x), venda: r.precoVenda(x), eq: Object.values(this.e.eq).includes(x.uid), usavel: !!d.uso && !d.uso.municao && !d.uso.doma && !d.uso.arremesso, naoServe: r.naoServe(d) || undefined, linhas, corRaridade: RARIDADES[x.raridade]?.cor };
  }
  mochila() { return this.e.inv.map(x => this.ver(x)); }
  equipado() { return Object.fromEntries(Object.entries(this.e.eq).map(([s, u]) => [s, this.ver(this.r.item(u))])); }
  ficha(eq) { const a = this.r.atributos(eq); return [['Dano', Math.round(a.danoGolpe), ''], ['Armadura', Math.round(a.armaduraTotal), ''], ['Vida', Math.round(a.vidaMaxima), ''], ['Fôlego', Math.round(a.folegoMaximo), ''], ['Lume', Math.round(a.energiaMaxima), ''], ['Crítico', pct(a.critTotal), '%'], ['Furtividade', pct(a.furtividade), '%']].map(([nome, v, un]) => ({ nome, v, un })); }
  previa(uid) { const x = this.r.item(uid), d = x && ITENS[x.id]; if (!d?.slot) return null; const novo = this.ficha({ ...this.e.eq, [d.slot]: uid }); return this.ficha().map((k, i) => ({ ...k, novo: novo[i].v })); }
  equipar(uid) { return this.r.equipar(uid); } desequipar(s) { return this.r.desequipar(s); } usar(uid) { return this.r.usar(uid); } largar(uid, n) { return this.r.largar(uid, n); }
  no(h) { const pts = this.e.hab[h.id] || 0, m = this.r.motivoHabilidade(h.id); return { ...h, pontos: pts, pode: !m, motivo: m, efeitos: descreverEfeito(h.efeito, Math.max(1, pts)), podTxt: h.poder ? PODERES[h.poder] : null, libTxt: h.libera ? LIBERA[h.libera] + (LIGADAS.has(h.libera) ? '' : ' (em breve)') : null }; }
  arvore() { const e = this.e, C = CLASSES[e.classe], H = Object.values(HABILIDADES), b = this.r.atributosBase(); return { pontos: e.pontos, pontosAtr: e.pontosAtr, classe: C?.nome, ramos: Object.values(C?.ramos || {}), atributos: Object.entries(NOME_ATRIBUTO).map(([id, nome]) => ({ id, nome, v: b[id] })), nos: H.filter(h => h.classe && h.classe === e.classe).map(h => this.no(h)), povo: H.filter(h => h.povo === e.povo).map(h => this.no(h)) }; }
  aprender(id) { return this.r.aprender(id); } subirAtributo(a) { return this.r.subirAtributo(a); }
  // `dur` do poder é a duração do efeito; o Jogador usa `dur` como tempo da pose, por isso não vai junto
  slots() { return this.e.slots.map(p => p && { ...this.r.poder(p), dur: undefined }); } porPoder(i, p) { return this.r.porPoder(i, p); } poderesTem() { return this.e.poderes.slice(); }
  recompensa(r) { const t = []; if (r.xp) t.push(`${r.xp} de experiência`); if (r.ouro) t.push(`${r.ouro} de ouro`); for (const [id, n] of Object.entries(r.itens || {})) t.push(ITENS[id].nome + (n > 1 ? ` ×${n}` : '')); if (r.poder) t.push('Poder: ' + PODERES[r.poder].nome); return t.join(', '); }
  missoes() { const M = this.r.missoes; return M.lista().map(({ m, feita }) => ({ id: m.id, nome: m.nome, tipo: TIPO_MISSAO[m.tipo], nivel: m.nivel, lugar: M.lugarAtual(m.id), desc: M.texto(m.resumo), objetivos: M.objetivos(m.id).map(o => ({ texto: o.texto, feito: o.feito, qtd: o.qtd, total: o.total })), recompensa: this.recompensa(m.recompensa || {}), feita, rastreada: this.e.missoes.rastreada === m.id })); }
  rastrear(id) { return this.r.missoes.rastrear(id); }
  bestiario() {
    return Object.values(INIMIGOS).filter(d => d.ia !== 'parado').map(d => { const n = this.e.bestiario[d.id] || 0, C = CRIATURAS[d.especie], doma = this.e.bestiario['doma_' + d.especie]; const dica = Object.keys(DICAS_INIMIGO).find(k => d.tags.includes(k)), E = d.elem && d.elem !== 'fisico' ? d.elem : null;
      return { id: d.id, nome: d.nome, icone: d.povo || (d.tags.includes('lobo') ? 'lupino' : 'patas'), conhecido: n > 0 || !!doma, mortes: n, texto: d.texto + (C && (n || doma) ? ' ' + C.jeito : ''), fraco: n >= BESTIARIO_DEGRAUS.fraqueza || doma ? [E ? Object.entries(ELEMENTOS).filter(([, x]) => x.forte.includes(E)).map(([, x]) => x.nome).join(', ') : '', DICAS_INIMIGO[dica]].filter(Boolean).join('. ') : undefined, forte: n >= BESTIARIO_DEGRAUS.fraqueza && E ? ELEMENTOS[E].nome : undefined, saque: n >= BESTIARIO_DEGRAUS.saque ? (SAQUES[d.saque] || []).filter(s => !s[0].startsWith('@')).map(s => ITENS[s[0]].nome) : undefined, regiao: C?.regiao }; });
  }
  feras() {
    return this.e.feras.map(f => { const C = CRIATURAS[f.especie], prox = ESTAGIOS[f.estagio + 1], q = EVOLUCAO[prox], tem = f.elem ? this.r.conta('essencia_' + f.elem) : Math.max(...Object.keys(C.ramos).map(k => this.r.conta('essencia_' + k)));
      const req = q ? [{ nome: `Nível ${q.nivel}`, ok: f.nivel >= q.nivel }, { nome: `Vínculo ${q.vinculo}`, ok: f.vinculo >= q.vinculo }, { nome: `${q.essencia} essências do elemento`, ok: tem >= q.essencia }] : []; if (q?.altar) req.push({ nome: 'Torre do elemento acesa', ok: this.e.torres.includes('altar_' + f.elem) });
      return { ...f, def: C, xp: f.xp / this.r.xpFera(f.nivel), ativa: this.e.feraAtiva === f.uid, requisitos: req, pode: !!q && req.every(r => r.ok) }; });
  }
  evoluir(uid, elem) { return this.r.evoluirFera(uid, elem); }
  ativarFera(uid) { this.e.feraAtiva = this.e.feraAtiva === uid ? null : uid; this.r.emitir('feraAtiva', { fera: this.r.fera(this.e.feraAtiva) }); return true; }
  loja(id) { const L = LOJAS[id]; if (!L) return null; const est = this.r.estoque(id); return { nome: L.nome, dono: NPCS[L.npc]?.nome, fala: L.fala, rep: faixaRep(this.e.rep[L.povo] || 0).nome, itens: est.map(x => ({ ...this.ver(x, this.r.precoCompra(id, x)), eq: false, estoque: x.qtd })) }; }
  comprar(id, x) { return this.r.comprar(id, x.uid); } vender(uid, id) { return this.r.vender(uid, 1, id); }
  mat(m) { return Object.entries(m).map(([id, n]) => ({ id, nome: ITENS[id].nome, icone: iconeItem(ITENS[id]), tem: this.r.conta(id), precisa: n })); }
  receitas(onde) { return Object.values(RECEITAS).filter(r => (!r.exige || this.e.marcas[r.exige]) && (onde !== 'acampamento' || DE_ACAMPAMENTO.has(r.id))).map(r => { const d = ITENS[r.item], materiais = this.mat(r.mat), x = { uid: 'r_' + r.id, id: r.item, qtd: r.qtd, raridade: d.raridade, nivel: this.r.nivelForja(d), melhoria: 0, afixos: [] }; return { ...this.ver(x), rid: r.id, materiais, ouro: r.ouro, nivelMin: r.nivel, pode: !this.r.motivoForja(r.id), motivo: this.r.motivoForja(r.id) }; }); }
  forjar(rid) { return this.r.forjar(rid); }
  melhorias(onde) { return this.e.inv.filter(x => ['arma', 'roupa'].includes(ITENS[x.id].tipo) && (onde !== 'acampamento' || Object.keys(custoMelhoria(ITENS[x.id], x).mat).every(m => /^couro/.test(m)))).map(x => { const c = custoMelhoria(ITENS[x.id], x), k = this.r.custoForja(c.ouro), base = this.r.valorItem({ ...x, melhoria: 0 }), max = x.melhoria >= MELHORIA_MAX, materiais = max ? [] : this.mat(c.mat); return { ...this.ver(x), materiais, ouro: k, pode: !max && this.e.ouro >= k && materiais.every(m => m.tem >= m.precisa), antes: +(base * (1 + MELHORIA_PASSO * x.melhoria)).toFixed(1), depois: +(base * (1 + MELHORIA_PASSO * Math.min(MELHORIA_MAX, x.melhoria + 1))).toFixed(1) }; }); }
  melhorar(uid) { return this.r.melhorar(uid); }
  descoberto(id) { return this.e.lugares.includes(id); }
}
