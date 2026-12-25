// Preferências do jogador, guardadas no navegador.
const KEY = 'cobogo.settings';
const DEFAULTS = { name: '', sens: 1, adsSens: 0.7, fov: 75, volume: 0.7, quality: 'auto', autoSprint: false, invertY: false, diff: 'normal', server: '' };
export const settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* sem armazenamento: usa o padrão */ }
export function save(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* idem */ }
}
