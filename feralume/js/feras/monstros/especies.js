// Espécies de monstros (Feras B). ESPECIES[id] traz dados para jogo; a classe a instanciar é `classe`.
import { Monstro, carregar } from './monstro.js';
import './lagarto.js'; import './vorhaz.js';
export const ESPECIES = Monstro.DEF;
for (const [id, d] of Object.entries(ESPECIES)) { d.id = id; d.classe ||= Monstro; }
export function criar(id, op) { const d = ESPECIES[id]; if (!d) throw Error('monstro desconhecido: ' + id); return new d.classe(id, op); }
export { Monstro, carregar };
