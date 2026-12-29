// Materiais e carregamento da vegetação: um só programa para tudo (matrizes de texturas), vento, translucidez, neve, esmaecer entre LODs.
import * as THREE from 'three';
export const BASE = new URL('../../assets/mundo/flora/', import.meta.url).href;
export const U = { tC: { value: null }, tN: { value: null }, tIC: { value: null }, tIN: { value: null }, tH: { value: null }, tM: { value: null }, uT: { value: 0 }, uV: { value: new THREE.Vector3(1, 0, .3) }, uCam: { value: new THREE.Vector3() }, uPe: { value: new THREE.Vector4(0, -1e4, 0, 1) }, uDG: { value: 80 }, uChuva: { value: 0 } };
const ruido = `float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}`;
const VENTO = `uniform float uT;uniform vec3 uV,uCam;uniform vec4 uPe;
vec3 venta(vec3 w,vec3 loc,float flex,float fase,float folha,float alt){float f=length(uV.xz)+.001;vec2 d=uV.xz/f;f=min(f*.12,1.6);float o=sin(uT*.8-dot(w.xz,d)*.045)*.5+.5;o*=.6+.4*sin(uT*2.1-dot(w.xz,d)*.16+fase*3.);
vec3 r=vec3(0);float k=clamp(alt*.06,0.,1.);r.xz+=d*k*k*f*(.10+.55*o);float b=flex*f;r+=vec3(d.x,-.35,d.y)*b*(.10+.34*o)*sin(uT*1.6+fase*6.28+loc.y*.4)*.55;r+=folha*f*.035*vec3(sin(uT*5.3+loc.x*5.+fase*9.),sin(uT*6.1+loc.z*6.),sin(uT*4.7+loc.y*5.));return r;}
vec3 empurra(vec3 w,float alt){vec2 e=w.xz-uPe.xz;float l=length(e);float k=(1.-smoothstep(.15,uPe.w,l))*step(abs(w.y-alt-uPe.y),2.5)*clamp(alt*1.6,0.,1.);return vec3(e.x/(l+.05)*k*.55,-k*alt*.45,e.y/(l+.05)*k*.55);}`;
const VARY = `varying vec2 vU;flat varying float vL;varying vec4 vX;varying vec3 vT;flat varying vec4 vI;varying vec3 vNw;`; // vX: ao, trans, fade out, fade in | vI: rand, tom, neve, quadro
const V_MALHA = `attribute vec4 iA,iB,iC,aux,nrm;attribute vec2 uvf;${VARY}${ruido}${VENTO}`;
const V_NOR = `float cy=cos(iB.x),sy=sin(iB.x);vec3 objectNormal=vec3(nrm.x*cy+nrm.z*sy,nrm.y,-nrm.x*sy+nrm.z*cy);`;
const V_POS = `vec3 pl=position*iA.w;vec3 transformed=vec3(pl.x*cy+pl.z*sy,pl.y,-pl.x*sy+pl.z*cy)+iA.xyz;vec3 w0=transformed;
transformed+=venta(iA.xyz,pl,aux.y*iA.w,aux.z+iB.w,step(.3,nrm.w),pl.y)*iC.w;if(aux.y>0.&&pl.y<3.)transformed+=empurra(w0,max(pl.y,0.))*step(.2,nrm.w);
{float d=distance(uCam.xz,iA.xz);vX=vec4(aux.w,max(nrm.w,0.),1.-smoothstep(iC.y*.88,iC.y,d),iC.x>0.?smoothstep(iC.x*.88,iC.x,d):1.);}vU=uvf;vL=floor(aux.x*255.+.5);vT=transformed;vI=vec4(iB.w,iB.z,iC.z,0.);`;
const V_IMP = `attribute vec4 iA,iB,iC;uniform float uLad[24];${VARY}${ruido}${VENTO}`;
const V_IMPN = `vec3 tc=vec3(cameraPosition.x-iA.x,0.,cameraPosition.z-iA.z);if(!isOrthographic)tc=vec3(uCam.x-iA.x,0.,uCam.z-iA.z);tc=normalize(tc+vec3(1e-4,0.,0.));vec3 objectNormal=tc;`;
const V_IMPP = `float lad=uLad[int(iB.y+.5)]*iA.w;vec3 dr=vec3(tc.z,0.,-tc.x);vec3 transformed=iA.xyz-vec3(0.,clamp((distance(uCam.xz,iA.xz)-80.)*.0025,0.,1.8),0.)+dr*position.x*lad+vec3(0.,position.y*lad,0.);transformed+=venta(iA.xyz,vec3(0),0.,iB.w,0.,position.y*lad);
{float d=distance(uCam.xz,iA.xz);vX=vec4(1.,.8,1.-smoothstep(iC.y*.9,iC.y,d),smoothstep(iC.x*.88,iC.x,d));}vU=vec2(position.x+.5,1.-position.y);vL=iB.y;vT=transformed;vI=vec4(iB.w,iB.z,iC.z,fract((atan(tc.x,tc.z)-iB.x)/6.2831853+2.)*8.);`;
// capim: cada remendo de 2 m lê altura e máscara das texturas em volta da câmera
const V_CAP = `attribute vec4 iA;attribute vec4 cA,cB;uniform sampler2D tH;uniform sampler2D tM;uniform float uDG;${VARY}${ruido}${VENTO}
float alt(vec2 p){vec2 f=fract(p);ivec2 i=ivec2(floor(p));float a=texelFetch(tH,i&255,0).r,b=texelFetch(tH,(i+ivec2(1,0))&255,0).r,c=texelFetch(tH,(i+ivec2(0,1))&255,0).r,d=texelFetch(tH,(i+1)&255,0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`;
const V_CAPN = `vec3 objectNormal=normalize(vec3(0.,1.,0.));`;
const V_CAPP = `float hc=h21(iA.xy+.37);float g=floor(hc*4.)*1.5707963;mat2 rg=mat2(cos(g),sin(g),-sin(g),cos(g));vec2 raiz=iA.xy+1.+rg*(cA.xy-1.);vec4 mk=texelFetch(tM,ivec2(floor(raiz+.5))&255,0)*255.;float hr=h21(raiz*3.1),hs=h21(raiz*7.3+2.);float dist=distance(raiz,uCam.xz);
float some=step(hr*255.,mk.r)*(1.-smoothstep(uDG*.78,uDG,dist+hs*8.));float ladr=mod(mk.b,8.),flor=floor(mk.b/8.);bool ef=hs*255.<mk.a;float e=(.62+.6*h21(raiz*1.7+5.))*mk.g/100.*some;vec2 dl=vec2(cos(cA.z+g),sin(cA.z+g));float larg=cA.w*(ef?.42:1.),altu=ef?.52*(.8+.4*hr):cB.x;if(!ef)larg*=mix(.8,1.,hr);
vec3 transformed;transformed.xz=raiz+dl*position.x*larg*(some>0.?1.:0.);float yb=alt(transformed.xz);float hv=position.y*altu*e;transformed.y=yb-.03+hv;vec2 pe_=vec2(-dl.y,dl.x);transformed.xz+=pe_*position.y*position.y*cB.y*altu;vec3 vv=venta(vec3(raiz.x,0.,raiz.y),vec3(raiz.x,0.,raiz.y),position.y*altu*1.5,hr,0.,0.);transformed+=vv*position.y;transformed+=empurra(transformed,hv);if(some<=0.)transformed=vec3(0.,-9e3,0.);
if(ef){vL=23.;vU=(vec2(mod(flor,4.),floor(flor/4.))+vec2(position.x+.5,1.-position.y*.985))*.25;}else{vL=22.;float m=step(.5,hs);vU=(vec2(mod(ladr,2.),floor(ladr/2.))*vec2(1.,.5)+vec2(mix(position.x+.5,.5-position.x,m)*.97+.015,(1.-position.y*.97)*.5))*vec2(.5,.5);vU.y=(floor(ladr/2.)+1.-position.y*.97)*.25;}
vX=vec4(mix(.5,1.,smoothstep(0.,.7,position.y)),.9,1.,1.);vT=transformed;vI=vec4(hr,mk.g/255.,0.,0.);`;
const F_COM = `precision highp sampler2DArray;uniform sampler2DArray tC,tN;uniform float uChuva,uT;uniform vec4 uPe;${VARY}${ruido}\nvec3 gN;float gR,gTr,gAo;`;
const F_COR = `{float fa=ign(gl_FragCoord.xy+vI.x*37.);if(fa>vX.z||1.-fa>vX.w)discard;vec2 uu=vU;float ca=vL;
#ifdef IMP
float q=mod(floor(vI.w),8.),q1=mod(q+1.,8.),wq=smoothstep(.3,.7,fract(vI.w));vec2 ub=clamp(vU,.004,.996);uu=(vec2(mod(q,4.),floor(q/4.))+ub)*vec2(.25,.5);vec2 u1=(vec2(mod(q1,4.),floor(q1/4.))+ub)*vec2(.25,.5);
vec2 px=vU*256.;vec2 gx=dFdx(px),gy=dFdy(px);vec2 s=vec2(1024.,512.);vec4 c=textureGrad(tC,vec3(uu,ca),gx/s,gy/s);vec4 n=textureGrad(tN,vec3(uu,ca),gx/s,gy/s);if(wq>.01){vec4 e=textureGrad(tC,vec3(u1,ca),gx/s,gy/s);float k=wq*e.a/max(1e-3,mix(c.a,e.a,wq));c=vec4(mix(c.rgb,e.rgb,k),mix(c.a,e.a,wq));n=mix(n,textureGrad(tN,vec3(u1,ca),gx/s,gy/s),k);}
#else
vec2 px=vU*TAMT;vec2 gx=dFdx(px),gy=dFdy(px);vec4 c=texture(tC,vec3(uu,ca));vec4 n=texture(tN,vec3(uu,ca));
#endif
float mip=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy))));c.a*=1.+mip*.28;if(c.a<.42)discard;
gR=n.b;gAo=vX.x;gTr=vX.y;
#ifndef IMP
if(gTr>.05){float dc=distance(vT,cameraPosition);float ve=smoothstep(.35,1.9,dc);
#ifndef CAPIM
if(ca>7.5&&ca<14.5){vec3 ng=cross(dFdx(vT),dFdy(vT));ve*=smoothstep(.05,.27,abs(dot(normalize(ng+1e-12),normalize(cameraPosition-vT))));} // folha vista de perfil some: sem lascas
if(uPe.y>-9e3){vec3 pj=uPe.xyz+vec3(0.,1.1,0.)-cameraPosition,r=vT-cameraPosition;float t=dot(r,pj)/max(dot(pj,pj),1e-3);if(t<1.&&dot(pj,pj)<100.)ve*=mix(.12,1.,smoothstep(.45,1.25,length(r-pj*t)));}
#endif
if(ign(gl_FragCoord.xy+5.)>ve)discard;}
#endif
n.xy=n.xy*2.-1.;vec3 N=normalize(vNw);
#ifdef IMP
vec3 dr=vec3(N.z,0.,-N.x);gN=normalize(dr*n.x+vec3(0.,1.,0.)*n.y+N*(sqrt(max(0.,1.-dot(n.xy,n.xy)))+.05));gTr=step(.5,gTr)*smoothstep(-.02,.06,c.g-max(c.r,c.b)*.98);gR=.8;
#else
vec3 dx=dFdx(vT),dy=dFdy(vT);vec2 tx=dFdx(vU),ty=dFdy(vU);vec3 a1=cross(dy,N),a2=cross(N,dx);vec3 T=a1*tx.x+a2*ty.x,B=a1*tx.y+a2*ty.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));float fo=gTr>.05?.55:1.15;gN=normalize(T*k*n.x*fo-B*k*n.y*fo+N*sqrt(max(.05,1.-dot(n.xy,n.xy))));
#ifdef CAPIM
gN=normalize(mix(N,gN,.35)+vec3(0.,.5,0.));gR=.7;
#endif
#endif
vec3 al=c.rgb;float g=dot(al,vec3(.3,.59,.11));float tipo=floor(vI.y*.5),musgo=vI.y-tipo*2.;
if(gTr>.05){al=mix(vec3(g),al,.82);al*=vec3(1.22,1.12,1.1)*(.82+.36*vI.x);al=mix(al,al*vec3(1.28,1.05,.62),smoothstep(.62,1.,vI.x)*.55*step(ca,21.5));
#ifndef CAPIM
if(tipo>.5)al=mix(al,g*mix(.85,1.2,vI.x)*(tipo<1.5?vec3(3.1,1.75,.28):tipo<2.5?vec3(2.7,.78,.22):vec3(4.2,2.5,3.0)),.88*min(1.,gTr*1.3));
#endif
}else{al*=.9+.2*vI.x;if(ca>18.5&&ca<19.5)al*=.42;if(ca>24.5)al*=vec3(.72,.84,.9);if(ca>1.5&&ca<2.5)al*=vec3(.62,.72,.80);if(ca>2.5&&ca<3.5)al*=vec3(.62,.6,.56);
#ifndef IMP
if(musgo>.0&&ca<6.5&&ca>=0.){float mu=smoothstep(.45,.8,h21(floor(vT.xz*0.))*.0+gN.y*.35+.5*exp(-max(0.,vT.y*0.))*(.5+.5*sin(vT.x*1.7+sin(vT.y*1.3))*sin(vT.z*1.9+vT.y*.7))+g*.4);al=mix(al,vec3(.10,.13,.035)*(.5+1.6*g),mu*musgo*.8);}
#endif
}
float ne=vI.z*smoothstep(.22,.85,gN.y+(g-.25)*.8+(ign(floor(vT.xz*23.))-.5)*.12);
#ifdef IMP
ne*=.35+.5*smoothstep(.35,.95,gN.y+(g-.1));
#endif
al=mix(al,vec3(.80,.84,.90),ne*.9);gR=mix(gR,.55,ne);gTr*=1.-ne;al*=1.-uChuva*.28;gR=mix(gR,gR*.55,uChuva);diffuseColor=vec4(al,1.);}`;
const F_LUZ = `#include <lights_physical_pars_fragment>
void RE_Flora(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial m,inout ReflectedLight r){IncidentLight d2=dl;d2.color*=mix(.35,1.,gAo);RE_Direct_Physical(d2,gp,gn,gv,gc,m,r);
if(gTr>.05){float nl=dot(gn,dl.direction),v=pow(max(0.,dot(-gv,dl.direction)),3.);r.directDiffuse+=d2.color*m.diffuseColor*vec3(1.15,1.2,.55)*gTr*(.10+.16*max(0.,-nl)+.42*v)*RECIPROCAL_PI*2.2;}}
#undef RE_Direct
#define RE_Direct RE_Flora`;
export function material(tipo, tam = 1024) { // 'malha' | 'imp' | 'capim'
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide }); m.name = 'flora_' + tipo; const P = { malha: [V_MALHA, V_NOR, V_POS], imp: [V_IMP, V_IMPN, V_IMPP], capim: [V_CAP, V_CAPN, V_CAPP] }[tipo];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, material.ex); if (tipo === 'imp') { s.uniforms.tC = U.tIC; s.uniforms.tN = U.tIN; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + P[0]).replace('#include <beginnormal_vertex>', P[1] + 'vNw=objectNormal;').replace('#include <begin_vertex>', P[2]);
    s.fragmentShader = `#define ${{ malha: 'MALHA', imp: 'IMP', capim: 'CAPIM' }[tipo]}\n#define TAMT ${tam}.\n` + s.fragmentShader.replace('#include <common>', '#include <common>\n' + F_COM).replace('#include <map_fragment>', F_COR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.3,1.);').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(gTr<.05&&dot(gN,cameraPosition-vT)<0.&&false?-gN:gN,0.)).xyz);vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>', '').replace('#include <lights_physical_pars_fragment>', F_LUZ).replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAo*(gTr>.05?1.15:1.);reflectedLight.indirectSpecular*=gAo*gAo*(gTr>.05?.35:.8);reflectedLight.directSpecular*=gTr>.05?.6:1.;');
  }; m.customProgramCacheKey = () => 'flora_' + tipo + tam; return m;
}
export function profundidade(tam = 1024) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V_MALHA).replace('#include <begin_vertex>', V_NOR + V_POS); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tC;' + VARY).replace('#include <map_fragment>', 'if(vX.y>.05&&texture(tC,vec3(vU,vL)).a<.35)discard;'); };
  m.customProgramCacheKey = () => 'flora_prof' + tam; return m;
}
async function img(u) { return createImageBitmap(await (await fetch(BASE + u)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
function pix(b, w, h, sy = 0, sh = b.height) { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, sy, b.width, sh, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }
function matriz(w, h, n, srgb, anis, rep) { const t = new THREE.DataArrayTexture(new Uint8Array(w * h * 4 * n), w, h, n); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = anis; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; } // a cópia na memória sai depois de ir para a placa de vídeo
const respiro = () => new Promise(r => setTimeout(r));
export async function carregarTexturas(J, q, um, renderer) {
  const n = J.camadas.length, a = J.arvores, T = q.nivel === 'baixa' ? 512 : q.nivel === 'media' ? 768 : 1024, TN = q.nivel === 'alta' ? 1024 : q.nivel === 'media' ? 512 : 256, iw = q.nivel === 'baixa' ? 512 : 1024, C = matriz(T, T, n, true, q.anis, true), N = matriz(TN, TN, n, false, Math.min(2, q.anis), true), IC = matriz(iw, iw / 2, a, true, 2), IN = matriz(iw / 2, iw / 4, a, false, 1);
  const uma = async i => {
    const k = String(i).padStart(2, '0'), [c, m] = await Promise.all([img(`c${k}.webp`), img(`n${k}.webp`)]), op = J.camadas[i].op, d = pix(c, T, T), e = pix(m, TN, TN); c.close();
    if (!op) { const f = TN === T ? e : pix(m, T, T); for (let j = 0; j < d.length; j += 4) d[j + 3] = f[j + 2]; } m.close(); if (!op || J.camadas[i].rug) for (let j = 0; j < e.length; j += 4) e[j + 2] = op ? 215 : 150; C.image.data.set(d, i * T * T * 4); N.image.data.set(e, i * TN * TN * 4); um(); await respiro();
  };
  for (let i = 0; i < n; i += 4) await Promise.all([0, 1, 2, 3].filter(k => i + k < n).map(k => uma(i + k)));
  for (let f = 0; f * 9 < a; f++) {
    const [c, m] = await Promise.all([img(`imp_c${f}.webp`), img(`imp_n${f}.webp`)]); for (let i = f * 9; i < Math.min(a, f * 9 + 9); i++) { const y = i - f * 9, w = iw, h = iw / 2, d = pix(c, w, h, y * 512, 512), g = pix(m, w, h, y * 256, 256), e = pix(m, w / 2, h / 2, y * 256, 256); for (let j = 0; j < d.length; j += 4) d[j + 3] = g[j + 2]; IC.image.data.set(d, i * w * h * 4); IN.image.data.set(e, i * w * h); } um(); await respiro();
  }
  C.needsUpdate = N.needsUpdate = IC.needsUpdate = IN.needsUpdate = true; U.tC.value = C; U.tN.value = N; U.tIC.value = IC; U.tIN.value = IN;
  if (renderer) for (const t of [C, N, IC, IN]) { renderer.initTexture(t); await respiro(); } // envia já no carregamento: baixa o pico de memória
  return T;
}
export async function carregarMalhas(J) {
  let b = await (await fetch(BASE + 'flora.bin')).arrayBuffer(); if (new Uint8Array(b)[0] === 31) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  for (const m of J.mods) m.lods = m.lods.map(l => {
    let o = l.o; const n = l.v, p = new Int16Array(b, o, n * 4), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p[i * 4 + k] / 32767 * l.e; o += n * 8; const nr = new THREE.BufferAttribute(new Int8Array(b, o, n * 4), 4, true); o += n * 4; const u = new Int16Array(b, o, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = u[i] / 1024; o += n * 4; const ax = new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4, true); o += n * 4; const ix = new THREE.BufferAttribute(new Uint16Array(b, o, l.i), 1);
    return { ...l, monta(buf) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', l.P ||= new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', nr); g.setAttribute('nrm', nr); g.setAttribute('uvf', l.V ||= new THREE.BufferAttribute(uv, 2)); g.setAttribute('aux', ax); g.setIndex(ix); instancia(g, buf); return g; } };
  }); return J;
}
export function instancia(g, buf) { g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(buf, 4, 8)); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); }
