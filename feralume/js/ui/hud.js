// HUD: barras, bússola, objetivo, olhos de detecção, alvo travado, chefe, números de dano, avisos, legendas e dicas.
// Tudo por transform/opacity e só quando o valor muda; nenhum layout por quadro.
import { OP, cl, el, esc, icone, num, raridade, vibrar } from './nucleo.js';
import { NOMES } from './controles.js';
const T2 = Math.PI * 2, ang = a => { a = (a + Math.PI) % T2; return a < 0 ? a + Math.PI : a - Math.PI; };
const COR_ELEM = { fisico: '#efe6d2', vento: '#bfe8dc', raio: '#9ccbff', fogo: '#ff9a54', agua: '#6cc3da', sombra: '#ab86e8', luz: '#ffe6a3', veneno: '#a9c46a', cura: '#93c98a' };
const TIPOS_MARCA = { objetivo: 'missao', missao: 'missao', destino: 'destino' };

export class Hud {
  constructor(ui) {
    this.ui = ui; this.J = ui.J; const r = this.r = el('hud', `
<div class="vit"><div class="nivel"><b>1</b></div><div class="brs"><div class="barra vida"><s></s><i></i></div><div class="barra folego"><i></i></div><div class="barra foco"><i></i></div></div></div>
<div class="fera"><span></span><div class="barra vida"><i></i></div></div>
<div class="buss"><div class="fita"></div><div class="mrc"></div><u></u></div>
<div class="obj"><div class="ot"></div><div class="ox"></div><div class="od"></div></div>
<div class="topo-b"><button class="bi" data-h="mapa" aria-label="Mapa">${icone('mapa')}</button><button class="bi" data-h="inventario" aria-label="Inventário">${icone('inventario')}</button><button class="bi" data-h="pausa" aria-label="Pausa">${icone('pausa')}</button></div>
<div class="chefe"><div class="cn"></div><div class="barra vida"><s></s><i></i></div><div class="ct"></div></div>
<div class="olhos"></div><div class="dirs"></div>
<div class="alvo"><i></i><i></i><i></i><i></i><div class="an"><span></span><div class="barra vida"><i></i></div><div class="barra guarda"><i></i></div></div></div>
<div class="mira"><i></i></div><div class="nums"></div><div class="avisos" aria-live="polite"></div><div class="lugar"></div><div class="dica"></div><div class="legenda" aria-live="polite"></div>
<div class="extras"><div class="xq pocoes">${icone('pocao')}<b></b></div><div class="xq flechas">${icone('flecha')}<b></b></div></div>
<div class="medido oxi"><span>Fôlego</span><div class="barra"><i></i></div></div><div class="medido carga"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg></div>`, ui.raiz);
    const q = s => r.querySelector(s); this.e = { vit: q('.vit'), nv: q('.nivel b'), nvd: q('.nivel'), vida: q('.vit .vida i'), vidaS: q('.vit .vida s'), fol: q('.folego i'), folb: q('.folego'), foc: q('.foco i'), fera: q('.fera'), feraN: q('.fera span'), feraV: q('.fera i'), fita: q('.fita'), mrc: q('.mrc'), buss: q('.buss'), obj: q('.obj'), ot: q('.ot'), ox: q('.ox'), od: q('.od'), chefe: q('.chefe'), cn: q('.cn'), cv: q('.chefe i'), cs: q('.chefe s'), ct: q('.ct'), olhos: q('.olhos'), dirs: q('.dirs'), alvo: q('.alvo'), an: q('.an'), aNome: q('.an span'), aV: q('.an .vida i'), aG: q('.an .guarda i'), mira: q('.mira'), nums: q('.nums'), avisos: q('.avisos'), lugar: q('.lugar'), dica: q('.dica'), leg: q('.legenda'), poc: q('.pocoes'), pocN: q('.pocoes b'), fle: q('.flechas'), fleN: q('.flechas b'), oxi: q('.oxi'), oxiV: q('.oxi i'), cg: q('.carga'), cgV: q('.carga circle') };
    let f = ''; const D = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']; for (let v = -1; v < 2; v++) for (let i = 0; i < 8; i++) f += `<b class="${i % 2 ? 'm' : ''} ${i === 0 ? 'norte' : ''}" style="left:${((v * 360 + i * 45) * .2).toFixed(1)}rem">${D[i]}</b>`; this.e.fita.innerHTML = f; // 1 grau = 0,2 rem
    r.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { ui.som('ui_clique'); ui.atalho(b.dataset.h); } });
    this.c = {}; this.marcas = new Map(); this.olho = new Map(); this.livres = []; this.ns = []; this.ds = []; this._o = [0, 0, 0]; this.est = {}; this.fila = []; this.t = 0; this.calmo = 0; this.vS = this.cS = 1;
    for (let i = 0; i < 8; i++) this.livres.push(this.criaOlho()); for (let i = 0; i < 18; i++) this.ns.push({ e: el('dn', '', this.e.nums), t: 9 }); for (let i = 0; i < 4; i++) this.ds.push({ e: el('dir', '<svg viewBox="0 0 200 40"><path d="M10 38Q100-22 190 38Q100 4 10 38z"/></svg>', this.e.dirs), t: 9 });
    this.medir();
  }
  medir() { this.w = innerWidth; this.h = innerHeight; this.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10; }
  mostra(v) { if (v === this._v) return; this._v = v; this.r.classList.toggle('on', v); }
  set(k, v, f) { if (this.c[k] !== v) { this.c[k] = v; f(v); } }
  esc(k, e, v) { v = Math.round(cl(v) * 250) / 250; this.set(k, v, () => e.style.transform = `scaleX(${v})`); }
  /* estado: {vida,vidaMax,folego,folegoMax,energia|foco,energiaMax|focoMax,nivel,xp(0..1), poderes:[{id,icone,recarga(1→0),seg,pode}], dom:{recarga,seg,pode}, contexto:[{acao,texto,icone}],
     objetivo:{titulo,texto,x,z}|null, x,z,rumo (opcionais: usa J.jogador.pos e J.camera), pocoes, flechas, arma:{icone}, fera:{nome,vida}, combate, furtivo, mirando, montado, visiveis:{cura:true,...}} */
  estado(s) {
    const e = this.e, C = this.ui.controles; Object.assign(this.est, s);
    if (s.vida !== undefined) { const k = s.vida / (s.vidaMax || 1); if (this._vk !== undefined && k < this._vk - .001) this.calmo = 0; this._vk = k; this.esc('v', e.vida, k); this.set('vb', k < .28, v => e.vit.classList.toggle('critico', v)); this.vA = k; }
    if (s.folego !== undefined) { const k = s.folego / (s.folegoMax || 1); this.esc('f', e.fol, k); this.set('fb', k < .15, v => e.folb.classList.toggle('vazio', v)); if (k < .98) this.calmo = 0; }
    const en = s.energia ?? s.foco, em = s.energiaMax ?? s.focoMax; if (en !== undefined) this.esc('e', e.foc, en / (em || 1));
    if (s.nivel !== undefined) this.set('n', s.nivel, v => e.nv.textContent = v); if (s.xp !== undefined) this.set('x', Math.round(cl(s.xp) * 100), v => e.nvd.style.setProperty('--xp', v + '%'));
    if (s.combate || s.furtivo) this.calmo = 0; this.set('mi', !!s.mirando, v => e.mira.classList.toggle('on', v)); this.set('fu', !!s.furtivo, v => this.r.classList.toggle('furtivo', v));
    if (s.pocoes !== undefined) this.set('po', s.pocoes, v => { e.pocN.textContent = v; C.recarga('cura', 0, 0, v > 0); C.b.cura._cd.textContent = ''; C.b.cura.dataset.n = v; });
    if (s.flechas !== undefined) this.set('fl', s.flechas ?? -1, v => { e.fle.classList.toggle('on', v >= 0); e.fleN.textContent = v; });
    if (s.arma) this.set('ar', s.arma.icone || s.arma, v => { C.icone('atacar', v); }); if (s.fera !== undefined) { this.set('fe', !!s.fera, v => e.fera.classList.toggle('on', v)); if (s.fera) { this.set('fen', s.fera.nome, v => e.feraN.textContent = v); this.esc('fev', e.feraV, s.fera.vida / (s.fera.vidaMax || 1)); } }
    if (s.objetivo !== undefined) { const o = s.objetivo; this.set('ob', o ? o.titulo + '|' + o.texto : '', v => { e.obj.classList.toggle('on', !!v); if (o) { e.ot.textContent = o.titulo || ''; e.ox.textContent = o.texto || ''; e.obj.classList.remove('novo'); void e.obj.offsetWidth; e.obj.classList.add('novo'); } }); this.set('obp', o?.x === undefined ? '' : o.x + ',' + o.z, v => this.marcar('_obj', v ? { x: o.x, z: o.z, y: o.y, tipo: 'objetivo', nome: o.titulo } : null)); }
    if (s.poderes) for (let i = 0; i < 4; i++) { const p = s.poderes[i], n = 'poder' + (i + 1); C.visivel(n, !!p); if (p) { C.icone(n, p.icone || p.id, p.nome); C.recarga(n, p.recarga || 0, p.seg, p.pode !== false); } }
    if (s.dom) C.recarga('habilidade', s.dom.recarga || 0, s.dom.seg, s.dom.pode !== false); if (s.contexto) C.contexto(s.contexto);
    if (s.montado !== undefined) this.set('mo', !!s.montado, v => { C.visivel('bloquear', !v); C.visivel('agachar', !v); C.icone('montar', v ? 'fechar' : 'montar'); }); if (s.visiveis) for (const k in s.visiveis) C.visivel(k, s.visiveis[k]);
  }
  // projeta ponto do mundo → this._o [x px, y px, na frente?]
  proj(x, y, z) {
    const c = this.J.camera, o = this._o; if (!c) { o[2] = 0; return o; } const m = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13], d = m[2] * x + m[6] * y + m[10] * z + m[14], w = -d;
    o[2] = w > .1 ? 1 : 0; o[0] = (p[0] * a / (w || 1) * .5 + .5) * this.w; o[1] = (-p[5] * b / (w || 1) * .5 + .5) * this.h; return o;
  }
  rel(x, z) { return ang(Math.atan2(x - this.px, this.pz - z) - this.rumo); }
  marcar(id, m) { let k = this.marcas.get(id); if (!m) { if (k) { k.e.remove(); k.p?.remove(); this.marcas.delete(id); } return; } if (k) { k.e.remove(); k.p?.remove(); } k = { ...m, x: m.x ?? m.pos?.x, y: m.y ?? m.pos?.y, z: m.z ?? m.pos?.z, pos: m.pos }; k.e = el('mk ' + (m.tipo || ''), icone(m.icone || TIPOS_MARCA[m.tipo] || m.tipo) + '<small></small>', this.e.mrc); if (m.cor) k.e.style.color = m.cor; if (m.tipo === 'objetivo' || m.tipo === 'destino' || m.tela) k.p = el('pino ' + (m.tipo || ''), `${icone(TIPOS_MARCA[m.tipo] || m.icone || 'missao')}<small></small>`, this.e.nums); this.marcas.set(id, k); }
  criaOlho() { const e = el('olho', `<div class="oi"><svg viewBox="0 0 48 28"><path class="f" d="M2 14C12-3 36-3 46 14 36 31 12 31 2 14z"/></svg><svg class="ch" viewBox="0 0 48 28"><path d="M2 14C12-3 36-3 46 14 36 31 12 31 2 14z"/></svg><svg class="tr" viewBox="0 0 48 28"><path d="M2 14C12-3 36-3 46 14 36 31 12 31 2 14z"/><circle cx="24" cy="14" r="6"/><circle class="p" cx="24" cy="14" r="2.4"/></svg></div><i></i>`, this.e.olhos); return { e, in: e.firstChild, ch: e.querySelector('.ch'), s: e.lastChild, q: -1 }; }
  // chamar por quadro para cada inimigo desconfiado. nivel 0..1 enche; 1 = viu você. Some sozinho se parar de chamar.
  alerta(pos, nivel, id = pos) {
    let k = this.olho.get(id); if (!k) { if (nivel <= .01) return; const o = this.livres.pop(); if (!o) return; k = { o, id }; this.olho.set(id, k); o.e.classList.add('on'); }
    k.x = pos.x; k.z = pos.z; k.t = this.t; const q = Math.round(cl(nivel) * 20), o = k.o; if (o.q !== q) { if (q === 20 && o.q < 20) vibrar([30, 40, 30]); o.q = q; o.ch.style.clipPath = `inset(${100 - q * 5}% 0 0 0)`; o.e.classList.toggle('meio', q >= 10 && q < 20); o.e.classList.toggle('viu', q >= 20); }
  }
  alvo(ent, op) { this._al = ent || null; this.e.alvo.classList.toggle('on', !!ent); if (ent) { this.set('aln', ent.nome || op?.nome || '', v => this.e.aNome.textContent = v); this.c.av = this.c.ag = undefined; } }
  numero(pos, n, tipo = 'normal', elem) { if (!OP.numerosDano) return; let m = this.ns[0]; for (const k of this.ns) if (k.t > m.t) m = k; m.t = 0; m.x = pos.x; m.y = pos.y; m.z = pos.z; m.dx = (Math.random() - .5) * 5 * this.rem; m.e.className = 'dn on ' + tipo; m.e.textContent = tipo === 'cura' ? '+' + num(n) : typeof n === 'number' ? num(n) : n; m.e.style.color = COR_ELEM[elem || (tipo === 'cura' ? 'cura' : '')] || ''; }
  direcao(pos, forca = .6) { let m = this.ds[0]; for (const k of this.ds) if (k.t > m.t) m = k; m.t = 0; m.x = pos.x; m.z = pos.z; m.f = cl(.45 + forca); vibrar(25 + 50 * forca | 0); this.calmo = 0; }
  chefe(b) { const e = this.e; this._ch = b || null; e.chefe.classList.toggle('on', !!b); if (b) { e.cn.textContent = b.nome; e.ct.textContent = b.titulo || ''; this.cS = b.vida / b.vidaMax; this.c.cv = undefined; const n = b.fases || 1; e.chefe.style.setProperty('--fases', n); } }
  aviso(a) { if (typeof a === 'string') a = { texto: a }; const k = (a.titulo || '') + '|' + (a.texto || ''), L = this.e.avisos, j = [...L.children].find(x => x._k === k && !x._fim); if (j) { j._n = (j._n || a.qtd || 1) + (a.qtd || 1); j.querySelector('em').textContent = '×' + j._n; clearTimeout(j._to); j._to = setTimeout(() => this.tiraAviso(j), 3200); return; }
    const c = a.raridade ? raridade(a.raridade)[1] : a.cor || '', x = el('aviso', `${icone(a.icone || 'missao')}<div><b>${esc(a.titulo || a.texto)}</b>${a.titulo && a.texto ? `<span>${esc(a.texto)}</span>` : ''}</div><em>${a.qtd > 1 ? '×' + a.qtd : ''}</em>`, L); if (c) x.style.setProperty('--c', c); x._k = k; x._n = a.qtd; while (L.children.length > 4) L.firstChild.remove(); requestAnimationFrame(() => x.classList.add('on')); x._to = setTimeout(() => this.tiraAviso(x), a.seg ? a.seg * 1e3 : 3400); }
  tiraAviso(x) { x._fim = true; x.classList.remove('on'); setTimeout(() => x.remove(), 350); }
  // anúncio grande no alto (região nova, torre sincronizada, nível): entra em fila
  anuncio(t, sub = '', ic) { this.fila.push([t, sub, ic]); if (this.fila.length === 1) this.prox(); }
  prox() { const [t, s, i] = this.fila[0], L = this.e.lugar; L.innerHTML = `${i ? icone(i) : ''}<div class="titulo"><span></span></div><em></em>`; L.querySelector('span').textContent = t; L.querySelector('em').textContent = s; void L.offsetWidth; L.classList.add('on'); setTimeout(() => { L.classList.remove('on'); setTimeout(() => { this.fila.shift(); if (this.fila.length) this.prox(); }, 800); }, 3000); }
  // texto pode citar ações entre chaves: "Segure {correr} perto do muro". Vira tecla no computador ou destaque do botão no toque
  dica(tx, seg = 7) { const D = this.e.dica, C = this.ui.controles; clearTimeout(this._dt); for (const n in C.b) C.b[n].classList.remove('realce'); if (!tx) { D.classList.remove('on'); this._dx = null; return; } this._dx = tx;
    D.innerHTML = esc(tx).replace(/\{(\w+)\}/g, (_, a) => { if (C.modo !== 'toque') return `<kbd>${esc(C.tecla(a) || a)}</kbd>`; C.b[a]?.classList.add('realce'); return a === 'correr' ? 'o analógico até o fim' : `<span class="ib">${C.b[a] ? C.b[a]._ic.innerHTML : icone(a)}</span><b>${esc((NOMES[a] || a).toLowerCase())}</b>`; }); D.classList.add('on'); if (seg) this._dt = setTimeout(() => this.dica(null), seg * 1e3); }
  legenda(quem, tx, seg) { const L = this.e.leg; clearTimeout(this._lt); if (!tx || !OP.legendas) { L.classList.remove('on'); return; } L.innerHTML = `${quem ? `<b>${esc(quem)}</b>` : ''}<span>${esc(tx)}</span>`; L.classList.add('on'); this._lt = setTimeout(() => L.classList.remove('on'), (seg || 1.4 + tx.length * .058) * 1e3); }
  atualizar(dt) {
    this.t += dt; if (!this._v) return; const cam = this.J.camera, e = this.e, s = this.est; if (cam) { const m = cam.matrixWorld.elements; this.rumo = Math.atan2(-m[8], m[10]); } if (s.rumo !== undefined) this.rumo = Math.PI - s.rumo; this.rumo ||= 0; const pj = this.J.jogador?.pos; this.px = pj?.x ?? s.x ?? 0; this.pz = pj?.z ?? s.z ?? 0; const rem = this.rem;
    this.calmo += dt; this.set('cal', this.calmo > 6, v => this.r.classList.toggle('calmo', v)); this.vS += (this.vA - this.vS) * Math.min(1, dt * (this.vA < this.vS ? 2.2 : 9)) || 0; this.esc('vs', e.vidaS, this.vS);
    // bússola
    if (OP.bussola) { const g = this.rumo * 180 / Math.PI, gg = Math.round(((g % 360) + 360) % 360 * 5) / 5; this.set('bg', gg, v => e.fita.style.transform = `translateX(${(-v * .2).toFixed(2)}rem)`); }
    this.set('bv', OP.bussola, v => e.buss.style.display = v ? '' : 'none');
    for (const m of this.marcas.values()) { const X = m.pos?.x ?? m.x, Z = m.pos?.z ?? m.z, Y = m.pos?.y ?? m.y, a = this.rel(X, Z) * 180 / Math.PI, d = Math.hypot(X - this.px, Z - this.pz), t = cl(a, -66, 66), q = Math.round(t * 5) / 5; if (m.q !== q) { m.q = q; m.e.style.transform = `translateX(${(q * .2).toFixed(2)}rem)`; m.e.style.opacity = Math.abs(a) > 66 ? .45 : 1; } const dm = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'; if (m.dm !== dm) { m.dm = dm; m.e.lastChild.textContent = m.p ? dm : ''; if (m.p) m.p.lastChild.textContent = dm; if (m.tipo === 'objetivo') e.od.textContent = dm; }
      if (m.p) { const o = this.proj(X, (Y ?? this.J.terreno?.altura?.(X, Z) ?? 0) + (m.alto ?? 2.4), Z), v = o[2] && d > 6 && o[0] > 0 && o[0] < this.w; if (m.v !== v) { m.v = v; m.p.classList.toggle('on', !!v); } if (v) m.p.style.transform = `translate3d(${o[0].toFixed(1)}px,${cl(o[1], rem * 8, this.h - rem * 6).toFixed(1)}px,0)`; } }
    // ar embaixo da água, carga do golpe ou corda do arco, janela de contra-ataque
    const jg = this.J.jogador; if (jg) { const ox = jg.oxigenio ?? 1, k = Math.round(Math.max(jg.carga || 0, jg.tensao || 0) * 40) / 40; this.set('oxo', ox < .995, v => e.oxi.classList.toggle('on', v)); if (ox < .995) this.esc('oxv', e.oxiV, ox); this.set('cgv', k, v => { e.cgV.style.strokeDashoffset = 100 - v * 100; e.cg.classList.toggle('on', v > .04); e.cg.classList.toggle('cheia', v >= 1); }); this.set('ctr', jg.janelaContra > 0, v => this.ui.controles.b.atacar.classList.toggle('agora', v)); }
    // olhos de detecção em volta do centro
    for (const k of this.olho.values()) { if (this.t - k.t > .45) { k.o.e.classList.remove('on', 'viu', 'meio'); k.o.q = -1; this.livres.push(k.o); this.olho.delete(k.id); continue; } const a = this.rel(k.x, k.z), sx = Math.sin(a), sy = -Math.cos(a), x = sx * Math.min(this.w * .27, this.h * .62), y = sy * this.h * .31; k.o.e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; k.o.s.style.transform = `rotate(${(Math.atan2(y, x) * 180 / Math.PI + 90).toFixed(0)}deg)`; }
    for (const m of this.ds) if (m.t < 1.2) { m.t += dt; if (!m.on) { m.on = 1; m.e.style.visibility = 'visible'; } m.e.style.transform = `rotate(${(this.rel(m.x, m.z) * 180 / Math.PI).toFixed(1)}deg)`; m.e.style.opacity = (m.f * Math.min(1, (1.2 - m.t) * 1.6)).toFixed(2); if (m.t >= 1.2) { m.on = 0; m.e.style.visibility = 'hidden'; } }
    // alvo
    const A = this._al; if (A) { const p = A.pos, o = this.proj(p.x, p.y + (A.altura || 1.8) * .62, p.z), v = !!o[2]; this.set('avv', v, k => e.alvo.classList.toggle('on', k)); if (v) { e.alvo.style.transform = `translate3d(${o[0].toFixed(1)}px,${o[1].toFixed(1)}px,0)`; this.esc('av', e.aV, A.vida / (A.vidaMax || 1)); this.set('agv', A.guarda !== undefined, k => e.aG.parentNode.style.display = k ? '' : 'none'); if (A.guarda !== undefined) this.esc('ag', e.aG, A.guarda / (A.guardaMax || 1)); } if (A.vida <= 0) this.alvo(null); }
    for (const m of this.ns) if (m.t < 1) { m.t += dt * 1.15; const o = this.proj(m.x, m.y, m.z), k = Math.min(1, m.t), s2 = m.t < .12 ? 1.5 - m.t * 4 : 1; if (!o[2] || m.t >= 1) { m.t = 9; m.e.classList.remove('on'); continue; } m.e.style.transform = `translate3d(${(o[0] + m.dx * k).toFixed(1)}px,${(o[1] - (1 - (1 - k) ** 3) * 5.5 * rem).toFixed(1)}px,0) scale(${s2.toFixed(2)})`; m.e.style.opacity = k > .6 ? ((1 - k) * 2.5).toFixed(2) : 1; }
    const b = this._ch; if (b) { const k = cl(b.vida / (b.vidaMax || 1)); this.esc('cv', e.cv, k); this.cS += (k - this.cS) * Math.min(1, dt * 2); this.esc('cs', e.cs, this.cS); if (k <= 0 && !b._f) { b._f = 1; setTimeout(() => { if (this._ch === b) this.chefe(null); }, 1500); } }
  }
}
