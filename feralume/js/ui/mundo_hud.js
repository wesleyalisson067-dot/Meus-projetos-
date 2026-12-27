// HUD ligado ao mundo: botão de interagir com texto, nome flutuante sobre gente e portas, minimapa, avisos de missão e de caça.
// Só LÊ o que já existe em J (historia, construcoes, inimigos, feras, regras, terreno). Nada aqui muda o jogo.
// Outras áreas podem acrescentar interações: J.interacoes = [() => ({ texto, icone, nome, x, y, z }) | null]
//   (o toque no botão chama controles 'interagir', que cai em jogador.aoInteragir).
import { NPCS } from '../rpg/personagens.js';
import { ITENS } from '../rpg/itens.js';
import { PODERES } from '../rpg/classes.js';
import { xpPara } from '../rpg/nucleo.js';
import { LUGARES, ESTRADAS, lugar } from '../mapa.js';
import { el, esc, icone } from './nucleo.js';
import { iconeItem } from './ponte.js';

const FUNDO = 2500; // x acima disto é a masmorra (sem relevo)
const COR_SOLO = { grama: [88, 116, 58], terra: [150, 120, 78], pedra: [128, 124, 116], neve: [220, 228, 234], areia: [204, 174, 110], lama: [84, 78, 56], cinza: [82, 72, 68], agua: [56, 112, 138] };
export const CACA = /carne|couro|pele|osso|presa|garra|pena|escama|chifre/;
const ESTR = ESTRADAS.map(e => e.map(lugar).filter(Boolean));
const perto = (P, x, y, z, r) => Math.abs(y - P.y) < 2.5 && Math.hypot(x - P.x, z - P.z) < r;

export class MundoHud {
  constructor(ui) {
    this.ui = ui; this.J = ui.J; const h = ui._hud, r = h.r;
    this.mini = el('mini', `<canvas width="240" height="240"></canvas><b></b>`, r, 'button'); this.mini.dataset.h = 'mapa'; this.mini.setAttribute('aria-label', 'Abrir o mapa');
    this.cv = this.mini.firstChild; this.g = this.cv.getContext('2d'); this.onde = this.mini.lastChild;
    this.rot = el('rotulo', '<b></b><span></span>', h.e.nums); this.nomes = new Map();
    this.selo = el('selo', '', r); this.fila = [];
    this.lad = document.createElement('canvas'); this.lad.width = this.lad.height = 160; this.prox = document.createElement('canvas'); this.prox.width = this.prox.height = 160;
    this.tc = null; this.obra = null; this.tm = 0; this.tn = 0; this.alvoAtual = null;
  }
  // ---- eventos das regras (chamar depois que J.regras existir)
  ouvir() {
    const R = this.J.regras; if (!R?.em || this.ouvindo === R) return; this.ouvindo = R;
    R.em('missao', d => this.anunciar(d.estado === 'feita'
      ? { tipo: 'feita', sobre: 'Missão concluída', titulo: d.nome, icone: 'certo', premio: this.premio(d.recompensa || {}), som: 'nivel' }
      : { tipo: 'nova', sobre: d.tipo === 'principal' ? 'Nova missão da história' : d.tipo === 'contrato' ? 'Novo contrato de caça' : 'Nova missão', titulo: d.nome, icone: 'missao', som: 'ui_confirmar' }));
    R.em('objetivo', d => {
      if (!d.texto) return;
      if (d.nova) return this.aviso({ titulo: 'Novo objetivo', texto: d.texto, icone: 'destino', seg: 5 });
      this.aviso({ titulo: d.feito ? 'Objetivo cumprido' : d.texto, texto: d.feito ? d.texto : `${d.qtd} de ${d.total}`, icone: d.feito ? 'certo' : 'destino', cor: d.feito ? '#9db183' : '', seg: 4 });
    });
    R.em('nivel', d => this.anunciar({ tipo: 'nova', sobre: 'Você ficou mais forte', titulo: `Nível ${d.nivel}`, icone: 'coroa' }));
    R.em('descobriu', d => { const l = lugar(d.lugar); if (l) this.anunciar({ tipo: 'lugar', sobre: 'Lugar descoberto', titulo: l.nome, icone: 'mapa' }); });
    R.em('item', d => {
      if (!this.ui._jogando) return; const I = ITENS[d.id]; if (!I) return; const ic = iconeItem(I), caca = CACA.test(d.id);
      this.aviso({ titulo: `+${d.qtd} ${I.nome}`, texto: caca ? `Guardado na mochila (${R.conta(d.id)})` : 'Na mochila', icone: ic, cor: ic === 'carne' ? '#e4705f' : ic === 'couro' ? '#d59a62' : '', seg: 3.6 });
    });
    R.em('saque', d => { if (d.ouro) this.aviso({ titulo: `+${d.ouro} de ouro`, icone: 'moeda', seg: 3 }); });
  }
  premio(R) { const t = []; if (R.xp) t.push(['pergaminho', `${R.xp} XP`]); if (R.ouro) t.push(['moeda', `${R.ouro} de ouro`]); for (const [i, n] of Object.entries(R.itens || {})) if (ITENS[i]) t.push([iconeItem(ITENS[i]), `${ITENS[i].nome}${n > 1 ? ' ×' + n : ''}`]); if (R.poder) t.push(['luz', PODERES[R.poder]?.nome || 'Novo poder']); return t; }
  aviso(a) { if (this.ui._jogando) this.ui.aviso(a); else (this._av ||= []).push(a); }
  anunciar(a) { this.fila.push(a); if (this.fila.length > 5) this.fila.splice(1, 1); }
  proximoSelo() {
    const a = this.fila[0], s = this.selo; if (!a) return;
    s.className = 'selo ' + a.tipo; s.innerHTML = `<div class="si">${icone(a.icone)}</div><em>${esc(a.sobre)}</em><h2>${esc(a.titulo)}</h2>${a.premio?.length ? `<div class="pr">${a.premio.map(([i, t]) => `<span>${icone(i)}${esc(t)}</span>`).join('')}</div>` : ''}`;
    void s.offsetWidth; s.classList.add('on'); this._st = 4.2; if (a.som) this.ui.som(a.som);
  }
  // ---- o que dá para fazer aqui (mesma ordem e alcance que jogo.js / jogador.js usam)
  contexto() {
    const J = this.J, jg = J.jogador, P = jg?.pos; if (!P) return { l: [] };
    const um = (texto, ic, nome, x, y, z, alt) => ({ l: [{ acao: 'interagir', texto, icone: ic }], alvo: { texto, nome, x, y: y + alt, z } });
    if (jg.cadaver) return { l: [{ acao: 'interagir', texto: 'Largar o corpo', icone: 'interagir' }] };
    for (const f of J.interacoes || []) { const o = f(); if (o) return um(o.texto, o.icone || 'interagir', o.nome || '', o.x ?? P.x, o.y ?? P.y, o.z ?? P.z, 2); }
    const H = J.historia; let m = null, d = 2.6;
    for (const n of H?.npcs?.values() || []) { const k = Math.hypot(n.pos.x - P.x, n.pos.z - P.z); if (k < d && Math.abs(n.pos.y - P.y) < 2.5) { d = k; m = n; } }
    if (m) { const nome = NPCS[m.id]?.nome || m.id, quadro = m.id === 'quadro'; return um(quadro ? 'Ler o quadro' : `Falar com ${nome}`, quadro ? 'pergaminho' : 'npc', nome, m.pos.x, m.pos.y, m.pos.z, 2.15); }
    for (const o of H?.objetos?.values() || []) if (perto(P, o.x, o.y, o.z, 2.2)) return um('Examinar', 'interagir', '', o.x, o.y, o.z, 1.4);
    const obras = J.construcoes; let q = null; d = 2.4;
    for (const p of obras?.pontos || []) { if ((p.tipo !== 'porta' && p.tipo !== 'alavanca') || Math.abs(p.y - P.y) > 2.5) continue; const k = Math.hypot(p.x - P.x, p.z - P.z); if (k < d) { d = k; q = p; } }
    if (q) {
      const dd = q.dados || {}, aberta = obras.aberta?.(dd.id);
      if (q.tipo === 'alavanca') return um('Puxar a alavanca', 'interagir', 'Alavanca', q.x, q.y, q.z, 1.6);
      return um(dd.alavanca ? 'Porta trancada' : aberta ? 'Fechar a porta' : 'Abrir a porta', dd.alavanca ? 'cadeado' : 'saida', 'Porta', q.x, q.y, q.z, 2.2);
    }
    if (jg.mover?.montaria && !jg.montaria) for (const f of J.feras || []) if (f.domada && f.vivo !== false && !f.montadoPor && f.pos.distanceTo(P) - (f.raio || .6) < 2.6) return um('Montar', 'montar', f.nome || 'Montaria', f.pos.x, f.pos.y, f.pos.z, f.altura || 1.8);
    return { l: [] };
  }
  // ---- completa o estado que o jogo ainda não manda (nível, poções, poderes) e o contexto
  completar(s) {
    const R = this.J.regras, e = R?.e, o = { ...s }; if (o.contexto === undefined) { const c = this.contexto(); o.contexto = c.l; this.alvoAtual = c.alvo || null; }
    if (e) {
      o.nivel ??= e.nivel; o.xp ??= e.xp / (xpPara(e.nivel) || 1); o.pocoes ??= R.conta('pocao_vida') + R.conta('pocao_vida_forte'); o.flechas ??= R.conta('flecha') || null;
      o.poderes ??= e.slots.map(p => p && { id: p, nome: PODERES[p]?.nome });
      const jg = this.J.jogador; o.visiveis ??= { cura: o.pocoes > 0, olhoFera: !!e.feraAtiva, montar: !!(jg?.montaria || this.J.feras?.some(f => f.domada && f.vivo !== false)) };
    }
    return o;
  }
  // ---- minimapa
  pedirLadrilho(x, z) { this.obra = { x, z, j: 0, im: this.prox.getContext('2d').createImageData(160, 160), ant: null }; }
  pintarLadrilho() {
    const o = this.obra, T = this.J.terreno; if (!o || !T?.altura) return; const D = o.im.data, fim = Math.min(160, o.j + 16);
    for (; o.j < fim; o.j++) { let ant = null; for (let i = 0; i < 160; i++) { const x = o.x + (i - 80) * 2, z = o.z + (o.j - 80) * 2, h = T.altura(x, z), c = COR_SOLO[T.solo?.(x, z)] || COR_SOLO.grama, k = (o.j * 160 + i) * 4, l = 1 + Math.max(-.32, Math.min(.32, ant === null ? 0 : (h - ant) * .14)) + ((i * 7 + o.j * 13) % 5 - 2) * .012; ant = h; D[k] = c[0] * l; D[k + 1] = c[1] * l; D[k + 2] = c[2] * l; D[k + 3] = 255; } }
    if (o.j >= 160) { this.lad.getContext('2d').putImageData(o.im, 0, 0); this.tc = { x: o.x, z: o.z }; this.obra = null; }
  }
  desenharMini() {
    const J = this.J, P = J.jogador?.pos; if (!P) return; const g = this.g, W = 240, C = W / 2, k = C / 62, rumo = this.ui._hud.rumo || 0, dentro = P.x > FUNDO;
    if (!dentro && !this.obra && (!this.tc || Math.hypot(P.x - this.tc.x, P.z - this.tc.z) > 80)) this.pedirLadrilho(P.x, P.z);
    g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(C, C, C - 2, 0, 7); g.clip(); g.fillStyle = dentro ? '#1c1815' : '#2f3626'; g.fillRect(0, 0, W, W);
    g.translate(C, C); g.rotate(-rumo); const X = x => (x - P.x) * k, Z = z => (z - P.z) * k;
    if (!dentro) {
      if (this.tc) g.drawImage(this.lad, X(this.tc.x - 160), Z(this.tc.z - 160), 320 * k, 320 * k);
      g.strokeStyle = 'rgba(232,208,158,.75)'; g.lineWidth = 5; g.setLineDash([9, 6]); g.lineCap = 'round';
      for (const e of ESTR) { g.beginPath(); e.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.stroke(); } g.setLineDash([]);
    }
    const ponto = (x, z, cor, r, forma) => { const a = X(x), b = Z(z); if (a * a + b * b > C * C) return; g.fillStyle = cor; g.strokeStyle = '#15100a'; g.lineWidth = 2.5; g.beginPath(); if (forma === 'q') g.rect(a - r, b - r, r * 2, r * 2); else if (forma === 'd') { g.moveTo(a, b - r); g.lineTo(a + r, b); g.lineTo(a, b + r); g.lineTo(a - r, b); g.closePath(); } else g.arc(a, b, r, 0, 7); g.stroke(); g.fill(); };
    for (const p of J.construcoes?.pontos || []) if ((p.tipo === 'porta' || p.tipo === 'alavanca') && Math.abs(p.y - P.y) < 6) ponto(p.x, p.z, p.tipo === 'porta' ? '#a9845a' : '#c9b98c', 5, 'q');
    for (const f of J.feras || []) if (f.vivo !== false && f.pos) ponto(f.pos.x, f.pos.z, f.domada ? '#7fd0c0' : f.d?.comportamento === 'presa' || f.d?.comportamento === 'neutro' ? '#e8a15c' : '#e0533a', 6, 'd');
    for (const s of J.inimigos || []) if (s.vivo !== false && !s.fera) ponto(s.pos.x, s.pos.z, '#e0533a', 6);
    for (const n of J.historia?.npcs?.values() || []) ponto(n.pos.x, n.pos.z, '#ffd36b', 7);
    for (const m of this.ui.marcas?.values() || []) if (m.tipo === 'destino') ponto(m.x, m.z, '#9fd0c4', 8, 'd');
    g.restore();
    const borda = (ang, r) => [C + Math.sin(ang) * r, C - Math.cos(ang) * r];
    const o = this.ui._hud.marcas.get('_obj');
    if (o) { const a = X(o.x), b = Z(o.z), d = Math.hypot(a, b), ang = Math.atan2(a, -b) - rumo, [u, v] = borda(ang, Math.min(d, C - 15)); g.fillStyle = '#ffcf6e'; g.strokeStyle = '#1b1206'; g.lineWidth = 3; g.beginPath(); g.moveTo(u, v - 13); g.lineTo(u + 11, v); g.lineTo(u, v + 13); g.lineTo(u - 11, v); g.closePath(); g.stroke(); g.fill(); }
    g.save(); g.translate(C, C); g.rotate(Math.PI - (J.jogador.ry || 0) - rumo); g.fillStyle = '#fff6e2'; g.strokeStyle = '#1b1206'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
    const [nx, ny] = borda(-rumo, C - 15); g.font = '700 22px Corpo,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#120d08'; g.strokeText('N', nx, ny); g.fillStyle = '#ffd9a0'; g.fillText('N', nx, ny);
    let nome = dentro ? 'Masmorra' : ''; if (!nome) for (const l of LUGARES) if (Math.hypot(P.x - l.x, P.z - l.z) < l.r * 1.2) { nome = l.nome; break; }
    if (nome !== this._nome) { this._nome = nome; this.onde.textContent = nome; }
  }
  // ---- nomes sobre a gente da história: "!" missão para pegar, "?" alguém esperando você
  marca(id) { const M = this.J.regras?.missoes; if (!M) return ''; try { if (!String(M.dialogoDe(id) || 'solta:').startsWith('solta:')) return M.ofertas(id).length ? '!' : '?'; } catch { } return ''; }
  nomesDeGente(refazer) {
    const J = this.J, P = J.jogador?.pos, h = this.ui._hud; if (!P) return; const vivos = new Set();
    for (const n of J.historia?.npcs?.values() || []) {
      const d = Math.hypot(n.pos.x - P.x, n.pos.z - P.z); if (d > 28 || Math.abs(n.pos.y - P.y) > 6) continue; vivos.add(n.id);
      let k = this.nomes.get(n.id); if (!k) { k = { e: el('nome', '<i></i><b></b>', h.e.nums) }; k.e.lastChild.textContent = NPCS[n.id]?.nome || n.id; this.nomes.set(n.id, k); refazer = true; }
      if (refazer) { const m = this.marca(n.id); k.e.firstChild.textContent = m; k.e.classList.toggle('quer', !!m); }
      const o = h.proj(n.pos.x, n.pos.y + 2.15, n.pos.z), v = !!o[2] && o[0] > 0 && o[0] < h.w && o[1] > 0 && o[1] < h.h && !(this.alvoAtual && Math.hypot(this.alvoAtual.x - n.pos.x, this.alvoAtual.z - n.pos.z) < .5);
      k.e.classList.toggle('on', v); if (v) k.e.style.transform = `translate3d(${o[0].toFixed(1)}px,${o[1].toFixed(1)}px,0)`;
    }
    for (const [id, k] of this.nomes) if (!vivos.has(id)) { k.e.remove(); this.nomes.delete(id); }
  }
  atualizar(dt) {
    if (!this.ui._jogando || this.ui.pausado) return;
    if (this._av) { const a = this._av; this._av = null; a.slice(-3).forEach(x => this.ui.aviso(x)); }
    this.pintarLadrilho(); if ((this.tm -= dt) <= 0) { this.tm = .07; this.desenharMini(); }
    let refazer = false; if ((this.tn -= dt) <= 0) { this.tn = 1.5; refazer = true; }
    this.nomesDeGente(refazer);
    const a = this.alvoAtual, R = this.rot, h = this.ui._hud; let v = false;
    if (a) { const o = h.proj(a.x, a.y, a.z); v = !!o[2]; if (v) { const ch = a.nome + '|' + a.texto; if (ch !== this._rot) { this._rot = ch; R.firstChild.textContent = a.nome || a.texto; R.lastChild.textContent = a.nome ? (a.texto.startsWith('Falar') ? 'Falar' : a.texto) : ''; } R.style.transform = `translate3d(${Math.max(60, Math.min(h.w - 60, o[0])).toFixed(1)}px,${Math.max(70, Math.min(h.h - 100, o[1])).toFixed(1)}px,0)`; } }
    R.classList.toggle('on', v);
    if (this._st > 0) { this._st -= dt; if (this._st <= 0) { this.selo.classList.remove('on'); this._pausa = .6; } }
    else if (this._pausa > 0) { this._pausa -= dt; if (this._pausa <= 0) this.fila.shift(); }
    else if (this.fila.length) this.proximoSelo();
    this.selo.classList.toggle('espera', h.e.chefe.classList.contains('on'));
  }
}
