/* INTERFACE — class Ui(J). Uso do líder:
  import { Ui } from './js/ui/ui.js';  const ui = J.ui = new Ui(J); await ui.iniciar();   // lê dados e estilos; cria J.controles
  por quadro: J.controles.atualizar(dtReal) → J.jogador.atualizar(dt, J.controles) → ui.hud(estado) → ui.atualizar(dtReal)
  ui.pausado = há tela por cima (não simular o mundo). ui.precisaCena = a cena 3D aparece por trás (se false, dá para pular o render).
  Fluxo: ui.carregar(0..1, texto) ... ui.fimCarregar(); await ui.menu() → 'continuar'|'novo'; await ui.criador(cfg?) → cfg | null (voltou ao menu); await ui.classe() → id.
  ui.hud(estado) mostra; ui.hud(false) esconde. Campos do estado: topo de Hud.estado em hud.js.
  Telas (Promise ao fechar): inventario, habilidades, mapa, missoes, bestiario (abas do mesmo livro), loja(id), forja(), opcoes(), pausa(), creditos(), morte({causa}) → 'voltar'|'menu', dialogo(no) → id da opção; dialogo(null) encerra.
  Mundo: alerta(pos,nivel,id?) por quadro · alvo(ent|null) · danoNumero(posOuEnt,n,{tipo,elem,critico}) · danoDirecao(pos,forca) · avisoAtaque(ent,cor,seg) · chefe(ent|null) {nome,titulo,vida,vidaMax,fases} · marcador(id,{x,y,z,tipo,nome,icone,cor}|null)
         aviso(texto | {titulo,texto,icone,raridade,qtd}) · anuncio(titulo,sub,icone) · dica('Segure {correr} para...',seg) · legenda(quem,texto,seg) · transicao(fn,{texto,sub}) · revelar(x,z,r) abre a névoa do mapa.
  J.palco (cena do criador e do inventário, feita pelo líder):
    mostrar(cfg, {modo:'criador'|'inventario', area, quadro:{x,y,w,h} em px, mudou:'povo'|'corpo'|'cor'|'cabelo'|'marca'|'roupa'|'area'|'tudo'})  no máximo 20x/s. Centralize o boneco no `quadro` (camera.setViewOffset ou deslocando a câmera), não na tela.
    zoom(area, quadro) area: 'corpo'|'tronco'|'rosto'|'costas' · girar(rad) · aproximar(±k) pinça/roda · fechar() · foto?(cfg,area,w,h) opcional
  Ganchos opcionais que a interface chama: J.viajar(lugar), J.aoMudarOpcao(k,v), J.sairMenu(), J.equipou(slot,item), J.som.tocar('ui_clique'|'ui_voltar'|'ui_negado'|'ui_confirmar'|'ui_abrir'|'ui_salvar'|'voz_*'). */
import { OP, aoMudar, aplicar, el, icone, Tela, moverFoco, tocavel, vibrar, mudar } from './nucleo.js';
import { Controles } from './controles.js';
import { Hud } from './hud.js';
import { Ponte } from './ponte.js';
import * as T from './telas.js';
import { criador } from './criador.js';
import { livro, ABAS } from './livro.js';
import { loja, forja } from './loja.js';
import { Nevoa } from './mapa.js';
import { MundoHud } from './mundo_hud.js';
import { ajustar, aplicarLayout } from './ajuste.js';
export { OP, mudar, icone };

export class Ui {
  constructor(J = {}) {
    this.J = J; J.ui = this; this.pilha = []; this.op = OP; this.raiz = el('ui', '', document.body); this.raiz.id = 'ui'; aplicar();
    if (!document.querySelector('link[data-ui]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.ui = 1; l.href = new URL('./ui.css', import.meta.url).href; this._css = new Promise(k => { l.onload = l.onerror = k; }); document.head.appendChild(l); }
    this.ponte = new Ponte(this); this.controles = J.controles ||= new Controles(J, this.raiz); this.controles.J = J; aplicarLayout(this.controles); this._hud = new Hud(this); this.mundo = new MundoHud(this); this.carga = new T.Carregamento(this); this.nevoa = new Nevoa(this);
    el('gire', `<div>${icone('girar')}<b>Vire o celular</b><span>Feralume se joga com a tela deitada.</span></div>`, this.raiz);
    addEventListener('resize', () => { aplicar(); this._hud.medir(); }); aoMudar((k, v) => { aplicar(); this._hud.medir(); J.aoMudarOpcao?.(k, v); if (k === 'toque') this.controles.modoDe(tocavel() ? 'toque' : 'teclado'); });
    addEventListener('keydown', e => this.tecla(e)); document.addEventListener('gesturestart', e => e.preventDefault());
  }
  async iniciar(dados) { await Promise.all([this._css, this.ponte.carregar(dados)]); try { await Promise.race([document.fonts?.ready, new Promise(k => setTimeout(k, 1500))]); } catch { } this._hud.medir(); this.mundo.ouvir(); return this; }
  som(n, o) { this.J.som?.tocar?.(n, o); }
  // ---- pilha de telas
  get topo() { return this.pilha[this.pilha.length - 1]; }
  get pausado() { return this.pilha.length > 0; }
  get precisaCena() { return this.pilha.every(t => t.op.cena); }
  mudouPilha() { const n = this.pilha.length; this.raiz.classList.toggle('comtela', n > 0); this.controles.ativo = !!this._jogando && !n; this._hud?.mostra(!!this._jogando && !n); this.pilha.forEach((t, i) => t.r.classList.toggle('sob', i < n - 1 && !this.pilha[i + 1].r.classList.contains('t-confirma'))); }
  voltar() { this.topo?.voltar(); }
  navegar(x, y) { if (this.topo) moverFoco(this.topo.r, x, y); }
  aba(d) { this.topo?.op.aba?.(d); }
  tecla(e) {
    const t = this.topo; if (!t || this._livreEm === e.timeStamp) return; const tx = e.target.tagName === 'INPUT' && e.target.type === 'text', D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (e.code === 'Escape') { e.preventDefault(); return t.voltar(); } if (tx) { if (e.code === 'Enter') e.target.blur(); return; } if (D) { e.preventDefault(); this.navegar(...D); } else if (t.nome === 'dialogo') { if (/^Digit[1-9]$/.test(e.code)) t._op?.(+e.code.slice(5) - 1); else if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') t._av?.(); }
    else if (e.code === 'KeyQ') this.aba(-1); else if (e.code === 'KeyE') this.aba(1); else if (t.nome === 'livro') { const a = this.controles._mt[e.code]; if (ABAS.some(b => b[0] === a)) t.trocar(a) ; }
  }
  trocouModo() { if (this._hud?._dx) this._hud.dica(this._hud._dx); }
  perdeuMouse() { if (!this.pausado && this._jogando && document.hasFocus()) this.pausa(); }
  telaCheia() { if (!matchMedia('(pointer:coarse)').matches) return; const d = document.documentElement; try { (d.requestFullscreen?.({ navigationUI: 'hide' }) || Promise.reject()).then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } }
  // ---- por quadro
  atualizar(dt) {
    const c = this.controles; if (this._jogando && !this.pausado) { for (const a of ['mapa', 'inventario', 'habilidades', 'missoes', 'pausa']) if (c.apertou(a)) { this.atalho(a); break; } }
    this._hud.atualizar(dt); this.mundo.atualizar(dt); if (this._jogando && (this._tn = (this._tn || 0) - dt) <= 0) { this._tn = .7; const p = this.J.jogador?.pos; if (p) this.nevoa.revelar(p.x, p.z, 110); }
  }
  atalho(a) { if (this.pausado) return; a === 'pausa' ? this.pausa() : this.livro(a); }
  hud(s) { const v = s !== false && s !== null; if (v !== !!this._jogando) { this._jogando = v; this.mudouPilha(); } if (!v || !s) return; this.mundo.ouvir(); s = this.mundo.completar(s); const a = this.J.jogador?.alvoEliminar; if (a && s.contexto && !s.contexto.some(c => c.acao === 'eliminar')) s = { ...s, contexto: [{ acao: 'eliminar', texto: a.tipo === 'cima' ? 'Eliminar do alto' : 'Eliminar' }, ...s.contexto] }; this._hud.estado(s); }
  povo(id) { this.controles.povo(id, this.ponte.D.POVOS_JOGO?.[id]); }
  // ---- mundo
  alerta(pos, n, id) { this._hud.alerta(pos, n, id); }
  alvo(e, o) { if (e !== this._hud._al) this._hud.alvo(e, o); }
  danoNumero(p, n, o = {}) { const e = p.pos ? p : null, q = p.pos || p, i = typeof o === 'string' ? { tipo: o } : o || {}, jog = e && e === this.J.jogador; this._np ||= { x: 0, y: 0, z: 0 }; this._np.x = q.x; this._np.y = q.y + (e ? (e.altura || 1.8) * .85 : 0); this._np.z = q.z; const tipo = jog ? 'meu' : i.critico ? 'critico' : ['cura', 'bloqueado', 'texto', 'meu', 'critico', 'normal'].includes(i.tipo) ? i.tipo : 'normal'; this._hud.numero(this._np, n, tipo, i.elem); if (jog && (i.de?.pos || i.pos)) this.danoDirecao(i.de?.pos || i.pos, Math.min(1, n / ((e.vidaMax || 100) * .3))); }
  danoDirecao(p, f) { this._hud.direcao(p, f); }
  // aviso de golpe: brilho no alvo e no botão certo. 'ouro' pode aparar, 'vermelho' só esquiva, 'flecha' de longe
  avisoAtaque(ent, cor = 'ouro', seg = .5) { const h = this._hud, o = h.proj(ent.pos.x, ent.pos.y + (ent.altura || 1.8) + .25, ent.pos.z), a = [...o]; const e = el('golpe ' + cor, icone(cor === 'vermelho' ? 'esquiva' : cor === 'flecha' ? 'flecha' : 'bloquear'), h.e.nums); if (a[2]) e.style.transform = `translate3d(${a[0]}px,${a[1]}px,0)`; else { h.direcao(ent.pos, .2); } e.style.visibility = a[2] ? '' : 'hidden'; const b = this.controles.b[cor === 'ouro' ? 'bloquear' : 'esquiva']; b?.classList.add('agora'); clearTimeout(b?._ta); if (b) b._ta = setTimeout(() => b.classList.remove('agora'), seg * 1e3 + 120); setTimeout(() => e.remove(), seg * 1e3 + 100); }
  chefe(e) { if (e !== this._hud._ch) this._hud.chefe(e); }
  marcador(id, m) { this._hud.marcar(id, m); this.marcas ||= new Map(); m ? this.marcas.set(id, m) : this.marcas.delete(id); }
  aviso(a, o) { this._hud.aviso(typeof a === 'string' && o ? { texto: a, ...o } : a); }
  anuncio(t, s, i) { this._hud.anuncio(t, s, i); }
  dica(t, s) { this._hud.dica(t, s); }
  legenda(q, t, s) { this._hud.legenda(q, t, s); }
  revelar(x, z, r) { this.nevoa.revelar(x, z, r); }
  vibrar(p) { vibrar(p); }
  // ---- telas
  carregar(k, tx, op) { this.carga.abrir(op).progresso(k, tx); }
  fimCarregar() { return this.carga.fechar(); }
  menu(o) { this.hud(false); return T.menu(this, o); }
  criador(cfg) { return criador(this, cfg); }
  classe() { return T.classe(this); }
  pausa() { return this.topo ? Promise.resolve() : T.pausa(this); }
  opcoes(a) { return T.opcoes(this, a); }
  ajustarControles() { return ajustar(this); }
  creditos() { return T.creditos(this); }
  morte(o) { return T.morte(this, o); }
  dialogo(no) { return T.dialogo(this, no); }
  confirmar(...a) { return T.confirmar(this, ...a); }
  transicao(f, o) { return T.transicao(this, f, o); }
  livro(a) { return livro(this, a); }
  inventario() { return livro(this, 'inventario'); }
  habilidades() { return livro(this, 'habilidades'); }
  mapa() { return livro(this, 'mapa'); }
  missoes() { return livro(this, 'missoes'); }
  bestiario() { return livro(this, 'bestiario'); }
  loja(id) { return loja(this, id); }
  forja(onde) { return forja(this, onde); }
}
void Tela;
