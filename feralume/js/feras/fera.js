// Fera: os mamíferos de assets/feras/mamiferos, animados em código (patas com IK, pescoço, cauda, pasto, morte).
// Aproveita o motor de movimento do Monstro (js/feras/monstros); só o carregamento e o material são daqui.
// Interface de Fera (CONTRATO.md): await Fera.carregar(ids) · new Fera(id,{escala,seed,tom}) · g, raio, altura, sela, ataques,
//   atualizar(dt,{vel (mundo),giro,chao,morto,dano,olhar,pastar}) · atacar(nome) · lod(0|1|2) · dispose()
// Os ossos dos GLBs têm giro identidade no repouso: +z é a frente, +x a esquerda.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Monstro, CI, lim, amort, suave } from './monstros/monstro.js';
import { ESPECIES } from './especies.js';

const BASE = new URL('../../assets/feras/mamiferos/', import.meta.url).href, V3 = THREE.Vector3, Q4 = THREE.Quaternion, _p = new V3;
const cache = new Map(), prontos = new Map(); let gl, tex;

const texturas = () => tex ||= (() => {
  const tl = new THREE.TextureLoader(), t = n => { const x = tl.load(BASE + n); x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; x.anisotropy = 4; return x; };
  return { fios: t('fios.webp'), olhos: t('olhos.webp') };
})();

// cor por vértice só em RGB (o 4º canal guarda translucidez, que o material comum leria como opacidade)
function corRGB(geo) {
  const c = geo.getAttribute('color'); if (!c || c.itemSize === 3) return;
  const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

function carregarModelo(id) {
  if (!cache.has(id)) cache.set(id, (async () => {
    gl ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const g = await gl.loadAsync(BASE + id + '.glb'), malhas = [];
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isSkinnedMesh) malhas.push(o); });
    const esq = malhas[0].skeleton, nomes = esq.bones.map(b => b.name);
    const ossos = esq.bones.map(b => [b.name, nomes.includes(b.parent?.name) ? b.parent.name : null, b.getWorldPosition(new V3()).toArray()]);
    const partes = malhas.map(o => { corRGB(o.geometry); return { nome: o.name, geo: o.geometry, inv: o.skeleton.boneInverses, bind: o.bindMatrix.clone(), mat: o.material, ordem: o.skeleton.bones.map(b => nomes.indexOf(b.name)) }; });
    const extra = g.scene.userData; return { id, ossos, partes, pontas: extra.pontas, sela: extra.sela };
  })());
  return cache.get(id);
}

export class Fera extends Monstro {
  static ESPECIES = ESPECIES;
  static async carregar(ids = Object.keys(ESPECIES)) { await Promise.all(ids.map(async i => prontos.set(i, await carregarModelo(ESPECIES[i]?.modelo || i)))); }

  constructor(id, { escala = 1, seed = 1, tom = '#ffffff' } = {}) {
    // não chama super(): o construtor do Monstro só sabe ler os modelos dele
    const f = Object.create(new.target.prototype); f.montar(id, escala, seed, tom); return f;
  }
  montar(id, escala, seed, tom) {
    const E = ESPECIES[id], md = prontos.get(id); if (!md) throw Error('carregue antes: ' + id);
    Object.assign(this, { id, md, g: new THREE.Group(), nome: E.nome, ossoDe: {} }); this.g.name = 'fera_' + id;
    let s = (seed * 2654435761) >>> 0 || 1; this.rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const O = md.ossos, n = O.length; this.n = n; this.ix = {}; O.forEach((o, i) => this.ix[o[0]] = i); this.ix.mandibula = this.ix.mand;
    this.pai = O.map(o => o[1] ? this.ix[o[1]] : -1); this.rp = O.map(o => new V3(...o[2])); this.off = O.map((o, i) => this.pai[i] < 0 ? this.rp[i].clone() : this.rp[i].clone().sub(this.rp[this.pai[i]]));
    this.lq = O.map(() => new Q4()); this.mq = O.map(() => new Q4()); this.mp = O.map(() => new V3()); this.ls = new Float32Array(n).fill(1); this.fixo = new Uint8Array(n);
    this.b = O.map(o => { const b = new THREE.Bone(); b.name = o[0]; return b; });
    O.forEach((o, i) => { this.b[i].position.copy(this.off[i]); (this.pai[i] < 0 ? this.g : this.b[this.pai[i]]).add(this.b[i]); });

    const cor = new THREE.Color(tom), T = texturas();
    this.mats = []; this.parte = {};
    for (const p of md.partes) {
      const src = p.mat; let m;
      if (p.nome === 'pelo') m = new THREE.MeshStandardMaterial({ map: T.fios, color: cor, vertexColors: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .92 });
      else if (p.nome === 'olhos') m = new THREE.MeshStandardMaterial({ map: T.olhos, roughness: .12 });
      else m = this.corpoMat || (this.corpoMat = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, aoMap: src.aoMap, color: cor, vertexColors: true, roughness: 1, metalness: 0 }));
      if (!this.mats.includes(m)) this.mats.push(m);
      const mesh = new THREE.SkinnedMesh(p.geo, m); mesh.bind(new THREE.Skeleton(p.ordem.map(i => this.b[i]), p.inv), p.bind); mesh.castShadow = p.nome !== 'olhos'; mesh.receiveShadow = true;
      this.parte[p.nome] = mesh; this.g.add(mesh);
    }
    const R = this.rp[0].y; this.def = criarDef(E, md, this); this.u = { uResp: { value: 0 }, uBrilho: { value: 1 }, uDano: { value: 0 }, uVib: { value: 0 }, uDis: { value: 0 } };
    for (const m of Object.values(this.parte)) m.boundingSphere = new THREE.Sphere(new V3(0, R * .8, 0), R * 2.6);
    this.sela = null; if (E.montavel && md.sela) { this.sela = new THREE.Object3D(); this.sela.position.set(...md.sela).sub(this.rp[0]); this.b[0].add(this.sela); }
    this.P = new Float32Array(80); this.t = this.rnd() * 50; this.vel = new V3(); this.v = 0; this.giro = 0; this.fase = this.rnd(); this.alt = 0; this.altV = 0; this.pit = 0; this.rol = 0; this.acel = 0; this.olh = { y: 0, x: 0, ay: 0, ax: 0, t: 0 }; this.imp = { y: 0, vy: 0, x: 0, vx: 0, z: 0, vz: 0 }; this.furia = 0; this.furiaAlvo = 0; this.voo = 0; this.tm = -1; this.pisca = 2; this.ryA = null; this.dan = 0; this.atq = null; this.nivel = 0; this.batida = 0; this.brBase = 0; this.escOsso = []; this.pasto = 0; this.pastoAlvo = 0;
    this.esc = escala; this.g.scale.setScalar(escala); this.raio = E.raio * escala; this.altura = E.altura * escala;
    this.pernas = this.def.pernas.map((L, i) => this._perna(L, i)); for (const L of this.pernas) { L.hRaiz = this.rp[this.ix[L.alto]].y; L.ia = this.ix[L.alto]; L.im = L.meio ? this.ix[L.meio] : -1; }
    this.cauda = this._cadeia(['rabo1', 'rabo2', 'rabo3', 'rabo4', 'rabo5']); this.pesc = ['pesc1', 'pesc2', 'pesc3'].map(x => this.ix[x]); this.cab = this.ix.cabeca; this.col = [this.ix.torax];
    this.ataques = Object.entries(this.def.ataques).map(([nome, a]) => ({ nome, alcance: a.alcance, arco: a.arco, tempo: a.tempo, dano: a.dano, dur: a.dur, avanco: a.avanco || 0 }));
    this.gravar();
  }
  atualizar(dt, o = {}) {
    this.pastoAlvo = o.pastar && !o.morto ? 1 : 0;
    super.atualizar(dt, o);
    const d = this.dan * .55; for (const m of this.mats) m.emissive.setRGB(d, d * .12, d * .06);
  }
  lod(n) { this.nivel = n > 1 ? 1 : n; const P = this.parte; if (P.corpo0) P.corpo0.visible = n === 0; if (P.corpo1) P.corpo1.visible = n > 0; if (P.olhos) P.olhos.visible = n === 0; if (P.pelo) P.pelo.visible = n < 2; for (const m of Object.values(P)) if (m !== P.olhos && m !== P.pelo) m.castShadow = n < 2; }
  dispose() { for (const m of this.mats) m.dispose(); for (const m of Object.values(this.parte)) m.skeleton.dispose(); this.g.removeFromParent(); }
}

// receita de movimento: igual para todos os quadrúpedes, afinada por espécie
function criarDef(E, md, fera) {
  const h = md.ossos[0][2][1], pt = md.pontas, M = E.marcha;
  const perna = (s, frente, fase, corre) => {
    const n = frente ? ['radio', 'carpo', 'mao'] : ['tibia', 'tarso', 'pe'], fim = pt[n[2] + s];
    return { ossos: n.map(x => x + s), alto: (frente ? 'escap' : 'femur') + s, meio: frente ? 'umero' + s : null, frente, pe: [fim[0], 0, fim[2]], polo: [0, 0, frente ? 1 : -1], fase, corre, solto: [0, h * .1, frente ? -h * .04 : h * .07] };
  };
  const g = M.salto ? [.5, .62, 0, .1] : [.5, .6, 0, .1]; // galope: traseiras juntas, depois dianteiras
  const lado = fera.rnd() < .5 ? -1 : 1, deitar = -(h - E.largura);
  return {
    pernas: [perna('E', true, .25, g[0]), perna('D', true, .75, g[1]), perna('E', false, 0, g[2]), perna('D', false, .5, g[3])],
    marcha: { passo: M.passo, alonga: M.alonga ?? .22, apoio: M.apoio ?? .66, levanta: M.levanta, corre: M.corre, galope: M.galope, trote: M.corre, bob: h * .016, gingado: h * .008, rola: .025, torce: .035, onda: .035, folga: h * .11, raioGiro: h * .55, rolaPe: .8 },
    caudaK: { semChao: true, onda: E.caudaOnda ?? .12, ocio: .07, rig: 30, am: 6 }, ritmo: .3, fechada: .02, giroCab: 1.1,
    ataques: E.ataques || {},
    morte: { chaves: [[.22, { px: -.4, boca: .5, y: deitar * .12, cz: .18 * lado }], [.75, { y: deitar, cz: 1.5 * lado, px: .25, hx: .15, solta: 1, boca: .35, kx: .3 * lado }, 'i'], [.9, { y: deitar * .95, cz: 1.44 * lado, px: .1 }, 'o'], [1.1, { y: deitar, cz: 1.5 * lado, px: .3, hx: .2 }, 'i'], [1.8, { y: deitar, cz: 1.5 * lado, px: .32, hx: .2, solta: 1, boca: .25 }]] },
    antes(f, dt) {
      const vivo = f.tm < 0, P = f.P;
      f.pasto = amort(f.pasto, f.pastoAlvo, 2.4, dt); const pa = suave(0, 1, f.pasto);
      if (pa > .01) { P[CI.px] += E.pasto[0] * pa; P[CI.hx] += E.pasto[1] * pa + Math.sin(f.t * 7) * .05 * pa; P[CI.boca] += (Math.sin(f.t * 9) * .5 + .5) * .14 * pa; f.olh.x = f.olh.ax = 0; f.olh.y *= 1 - pa * .5; f.raizP.y -= h * .025 * pa; f.gira(f.ix.torax, .12 * pa, 0, 0); }
      f.raizP.y -= h * .012; // folga para as patas alcançarem o chão
      f.ls[f.ix.ventre] = 1 + f.resp * .035;
      if (!vivo) return;
      for (const L of f.pernas) { // ombro e quadril balançam junto com o passo
        if (!L.ini) continue; f.localDe(L.mundo, _p); const dz = _p.z - L.casa.z, sobe = Math.max(0, _p.y - L.casa.y), a = lim(-Math.atan2(dz, L.hRaiz) * .75, -.55, .55);
        if (L.frente) { f.gira(L.ia, a * .55, 0, 0); f.gira(L.im, a * .45 - sobe / h * .5, 0, 0); } else f.gira(L.ia, a * .8 - sobe / h * .4, 0, 0);
      }
      const o = Math.pow(Math.max(0, Math.sin(f.t * 1.9 + 1)), 24); f.gira(f.ix.orelhaE, -o * .5, 0, o * .35); f.gira(f.ix.orelhaD, -Math.pow(Math.max(0, Math.sin(f.t * 1.3)), 24) * .5, 0, 0);
    },
  };
}
