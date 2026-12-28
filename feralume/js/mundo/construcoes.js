// Junta Construções A (kit.js) e B. Uso: const c = new Construcoes({cena,terreno,fisica,q,renderer}); await c.carregar(prog); a cada quadro c.atualizar(dt, foco, ceu)
import * as THREE from 'three';
import { Kit, G, iluminarLocal, desativarLuzLocal } from './kit.js';
import * as A from './construcoes_a.js';
export { iluminarLocal };
export class Construcoes {
  constructor(ctx) { this.ctx = { ...ctx }; this.lugares = {}; this.pontos = []; this._l = { r: 0, g: 0, b: 0, ceu: 1, ao: 1, dx: 0, dy: 1, dz: 0 };
    // teto das texturas na placa de vídeo (pele 1024x2048 vira 512x1024) nos aparelhos comuns
    const c = ctx.renderer?.capabilities; if (c && ctx.q?.texMax) c.maxTextureSize = Math.min(c.maxTextureSize, ctx.q.texMax);
  }
  // op.so = ['masmorra', ...] carrega só estes; op.inicio = id que deve sair já erguido
  async carregar(prog, op = {}) {
    const X = this.ctx; X.kit = await Kit.obter(X.q || {}); prog?.(.5); X.lugares = {}; A.registrar(X); try { const B = await import('./construcoes_b.js'); B.registrar(X); this.B = B; } catch (e) { console.warn('construções B', e); }
    const ids = Object.keys(X.lugares).filter(i => !op.so || op.so.includes(i)); let n = 0; for (const id of ids) { try { const l = await X.lugares[id](X); this.lugares[id] = l; X.cena?.add(l.grupo); for (const p of l.pontos) { p.lugar ||= id; p.dados ||= {}; this.pontos.push(p); } } catch (e) { console.error('lugar', id, e); } prog?.(.5 + .4 * ++n / ids.length); await new Promise(r => setTimeout(r)); }
    if (op.inicio) await this.preparar(op.inicio); prog?.(1); return this;
  }
  preparar(id) { return this.lugares[id]?.lugar?.erguer?.(); } // ergue já (antes de teleportar para lá)
  atualizar(dt, foco, ceu) {
    G.tempo.value += dt; if (ceu) { if (ceu.vento) G.vento.value.copy(ceu.vento).clampLength(.3, 3); const ch = /chuva|tempestade/.test(ceu.clima || '') ? 1 : 0; G.chuva.value += (ch - G.chuva.value) * Math.min(1, dt * .12); }
    for (const id in this.lugares) this.lugares[id].atualizar(dt, foco, ceu);
    if (foco) { const r = this.luzEm(foco.x, foco.y + 1, foco.z), v = r?.volume; if (v !== this._v) { this._v = v; if (v && r.fonte) r.fonte.ativar(v); else desativarLuzLocal(); } this.dentro = r ? r.ceu < .3 : false; }
  }
  // luz assada num ponto: {r,g,b, dx,dy,dz (de onde vem), ceu 0..1, ao} ou null (campo aberto)
  luzEm(x, y, z) {
    for (const id in A.lugaresA) { const l = A.lugaresA[id]; if (l.estado !== 2 || Math.hypot(x - l.L.x, z - l.L.z) > l.L.r * 1.7) continue; const r = l.luzEm(x, y, z); if (r) { r.fonte = l.r; return r; } }
    const b = this.B?.luzEm?.(x, y, z); if (!b) return null; const o = this._l, f = b.fogo || 0; o.r = f; o.g = f * .55; o.b = f * .22; o.ceu = b.ceu;
    // Sylvaren é aldeia ao ar livre: sombra de copa e passarela não é interior (senão o sol apaga de dia)
    const E = this.lugares.elfos?.lugar?.L; if (E && Math.hypot(x - E.x, z - E.z) < E.r * 1.2) o.ceu = Math.max(o.ceu, .65);
    o.ao = 1; o.dx = o.dz = 0; o.dy = 1; o.volume = null; o.fonte = null; return o;
  }
  // abre/fecha porta, grade, portão, tampa de baú ou alavanca pelo id. devolve true se existe
  porta(id, aberta = true) { for (const k in this.lugares) { const l = this.lugares[k].lugar; if (l?.mover?.(id, aberta)) return true; } return false; }
  aberta(id) { for (const k in this.lugares) { const a = this.lugares[k].lugar?.abertas; if (a && id in a) return !!a[id]; } return false; }
}
