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
import { CONJUNTOS } from './gente/roupas_dados.js';
import { ARMAS } from './gente/armas.js';
import { LUGARES, REGIOES, MASMORRA } from './mapa.js';
import { NPCS } from './rpg/personagens.js';
import { posicaoDe, AQUI } from './rpg/missoes.js';
import { LOCAIS } from './rpg/personagens.js';
import { INIMIGOS } from './rpg/inimigos.js';
import { ITENS } from './rpg/itens.js';
import { LOJAS } from './rpg/economia.js';
import { CENAS, DICAS } from './rpg/historia.js';

const LUG = Object.fromEntries(LUGARES.map(l => [l.id, l]));
const QUADROS = ['valdouro', 'refugio']; // onde há mural de contratos
const CLIMA = { limpo: 'limpo', chuva: 'chuva', tempestade: 'tempestade', neblina: 'neblina', neve: 'neve', areia: 'areia' };
// alturas de verdade dos lugares fundos da masmorra (esgoto e cisterna ficam 8 m abaixo do corredor)
for (const [id, y] of [['masm_esgoto', -8], ['masm_cisterna', -8], ['masm_tunel', -4.6]]) { const l = LOCAIS[id]; if (l && !l.pos) l.pos = { x: MASMORRA.x + l.dx, y: MASMORRA.y + y, z: MASMORRA.z + l.dz }; }
if (LOCAIS.masm_grade) LOCAIS.masm_grade.r = 6; // cabe o primeiro esconderijo
// bichos da história → corpo animado de js/feras (o mais parecido) e tamanho
const CORPO = { lobo: ['lobo', 1], mastim: ['lobo', .95], felino_nevoa: ['lobo', 1.1], lobo_gigante: ['lobo', 1.5], javali_ferro: ['javali', 1.15], urso_musgo: ['urso', 1.15], rato_gigante: ['rato', 2.6], cervo: ['cervo', 1], bode_trovao: ['cervo', .8], corvo_rei: ['rato', 1.5], serpente_brejo: ['lagarto_lava', .6], lagarto_brasa: ['lagarto_lava', 1], escorpiao_cristal: ['lagarto_lava', .6], caranguejo_recife: ['lagarto_lava', .6], golem: ['urso', 1.6], grifo: ['urso', 1.2] };
// chefes que também são personagem de conversa: nunca os dois em cena ao mesmo tempo
const CHEFE_NPC = { ferrolho: 'ferrolho', rei_voraz: 'aldemar', vorhaz: 'vorhaz_npc', malaquias: 'malaquias_npc' };
const COR_TORRE = { vento: '#8ff0cc', raio: '#b49cff', fogo: '#ff7a30', agua: '#48b4ff', sombra: '#9a54e0', luz: '#ffeaa0' };
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function ligarHistoria(J) {
  const { regras, ui, cena, q, construcoes: obras } = J;
  const npcs = new Map(), objetos = new Map(), marcas = new Map();
  let segue = null, conversando = false, semente = 90, tLento = 0, tSalvar = 0, tEvento = 90, escondido = 0, evento = null, seguro = null;
  let classePendente = false;
  const rastro = []; // por onde o jogador passou (o companheiro segue)
  const falas = []; let tFala = 7; // a legenda de abertura do jogo fica 7 s
  const M = () => regras.missoes;
  const dentro = () => J.jogador.pos.x > 2500;

  // ---------- chão, falas ----------
  function chaoEm(x, z, y) {
    if (x > 2500) { const c = J.fisica.chao(x, z, y + .5, .2).y; return c > -900 ? c : y; }
    return J.terreno.altura(x, z);
  }
  // ponto livre mais perto de (x,z): sem parede, tenda, árvore, água nem barranco
  function livre(x, z, y, raio = .5, ceuAberto = false) {
    if (x > 2500) return { x, y: chaoEm(x, z, y), z };
    const T = J.terreno;
    for (let i = 0; i < 900; i++) { // templos e torres são largos: procura até ~35 m antes de desistir
      const a = i * 2.4, d = i ? .7 * Math.sqrt(i) * (1 + raio) : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = T.altura(X, Z), q = { x: X, y: h, z: Z };
      if (T.agua?.(X, Z) > h + .15 || Math.abs(T.altura(X + 1, Z) - h) > .8 || Math.abs(T.altura(X, Z + 1) - h) > .8) continue;
      if (ceuAberto && J.fisica.teto(X, Z, h) - h < 9) continue; // debaixo de telhado = dentro de casa
      J.fisica.empurrar(q, raio, 1.8, .3); if (Math.hypot(q.x - X, q.z - Z) < .02) return { x: X, y: chaoEm(X, Z, h), z: Z };
    }
    return { x, y: T.altura(x, z), z };
  }
  const dizer = (quem, texto, seg) => { if (texto) falas.push({ quem: NPCS[quem]?.nome || quem || '', texto: M().texto(texto), seg: seg || Math.min(8, 2.5 + texto.length * .045) }); };
  const tocarCena = id => { for (const p of CENAS[id]?.planos || []) dizer(p.quem, p.texto, Math.min(p.dur, 7)); };

  // ---------- desenhos simples ----------
  const geoJoia = new THREE.OctahedronGeometry(.13), geoAnel = new THREE.RingGeometry(.32, .4, 28).rotateX(-Math.PI / 2);
  const matOuro = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#c8801a', emissiveIntensity: 1.4, roughness: .35, metalness: .4 });
  const matAnel = new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
  const marcaObjeto = () => { const g = new THREE.Group(), j = new THREE.Mesh(geoJoia, matOuro), a = new THREE.Mesh(geoAnel, matAnel); j.position.y = .75; a.position.y = .03; g.add(a, j); g.userData.joia = j; return g; };
  function mural() {
    const g = new THREE.Group(), madeira = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: .9 }), papel = new THREE.MeshStandardMaterial({ color: '#d9c9a0', roughness: .95 });
    const caixa = (m, l, a, p, x, y, z, rz = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), m); k.position.set(x, y, z); k.rotation.z = rz; k.castShadow = true; g.add(k); };
    for (const s of [-1, 1]) caixa(madeira, .12, 2.1, .12, s * .8, 1.05, 0);
    caixa(madeira, 1.7, 1, .07, 0, 1.4, 0); caixa(madeira, 2, .12, .3, 0, 2.06, 0);
    for (let i = 0; i < 6; i++) caixa(papel, .34, .36, .02, -.5 + (i % 3) * .5, 1.62 - (i / 3 | 0) * .44, .05, (hash('p' + i) % 9 - 4) * .03);
    return g;
  }

  function boneco() {
    const g = new THREE.Group(), c = new THREE.Group(), palha = new THREE.MeshStandardMaterial({ color: '#c2a05a', roughness: 1 }), pano = new THREE.MeshStandardMaterial({ color: '#8a7552', roughness: .95 }), pau = new THREE.MeshStandardMaterial({ color: '#5d4028', roughness: .9 }), corda = new THREE.MeshStandardMaterial({ color: '#3f2f1c', roughness: 1 }), alvo = new THREE.MeshStandardMaterial({ color: '#8f2c20', roughness: .9 });
    const m = (geo, mat, x, y, z, rx = 0, rz = 0) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); k.rotation.set(rx, 0, rz); k.castShadow = true; c.add(k); };
    m(new THREE.CylinderGeometry(.045, .055, 1.5, 7), pau, 0, .7, 0); m(new THREE.CylinderGeometry(.035, .035, 1.25, 7), pau, 0, 1.28, 0, 0, Math.PI / 2);
    m(new THREE.CylinderGeometry(.21, .17, .66, 12), pano, 0, 1.08, 0); m(new THREE.SphereGeometry(.145, 12, 10), pano, 0, 1.6, 0); m(new THREE.TorusGeometry(.19, .016, 5, 16), corda, 0, .95, 0, Math.PI / 2); m(new THREE.TorusGeometry(.1, .016, 5, 14), corda, 0, 1.46, 0, Math.PI / 2); m(new THREE.CircleGeometry(.09, 16), alvo, 0, 1.14, .215);
    for (const l of [-1, 1]) { m(new THREE.CylinderGeometry(.075, .065, .42, 9), pano, l * .38, 1.28, 0, 0, Math.PI / 2); m(new THREE.ConeGeometry(.09, .2, 9, 1, true), palha, l * .64, 1.28, 0, 0, l * Math.PI / 2 + Math.PI); }
    m(new THREE.ConeGeometry(.23, .26, 11, 1, true), palha, 0, .7, 0); m(new THREE.ConeGeometry(.12, .16, 9, 1, true), palha, 0, 1.76, 0);
    g.add(c); let bal = 0, t = 0, ult = 1e9, q = 0;
    return { g, ataques: [], atacar() { }, tomba(d, s) { if (s.vida < ult) { if (ult < 1e9) bal = .35; ult = s.vida; } }, atualizar(d, o) { t += d; bal *= Math.exp(-3 * d); q += ((o.morto ? 1 : 0) - q) * Math.min(1, d * 5); c.rotation.x = Math.sin(t * 16) * bal - q * 1.45; }, dispose: () => g.removeFromParent() };
  }

  // ---------- personagens ----------
  function vagaDe(lugar, id) {
    const p = posicaoDe(lugar), L = LUG[lugar];
    if (id === 'vorhaz_npc') { const c = obras.pontos.find(o => o.tipo === 'chefe' && o.dados?.id === 'vorhaz'); if (c) return c; }
    if (!L) return { x: p.x + 1.1 + (hash(id) % 3) * .45, y: p.y, z: p.z - (hash(id) % 2) * .5 };
    if (id === 'quadro') { const v = livre(p.x + 5, p.z - 5, p.y, 1.5); return { ...v, ry: Math.atan2(p.x - v.x, p.z - v.z) }; }
    const pts = obras.pontos.filter(o => o.lugar === lugar && o.tipo === 'npc');
    // cada um guarda a sua vaga: contando os presentes, os carregados juntos caíam todos no mesmo ponto
    const tomadas = new Set([...npcs.values()].filter(n => n.lugar === lugar && n.id !== id && n.vaga?.lugar === lugar).map(n => n.vaga.i));
    let usados = 0; while (tomadas.has(usados)) usados++;
    const eu = npcs.get(id); if (eu) eu.vaga = { lugar, i: usados };
    if (pts[usados]) return pts[usados];
    const a = usados * 2.4 + 1, r = 5 + usados * .8;
    return livre(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.y);
  }
  // chão de quem está de pé: piso, terraço ou estrado construído, nunca abaixo do terreno
  function pisoNpc(v, sonda) { const c = J.fisica.chao(v.x, v.z, v.y + sonda, .2).y, t = chaoEm(v.x, v.z, v.y); return v.x > 2500 ? t : Math.max(t, c > -900 ? c : t); }
  const chefeVivo = id => J.inimigos.some(s => (s.vivo || s.poupar) && CHEFE_NPC[s.tipoRpg] === id);
  async function por(id, lugar, auto = false) {
    const d = NPCS[id]; if (!d || !posicaoDe(lugar) || chefeVivo(id)) return;
    let n = npcs.get(id);
    if (n && n.lugar === lugar) { n.auto &&= auto; return; }
    const novo = !n; if (novo) { n = { id, pos: new THREE.Vector3(), ry: Math.PI, pessoa: null }; }
    n.lugar = lugar; n.auto = auto; n.pos.copy(posicaoDe(lugar)); npcs.set(id, n);
    const pai = LUG[lugar] ? lugar : LOCAIS[lugar]?.pai; if (pai && pai !== 'masmorra') await obras.preparar(pai); // sem o prédio de pé, o NPC ficava enterrado no piso
    if (npcs.get(id) !== n || n.lugar !== lugar) return;
    const v = vagaDe(lugar, id); n.pos.set(v.x, pisoNpc(v, v.tipo ? .6 : 2.5), v.z); n.casaRy = v.ry ?? Math.atan2(posicaoDe(lugar).x - v.x, posicaoDe(lugar).z - v.z); n.ry = n.casaRy;
    if (!novo) return;
    try {
      if (id === 'quadro') { const g = mural(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
      else if (d.povo === 'dragao') { // o próprio Vorhaz, deitado na cratera: fala-se com ele de longe
        const f = await corpoDeFera('vorhaz', 5), parado = new THREE.Vector3(); n.extra = 11;
      f.estagio?.(0, 9); n.extra = 45; // o dragão da história é do tamanho de um morro
        n.pessoa = { g: f.g, atualizar: dt => f.atualizar(dt, { vel: parado, giro: 0, chao: J._alt, morto: false, voando: false, camera: J.camera }), dispose: () => { f.g.removeFromParent(); f.dispose?.(); } };
      } else if (d.povo) n.pessoa = await Pessoa.criar({ povo: d.povo, seed: semente++, roupa: d.conjunto, corpo: { idade: Math.min(.9, Math.max(0, ((d.idade || 25) - 20) / 55)) } }, { q, lod: 1 });
      else { const g = marcaObjeto(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
    } catch (e) { console.warn('npc', id, e); const g = marcaObjeto(); n.pessoa = { g, atualizar() { }, dispose: () => cena.remove(g) }; }
    if (npcs.get(id) !== n) { n.pessoa.dispose?.(); return; }
    if (d.povo && (d.idade || 25) < 14) n.pessoa.g.scale.setScalar(.7); // criança
    n.pessoa.g.position.copy(n.pos); n.pessoa.g.rotation.y = n.ry; cena.add(n.pessoa.g);
  }
  function tirarNpc(id) { const n = npcs.get(id); if (!n) return; n.pessoa?.dispose?.(); n.pessoa?.g.removeFromParent(); npcs.delete(id); }

  // ---------- inimigos e bichos ----------
  const corpos = new Map();
  // espécie sem golpe próprio (rato, cervo) ganha uma mordida; sem isso a IA pede um golpe que não existe e o jogo para
  const MORDIDA = { alcance: 1.5, arco: 1.6, tempo: .45, dur: .95, dano: 6, chaves: [[.28, { z: -.1, px: -.3, boca: .7 }], [.45, { z: .2, px: .35, boca: .8 }, 'i'], [.55, { z: .2, px: .4, boca: .03 }, 'o'], [.95, {}]] };
  async function corpoDeFera(especie, seed) {
    const f = await _corpoDeFera(especie, seed);
    if (!f.ataques?.length && f.def) { f.def = { ...f.def, ataques: { mordida: MORDIDA } }; f.ataques = [{ nome: 'mordida', alcance: 1.5, arco: 1.6, tempo: .45, dano: 6, dur: .95, avanco: 0 }]; }
    return f;
  }
  async function _corpoDeFera(especie, seed) {
    if (J.criarFera) { const f = await J.criarFera(especie, { q, seed }); if (f) return f; }
    try {
      const m = await import('./feras/monstros/especies.js');
      const [id, escala] = m.ESPECIES[especie] ? [especie, 1] : CORPO[especie] || [especie, 1];
      if (m.ESPECIES[id]) { await m.carregar([m.ESPECIES[id].modelo || id]); return m.criar(id, { q, seed, escala }); }
    } catch (e) { console.warn('monstro', especie, e); }
    try {
      const [{ Fera }, { ESPECIES }] = await Promise.all([import('./feras/fera.js'), import('./feras/especies.js')]);
      const [id, escala] = CORPO[especie] || [especie, 1];
      if (ESPECIES[id]) { await Fera.carregar([id]); return new Fera(id, { q, seed, escala }); }
    } catch (e) { console.warn('fera', especie, e); }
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
  const regiaoEm = (x, z) => { if (x > 2500) return 'masmorra'; const F = LUG.fortaleza; if (Math.hypot(x - F.x, z - F.z) < F.r) return 'fortaleza'; return REGIOES.reduce((a, b) => Math.hypot(x - a.x, z - a.z) / a.r < Math.hypot(x - b.x, z - b.z) / b.r ? a : b).id; };
  const armaDe = I => { const a = ITENS[I.arma]?.arma || I.arma || ''; return /lanca/.test(a) ? 'lanca' : /arco/.test(a) ? 'arco' : /machado/.test(a) ? 'machado' : 'espada'; };
  async function criarInimigo(tipo, x, y, z, extra = {}) {
    const I = INIMIGOS[tipo] || INIMIGOS.soldado, bicho = I.fera, chefe = I.ia === 'chefe' || I.tags.includes('chefe'), presa = I.ia === 'passivo';
    let nivel = regras.e.nivel; try { nivel = regras.nivelInimigo(tipo, regiaoEm(x, z)); } catch { /* região sem faixa */ }
    const ficha = regras.criarInimigo(INIMIGOS[tipo] ? tipo : 'soldado', { nivel, elite: !!extra.elite }), vida = ficha.vida = ficha.vidaMax = Math.round(ficha.vida * (chefe && !regras.e.classe ? .5 : 1)); // o chefe do prólogo cai em cerca de um minuto
    const comp = chefe ? 'chefe' : presa ? 'presa' : bicho ? 'fera' : I.ia === 'distancia' ? 'arqueiro' : I.ia === 'apoio' ? 'mago' : 'guarda';
    const s = new Ser(J, { x, y, z, time: bicho ? 'fera' : 'rei', nivel, nome: extra.apelido || I.nome, d: { vida, dano: ficha.dano, arma: bicho ? 'nenhuma' : armaDe(I), comportamento: comp, vel: { correr: Math.min(8, I.vel || 4.6), andar: 1.35 }, visao: presa ? 30 : 22, territorio: 10 } });
    if (CHEFE_NPC[tipo]) tirarNpc(CHEFE_NPC[tipo]);
    s.poupar = !!extra.poupar; s.tipoRpg = tipo; s.ficha = ficha; s.origem = extra.origem; s.fixoLugar = extra.lugar;
    if (tipo === 'boneco_treino') { // fica fincado no chão: não pensa, não anda, só balança e tomba
      s.d.comportamento = 'neutro'; s.fera = boneco(); s.altura = 1.75; s.raio = .3; s.pensar = d => { s.vel.set(0, 0, 0); s.atordoado = 0; s.fera.tomba(d, s); }; cena.add(s.fera.g); s.ry = hash(x | 0) % 6; J.inimigos.push(s); return s;
    }
    J.inimigos.push(s);
    try {
      if (bicho) {
        const f = await corpoDeFera(I.fera, semente++); s.fera = f; s.especie = I.especie || I.fera; if (f.ataques?.length) { const m = Math.min(...f.ataques.map(x => x.dano || 10)); for (const x of f.ataques) x.mult ??= Math.min(1.6, (x.dano || 10) / m); } s.raio = Math.max(.3, f.raio || (/rato|corvo/.test(I.fera) ? .3 : .55)); s.altura = f.altura || (/rato|corvo/.test(I.fera) ? .5 : 1.1); cena.add(f.g);
      } else {
        const roupa = CONJUNTOS[I.conjunto] ? I.conjunto : 'soldado_rei', A = ARMAS[I.arma] || (bicho ? null : I.arma && ARMAS.espada_soldado), id = A && (ARMAS[I.arma] ? I.arma : 'espada_soldado');
        const base = { povo: I.povo || 'humano', seed: semente++, roupa, armas: A ? A.par ? { d: id, e: id } : { [A.mao || 'd']: id } : {} };
        if (I.escudo && !A?.par && ARMAS.escudo_redondo) base.armas.e ||= 'escudo_redondo';
        s.pessoa = await Pessoa.criar(base, { q, lod: 1 }).catch(() => Pessoa.criar({ povo: 'humano', seed: base.seed, roupa: 'soldado_rei', armas: { d: 'espada_soldado' } }, { q, lod: 1 }));
        if (I.escala) { s.pessoa.g.scale.setScalar(I.escala); s.altura = (s.altura || 1.8) * I.escala; } // chefe maior que gente comum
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
    if (evento && !evento.ponto) { const a = J.jogador.ry || 0; const x = P.x + Math.sin(a) * 30, z = P.z + Math.cos(a) * 30; AQUI.p = evento.ponto = { x, y: chaoEm(x, z, P.y), z, r: 8 }; }
    return evento?.ponto || { x: P.x + 8, y: P.y, z: P.z + 8, r: 8 };
  }
  function espalhar(p, i, raio, ceuAberto) {
    const a = i * 2.4 + .5, r = p.x > 2500 ? Math.min(raio, 1.6) : raio, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r * (p.x > 2500 ? .45 : 1);
    return livre(x, z, p.y, .7, ceuAberto);
  }
  function inimigos(a) {
    const p = ondeAcao(a.lugar); if (!p) return;
    for (let i = 0; i < (a.qtd || 1); i++) { const v = espalhar(p, i + (hash(a.tipo) % 5), 4); criarInimigo(a.tipo, v.x, v.y, v.z, { poupar: a.poupar, elite: a.elite, apelido: a.apelido, origem: a.origem, lugar: a.lugar }); }
  }

  // ---------- objetos da história ----------
  const erguendo = new Set();
  async function objeto(a) {
    // sem o prédio de pé a procura de vaga não vê parede nenhuma e o objeto nasce dentro dele
    const pai = LUG[a.lugar] ? a.lugar : LOCAIS[a.lugar]?.pai;
    if (pai && pai !== 'masmorra') { erguendo.add(a.id); await obras.preparar(pai); if (!erguendo.delete(a.id)) return; }
    const p = ondeAcao(a.lugar); if (!p) return;
    const fixo = obras.pontos.find(o => o.dados?.id === a.id); // coisa que já existe no cenário
    const v = fixo || espalhar(p, hash(a.id) % 7, LUG[a.lugar] ? 3.5 : 1.2, LUG[a.lugar] && a.lugar !== 'fortaleza');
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
      case 'sumir': tirarNpc(a.alvo); erguendo.delete(a.alvo); objetos.get(a.alvo)?.g.removeFromParent(); objetos.delete(a.alvo); break;
      case 'objeto': objeto(a); break;
      case 'spawnar': inimigos(a); break;
      case 'cena': if (!J.cinema) tocarCena(a.cena); break;
      case 'dica': if (!J.cinema && DICAS[a.dica]) ui.dica?.(DICAS[a.dica], 9); break;
      case 'clima': J.ceu?.definirClima?.(CLIMA[a.tipo] || 'limpo', 6); break;
      case 'hora': if (J.ceu) J.ceu.hora = a.hora; break;
      case 'musica': J.som?.musica?.(a.estado); break;
      case 'levar': { const p = posicaoDe(a.lugar); if (p) ui.transicao(async () => { if (p.x > 2500) await obras.preparar('masmorra'); else await obras.preparar(a.lugar); J.jogador.teleportar(p.x, chaoEm(p.x, p.z, p.y), p.z, 0); }); break; }
      case 'escolherClasse': if (!a.classe) classePendente = true; else regras.escolherClasse(a.classe); break;
      case 'final': if (a.final && !J.cinema) { dizer('', a.final.titulo, 5); for (const t of a.final.paragrafos) dizer('', t, 9); } break;
      case 'salvar': salvar(); break;
    }
  });

  // ---------- recompensas e avisos ----------
  // quem mostra na tela é js/ui/mundo_hud.js; aqui só o que muda no mundo
  regras.em('missao', d => { if (d.estado !== 'nova') { if (evento?.id === d.id) evento = null; tSalvar = 29; } });

  // morte de inimigo ou de caça
  const POR_ESPECIE = {}; for (const [id, I] of Object.entries(INIMIGOS)) if (I.fera) { POR_ESPECIE[I.fera] ||= id; if (I.especie) POR_ESPECIE[I.especie] ||= id; }
  J.aoMorrer = (s, i) => {
    if (s.avisouMorte) return; s.avisouMorte = true;
    if (s.chave && regras.e) regras.e.marcas['morto_' + s.chave] = true;
    if (i?.de && i.de !== J.jogador && i.de.time === 'fera') return; // bicho que matou bicho não conta
    const alvo = s.tipoRpg || POR_ESPECIE[s.especie] || (s.pos.x > 2500 ? 'guarda_cela' : 'soldado');
    regras.emitir('matou', { alvo, nivel: s.nivel > 1 ? s.nivel : undefined, furtivo: !!i?.silencioso, lugar: s.fixoLugar, pos: s.pos });
    // chefe poupado: o corpo caído dá lugar ao personagem, ali mesmo, para a conversa
    if (s.poupar && CHEFE_NPC[alvo]) setTimeout(async () => { const id = CHEFE_NPC[alvo]; tirarSer(s); await por(id, NPCS[id].lugar); const n = npcs.get(id); if (n) { n.pos.copy(s.pos); n.pessoa?.g.position.copy(n.pos); } }, 2500);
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
    for (const o of lista) { const p = o.pos || o; if (Math.abs(p.y - P.y) > 2.5) continue; const k = Math.hypot(p.x - P.x, p.z - P.z) - (o.extra || 0); if (k < d) { d = k; m = o; } }
    return m;
  };
  const pendentes = (...ev) => { const L = []; for (const id in regras.e.missoes.ativas) { const obj = M().objetivos(id); obj.forEach((o, i) => { if (!o.feito && ev.includes(o.evento) && !(o.ordem && obj.slice(0, i).some(p => !p.opcional && !p.feito))) L.push({ ...o, missao: id }); }); } return L; };
  const alvoDe = o => [].concat(o.alvo)[0];

  function acaoPerto() {
    // o que a missão espera passa na frente; no empate, o mais perto (senão o companheiro ao lado tapa o objeto)
    const espera = new Set(pendentes('falou').map(alvoDe)), oferece = k => k.id === 'quadro' || M().ofertas(k.id).length > 0, nota = k => { const p = k.pos || k; return Math.hypot(p.x - J.jogador.pos.x, p.z - J.jogador.pos.z); };
    const conversa = k => ({ icone: k.id === 'quadro' ? 'pergaminho' : 'npc', nome: NPCS[k.id].nome, em: k.pos, texto: k.id === 'quadro' ? 'Ler o quadro' : `Falar com ${NPCS[k.id].nome.split(',')[0]}`, fazer: () => conversar(k) });
    const n = perto([...npcs.values()].filter(k => espera.has(k.id)), 2.6) || perto([...npcs.values()].filter(oferece), 2.6), o = perto(objetos.values(), 2.2), solto = perto(npcs.values(), 2.6);
    if (n && !(o && !espera.has(n.id) && nota(o) < nota(n))) return conversa(n);
    if (o) return { em: o, texto: o.texto || 'Usar', fazer: () => usarObjeto(o) };
    const P = J.jogador.pos, pts = obras.pontos.filter(p => Math.abs(p.y - P.y) < 2.5 && Math.abs(p.x - P.x) < 4 && Math.abs(p.z - P.z) < 4);
    for (const o of pendentes('interagiu', 'pegou')) { // chave na mesa e outras coisas do cenário
      const p = perto(pts.filter(x => x.dados?.id === alvoDe(o) && !['porta', 'alavanca'].includes(x.tipo)), 2.6);
      if (p) return { em: p, texto: o.texto, fazer: () => { regras.emitir(o.evento, { alvo: alvoDe(o), qtd: 1 }); ui.aviso(o.texto); ui.som?.('ui_confirmar'); } };
    }
    // a grade final só desce depois da despedida: puxar antes deixava sair com "Água Suja" parada para sempre (ratos, Ossário, Bento)
    const grade = perto(pts.filter(x => x.tipo === 'alavanca' && x.dados?.id === 'alavanca_final'), 2.4);
    if (grade && M().ativa('p03_agua_suja') && !obras.aberta('porta_final')) {
      const bento = npcs.get('bento');
      if (bento && pendentes('falou').some(o => o.dialogo === 'grade_bento')) return { em: grade, icone: 'npc', texto: 'Falar com Bento', fazer: () => conversar(bento) };
      return { em: grade, icone: 'cadeado', texto: 'Alavanca emperrada', fazer: () => ui.aviso('Emperrada. Ainda falta alguma coisa lá atrás.') };
    }
    const porta = perto(pts.filter(x => x.tipo === 'porta'), 2.4);
    if (porta) {
      const d = porta.dados, preso = d.id.startsWith('cela_') && obras.pontos.some(x => x.tipo === 'prisao' && x.dados?.porta === d.id);
      const solta = preso && !regras.e.marcas['solta_' + d.id] && pendentes('libertou').find(o => alvoDe(o) === 'prisioneiro');
      if (solta) return { em: porta, texto: 'Abrir a cela', fazer: () => { regras.e.marcas['solta_' + d.id] = true; M().mundo.portas[d.id] = true; obras.porta(d.id, true); regras.emitir('libertou', { alvo: 'prisioneiro', qtd: 1 }); } };
      if (d.trancada && !d.alavanca && !d.aberta && !obras.aberta(d.id)) return { em: porta, icone: 'cadeado', texto: 'Trancada', fazer: () => ui.aviso('Trancada.') };
    }
    const bau = perto(pts.filter(x => x.tipo === 'bau' && !regras.e.baus.includes(x.dados.id)), 1.9);
    if (bau) return { em: bau, texto: 'Abrir o baú', fazer: () => { obras.porta(bau.dados.id, true); regras.abrirBau(bau.dados.id, 'bau_comum', bau.dados.nivel); } };
    const forja = perto(pts.filter(x => x.tipo === 'forja'), 2.2); if (forja) return { em: forja, texto: 'Usar a forja', fazer: () => ui.forja() };
    const loja = perto(pts.filter(x => x.tipo === 'loja' && LOJAS[x.dados.id]), 2.2); if (loja) return { em: loja, texto: 'Negociar', fazer: () => ui.loja(loja.dados.id) };
    // porta fechada ou alavanca comum: antes de ler parede ou puxar papo
    const pa = J.portaPerto?.();
    if (pa && !obras.aberta(pa.dados.id)) return { em: pa, texto: pa.tipo === 'alavanca' ? 'Puxar a alavanca' : 'Abrir a porta', fazer: () => J.usarPorta(pa) };
    if (pa) return null; // porta aberta: fechar é o último recurso (jogo.js)
    return solto ? conversa(solto) : null;
  }

  // o botão da tela mostra exatamente o que interagir() vai fazer (js/ui/mundo_hud.js lê J.interacoes)
  let ctx = null, tCtx = 0;
  (J.interacoes ||= []).push(() => {
    const t = performance.now(); if (t - tCtx > 120) { tCtx = t; ctx = conversando || !J.jogador.vivo ? null : acaoPerto(); if (!ctx && J.achados) { const a = perto(J.achados.lista, 2.4); if (a) ctx = { texto: 'Ler', nome: a.l.titulo || '', em: a, icone: 'pergaminho' }; } }
    return ctx && { texto: ctx.texto, icone: ctx.icone, nome: ctx.nome, x: ctx.em.x, y: ctx.em.y, z: ctx.em.z };
  });

  // ---------- o personagem usa o que a história dá: arma, roupa, vida, poderes, poções ----------
  function ficha(curar) {
    const j = J.jogador, a = regras.atributos(); if (!j) return;
    for (const [k, m, v] of [['vida', 'vidaMax', a.vidaMaxima], ['folego', 'folegoMax', a.folegoMaximo], ['energia', 'energiaMax', a.energiaMaxima]]) { const f = j[k] / (j[m] || 1); j[m] = v || 100; j[k] = curar ? j[m] : Math.min(j[m], f * j[m]); }
    j.poderes = regras.tela.slots();
  }
  let ligado = false, filaRoupa = Promise.resolve();
  function vestir(d) {
    const j = J.jogador; if (!j || !ligado || !('visual' in d)) return; // o mesmo nome chega também como evento de missão, sem visual
    if (d.slot === 'arma') { const arma = regras.vestido().arma; j.armas = j.armas.filter(x => x === arma); j.equipar(arma); }
    else if (d.slot !== 'amuleto' && j.pessoa?.trocar) filaRoupa = filaRoupa.then(() => j.pessoa.trocar(d.slot, d.visual || null)).catch(e => console.warn('roupa', d.slot, e.message));
    ficha();
  }
  function ligarJogador() {
    const j = J.jogador; ligado = true; j.calcular = (mult, alvo, c = {}) => regras.dano({ ...c, mult, tipo: c.tipo || 'leve' }, alvo?.ficha || {});
    j.mitigar = (d, i) => regras.mitigar(d, i); ficha(true); const v = regras.vestido(); if (v.arma) j.equipar(v.arma);
    if (regras.e.inv.length) for (const sl in v.roupa) if (!/^prisioneiro/.test(v.roupa[sl])) vestir({ slot: sl, visual: v.roupa[sl] });
  }
  regras.em('equipou', vestir);
  regras.em('nivel', () => ficha(true)); regras.em('poder', d => { if (regras.e?.poderes.includes(d.id)) ficha(); });
  // primeira arma e peça de roupa melhor que a de preso: veste na hora
  regras.em('item', d => { const I = ITENS[d.id], x = d.item, e = regras.e; if (!J.jogador || !I?.slot || !x?.uid) return; const at = regras.item(e.eq[I.slot]); if (!at || (ITENS[at.id].conjunto === 'prisioneiro' && I.conjunto !== 'prisioneiro')) setTimeout(() => { const ja = regras.item(e.eq[I.slot]); if (regras.item(x.uid) && (!ja || (ITENS[ja.id].conjunto === 'prisioneiro' && I.conjunto !== 'prisioneiro'))) regras.equipar(x.uid); }); });
  regras.em('usou', d => { const j = J.jogador, u = d.uso; if (!u || !j?.vivo) return; if (d.cura) j.vida = Math.min(j.vidaMax, j.vida + d.cura); if (d.energia) j.energia = Math.min(j.energiaMax, j.energia + d.energia * j.energiaMax); if (u.folego) j.folego = j.folegoMax; });
  function beber() { const j = J.jogador, x = ['pocao_vida', 'pocao_vida_forte', 'carne_assada', 'pao_duro'].map(id => regras.e.inv.find(i => i.id === id)).find(Boolean); if (j.vida >= j.vidaMax) return ui.aviso('Você está inteiro.'); if (!x) return ui.aviso('Nada para beber ou comer.'); regras.usar(x.uid); ui.som?.('ui_confirmar'); }

  // ---------- etapas com relógio (etapa.tempo) ----------
  function relogio(dt) {
    let achou = null; for (const id in regras.e.missoes.ativas) { const E = M().etapa(id); if (E?.tempo) { achou = [id, E]; break; } }
    if (!achou) { M().relogio = null; return; } const [id, E] = achou, a = regras.e.missoes.ativas[id];
    let R = M().relogio; if (!R || R.id !== id || R.etapa !== E.id) R = M().relogio = { id, etapa: E.id, resta: E.tempo, corre: false };
    R.corre ||= a.prog.some(x => x > 0) || !E.objetivos[0].lugar; // só conta depois do primeiro ponto
    if (R.corre && !conversando && (R.resta -= dt) <= 0) { M().relogio = null; M().reiniciarEtapa(id); ui.aviso({ titulo: 'O tempo acabou', texto: 'Volte ao começo e tente de novo.' }); }
  }

  // ---------- coisas que aparecem perto do jogador (~2x/s) ----------
  const postos = new Map(), feixes = new Map();
  function feixe(L) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 700, 12, 1, true), new THREE.MeshBasicMaterial({ color: COR_TORRE[L.elem] || '#ffd27a', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(L.x, L.y + 40 + 350, L.z); cena.add(m); return m;
  }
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
    // alavanca puxada antes da hora também vale
    for (const o of pendentes('interagiu')) { const a = obras.pontos.find(p => p.tipo === 'alavanca' && p.dados?.id === alvoDe(o)); if (a?.dados.abre && obras.aberta(a.dados.abre)) regras.emitir('interagiu', { alvo: alvoDe(o), qtd: 1 }); }
    // coisas de objetivo que nenhuma ação criou
    for (const o of pendentes('interagiu', 'libertou', 'pegou')) {
      const id = alvoDe(o); if (!o.lugar || objetos.has(id) || erguendo.has(id) || id === 'prisioneiro' || obras.pontos.some(p => p.dados?.id === id)) continue;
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
    // torre acesa: coluna de luz no céu, vista de longe (fica para sempre)
    for (const id of e.torres) if (!feixes.has(id) && LUG[id]) feixes.set(id, feixe(LUG[id]));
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
    if (!evento) AQUI.p = null;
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
    const P = J.jogador.pos, reg = regiaoEm(P.x, P.z);
    const h = J.ceu?.hora ?? 12, ev = M().eventoMundo(reg, h < 6 || h > 19); if (!ev) return;
    evento = { id: ev.id, t: ev.expira || 240, ponto: null }; if (!M().iniciar(ev.id)) evento = null; else ondeAcao('aqui'); // marcador no mapa e na bússola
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
    // guardas que já estavam no cenário entram nas regras; o carcereiro de verdade quem põe é a missão
    for (const s of [...J.inimigos]) { if (s.nome === 'Carcereiro') tirarSer(s); }
    const contas = () => { for (const s of J.inimigos) if (!s.ficha && !s.fera) { s.tipoRpg = 'guarda_cela'; s.ficha = regras.criarInimigo('guarda_cela', { regiao: 'masmorra', elite: false }); s.vida = s.vidaMax = s.ficha.vida; s.nivel = s.ficha.nivel; s.d.dano = s.ficha.dano * .85; } };
    if (J.continuar && regras.carregar()) {
      contas(); const e = regras.e, j = J.jogador; J.ceu && (J.ceu.hora = e.hora ?? J.ceu.hora);
      for (const s of [...J.inimigos]) if (s.chave && e.marcas['morto_' + s.chave]) tirarSer(s);
      for (const k in e.marcas) if (k.startsWith('solta_')) obras.porta(k.slice(6), true);
      for (const id of e.baus) obras.porta(id, true);
      for (const id of Object.keys(e.missoes.ativas)) if (M().def(id)?.tipo === 'evento') M().abandonar(id); // encontro de rua não sobrevive ao recarregar
      M().retomar();
      if (e.pos) voltarAo(e.pos);
      ligarJogador();
      return true;
    }
    regras.novo({ nome: cfg.nome || 'Forasteiro', povo, cfg }); contas(); ligarJogador();
    M().comecar();
    return false;
  }
  // depois da morte: masmorra = lugar da etapa; fora = Refúgio (se já conhecido) ou a Boca do Esgoto
  async function renascer() {
    for (const s of J.inimigos) if (s.vivo) { s.alvo = null; s.alerta = 0; s.vida = s.vidaMax; s.pos.copy(s.casa); s.mudar('parado'); }
    let lugar = null;
    if (dentro()) { const o = pendentes('chegou', 'interagiu', 'falou', 'matou', 'libertou')[0]; lugar = o?.lugar === 'masm_cisterna' ? 'masm_esgoto' : o?.lugar?.startsWith('masm_') ? o.lugar : 'masm_cela'; if (lugar === 'masm_tunel' || lugar === 'masm_poco') lugar = 'masm_guarda'; if (lugar === 'masm_chaves') lugar = 'masm_corredor'; }
    else lugar = regras.e.lugares.includes('refugio') ? 'refugio' : 'saida';
    // não levanta no meio dos inimigos: tenta o lugar da etapa, o corredor e a cela
    const limpo = l => { const q = posicaoDe(l); return q && !J.inimigos.some(s => s.vivo && Math.hypot(s.pos.x - q.x, s.pos.z - q.z) < 11 && Math.abs(s.pos.y - q.y) < 4); };
    if (dentro() && !limpo(lugar)) lugar = ['masm_corredor', 'masm_cela'].find(limpo) || 'masm_cela';
    const p = posicaoDe(lugar); await voltarAo({ x: p.x, y: chaoEm(p.x, p.z, p.y), z: p.z, ry: 0 });
  }

  return {
    npcs, objetos, comecar, renascer, salvar, criarInimigo,
    falando: () => conversando || falas.length > 0 || tFala > 0,
    // devolve true se havia alguém ou algo da história ao alcance
    interagir() {
      if (conversando) return true;
      const a = acaoPerto(); if (!a) return false;
      a.fazer(); return true;
    },
    atualizar(dt) {
      const P = J.jogador.pos, t = performance.now() / 1000;
      const u = rastro.at(-1);
      if (J.jogador.noChao !== false && (!u || Math.hypot(u.x - P.x, u.z - P.z) > .6 || Math.abs(u.y - P.y) > .6)) { if (u && Math.hypot(u.x - P.x, u.z - P.z) > 12) rastro.length = 0; rastro.push({ x: P.x, y: P.y, z: P.z }); if (rastro.length > 160) { rastro.splice(0, 40); for (const n of npcs.values()) if (n.ir) n.ir = Math.max(0, n.ir - 40); } }
      for (const n of npcs.values()) {
        if (!n.pessoa) continue;
        const dx = P.x - n.pos.x, dz = P.z - n.pos.z, D = Math.hypot(dx, dz); let vel = 0, rumo = 0;
        if (segue === n.id && D > 2.4) {
          // anda por onde o jogador andou: assim passa por portas e escadas e não fica preso numa parede
          if (n.ir === undefined || n.ir >= rastro.length) { let m = 1e9; n.ir = 0; rastro.forEach((c, i) => { const k = Math.hypot(c.x - n.pos.x, c.z - n.pos.z) + Math.abs(c.y - n.pos.y) * 2; if (k <= m) { m = k; n.ir = i; } }); }
          if (D > 26 || Math.abs(P.y - n.pos.y) > 6 || rastro.length - n.ir > 60) { n.ir = Math.max(0, rastro.length - 4); const c = rastro[n.ir]; if (c) n.pos.set(c.x, c.y, c.z); }
          const c = rastro[n.ir] || P, cx = c.x - n.pos.x, cz = c.z - n.pos.z, k = Math.hypot(cx, cz);
          if (k < .35) n.ir++; else { vel = D > 6 ? 4.4 : 2; const a = Math.min(k, vel * dt); n.pos.x += cx / k * a; n.pos.z += cz / k * a; n.pos.y += (c.y - n.pos.y) * Math.min(1, dt * 6 / Math.max(.3, k)); rumo = Math.atan2(cx, cz); }
        }
        n.ry = vel ? rumo : D < 6 ? Math.atan2(dx, dz) : n.casaRy;
        if (n.id === 'quadro') n.ry = n.casaRy;
        const ver = n.extra ? 200 : 60; n.pessoa.g.visible = D < ver;
        if (D >= ver) continue;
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
        } else { escondido = 0; if (p && P.y < -100 && Math.hypot(p.x - P.x, p.z - P.z) > 17) regras.emitir('escapou', { alvo: alvoDe(esconder) }); } // já passou adiante sem ser visto
      }
      if (classePendente && !conversando) { classePendente = false; if (!regras.e.classe) ui.classe().then(id => regras.escolherClasse(id)); }
      encontros(dt); relogio(dt);
      if (J.controles?.apertou?.('cura')) beber();
      if ((tLento -= dt) <= 0) {
        tLento = .5; povoar(); marcar();
      }
      if (dentro() && P.y < -230 && seguro) J.jogador.teleportar(seguro.x, seguro.y, seguro.z, J.jogador.ry); // caiu para fora do cenário
      if (J.jogador.estado === 'chao' && J.jogador.vida > 0 && (P.x < 2500 || P.y > -212)) (seguro ||= { x: 0, y: 0, z: 0 }).x = P.x, seguro.y = P.y, seguro.z = P.z;
      if ((tSalvar += dt) > 30 && !J.jogador.emCombate) { tSalvar = 0; salvar(); }
    },
  };
}
