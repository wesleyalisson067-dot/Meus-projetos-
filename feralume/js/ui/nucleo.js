// Base da interface: opções guardadas, utilidades de DOM, janela (Tela) com foco por teclado e controle.
import { icone } from './icones.js';
export { icone };
export const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const MAPA_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => MAPA_ESC[c]);
export const num = n => Math.round(n || 0).toLocaleString('pt-BR');
export function el(cls, html = '', pai, tag = 'div') { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; pai?.appendChild(e); return e; }
export const tocavel = () => OP.toque === 'sim' || (OP.toque !== 'nao' && (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window));
// ---- opções
export const PADRAO = { grafico: 'auto', sensibilidade: .5, sensToque: .5, inverterY: false, volume: .8, musica: .6, efeitos: .9, vozes: .9, legendas: true, legendaTam: 1, escala: 1, daltonismo: 'nenhum', vibracao: true, numerosDano: true, tremor: 1, assistencia: true, toque: 'auto', botoes: 1, opacidade: .85, bussola: true, dificuldade: 'aventura', teclas: {}, layout: {} };
const CH = 'feralume_opcoes';
export const OP = { ...PADRAO };
const ouvintes = new Set();
try { Object.assign(OP, JSON.parse(localStorage.getItem(CH) || '{}')); } catch { }
export const aoMudar = f => (ouvintes.add(f), () => ouvintes.delete(f));
export function mudar(k, v) {
  OP[k] = v;
  try { localStorage.setItem(CH, JSON.stringify(OP)); if (k === 'grafico') localStorage.setItem('feralume_q', v); } catch { } // 'auto' não é nível válido: qualidade.js detecta sozinho
  aplicar(); for (const f of ouvintes) f(k, v);
}
export function aplicar() {
  const w = innerWidth, h = innerHeight, D = document.documentElement; // 1rem = 10 px num celular de 844x390 e cresce devagar em telas maiores
  D.style.fontSize = (10 * Math.pow(Math.min(Math.max(w, h) / 760, Math.min(w, h) / 390), .55) * OP.escala).toFixed(3) + 'px';
  D.dataset.dalton = OP.daltonismo;
  D.style.setProperty('--btn', OP.botoes); D.style.setProperty('--opb', OP.opacidade); D.style.setProperty('--leg', OP.legendaTam);
  D.classList.toggle('toque', tocavel());
}
export function vibrar(p) { if (OP.vibracao) try { navigator.vibrate?.(p); } catch { } }
// cor por raridade; o número de losangos repete a informação para quem não distingue as cores
export const RARIDADES = { comum: ['Comum', '#a9a294', 1], incomum: ['Incomum', '#7fa07a', 2], raro: ['Raro', '#6f96bd', 3], epico: ['Épico', '#a583bd', 4], lendario: ['Lendário', '#d79a4a', 5] };
const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const raridade = r => RARIDADES[typeof r === 'number' ? Object.keys(RARIDADES)[cl(r, 0, 4)] : semAcento(r || 'comum')] || RARIDADES.comum;
export const gemas = r => { const [n, c, k] = raridade(r); return `<span class="gemas" style="color:${c}" title="${n}">${'<i></i>'.repeat(k)}</span>`; };
// ---- peças de interface
export const titulo = (t, sub = '') => `<div class="titulo"><span>${esc(t)}</span></div>${sub ? `<div class="subtitulo">${esc(sub)}</div>` : ''}`;
export const botao = (a, t, op = {}) => `<button class="bt ${op.cls || ''}" data-a="${a}" ${op.off ? 'aria-disabled="true"' : ''} ${op.foco ? 'data-foco' : ''}>${op.ic ? icone(op.ic) : ''}<span>${esc(t)}</span></button>`;
export const barra = (v, m, cls = '') => `<div class="barra ${cls}"><i style="transform:scaleX(${cl(v / (m || 1)).toFixed(3)})"></i></div>`;
export function faixa(id, rot, v, { min = 0, max = 1, passo = .01, neutro, pontas } = {}) { // controle deslizante; toque duplo no nome volta ao neutro
  const p = (v - min) / (max - min), z = neutro == null ? 0 : (neutro - min) / (max - min);
  return `<label class="faixa"><span class="fr">${esc(rot)}</span>${pontas ? `<em>${pontas[0]}</em>` : ''}<input type="range" aria-label="${esc(rot)}" data-i="${id}" min="${min}" max="${max}" step="${passo}" value="${v}" ${neutro == null ? '' : `data-n="${neutro}"`} style="--p:${(p * 100).toFixed(1)}%;--z:${z * 100}%">${pontas ? `<em>${pontas[1]}</em>` : ''}</label>`;
}
export const atualizarFaixa = i => i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100).toFixed(1) + '%');
export const escolha = (id, rot, v, op) => `<div class="escolha"><span class="fr">${esc(rot)}</span><div class="seg">${op.map(([k, t]) => `<button data-a="${id}:${k}" class="${String(k) === String(v) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div></div>`;
// ---- janela
let z = 10;
export class Tela {
  /* op: {cls, cena:bool (a cena 3D continua visível atrás), acoes:{nome(arg,el,ev)}, entrada(id,valor,el), aoFechar, voltar, semVoltar} */
  constructor(ui, nome, html, op = {}) {
    this.ui = ui; this.nome = nome; this.op = op; this.fim = new Promise(r => this._r = r);
    this.r = el(`tela t-${nome} ${op.cls || ''} ${op.cena ? 'cena' : ''}`, html, ui.raiz); this.r.style.zIndex = z++; this.r.setAttribute('role', 'dialog');
    this.r.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || !this.r.contains(b)) return;
      const [a, ...x] = b.dataset.a.split(':'), arg = x.join(':'); e.preventDefault();
      if (b.getAttribute('aria-disabled') === 'true') { ui.som('ui_negado'); vibrar(12); op.acoes?.negado?.(arg, b, e); return; }
      ui.som(a === 'fechar' ? 'ui_voltar' : 'ui_clique'); if (a === 'fechar') return this.voltar();
      op.acoes?.[a]?.(arg, b, e);
    });
    this.r.addEventListener('input', e => { const i = e.target; if (i.type === 'range') atualizarFaixa(i); if (i.dataset.i) op.entrada?.(i.dataset.i, i.type === 'range' ? +i.value : i.value, i); });
    let ult = 0, qual; // toque duplo no nome da faixa: volta ao neutro
    this.r.addEventListener('pointerup', e => {
      const f = e.target.closest('.faixa .fr'); if (!f) return; const t = performance.now();
      if (t - ult < 340 && qual === f) { const i = f.parentNode.querySelector('input'); if (i?.dataset.n != null) { i.value = i.dataset.n; i.dispatchEvent(new Event('input', { bubbles: true })); } }
      ult = t; qual = f;
    });
    ui.pilha.push(this); ui.mudouPilha(); requestAnimationFrame(() => this.r.classList.add('aberta'));
  }
  $(s) { return this.r.querySelector(s); }
  $$(s) { return [...this.r.querySelectorAll(s)]; }
  voltar() { if (this.op.voltar) return this.op.voltar(); if (!this.op.semVoltar) this.fechar(); }
  fechar(v) {
    if (this.fechada) return; this.fechada = true; const P = this.ui.pilha, i = P.indexOf(this); if (i >= 0) P.splice(i, 1);
    this.r.classList.remove('aberta'); this.r.classList.add('saindo'); setTimeout(() => this.r.remove(), 260);
    this.op.aoFechar?.(v); this.ui.mudouPilha(); this._r(v);
  }
}
// ---- foco por setas ou controle: escolhe o vizinho mais próximo na direção
const FOC = 'button:not([disabled]),input,[tabindex="0"]';
export function moverFoco(r, dx, dy) {
  const at = document.activeElement, L = [...r.querySelectorAll(FOC)].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden'); if (!L.length) return;
  if (at?.type === 'range' && dx && r.contains(at)) { at.value = +at.value + dx * (at.max - at.min) / 25; at.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (!r.contains(at) || !L.includes(at)) { (r.querySelector('[data-foco]') || L.find(e => e.classList.contains('bt')) || L[0]).focus(); return; }
  const c = e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [ax, ay] = c(at); let m = 1e9, n = null;
  for (const e of L) { if (e === at) continue; const [x, y] = c(e), u = (x - ax) * dx + (y - ay) * dy, v = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx); if (u < 4) continue; const d = u + v * 2.2; if (d < m) { m = d; n = e; } }
  if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
}
