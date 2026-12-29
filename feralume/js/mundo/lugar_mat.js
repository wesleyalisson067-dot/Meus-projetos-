// Materiais dos lugares: texturas escaneadas CC0 + desgaste, cobertura (musgo/neve/areia), luz assada em volume, tecido ao vento.
import * as THREE from 'three';
import { SUP } from './lugar_base.js';
const DIR = new URL('../../assets/mundo/construcoes_b/tex/', import.meta.url).href;
// relógio e clima compartilhados por todos os lugares
export const G = { uT: { value: 0 }, uNoite: { value: 0 }, uFogo: { value: 1 }, uMolha: { value: 0 }, uVento: { value: new THREE.Vector3(1, 0, .4) }, uRuido: { value: null } };
const TEX = { osso: 'reboco', ouro: 'ferro', brasa: 'rocha_escura' }, cache = new Map();
let ANIS = 4, PX = 1024;
export const ajustar = (q, renderer) => { ANIS = Math.min(q?.anis || 4, renderer?.capabilities?.getMaxAnisotropy?.() || 8); PX = q?.nivel === 'baixa' ? 384 : q?.tex || 1024; };
function ruidoTex() {
  if (G.uRuido.value) return; const n = 128, d = new Uint8Array(n * n * 4), h = (x, y, s) => { let k = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); k = Math.imul(k ^ k >>> 13, 1274126177); return ((k ^ k >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y, p, s) => { const X = Math.floor(x), Y = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), a = h(X % p, Y % p, s), b = h((X + 1) % p, Y % p, s), c = h(X % p, (Y + 1) % p, s), e = h((X + 1) % p, (Y + 1) % p, s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  for (let c = 0; c < 4; c++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0, a = .5; for (let o = 0, p = 4 << (c & 1); o < 5 && p <= n; o++, p *= 2, a *= .55) v += a * vn(i / n * p, j / n * p, p, c * 7 + o); d[(j * n + i) * 4 + c] = Math.min(255, v * 255); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; G.uRuido.value = t;
}
export async function textura(nome, cor, pxMax = PX) {
  const k = nome + pxMax; let e = cache.get(k); if (!e) { cache.set(k, e = { n: 0, p: (async () => { const r = await fetch(DIR + nome + '.webp'); const b = await r.blob(); let im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); if (im.width > pxMax) im = await createImageBitmap(b, { resizeWidth: pxMax, resizeHeight: Math.round(im.height * pxMax / im.width), resizeQuality: 'medium', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = ANIS; t.needsUpdate = true; return t; })() }); }
  e.n++; const t = await e.p; t.userData.k = k; return t;
}
export const soltar = t => { const e = cache.get(t?.userData?.k); if (e && --e.n <= 0) { cache.delete(t.userData.k); t.dispose(); } };
// textura de vidraça em losangos de chumbo e vitral, desenhadas na hora
function telaTex(n, f, srgb = true) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANIS; t.userData.fixa = 1; return t; }
let VID, VIT; function vidraca() { return VID ||= telaTex(128, (g, n) => { g.fillStyle = '#3a4148'; g.fillRect(0, 0, n, n); for (let i = -4; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 130 + Math.sin(i * 7.3 + j * 3.1) * 45; g.fillStyle = `rgb(${k * .82 | 0},${k * .9 | 0},${k * .84 | 0})`; const x = i * 32 + (j % 2) * 16, y = j * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y + 16); g.lineTo(x, y + 32); g.lineTo(x - 16, y + 16); g.fill(); } g.strokeStyle = '#0c0c0e'; g.lineWidth = 3; g.beginPath(); for (let i = -4; i < 9; i++) { g.moveTo(i * 32, 0); g.lineTo(i * 32 + n, n); g.moveTo(i * 32, 0); g.lineTo(i * 32 - n, n); } g.stroke(); }); }
export function vitralTex() { return VIT ||= telaTex(512, (g, n) => { // metade esquerda: lanceta; direita: rosácea
  g.fillStyle = '#08080a'; g.fillRect(0, 0, n, n); const P = ['#7d1420', '#173f86', '#b8862a', '#1d6a45', '#5b2a78', '#c9b27a', '#0f2b5e', '#9c3a1a']; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 512; y += 22) for (let x = 0; x < 248; x += 24) { g.fillStyle = P[(R() * 8) | 0]; g.globalAlpha = .75 + R() * .25; g.beginPath(); g.moveTo(x + 2 + R() * 5, y + 2); g.lineTo(x + 22, y + 1 + R() * 5); g.lineTo(x + 23 - R() * 4, y + 20); g.lineTo(x + 2, y + 21 - R() * 5); g.fill(); }
  g.globalAlpha = 1; for (let k = 0; k < 4; k++) { const cy = 64 + k * 128; for (let r = 44; r > 6; r -= 9) { g.fillStyle = P[(r * 3 + k) % 8 | 0]; g.beginPath(); g.arc(124, cy, r, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#08080a'; g.stroke(); } for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(124, cy); g.lineTo(124 + 44 * Math.cos(a * .785), cy + 44 * Math.sin(a * .785)); g.stroke(); } }
  g.save(); g.translate(384, 256); for (let an = 0; an < 5; an++) { const n2 = [6, 12, 12, 24, 24][an], r0 = [0, 24, 52, 78, 104][an], r1 = r0 + 24; for (let i = 0; i < n2; i++) { const a = i / n2 * 6.283, b = (i + 1) / n2 * 6.283; g.fillStyle = P[(i * 3 + an * 5) % 8]; g.beginPath(); g.arc(0, 0, r1, a + .02, b - .02); g.arc(0, 0, r0 + 2, b - .02, a + .02, true); g.fill(); } } g.restore();
}); }
const PV = `
varying vec3 vPm; varying vec3 vNm;
#ifdef TECIDO
uniform float uT; uniform vec3 uVento;
#endif`;
const PF = `
varying vec3 vPm; varying vec3 vNm; uniform highp sampler3D uVol; uniform sampler2D uRuido; uniform vec3 uVo,uVt,uCob,uFc; uniform vec4 uCfg; uniform float uVs,uY0,uNoite,uFogo,uMolha,uT; float gCob; vec4 gVol; vec3 gN;`;
// aplica as nossas camadas em qualquer MeshStandardMaterial
export function vestir(m, amb, op = {}) {
  ruidoTex(); m.defines = { ...(m.defines || {}), ...(op.tecido ? { TECIDO: 1 } : {}), ...(op.vidro ? { VIDRO: 1 } : {}), ...(op.prop ? { PROPB: 1 } : {}), ...(op.agua ? { AGUAB: 1 } : {}), ...(op.brasa ? { BRASA: 1 } : {}), ...(op.folha ? { FOLHA: 1 } : {}), ...(op.borda ? { BORDA: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, amb);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + PV).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if(dot(objectNormal,objectNormal)<1e-6) objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef TECIDO
 { float w=color.a; vec3 q=transformed+vec3(modelMatrix[3]); float g=sin(uT*1.7+q.x*.55+q.z*.4)+.6*sin(uT*3.1+q.x*1.3-q.z*.9+q.y)+.35*sin(uT*6.3+q.y*2.1+q.x*2.); transformed+=(uVento*.10*(g+.9)+vec3(0.,.05*sin(uT*2.3+q.x+q.z),0.))*w; }
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
 { vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
 #endif
 vPm=(modelMatrix*wq).xyz; vNm=mat3(modelMatrix)*wn; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + PF).replace('#include <color_fragment>', `
 gN=normalize(vNm);
#ifndef FOLHA
 if(!gl_FrontFacing) gN=-gN;
#endif
 vec3 pv=(vPm+gN*uVs*.85-uVo)*uVt; vec3 dd=step(vec3(0.),pv)*step(pv,vec3(1.)); gVol=mix(vec4(1.,0.,0.,1.),texture(uVol,clamp(pv,0.,1.).xzy),dd.x*dd.y*dd.z);
 vec4 r1=texture2D(uRuido,vPm.xz*.031+vPm.y*.017), r2=texture2D(uRuido,vec2(vPm.x+vPm.z*.83,vPm.y*.9+vPm.z*.4)*.17); float vert=1.-abs(gN.y);
#ifdef PROPB
 #ifdef USE_INSTANCING_COLOR
 diffuseColor.rgb*=vColor.rgb;
 #endif
 float suj=.15;
#else
 diffuseColor.rgb*=vColor.rgb*2.;
 #ifdef BORDA
 float suj=-.25;
 #else
 float suj=vColor.a;
 #endif
#endif
 gCob=0.;
#ifndef TECIDO
 float hy=vPm.y-uY0; float escorr=texture2D(uRuido,vec2((vPm.x+vPm.z)*.23,vPm.y*.022)).g;
 diffuseColor.rgb*=mix(1.,.72+.6*r1.r,uCfg.y)*mix(1.,.6+.75*escorr,vert*uCfg.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.56,.48),clamp(smoothstep(1.3,-.1,hy+(r2.r-.5)*1.6)*step(-2.5,hy)*vert*uCfg.z,0.,1.));
 float topo=smoothstep(.45,.95,gN.y+(r2.g-.5)*.9+(r1.g-.5)*.8); gCob=clamp(topo*uCfg.x*(.35+suj*2.)+uCfg.x*.5*smoothstep(.62,.75,r1.b+r2.b*.35-.1)*smoothstep(3.5,0.,hy)*step(-3.,hy),0.,1.)*smoothstep(.05,.4,gVol.r);
 diffuseColor.rgb=mix(diffuseColor.rgb,uCob*(.55+.9*r2.r),gCob);
#else
 diffuseColor.rgb*=.8+.4*r2.r;
#endif
 float molh=uMolha*smoothstep(.25,.7,gVol.r); diffuseColor.rgb*=1.-.38*molh;
#ifdef BORDA
 if(vColor.a+(r2.r-.5)*1.1+(r1.g-.5)*.5<.5) discard;
#endif
`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor=mix(clamp(roughnessFactor+(r2.g-.5)*.18,.05,1.),uCfg.w,gCob); roughnessFactor*=1.-.55*molh;`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
 metalnessFactor*=1.-gCob;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef FOLHA
 normal=normalize((viewMatrix*vec4(gN,0.)).xyz);
#endif
#ifdef AGUAB
 { vec2 p=vPm.xz; vec2 a=texture2D(uRuido,p*.11+uT*vec2(.012,.007)).rg+texture2D(uRuido,p*.27-uT*vec2(.017,.011)).ba-1.; normal=normalize((viewMatrix*vec4(normalize(vec3(a.x*.22,1.,a.y*.22)),0.)).xyz); }
#endif`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef VIDRO
 totalEmissiveRadiance+=diffuseColor.rgb*(vColor.a>.02?1.:0.)*(uNoite*uFc*5.5*vColor.a*(.85+.15*uFogo)+smoothstep(.12,.0,gVol.r)*vec3(1.1,1.2,1.3)*(1.-uNoite));
#endif
#ifdef BRASA
 { float f=texture2D(uRuido,vPm.xz*.13+uT*vec2(.010,.006)).r*.6+texture2D(uRuido,vPm.xz*.41-uT*.013).b*.5; float q=smoothstep(.62,.40,f); totalEmissiveRadiance+=mix(vec3(.12,.012,.0),mix(vec3(3.4,.55,.04),vec3(7.,3.6,.9),q*q),smoothstep(.0,.55,q+.12)); diffuseColor.rgb*=.3; }
#endif`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
 { float cv=gVol.r; float som=smoothstep(.015,.14,cv); reflectedLight.directDiffuse*=som; reflectedLight.directSpecular*=som; float am=pow(cv,.68)*.97+.035; reflectedLight.indirectDiffuse*=am; reflectedLight.indirectSpecular*=am*am*.9+.03;
 vec3 lz=uFc*(gVol.g*2.3*uFogo+gVol.b*2.3*uNoite*(.9+.1*uFogo)); reflectedLight.indirectDiffuse+=diffuseColor.rgb*lz*(1.+.35*dot(normal,normalize(vViewPosition))*0.); reflectedLight.indirectSpecular+=lz*.05*(1.-roughnessFactor)*mix(vec3(1.),diffuseColor.rgb*6.,metalnessFactor); 
#ifdef FOLHA
 reflectedLight.directDiffuse+=diffuseColor.rgb*max(0.,dot(-normal,normalize(vViewPosition)))*0.;
#endif
 }`);
  };
  m.customProgramCacheKey = () => 'lugB9' + Object.keys(m.defines).join(); return m;
}
const AJ = { bloco: { ns: 1.1 }, reboco: { ns: .9 }, viga: { ns: 1.3 }, telha: { ns: 1.4 }, ardosia: { ns: 1.4 }, palha: { ns: 1.6, lado: 2 }, calcada: { ns: 1.5 }, rocha: { ns: 1.6 }, rocha_escura: { ns: 1.4 }, casca: { ns: 1.7 }, linho: { r: .95, lado: 2 }, couro: { r: .8, lado: 2 }, pelo: { r: 1, lado: 2 }, ferro: { metal: .55, r: .75 }, liso: { r: .7 }, osso: { r: .62, ns: .6, cor: '#e6d8ba' }, ouro: { r: .42, metal: .5, cor: '#ffce7a' } };
// cria (ou devolve) o material 'nome' para o ambiente do lugar
export async function material(nome, amb) {
  const a = AJ[nome] || {}, op = {}; let m; const arq = TEX[nome] || nome;
  if (nome === 'agua') { m = new THREE.MeshStandardMaterial({ color: '#16302c', roughness: .07, metalness: .0, transparent: true, opacity: .86, vertexColors: true, depthWrite: false }); op.agua = 1; }
  else if (nome === 'vidro') { m = new THREE.MeshStandardMaterial({ map: vidraca(), roughness: .16, metalness: .1, vertexColors: true }); op.vidro = 1; }
  else if (nome === 'vitral') { m = new THREE.MeshStandardMaterial({ map: vitralTex(), roughness: .25, vertexColors: true, side: 2 }); op.vidro = 1; }
  else if (nome === 'liso') m = new THREE.MeshStandardMaterial({ roughness: .75, vertexColors: true });
  else if (nome === 'folha') { m = new THREE.MeshStandardMaterial({ map: await textura('folha_c', 1), roughness: .75, vertexColors: true, side: 2, alphaTest: .42 }); op.tecido = 1; op.folha = 1; }
  else { const [c, n, r] = await Promise.all([textura(arq + '_c', 1), textura(arq + '_n', 0), textura(arq + '_a', 0, Math.min(PX, 512))]); m = new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughnessMap: r, aoMap: r, metalnessMap: a.metal ? null : null, metalness: a.metal || 0, roughness: a.r ?? 1, vertexColors: true, color: a.cor || '#fff', side: a.lado || 0 }); m.normalScale.setScalar(a.ns ?? 1.2); if (['linho', 'couro', 'pelo'].includes(nome)) { op.tecido = 1; m.shadowSide = 2; } if (nome === 'brasa') op.brasa = 1; if (['calcada', 'laje', 'terra'].includes(nome)) { op.borda = 0; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; } }
  m.name = nome; return vestir(m, amb, op);
}
export async function materialPiso(nome, amb) { const m = await material(nome, amb); m.defines.BORDA = 1; return m; }
// ambiente (uniformes) de um lugar
export function ambiente(L, tema) { return { uVol: { value: volVazio() }, uVo: { value: new THREE.Vector3() }, uVt: { value: new THREE.Vector3(1e-6, 1e-6, 1e-6) }, uVs: { value: 1 }, uY0: { value: L.y }, uCob: { value: new THREE.Color(tema.cob || '#3f4a1e') }, uFc: { value: new THREE.Color(tema.luz || '#ffbe82').lerp(new THREE.Color('#fff'), .22) }, uCfg: { value: new THREE.Vector4(tema.nCob ?? .4, tema.var ?? 1, tema.suj ?? .8, tema.rCob ?? .95) } }; }
let VZ; const volVazio = () => { if (!VZ) { VZ = new THREE.Data3DTexture(new Uint8Array([255, 0, 0, 255]), 1, 1, 1); VZ.needsUpdate = true; } return VZ; };
export function volumeTex(v) { const t = new THREE.Data3DTexture(v.d, v.n[0], v.n[2], v.n[1]); /* x,z,y */ t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
// ---------- fogo, brilho e fumaça em uma chamada cada
const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
export function malhaFogo(ch, ha) { // chamas [x y z e cor seed] e halos [x y z e noite seed]
  const n = ch.length / 6, h = ha.length / 6, a = new Float32Array((n + h) * 4), b = new Float32Array((n + h) * 3); for (let i = 0; i < n; i++) { a.set(ch.subarray(i * 6, i * 6 + 4), i * 4); b.set([0, ch[i * 6 + 4], ch[i * 6 + 5]], i * 3); } for (let i = 0; i < h; i++) { a.set(ha.subarray(i * 6, i * 6 + 4), (n + i) * 4); b.set([1, ha[i * 6 + 4], ha[i * 6 + 5]], (n + i) * 3); }
  const g = QUAD(); g.setAttribute('ip', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iq', new THREE.InstancedBufferAttribute(b, 3)); g.instanceCount = n + h;
  const m = new THREE.ShaderMaterial({ uniforms: G, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, vertexShader: `attribute vec4 ip; attribute vec3 iq; varying vec2 vU; varying vec3 vI; varying float vD; uniform float uT; void main(){ vU=vec2(position.x+.5,position.y); vI=iq; vec3 c=(modelMatrix*vec4(ip.xyz,1.)).xyz; vec3 v=cameraPosition-c; vD=length(v); vec3 r=normalize(vec3(v.z,0.,-v.x)+1e-5); vec3 up=vec3(0.,1.,0.); vec3 p; if(iq.x<.5) p=c+r*position.x*ip.w*1.15+up*position.y*ip.w*1.9; else { vec3 f=normalize(v); up=normalize(cross(f,r)); up=up.y<0.?-up:up; p=c+(r*position.x+up*(position.y-.5))*ip.w*2.+f*.25; } gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec2 vU; varying vec3 vI; varying float vD; uniform float uT,uNoite; uniform sampler2D uRuido; void main(){ vec3 c; float a; if(vI.x<.5){ vec2 u=vU; float t=uT*1.1+vI.z*37.; float n=texture2D(uRuido,vec2(u.x*.55+vI.z,u.y*.42-t*.55)).r; float n2=texture2D(uRuido,vec2(u.x*1.3-vI.z,u.y*.9-t*.95)).b; float x=(u.x-.5)*2.+(n-.5)*1.3*u.y; float w=mix(.62,.06,pow(max(u.y,0.),.75)); float f=smoothstep(w,w*.15,abs(x))*smoothstep(1.,.35,u.y+(n2-.5)*1.1)*smoothstep(0.,.07,u.y); f*=.55+.9*n2; vec3 q=mix(vec3(1.5,.22,.02),vec3(2.6,1.25,.32),smoothstep(.25,.95,f)); if(vI.y>.5) q=mix(vec3(.05,.5,1.4),vec3(.6,1.7,2.4),smoothstep(.25,.95,f)); c=q*f*1.35; a=f; } else { float d=length(vU-.5)*2.; float k=pow(max(0.,1.-d),2.6)*(.55+.45*smoothstep(1.,.0,d)); float nt=mix(1.,uNoite,step(.5,vI.y)); c=(vI.y>1.5?vec3(.35,.75,1.):vec3(1.,.55,.2))*k*.55*nt*(.92+.08*sin(uT*7.+vI.z*40.)); a=k; } c*=smoothstep(260.,90.,vD); if(max(c.r,c.b)<.003) discard; gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
export function malhaFumo(fu) {
  const N = 9, n = fu.length / 5, a = new Float32Array(n * N * 4), b = new Float32Array(n * N * 2); for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { a.set(fu.subarray(i * 5, i * 5 + 4), (i * N + j) * 4); b.set([j / N, fu[i * 5 + 4]], (i * N + j) * 2); }
  const g = QUAD(); g.setAttribute('ip', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iq', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n * N;
  const m = new THREE.ShaderMaterial({ uniforms: { ...G }, transparent: true, depthWrite: false, side: 2, vertexShader: `attribute vec4 ip; attribute vec2 iq; varying vec2 vU; varying float vA,vS; uniform float uT; uniform vec3 uVento; void main(){ float t=fract(uT*.055+iq.x+iq.y); vU=vec2(position.x+.5,position.y); vS=iq.x+iq.y; vA=smoothstep(0.,.12,t)*pow(max(0.,1.-t),1.6); vec3 c=(modelMatrix*vec4(ip.xyz,1.)).xyz; float e=ip.w; c+=vec3(0.,t*7.*e,0.)+uVento*t*t*3.6*e+vec3(sin(t*7.+iq.y*30.),0.,cos(t*6.+iq.x*9.))*.35*e*t; float s=(.5+t*3.6)*e; vec3 v=cameraPosition-c; vec3 r=normalize(vec3(v.z,0.,-v.x)+1e-5); vec3 up=normalize(cross(normalize(v),r)); float an=t*1.5+iq.x*20.; vec2 q=vec2(position.x,position.y-.5); q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an)); gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*q.x+up*q.y)*s,1.); }`, fragmentShader: `varying vec2 vU; varying float vA,vS; uniform sampler2D uRuido; uniform float uT,uNoite; void main(){ float d=length(vU-.5)*2.; float n=texture2D(uRuido,vU*.5+vS*3.7).r*.7+texture2D(uRuido,vU*1.1-vS).b*.5; float a=smoothstep(1.,.1,d+(n-.5)*.9)*n*vA*.42; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.36,.37,.39),vec3(.02,.022,.03),uNoite)*(.8+.4*vU.y),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; return o;
}
