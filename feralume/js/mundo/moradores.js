// Moradores das vilas e cidades: nascem perto do jogador e têm uma rotina simples
// (trabalhar, andar, conversar, descansar, guardar) e reagem a quem passa ou a uma briga.
//  const m = J.moradores = ligarMoradores(J);   // depois de ligarHistoria(J)
//  m.atualizar(dt);                             // por quadro, fora de pausa
import * as THREE from 'three';
import { Pessoa } from '../gente/pessoa.js';
import { LUGARES } from '../mapa.js';

const VILAS = ['refugio', 'valdouro', 'porto', 'elfos', 'anoes', 'satiros', 'centauros', 'lupinos', 'minotauros', 'harpias', 'nagas', 'chacais', 'banshees'];
const MAX = { baixa: 6, media: 10, alta: 18, ultra: 24 };
const ROUPA = { elfo: 'sylvaren', anao: 'korrun', satiro: 'andarilho', centauro: 'rota', naga: 'nhal', chacal: 'anhur', minotauro: 'caldeira', lupino: 'matilha', harpia: 'noite', banshee: 'luto' };
const CIVIS = ['camponio', 'camponio', 'andarilho', 'mercador', 'erudito', 'mateiro'];
const GUARDAS = /guarda|vigia/;
// ofício -> [gesto em laço, ferramenta na mão]
const OFICIO = {
  ferreiro: ['martelar', 'martelo_korrun'], mestre_ferreiro: ['martelar', 'martelo_korrun'], minerador: ['martelar', 'martelo_korrun'],
  taverneiro: ['mexer_panela'], padeiro: ['mexer_panela'], cozinheiro: ['mexer_panela'], herbalista: ['mexer_panela'], oleiro: ['mexer_panela'],
  campones: ['varrer'], estivador: ['cortar_lenha', 'machado_lenha'], lenhador: ['cortar_lenha', 'machado_lenha'],
  peixeiro: ['afiar'], peixeira: ['afiar'], armeiro: ['afiar'], cacador: ['afiar'],
};
const COMERCIO = /mercador|fruteiro|tecelao|alfaiate|oleiro|padeiro|armeiro|herbalista|vinhateiro|peixeir/;
const FALAS = {
  comum: ['Bom dia.', 'Cuidado com a poça.', 'Viu os soldados na estrada?', 'Pão está caro este mês.', 'Se for comprar, pechinche.', 'Dizem que as torres acenderam.'],
  guarda: ['Sem confusão por aqui.', 'Guarde essa arma.', 'Estou de olho.', 'A noite foi calma.'],
  comercio: ['Venha ver, sem compromisso!', 'Fresquinho, chegou hoje.', 'Preço de amigo.'],
};

export function ligarMoradores(J) {
  const { cena, q, construcoes: obras, ui } = J;
  const vivos = new Map(), v = new THREE.Vector3(), cabeca = new THREE.Vector3();
  let t = 0, tPovoar = 0, tFala = 8, criando = false, quadro = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0];
  const semente = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---------- chão e caminho ----------
  const piso = (x, z, y) => Math.max(J.terreno.altura(x, z), J.fisica.chao(x, z, y, .5, .12).y);
  // anda em linha reta sem degrau, parede nem água? devolve a altura no fim ou null
  function caminho(a, x, z) {
    const d = Math.hypot(x - a.x, z - a.z), n = Math.ceil(d / .4); let y = a.y;
    for (let i = 1; i <= n; i++) {
      const px = a.x + (x - a.x) * i / n, pz = a.z + (z - a.z) * i / n, h = piso(px, pz, y);
      if (Math.abs(h - y) > .45 || (J.terreno.agua?.(px, pz) ?? -1e9) > h + .1) return null;
      const p = { x: px, y: h, z: pz }; J.fisica.empurrar(p, .3, 1.7, .5); if (Math.hypot(p.x - px, p.z - pz) > .08) return null;
      y = h;
    }
    return y;
  }
  function sortear(centro, de, raio) {
    for (let i = 0; i < 6; i++) {
      const a = rnd(0, 6.283), r = rnd(1.5, raio), x = centro.x + Math.sin(a) * r, z = centro.z + Math.cos(a) * r, y = caminho(de, x, z);
      if (y !== null && Math.abs(y - centro.y) < 1.5) return { x, y, z };
    }
    return null;
  }

  // ---------- quem mora onde ----------
  const planos = new Map();
  function plano(L) {
    if (planos.has(L.id)) return planos.get(L.id);
    const pts = obras.pontos.filter(p => p.lugar === L.id), r = semente(Math.abs(L.x * 13 + L.z * 7 | 0) + 1), lista = [];
    const gente = pts.filter(p => p.tipo === 'npc' && !/^mestre_|lider/.test(p.dados.papel || ''));
    const povoDaqui = pts.find(p => p.tipo === 'npc' && p.dados.povo)?.dados.povo || L.povo || 'humano';
    gente.forEach((p, i) => lista.push({ id: `${L.id}:${i}`, p, papel: p.dados.papel || 'morador', povo: p.dados.povo || povoDaqui, fixo: true }));
    // transeuntes: passeiam perto dos postos de trabalho
    const bases = pts.filter(p => p.tipo === 'npc'), n = L.tipo === 'cidade' ? 14 : 6;
    for (let i = 0; i < n && bases.length; i++) {
      const b = bases[r() * bases.length | 0];
      for (let k = 0; k < 8; k++) {
        const a = r() * 6.283, d = 2 + r() * 5, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d, y = caminho(b, x, z);
        if (y === null) continue;
        lista.push({ id: `${L.id}:t${i}`, p: { x, y, z, ry: a, dados: {} }, papel: i % 5 === 4 ? 'crianca' : 'transeunte', povo: povoDaqui }); break;
      }
    }
    // guardas em ronda
    pts.filter(p => p.tipo === 'patrulha' && p.dados.rota?.length > 1).forEach((p, i) => {
      const [x, z] = p.dados.rota[0]; lista.push({ id: `${L.id}:g${i}`, p: { x, y: p.y, z, ry: 0, dados: {} }, papel: 'guarda', povo: povoDaqui, rota: p.dados.rota });
    });
    planos.set(L.id, lista); return lista;
  }

  // lugar já ocupado por um personagem da história
  const ocupado = p => { for (const n of J.historia?.npcs.values() || []) if (Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 1.1 && Math.abs(n.pos.y - p.y) < 2) return true; return false; };

  async function nascer(d) {
    const r = semente([...d.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1), guarda = GUARDAS.test(d.papel);
    const roupa = ROUPA[d.povo] || (guarda ? 'miliciano' : COMERCIO.test(d.papel) ? 'mercador' : d.papel === 'nobre' ? 'nobre' : CIVIS[r() * CIVIS.length | 0]);
    const [gesto, ferramenta] = OFICIO[d.papel] || [];
    const cfg = { povo: d.povo, seed: 200 + (r() * 5000 | 0), roupa, corpo: { fem: r() < .45 && !guarda ? 1 : 0, idade: r() * .8 }, armas: guarda ? { d: 'lanca_guarda' } : ferramenta ? { d: ferramenta } : {} };
    const pessoa = await Pessoa.criar(cfg, { q, lod: 1 });
    if (d.papel === 'crianca') pessoa.g.scale.setScalar(.66);
    const m = { ...d, pessoa, guarda, gesto, pos: new THREE.Vector3(d.p.x, d.p.y, d.p.z), casa: { x: d.p.x, y: d.p.y, z: d.p.z }, ry: d.p.ry || 0, ryCasa: d.p.ry || 0, estado: '', t: 0, alvo: null, par: null, i: 1, vel: { x: 0, y: 0, z: 0, length() { return Math.abs(this.z); } } };
    if (d.fixo) m.pos.y = m.casa.y = piso(m.pos.x, m.pos.z, m.pos.y + .2);
    pessoa.g.position.copy(m.pos); pessoa.g.rotation.y = m.ry; cena.add(pessoa.g);
    mudar(m, d.rota ? 'ronda' : d.fixo ? 'posto' : 'parado');
    if (d.p.dados.pose === 'sentar') { m.sentado = true; mudar(m, 'descansar'); }
    return m;
  }
  function sumir(id) { const m = vivos.get(id); if (!m) return; m.pessoa.dispose(); vivos.delete(id); }

  // ---------- rotina ----------
  function mudar(m, estado, alvo = null) {
    const a = m.pessoa.anim; a?.parar(); m.estado = estado; m.alvo = alvo; m.vel.z = 0;
    m.t = estado === 'posto' ? rnd(10, 25) : estado === 'conversar' ? rnd(7, 13) : estado === 'descansar' ? rnd(12, 25) : rnd(3, 8);
    if (estado === 'posto' && m.gesto) a?.tocar(m.gesto, { loop: true });
    else if (estado === 'descansar') a?.tocar('sentar_parado', { loop: true }) || a?.tocar('sentar');
    else if (estado === 'conversar') { a?.tocar('conversar', { loop: true }); m.pessoa.falar(m.t * .6); }
  }
  function decidir(m, noite) {
    if (m.sentado) return mudar(m, 'descansar');
    const r = Math.random();
    // quem vende fica atrás do balcão (é ali que a loja abre)
    if (m.fixo && (COMERCIO.test(m.papel) || GUARDAS.test(m.papel) || /taverneiro|devoto|bebado/.test(m.papel))) return mudar(m, 'posto');
    if (m.fixo && m.estado !== 'posto' && (m.gesto || r < .5)) {
      if (Math.hypot(m.pos.x - m.casa.x, m.pos.z - m.casa.z) < .3) return mudar(m, 'posto');
      if (caminho(m.pos, m.casa.x, m.casa.z) !== null) return mudar(m, 'voltar', { ...m.casa });
    }
    if (!noite && r < .45 && !m.guarda && !COMERCIO.test(m.papel)) {
      for (const o of vivos.values()) {
        const d = o.pos.distanceTo(m.pos);
        if (o === m || o.guarda || o.sentado || COMERCIO.test(o.papel) || d > 9 || d < 1 || !/parado|andar/.test(o.estado)) continue;
        const k = (d - 1.1) / d, x = m.pos.x + (o.pos.x - m.pos.x) * k, z = m.pos.z + (o.pos.z - m.pos.z) * k, y = caminho(m.pos, x, z);
        if (y === null) continue;
        mudar(o, 'esperar'); o.t = 8; o.par = m; m.par = o; return mudar(m, 'aproximar', { x, y, z });
      }
    }
    if (r < .58 && m.estado !== 'descansar' && !m.fixo && !m.guarda) return mudar(m, 'descansar');
    const alvo = sortear(m.casa, m.pos, m.fixo ? 4 : 9);
    return mudar(m, alvo ? 'andar' : 'parado', alvo);
  }
  function andarAte(m, x, z, dt, vel) {
    const dx = x - m.pos.x, dz = z - m.pos.z, d = Math.hypot(dx, dz);
    if (d < .2) return true;
    const p = { x: m.pos.x + dx / d * Math.min(d, vel * dt), y: m.pos.y, z: m.pos.z + dz / d * Math.min(d, vel * dt) };
    J.fisica.empurrar(p, .28, 1.7, .5); p.y = piso(p.x, p.z, m.pos.y);
    const andou = Math.hypot(p.x - m.pos.x, p.z - m.pos.z);
    m.ry = Math.atan2(dx, dz); m.vel.z = vel; m.pos.x = p.x; m.pos.z = p.z; m.pos.y += (p.y - m.pos.y) * Math.min(1, dt * 12);
    return andou < vel * dt * .2;
  }
  const olharPara = (m, p) => { m.ry = Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };

  function pensar(m, dt, noite, briga) {
    const P = J.jogador.pos, D = Math.hypot(P.x - m.pos.x, P.z - m.pos.z);
    m.t -= dt; m.vel.z = 0;
    // briga por perto: guarda corre para lá, o resto foge
    if (briga && D < 22 && !/fugir|alerta/.test(m.estado)) { mudar(m, m.guarda ? 'alerta' : 'fugir'); m.t = rnd(4, 7); }
    switch (m.estado) {
      case 'fugir': {
        const dx = m.pos.x - P.x, dz = m.pos.z - P.z, k = D || 1;
        if (D < 14) andarAte(m, m.pos.x + dx / k * 3, m.pos.z + dz / k * 3, dt, 3.6); else olharPara(m, P);
        break;
      }
      case 'alerta': if (D > 4) andarAte(m, P.x, P.z, dt, 2.6); else olharPara(m, P); break;
      case 'andar': case 'voltar': case 'aproximar': {
        const chegou = andarAte(m, m.alvo.x, m.alvo.z, dt, m.papel === 'crianca' ? 2.6 : 1.15);
        if (!chegou) { if (m.t < -12) mudar(m, 'parado'); break; }
        if (m.estado === 'voltar') { m.ry = m.ryCasa; mudar(m, 'posto'); }
        else if (m.estado === 'aproximar' && m.par && vivos.has(m.par.id)) { const o = m.par; mudar(m, 'conversar'); mudar(o, 'conversar'); o.t = m.t; olharPara(o, m.pos); olharPara(m, o.pos); }
        else mudar(m, 'parado');
        return;
      }
      case 'ronda': {
        const [x, z] = m.rota[m.i % m.rota.length];
        if (andarAte(m, x, z, dt, 1.1)) m.i++;
        return;
      }
      case 'posto': m.ry = m.ryCasa; if (D < 3 && !m.gesto) olharPara(m, P); break;
    }
    if (m.t <= 0) {
      if (m.rota) mudar(m, 'ronda'); else decidir(m, noite);
    }
  }

  // cumprimento de quem passa perto
  function cumprimentar(m) {
    const de = m.guarda ? FALAS.guarda : COMERCIO.test(m.papel) ? FALAS.comercio : FALAS.comum;
    ui.legenda?.(m.guarda ? 'Guarda' : COMERCIO.test(m.papel) ? 'Comerciante' : 'Morador', um(de), 3);
    m.pessoa.falar(1.6); if (/posto|parado/.test(m.estado) && !m.gesto) m.pessoa.anim?.tocar('acenar'); tFala = rnd(18, 32);
  }

  // ---------- quem entra e sai de cena (um nascimento por vez) ----------
  function povoar(noite) {
    const P = J.jogador.pos, dist = p => Math.hypot(p.x - P.x, p.z - P.z), max = MAX[q?.nivel] || 12;
    const perto = [];
    if (P.x < 2500) for (const L of LUGARES) {
      if (!VILAS.includes(L.id) || Math.hypot(L.x - P.x, L.z - P.z) > L.r * 1.3 + 40) continue;
      for (const d of plano(L)) {
        const k = dist(vivos.get(d.id)?.pos || d.p);
        if (k > 60 || (noite && d.papel === 'transeunte') || (noite && d.papel === 'crianca') || (!d.rota && ocupado(d.p))) continue;
        perto.push([k - (d.fixo ? 3 : 0) - (vivos.has(d.id) ? 6 : 0), d]);
      }
    }
    perto.sort((a, b) => a[0] - b[0]); perto.length = Math.min(perto.length, max);
    const quer = new Set(perto.map(x => x[1].id));
    for (const [id, m] of vivos) if (!quer.has(id) && (dist(m.pos) > 25 || !m.rota && ocupado(m.casa))) sumir(id);
    if (criando || vivos.size >= max) return;
    const novo = perto.find(([, d]) => !vivos.has(d.id))?.[1];
    if (!novo) return;
    criando = true;
    nascer(novo).then(m => vivos.set(novo.id, m)).catch(e => console.warn('morador', novo.id, e)).finally(() => { criando = false; });
  }

  return {
    vivos,
    atualizar(dt) {
      if (!J.jogador) return;
      t += dt; quadro++; tFala -= dt;
      const P = J.jogador.pos, h = J.ceu?.hora ?? 12, noite = h < 5.5 || h > 20.5, briga = !!J.jogador.emCombate;
      if ((tPovoar -= dt) <= 0) { tPovoar = .35; povoar(noite); }
      let i = 0;
      for (const m of vivos.values()) {
        const D = Math.hypot(P.x - m.pos.x, P.z - m.pos.z), g = m.pessoa.g; i++;
        g.visible = D < 55; if (!g.visible) continue;
        // sombra só de quem está perto (na baixa, nenhuma): cada boneco custa várias chamadas a mais
        const sombra = q?.nivel !== 'baixa' && D < 18; if (sombra !== m.sombra) { m.sombra = sombra; g.traverse(o => { if (o.isMesh) o.castShadow = sombra; }); }
        pensar(m, dt, noite, briga);
        g.position.copy(m.pos);
        let a = m.ry - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 8);
        if (tFala <= 0 && !briga && !J.historia?.falando?.() && !J.cinema?.ativo && !ui._hud?.e.leg.classList.contains('on') && D < 2.6 && Math.abs(P.y - m.pos.y) < 1.5) cumprimentar(m);
        // longe anima a um terço da taxa
        const passo = D < 22 ? 1 : 3; m.acum = (m.acum || 0) + dt;
        if ((quadro + i) % passo) continue;
        cabeca.set(P.x, P.y + 1.6, P.z);
        m.pessoa.atualizar(m.acum, { vel: m.vel, chao: true, giro: 0, olhar: D < 5 && m.estado !== 'conversar' ? v.copy(cabeca) : null }, J.fisica); m.acum = 0;
      }
    },
  };
}
