// VISUAIS — ponte entre os ids do RPG e os ids de arte. ESTE É O ARQUIVO PARA O LÍDER AJUSTAR.
// ITENS[id].visual / INIMIGOS[id].fera trazem ids "de dados". Se js/gente/roupas.js ou js/feras/*.js usarem outro nome,
// escreva a troca aqui e nada mais precisa mudar:   visualRoupa('mateiro_torso') -> 'gibao_couro_verde'
// No arranque, chame conferirVisuais({ROUPAS, ARMAS, ESPECIES}) : devolve a lista do que ainda não tem arte.
export const ROUPA_ARTE = {
  // 'mateiro_torso': 'id_em_ROUPAS',
};
export const ARMA_ARTE = {
  // 'espada_soldado': 'id_em_ARMAS',
};
export const FERA_ARTE = {
  // 'lobo_gigante': 'id_em_ESPECIES',
};
export const visualRoupa = id => ROUPA_ARTE[id] ?? id;
export const visualArma = id => ARMA_ARTE[id] ?? id;
export const visualFera = id => FERA_ARTE[id] ?? id;
export function conferirVisuais({ ITENS, ESPECIES_RPG, ROUPAS, ARMAS, ESPECIES }) {
  const falta = { roupas: [], armas: [], feras: [] };
  for (const [id, i] of Object.entries(ITENS || {})) {
    if (i.tipo === 'roupa' && i.slot !== 'amuleto' && ROUPAS && !ROUPAS[visualRoupa(i.visual)]) falta.roupas.push(i.visual);
    if (i.tipo === 'arma' && ARMAS && !ARMAS[visualArma(i.visual)]) falta.armas.push(i.visual);
  }
  if (ESPECIES) for (const id of ESPECIES_RPG || []) if (!ESPECIES[visualFera(id)]) falta.feras.push(id);
  return falta;
}
