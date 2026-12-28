// Telas gerais: carregamento, menu, pausa, opções, créditos, morte, diálogo, escolha de função e transições.
import { OP, PADRAO, mudar, Tela, el, esc, icone, botao, titulo, faixa, escolha, tocavel, num } from './nucleo.js';
import { NOMES, TECLAS, textoTecla } from './controles.js';
const BASE = new URL('../../assets/ui/', import.meta.url).href;
export const ARTES = ['masmorra', 'ruinas', 'bosque', 'claustro', 'cela', 'cume'];
export const DICAS = [
  'Empurre o analógico até o fim para correr. Solte um pouco e o passo volta a ser silencioso.', 'O olho na borda mostra de que lado vem a suspeita. Quando ele enche, já viram você.', 'Aparar no último instante abre a guarda do inimigo. Contra-ataque antes que ele respire.',
  'Do alto de uma torre, o mapa se abre. E há sempre um monte de feno para quem confia no salto.', 'Nem todo povo escala. Procure rampas, contrapesos, correntes de ar e frestas.', 'Soldado sozinho esquece o que viu. Soldado perto do sino, não.', 'Feras feridas não aceitam comida. Espere, agache e chegue pelo vento contrário.',
  'Fogo teme água, água teme vento, vento teme raio. O rei só teme uma coisa.', 'Chuva apaga fogueira, esconde passo e molha corda de arco.', 'Roupa pesada segura flecha e faz barulho. Escolha o que vai ouvir primeiro.', 'Quem compartilha pão no Refúgio paga menos no mercado.', 'Bata, esquive, bata. Quem só bate acaba no chão.',
];
let iD = Math.random() * DICAS.length | 0, iA = 0;
// ---- carregamento
// emblema original: olho de fera dentro de um elo partido, sob três pontas de coroa
const EMBLEMA = `<svg class="emb" viewBox="0 0 120 120" aria-hidden="true"><circle class="giro2" cx="60" cy="64" r="46" stroke-dasharray="3 9"/><path d="M87 33a41 41 0 1 1-54 0"/><path class="c" d="M36 28l8-18 8 13 8-20 8 20 8-13 8 18z"/><path class="olho2" d="M26 64c18-24 50-24 68 0-18 24-50 24-68 0z"/><path class="c" d="M60 48c9 9 9 23 0 32-9-9-9-23 0-32z"/></svg>`;
export class Carregamento {
  constructor(ui) { this.ui = ui; }
  abrir({ arte, nome = '', sub = '' } = {}) {
    if (this.r) return this; const a = arte || ARTES[iA++ % ARTES.length];
    this.r = el('carrega', `<div class="arte" style="background-image:url(${BASE}arte_${a}.webp)"></div><div class="brasas">${'<i></i>'.repeat(10)}</div><div class="cz">${EMBLEMA}${nome ? titulo(nome, sub) : `<div class="marca">Feralume</div><div class="lema">A Queda do Rei Voraz</div>`}</div><div class="cr"><div class="dicx"><em>Sabia?</em><p class="dic"></p></div><div class="cl2"><small></small><b>0%</b></div><div class="barra ouro"><i></i></div></div>`, this.ui.raiz);
    this.p = this.r.querySelector('.barra i'); this.s = this.r.querySelector('small'); this.n = this.r.querySelector('.cl2 b'); this.d = this.r.querySelector('.dic'); this.k = 0; this.dica(); this.tm = setInterval(() => this.dica(), 6500); this.r.addEventListener('click', () => this.dica()); return this;
  }
  dica() { this.d.classList.remove('on'); setTimeout(() => { this.d.textContent = DICAS[iD++ % DICAS.length]; this.d.classList.add('on'); }, 260); }
  progresso(k, tx) { if (!this.r) this.abrir(); this.k = Math.max(this.k, k || 0); this.p.style.transform = `scaleX(${this.k.toFixed(3)})`; this.n.textContent = Math.round(this.k * 100) + '%'; if (tx) this.s.textContent = tx; }
  fechar() { if (!this.r) return Promise.resolve(); clearInterval(this.tm); const r = this.r; this.r = null; this.p.style.transform = 'scaleX(1)'; r.classList.add('saindo'); return new Promise(k => setTimeout(() => { r.remove(); k(); }, 900)); }
}
// ---- menu principal → 'continuar' | 'novo'
export function menu(ui, { salvo = ui.ponte.temSalvo(), resumo = ui.ponte.resumoSalvo(), arte = 'ruinas' } = {}) {
  const t = new Tela(ui, 'menu', `${arte ? `<div class="arte" style="background-image:url(${BASE}arte_${arte === true ? 'ruinas' : arte}.webp)"></div><div class="brasas">${'<i></i>'.repeat(10)}</div>` : ''}<div class="mm"><div class="marca">Feralume</div><div class="lema">A Queda do Rei Voraz</div><nav>${salvo ? botao('ir:continuar', 'Continuar', { cls: 'menu', foco: 1 }) + (resumo ? `<small class="resumo">${esc(resumo)}</small>` : '') : ''}${botao('novo', 'Novo jogo', { cls: 'menu', foco: !salvo })}${botao('opcoes', 'Opções', { cls: 'menu' })}${botao('creditos', 'Créditos', { cls: 'menu' })}</nav></div><small class="versao">Toque para tela cheia. Melhor com fones.</small>`, {
    cena: !arte, semVoltar: true, acoes: {
      ir: v => { ui.telaCheia(); t.fechar(v); }, opcoes: () => opcoes(ui), creditos: () => creditos(ui),
      novo: async () => { ui.telaCheia(); if (salvo && !await confirmar(ui, 'Começar de novo?', 'A jornada salva neste aparelho será substituída quando o novo jogo for salvo.', 'Começar')) return; t.fechar('novo'); },
    },
  }); return t.fim;
}
export function confirmar(ui, tt, tx, sim = 'Sim', nao = 'Voltar') { const t = new Tela(ui, 'confirma', `<div class="caixa">${titulo(tt)}<p>${esc(tx)}</p><div class="linha">${botao('fechar', nao)}${botao('sim', sim, { cls: 'ouro', foco: 1 })}</div></div>`, { cena: true, acoes: { sim: () => t.fechar(true) } }); return t.fim.then(v => !!v); }
// ---- pausa → 'retomar' | 'menu' | 'carregar'
export function pausa(ui) {
  const g = ui.ponte.resumoJogo(), b = (a, t, ic, o) => botao(a, t, { ic, cls: 'menu', ...o });
  const t = new Tela(ui, 'pausa', `<div class="lado">${titulo('Pausa')}<nav>${b('fechar', 'Continuar', 'espada', { foco: 1 })}${b('salvar', 'Salvar jornada', 'pergaminho')}${b('livro:inventario', 'Mochila', 'inventario')}${b('livro:habilidades', 'Habilidades', 'habilidades')}${b('livro:mapa', 'Mapa', 'mapa')}${b('livro:missoes', 'Diário', 'missoes')}${b('livro:bestiario', 'Bestiário', 'bestiario')}${b('opcoes', 'Opções', 'opcoes')}${b('sair', 'Sair para o menu', 'saida')}</nav></div><div class="fichap"><div class="nomep">${esc(g.nome)}</div><em>${esc(g.sub)}</em><dl>${g.linhas.map(([a, v]) => `<dt>${esc(a)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>`, {
    cena: true, acoes: {
      salvar: async (_, e) => { const ok = await ui.ponte.salvar(); e.querySelector('span').textContent = ok ? 'Jornada salva' : 'Não foi possível salvar'; ui.som(ok ? 'ui_salvar' : 'ui_negado'); setTimeout(() => e.isConnected && (e.querySelector('span').textContent = 'Salvar jornada'), 2200); },
      livro: a => { t.fechar('livro'); ui.livro(a); }, opcoes: () => opcoes(ui), sair: async () => { if (await confirmar(ui, 'Sair para o menu?', 'O que não foi salvo se perde.', 'Sair')) t.fechar('menu'); },
    },
  }); return t.fim.then(v => { v ||= 'retomar'; if (v === 'menu') ui.J.sairMenu?.(); return v; });
}
// ---- opções
const sn = [['true', 'Ligado'], ['false', 'Desligado']];
const ABAS = {
  imagem: ['Imagem', 'olhos', () => escolha('v:grafico', 'Qualidade', OP.grafico, [['auto', 'Automática'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]) + '<p class="nota">A qualidade nova vale depois de recarregar o jogo. Se o celular esquentar ou travar, use Baixa.</p>' + faixa('tremor', 'Tremor da câmera', OP.tremor) + escolha('v:daltonismo', 'Cores para daltonismo', OP.daltonismo, [['nenhum', 'Padrão'], ['protan', 'Protanopia'], ['deutan', 'Deuteranopia'], ['tritan', 'Tritanopia']])],
  controle: ['Controle', 'travar', () => (tocavel() ? botao('ajustar', 'Mover e redimensionar os botões', { cls: 'ouro' }) : '') + faixa('sensToque', 'Câmera no toque', OP.sensToque) + faixa('sensibilidade', 'Câmera no mouse e controle', OP.sensibilidade) + escolha('v:inverterY', 'Inverter câmera na vertical', OP.inverterY, sn) + escolha('v:assistencia', 'Ajuda de mira', OP.assistencia, sn) + escolha('v:vibracao', 'Vibração', OP.vibracao, sn) + escolha('v:toque', 'Botões na tela', OP.toque, [['auto', 'Automático'], ['sim', 'Sempre'], ['nao', 'Nunca']]) + faixa('botoes', 'Tamanho dos botões', OP.botoes, { min: .85, max: 1.25, neutro: 1 }) + faixa('opacidade', 'Opacidade dos botões', OP.opacidade, { min: .3, max: 1 })],
  teclas: ['Teclas', 'opcoes', ui => `<p class="nota">Escolha uma ação e aperte a tecla ou o botão do mouse. Esc cancela.</p><div class="teclas">${Object.keys(TECLAS).map(a => `<button data-a="tecla:${a}"><span>${esc(NOMES[a])}</span><kbd>${esc(textoTecla(ui.controles.teclas[a]))}</kbd></button>`).join('')}</div>${botao('teclasPadrao', 'Voltar às teclas de fábrica')}`],
  som: ['Som', 'som', () => faixa('volume', 'Volume geral', OP.volume) + faixa('musica', 'Música', OP.musica) + faixa('efeitos', 'Efeitos', OP.efeitos) + faixa('vozes', 'Vozes', OP.vozes)],
  tela: ['Interface', 'npc', () => faixa('escala', 'Tamanho da interface', OP.escala, { min: .85, max: 1.2, passo: .05, neutro: 1 }) + escolha('v:legendas', 'Legendas', OP.legendas, sn) + faixa('legendaTam', 'Tamanho da legenda', OP.legendaTam, { min: .8, max: 1.6, passo: .1, neutro: 1 }) + escolha('v:numerosDano', 'Números de dano', OP.numerosDano, sn) + escolha('v:bussola', 'Bússola', OP.bussola, sn)],
  jogo: ['Jogo', 'coroa', ui => { const d = ui.ponte.dificuldades(); return escolha('dif', 'Dificuldade', ui.ponte.dificuldade(), d.map(x => [x.id, x.nome])) + `<div class="difs">${d.map(x => `<p><b>${esc(x.nome)}.</b> ${esc(x.desc)}</p>`).join('')}</div>`; }],
};
export function opcoes(ui, aba = 'imagem') {
  let cap = null; const conteudo = () => ABAS[aba][2](ui), pint = () => { t.$('.op-c').innerHTML = conteudo(); t.$$('.op-a button').forEach(b => b.classList.toggle('on', b.dataset.a === 'aba:' + aba)); };
  const fim = () => { cap?.(); cap = null; }, abas = Object.keys(ABAS).filter(k => k !== 'teclas' || !tocavel());
  const t = new Tela(ui, 'opcoes', `<header><button class="bi" data-a="fechar" aria-label="Voltar">${icone('voltar')}</button>${titulo('Opções')}</header><div class="op"><nav class="op-a">${abas.map(k => `<button data-a="aba:${k}">${icone(ABAS[k][1])}<span>${ABAS[k][0]}</span></button>`).join('')}</nav><div class="op-c rolar"></div></div>`, {
    acoes: {
      aba: k => { fim(); aba = k; pint(); }, ajustar: () => ui.ajustarControles(), dif: (v, e) => { ui.ponte.dificuldade(v); marca(e); }, teclasPadrao: () => { mudar('teclas', {}); ui.controles.mapaTeclas(); ui.controles.rotulos(); pint(); },
      v: (x, e) => { const [k, v] = x.split(':'); mudar(k, v === 'true' ? true : v === 'false' ? false : v); marca(e); if (k === 'vibracao' && OP.vibracao) navigator.vibrate?.(40); },
      tecla: (a, e) => { fim(); const k = e.querySelector('kbd'); k.textContent = '...'; e.classList.add('ouvindo'); const f = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.type === 'keydown' && ev.code === 'Escape') { fim(); return pint(); } mudar('teclas', ui.controles.definirTecla(a, ev.type === 'keydown' ? ev.code : 'Mouse' + ev.button)); ui.controles.rotulos(); fim(); pint(); }; setTimeout(() => { addEventListener('keydown', f, true); addEventListener('mousedown', f, true); }, 60); cap = () => { removeEventListener('keydown', f, true); removeEventListener('mousedown', f, true); }; },
    }, entrada: (k, v) => { if (k in PADRAO) mudar(k, v); }, aoFechar: fim,
  }); const marca = e => { for (const b of e.parentNode.children) b.classList.toggle('on', b === e); }; pint(); return t.fim;
}
// ---- créditos (lê os arquivos creditos/*.md quando existem)
export function creditos(ui) {
  const t = new Tela(ui, 'creditos', `<header><button class="bi" data-a="fechar" aria-label="Voltar">${icone('voltar')}</button>${titulo('Créditos')}</header><div class="rolar cred"><div class="marca">Feralume</div><p>Um jogo feito com recursos livres. A quem criou e compartilhou cada um deles, obrigado.</p><div class="cl"></div></div>`);
  const areas = ['ui', 'gente', 'corpo', 'aparencia', 'rosto', 'roupas', 'povos', 'animacao', 'feras', 'feras_a', 'feras_b', 'terreno', 'flora', 'ceu', 'construcoes', 'construcoes_a', 'construcoes_b', 'fx', 'som', 'rpg'], B = new URL('../../creditos/', import.meta.url).href;
  (async () => { let l = ui.J.creditos; if (!l) { try { const r = await fetch(B + 'indice.json'); if (r.ok) l = await r.json(); } catch { } } for (const a of l || areas) { try { const r = await fetch(B + a + '.md'); if (!r.ok) continue; const s = await r.text(); if (t.fechada) return; el('', s.split('\n').map(x => x.trim()).filter(x => x && !/^\|?[\s|:-]+$/.test(x)).map(x => /^#/.test(x) ? titulo(x.replace(/^#+\s*/, '')) : `<p>${esc(x.replace(/^[-*]\s*/, '').replace(/^\||\|$/g, '').replace(/\|/g, ' · ').replace(/[*`]{1,2}/g, '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)'))}</p>`).join(''), t.$('.cl')); } catch { } } })(); return t.fim;
}
// ---- morte → 'voltar' | 'menu'
export function morte(ui, { causa = '', dica } = {}) {
  ui.som('morte'); const t = new Tela(ui, 'morte', `<div class="mt"><div class="gr">Você caiu</div>${causa ? `<em>${esc(causa)}</em>` : ''}<div class="fio"></div><p>${esc(dica || DICAS[iD++ % DICAS.length])}</p><div class="linha">${botao('ir:voltar', 'Levantar no último abrigo', { cls: 'ouro', foco: 1 })}${botao('ir:menu', 'Sair para o menu')}</div></div>`, { cena: true, semVoltar: true, acoes: { ir: v => t.fechar(v) } }); return t.fim;
}
// ---- diálogo em modo cinema. no = {quem, papel?, texto, opcoes?:[{texto, id?, marca?:'Elfo', off?, motivo?, sai?}]} → devolve id (ou índice) da opção; sem opções, null ao avançar.
//      Chame de novo com o próximo nó sem fechar: a tela é reaproveitada. dialogo(null) encerra.
export function dialogo(ui, no) {
  let t = ui._dlg; if (!no) { t?.fechar(null); ui._dlg = null; return Promise.resolve(null); }
  if (!t || t.fechada) { t = ui._dlg = new Tela(ui, 'dialogo', `<div class="cb a"></div><div class="cb b"></div><div class="dl"><div class="falas"><div class="quem"></div><p></p><i class="seg">${icone('seta')}</i></div><div class="ops"></div></div>`, { cena: true, voltar: () => t._voltar?.(), acoes: { op: i => t._op?.(+i), negado: (_, e) => { const m = e.querySelector('small'); if (m) { m.classList.remove('treme'); void m.offsetWidth; m.classList.add('treme'); } } } }); t.r.addEventListener('click', e => { if (!e.target.closest('[data-a]')) t._av?.(); }); }
  return new Promise(ok => {
    const P = t.$('.dl p'), O = t.$('.ops'), F = t.$('.falas'), tx = no.texto || '', op = no.opcoes || [], fim = v => { clearInterval(tm); t._av = t._op = t._voltar = null; O.innerHTML = ''; ok(v); };
    t.$('.quem').innerHTML = no.quem ? `<span>${esc(no.quem)}</span>${no.papel ? `<em>${esc(no.papel)}</em>` : ''}` : ''; F.classList.remove('fim'); O.innerHTML = ''; O.className = 'ops';
    P.innerHTML = `<span></span><span class="fut"></span>`; const [A, B] = P.children; let i = 0; const poe = () => { A.textContent = tx.slice(0, i); B.textContent = tx.slice(i); }; poe(); // o texto por vir ocupa espaço (invisível), assim a linha não salta
    const pronto = () => { i = tx.length; poe(); clearInterval(tm); if (op.length) { O.innerHTML = op.map((o, k) => `<button data-a="op:${k}" ${o.off ? 'aria-disabled="true"' : ''} class="${o.sai ? 'sai' : ''}"><i>${k + 1}</i><span>${o.marca ? `<b>${esc(o.marca)}</b> ` : ''}${esc(o.texto)}${o.off && o.motivo ? `<small>${esc(o.motivo)}</small>` : ''}</span></button>`).join(''); requestAnimationFrame(() => O.classList.add('on')); if (ui.controles.modo !== 'toque') O.querySelector('button')?.focus(); } else F.classList.add('fim'); };
    const tm = setInterval(() => { i += 2; if (i >= tx.length) pronto(); else poe(); }, 34); t._av = () => i < tx.length ? pronto() : !op.length && fim(null); t._op = k => op[k] && !op[k].off && fim(op[k].id ?? k); t._voltar = () => { if (i < tx.length) return pronto(); const s = op.findIndex(o => o.sai && !o.off); if (s >= 0) t._op(s); else if (!op.length) fim(null); };
  });
}
// ---- escolha de função (classe) → id
export function classe(ui) {
  const C = ui.ponte.D.CLASSES || {}, ids = Object.keys(C); let s = ids[0]; const ST = { forca: 'Força', destreza: 'Destreza', vigor: 'Vigor', espirito: 'Espírito', instinto: 'Instinto' };
  const ficha = () => { const c = C[s], p = ui.ponte.D.PODERES?.[c.poder]; return `${titulo(c.nome)}<p class="desc">${esc(c.desc)}</p><div class="at5">${Object.entries(ST).map(([k, n]) => { const v = c.atributos?.[k] || 0; return `<div><span>${n}</span><i>${'<u class="on"></u>'.repeat(v)}${'<u></u>'.repeat(5 - v)}</i></div>`; }).join('')}</div>${c.passiva ? `<div class="hab">${icone(s)}<div><b>${esc(c.passiva.nome)}</b><span>${esc(c.passiva.desc)}</span></div></div>` : ''}${p ? `<div class="hab">${icone(c.poder)}<div><b>${esc(p.nome)}</b><em>primeiro poder</em><span>${esc(p.desc)}</span></div></div>` : ''}<p class="ramos">${Object.values(c.ramos || {}).map(esc).join('<i></i>')}</p>`; };
  const t = new Tela(ui, 'classe', `<header>${titulo('Qual é a sua função?', 'Muda a árvore de habilidades e o primeiro poder. Dá para usar qualquer arma.')}</header><div class="cg"><div class="cgr">${ids.map(k => `<button data-a="c:${k}" class="${k === s ? 'on' : ''}">${icone(k)}<span>${esc(C[k].nome)}</span></button>`).join('')}</div><div class="ficha rolar">${ficha()}</div></div><footer>${botao('ok', 'Seguir este caminho', { cls: 'ouro', foco: 1 })}</footer>`, { semVoltar: true, acoes: { c: (k, e) => { s = k; t.$$('.cgr button').forEach(b => b.classList.toggle('on', b === e)); const f = t.$('.ficha'); f.innerHTML = ficha(); f.scrollTop = 0; }, ok: () => t.fechar(s) } }); return t.fim;
}
// ---- transição para preto com texto opcional
export async function transicao(ui, fn, { texto = '', sub = '', seg = .6 } = {}) {
  const e = el('preto', texto ? titulo(texto, sub) : '', ui.raiz); e.style.transitionDuration = seg + 's'; void e.offsetWidth; e.classList.add('on'); await new Promise(k => setTimeout(k, seg * 1e3 + (texto ? 900 : 30))); let v; try { v = await fn?.(); } finally { if (texto) await new Promise(k => setTimeout(k, 900)); e.classList.remove('on'); setTimeout(() => e.remove(), seg * 1e3 + 60); } return v;
}
void num;
