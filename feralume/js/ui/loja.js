// Loja (comprar e vender) e forja (criar e melhorar).
import { Tela, esc, icone, botao, titulo, num, gemas } from './nucleo.js';
import { celula, fichaItem } from './livro.js';
const mats = (l, ouro, tem) => `<ul class="mats">${l.map(m => `<li class="${m.tem >= m.precisa ? '' : 'falta'}">${icone(m.icone)}<span>${esc(m.nome)}</span><b>${m.tem}/${m.precisa}</b></li>`).join('')}${ouro ? `<li class="${tem >= ouro ? '' : 'falta'}">${icone('moeda')}<span>Ouro</span><b>${num(ouro)}</b></li>` : ''}</ul>`;
function base(ui, nome, tt, sub, modos, def) { // tela de duas colunas com lista e ficha
  let modo = modos[0][0], sel = null; const P = ui.ponte, t = new Tela(ui, nome, `<header><button class="bi" data-a="fechar" aria-label="Voltar">${icone('voltar')}</button>${titulo(tt, sub)}<div class="ouro-n">${icone('moeda')}<b></b></div></header><div class="lv lv-loja"><div class="mochila"><div class="subs">${modos.map(([k, n]) => `<button data-a="modo:${k}">${n}</button>`).join('')}</div><div class="rolar lx2"></div></div><aside class="det rolar larga"></aside></div>`, { acoes: {
    modo: m => { modo = m; sel = null; pinta(); }, item: u => { sel = u; pinta(); }, faz: () => { const x = def[modo].lista(P).find(k => String(k.uid) === sel), r = def[modo].faz(P, x); ui.som(r === false || r?.erro ? 'ui_negado' : def[modo].som); if (r?.erro) ui.aviso(r.erro); pinta(); } }, aba: () => { const i = modos.findIndex(m => m[0] === modo); modo = modos[(i + 1) % modos.length][0]; sel = null; pinta(); } });
  const pinta = () => { const d = def[modo], L = d.lista(P), ouro = P.jogador()?.ouro || 0; if (!L.some(x => String(x.uid) === sel)) sel = L[0] && String(L[0].uid); t.$('.ouro-n b').textContent = num(ouro); t.$$('.subs button').forEach(b => b.classList.toggle('on', b.dataset.a === 'modo:' + modo)); const lx = t.$('.lx2'), y = lx.scrollTop; lx.innerHTML = L.map(x => `<div class="li ${String(x.uid) === sel ? 'on' : ''}" data-a="item:${x.uid}" role="button" tabindex="0">${celula(x)}<div><b>${esc(x.nome)}</b><span>${gemas(x.raridade)}</span></div>${d.lado(x, ouro)}</div>`).join('') || '<p class="nota">Nada por aqui.</p>'; lx.scrollTop = y; const x = L.find(k => String(k.uid) === sel); t.$('.det').innerHTML = x ? d.ficha(x, ouro, P) : ''; };
  pinta(); return t.fim;
}
const preco = (v, ok = true) => `<span class="preco ${ok ? '' : 'falta'}">${num(v)}${icone('moeda')}</span>`;
export function loja(ui, id) {
  const l = ui.ponte.loja(id) || { nome: 'Mercado', itens: [] }, venda = x => Math.max(1, Math.round((x.venda ?? (x.preco || 20) * .4)));
  return base(ui, 'loja', l.nome, l.dono ? `${l.dono}: ${l.fala || ''}` : '', [['comprar', 'Comprar'], ['vender', 'Vender']], {
    comprar: { som: 'moedas', lista: P => (P.loja(id) || l).itens, lado: (x, o) => preco(x.preco, o >= x.preco), faz: (P, x) => P.comprar(id, x), ficha: (x, o, P) => fichaItem(x, x.slot ? P.previaDef?.(x) : null) + `<div class="linha2">${botao('faz', `Comprar por ${num(x.preco)}`, { cls: 'ouro', off: o < x.preco })}</div>${o < x.preco ? `<p class="nota">Faltam ${num(x.preco - o)} de ouro.</p>` : ''}` },
    vender: { som: 'moedas', lista: P => P.mochila().filter(x => !x.eq && x.tipo !== 'missao'), lado: x => (x.qtd > 1 ? '' : '') + preco(venda(x)), faz: (P, x) => P.vender(x.uid, id), ficha: x => fichaItem(x) + `<div class="linha2">${botao('faz', `Vender por ${num(venda(x))}`, { cls: 'ouro' })}</div>` },
  });
}
export function forja(ui, onde) {
  const camp = onde === 'acampamento';
  return base(ui, 'forja', camp ? 'Acampamento' : 'Forja', camp ? 'Cozinhar, curtir e remendar. Armas pedem uma forja.' : '', [['melhorar', 'Melhorar'], ['criar', 'Criar']], {
    melhorar: { som: 'forja', lista: P => P.melhorias(onde), lado: x => `<span class="preco">+${x.melhoria || 0}</span>`, faz: (P, x) => P.melhorar(x.uid), ficha: (x, o) => fichaItem(x) + `<table class="cmp"><tr><td>${x.tipo === 'arma' ? 'Dano' : 'Armadura'}</td><td>${x.antes.toLocaleString('pt-BR')}</td><td>${icone('seta')}</td><td class="sobe">${x.depois.toLocaleString('pt-BR')} <i></i></td></tr></table><h4>Precisa de</h4>${mats(x.materiais, x.ouro, o)}<div class="linha2">${botao('faz', `Melhorar para +${(x.melhoria || 0) + 1}`, { cls: 'ouro', off: !x.pode })}</div>` },
    criar: { som: 'forja', lista: P => P.receitas(onde), lado: x => x.pode ? `<span class="preco">Pronto</span>` : `<span class="preco falta">Falta material</span>`, faz: (P, x) => P.forjar(x.rid ?? x.id), ficha: (x, o) => fichaItem(x) + `<h4>Precisa de</h4>${mats(x.materiais, x.ouro, o)}<div class="linha2">${botao('faz', 'Forjar', { cls: 'ouro', off: !x.pode })}</div>` },
  });
}
