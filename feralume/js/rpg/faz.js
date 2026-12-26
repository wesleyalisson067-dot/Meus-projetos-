// Atalhos para escrever missões e diálogos como dados. Só os arquivos de conteúdo usam.
import { xpMissao, ouroMissao } from './nucleo.js';
// ——— ações (o significado de cada uma está em ACOES, missoes.js)
export const spawnar = (tipo, lugar, qtd = 1, o) => ({ acao: 'spawnar', tipo, lugar, qtd, ...o });
export const porta = (id, aberta = true) => ({ acao: 'abrirPorta', porta: id, aberta });
export const cena = id => ({ acao: 'cena', cena: id });
export const fala = (quem, texto, o) => ({ acao: 'falar', quem, texto, ...o });
export const dica = id => ({ acao: 'dica', dica: id });
export const item = (id, qtd = 1) => ({ acao: 'darItem', item: id, qtd });
export const tira = (id, qtd = 1) => ({ acao: 'tirarItem', item: id, qtd });
export const poder = id => ({ acao: 'liberarPoder', poder: id });
export const marca = (chave, valor = true) => ({ acao: 'marca', chave, valor });
export const rep = (povo, valor) => ({ acao: 'reputacao', povo, valor });
export const clima = (tipo, seg = 20) => ({ acao: 'clima', tipo, seg });
export const hora = h => ({ acao: 'hora', hora: h });
export const segue = (npc, liga = true) => ({ acao: 'acompanhar', npc, liga });
export const npc = (id, lugar) => ({ acao: 'npc', npc: id, lugar });
export const some = id => ({ acao: 'sumir', alvo: id });
export const leva = lugar => ({ acao: 'levar', lugar });
export const musica = estado => ({ acao: 'musica', estado });
export const objeto = (id, lugar, texto, qtd = 1, o) => ({ acao: 'objeto', id, lugar, texto, qtd, ...o });
export const SALVA = { acao: 'salvar' };
// ——— objetivos
const O = (evento, alvo, lugar, qtd, texto, o) => ({ evento, alvo, lugar, qtd, texto, marcador: true, ...o });
export const vai = (lugar, texto, o) => O('chegou', lugar, lugar, 1, texto, o);
export const conversa = (quem, dialogo, texto, lugar, o) => O('falou', quem, lugar, 1, texto, { dialogo, ...o });
export const mata = (alvo, qtd, lugar, texto, o) => O('matou', alvo, lugar, qtd, texto, o);
export const pega = (alvo, qtd, lugar, texto, o) => O('pegou', alvo, lugar, qtd, texto, o);
export const mexe = (alvo, qtd, lugar, texto, o) => O('interagiu', alvo, lugar, qtd, texto, o);
export const liberta = (alvo, qtd, lugar, texto, o) => O('libertou', alvo, lugar, qtd, texto, o);
export const foge = (alvo, lugar, texto, o) => O('escapou', alvo, lugar, 1, texto, o);
export const torre = (alvo, texto) => O('sincronizou', alvo, alvo, 1, texto);
export const posto = (alvo, texto, o) => O('tomou', alvo, alvo, 1, texto, o);
export const doma = (alvo, lugar, texto, o) => O('domou', alvo, lugar, 1, texto, o);
export const aprende = (alvo, texto, o) => O('aprendeu', alvo, null, 1, texto, { marcador: false, ...o });
export const usa = (alvo, texto, o) => O('usou', alvo, null, 1, texto, { marcador: false, ...o });
export const forja = (alvo, texto, o) => O('forjou', alvo, null, 1, texto, { marcador: false, ...o });
export const etapa = (id, texto, objetivos, o) => ({ id, texto, objetivos: [].concat(objetivos), aoIniciar: [], aoConcluir: [], ...o });
export const premio = (nivel, peso, itens = {}, o) => ({ xp: xpMissao(nivel, peso), ouro: ouroMissao(nivel, peso), itens, ...o });
