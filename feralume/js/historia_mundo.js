// Liga a história ao mundo: personagens, objetos, inimigos pedidos pelas missões, conversa e objetivo na tela.
import { Pessoa } from './gente/pessoa.js';
import { Ser } from './ia.js';
import { NPCS } from './rpg/personagens.js';
import { posicaoDe } from './rpg/missoes.js';

export function ligarHistoria(J) {
  const { regras, ui, cena, q, construcoes: obras } = J;
  const npcs = new Map(), objetos = new Map();
  let segue = null, conversando = false, semente = 90;

  const chaoEm = (p, x, z) => p.y < -100 ? p.y : J.terreno.altura(x, z);
  async function por(id, lugar) {
    const d = NPCS[id], p = posicaoDe(lugar); if (!d || !p) return;
    let n = npcs.get(id);
    if (!n) {
      n = { id, pos: cena.position.clone(), ry: Math.PI, pessoa: null }; npcs.set(id, n);
      try { n.pessoa = await Pessoa.criar({ povo: d.povo, seed: semente++, roupa: d.conjunto, corpo: { idade: Math.min(.9, Math.max(0, ((d.idade || 25) - 20) / 55)) } }, { q, lod: 1 }); cena.add(n.pessoa.g); }
      catch (e) { console.warn('npc', id, e); npcs.delete(id); return; }
    }
    const k = npcs.size % 3; n.pos.set(p.x + 1.1 + k * .5, 0, p.z - .4 * k); n.pos.y = chaoEm(p, n.pos.x, n.pos.z);
  }
  function inimigos(a) {
    const p = a.lugar === 'aqui' ? J.jogador.pos : posicaoDe(a.lugar); if (!p) return;
    for (let i = 0; i < (a.qtd || 1); i++) {
      const x = p.x + Math.cos(i * 2.4) * 4, z = p.z + Math.sin(i * 2.4) * 4, s = new Ser(J, { x, y: chaoEm(p, x, z), z, time: 'rei' });
      s.tipoRpg = a.tipo;
      Pessoa.criar({ povo: 'humano', seed: semente++, roupa: 'soldado', armas: { d: 'espada' } }, { q, lod: 1 })
        .then(pe => { s.pessoa = pe; cena.add(pe.g); J.inimigos.push(s); }).catch(e => console.warn('inimigo', e));
    }
  }

  regras.em('acao', a => {
    switch (a.acao) {
      case 'abrirPorta': obras.porta(a.porta, a.aberta !== false); break;
      case 'falar': ui.legenda(NPCS[a.quem]?.nome || a.quem || '', a.texto, 5); break;
      case 'npc': por(a.npc, a.lugar); break;
      case 'acompanhar': segue = a.liga === false ? null : a.npc; break;
      case 'sumir': { const n = npcs.get(a.alvo); if (n) { n.pessoa?.dispose(); npcs.delete(a.alvo); } objetos.delete(a.alvo); break; }
      case 'objeto': { const p = posicaoDe(a.lugar); if (p) objetos.set(a.id, { id: a.id, x: p.x, y: p.y, z: p.z, texto: a.texto, qtd: a.qtd || 1 }); break; }
      case 'spawnar': inimigos(a); break;
    }
  });
  J.aoMorrer = s => regras.emitir('matou', { alvo: s.tipoRpg || 'soldado', nivel: s.nivel, furtivo: !!s.morteSilenciosa, lugar: s.lugar });

  const perto = (lista, raio) => {
    const P = J.jogador.pos; let m = null, d = raio;
    for (const o of lista) { const p = o.pos || o; if (Math.abs(p.y - P.y) > 2.5) continue; const k = Math.hypot(p.x - P.x, p.z - P.z); if (k < d) { d = k; m = o; } }
    return m;
  };
  async function conversar(n) {
    conversando = true; J.jogador.travarControle = true;
    try { await regras.missoes.falarCom(n.id, no => ui.dialogo(no)); }
    finally { ui.dialogo(null); J.jogador.travarControle = false; conversando = false; }
  }

  return {
    npcs, objetos,
    // devolve true se havia alguém ou algo da história ao alcance
    interagir() {
      if (conversando) return true;
      const n = perto(npcs.values(), 2.6); if (n) { conversar(n); return true; }
      const o = perto(objetos.values(), 2.2);
      if (o) { regras.emitir('interagiu', { alvo: o.id }); ui.aviso(o.texto || 'Feito.'); if (--o.qtd <= 0) objetos.delete(o.id); return true; }
      return false;
    },
    atualizar(dt) {
      const P = J.jogador.pos;
      for (const n of npcs.values()) {
        if (!n.pessoa) continue;
        const dx = P.x - n.pos.x, dz = P.z - n.pos.z, D = Math.hypot(dx, dz); let vel = 0;
        if (segue === n.id && D > 2.4) {
          if (D > 30) n.pos.set(P.x - 1.5, P.y, P.z - 1.5);
          else { vel = D > 6 ? 4 : 1.6; n.pos.x += dx / D * vel * dt; n.pos.z += dz / D * vel * dt; n.pos.y = P.y < -100 ? P.y : J.terreno.altura(n.pos.x, n.pos.z); }
        }
        if (D < 6 || vel) n.ry = Math.atan2(dx, dz);
        n.pessoa.g.visible = D < 60; if (D >= 60) continue;
        n.pessoa.g.position.copy(n.pos); n.pessoa.g.rotation.y = n.ry;
        n.pessoa.atualizar(dt, { vel: { x: 0, y: 0, z: vel, length: () => vel }, chao: true, giro: 0 }, J.fisica);
      }
    },
  };
}
