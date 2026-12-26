// O que a interface sabe de cada povo: adaptação dos botões, etiquetas de movimento e opções de reserva do criador.
// Os textos de cultura, vantagens e habilidade vêm de js/rpg (POVOS_JOGO, HABILIDADES) e as opções do corpo de js/gente/povos.js (POVOS[id].opcoes).
// [ícone, nome] de cada verbo. O nome aparece nas opções de teclas e nos leitores de tela.
const BASE = { pular: ['pular', 'Pular e subir'], agachar: ['agachar', 'Agachar'], correr: ['correr', 'Correr'], dom: ['forca', 'Dom do povo'], monta: true, andar: 'a pé' };
const A = {
  humano: { dom: ['coroa', 'Teimosia'] }, elfo: { dom: ['erva', 'Instante da Folha'] }, anao: { dom: ['forja', 'Pé de Bigorna'] },
  satiro: { pular: ['salto_sat', 'Salto de rocha'], dom: ['patas', 'Coice de Bode'] },
  centauro: { pular: ['galope', 'Salto longo'], agachar: ['montar', 'Passo quieto'], correr: ['galope', 'Galopar'], dom: ['investida', 'Carga de Cascos'], monta: false },
  harpia: { pular: ['voar', 'Bater asas e planar'], agachar: ['agachar', 'Encolher as asas'], dom: ['corvos', 'Mergulho'], monta: false },
  naga: { pular: ['deslizar', 'Erguer o corpo'], agachar: ['deslizar', 'Rastejar rente'], correr: ['deslizar', 'Deslizar depressa'], dom: ['naga', 'Bote'], monta: false },
  leonino: { correr: ['patas', 'Correr em quatro patas'], dom: ['grito', 'Rugido de Oru'] },
  lupino: { correr: ['patas', 'Correr em quatro patas'], dom: ['uivo', 'Faro de Sangue'], monta: false },
  minotauro: { dom: ['investida', 'Investida'], monta: false }, chacal: { dom: ['chacal', 'Balança de Anhur'] }, demonio: { dom: ['fogo', 'Pacto de Brasa'] },
  banshee: { pular: ['voar', 'Pular e flutuar'], dom: ['banshee', 'Lamento'] }, celestial: { dom: ['luz', 'Clarão'] },
};
// dados: opcional, POVOS_JOGO[id] (travessia manda sobre a tabela acima)
export function adaptacao(id, dados) {
  const a = { ...BASE, ...A[id] }, t = dados?.travessia; if (t) { a.monta = t.montaria !== false; a.escala = t.escala !== false; }
  if (a.pular[0] === 'salto_sat') a.pular = ['pular', a.pular[1]]; return a;
}
// etiquetas de "como atravessa o mundo": [ícone, texto, bom?]
export function etiquetas(t = {}) {
  const e = []; const p = (c, ic, tx, b = true) => c && e.push([ic, tx, b]);
  p(t.galopa, 'galope', 'Galopa como cavalo de guerra'); p(t.plana, 'voar', `Plana e bate asas${t.batidas ? ` ${t.batidas} vezes` : ''}`); p(t.quatroPatas, 'patas', 'Corre em quatro patas'); p(t.enrosca, 'deslizar', 'Desliza, enrosca e passa em frestas'); p(t.quebraPortao, 'investida', 'Arromba portão e muro rachado');
  p(t.rocha, 'escalar', 'Agarra em rocha lisa'); p(t.andaBrasa, 'fogo', 'Anda sobre brasa'); p(t.quedaLeve, 'voar', 'Cai devagar'); p(t.saltoLonge, 'pular', `Salta ${String(t.saltoLonge).replace('.', ',')} m de distância`); p(t.escala !== false, 'escalar', 'Escala paredes e telhados');
  p(t.salto >= 1.2 && !t.saltoLonge, 'pular', 'Salta alto'); p(t.nada >= 1.5, 'nadar', 'Nada como peixe'); p(t.corrida >= 1.05 && !t.galopa, 'correr', 'Mais veloz que um humano');
  p(t.escala === false, 'escalar', 'Não escala: usa rampas e outros caminhos', false); p(t.montaria === false, 'montar', 'Não usa montaria', false); p(t.nada < .8, 'nadar', 'Nada mal', false); return e;
}
export const ORDEM = ['humano', 'elfo', 'anao', 'minotauro', 'lupino', 'centauro', 'satiro', 'leonino', 'chacal', 'naga', 'harpia', 'demonio', 'banshee', 'celestial'];
// reserva: usada só se POVOS[id].opcoes ainda não existir. Formato aceito: {chave:{nome, tipo:'lista'|'faixa'|'cor'|'liga', itens:[[id,nome]|{id,nome,cor}], min,max, padrao}}
const L = (nome, ...i) => ({ nome, tipo: 'lista', itens: i.map((x, k) => [k, x]), padrao: 0 }), F = (nome, padrao = .5, min = 0, max = 1) => ({ nome, tipo: 'faixa', min, max, padrao }), C = (nome, ...c) => ({ nome, tipo: 'cor', itens: c, padrao: c[0] });
const PELO = ['#2b211b', '#4a3323', '#6b4a2f', '#8d6a45', '#b08a5c', '#7d7a75', '#c9c1b2', '#171516'], ESC = ['#6f6a3c', '#4d5a35', '#2f4a47', '#8a6b3a', '#5a2f26', '#24282c'];
export const OPCOES_RESERVA = {
  humano: {}, elfo: { orelha: F('Comprimento da orelha', .6) }, anao: { trancas: L('Tranças da barba', 'Solta', 'Uma trança', 'Duas tranças', 'Argolas de bronze') },
  minotauro: { chifre: L('Forma do chifre', 'Lira', 'Curto e grosso', 'Longo e aberto', 'Quebrado', 'Voltado para a frente'), chifreTam: F('Tamanho do chifre'), chifreCor: C('Cor do chifre', '#d8c7a0', '#8c7a5c', '#3a3029', '#1d1a18'), pelo: C('Cor do pelo', ...PELO), argola: L('Argola no focinho', 'Nenhuma', 'Ferro', 'Bronze', 'Osso'), topete: F('Topete') },
  lupino: { pelo: C('Cor do pelo', ...PELO), pelo2: C('Cor do peito', '#c9c1b2', '#8d8375', '#b08a5c', '#3b332c'), volume: F('Volume do pelo'), orelha: L('Orelhas', 'Inteiras', 'Esquerda rasgada', 'Direita cortada', 'Brincos'), focinho: F('Comprimento do focinho') },
  centauro: { pelagem: L('Pelagem', 'Lisa', 'Malhada', 'Tordilha', 'Meias brancas'), pelo: C('Cor da pelagem', ...PELO), crina: C('Cor da cauda', ...PELO), porte: F('Porte do cavalo') },
  satiro: { chifre: L('Forma do chifre', 'Carneiro', 'Bode', 'Curto', 'Um quebrado'), chifreTam: F('Tamanho do chifre'), pelo: C('Cor do pelo', ...PELO), orelha: F('Orelhas') },
  leonino: { juba: L('Juba', 'Cheia', 'Curta', 'Trançada', 'Sem juba'), jubaCor: C('Cor da juba', '#5a3417', '#8a4f1f', '#b5782f', '#2a1c14', '#d9b98a'), pelo: C('Cor do pelo', '#b98a54', '#8f6437', '#d8bd8e', '#5b4129', '#e8e0d0'), rajado: F('Rajado', 0) },
  chacal: { pelo: C('Cor do pelo', '#1b1a1c', '#3a332c', '#7a6243', '#b39564', '#e2d8c4'), orelha: F('Tamanho das orelhas'), ouro: L('Adorno', 'Nenhum', 'Argolas de ouro', 'Kohl nos olhos', 'Faixa de linho') },
  naga: { escama: C('Cor das escamas', ...ESC), ventre: C('Cor do ventre', '#cdb98a', '#a99a70', '#d8cdb4', '#7f8a6a'), padrao: L('Desenho da cauda', 'Liso', 'Losangos', 'Anéis', 'Manchas'), cauda: F('Comprimento da cauda'), capelo: L('Capelo', 'Nenhum', 'Discreto', 'Aberto') },
  harpia: { asa: L('Desenho da asa', 'Águia', 'Corvo', 'Coruja', 'Falcão'), pena: C('Cor das penas', '#1a191c', '#4a3423', '#7b5b3b', '#8f8a82', '#d9d0c0'), pena2: C('Cor das pontas', '#0f0f11', '#2b211b', '#b08a5c', '#e6dfd0'), envergadura: F('Envergadura') },
  demonio: { chifre: L('Forma do chifre', 'Curvo', 'Reto', 'Duplo', 'Coroa', 'Serrado'), chifreTam: F('Tamanho do chifre'), brasa: C('Cor da brasa', '#ff7a35', '#d9342b', '#e8b04a', '#8a5bd0'), cauda: L('Cauda', 'Com ponta', 'Lisa', 'Sem cauda') },
  banshee: { veu: F('Transparência'), brilho: C('Cor do brilho', '#9fc4d8', '#b7a6e0', '#a8d8c0', '#d8d8d8'), cabeloFlutua: F('Cabelo flutuante', .7) },
  celestial: { marca: L('Marcas de luz', 'Fissuras', 'Sardas', 'Linhas na testa', 'Mãos'), brilho: C('Cor da luz', '#ffe6a3', '#fff6df', '#cfe4ff'), forca: F('Força da luz', .4) },
};
// povos com cabeça de bicho não usam rostos prontos nem os controles finos do rosto humano
export const CABECA_BICHO = new Set(['minotauro', 'lupino', 'leonino', 'chacal']);
export function normalizarOpcoes(o) { // aceita {chave:[...]}, {chave:{itens|opcoes|valores|lista}}, {chave:'cor'}, {chave:[min,max]}
  const r = {}; for (const k in o || {}) {
    let v = o[k]; const nome = v?.nome || v?.rotulo || k.replace(/([A-Z0-9])/g, ' $1').replace(/^./, c => c.toUpperCase()).replace(/_/g, ' ');
    if (Array.isArray(v)) v = v.length === 2 && v.every(n => typeof n === 'number') ? { tipo: 'faixa', min: v[0], max: v[1] } : { itens: v };
    if (typeof v !== 'object' || !v) continue; let it = v.itens || v.opcoes || v.valores || v.lista || v.cores; if (it && !Array.isArray(it)) it = Object.entries(it).map(([a, b]) => typeof b === 'object' ? { id: a, ...b } : [a, b]);
    const cor = v.tipo === 'cor' || (it && it.every(x => /^#/.test(typeof x === 'string' ? x : x?.cor || ''))), tipo = v.tipo === 'liga' || typeof v.padrao === 'boolean' ? 'liga' : cor ? 'cor' : it ? 'lista' : 'faixa';
    r[k] = { nome, tipo, min: v.min ?? 0, max: v.max ?? 1, padrao: v.padrao ?? v.valor, itens: it?.map((x, i) => Array.isArray(x) ? { id: x[0], nome: String(x[1]) } : typeof x === 'object' ? { id: x.id ?? x.cor ?? i, nome: x.nome || x.id, cor: x.cor } : { id: x, nome: String(x).replace(/_/g, ' '), cor: cor ? x : undefined }) };
    if (r[k].padrao === undefined) r[k].padrao = tipo === 'faixa' ? (r[k].min + r[k].max) / 2 : tipo === 'liga' ? false : r[k].itens[0].id;
  } return r;
}
