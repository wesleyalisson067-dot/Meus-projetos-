// Aparência: catálogo (peles, olhos, cabelos, barbas, marcas), materiais de pele/olho/boca, de pelos e sorteio de gente.
import * as THREE from 'three';
import { ROSTOS, CONTROLES, aleatorio, definir } from './aparencia_rostos.js';
export { ROSTOS, CONTROLES, aleatorio, definir };
const BASE = new URL('../../assets/', import.meta.url).href, TX = new Map(), ld = new THREE.TextureLoader();
export function tex(arq, srgb, rep) { // arq relativo a assets/
  const k = arq + (srgb ? 's' : ''); if (!TX.has(k)) TX.set(k, ld.loadAsync(BASE + arq).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; }).catch(() => { TX.delete(k); return null; })); return TX.get(k);
}
let PJ; export const peles = () => PJ ||= fetch(BASE + 'corpo/pele/peles.json').then(r => r.json());
const C = h => new THREE.Color(h);
/* tom = cor da pele limpa sob luz branca; base = foto usada ('' + idade/sexo escolhem) */
export const TONS = {
  porcelana: ['Porcelana', '#e8c3b0'], clara: ['Clara', '#dcae95'], rosada: ['Rosada', '#dfa58e'], pessego: ['Pêssego', '#d29f7e'], bege: ['Bege', '#c6926f'], dourada_sol: ['Queimada de sol', '#b57c58'], oliva: ['Oliva', '#ae8258'], canela: ['Canela', '#96633f'], jambo: ['Jambo', '#7d4e32'], castanha: ['Castanha', '#653c27'], negra: ['Negra', '#4a2b1d'], retinta: ['Retinta', '#301c14'],
  palida: ['Pálida', '#cfc0b8'], azulada: ['Azulada', '#8595ad'], violeta: ['Violeta', '#7d6585'], cinza: ['Cinza', '#8b8785'], dourada: ['Dourada', '#c59a5a'], rubra: ['Rubra', '#8e3d32'], verde: ['Musgo', '#7f8b62'], obsidiana: ['Obsidiana', '#2a2729'] };
export const OLHOS = { castanho: ['Castanho', '#6b3f1f', '#3a1f0e'], castanho_claro: ['Mel', '#a8713a', '#5e3819'], preto: ['Preto', '#4a2c1a', '#24130a'], ambar: ['Âmbar', '#d08a2a', '#7a4310'], verde: ['Verde', '#7f9455', '#3d5730'], esmeralda: ['Esmeralda', '#4fa06a', '#1f5a3c'], avela: ['Avelã', '#94783f', '#48573a'], azul: ['Azul', '#7fa3c4', '#3a5f88'], azul_gelo: ['Azul gelo', '#c0d6e2', '#6f93ad'], azul_escuro: ['Azul escuro', '#4a6c9c', '#1f3558'], cinza: ['Cinza', '#a5adb0', '#5b666c'], violeta: ['Violeta', '#9a7dc0', '#51376f'],
  luz_azul: ['Luz azul', '#9fdcff', '#3a9cff', 2.2], luz_violeta: ['Luz violeta', '#dcb0ff', '#9a3cff', 2.2], brasa: ['Brasa', '#ffc060', '#ff4a10', 2.2], luz_dourada: ['Luz dourada', '#ffeeb0', '#ffb93a', 2], fera: ['Olho de fera', '#ffc94a', '#8a4a08', .5, 1], serpente: ['Olho de serpente', '#c9d85a', '#4a6a1a', .5, 1], cego: ['Cego', '#c9cdd0', '#a8b0b6', 0, 0, 1] };
export const CORES_CABELO = { preto: ['Preto', '#0d0b0a', '#17130f'], castanho_escuro: ['Castanho escuro', '#1e120b', '#33200f'], castanho: ['Castanho', '#38210f', '#5a3a1f'], castanho_claro: ['Castanho claro', '#5a3c22', '#8a6238'], avela: ['Avelã', '#4a2a14', '#7c4a24'], ruivo: ['Ruivo', '#6a230a', '#a8481a'], cobre: ['Cobre', '#85350f', '#c96f2c'], loiro_escuro: ['Loiro escuro', '#6e5230', '#a98650'], loiro: ['Loiro', '#9a7844', '#d3b378'], loiro_claro: ['Loiro claro', '#b89a68', '#e6d2a4'], platinado: ['Platinado', '#b9b0a0', '#ebe5d8'], grisalho: ['Grisalho', '#4b4845', '#a29d97'], branco: ['Branco', '#a9a6a2', '#e9e7e3'], vinho: ['Vinho', '#2c0a10', '#5c1520'], azul_noite: ['Azul-noite', '#0e1526', '#2a3f66'], musgo: ['Musgo', '#1f2a18', '#4c5c33'] };
export const CABELOS = { nenhum: 'Careca', raspado: 'Raspado' }, BARBAS = { nenhuma: 'Sem barba', por_fazer: 'Por fazer' }, SOBRANCELHAS = { nenhuma: 'Sem' };
// marca: [nome, arquivo, canal r=cicatriz g=pintura b=tatuagem, cor]
export const MARCAS = { nenhuma: null, ...Object.fromEntries([['cicatriz_sobrancelha', 'Corte na sobrancelha', 'r'], ['cicatriz_rosto', 'Corte no rosto', 'r'], ['cicatriz_labio', 'Corte no lábio', 'r'], ['garras', 'Marca de garras', 'r'], ['cicatriz_olho', 'Corte no olho', 'r'], ['cicatriz_queixo', 'Corte no queixo', 'r'], ['queimadura', 'Queimadura', 'r'], ['sardas_fortes', 'Muitas sardas', 'b', '#8a5230'], ['pintas', 'Pintas', 'b', '#4a2a1a'], ['fuligem', 'Fuligem', 'g', '#1b1816'], ['sardas', 'Sardas', 'b', '#7a4527'], ['pintura_olhos', 'Faixa nos olhos', 'g', '#15171a'], ['pintura_metade', 'Meio rosto', 'g', '#23384d'], ['pintura_garras', 'Garras pintadas', 'g', '#6e1713'], ['pintura_caveira', 'Caveira', 'g', '#141312'], ['pintura_tres', 'Três riscos', 'g', '#c9c0ac'], ['runas_tempora', 'Runas nas têmporas', 'b', '#1a2733'], ['tatuagem_queixo', 'Queixo riscado', 'b', '#1d2a33'], ['tatuagem_espiral', 'Espirais', 'b', '#22313d']].map(([i, n, c, k]) => [i, [n, i, c, k]])) };
// ---- uniformes por pessoa (compartilhados entre rosto, corpo e pelos)
export function uniformes() {
  const f = v => ({ value: v }); return { uTom: f(C('#c6926f')), uMedia: f(new THREE.Vector3(.8, .48, .32)), uContraste: f(1), uIdade: f(0), uLabio: f(new THREE.Vector4(.45, .16, .13, 0)), uCouroCor: f(C('#17130f')), uCouro: f(1), uBarbaS: f(0), uSuor: f(0), uSangue: f(0), uSujo: f(0), uFrio: f(0), uCansado: f(.2), uMarcaCor: f(C('#1c2a3a')), uMarcaK: f(new THREE.Vector4(0, 0, 0, 0)), uMarcaRot: f(0),
    uIris1: f(C('#6b3f1f')), uIris2: f(C('#3a1f0e')), uOlhoLuz: f(0), uFenda: f(0), uCego: f(0), uPupila: f(.32), uLinho: f(C('#b9a88c')), uFx: f(new THREE.Vector4(0, 0, 0, 0)), uTempo: f(0), tMasc: f(null), tVelho: f(null), tPoros: f(null), tOlho: f(null), tMarca: f(null),
    uPelo1: f(C('#0d0b0a')), uPelo2: f(C('#17130f')), uMecha: f(C('#17130f')), uMechaK: f(0), uGrisalho: f(0), uSobr: f(C('#120d09')), uBarbaCor: f(C('#17130f')), uInercia: f(new THREE.Vector3()), uVentoP: f(new THREE.Vector3()), uMolhado: f(0), uCab: f(new THREE.Vector4(0, 1.6, 0, 1)), uCalvo: f(0), uElmo: f(99), tMusc: f(null), uMusc: f(.6), uVeia: f(0), uFem: f(0), uRelevo: f(1), uDentes: f(0) };
}
const FX_PARS = `uniform vec4 uFx; uniform float uTempo;
float fxH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fxN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fxH(i),fxH(i+vec3(1,0,0)),f.x),mix(fxH(i+vec3(0,1,0)),fxH(i+vec3(1,1,0)),f.x),f.y),mix(mix(fxH(i+vec3(0,0,1)),fxH(i+vec3(1,0,1)),f.x),mix(fxH(i+vec3(0,1,1)),fxH(i+1.),f.x),f.y),f.z);}`;
const FX_CORTE = `if(uFx.z>.001){ivec2 q=ivec2(gl_FragCoord.xy)&3;float b=float((q.x^q.y)*4+q.y*2+(q.x&1))/16.;if(fract(b*.77+.03)<uFx.z*.94)discard;} float fxB=0.;if(uFx.y>.001){float n=fxN(vFxP*38.)*.65+fxN(vFxP*95.)*.35;float d=n-uFx.y*1.08;if(d<0.)discard;fxB=smoothstep(.07,0.,d);}`;
const FX_LUZ = `totalEmissiveRadiance+=vec3(1.,.42,.1)*fxB*5.+vec3(.55,.03,.02)*uFx.x;`;
/* põe os efeitos (dano, dissolver, invisivel) em qualquer material; U = pessoa.U */
export function comEfeito(mat, U) {
  const m = mat.clone(), ant = mat.onBeforeCompile, k = mat.customProgramCacheKey?.bind(mat); m.onBeforeCompile = function (s, r) { ant.call(this, s, r); Object.assign(s.uniforms, { uFx: U.uFx, uTempo: U.uTempo }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFxP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFxP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFxP;\n' + FX_PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FX_CORTE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FX_LUZ); }; m.customProgramCacheKey = () => 'fx|' + (k ? k() : ''); return m;
}
// ---- pele, olho, boca e linho num material só
const LUZ_PELE = `
vec3 gCrua; float gFino,gPele; vec3 gNorS;
vec3 sombraPele(float s){return gPele>.5?vec3(s)+vec3(.12,.035,.015)*s*(1.-s):vec3(s);}
void RE_Direct_Pele(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 Nc,const in PhysicalMaterial m,inout ReflectedLight R){
 float d=dot(N,L.direction),nl=saturate(d);
 vec3 E=nl*L.color;
 if(gPele>.5){
  float ds=dot(gNorS,L.direction); vec3 w=vec3(.22,.095,.055), x=saturate((vec3(mix(d,ds,.75),mix(d,ds,.35),mix(d,ds,.15))+w)/(1.+w)); x*=x*(1.-w)+w; 
  R.directDiffuse+=L.color*x*BRDF_Lambert(m.diffuseColor);
  float t=pow(saturate(dot(V,-normalize(L.direction+gNorS*.35))),3.)*gFino*.42+saturate(-ds)*gFino*.10; R.directDiffuse+=mix(L.color,gCrua,.25)*t*vec3(.85,.24,.12)*RECIPROCAL_PI*(.02+m.diffuseColor*1.25);
  PhysicalMaterial a=m; a.roughness=min(1.,m.roughness*1.55); R.directSpecular+=E*(BRDF_GGX(L.direction,V,N,m)*.75+BRDF_GGX(L.direction,V,N,a)*.35);
 } else { R.directDiffuse+=E*BRDF_Lambert(m.diffuseColor); R.directSpecular+=E*BRDF_GGX(L.direction,V,N,m); }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Pele
`;
const suave = s => s.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\([^;]*\)|getPointShadow\([^;]*\)) : 1\.0;/g, 'gCrua=directLight.color; directLight.color *= ( directLight.visible && receiveShadow ) ? sombraPele($1) : vec3(1.);');
const ATTR = `attribute vec4 aDados; varying vec4 vDados; varying vec3 vFxP; `;
export function materialPele(U, { mapa, normal, rosto, alta = true }) {
  const m = new THREE.MeshStandardMaterial({ map: mapa, normalMap: normal, roughness: .5, metalness: 0 }); m.defines = { ...(rosto ? { ROSTO: '' } : {}), ...(alta ? { ALTA: '' } : {}) }; m.envMapIntensity = 1; m.userData.ehPele = 1;
  m.customProgramCacheKey = () => 'pelea' + !!rosto + !!alta;
  m.onBeforeCompile = (s, R) => {
    Object.assign(s.uniforms, U); s.uniforms.uExpo = { get value() { return R?.toneMappingExposure ?? 1; } };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + ATTR + (rosto ? 'varying vec3 vOZ; varying vec3 vOX;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDados=aDados; vFxP=position;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n' + (rosto ? 'mat3 sk=mat3(skinMatrix); vOZ=normalMatrix*(sk*vec3(0.,0.,1.)); vOX=normalMatrix*(sk*vec3(1.,0.,0.));' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vDados; varying vec3 vFxP; ${rosto ? 'varying vec3 vOZ; varying vec3 vOX;' : ''}
uniform sampler2D tMusc; uniform float uMusc,uExpo,uFem,uRelevo,uDentes; float gCav,gJan; uniform vec4 uCab; uniform float uCalvo; uniform vec3 uTom,uMedia,uCouroCor,uIris1,uIris2,uLinho,uMarcaCor; uniform vec4 uLabio,uMarcaK; uniform float uContraste,uIdade,uCouro,uBarbaS,uSuor,uSangue,uSujo,uFrio,uCansado,uOlhoLuz,uFenda,uCego,uPupila,uMarcaRot; uniform sampler2D tMasc,tVelho,tPoros,tOlho,tMarca;
${FX_PARS}
float gRug,gBump,gSpec; vec3 gN2; float gTp; vec2 gOlho;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n gTp=floor(vDados.y*8.+.5); if(gTp>3.5&&vDados.w<.5)discard; ${FX_CORTE}`)
      .replace('#include <map_fragment>', `
 vec4 tx=texture2D(map,vMapUv); vec3 cor=tx.rgb; gRug=.5; gBump=1.; gSpec=1.; gN2=vec3(0.,0.,1.); vec3 emi=vec3(0.); float ao=vDados.x; gJan=0.;
 if(gTp<.5){
  #ifdef ROSTO
  vec2 pu=vMapUv*vec2(9.,19.); vec4 mk=texture2D(tMasc,vMapUv); gCav=(texture2D(normalMap,vNormalMapUv).b*2.-1.)*(1.-.45*uIdade)*uRelevo+(texture2D(tVelho,vNormalMapUv).b*2.-1.)*uIdade*.75;
  #else
  vec2 pu=vMapUv*34.; vec4 mk=vec4(0.); gCav=0.;
  #endif
  vec4 po=texture2D(tPoros,pu); vec4 gr=texture2D(tPoros,pu*.137+.31); float bx=texture2D(tPoros,pu*.043+.7).b*.6+gr.b*.4;
  vec3 rel=pow(max(cor/uMedia,vec3(.02)),vec3(uContraste)); rel=mix(rel,vec3(dot(rel,vec3(.4,.4,.2))),.28); cor=rel*uTom; float lum=dot(uTom,vec3(.333));
  // variação de sangue sob a pele e poros
  cor*=mix(vec3(1.),vec3(1.05,.95,.93),(bx-.5)*1.6*smoothstep(.02,.3,lum)); cor*=1.-(1.-po.b)*.14; cor*=mix(vec3(1.),vec3(.60,.47,.43),saturate(-gCav)*.62); cor*=1.+max(gCav,0.)*.10; ao*=1.-saturate(-gCav)*.38;
  gRug=mix(.52,.44,smoothstep(.3,.7,bx)); gRug+=(po.b-.6)*-.10-gCav*.07+.13*(1.-smoothstep(.04,.30,lum));
  #ifdef ROSTO
  vec2 q=vMapUv; float nariz=exp(-dot((q-vec2(.655,.5))*vec2(17.,30.),(q-vec2(.655,.5))*vec2(17.,30.))),testa=exp(-dot((q-vec2(.45,.5))*vec2(11.,9.),(q-vec2(.45,.5))*vec2(11.,9.)));
  gRug-=nariz*.13+testa*.07; float corado=exp(-dot((vec2(q.x,abs(q.y-.5))-vec2(.665,.062))*vec2(15.,28.),(vec2(q.x,abs(q.y-.5))-vec2(.665,.062))*vec2(15.,28.)));
  cor*=mix(vec3(1.),vec3(1.06,.86,.84),(corado*.55+nariz*.5)*smoothstep(.03,.35,lum)*(1.+uFrio));
  float olheira=exp(-dot((vec2(q.x,abs(q.y-.5))-vec2(.585,.052))*vec2(26.,34.),(vec2(q.x,abs(q.y-.5))-vec2(.585,.052))*vec2(26.,34.))); cor*=mix(vec3(1.),vec3(.80,.70,.74),olheira*uCansado);
  vec3 lab=mix(cor*mix(vec3(.88,.71,.68),vec3(.93,.62,.62),uFem),uLabio.rgb,uLabio.w); cor=mix(cor,lab,mk.b); gRug=mix(gRug,.36,mk.b);
  // couro cabeludo e sombra da barba: pelo rente
  float fio=smoothstep(.62,.30,po.b)*.75+.25, fc=mk.r*uCouro, fb=mk.g*uBarbaS; vec3 hc=(vFxP-uCab.xyz)/uCab.w; float calv=uCalvo<.5?0.:uCalvo<1.5?(1.-smoothstep(.045,.052,length(hc.xz+vec2(0.,.018))))*smoothstep(.02,.035,hc.y):smoothstep(.026,.040,hc.y-.012*clamp(-hc.z*10.,-1.,1.)); fc*=1.-calv*.93; float gz=clamp(1.-po.b*1.15,0.,1.)*.75+bx*.25; float kc=smoothstep(.12,.62,fc*(.72+.9*(1.-po.b)))*mix(.80,1.,uCouro), kb=smoothstep(.10,.95,fb*(.45+1.5*(1.-po.b)));
  cor=mix(cor,uCouroCor*(.38+.45*po.b)+cor*.05,kc*.96); cor=mix(cor,mix(uCouroCor*1.2,cor*vec3(.62,.66,.72),.35),kb*.85); gRug=mix(gRug,.68,max(kc,kb*.6));
  if(uMarcaK.x+uMarcaK.y+uMarcaK.z>.001){ vec4 mc=texture2D(tMarca,vMapUv); float des=smoothstep(.15,.55,po.b*.6+bx*.6); 
   cor=mix(cor,cor*vec3(1.10,.82,.80)+.03,mc.r*uMarcaK.x); gRug=mix(gRug,.34,mc.r*uMarcaK.x); gN2.xy+=vec2(dFdx(mc.r),dFdy(mc.r))*-2.2*uMarcaK.x;
   cor=mix(cor,uMarcaCor,mc.g*uMarcaK.y*(.35+.6*des)); gRug=mix(gRug,.7,mc.g*uMarcaK.y*.7); cor=mix(cor,mix(uMarcaCor*.6,cor*.35,.35),mc.b*uMarcaK.z*.82); }
  #else
  vec2 q=vMapUv; gRug+=.07; gSpec=.9; { float n1=fxN(vFxP*210.),n2=fxN(vFxP*74.),n3=fxN(vFxP*27.); cor*=1.-vec3(.030,.055,.060)*((n1-.5)*1.1+(n2-.5)*1.3)*mix(1.2,.8,uFem); cor*=1.+vec3(.03,-.07,-.06)*(n3-.5)*1.4; } vec3 ms=texture2D(tMusc,q).xyz; float km=uMusc*(1.-smoothstep(uCab.y-.27*uCab.w,uCab.y-.20*uCab.w,vFxP.y)); gN2.xy+=(ms.xy*2.-1.)*km*2.4; float cv=(ms.b*2.-1.)*km; cor*=mix(vec3(1.),vec3(.88,.76,.71),saturate(-cv*.9)); cor*=1.+max(cv,0.)*.16; ao*=1.-saturate(-cv)*.55; gRug-=max(cv,0.)*.06;
  #endif
  // sujeira, sangue e suor
  float su=uSujo*smoothstep(.95-.75*uSujo,1.15,bx+.35*(1.-ao)+.25*gr.b); cor=mix(cor,vec3(.085,.060,.042),su*.72); gRug=mix(gRug,.85,su*.7);
  float sg=0.; if(uSangue>.001){ float sn=fxN(vFxP*vec3(34.,15.,34.))*.62+fxN(vFxP*vec3(120.,60.,120.))*.26+fxN(vFxP*310.)*.12, lm=.80-.26*uSangue; sg=smoothstep(lm,lm+.035,sn); } cor=mix(cor,vec3(.085,.005,.004)*(.55+.9*bx),sg*.93); gRug=mix(gRug,.22,sg*.8);
  float go=smoothstep(.70,.95,texture2D(tPoros,pu*.42).b)*uSuor; gRug=mix(gRug,.24,uSuor*.55); gRug=mix(gRug,.10,go*.6); gN2.xy+=(texture2D(tPoros,pu*.42).rg*2.-1.)*go*.8;
  gN2.xy+=(po.rg*2.-1.)*mix(.55,1.,uIdade); cor*=mix(vec3(1.),vec3(.80,.84,.90),uMolhadoK());
 }
 #ifdef ROSTO
 else if(gTp<1.5){ // olho: uv = direção local (x,y)/raio
  vec2 e=vMapUv; vec3 Z=normalize(vOZ),X=normalize(vOX),Y=cross(Z,X),V=normalize(vViewPosition); vec3 ve=vec3(dot(V,X),dot(V,Y),max(dot(V,Z),.25)); float r=length(e); const float RI=.405;
  vec3 esc=texture2D(tOlho,vec2((.5+e*.47)*vec2(.5,1.))).rgb; esc=pow(esc,vec3(1.35))*vec3(1.16,1.07,1.01); esc=mix(esc,esc*vec3(1.,.80,.74),smoothstep(.45,.95,abs(e.x))*.7);
  vec2 p=e-ve.xy/ve.z*.105*(1.-smoothstep(0.,RI*1.05,r)); float ri=length(p)/RI, ang=atan(p.y,p.x); vec2 pp=p; float pupR=uPupila; float dp=uFenda>.5?length(p/vec2(.045+.10*(uPupila-.2),.33)):ri/pupR;
  float fb=texture2D(tOlho,vec2(.5+(.5+p/RI*.47)*vec2(.5,1.)) ).r; fb=mix(fb,.55,smoothstep(.30,.24,ri)); vec3 ir=mix(uIris2,uIris1,smoothstep(.95,.35,ri)*(.35+fb)); ir*=.22+1.25*fb*fb*1.5; ir*=mix(1.,.2,smoothstep(.78,1.0,ri)); ir*=.78; ir*=.8+.6*smoothstep(-.6,.8,-p.y/RI); // cáustica embaixo
  ir=mix(vec3(.004),ir,smoothstep(.92,1.10,dp)); ir=mix(ir,vec3(.42,.45,.47)*(.8+.2*fb),uCego);
  float bi=smoothstep(RI*1.06,RI*.95,r); cor=mix(esc,ir,bi); emi=mix(uIris2,uIris1,.5+.5*fb)*uOlhoLuz*bi*smoothstep(.85,1.2,dp)*(.5+fb);
  float somb=1.-.62*smoothstep(.12,.62,e.y+e.x*e.x*.35)-.25*smoothstep(.55,.95,abs(e.x))-.18*smoothstep(-.35,-.7,e.y); cor*=clamp(somb,.12,1.); ao=clamp(somb*1.1,.2,1.); gRug=mix(.13,.07,bi); { vec2 w=e-ve.xy/ve.z*.16-vec2(-.14,.05); gJan=smoothstep(.095,.055,max(abs(w.x)*.9,abs(w.y)))*.9+smoothstep(.05,.02,length(w-vec2(.20,-.24)))*.35; } gBump=0.; gOlho=r<RI*1.1?e/RI*(1.-smoothstep(.85,1.1,r/RI))*.33:vec2(0.);
 } else if(gTp<2.5){ cor=mix(vec3(.55,.45,.31),vec3(.62,.55,.43),vDados.w); cor*=mix(.25,1.,vDados.w)*mix(.16,1.,uDentes); gRug=.16; gSpec=uDentes; gBump=0.; } // dente
 else if(gTp<3.5){ cor=vec3(.33,.075,.065)*mix(.5,1.,vDados.w); gRug=.28; gBump=0.; }
 #endif
 else { // linho cru da roupa de baixo
  vec2 lu=vFxP.xy*620.; float tr=.5+.5*sin(lu.x+sin(vFxP.y*90.)*.6), ur=.5+.5*sin(lu.y+vFxP.z*300.); vec2 fw=fwidth(vFxP.xy)*620.; float kf=1.-smoothstep(.8,2.4,max(fw.x,fw.y)); float t2=mix(.5,tr*ur+(1.-tr)*(1.-ur),kf); float n=fxN(vFxP*vec3(26.,7.,26.)),n2=fxN(vFxP*vec3(9.,9.,9.)); cor=uLinho*(.72+.34*t2)*(.72+.42*n)*mix(vec3(1.),vec3(.72,.64,.52),smoothstep(.45,.9,n2)*(.4+.6*uSujo)); float bar=smoothstep(.5,.53,vDados.w)*(1.-smoothstep(.60,.63,vDados.w)); cor*=1.-.28*smoothstep(.60,.615,vDados.w)*(1.-smoothstep(.62,.64,vDados.w)); cor*=mix(1.,.34,step(.97,vDados.z)); gRug=.92; gBump=0.; gN2.xy=vec2(dFdx(n),dFdy(n))*-6.*(1.-bar);
 }
 #ifdef ROSTO
 if(gTp>1.5&&gTp<3.5)gFino=.0;
 #endif
 diffuseColor.rgb=cor;`.replace('uMolhadoK()', 'uSuor*.35'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRug,.04,1.);')
      .replace('#include <normal_fragment_maps>', `
 vec3 nG=normal; gNorS=nG; 
 if(gTp<.5){ vec3 mn=gN2;
  #ifdef ROSTO
  vec3 a=texture2D(normalMap,vNormalMapUv).xyz*2.-1., v=texture2D(tVelho,vNormalMapUv).xyz*2.-1.; mn.xy+=a.xy*(1.05-.35*uIdade)*uRelevo+v.xy*uIdade*1.05;
  #endif
  float dl=length(fwidth(vMapUv))*${rosto ? '1024.' : '1500.'}; mn.xy*=1./(1.+dl*.13); normal=normalize(tbn*vec3(mn.xy,1.)); }
 else if(gTp>3.5) normal=normalize(normal+(tbn*vec3(gN2.xy,0.)));
 #ifdef ROSTO
 else if(gTp<1.5) normal=normalize(normal+normalize(vOX)*gOlho.x*.6+cross(normalize(vOZ),normalize(vOX))*gOlho.y*.6);
 #endif`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=emi;' + FX_LUZ)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LUZ_PELE)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n gPele=gTp<.5?1.:0.; gFino=vDados.z*gPele*${rosto ? '1.' : '.3'}; if(gTp<.5)material.specularColor=vec3(.030)*gSpec,material.specularF90=.55;`)
      // pele não estoura: joelho suave no brilho, na exposição do quadro (mantém poros e volume sob tocha ou sol forte)
      .replace('#include <opaque_fragment>', `if(gTp<1.5){ float ex=max(uExpo,.05),pk=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))*ex; const float jo=.34; if(pk>jo){ float nk=jo+(pk-jo)/(1.+(pk-jo)/.62); outgoingLight*=nk/pk; outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.,.95,.90),smoothstep(.5,2.,pk)*gPele); } }\n#include <opaque_fragment>`)
      .replace('#include <aomap_fragment>', `float aV=clamp(ao,0.,1.); vec3 aoC=gTp<.5?pow(vec3(aV),vec3(.72,1.05,1.15)):vec3(aV); reflectedLight.indirectDiffuse*=aoC; reflectedLight.directDiffuse*=mix(vec3(1.),aoC,.45); float aS=clamp(pow(aV+dot(geometryNormal,geometryViewDir)*.5,1.6)*aV*1.4,0.,1.); reflectedLight.indirectSpecular*=gTp<.5||gTp>1.5?aS:mix(aV,1.,.4); reflectedLight.directSpecular*=mix(aS,1.,.35); if(gJan>0.)reflectedLight.indirectSpecular+=gJan*(irradiance*.30+reflectedLight.directDiffuse/(diffuseColor.rgb+.03)*.38); { float rz=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.2)*(gTp<.5||gTp>3.5?1.:0.); reflectedLight.indirectDiffuse+=rz*aV*(reflectedLight.indirectDiffuse*1.1+irradiance*vec3(.050,.042,.036)); }`);
  }; return m;
}
/* luz do lugar (tochas, janelas, escuro de dentro) em qualquer material de gente; na pele também a borda de sombra avermelhada */
let ilum = null; import('../mundo/kit.js').then(k => { ilum = k.iluminarLocal; }).catch(() => { });
export function luzLocal(m) {
  if (!m?.isMeshStandardMaterial || m.userData.local) return; if (!ilum && !m.userData.ehPele) return; m.userData.local = 1; if (ilum) { ilum(m); const g = m.onBeforeCompile, k = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { g.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('kAo=1.;', 'kAo=mix(.30,.70,clamp(inverseTransformDirection(normal,viewMatrix).y*.6+.5,0.,1.));'); }; m.customProgramCacheKey = () => k() + 'gente'; } /* gente com volume na sombra, não chapada e pálida */ if (!m.userData.ehPele) return;
  const a = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { a.call(m, s, r); s.fragmentShader = suave(s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin)); };
}
export const CATALOGO_APARENCIA = { ROSTOS, CONTROLES, TONS, OLHOS, CORES_CABELO, CABELOS, BARBAS, SOBRANCELHAS, MARCAS };
/* foto-base conforme sexo, idade e tom */
export function basePele(c) {
  const t = c.pele && TONS[c.pele] ? TONS[c.pele][1] : c.pele || '#c6926f', k = C(t), l = (k.r + k.g + k.b) / 3, f = (c.corpo?.fem ?? 0) > .5, i = c.corpo?.idade ?? .1, R = c.corpo?.raca || {}, e = i < .32 ? 0 : i < .64 ? 1 : 2;
  if (c.base) return c.base; if (l < .13 && (l < .075 || (R.african || 0) > .4)) return f ? ['f_negra', 'f_negra_meia', 'f_negra_velha'][e] : ['m_negro', 'm_negro_meia', 'm_negro_velho'][e];
  if ((R.asian || 0) > .45) return f ? ['f_oriente', 'f_oriente_meia', 'f_oriente_velha'][e] : ['m_oriente', 'm_oriente_meia', 'm_oriente_velho'][e];
  return f ? [(c.nome || c.rosto || '').length % 2 ? 'f_jovem2' : 'f_jovem', 'f_meia', 'f_velha'][e] : ['m_jovem', 'm_meia', 'm_velho'][e];
}
/* cfg -> uniformes. Cores aceitam id do catálogo ou '#hex' */
export async function aplicar(U, c) {
  const cor = (v, T, i, d) => C(v ? (T[v] ? T[v][i] : v) : d); U.uTom.value.copy(cor(c.pele, TONS, 1, '#c6926f')); { const z = U.uTom.value, m = z.r * .35 + z.g * .5 + z.b * .15; const d = .14 * Math.min(1, m / .2); z.r += (m - z.r) * d; z.g += (m - z.g) * d; z.b += (m - z.b) * d; z.multiplyScalar(1 + .28 * Math.max(0, 1 - m / .12) - .20 * Math.min(1, m / .45)); } /* tom da foto é saturado demais sob tocha */ U.uMusc.value = c.relevo ?? Math.max(0, Math.min(1.1, ((c.corpo?.musculo ?? .55) * 1.35 - .15) * (1.25 - (c.corpo?.peso ?? .45) * .9) * ((c.corpo?.fem ?? 0) > .5 ? .5 : 1))); if (!U.tMusc.value) U.tMusc.value = await tex('corpo/pele/normal_musculo.webp'); const l = (U.uTom.value.r + U.uTom.value.g + U.uTom.value.b) / 3; U.uContraste.value = c.contraste ?? (l < .12 ? .92 : 1.0); const id = c.corpo?.idade ?? .1; U.uRelevo.value = c.poros ?? ((c.corpo?.fem ?? 0) > .5 ? .55 : 1); U.uFem.value = (c.corpo?.fem ?? 0) > .5 ? 1 : 0; U.uIdade.value = Math.min(1, Math.max(0, id * 1.25 - .05)) ** 1.55 * (c.rugas ?? 1); U.uCansado.value = c.cansado ?? .2 + id * .4; U.uSujo.value = c.sujeira ?? .12; U.uSuor.value = c.suor ?? 0; U.uSangue.value = c.sangue ?? 0; U.uFrio.value = c.corado ?? .2;
  if (c.labio) { const k = C(c.labio); U.uLabio.value.set(k.r, k.g, k.b, .7); } else U.uLabio.value.w = 0;
  const o = OLHOS[c.olho] || (c.olho?.[0] === '#' ? ['', c.olho, '#' + C(c.olho).multiplyScalar(.4).getHexString()] : OLHOS.castanho); U.uIris1.value.set(o[1]); U.uIris2.value.set(o[2]); U.uOlhoLuz.value = c.olhoLuz ?? o[3] ?? 0; U.uFenda.value = o[4] || 0; U.uCego.value = o[5] || 0; U.uPupila.value = c.pupila ?? .32;
  const cc = CORES_CABELO[c.cabeloCor], a = cc ? C(cc[1]) : C(c.cabeloCor || '#38210f'), b = cc ? C(cc[2]) : a.clone().multiplyScalar(1.7); U.uPelo1.value.copy(a); U.uPelo2.value.copy(b); if (c.mecha) { U.uMecha.value.copy(cor(c.mecha, CORES_CABELO, 2)); U.uMechaK.value = c.mechaK ?? .35; } else U.uMechaK.value = 0; U.uGrisalho.value = c.grisalho ?? Math.max(0, (id - .42) * 1.1); const med = a.clone().lerp(b, .3); U.uCouroCor.value.copy(med).lerp(C('#8d8a86'), U.uGrisalho.value * .5); U.uSobr.value.copy(c.sobrancelhaCor ? cor(c.sobrancelhaCor, CORES_CABELO, 1) : a.clone().lerp(b, .25).multiplyScalar(.85)); U.uBarbaCor.value.copy(c.barbaCor ? cor(c.barbaCor, CORES_CABELO, 2) : b.clone().lerp(a, .4));
  const careca = !c.cabelo || c.cabelo === 'nenhum'; U.uCouro.value = careca ? (c.careca ?? .0) : ({ raspado: .9, viking: .5, moicano: .5 })[c.cabelo] ?? 1; U.uBarbaS.value = c.barbaSombra ?? ({ nenhuma: (c.corpo?.fem ?? 0) > .5 ? 0 : .16, por_fazer: .75, curta: 1.5, cheia: 1.2 }[c.barba || 'nenhuma'] ?? .95); if ((c.corpo?.fem ?? 0) > .5) U.uBarbaS.value *= c.barba && c.barba !== 'nenhuma' ? 1 : 0;
  U.uCalvo.value = { tonsura: 1, calvo_coroa: 2 }[c.cabelo] || 0;
  // marcas: 'id' ou {id,tipo?,cor,k}; até uma por canal
  const M = [].concat(c.marca || []).map(m => typeof m === 'string' ? { id: m } : m).filter(m => m.id && m.id !== 'nenhuma'); U.uMarcaK.value.set(0, 0, 0, 0); if (M.length) { const D = MARCAS[M[0].id], t = D && await tex(`corpo/pele/marca_${D[1]}.webp`); if (t) { U.tMarca.value = t; for (const m of M) { const d = MARCAS[m.id]; if (d) U.uMarcaK.value.setComponent({ r: 0, g: 1, b: 2 }[d[2]], m.k ?? 1); if (m.cor) U.uMarcaCor.value.set(m.cor); else if (d?.[3]) U.uMarcaCor.value.set(d[3]); } } } if (!U.tMarca.value) U.tMarca.value = await tex('corpo/pele/mascara.webp');
}
