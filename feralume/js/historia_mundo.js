// Liga a história ao mundo: personagens, objetos, quadro de avisos, inimigos e caça pedidos pelas missões,
// conversa, marcadores, recompensas, encontros fora da história, salvar e continuar.
//  const historia = J.historia = ligarHistoria(J);
//  historia.comecar(cfg, povo)   // jogo novo, ou o salvo se J.continuar === true
//  historia.interagir()          // true se havia algo da história ao alcance
//  historia.atualizar(dt)        // por quadro (fora de pausa)
//  historia.renascer()           // depois de morrer: volta ao último ponto seguro
//  Animais: J.criarFera?.(especie, {q, seed}) -> Fera (CONTRATO.md). Sem ela, usa js/feras ou o modelo parado.
//  Quem criar bicho de caça por fora: new Ser(...) com s.tipoRpg = id de INIMIGOS; J.aoMorrer já avisa as regras.
import * as THREE from 'three';
import { Pessoa } from './gente/pessoa.js';
import { Ser } from './ia.js';
import { LUGARES, REGIOES } from './mapa.js';
import { NPCS } from './rpg/personagens.js';
import { posicaoDe } from './rpg/missoes.js';
import { INIMIGOS } from './rpg/inimigos.js';
import { ITENS } from './rpg/itens.js';
import { LOJAS } from './rpg/economia.js';
import { CENAS, DICAS } from './rpg/historia.js';

const LUG = Object.fromEntries(LUGARES.map(l => [l.id, l]));
const QUADROS = ['valdouro', 'refugio']; // onde há mural de contratos
const CLIMA = { limpo: 'limpo', chuva: 'chuva', tempestade: 'tempestade', neblina: 'neblina', neve: 'neve', areia: 'areia' };
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function ligarHistoria(J) {
  const { regras, ui, cena, q, construcoes: obras } = J;
  const npcs = new Map(), objetos = new Map(), marcas = new Map();
  let segue = null, conversando = false, semente = 90, tLento = 0, tSalvar = 0, tEvento = 90, escondido = 0, evento = null, seguro = null;
  let classePendente = false, ctxAnt = '';
  const falas = []; let tFala = 7; // a legenda de abertura do jogo fica 7 s
  const M = () => regras.missoes;
  const dentro = () => J.jogador.pos.x > 2500;

  // ---------- chão, falas ----------
  function chaoEm(x, z, y) {
    if (x > 2500) { const c = J.fisica.chao(x, z, y + .5, .2).y; return c > -900 ? c : y; }
    return J.terreno.altura(x, z);
  }
  const dizer = (quem, texto, seg) => { if (texto) falas.push({ quem: NPCS[quem]?.nome || quem || '', texto: M().texto(texto), seg: seg || Math.min(8, 2.5 + texto.length * .045) }); };
  const tocarCena = id => { for (const p of CENAS[id]?.planos || []) dizer(p.quem, p.texto, Math.min(p.dur, 7)); };

  // ---------- desenhos simples ----------
  const geoJoia = new THREE.OctahedronGeometry(.13), geoAnel = new THREE.RingGeometry(.32, .4, 28).rotateX(-Math.PI / 2);
  const matOuro = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#c8801a', emissiveIntensity: 1.4, roughness: .35, metalness: .4 });
  const matAnel = new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
  const marcaObjeto = () => { const g = new THREE.Group(), j = new THREE.Mesh(geoJoia, matOuro), a = new THREE.Mesh(geoAnel, matAnel); j.position.y = .75; a.position.y = .03; g.add(a, j); g.userData.joia = j; return g; };
  const sinais = {};
  function sinal(txt) {
    if (!sinais[txt]) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#2a1a06'; x.fillStyle = '#ffd36a'; x.strokeText(txt, 32, 34); x.fillText(txt, 32, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sinais[txt] = new THREE.SpriteMaterial({ map: t, depthWrite: false }); }
    const s = new THREE.Sprite(sinais[txt]); s.scale.set(.45, .45, 1); return s;
  }
  function mural() {
    const g = new THREE.Group(), madeira = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: .9 }), papel = new THREE.MeshStandardMaterial({ color: '#d9c9a0', roughness: .95 });
    const caixa = (m, l, a, p, x, y, z, rz = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), m); k.position.set(x, y, z); k.rotation.z = rz; k.castShadow = true; g.add(k); };
    for (const s of [-1, 1]) caixa(madeira, .12, 2.1, .12, s * .8, 1.05, 0);
    caixa(madeira, 1.7, 1, .07, 0, 1.4, 0); caixa(madeira, 2, .12, .3, 0, 2.06, 0);
    for (let i = 0; i < 6; i++) caixa(papel, .34, .36, .02, -.5 + (i % 3) * .5, 1.62 - (i / 3 | 0) * .44, .05, (hash('p' + i) % 9 - 4) * .03);
    return g;
  }

  // ---------- personagens ----------
  function vagaDe(lugar, id) {
    const p = posicaoDe(lugar), L = LUG[lugar];
    if (!L) return { x: p.x + 1.1 + (hash(id) % 3) * .45, y: p.y, z: p.z - (hash(id) % 2) * .5 };
    const pts = obras.pontos.filter(o => o.lugar === lugar && o.tipo === 'npc');
    const usados = [...npcs.values()].filter(n => n.lugar === lugar).length;
    if (pts[usados]) return pts[usados];
    const a = usados * 2.4 + 1, r = 5 + usados * .8;
    return { x: p.x + Math.cos(a) * r, y: p.y, z: p.z + Math.sin(a) * r };
  }
  async function por(id, lugar, auto = false) {
    const d = NPCS[id]; if (!d || !posicaoDe(lugar)) return;
    let n = npcs.get(id);
    if (n && n.lugar === lugar) { n.auto &&= auto; return; }
    const novo = !n; if (novo) { n = { id, pos: new THREE.Vector3(), ry: Math.PI, pessoa: null, sinal: null, txt: '' }; }
    const v = vagaDe(lugar, id); n.lugar = lugar; n.auto = auto; n.pos.set(v.x, chaoEm(v.x, v.z, v.y), v.z); n.casaRy = v.ry ?? Math.atan2(posicaoDe(lugar).x - v.x, posicaoDe(lugar).z - v.z); n.ry = n.casaRy;
    npcs.set(id, n); if (!novo) return;
    try {
      if (id === 'quadro') { const g = mural(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
      else if (d.povo && d.povo !== 'dragao') n.pessoa = await Pessoa.criar({ povo: d.povo, seed: semente++, roupa: d.conjunto, corpo: { idade: Math.min(.9, Math.max(0, ((d.idade || 25) - 20) / 55)) } }, { q, lod: 1 });
      else { const g = marcaObjeto(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
    } catch (e) { console.warn('npc', id, e); const g = marcaObjeto(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
    if (npcs.get(id) !== n) { n.pessoa.dispose?.(); return; }
    n.pessoa.g.position.copy(n.pos); n.pessoa.g.rotation.y = n.ry; cena.add(n.pessoa.g);
  }
  function tirarNpc(id) { const n = npcs.get(id); if (!n) return; if (n.sinal) n.sinal.removeFromParent(); n.pessoa?.dispose?.(); n.pessoa?.g.removeFromParent(); npcs.delete(id); }

  // ---------- inimigos e bichos ----------
  const corpos = new Map();
  async function corpoDeFera(especie, seed) {
    if (J.criarFera) { const f = await J.criarFera(especie, { q, seed }); if (f) return f; }
    try {
      const m = await import('./feras/monstros/especies.js');
      if (m.ESPECIES[especie]) { await m.carregar([m.ESPECIES[especie].modelo || especie]); return m.criar(especie, { q, seed }); }
    } catch (e) { console.warn('monstro', especie, e); }
    try {
      const { Fera } = await import('./feras/fera.js');
      if (Fera.ESPECIES[especie]) { await Fera.carregar([especie]); return new Fera(especie, { q, seed }); }
    } catch { /* sem js/feras/fera.js: modelo parado abaixo */ }
    return feraParada(especie);
  }
  async function feraParada(especie) {
    const nome = /javali/.test(especie) ? 'javali' : /urso/.test(especie) ? 'urso' : /cervo|bode/.test(especie) ? 'cervo' : /rato|caranguejo|escorpiao|corvo/.test(especie) ? 'rato' : 'lobo';
    if (!corpos.has(nome)) corpos.set(nome, (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }, { clone }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'), import('three/addons/utils/SkeletonUtils.js')]);
      const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(`../assets/feras/mamiferos/${nome}.glb`, import.meta.url).href);
      return () => clone(g.scene);
    })());
    const m = (await corpos.get(nome))(), g = new THREE.Group(); g.add(m); let t = 0, queda = 0;
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } if (/lod[12]/i.test(o.name) || o.name === 'corpo1' || o.name === 'pelo') o.visible = false; });
    if (/gigante/.test(especie) && !/rato/.test(especie)) m.scale.setScalar(1.45);
    return { g, atualizar(dt, o) { const v = Math.hypot(o.vel?.x || 0, o.vel?.z || 0); t += dt * (2 + v * 3); queda += ((o.morto ? 1 : 0) - queda) * Math.min(1, dt * 6); m.position.y = o.morto ? .2 * queda : Math.abs(Math.sin(t)) * Math.min(.12, v * .03); m.rotation.x = Math.sin(t) * Math.min(.08, v * .02); m.rotation.z = queda * 1.45; }, dispose: () => g.removeFromParent() };
  }
  const armaDe = I => { const a = ITENS[I.arma]?.arma || I.arma || ''; return /lanca/.test(a) ? 'lanca' : /arco/.test(a) ? 'arco' : /machado/.test(a) ? 'machado' : 'espada'; };
  async function criarInimigo(tipo, x, y, z, extra = {}) {
    const I = INIMIGOS[tipo] || INIMIGOS.soldado, bicho = I.fera, chefe = I.ia === 'chefe' || I.tags.includes('chefe'), presa = I.ia === 'passivo';
    let nivel = regras.e.nivel; try { nivel = regras.nivelInimigo(tipo, J.terreno.bioma?.(x, z) || 'campina'); } catch { /* região sem faixa */ }
    const vida = Math.round(100 * Math.min(chefe ? 6 : 4, I.vida || 1) * (extra.elite ? 1.5 : 1));
    const comp = chefe ? 'chefe' : presa ? 'presa' : bicho ? 'fera' : I.ia === 'distancia' ? 'arqueiro' : I.ia === 'apoio' ? 'mago' : 'guarda';
    const s = new Ser(J, { x, y, z, time: bicho ? 'fera' : 'rei', nivel, nome: extra.apelido || I.nome, d: { vida, dano: 12 * (I.dano || 1) * (bicho ? .8 : 1), arma: bicho ? 'nenhuma' : armaDe(I), comportamento: comp, vel: { correr: Math.min(8, I.vel || 4.6), andar: 1.35 }, visao: presa ? 30 : 22, territorio: 10 } });
    s.tipoRpg = tipo; s.origem = extra.origem; s.fixoLugar = extra.lugar;
    if (tipo === 'boneco_treino') s.time = 'rei', s.d.comportamento = 'neutro';
    J.inimigos.push(s);
    try {
      if (bicho) {
        const f = await corpoDeFera(I.fera, semente++); s.fera = f; s.especie = I.especie || I.fera; s.raio = Math.max(.3, f.raio || (/rato|corvo/.test(I.fera) ? .3 : .55)); s.altura = f.altura || (/rato|corvo/.test(I.fera) ? .5 : 1.1); cena.add(f.g);
      } else {
        const base = { povo: I.povo || 'humano', seed: semente++, roupa: I.conjunto || 'soldado', armas: { d: armaDe(I) } };
        s.pessoa = await Pessoa.criar(base, { q, lod: 1 }).catch(() => Pessoa.criar({ povo: 'humano', seed: base.seed, roupa: 'soldado', armas: { d: 'espada' } }, { q, lod: 1 }));
        cena.add(s.pessoa.g);
      }
    } catch (e) { console.warn('inimigo', tipo, e); }
    return s;
  }
  function tirarSer(s) { const i = J.inimigos.indexOf(s); if (i >= 0) J.inimigos.splice(i, 1); (s.pessoa || s.fera)?.g.removeFromParent(); (s.pessoa || s.fera)?.dispose?.(); }
  // onde fica um 'lugar' de ação: o ponto pedido ou, num evento, um ponto fixo à frente do jogador
  function ondeAcao(lugar) {
    if (lugar !== 'aqui') return posicaoDe(lugar);
    const P = J.jogador.pos;
    if (evento && !evento.ponto) { const a = J.jogador.ry || 0; evento.ponto = { x: P.x + Math.sin(a) * 30, y: P.y, z: P.z + Math.cos(a) * 30, r: 8 }; }
    return evento?.ponto || { x: P.x + 8, y: P.y, z: P.z + 8, r: 8 };
  }
  function espalhar(p, i, raio) {
    const a = i * 2.4 + .5, r = p.x > 2500 ? Math.min(raio, 1.6) : raio, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r * (p.x > 2500 ? .45 : 1);
    return { x, y: chaoEm(x, z, p.y), z };
  }
  function inimigos(a) {
    const p = ondeAcao(a.lugar); if (!p) return;
    for (let i = 0; i < (a.qtd || 1); i++) { const v = espalhar(p, i + (hash(a.tipo) % 5), 4); criarInimigo(a.tipo, v.x, v.y, v.z, { elite: a.elite, apelido: a.apelido, origem: a.origem, lugar: a.lugar }); }
  }

  // ---------- objetos da história ----------
  function objeto(a) {
    const p = ondeAcao(a.lugar); if (!p) return;
    const fixo = obras.pontos.find(o => o.dados?.id === a.id); // coisa que já existe no cenário
    const v = fixo || espalhar(p, hash(a.id) % 7, LUG[a.lugar] ? 3.5 : 1.2);
    objetos.get(a.id)?.g.removeFromParent();
    const g = marcaObjeto(); g.position.set(v.x, fixo ? v.y - .6 : v.y, v.z); cena.add(g);
    objetos.set(a.id, { id: a.id, x: v.x, y: v.y, z: v.z, g, texto: a.texto, qtd: a.qtd || 1, evento: a.evento || 'interagiu', origem: a.origem });
  }
  function usarObjeto(o) {
    if (o.fazer) { o.fazer(); o.qtd = 0; } else { regras.emitir(o.evento, { alvo: o.id, qtd: 1 }); ui.aviso(o.texto || 'Feito.'); --o.qtd; }
    ui.som?.('ui_confirmar');
    if (o.qtd <= 0) { o.g.removeFromParent(); if (objetos.get(o.id) === o) objetos.delete(o.id); }
  }

  // ---------- ações das missões ----------
  regras.em('acao', a => {
    switch (a.acao) {
      case 'abrirPorta': obras.porta(a.porta, a.aberta !== false); break;
      case 'falar': dizer(a.quem, a.texto); break;
      case 'npc': por(a.npc, a.lugar); break;
      case 'acompanhar': segue = a.liga === false ? null : a.npc; break;
      case 'sumir': tirarNpc(a.alvo); objetos.get(a.alvo)?.g.removeFromParent(); objetos.delete(a.alvo); break;
      case 'objeto': objeto(a); break;
      case 'spawnar': inimigos(a); break;
      case 'cena': tocarCena(a.cena); break;
      case 'dica': if (DICAS[a.dica]) ui.dica?.(DICAS[a.dica], 9); break;
      case 'clima': J.ceu?.definirClima?.(CLIMA[a.tipo] || 'limpo', 6); break;
      case 'hora': if (J.ceu) J.ceu.hora = a.hora; break;
      case 'musica': J.som?.musica?.(a.estado); break;
      case 'levar': { const p = posicaoDe(a.lugar); if (p) ui.transicao(async () => { if (p.x > 2500) await obras.preparar('masmorra'); else await obras.preparar(a.lugar); J.jogador.teleportar(p.x, chaoEm(p.x, p.z, p.y), p.z, 0); }); break; }
      case 'escolherClasse': if (!a.classe) classePendente = true; else regras.escolherClasse(a.classe); break;
      case 'final': if (a.final) { dizer('', a.final.titulo, 5); for (const t of a.final.paragrafos) dizer('', t, 9); } break;
      case 'salvar': salvar(); break;
    }
  });

  // ---------- recompensas e avisos ----------
  const premioTexto = R => [R.xp && `${R.xp} de experiência`, R.ouro && `${R.ouro} de ouro`, ...Object.entries(R.itens || {}).map(([i, n]) => `${n > 1 ? n + '× ' : ''}${ITENS[i]?.nome || i}`)].filter(Boolean).join(', ');
  regras.em('missao', d => {
    if (d.estado === 'nova') ui.anuncio?.(d.nome, d.tipo === 'principal' ? 'Nova missão' : d.tipo === 'contrato' ? 'Contrato aceito' : d.tipo === 'evento' ? 'Algo na estrada' : 'Missão aceita');
    else { ui.anuncio?.(d.nome, 'Missão cumprida'); const t = premioTexto(d.recompensa || {}); if (t) ui.aviso({ titulo: 'Recompensa', texto: t }); if (evento?.id === d.id) evento = null; tSalvar = 29; }
  });
  regras.em('objetivo', d => { if (d.total > 1 || d.feito) ui.aviso(`${d.feito ? '✓ ' : ''}${d.texto}${d.total > 1 ? ` (${d.qtd}/${d.total})` : ''}`); });
  regras.em('nivel', d => ui.anuncio?.(`Nível ${d.nivel}`, 'Você ficou mais forte'));
  regras.em('descobriu', d => { const L = LUG[d.lugar]; if (L) ui.anuncio?.(L.nome, 'Lugar descoberto'); });
  regras.em('saque', s => { const t = [s.ouro && `${s.ouro} de ouro`, ...(s.itens || []).map(x => `${x.qtd > 1 ? x.qtd + '× ' : ''}${ITENS[x.id]?.nome || x.id}`)].filter(Boolean).join(', '); if (t) ui.aviso({ titulo: 'Você pegou', texto: t }); });

  // morte de inimigo ou de caça
  const POR_ESPECIE = {}; for (const [id, I] of Object.entries(INIMIGOS)) if (I.fera) { POR_ESPECIE[I.fera] ||= id; if (I.especie) POR_ESPECIE[I.especie] ||= id; }
  J.aoMorrer = (s, i) => {
    if (s.avisouMorte) return; s.avisouMorte = true;
    if (i?.de && i.de !== J.jogador && i.de.time === 'fera') return; // bicho que matou bicho não conta
    const alvo = s.tipoRpg || POR_ESPECIE[s.especie] || (s.pos.x > 2500 ? 'guarda_cela' : 'soldado');
    regras.emitir('matou', { alvo, nivel: s.nivel > 1 ? s.nivel : undefined, furtivo: !!i?.silencioso, lugar: s.fixoLugar, pos: s.pos });
  };

  // ---------- conversa ----------
  async function conversar(n) {
    conversando = true; J.jogador.travarControle = true;
    try { await M().falarCom(n.id, no => ui.dialogo(no)); }
    catch (e) { console.warn('conversa', n.id, e); }
    finally { ui.dialogo(null); J.jogador.travarControle = false; conversando = false; }
  }

  // ---------- o que está ao alcance ----------
  const perto = (lista, raio) => {
    const P = J.jogador.pos; let m = null, d = raio;
    for (const o of lista) { const p = o.pos || o; if (Math.abs(p.y - P.y) > 2.5) continue; const k = Math.hypot(p.x - P.x, p.z - P.z); if (k < d) { d = k; m = o; } }
    return m;
  };
  const pendentes = (...ev) => { const L = []; for (const id in regras.e.missoes.ativas) { const obj = M().objetivos(id); obj.forEach((o, i) => { if (!o.feito && ev.includes(o.evento) && !(o.ordem && obj.slice(0, i).some(p => !p.opcional && !p.feito))) L.push({ ...o, missao: id }); }); } return L; };
  const alvoDe = o => [].concat(o.alvo)[0];

  function acaoPerto() {
    const n = perto(npcs.values(), 2.6); if (n) return { texto: n.id === 'quadro' ? 'Ler o quadro' : `Falar com ${NPCS[n.id].nome.split(',')[0]}`, fazer: () => conversar(n) };
    const o = perto(objetos.values(), 2.2); if (o) return { texto: o.texto || 'Usar', fazer: () => usarObjeto(o) };
    const P = J.jogador.pos, pts = obras.pontos.filter(p => Math.abs(p.y - P.y) < 2.5 && Math.abs(p.x - P.x) < 4 && Math.abs(p.z - P.z) < 4);
    for (const o of pendentes('interagiu', 'pegou')) { // chave na mesa e outras coisas do cenário
      const p = perto(pts.filter(x => x.dados?.id === alvoDe(o) && !['porta', 'alavanca'].includes(x.tipo)), 2.6);
      if (p) return { texto: o.texto, fazer: () => { regras.emitir(o.evento, { alvo: alvoDe(o), qtd: 1 }); ui.aviso(o.texto); ui.som?.('ui_confirmar'); } };
    }
    const porta = perto(pts.filter(x => x.tipo === 'porta'), 2.4);
    if (porta) {
      const d = porta.dados, preso = d.id.startsWith('cela_') && obras.pontos.some(x => x.tipo === 'prisao' && x.dados?.porta === d.id);
      const solta = preso && !regras.e.marcas['solta_' + d.id] && pendentes('libertou').find(o => alvoDe(o) === 'prisioneiro');
      if (solta) return { texto: 'Abrir a cela', fazer: () => { regras.e.marcas['solta_' + d.id] = true; M().mundo.portas[d.id] = true; obras.porta(d.id, true); regras.emitir('libertou', { alvo: 'prisioneiro', qtd: 1 }); } };
      if (d.trancada && !d.alavanca && !d.aberta && !obras.aberta(d.id)) return { texto: 'Trancada', fazer: () => ui.aviso('Trancada.') };
    }
    const bau = perto(pts.filter(x => x.tipo === 'bau' && !regras.e.baus.includes(x.dados.id)), 1.9);
    if (bau) return { texto: 'Abrir o baú', fazer: () => { obras.porta(bau.dados.id, true); regras.abrirBau(bau.dados.id, 'bau_comum', bau.dados.nivel); } };
    const forja = perto(pts.filter(x => x.tipo === 'forja'), 2.2); if (forja) return { texto: 'Usar a forja', fazer: () => ui.forja() };
    const loja = perto(pts.filter(x => x.tipo === 'loja' && LOJAS[x.dados.id]), 2.2); if (loja) return { texto: 'Negociar', fazer: () => ui.loja(loja.dados.id) };
    return null;
  }

  // ---------- coisas que aparecem perto do jogador (~2x/s) ----------
  const postos = new Map();
  function povoar() {
    const P = J.jogador.pos, D = p => Math.hypot(p.x - P.x, p.z - P.z), e = regras.e;
    // gente de cada lugar e o quadro de avisos
    for (const L of LUGARES) {
      const d = D(L); if (d > L.r + 70) continue;
      for (const n of M().npcsEm(L.id)) if (!npcs.has(n.id) && !(n.id in M().mundo.npcs)) por(n.id, L.id, true);
      if (QUADROS.includes(L.id) && !npcs.has('quadro')) por('quadro', L.id, true);
    }
    for (const n of [...npcs.values()]) if (n.auto && LUG[n.lugar] && D(n.pos) > LUG[n.lugar].r + 130) tirarNpc(n.id);
    // quem uma missão manda procurar e não está em cena
    for (const o of pendentes('falou')) { const id = alvoDe(o); if (o.lugar && NPCS[id] && !npcs.has(id) && D(posicaoDe(o.lugar) || { x: 1e9, z: 0 }) < 90 && Math.abs((posicaoDe(o.lugar)?.y ?? 0) - P.y) < 60) por(id, o.lugar, true); }
    // coisas de objetivo que nenhuma ação criou
    for (const o of pendentes('interagiu', 'libertou', 'pegou')) {
      const id = alvoDe(o); if (!o.lugar || objetos.has(id) || id === 'prisioneiro' || obras.pontos.some(p => p.dados?.id === id)) continue;
      const p = posicaoDe(o.lugar); if (!p || D(p) > 90 || Math.abs(p.y - P.y) > 40) continue;
      objeto({ id, lugar: o.lugar, texto: o.texto, qtd: o.total - o.qtd, evento: o.evento, origem: o.missao });
    }
    // caça e alvos que ainda faltam (depois de carregar, de um tombo, etc.)
    for (const o of pendentes('matou')) {
      const id = alvoDe(o); if (!o.lugar || o.opcional || !INIMIGOS[id]) continue;
      const p = ondeAcao(o.lugar); if (!p || D(p) > 70 || Math.abs(p.y - P.y) > 40) continue;
      const vivos = J.inimigos.filter(s => s.vivo && s.tipoRpg === id && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 130).length;
      for (let i = vivos; i < o.total - o.qtd; i++) { const v = espalhar(p, i + 1, 5); criarInimigo(id, v.x, v.y, v.z, { origem: o.missao, lugar: o.lugar }); }
    }
    // torres: tocar acende
    for (const L of LUGARES) {
      if (L.tipo !== 'altar' || e.torres.includes(L.id) || objetos.has(L.id) || D(L) > 60) continue;
      const a = obras.pontos.find(p => p.lugar === L.id && p.tipo === 'altar') || { x: L.x, z: L.z + 2, y: J.terreno.altura(L.x, L.z + 2) };
      const g = marcaObjeto(); g.position.set(a.x, a.y, a.z); cena.add(g);
      objetos.set(L.id, { id: L.id, x: a.x, y: a.y, z: a.z, g, qtd: 1, texto: 'Tocar a torre', fazer: () => regras.sincronizar(L.id) });
    }
    // postos do rei: guarnição; limpar tudo toma o posto
    for (const L of LUGARES) {
      if (L.tipo !== 'posto' || e.postos.includes(L.id)) continue;
      const g = postos.get(L.id);
      if (!g && D(L) < 75) { const lista = []; postos.set(L.id, lista); ['soldado', 'soldado', 'arqueiro', 'lanceiro'].forEach((t, i) => { const v = espalhar({ x: L.x, y: L.y, z: L.z }, i, 8); lista.push(criarInimigo(t, v.x, v.y, v.z, { lugar: L.id })); }); }
      else if (g && g.every(x => x.then)) Promise.all(g).then(l => { if (postos.get(L.id) !== g) return; postos.set(L.id, l); });
      else if (g?.length && g.every(s => !s.vivo)) regras.tomarPosto(L.id);
    }
    // feras para domar pedidas por missão
    for (const o of pendentes('domou')) {
      const p = o.lugar && posicaoDe(o.lugar), esp = alvoDe(o), chave = 'domar_' + o.missao; if (!p || objetos.has(chave) || D(p) > 70) continue;
      const v = espalhar(p, 3, 4), g = marcaObjeto(); g.position.set(v.x, v.y, v.z); cena.add(g);
      objetos.set(chave, { id: chave, ...v, g, qtd: 1, texto: 'Acalmar a fera', fazer: () => regras.domar(esp === '*' ? 'lobo_gigante' : esp, { certo: true }) });
    }
  }

  // encontros fora da história
  function encontros(dt) {
    if (evento) {
      evento.t -= dt;
      const longe = evento.ponto && Math.hypot(J.jogador.pos.x - evento.ponto.x, J.jogador.pos.z - evento.ponto.z) > 140;
      if (!M().ativa(evento.id)) evento = null;
      else if (evento.t <= 0 || longe) {
        const id = evento.id; M().abandonar(id); evento = null;
        for (const s of [...J.inimigos]) if (s.origem === id && s.estado !== 'combate') tirarSer(s);
        for (const [k, o] of objetos) if (o.origem === id) { o.g.removeFromParent(); objetos.delete(k); }
      }
      return;
    }
    if ((tEvento -= dt) > 0 || dentro() || regras.e.lugar || J.jogador.emCombate) return;
    tEvento = 150 + Math.random() * 120;
    const P = J.jogador.pos, reg = REGIOES.reduce((a, b) => Math.hypot(P.x - a.x, P.z - a.z) / a.r < Math.hypot(P.x - b.x, P.z - b.z) / b.r ? a : b).id;
    const h = J.ceu?.hora ?? 12, ev = M().eventoMundo(reg, h < 6 || h > 19); if (!ev) return;
    evento = { id: ev.id, t: ev.expira || 240, ponto: null }; if (!M().iniciar(ev.id)) evento = null;
  }

  // ---------- marcadores no mapa e sinais sobre as cabeças ----------
  function marcar() {
    const P = J.jogador.pos, atual = new Map(), rastreada = regras.e.missoes.rastreada;
    for (const m of M().marcadores()) {
      if (Math.abs(m.y - P.y) > 90 && P.y < -100) continue;
      const d = Math.hypot(m.x - P.x, m.z - P.z); if (m.oferta && d > 400) continue;
      if (m.rastreada && m.missao === rastreada) continue; // o objetivo seguido já tem o marcador do HUD
      atual.set(m.id, { x: m.x, y: m.y, z: m.z, tipo: 'missao', nome: m.texto, cor: m.oferta ? '#ffd36a' : undefined });
    }
    for (const [id, m] of atual) { const s = `${m.x | 0},${m.z | 0}`; if (marcas.get(id) !== s) { marcas.set(id, s); ui.marcador?.(id, m); } }
    for (const id of marcas.keys()) if (!atual.has(id)) { marcas.delete(id); ui.marcador?.(id, null); }
    const falou = new Set(pendentes('falou').map(alvoDe));
    for (const n of npcs.values()) {
      const txt = falou.has(n.id) ? '?' : (M().ofertas(n.id).length ? '!' : '');
      if (txt === n.txt || !n.pessoa) continue; n.txt = txt; n.sinal?.removeFromParent(); n.sinal = null;
      if (txt) { n.sinal = sinal(txt); cena.add(n.sinal); }
    }
  }

  // ---------- salvar e continuar ----------
  function salvar() {
    const j = J.jogador; if (!regras.e || !j || j.vida <= 0) return false;
    const firme = j.estado === 'chao' || !j.estado, p = firme ? j.pos : seguro; if (!p) return false;
    return regras.salvar(undefined, { pos: { x: p.x, y: p.y, z: p.z, ry: j.ry }, hora: J.ceu?.hora ?? regras.e.hora });
  }
  addEventListener('pagehide', () => salvar());
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
  J.salvar = salvar;

  async function voltarAo(p) {
    if (p.x > 2500) await obras.preparar('masmorra'); else { const L = LUGARES.find(l => Math.hypot(l.x - p.x, l.z - p.z) < l.r); if (L) await obras.preparar(L.id); }
    J.jogador.teleportar(p.x, p.y, p.z, p.ry || 0); seguro = { x: p.x, y: p.y, z: p.z, ry: p.ry };
  }
  function comecar(cfg = {}, povo = cfg.povo || 'humano') {
    if (J.continuar && regras.carregar()) {
      const e = regras.e, j = J.jogador; J.ceu && (J.ceu.hora = e.hora ?? J.ceu.hora);
      for (const k in e.marcas) if (k.startsWith('solta_')) obras.porta(k.slice(6), true);
      for (const id of e.baus) obras.porta(id, true);
      M().retomar();
      if (e.pos) voltarAo(e.pos);
      const a = regras.atributos(); j.vida = j.vidaMax = a.vidaMaxima || 100;
      return true;
    }
    regras.novo({ nome: cfg.nome || 'Forasteiro', povo, cfg });
    M().comecar();
    return false;
  }
  // depois da morte: masmorra = lugar da etapa; fora = Refúgio (se já conhecido) ou a Boca do Esgoto
  async function renascer() {
    for (const s of J.inimigos) if (s.vivo) { s.alvo = null; s.alerta = 0; s.vida = s.vidaMax; s.pos.copy(s.casa); s.mudar('parado'); }
    let lugar = null;
    if (dentro()) { const o = pendentes('chegou', 'interagiu', 'falou', 'matou', 'libertou')[0]; lugar = o?.lugar === 'masm_cisterna' ? 'masm_esgoto' : o?.lugar?.startsWith('masm_') ? o.lugar : 'masm_cela'; if (lugar === 'masm_tunel' || lugar === 'masm_poco') lugar = 'masm_guarda'; }
    else lugar = regras.e.lugares.includes('refugio') ? 'refugio' : 'saida';
    const p = posicaoDe(lugar); await voltarAo({ x: p.x, y: chaoEm(p.x, p.z, p.y), z: p.z, ry: 0 });
  }

  return {
    npcs, objetos, comecar, renascer, salvar, criarInimigo,
    // devolve true se havia alguém ou algo da história ao alcance
    interagir() {
      if (conversando) return true;
      const a = acaoPerto(); if (!a) return false;
      a.fazer(); return true;
    },
    atualizar(dt) {
      const P = J.jogador.pos, t = performance.now() / 1000;
      for (const n of npcs.values()) {
        if (!n.pessoa) continue;
        const dx = P.x - n.pos.x, dz = P.z - n.pos.z, D = Math.hypot(dx, dz); let vel = 0;
        if (segue === n.id && D > 2.4) {
          if (D > 30 || Math.abs(P.y - n.pos.y) > 5) n.pos.set(P.x - 1.2, P.y, P.z - 1.2);
          else { vel = D > 6 ? 4 : 1.6; n.pos.x += dx / D * vel * dt; n.pos.z += dz / D * vel * dt; J.fisica.empurrar?.(n.pos, .3, 1.7, .45); n.pos.y = chaoEm(n.pos.x, n.pos.z, n.pos.y + .3); }
        }
        n.ry = D < 6 || vel ? Math.atan2(dx, dz) : n.casaRy;
        if (n.id === 'quadro') n.ry = n.casaRy;
        n.pessoa.g.visible = D < 60;
        if (n.sinal) { n.sinal.visible = D < 60; n.sinal.position.set(n.pos.x, n.pos.y + (n.id === 'quadro' ? 2.45 : 2.2) + Math.sin(t * 3) * .05, n.pos.z); }
        if (D >= 60) continue;
        n.pessoa.g.position.copy(n.pos); n.pessoa.g.rotation.y = n.ry;
        n.pessoa.atualizar(dt, { vel: { x: 0, y: 0, z: vel, length: () => vel }, chao: true, giro: 0 }, J.fisica);
      }
      for (const o of objetos.values()) { const j = o.g.userData.joia; o.g.visible = Math.hypot(o.x - P.x, o.z - P.z) < 70; j.rotation.y += dt * 2; j.position.y = .75 + Math.sin(t * 2.5 + o.x) * .08; }
      // falas em fila
      if ((tFala -= dt) <= 0 && falas.length) { const f = falas.shift(); ui.legenda(f.quem, f.texto, f.seg); tFala = f.seg + .25; }
      // esconder-se de quem passa
      const esconder = pendentes('escapou')[0];
      if (esconder) {
        const p = posicaoDe(esconder.lugar), j = J.jogador;
        if (p && Math.hypot(p.x - P.x, p.z - P.z) < p.r + 9 && (j.escondido || j.agachado)) {
          if (!escondido) dizer('', 'Passos de metal. Fique abaixado e não se mexa.', 3);
          if ((escondido += dt) > 4) { regras.emitir('escapou', { alvo: alvoDe(esconder) }); escondido = 0; }
        } else escondido = 0;
      }
      if (classePendente && !conversando) { classePendente = false; if (!regras.e.classe) ui.classe().then(id => regras.escolherClasse(id)); }
      encontros(dt);
      if ((tLento -= dt) <= 0) {
        tLento = .5; povoar(); marcar();
        const c = !conversando && acaoPerto(), txt = c ? c.texto : '';
        if (txt !== ctxAnt) { ctxAnt = txt; J.controles?.contexto?.(txt ? [{ acao: 'interagir', texto: txt }] : []); }
      }
      if (J.jogador.estado === 'chao' && J.jogador.vida > 0) (seguro ||= { x: 0, y: 0, z: 0 }).x = P.x, seguro.y = P.y, seguro.z = P.z;
      if ((tSalvar += dt) > 30 && !J.jogador.emCombate) { tSalvar = 0; salvar(); }
    },
  };
}
