// Cabelo, barba, sobrancelha e cílios: cartões presos ao vértice-raiz, sombreamento anisotrópico de dois lóbulos e física simples no vértice.
import * as THREE from 'three';
import { gz, carregarPeca, geoPeca, vestirMalha } from './corpo.js';
import { tex, CABELOS, BARBAS, SOBRANCELHAS } from './aparencia.js';
import { posExpr } from './pessoa.js';
const BASE = new URL('../../assets/pecas/', import.meta.url).href, TA = { float32: Float32Array, uint16: Uint16Array, uint32: Uint32Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array }, PC = new Map();
Object.assign(CABELOS, { curto: 'Curto', risca_lado: 'Risca de lado', tras_medio: 'Penteado para trás', desgrenhado: 'Desgrenhado', tigela: 'Tigela', tonsura: 'Tonsura', calvo_coroa: 'Coroa calva', ombro: 'Na altura do ombro', longo_liso: 'Longo liso', longo_ondulado: 'Longo ondulado', cacheado: 'Cacheado', crespo: 'Crespo', coque: 'Coque alto', rabo_cavalo: 'Rabo de cavalo', tranca_costas: 'Trança única', trancas_duas: 'Duas tranças', coroa_tranca: 'Trança em coroa', meio_preso: 'Meio preso com tranças', viking: 'Nórdico raspado', moicano: 'Crista', dreads: 'Dreadlocks', franja_longa: 'Longo com franja', pajem: 'Corte de pajem', no_guerreiro: 'Nó de guerreiro', trancas_guerra: 'Tranças de guerra', rabo_baixo: 'Rabo baixo', camponesa: 'Trança no ombro' });
Object.assign(BARBAS, { curta: 'Curta', cheia: 'Cheia', longa: 'Longa', ancia: 'Anciã', trancada: 'Trançada', cavanhaque: 'Cavanhaque', so_bigode: 'Bigode', costeletas: 'Costeletas', bifurcada: 'Bifurcada', pontuda: 'Pontuda', bigodao: 'Bigodão' });
Object.assign(SOBRANCELHAS, { natural: 'Natural', arqueada: 'Arqueada', ondulada: 'Ondulada', reta: 'Reta', baixa: 'Baixa', forte: 'Forte', fina: 'Fina', espessa: 'Espessa' });
const FAIXA = ['natural', 'arqueada', 'ondulada', 'reta', 'baixa', 'forte', 'fina', 'espessa'];
let fios = null, cil = null;
export async function carregarPelos() { [fios, cil] = await Promise.all([tex('pecas/cabelo/fios.webp'), carregarPeca('rosto/cilios')]); if (fios) { fios.anisotropy = 4; fios.generateMipmaps = true; } }
function carregar(id) { if (!PC.has(id)) PC.set(id, gz(BASE + id + '.pelo.gz').then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, r = { ...h }; for (const k in h.blocos) { const [a, c, t] = h.blocos[k]; r[k] = new TA[t](b, o + a, c); } return r; }).catch(e => (console.warn('pelo', id, e.message), null))); return PC.get(id); }
const PARS = `attribute vec4 aFio; attribute vec4 aTan; varying vec4 vFio; varying vec3 vTan; uniform vec3 uInercia,uVentoP; uniform float uTempo,uComp,uElmo; uniform vec4 uCab; varying float vYr;`;
export function materialPelo(U, { alta = true, rosto = false, borda = false, macio = false, comp = .1, rala = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: fios, roughness: .5, side: THREE.DoubleSide, alphaTest: borda ? .03 : macio ? .5 : .30, transparent: borda, depthWrite: !borda }); m.customProgramCacheKey = () => 'pelo3' + alta + rosto; const fina = m.userData.fina = { value: macio ? 0 : borda ? 1 : 2 }; if (rosto) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uFina: fina, uComp: { value: comp }, uRala: { value: rala } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vFio=aFio; vYr=position.y; vTan=normalize(normalMatrix*(mat3(skinMatrix)*aTan.xyz));')
      .replace('#include <project_vertex>', `float fx=aFio.x*aFio.x*aTan.w; vec3 des=uInercia*fx; float fa=uTempo*2.3+position.x*9.+position.z*7.; des+=uVentoP*fx*(.6+.5*sin(fa)+.3*sin(fa*2.7+aFio.y*6.3)); transformed+=des; if(uElmo<90.&&aFio.w<.5){float ke=smoothstep(uElmo-.13,uElmo-.005,position.y); transformed.xz=mix(transformed.xz,uCab.xz+(transformed.xz-uCab.xz)*vec2(.80,.86),ke);} transformed.y+=dot(des,des)*1.1;
#include <project_vertex>
 { float bz=.009*(1.-smoothstep(.02,.09,aFio.x*uComp)); vec4 pz=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+bz,1.); gl_Position.z=pz.z/pz.w*gl_Position.w; } // a raiz não some dentro da testa`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vFio; varying vec3 vTan; uniform vec3 uPelo1,uPelo2,uMecha,uSobr,uBarbaCor; uniform vec4 uFx; varying float vYr; uniform float uElmo; uniform float uFina,uRala,uComp,uMechaK,uGrisalho,uMolhado; float gVar; float gOcl;`)
      .replace('#include <map_fragment>', `
 vec2 du=dFdx(vMapUv)*1024.,dv=dFdy(vMapUv)*1024.; float mip=max(0.,.5*log2(max(dot(du,du),dot(dv,dv)))); vec4 tx=texture2D(map,vMapUv,-.6); diffuseColor.a=tx.a*(1.+min(mip,4.)*.34); if(tx.b<.5&&vFio.w<.5) diffuseColor.a*=smoothstep(0.,.005,vFio.x*uComp-.010*fract(tx.g*3.1+vFio.y)+.0012);
 if(uFx.z>.001){ivec2 q=ivec2(gl_FragCoord.xy)&3;float b=float((q.x^q.y)*4+q.y*2+(q.x&1))/16.;if(fract(b*.77+.03)<uFx.z*.94)discard;} if(uFx.y>.001&&vFio.y*.6+vFio.x*.4<uFx.y*1.05)discard;
 if(tx.b<.5&&vFio.w<.5&&vYr>uElmo)discard;
 if(tx.b>.5) diffuseColor.a=min(1.,diffuseColor.a*(vFio.z>.5?.95:.72))*min(uFina,1.); else diffuseColor.a=smoothstep(.06,.72,diffuseColor.a)*(vFio.w>.5?mix(.95,uFina==1.?.40:0.,uRala):1.); tx.r=mix(.5,tx.r,smoothstep(.15,.85,tx.a));
 // de perto a fita cheia parece palha: abre frestas entre mechas finas e afina os fios (some com a distância)
 if(tx.b<.5&&vFio.w<.5){float perto=1.-smoothstep(.3,1.8,mip); float fr=fract(sin(floor(vMapUv.x*380.+sin(vMapUv.y*23.)*1.6)*91.7)*4375.5); diffuseColor.a*=mix(1.,smoothstep(.22,.55,fr),perto*smoothstep(.02,.3,vFio.x)*.92);}
 vec3 cor; gVar=tx.r; 
 if(tx.b>.5){ cor=vFio.z>.5?uSobr:vec3(.012,.009,.008); cor*=.72+.55*tx.r; gOcl=.85; }
 else { vec3 c1=vFio.w>.5?uBarbaCor*.62:uPelo1,c2=vFio.w>.5?uBarbaCor*1.25:uPelo2; float bb=step(.5,vFio.w); float k=clamp(tx.r*.75+(vFio.y-.5)*mix(.55,.12,bb)+(tx.g-.5)*mix(.5,.8,bb)+(vFio.x-.35)*mix(.40,.12,bb),0.,1.); cor=mix(c1,c2,k); cor=mix(cor,uMecha,uMechaK*step(.72,fract(vFio.y*7.3))*smoothstep(.02,.3,vFio.x)*(vFio.w>.5?0.:1.)); float g=smoothstep(1.-uGrisalho,1.12-uGrisalho*.82,.55*tx.g+.45*vFio.y+.12)*step(.01,uGrisalho); cor=mix(cor,vec3(.46,.45,.43)*(.7+.5*tx.r),g*.9); cor*=mix(1.,.45,uMolhado); gOcl=mix(.30,1.,smoothstep(0.,1.,vFio.z*.75+smoothstep(0.,.5,vFio.x)*.35)); gOcl*=.55+.6*tx.r; gOcl=mix(gOcl,.55+.35*tx.r,bb*uRala); }
 diffuseColor.rgb=cor;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.42,.25,uMolhado);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
float kjS(vec3 T,vec3 H,float e){float d=dot(T,H);float s=sqrt(max(0.,1.-d*d));return smoothstep(-1.,0.,d)*pow(s,e);}
void RE_Direct_Pelo(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 Nc,const in PhysicalMaterial m,inout ReflectedLight R){
 vec3 T=normalize(vTan); float nl=dot(N,L.direction),w=saturate((nl+.35)/1.35),tl=dot(T,L.direction),st=sqrt(max(0.,1.-tl*tl)); vec3 H=normalize(L.direction+V); float ds=(gVar-.5)*.22+(vFio.y-.5)*.10;
 vec3 E=L.color*w; R.directDiffuse+=E*(.35+.65*st)*BRDF_Lambert(m.diffuseColor)*1.05;
 float molh=1.+uMolhado*1.6; vec3 t1=normalize(T+N*(-.10+ds)),t2=normalize(T+N*(.13+ds)); vec3 cs=sqrt(max(m.diffuseColor,vec3(0.)));
 R.directSpecular+=E*gOcl*(kjS(t1,H,130.)*.055*molh+cs*kjS(t2,H,26.)*.115*(.4+.9*gVar));
 float tt=pow(saturate(dot(-V,L.direction)),5.)*(1.-abs(tl)); R.directDiffuse+=L.color*cs*m.diffuseColor*tt*.55*gOcl; }
#undef RE_Direct
#define RE_Direct RE_Direct_Pelo
`).replace('#include <aomap_fragment>', ' reflectedLight.indirectDiffuse*=gOcl*(.75+.25*saturate(normal.y*.5+.5)); reflectedLight.directDiffuse*=mix(gOcl,1.,.35); reflectedLight.indirectSpecular*=gOcl*.42;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.55,.03,.02)*uFx.x;');
  }; return m;
}
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* une blocos de pelo numa geometria. partes: [{pc|G,tipo:0 cabelo,1 barba}] */
function posPelo(P, pc, e) { const n = pc.n, Q = new Float32Array(n * 3), s = [[5399, 11998, 0], [791, 881, 1], [962, 5320, 2]].map(([a, b, k]) => Math.abs(P[a * 3 + k] - P[b * 3 + k]) / pc.ref[k]), m = pc.raiz.length / 3, R = new Float32Array(m * 3); for (let c = 0; c < m; c++) { const S = pc.bar[c * 3] + pc.bar[c * 3 + 1] + pc.bar[c * 3 + 2]; for (let j = 0; j < 3; j++) { const v = pc.raiz[c * 3 + j], w = pc.bar[c * 3 + j] / S; for (let k = 0; k < 3; k++) R[c * 3 + k] += P[v * 3 + k] * w; } } const med = (s[0] + s[1] + s[2]) / 3; for (let i = 0; i < n; i++) { const c = pc.car[i], lon = cl(pc.dado[i * 4] / 255); for (let k = 0; k < 3; k++) Q[i * 3 + k] = R[c * 3 + k] + pc.off[i * 3 + k] * pc.q * (s[k] + (med - s[k]) * lon * .5); } return Q; }
/* cabelo comprido não cruza o pescoço nem atravessa o peito: cada mecha vai para o lado da própria raiz e fica por fora do corpo e do pano */
function assentar(Q, pc, J) {
  const P = J.pos, e = J.p.escala, c = .025 * e, F = new Map(), T = new Map(), K = (x, y) => Math.floor(x / c) * 1000 + Math.floor(y / c), yo = J.junta('upperarm_l').y, yc = J.junta('jaw').y - .045 * e, ye = J.junta('eye_l').y, ze = J.junta('eye_l').z, zn = J.junta('neck_01').z;
  for (let v = 0; v < 13380; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (y > yc + .03 * e || y < yo - .5 * e || Math.abs(x) > .17 * e) continue; const k = K(x, y); if (!(F.get(k) >= z)) F.set(k, z); if (!(T.get(k) <= z)) T.set(k, z); }
  const perto = (M, x, y, fr) => { let r = fr ? -9 : 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const v = M.get(K(x + a * c, y + b * c)); if (v !== undefined) r = fr ? Math.max(r, v) : Math.min(r, v); } return r; };
  const lado = new Map(); for (let i = 0; i < pc.n; i++) { const k = pc.car[i]; lado.set(k, (lado.get(k) || 0) + Q[i * 3]); }
  for (let i = 0; i < pc.n; i++) {
    const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], s = lado.get(pc.car[i]) < 0 ? -1 : 1, v = (pc.car[i] * .618) % 1;
    if (y < ye + .045 * e) { const t = ss(yc - .03 * e, yc + .04 * e, y), z0 = zn * (1 - t) + (ze - .035 * e) * t, k = ss(ye + .045 * e, ye + .005 * e, y) * ss(z0 - .02 * e, z0 + .03 * e, z), lim = (.064 + .018 * v) * e, u = x * s; if (u < lim) Q[i * 3] = x + s * (lim + (u - lim) * .22 - u) * k; } // rosto, pescoço e colo livres; a mecha não perde a largura
    if (y < yc) { const k = ss(yc, yc - .06 * e, y), X = Q[i * 3], Z = Q[i * 3 + 2]; if (Z > zn) { const f = perto(F, X, y, true); if (f > -5 && Z < f + (.022 + .008 * v) * e) Q[i * 3 + 2] = Z + (f + (.022 + .008 * v) * e - Z) * k; } else { const t = perto(T, X, y, false); if (t < 5 && Z > t - (.022 + .008 * v) * e) Q[i * 3 + 2] = Z + (t - (.022 + .008 * v) * e - Z) * k; } }
  }
}
function fazer(p, X, partes, exprs) {
  const { D } = X, P = p.corpo.pos, J = p.corpo, e = J.p.escala; let n = 0; for (const q of partes) n += q.pc ? q.pc.n : q.G.attributes.position.count; if (!n) return null;
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), tan = new Int8Array(n * 4), uv = new Uint16Array(n * 2), fio = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), tri = [[], [], []], H = D.io.Head, K = D.io.neck_01, S3 = D.io.spine_03, S2 = D.io.spine_02, yq = J.junta('jaw').y - .035 * e, yp = J.junta('neck_01').y, yo = J.junta('upperarm_l').y; let o = 0; const M = exprs.map(() => new Float32Array(n * 3));
  for (const q of partes) {
    if (q.pc) {
      const pc = q.pc, m = pc.n, pq = posPelo(P, pc, e); if (!q.tipo && pc.comp > .17) assentar(pq, pc, J); pos.set(pq, o * 3); if (q.tipo) exprs.forEach((k, i) => { const A = posPelo(q.mp[i], pc, e); for (let z = 0; z < m * 3; z++) M[i][o * 3 + z] = A[z] - pos[o * 3 + z]; });
      for (let i = 0; i < m; i++) {
        const a = o + i, y = pos[a * 3 + 1]; for (let k = 0; k < 3; k++) { nor[a * 4 + k] = pc.nor[i * 3 + k]; tan[a * 4 + k] = pc.tan[i * 3 + k]; } uv[a * 2] = pc.uv[i * 2]; uv[a * 2 + 1] = 65535 - pc.uv[i * 2 + 1]; const t = pc.dado[i * 4], long = ss(.05, .16, pc.comp); tan[a * 4 + 3] = 127 * long * (pc.dado[i * 4 + 3] / 255) * (q.tipo ? .5 : 1); fio[a * 4] = t; fio[a * 4 + 1] = pc.dado[i * 4 + 1]; fio[a * 4 + 2] = pc.dado[i * 4 + 2]; fio[a * 4 + 3] = q.tipo ? 255 : 0;
        if (q.tipo) { const c = pc.car[i], v = pc.raiz[c * 3], kk = ss(yp + .02 * e, yo - .02 * e, y) * .6; let l = 0; for (let k = 0; k < 4; k++) if (D.si[v * 4 + k] === D.io.jaw) l = D.sw[v * 4 + k] / 255; si[a * 4] = D.io.jaw; si[a * 4 + 1] = H; si[a * 4 + 2] = S3; const w2 = Math.round(kk * 255), wj = Math.round((255 - w2) * l); sw[a * 4] = wj; sw[a * 4 + 2] = w2; sw[a * 4 + 1] = 255 - w2 - wj; }
        else { const a1 = ss(yq, yp, y), a2 = ss(yp + .02 * e, yo, y), a3 = ss(yo, yo - .25 * e, y); const w3 = Math.round(a2 * a3 * 255 * .6), w2 = Math.round(a2 * 255) - w3, w1 = Math.round((255 - w2 - w3) * a1 * .7); si.set([H, K, S3, S2], a * 4); sw.set([255 - w1 - w2 - w3, w1, w2, w3], a * 4); }
      }
      for (let l = 0; l < 3; l++) { const T = pc['tri' + l], z = tri[l], O = []; for (let i = 0; i < T.length; i += 3) O.push(i); O.sort((a, b) => pc.dado[T[a] * 4 + 2] - pc.dado[T[b] * 4 + 2] || a - b); /* de dentro para fora: a borda macia mistura com o fio de baixo */ for (const i of O) z.push(T[i] + o, T[i + 1] + o, T[i + 2] + o); } o += m;
    } else { // malhas simples: sobrancelha e cílios
      const g = q.G, A = g.attributes, m = A.position.count, x = A.position.array; pos.set(x, o * 3); exprs.forEach((k, i) => { const y = q.mp[i]; for (let z = 0; z < m * 3; z++) M[i][o * 3 + z] = y[z] - x[z]; });
      for (let i = 0; i < m; i++) { const a = o + i; for (let k = 0; k < 3; k++) nor[a * 4 + k] = A.normal.array[i * 3 + k] * 127; const lado = x[i * 3] > 0 ? 1 : -1; tan[a * 4] = lado * (q.sob ? 115 : 40); tan[a * 4 + 1] = q.sob ? 40 : 60; tan[a * 4 + 2] = q.sob ? 0 : 100; const [u, v] = q.uv(A.uv.getX(i), A.uv.getY(i)); uv[a * 2] = u * 65535; uv[a * 2 + 1] = v * 65535; fio[a * 4 + 1] = 128; fio[a * 4 + 2] = q.sob ? 255 : 0; for (let k = 0; k < 4; k++) { si[a * 4 + k] = A.skinIndex.array[i * 4 + k]; sw[a * 4 + k] = A.skinWeight.array[i * 4 + k]; } }
      for (const t of g.index.array) for (let l = 0; l < 2; l++) tri[l].push(t + o); o += m; g.dispose();
    }
  }
  const g = new THREE.BufferGeometry(), at = (k, x, c, z) => g.setAttribute(k, new THREE.BufferAttribute(x, c, z)); at('position', pos, 3); at('normal', nor, 4, true); at('aTan', tan, 4, true); at('uv', uv, 2, true); at('aFio', fio, 4, true); at('skinIndex', si, 4); at('skinWeight', sw, 4, true); if (M.length) { g.morphTargetsRelative = true; g.morphAttributes.position = M.map(m => new THREE.BufferAttribute(m, 3)); }
  g.userData.lods = tri.map(t => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); Object.assign(h.morphAttributes, g.morphAttributes); h.morphTargetsRelative = g.morphTargetsRelative; h.setIndex(t); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); return h; }); return g;
}
const nada = x => !x || x === 'nenhum' || x === 'nenhuma' || x === 'raspado' || x === 'por_fazer';
export async function prepararPelos(cfg) { const [a, b, c] = await Promise.all([nada(cfg.cabelo) || !CABELOS[cfg.cabelo] ? null : carregar('cabelo/' + cfg.cabelo), nada(cfg.barba) || !BARBAS[cfg.barba] ? null : carregar('rosto/barba_' + cfg.barba), FAIXA.includes(cfg.sobrancelha) ? carregarPeca('rosto/sobr_' + cfg.sobrancelha) : null]); return { cab: a, bar: b, sob: c }; }
export async function montarPelos(p, X) {
  const vez = p._vezPelo = (p._vezPelo || 0) + 1, { cfg } = p, { cab, bar, sob } = await prepararPelos(cfg); if (vez !== p._vezPelo) return; const M = p.malhas, ex = p.nomesExpr, alta = p.q.nivel !== 'baixa', P = p.corpo.pos, e = p.corpo.p.escala, mps = ex.map(k => posExpr(P, k, 1, e)); soltarPelos(p);
  const ve = (pc, o) => geoPeca(p.corpo, pc, o), morf = pc => ex.map((k, i) => { const c = Object.create(p.corpo); c.pos = mps[i]; const g = geoPeca(c, pc), a = g.attributes.position.array; g.dispose(); return a; }), L = [];
  if (!p.semCabeca) {
    if (bar) L.push({ pc: bar, tipo: 1, mp: mps }); const f = FAIXA.indexOf(cfg.sobrancelha); if (sob) L.push({ G: ve(sob, { folga: .0006 * e }), mp: morf(sob), sob: 1, uv: (u, v) => [.75 + .25 * u, 1 - (f * 100 + 100 * cl((.73 - v) / .63)) / 1024] });
    if (cfg.cilios !== 'nenhum') L.push({ G: ve(cil), mp: morf(cil), uv: (u, v) => [.75 + .25 * u, (224 / 1024) * v] });
  }
  const add = (nome, partes, exprs, rosto) => { const g = fazer(p, X, partes, exprs); if (!g) return; const op = { alta, rosto, macio: alta, comp: cab?.comp || .1, rala: bar ? Math.max(0, Math.min(1, 1.5 - bar.comp * 20)) : 0 }, m = M[nome] = vestirMalha(g.userData.lods[0], materialPelo(p.U, op), p.esq); m.name = nome; m.renderOrder = nome === 'cabelo' ? 3 : 2; m.userData.lods = g.userData.lods; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fios, alphaTest: .45, side: THREE.DoubleSide }); if (exprs.length) m.updateMorphTargets(); if (rosto) m.castShadow = !!bar; p.g.add(m);
    if (alta) { const b = m.userData.borda = vestirMalha(m.geometry, materialPelo(p.U, { ...op, macio: false, borda: true }), p.esq); b.name = nome + '_borda'; b.userData.fx = 1; b.castShadow = false; b.renderOrder = m.renderOrder; if (exprs.length) b.morphTargetInfluences = m.morphTargetInfluences; m.add(b); } }; // borda macia: 2ª passada só de perto
  if (cab && !p.semCabelo) add('cabelo', [{ pc: cab, tipo: 0 }], [], false); if (L.length) add('pelos', L, ex, true); lodPelos(p, p.nivel); visivel(p);
}
// elmo aberto corta o topo; capuz, coifa e elmo fechado escondem tudo
function visivel(p) { const c = p.malhas.cabelo, h = p.coberta; if (c) c.visible = !p.cabeloOculto && h !== 'fechada'; p.U.uElmo.value = h ? p.corpo.junta('eye_l').y + .022 * p.corpo.p.escala : 99; }
export const atualizarElmo = visivel;
export function ocultarCabelo(p, v) { p.cabeloOculto = v; visivel(p); }
export function lodPelos(p, n) { if (p.q.nivel === 'baixa') n = Math.min(2, n + 1);  for (const k of ['cabelo', 'pelos']) { const m = p.malhas[k]; if (!m) continue; const g = m.userData.lods[n]; if (m.geometry !== g && g) m.geometry = g; const b = m.userData.borda; if (b) { b.geometry = m.geometry; b.visible = n === 0; m.material.alphaTest = n === 0 ? .5 : .30; if (m.material.userData.fina) m.material.userData.fina.value = n === 0 ? 0 : 2; } if (k === 'pelos') m.visible = n < 2 && g.index.count > 0 || (n === 2 && g.index.count > 0); } visivel(p); }
export function soltarPelos(p) { for (const k of ['cabelo', 'pelos']) { const m = p.malhas[k]; if (m) { m.removeFromParent(); m.userData.borda?.material.dispose(); m.userData.lods.forEach(g => g.dispose()); m.material.dispose(); m.customDepthMaterial?.dispose(); delete p.malhas[k]; } } }
// inércia: mola na cabeça (posição + giro) em espaço do modelo
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion();
export function fisicaPelos(p, dt, vento) {
  if (!p.malhas.cabelo && !p.malhas.pelos) return; const h = p.esq.o.Head; h.updateWorldMatrix(true, false); A.set(0, -.12, -.10).applyMatrix4(h.matrixWorld); if (!p._hp) { p._hp = A.clone(); p._hv.set(0, 0, 0); } if (A.distanceToSquared(p._hp) > 4) p._hp.copy(A); // mola
  B.copy(A).sub(p._hp); p._hv.addScaledVector(B, 95 * dt).multiplyScalar(Math.exp(-7.5 * dt)); p._hp.addScaledVector(p._hv, dt); B.copy(p._hp).sub(A); const l = B.length(); if (l > .26) B.multiplyScalar(.26 / l); p.g.getWorldQuaternion(Q).invert(); p.U.uInercia.value.copy(B).applyQuaternion(Q); if (vento) p.U.uVentoP.value.copy(vento).multiplyScalar(.012).clampLength(0, .14).applyQuaternion(Q); else p.U.uVentoP.value.set(.006, 0, 0);
}
