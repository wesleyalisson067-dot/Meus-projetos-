// Ajuste dos controles de toque: arrastar para mudar de lugar, + e − para o tamanho. Guardado em OP.layout.
//  OP.layout = { nome: { x, y (rem, a partir do lugar de fábrica), k (escala) } }
import { OP, mudar, Tela, botao, cl } from './nucleo.js';
import { NOMES } from './controles.js';

const EXTRA = { alav: 'Analógico', contextos: 'Interagir' };
const pecas = C => [...Object.entries(C.b), ['alav', C.alav], ['contextos', C.ctx]];

export function aplicarLayout(C) {
  for (const [n, e] of pecas(C)) {
    const a = OP.layout?.[n];
    e.style.setProperty('--dx', (a?.x || 0) + 'rem'); e.style.setProperty('--dy', (a?.y || 0) + 'rem'); e.style.setProperty('--k', a?.k || 1);
  }
}

export function ajustar(ui) {
  const C = ui.controles, R = C.r, L = structuredClone(OP.layout || {}), antes = structuredClone(L), ctx = C.contextos;
  let sel = null, arr = null;
  const t = new Tela(ui, 'ajuste', `<div class="aj"><b></b><div class="linha">${botao('menor', '−')}${botao('maior', '+')}${botao('padrao', 'Padrão')}${botao('cancelar', 'Cancelar')}${botao('fechar', 'Pronto', { cls: 'ouro', foco: 1 })}</div><small>Arraste um botão para mudar de lugar. Toque nele e use − e + para o tamanho.</small></div>`, {
    cena: true,
    acoes: {
      menor: () => escala(-.1), maior: () => escala(.1),
      padrao: () => { for (const k in L) delete L[k]; poe(); },
      cancelar: () => { for (const k in L) delete L[k]; Object.assign(L, antes); t.fechar(); },
    },
    aoFechar: () => {
      poe(); R.classList.remove('editando'); sel?.[1].classList.remove('escolhido');
      for (const [ev, f] of OUVE) R.removeEventListener(ev, f, true);
      C.contexto(ctx, true);
    },
  });
  const nome = t.$('.aj b');
  const poe = () => { mudar('layout', structuredClone(L)); aplicarLayout(C); };
  const marca = p => { sel?.[1].classList.remove('escolhido'); sel = p; p?.[1].classList.add('escolhido'); nome.textContent = p ? `${EXTRA[p[0]] || NOMES[p[0]]} · ${Math.round((L[p[0]]?.k || 1) * 100)}%` : 'Ajustar controles'; };
  const escala = d => { if (!sel) return; const a = L[sel[0]] ||= { x: 0, y: 0, k: 1 }; a.k = Math.round(cl((a.k || 1) + d, .7, 1.6) * 10) / 10; poe(); marca(sel); };
  const desce = e => {
    const p = pecas(C).find(([, b]) => b.contains(e.target)); if (!p) return; e.preventDefault(); e.stopImmediatePropagation();
    marca(p); const q = p[1].getBoundingClientRect(), a = L[p[0]] ||= { x: 0, y: 0, k: 1 };
    arr = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: a.x, ay: a.y, cx: q.x + q.width / 2, cy: q.y + q.height / 2, a };
    try { R.setPointerCapture(e.pointerId); } catch { }
  };
  const move = e => {
    if (arr?.id !== e.pointerId) return; const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const dx = cl(e.clientX - arr.x, 24 - arr.cx, innerWidth - 24 - arr.cx), dy = cl(e.clientY - arr.y, 24 - arr.cy, innerHeight - 24 - arr.cy); // o centro nunca sai da tela
    arr.a.x = +(arr.ax + dx / rem).toFixed(2); arr.a.y = +(arr.ay + dy / rem).toFixed(2); previa();
  };
  const previa = () => { if (!sel) return; const a = L[sel[0]]; if (a) { sel[1].style.setProperty('--dx', a.x + 'rem'); sel[1].style.setProperty('--dy', a.y + 'rem'); } };
  const sobe = e => { if (arr?.id === e.pointerId) { arr = null; poe(); } };
  const OUVE = [['pointerdown', desce], ['pointermove', move], ['pointerup', sobe], ['pointercancel', sobe]];
  for (const [ev, f] of OUVE) R.addEventListener(ev, f, true);
  R.classList.add('editando'); C.contexto([{ acao: 'interagir', texto: 'Interagir', icone: 'interagir' }], true); marca(null);
  return t.fim;
}
