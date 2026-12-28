// Roupas: peças .peca moldadas no corpo, unidas numa só malha por pessoa e num só material (matriz de texturas).
// vestir(pessoa,slot,id) | vestirTudo(pessoa,{slot:id}) | vestirMontado | ROUPAS | ARMAS | CONJUNTOS | malhaArma(id)
import * as THREE from 'three';
import { recuo, ehPerna, noPe, pesosSaia, esticar, apertar } from './aparencia_cobrir.js';
import { carregarPeca, dados, geoCorpo, vestirMalha } from './corpo.js';
import { Tecido } from './tecido.js';
import { ROUPAS, CONJUNTOS, SLOTS, serveEm, SEM_BARRA } from './roupas_dados.js';
import { ARMAS, malhaArma, bainhaDe } from './armas.js';
export { ROUPAS, CONJUNTOS, SLOTS, serveEm, ARMAS, malhaArma, bainhaDe };
const BASE = new URL('../../assets/pecas/roupa/', import.meta.url).href;
// ---------- material único
const U = { matA: { value: null }, matB: { value: null }, escM: { value: new Float32Array(18).fill(1) }, sujeira: { value: 1 } };
let prMat = null;
export function carregarMateriais({ tex = 1024, anis = 4 } = {}) {
  return prMat ||= (async () => {
    const inf = await fetch(BASE + 'mat.json').then(r => r.json()), n = inf.nomes.length, L = tex >= 1024 ? 512 : 256;
    const le = async f => {
      const b = await createImageBitmap(await fetch(BASE + f).then(r => r.blob()), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = L; c.height = L * n;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, L, L * n); b.close();
      const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, L, L * n).data.buffer), L, L, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; c.width = 1; return t;
    };
    [U.matA.value, U.matB.value] = await Promise.all([le('matA.webp'), le('matB.webp')]); inf.metros.forEach((m, i) => U.escM.value[i] = 1 / m);
  })();
}
const GL_V = 'attribute vec4 cor;attribute vec4 cor2;attribute vec4 det;varying vec4 vCor;varying vec4 vCor2;varying vec4 vDet;varying vec2 vUvR;\n';
const GL_F = `uniform mediump sampler2DArray matA;uniform mediump sampler2DArray matB;uniform float escM[18];uniform float sujeira;varying vec4 vCor;varying vec4 vCor2;varying vec4 vDet;varying vec2 vUvR;\n`;
const GL_M = `
{ int Lc=int(vCor.a*255.+.5); float e=escM[Lc]; bool enf=Lc==13; vec2 ruv=enf?vec2(vUvR.x*e,vUvR.y):vUvR*e; bool duro=(Lc>=9&&Lc<=12)||Lc==15; bool pano=Lc<=4||Lc==7||Lc==14;
vec2 muv=enf?vUvR*vec2(1.4,.3):vUvR*(duro?1.67:1.33); float Lm=duro||Lc==5||Lc==6?17.:16.;
vec3 a=texture(matA,vec3(ruv,float(Lc))).rgb, b=texture(matB,vec3(ruv,float(Lc))).rgb, m=texture(matB,vec3(muv,Lm)).rgb; vec2 ma=texture(matA,vec3(muv,Lm)).rg;
vec3 dob=vec3(.5); vec2 dq=vec2(0.); float mole=pano||enf?1.:Lc==5||Lc==6?.55:0.; if(mole>0.&&!enf){ dob=texture(matB,vec3(vUvR.yx*vec2(.42,1.05)+.37,16.)).rgb; vec3 d2=texture(matB,vec3(vUvR*vec2(2.9,1.9)+.11,16.)).rgb; dq=((dob.gr*2.-1.)*.46+(d2.rg*2.-1.)*.30)*mole*(.45+.9*vDet.y); dob.b=mix(dob.b,d2.b,.35); } // dobras largas + amassado
float ao=vCor2.a, g=vDet.x, l=a.r*2.; l=pow(l,1.5);
float gz=smoothstep(.45,.95,g*.75+(a.r-.5)*.9+(m.b-.5)*1.6);
bool pol=vDet.w>.6&&vDet.w<.72; if(pol) l=mix(1.,l,.22); vec3 c1=vCor.rgb, c2=vCor2.rgb; vec3 c=mix(c1,c2,a.g)*l; float rg=b.b, mt=a.b;
if(mt>.5){ c=mix(c,c1*1.25+.05,gz*.55); rg=mix(rg,rg*.62,gz); c*=mix(1.,.84,ma.g*(1.-g)); rg+=(m.b-.5)*.22+ma.g*.05; c*=.62; if(pol){ c=mix(c1*.88,c,.35)*mix(1.,1.15,g); rg=mix(.36,.24,g)+(m.b-.5)*.20+ma.g*.07; } }
else if(Lc==5||Lc==6||(enf&&!pano&&vDet.w>.5)){ c=mix(c,c2*.9,gz*.5); rg=mix(rg,.86,gz*.6)+(m.b-.5)*.3; c*=.86+.28*ma.r*1.; }
else { c=mix(c,c*1.18+.018,gz*.6); c*=.80+.4*ma.r; }
float sj=clamp(vDet.z*1.5*(.35+ma.g*.9)-.18,0.,1.)*sujeira; c=mix(c,vec3(.085,.062,.042)*(.6+.8*ma.r),sj*(mt>.5?.45:.72)); rg=mix(rg,.92,sj*.8); mt*=1.-sj*.7;
if(mt<.5) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.84)*.82;
c*=mix(vec3(.62,.56,.52),vec3(1.),smoothstep(.0,.75,ao)); if(mole>0.){ float cv=clamp(1.-length(dq)*.55,0.,1.); c*=mix(1.,.74+.30*cv,mole); float fio=texture(matA,vec3(ruv*vec2(.13,.9),float(Lc))).r*2.; if(pano) c*=mix(1.,fio*fio,.35); rg=clamp(rg+.06*(1.-cv),0.,1.); }
vec2 q=(b.rg*2.-1.)*(Lc==7?1.3:1.15)+dq+(m.rg*2.-1.)*vDet.y*(duro?.22:Lc==5||Lc==6?.45:.4);
vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vUvR),s1=dFdy(vUvR); vec3 N=normal,q1p=cross(q1,N),q0p=cross(N,q0),T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y; float dt=max(dot(T,T),dot(B,B)); float sc=dt==0.?0.:inversesqrt(dt);
vec3 nn=normalize(T*q.x*sc-B*q.y*sc+N*sqrt(max(1.-dot(q,q),.20))); normal=nn;
float nv=clamp(dot(nn,normalize(vViewPosition)),0.,1.); if(pano) c+=(c*.8+.012)*pow(1.-nv,3.)*(Lc==2||Lc==7?1.4:.45);
float vr=length(fwidth(nn)); rg=sqrt(min(rg*rg+vr*vr*.35,1.));
diffuseColor.rgb=c; roughnessFactor=clamp(rg,.16,1.); metalnessFactor=clamp(mt,0.,1.); aoRoupa=ao; if(vDet.w<.25&&vDet.w>.02) totalEmissiveRadiance+=c1*3.; }`;
export function materialRoupa({ pele = true } = {}) {
  const k = 'm' + pele; if (materialRoupa[k]) return materialRoupa[k];
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .8, metalness: 0, side: THREE.DoubleSide }); m.name = 'roupa';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = GL_V + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvCor=vec4(pow(cor.rgb,vec3(2.2)),cor.a);vCor2=vec4(pow(cor2.rgb,vec3(2.2)),cor2.a);vDet=det;vUvR=uv;');
    s.fragmentShader = GL_F + s.fragmentShader.replace('void main() {', 'void main() { float aoRoupa=1.;').replace('#include <normal_fragment_maps>', GL_M).replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=aoRoupa;reflectedLight.indirectSpecular*=aoRoupa*aoRoupa;reflectedLight.directDiffuse*=mix(.55,1.,aoRoupa);reflectedLight.directSpecular*=mix(.25,1.,aoRoupa);{float rz=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.2);reflectedLight.indirectDiffuse+=rz*aoRoupa*(reflectedLight.indirectDiffuse*.9+irradiance*.022);}');
  };
  m.customProgramCacheKey = () => 'roupa3'; return materialRoupa[k] = m;
}
// ---------- peças
const PR = new Map();
export function carregarRoupa(id) {
  if (!PR.has(id)) PR.set(id, carregarPeca('roupa/' + id).then(p => { p._id = id;
    if (!p.q) return p; const [qw, qo, qu, u0, v0] = p.q, w = new Float32Array(p.w.length), o = new Float32Array(p.off.length), u = new Float32Array(p.uvq.length);
    for (let i = 0; i < w.length; i++) { w[i] = p.w[i] * qw; o[i] = p.off[i] * qo; } for (let i = 0; i < u.length; i += 2) { u[i] = p.uvq[i] * qu + u0; u[i + 1] = p.uvq[i + 1] * qu + v0; }
    return { ...p, w, off: o, uv: u, uvq: null, escSet: new Set(p.esconde) };
  })); return PR.get(id);
}
// posições da peça sobre um corpo
export function posicoes(corpo, pc, cresce = 0) {
  const P = corpo.pos, n = pc.nv, Q = new Float32Array(n * 3), s = pc.escala.map(([a, b, d], k) => Math.abs(P[a * 3 + k] - P[b * 3 + k]) / d); s[0] = s[2] = (s[0] + s[2]) / 2;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let v = pc.off[i * 3 + k] * s[k] * (1 + cresce); for (let j = 0; j < 3; j++) v += P[pc.ref[i * 3 + j] * 3 + k] * pc.w[i * 3 + j]; Q[i * 3 + k] = v; }
  esticar(pc, corpo, Q); return Q;
}
function normaisDe(P, tri, rv) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < tri.length; i += 3) { const a = rv[tri[i]] * 3, b = rv[tri[i + 1]] * 3, c = rv[tri[i + 2]] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}
// a camada de baixo recua onde encosta na de cima (calça furando a túnica)
function recuar(corpo, L, it, P, lod = 0) { const e = corpo.p.escala, m = new Float32Array(it.pc.nv); let N = null; for (const o of L) { if (o === it || o.corta || !((o.camada || 0) > (it.camada || 0)) || !o.pc.tri.length || !(o.pc.escSet?.size || /^(capa|capuz)/.test(o.pc._id))) continue; const r = recuo(it.pc, o.pc, corpo, posicoes, P); if (r) { N = r.N; for (let v = 0; v < m.length; v++) { const x = r.r[v] + (lod && r.cob[v] ? .014 : 0); if (x > m[v]) m[v] = x; } } } if (N) for (let v = 0; v < m.length; v++) if (m[v]) for (let k = 0; k < 3; k++) P[v * 3 + k] -= N[v * 3 + k] * m[v] * e; }
// ---------- cores
const PADRAO = { pano: '#8a7a62', pano2: '#5a4632', couro: '#4a2f1e', metal: '#a9abad', detalhe: '#a8842f', couro2: '#2b1c14', forro: '#6d604c', gema: '#5fb4ff' };
export const CANAIS = Object.keys(PADRAO);
const C = new THREE.Color(), lin = h => { C.set(h); return [C.r, C.g, C.b]; };
const mist = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export function paleta(cores = {}) {
  const c = { ...PADRAO, ...cores }, p = CANAIS.map(k => lin(c[k])), det = p[4], met = p[3], fio = lin(cores.fio || '#b39a6b');
  return (cam, can) => { // [cor, cor2] por camada e canal
    const a = p[can] || p[0];
    if (cam === 3) return [a, det]; if (cam === 13) return can === 3 || can === 4 ? [a, mist(a, [.02, .015, .01], .5)] : [a, can === 2 || can === 5 ? fio : det];
    if (cam === 14) return [a, met]; if (cam === 5) return [a, mist(a, lin('#b98a5c'), .45)]; if (cam === 6) return [a, mist(a, lin('#c49a70'), .3)];
    if (cam === 7) return [a, mist(a, [.75, .68, .58], .35)]; if (cam === 9 || cam === 10 || cam === 11 || cam === 15) return [a, lin(cam === 11 ? '#3f3a1e' : '#4a2a17')]; if (cam === 12) return [a, mist(a, [.03, .02, .012], .6)];
    return [a, mist(a, [.08, .06, .04], .5)];
  };
}
/* une peças numa geometria. L = [{pc, cores, camada, suj, cresce}]; lod 0..2 */
export function unir(corpo, L, { lod = 0, gema = true } = {}) {
  const J = []; let nv = 0, nt = 0;
  for (const it of L) {
    const { pc } = it, fora = L.filter(o => o !== it && (o.camada || 0) > (it.camada || 0) && o.pc.escSet?.size && !o.naoCobre); let tri = lod ? pc['tri' + lod] || pc.tri : pc.tri; if (!tri.length) continue; if (it.corta) { const t = [], q = v => { let s = 0; for (let d = 0; d < 4; d++) if (it.corta.has(pc.si[v * 4 + d])) s += pc.sw[v * 4 + d]; return s > 140; }; for (let i = 0; i < tri.length; i += 3) if (!(q(pc.rv[tri[i]]) || q(pc.rv[tri[i + 1]]) || q(pc.rv[tri[i + 2]]))) t.push(tri[i], tri[i + 1], tri[i + 2]); tri = t; if (!t.length) continue; }
    if (fora.length) { // some com o que ficou debaixo da camada de cima
      const cob = new Uint8Array(pc.nv), P0 = posicoes(corpo, pc, it.cresce), real = fora.map(o => recuo(pc, o.pc, corpo, posicoes, P0)?.cob); for (let i = 0; i < pc.nv; i++) { let k = 0; for (let j = 1; j < 3; j++) if (pc.w[i * 3 + j] > pc.w[i * 3 + k]) k = j; const v = pc.ref[i * 3 + k]; const pn = ehPerna(v); for (let q = 0; q < fora.length; q++) if (fora[q].slot === 'pes' ? it.slot !== 'pes' && (noPe(v) || fora[q].pc.escSet.has(v)) : !pn && real[q]?.[i] && fora[q].pc.escSet.has(v)) { cob[i] = 1; break; } }
      const t = []; for (let i = 0; i < tri.length; i += 3) if (!(cob[pc.rv[tri[i]]] && cob[pc.rv[tri[i + 1]]] && cob[pc.rv[tri[i + 2]]])) t.push(tri[i], tri[i + 1], tri[i + 2]); tri = t; if (!t.length) continue;
    }
    const mp = new Int32Array(pc.rv.length).fill(-1), us = []; for (const i of tri) if (mp[i] < 0) { mp[i] = us.length; us.push(i); }
    J.push({ it, tri, mp, us, a: nv }); nv += us.length; nt += tri.length;
  }
  const p = new Float32Array(nv * 3), q = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), c1 = new Uint8Array(nv * 4), c2 = new Uint8Array(nv * 4), de = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(nt) : new Uint16Array(nt); let o = 0; const alt = corpo.alt || 1.8;
  for (const { it, tri, mp, us, a } of J) {
    const { pc } = it, P = posicoes(corpo, pc, it.cresce); if (it.slot === 'torso') pesosSaia(pc, corpo, P); if (it.slot === 'cinto') apertar(pc, corpo, P, L, posicoes); recuar(corpo, L, it, P, lod); const N = normaisDe(P, pc.tri, pc.rv), pal = paleta(it.cores), mem = {}, enc = x => Math.round(Math.min(Math.max(x, 0), 1) ** (1 / 2.2) * 255);
    us.forEach((r, k) => {
      const i = a + k, v = pc.rv[r]; for (let d = 0; d < 3; d++) { p[i * 3 + d] = P[v * 3 + d]; q[i * 4 + d] = Math.round(N[v * 3 + d] * 127); } uv[i * 2] = pc.uv[r * 2]; uv[i * 2 + 1] = pc.uv[r * 2 + 1];
      for (let d = 0; d < 4; d++) { si[i * 4 + d] = pc.si[v * 4 + d]; sw[i * 4 + d] = pc.sw[v * 4 + d]; }
      const cam = pc.mt[r * 3], can = pc.mt[r * 3 + 1], [x, y] = mem[cam * 16 + can] ||= pal(cam, can).map(z => z.map(enc)); c1.set(x, i * 4); c1[i * 4 + 3] = cam; c2.set(y, i * 4); c2[i * 4 + 3] = it.slot === 'pes' ? Math.max(120, pc.ao[v]) : pc.ao[v]; const y_ = P[v * 3 + 1] / alt;
      if (pc._id === 'mascara_ferro') { const [c, l] = riscoMascara(P, v, corpo); for (let d = 0; d < 3; d++) { c1[i * 4 + d] = l ? Math.min(255, c1[i * 4 + d] * c) : c1[i * 4 + d] * c; c2[i * 4 + d] = c2[i * 4 + d] * c; } }
      de[i * 4] = Math.min(255, pc.gs[v] * (it.gasto ?? 1)); de[i * 4 + 1] = pc.mt[r * 3 + 2]; de[i * 4 + 2] = 255 * Math.min(1, (it.suj ?? .3) * (.35 + Math.max(0, 1 - y_ * 2.2) * 1.1)); de[i * 4 + 3] = can === 7 && gema ? 26 : can === 2 || can === 5 ? 255 : 100;
    });
    for (const t of tri) ix[o++] = a + mp[t];
  }
  const g = new THREE.BufferGeometry(), at = (n, x, k, z) => g.setAttribute(n, new THREE.BufferAttribute(x, k, z)); at('position', p, 3); at('normal', q, 4, true); at('uv', uv, 2); at('skinIndex', si, 4); at('skinWeight', sw, 4, true); at('cor', c1, 4, true); at('cor2', c2, 4, true); at('det', de, 4, true); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
// a máscara do inquisidor é uma chapa lisa: pinta fendas dos olhos, respiros na boca e a crista do nariz para ler como rosto de ferro
function riscoMascara(P, v, corpo) {
  const e = corpo.junta('eye_l'), x = P[v * 3], y = P[v * 3 + 1], ax = Math.abs(x), dy = y - e.y, k = corpo.alt / 1.8 || 1;
  if (Math.abs(dy) < .0062 * k && ax > .016 * k && ax < .046 * k) return [.04, false];
  if (Math.abs(dy + .07 * k) < .0045 * k && ax < .026 * k) return [.25, false];
  if ((ax < .0075 * k && dy < .05 * k && dy > -.048 * k) || (dy > .011 * k && dy < .022 * k && ax < .06 * k)) return [1.35, true];
  return [1, false];
}
// ---------- vestir
const povoDe = p => p.cfg?.povo || p.povo || 'humano';
async function preparar(pessoa) {
  const V = pessoa.vestido || {}, L = [], esc = new Set(), povo = povoDe(pessoa); let fem = pessoa.cfg?.corpo?.fem ?? pessoa.corpo.p.fem ?? 0;
  for (const slot of SLOTS) {
    const v = V[slot]; if (!v) continue; const d = ROUPAS[v.id]; if (!d) continue;
    for (const p of d.pecas.flatMap(p => (p.id || p) === 'botas_curtas' ? [p, { id: 'forro_bota' }] : [p])) { const o = typeof p === 'string' ? { id: p } : p; if (!serveEm(o, povo) || (o.sexo && (o.sexo === 'f') !== (fem > .5)) || (o.sem && o.sem.some(s => V[s]))) continue; const pc = await carregarRoupa(o.id).catch(e => (console.warn('peça', o.id, e.message), null)); if (!pc) continue; L.push({ pc, slot, camada: (d.camada || 0) + (o.camada || 0), cores: { ...d.cores, ...o.cores, ...v.cores }, suj: v.suj ?? d.suj, gasto: d.gasto, cresce: o.cresce, naoCobre: o.naoCobre }); if (!o.naoCobre) pc.esconde.forEach(i => esc.add(i)); if (/^(botas|sapatos|forro_bota)/.test(o.id)) for (let i = 0; i < 13380; i++) if (noPe(i)) esc.add(i); } // calçado fechado: o pé nunca fura o couro
  }
  if (L.some(l => l.pc._id.startsWith('ombreiras'))) { const c = new Set(pessoa.esq.lista.keys()); L.forEach(l => { if (/^capa_(pesada|curta)/.test(l.pc._id)) l.corta = c; if (/^capuz/.test(l.pc._id)) l.corta = new Set([...c].filter(i => /^(upperarm|clavicle)/.test(pessoa.esq.lista[i].name))); }); } // com ombreiras a capa fica só com o pano: a gola cobria e era furada por elas
  // nunca sem roupa: entra a roupa de baixo
  if (SEM_BARRA.includes(povo)) { const c = new Set(); pessoa.esq.lista.forEach((o, i) => { if (/^(thigh|calf|foot|ball)/.test(o.name)) c.add(i); }); L.forEach(l => l.corta = c); } // cavalo ou cauda embaixo: a roupa termina no quadril
  const nu = (a) => !L.some(l => l.slot === a); const rb = nu('pernas') && !['centauro', 'naga', 'sereia', 'satiro', 'harpia'].includes(povo), rt = fem > .5 && nu('torso');
  for (const [k, id] of [[rb, 'intima_baixo'], [rt, 'intima_faixa']]) if (k) { const pc = await carregarRoupa(id); L.push({ pc, slot: 'intima', camada: -1, cores: { pano: '#a39680' }, suj: .3 }); pc.esconde.forEach(i => esc.add(i)); }
  return { L, esc };
}
export async function montarRoupa(pessoa) {
  const vez = pessoa._vez = (pessoa._vez || 0) + 1; await carregarMateriais({ tex: pessoa.q?.tex, anis: pessoa.q?.anis }); const { L, esc } = await preparar(pessoa); if (vez !== pessoa._vez) return pessoa._montando;
  const ant = pessoa.malhaRoupa; pessoa.pecasRoupa = L; pessoa.geosRoupa?.forEach(g => g?.dispose()); pessoa.geosRoupa = [];
  const lod = pessoa.nivelRoupa || 0, g = geoLod(pessoa, lod); if (ant) { ant.geometry = g; } else { const m = pessoa.malhaRoupa = vestirMalha(g, materialRoupa(), pessoa.esq); m.name = 'roupa'; pessoa.g.add(m); }
  pessoa.esconde = esc; pessoa.tecido?.dispose(); const panos = L.flatMap(l => (l.pc.panos || []).map(p => ({ ...p, peca: l }))); pessoa.tecido = panos.length ? new Tecido(pessoa, panos, { material: materialRoupa(), paleta, q: pessoa.q }) : null; if (pessoa.tecido) pessoa.g.add(pessoa.tecido.malha);
  pessoa.aoVestir?.(esc); return pessoa;
}
function geoLod(pessoa, n) { return pessoa.geosRoupa[n] ||= unir(pessoa.corpo, pessoa.pecasRoupa, { lod: n }); }
export function lodRoupa(pessoa, n) { n = Math.min(n, 2); if (pessoa.nivelRoupa === n || !pessoa.malhaRoupa) { pessoa.nivelRoupa = n; return; } pessoa.nivelRoupa = n; pessoa.malhaRoupa.geometry = geoLod(pessoa, n); if (pessoa.tecido) pessoa.tecido.nivel = n; }
/* troca a peça de um lugar; id=null tira. Várias chamadas seguidas viram uma montagem só. */
export function vestir(pessoa, slot, id, { cores, suj } = {}) {
  const d = id && ROUPAS[id]; if (id && !d) { console.warn('roupa desconhecida', id); id = null; } if (d && !serveEm(d, povoDe(pessoa))) return Promise.resolve(false);
  (pessoa.vestido ||= {})[slot] = id ? { id, cores, suj } : null; return pessoa._montando = pessoa._fila ||= Promise.resolve().then(() => { pessoa._fila = null; return montarRoupa(pessoa); });
}
export function vestirTudo(pessoa, r) { if (typeof r === 'string') r = CONJUNTOS[r].roupa; let p; for (const s of SLOTS) if (s in r) { const v = r[s]; p = typeof v === 'object' && v ? vestir(pessoa, s, v.id, v) : vestir(pessoa, s, v); } return p || montarRoupa(pessoa); }
export const tingir = (pessoa, slot, cores) => { const v = pessoa.vestido?.[slot]; return v ? vestir(pessoa, slot, v.id, { ...v, cores: { ...v.cores, ...cores } }) : Promise.resolve(); };
/* cobre parte de QUALQUER malha com pele (barda do centauro, arreio): copia triângulos onde regiao(x,y,z)>0, afasta e recorta a beira */
export function cobrir(geo, { regiao, folga = .02, camada = 5, canal = 2, cores, uv = p => [p.x, -p.y], esp = .006, ondas } = {}) {
  const P = geo.attributes.position, N = geo.attributes.normal, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index?.array || Uint32Array.from({ length: P.count }, (_, i) => i), v = new THREE.Vector3(), ch = new Map(), V = [], T = [], n = new THREE.Vector3();
  const F = new Float32Array(P.count); for (let i = 0; i < P.count; i++) F[i] = regiao(P.getX(i), P.getY(i), P.getZ(i));
  const pes = i => { const o = []; for (let k = 0; k < 4; k++) { const w = SW ? SW.getComponent(i, k) : 0; if (w > 0) o.push([SI.getComponent(i, k), w]); } return o; };
  const po = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (ch.has(k)) return ch.get(k); let t = a === b ? 0 : F[a] / (F[a] - F[b]); if (b < a) { [a, b] = [b, a]; t = 1 - t; } v.fromBufferAttribute(P, a).lerp(n.fromBufferAttribute(P, b), t); const q = v.clone(); n.fromBufferAttribute(N, a).lerp(v.fromBufferAttribute(N, b), t).normalize(); const m = new Map(); for (const [i, w] of pes(a)) m.set(i, w * (1 - t)); for (const [i, w] of pes(b)) m.set(i, (m.get(i) || 0) + w * t); ch.set(k, V.length); V.push({ p: q, n: n.clone(), w: [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), b: a !== b }); return V.length - 1; };
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]], s = t.map(x => F[x] > 0), k = s[0] + s[1] + s[2]; if (k === 3) T.push(...t.map(x => po(x, x))); else if (k === 1) { const j = s.indexOf(true), a = t[j], b = t[(j + 1) % 3], c = t[(j + 2) % 3]; T.push(po(a, a), po(a, b), po(a, c)); } else if (k === 2) { const j = s.indexOf(false), a = t[j], b = t[(j + 1) % 3], c = t[(j + 2) % 3], x = po(b, a), y = po(c, a); T.push(x, po(b, b), po(c, c), x, po(c, c), y); } }
  // espessura na beira
  const E = new Map(); for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3], r = b * 1e6 + a; E.has(r) ? E.delete(r) : E.set(a * 1e6 + b, [a, b]); } const dn = new Map(), dup = a => { if (!dn.has(a)) { dn.set(a, V.length); V.push({ ...V[a], f: 1 }); } return dn.get(a); }; for (const [a, b] of E.values()) { const c = dup(a), d = dup(b); T.push(a, c, b, b, c, d); }
  const m = V.length, p = new Float32Array(m * 3), uvv = new Float32Array(m * 2), si = new Uint16Array(m * 4), sw = new Float32Array(m * 4), c1 = new Uint8Array(m * 4), c2 = new Uint8Array(m * 4), de = new Uint8Array(m * 4), [x1, x2] = paleta(cores)(camada, canal).map(z => z.map(x => Math.round(Math.max(x, 0) ** (1 / 2.2) * 255)));
  V.forEach((q, i) => { const f = folga + (ondas ? ondas(q.p) : 0) - (q.f ? esp : 0); p.set([q.p.x + q.n.x * f, q.p.y + q.n.y * f, q.p.z + q.n.z * f], i * 3); uvv.set(uv(q.p, q.n), i * 2); const S = q.w.reduce((a, b) => a + b[1], 0) || 1; q.w.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / S; }); c1.set([...x1, camada], i * 4); c2.set([...x2, q.f ? 120 : 235], i * 4); de.set([q.b ? 190 : 20, 255, 60, 255], i * 4); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('cor', new THREE.BufferAttribute(c1, 4, true)); g.setAttribute('cor2', new THREE.BufferAttribute(c2, 4, true)); g.setAttribute('det', new THREE.BufferAttribute(de, 4, true)); g.setIndex(T); g.computeVertexNormals(); return g;
}
