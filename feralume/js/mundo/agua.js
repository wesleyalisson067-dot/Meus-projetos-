// Água e lava de Feralume. A profundidade vem do próprio mapa de altura (sem passe extra): transparência por absorção,
// espuma na margem, Fresnel com reflexo do ambiente, ondas de Gerstner no mar, fluxo nos rios, pântano turvo, lava com crosta.
import * as THREE from 'three';
export const NG = 2048, NS = 1024;
// leitura do mapa de altura na placa de vídeo
export const ALT_GLSL = `
uniform highp sampler2D tAlt;uniform vec2 uEsc;
highp vec4 lerA(ivec2 p){p=abs(p);if(p.x>2047)p.x=4094-p.x;p.y=min(p.y,2047);return texelFetch(tAlt,p,0);}
highp float cru(ivec2 p){highp vec4 a=lerA(p);return floor(a.r*255.+.5)+floor(a.g*255.+.5)*256.;}
highp float chaoB(vec2 w){vec2 p=(w+2048.)*.5;ivec2 i=ivec2(floor(p));vec2 f=p-floor(p);return mix(mix(cru(i),cru(i+ivec2(1,0)),f.x),mix(cru(i+ivec2(0,1)),cru(i+ivec2(1,1)),f.x),f.y)*uEsc.x+uEsc.y;}
`;
const TIPO = { rio: 0, pantano: 1 };
export class Agua {
  constructor(t) {
    this.t = t; const q = t.q, D = t.dados; this.malhas = []; this.uCeu = { value: new THREE.Color('#9fb2c4') };
    this.u = { tAlt: t.u.tAlt, uEsc: t.u.uEsc, tRui: t.u.tRui, tSol: t.u.tSol, uTempo: { value: 0 }, uCeu: this.uCeu, uChuva: t.u.uChuva, uVento: { value: 1 } }; this.D = D;
    this.mar = new THREE.Mesh(this._anel(q.agua === 'simples' ? [48, 34] : [96, 76]), this._mat('MAR', q)); this.mar.name = 'mar'; this.mar.renderOrder = 2; this.mar.frustumCulled = false;
    this.doce = new THREE.Mesh(this._doce(D), this._mat('DOCE', q)); this.doce.name = 'rios'; this.doce.renderOrder = 1; this.lava = new THREE.Mesh(this._lava(D), this._matLava()); this.lava.name = 'lava'; this.malhas.push(this.mar, this.doce, this.lava); for (const m of this.malhas) { m.receiveShadow = m !== this.lava; m.matrixAutoUpdate = m === this.mar; }
  }
  _anel([a, r]) { // disco com anéis cada vez mais largos, segue a câmera
    const p = [0, 0, 0], ix = []; for (let j = 1; j <= r; j++) { const R = 1.1 * j + 7200 * Math.pow(j / r, 6.5); for (let i = 0; i < a; i++) { const t = (i + (j & 1) * .5) / a * 6.28318; p.push(Math.cos(t) * R, 0, Math.sin(t) * R); } }
    for (let i = 0; i < a; i++) ix.push(0, 1 + (i + 1) % a, 1 + i); for (let j = 1; j < r; j++) for (let i = 0; i < a; i++) { const A = 1 + (j - 1) * a + i, B = 1 + (j - 1) * a + (i + 1) % a, C = A + a, E = B + a; j & 1 ? ix.push(A, B, C, B, E, C) : ix.push(A, B, E, A, E, C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
  }
  _fita(R, borda, P, F, ix, tipo) { // fita ao longo do rio; aFl = direção x,z, queda, tipo
    const n = R.x.length, C = [-1, -.45, .45, 1]; let ant = -1;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = R.x[b] - R.x[a], dz = R.z[b] - R.z[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const qd = Math.min(1, Math.max(0, (R.y[a] - R.y[b]) / l) * 7), w = R.w[i] + borda;
      if (R.pula?.[i] && R.pula[a] && R.pula[b]) { ant = -1; continue; } const o = P.length / 3; for (const c of C) { P.push(R.x[i] - dz * w * c, R.y[i], R.z[i] + dx * w * c); F.push(dx, dz, qd, tipo); }
      if (ant >= 0) for (let k = 0; k < 3; k++) { const A = ant + k, B = A + 1, E = o + k, G = E + 1; ix.push(A, B, E, B, G, E); } ant = o;
    }
  }
  _geo(P, F, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFl', new THREE.Float32BufferAttribute(F, 4)); const p = g.attributes.position.array; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; if ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } g.setIndex(ix); g.computeBoundingSphere(); return g; }
  _doce(D) {
    const P = [], F = [], ix = [], T = this.t; for (const r of D.rios) this._fita(r, 7, P, F, ix, TIPO.rio); const v = Math.round((D.pantano + 5) / .01);
    for (let j = 0; j < NS - 2; j += 2) { let ini = -1; for (let i = 0; i <= NS - 2; i += 2) { let tem = false; for (let b = 0; b < 3 && !tem; b++) for (let a = 0; a < 3; a++) { const k = (j + b) * NS + i + a; if (Math.abs(T.QN[k] - v) < 2) { tem = true; break; } } if (tem && ini < 0) ini = i; if (ini >= 0 && (!tem || i - ini >= 24)) { const x0 = ini * 4 - 2048, x1 = i * 4 - 2048, z0 = j * 4 - 2048, o = P.length / 3; P.push(x0, D.pantano, z0, x1, D.pantano, z0, x0, D.pantano, z0 + 8, x1, D.pantano, z0 + 8); for (let k = 0; k < 4; k++) F.push(.25, .97, 0, TIPO.pantano); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); ini = tem ? i : -1; } } }
    return this._geo(P, F, ix);
  }
  _lava(D) { const P = [], F = [], ix = []; for (const r of D.lavas) this._fita(r, 5, P, F, ix, 0); const l = D.lago, o = P.length / 3, n = 40; P.push(l.x, l.y + .03, l.z); F.push(0, 1, 0, 1); for (let i = 0; i < n; i++) { const a = i / n * 6.28318; P.push(l.x + Math.cos(a) * l.r, l.y + .03, l.z + Math.sin(a) * l.r * .82); F.push(.1, .99, 0, 1); ix.push(o, o + 1 + i, o + 1 + (i + 1) % n); } return this._geo(P, F, ix); }
  corrente(x, z, out = { x: 0, z: 0, f: 0 }) { out.x = out.z = out.f = 0; let m = 900; for (const r of this.D.rios) for (let i = 1; i < r.x.length; i++) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < m) { m = d; const l = Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]) || 1; out.x = (r.x[i] - r.x[i - 1]) / l; out.z = (r.z[i] - r.z[i - 1]) / l; out.f = Math.max(0, 1 - Math.sqrt(d) / (r.w[i] + 2)) * (.8 + 14 * Math.max(0, r.y[i - 1] - r.y[i]) / l); } } return out; }
  onda(x, z, t = this.u.uTempo.value) { let y = 0; for (const [dx, dz, L, a] of ONDAS) { const k = 6.28318 / L; y += a * Math.sin(k * (dx * x + dz * z) - Math.sqrt(9.8 * k) * t); } return y * this.u.uVento.value; } // altura da onda do mar em água funda
  _mat(tipo, q) {
    const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .06, metalness: 0, transparent: true, depthWrite: false }); m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; const simples = q.agua === 'simples', cheia = q.agua === 'completa';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); const def = `#define ${tipo}\n${simples ? '#define SIMPLES\n' : ''}${cheia ? '#define CHEIA\n' : ''}`;
      s.vertexShader = def + VERT + s.vertexShader.replace('#include <beginnormal_vertex>', VERT_ONDA).replace('#include <begin_vertex>', 'vec3 transformed=pA;');
      s.fragmentShader = def + FRAG_COM + s.fragmentShader.replace('#include <map_fragment>', FRAG).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=gSol;'))
        .replace('#include <opaque_fragment>', `float fr=.02+.98*pow(1.-clamp(dot(gN,gV),0.,1.),5.);fr*=1.-gE*.9;
#ifndef USE_ENVMAP
outgoingLight+=uCeu*fr;
#endif
gl_FragColor=vec4(outgoingLight,clamp(max(gA,fr*.97),0.,1.));`)
        .replace('#include <tonemapping_fragment>', 'float aP=max(gl_FragColor.a,.02);gl_FragColor.rgb/=aP;\n#include <tonemapping_fragment>').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb*=aP;');
    }; m.customProgramCacheKey = () => 'agua' + tipo + q.agua; return m;
  }
  _matLava() { const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .85 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = '#define DOCE\n' + VERT + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pA=position;vP=pA;vF=aFl;vNo=vec3(0,1,0);vec3 objectNormal=vNo;').replace('#include <begin_vertex>', 'vec3 transformed=pA;'); s.fragmentShader = FRAG_COM + s.fragmentShader.replace('#include <map_fragment>', FRAG_LAVA).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gL;'); }; m.customProgramCacheKey = () => 'lava'; return m; }
  atualizar(dt, camera) { this.u.uTempo.value += dt; const e = camera.matrixWorld.elements; this.mar.position.set(Math.round(e[12] / 4) * 4, 0, Math.round(e[14] / 4) * 4); this.mar.visible = e[14] > -900 || e[13] > 60; }
}
// direção, comprimento e amplitude (iguais no sombreador)
export const ONDAS = [[.17, -.985, 46, .42], [-.38, -.925, 27, .24], [.62, -.785, 15.5, .13], [-.75, -.66, 8.7, .07]];
const VERT = `precision highp float;uniform float uTempo,uVento;varying vec3 vP,vNo;varying vec4 vF;
#ifdef DOCE
attribute vec4 aFl;
#endif
` + ALT_GLSL;
const VERT_ONDA = `
#ifdef MAR
vec3 pA=(modelMatrix*vec4(position,1.)).xyz;vec3 oN=vec3(0);float pr=-chaoB(pA.xz);float raz=smoothstep(.2,9.,pr)*uVento;vec2 b0=pA.xz;float dl=1.-smoothstep(200.,900.,length(position.xz));
const vec4 O[4]=vec4[4](${ONDAS.map(o => `vec4(${o.map(v => v.toFixed(3))})`)});float cr=0.;
for(int i=0;i<4;i++){float k=6.28318/O[i].z,a=O[i].w*raz*dl,f=k*dot(O[i].xy,b0)-sqrt(9.8*k)*uTempo;float c=cos(f),s=sin(f);pA.xz+=O[i].xy*a*c*.8;pA.y+=a*s;oN+=vec3(-O[i].x*k*a*c,-k*a*s*.8,-O[i].y*k*a*c);cr+=s*O[i].w;}
// arrebentação: ondas compridas viram para a praia e sobem
float ar=smoothstep(7.,2.2,pr)*smoothstep(-.6,1.4,pr)*dl*uVento;float fa=pr*1.05+uTempo*.85+sin(b0.x*.031)*1.7+sin(b0.x*.0117+2.)*2.;float cr2=pow(.5+.5*sin(fa),4.);pA.y+=ar*cr2*.55+(sin(uTempo*.42)*.10-.02)*smoothstep(6.,0.,pr);
vF=vec4(cr,ar*cr2,pr,1.);vec3 objectNormal=normalize(vec3(oN.x,1.+oN.y,oN.z));vN0=objectNormal;vP=pA;pA-=modelMatrix[3].xyz;
#else
vec3 pA=position;vF=aFl;vP=pA;vec3 objectNormal=vec3(0,1,0);vN0=objectNormal;
#endif
`.replaceAll('vN0', 'vNo');
const FRAG_COM = `precision highp float;uniform sampler2D tRui,tSol;uniform float uTempo,uChuva,uVento;uniform vec3 uCeu;varying vec3 vP;varying vec4 vF;varying vec3 vNo;` + ALT_GLSL + `
vec3 gN,gV,gL;float gR,gA,gSol,gE;
float chaoF(vec2 w){return chaoB(w);}
vec2 on(vec2 p,float s,vec2 v){vec4 a=texture2D(tRui,p/s+v*uTempo/s);return a.rg-.5;}
`;
const FRAG = `
gV=normalize(cameraPosition-vP);float dist=distance(cameraPosition,vP);float nv=vP.y;float prof=nv-chaoF(vP.xz);if(prof<-.6)discard;float esp;vec3 cAg;vec2 nn;float k;float esF=0.;
#ifdef MAR
vec2 P=vP.xz;nn=on(P,19.,vec2(.5,-1.1))*.9+on(P.yx,31.,vec2(-1.3,.6))*.9+on(P,7.3,vec2(-.4,-.8))*.75;
#ifdef CHEIA
nn+=on(P.yx,2.9,vec2(.35,.3))*.5*(1.-smoothstep(20.,70.,dist));
#endif
float gr=texture2D(tRui,P/420.+uTempo*.0012).b;nn*=mix(.6,1.35,gr)*uVento;nn*=1.-smoothstep(150.,2600.,dist)*.6;
gN=normalize(vNo+vec3(nn.x,0.,nn.y)*.62);k=.17;cAg=mix(vec3(.030,.135,.125),vec3(.006,.030,.043),smoothstep(1.,14.,prof));
float e1=texture2D(tRui,P/6.1+vec2(uTempo*.02,-uTempo*.035)).a,e2=texture2D(tRui,P.yx/2.3-uTempo*.03).b;float ren=smoothstep(.36,.62,e1*.55+e2*.45);
float ln=smoothstep(.75,.0,prof+(e1-.5)*.7+sin(uTempo*.42)*.12);esF=ln*(.35+.65*ren)+smoothstep(.45,.95,vF.y)*(.45+.8*ren)*.95+smoothstep(.12,.5,vF.y)*ren*.45;esF+=smoothstep(.56,.80,vF.x+(e1-.5)*.35)*ren*.35*(1.-smoothstep(60.,300.,dist));gR=.055+smoothstep(80.,2500.,dist)*.17;
#else
vec2 dF=vF.xy;float pt=vF.w,vel=mix(.8+vF.z*2.2,.05,pt);float t0=uTempo*vel;vec2 P=vP.xz;float ph=uTempo*.23+texture2D(tRui,P/160.).b*.3;float f1=fract(ph),f2=fract(ph+.5),mx=abs(f1*2.-1.);vec2 d1=dF*vel*(f1-.5)*4.4,d2=dF*vel*(f2-.5)*4.4;
nn=mix(on(P-d1,5.7,vec2(0)),on(P-d2,5.7,vec2(0)),mx)*.9;
#ifndef SIMPLES
nn+=mix(on(P-d1,1.9,vec2(0)),on(P-d2,1.9,vec2(0)),mx)*.55*(1.-smoothstep(25.,90.,dist));
#endif
nn*=mix(.55+vF.z*1.3,.07,pt);nn+=on(P.yx,13.,vec2(.2,.35))*mix(.2,.10,pt)*uVento;gN=normalize(vec3(nn.x,1.,nn.y));
k=mix(.75,1.9,pt);cAg=mix(mix(vec3(.030,.052,.034),vec3(.014,.034,.028),smoothstep(.3,2.2,prof)),vec3(.026,.030,.012),pt);
float e1=mix(texture2D(tRui,(P-d1)/23.7).b,texture2D(tRui,(P-d2)/23.7).b,mx),e2=mix(texture2D(tRui,(P-d1)/6.3).a,texture2D(tRui,(P-d2)/6.3).a,mx);float ren=smoothstep(.44,.66,e1*.6+e2*.4);
esF=(1.-pt)*(smoothstep(.42,1.05,vF.z+(e1-.5)*.6)*ren+smoothstep(.22,.0,prof)*ren*.35);gR=mix(.07,.045,pt)+smoothstep(60.,900.,dist)*.12;
// lentilha-d'água e lodo boiando no pântano
if(pt>.5){float l=smoothstep(.55,.66,texture2D(tRui,P/47.).b*.6+texture2D(tRui,P/9.).a*.4+(texture2D(tRui,P/1.7).b-.5)*.22);float g=texture2D(tRui,P/.9).a;esF=0.;cAg=mix(cAg,mix(vec3(.05,.075,.018),vec3(.12,.145,.035),g),l);gR=mix(gR,.8,l);gN=normalize(mix(gN,vec3(0,1,0),l*.6));gE=l;}
#endif
if(uChuva>.02&&dist<60.){vec2 c=vP.xz*2.2,ce=floor(c);vec2 h=fract(sin(vec2(dot(ce,vec2(127.1,311.7)),dot(ce,vec2(269.5,183.3))))*43758.5);vec2 d=fract(c)-.5-(h-.5)*.5;float a=fract(uTempo*1.3+h.x),r=length(d),o=sin((r-a*.5)*45.)*smoothstep(.09,0.,abs(r-a*.5))*(1.-a);gN=normalize(gN+vec3(d.x,0,d.y)*o*2.2*uChuva);}
float pv=max(prof,0.)/max(.24,gV.y+.12);gA=1.-exp(-pv*k*1.35);gA=max(gA,gE*smoothstep(.0,.08,prof));esF=clamp(esF,0.,1.)*smoothstep(-.6,-.05,prof);gA=max(gA,esF*.93);gA*=smoothstep(-.35,.03,prof);
diffuseColor.rgb=mix(cAg*gA/max(gA,.001),vec3(.80,.83,.84),esF)*gA;gR=mix(gR,.75,esF);gE=max(gE,max(esF,smoothstep(.02,-.3,prof)));
#ifdef MAR
float tr=pow(clamp(dot(gV,vec3(0,1,0)),0.,1.),.5);diffuseColor.rgb*=1.15-.3*tr;
#endif
{vec2 uS=(vP.xz+2048.)/4096.;gSol=(uS.x<0.||uS.x>1.||uS.y>1.||uS.y<0.)?1.:texture2D(tSol,uS+.5/512.).r;}`;
const FRAG_LAVA = `
gV=normalize(cameraPosition-vP);vec2 dF=vF.xy;float lg=vF.w,vel=mix(.55+vF.z*.9,.12,lg);vec2 P=vP.xz+(texture2D(tRui,vP.xz/60.).ba-.5)*9.;float ph=uTempo*.09+texture2D(tRui,P/140.).b;float f1=fract(ph),f2=fract(ph+.5),mx=abs(f1*2.-1.);vec2 d1=dF*vel*(f1-.5)*11.,d2=dF*vel*(f2-.5)*11.;
vec4 a=mix(texture2D(tRui,(P-d1)/88.),texture2D(tRui,(P-d2)/88.),mx),b=mix(texture2D(tRui,(P-d1)/21.),texture2D(tRui,(P-d2)/21.),mx);float prof=vP.y-chaoF(vP.xz);
float v=a.a*.74+b.b*.26;float fe=1.-smoothstep(.0,.05,abs(v-.5));fe=max(fe,(1.-smoothstep(0.,.045,abs(b.a-.5)))*.42*smoothstep(.62,.5,a.b));float ab=smoothstep(.62,.80,a.b*.7+b.a*.3+vF.z*.12);float cal=clamp(max(fe*fe,ab),0.,1.);float bd=smoothstep(.1,1.1,prof);cal*=.25+.75*bd;cal*=.88+.12*sin(uTempo*1.7+P.x*.3);
float placa=smoothstep(.06,.2,abs(v-.5));diffuseColor.rgb=mix(vec3(.03,.024,.022),vec3(.055,.048,.045),b.b)*(1.-cal);gN=normalize(vec3((b.r-.5)*1.5+(a.r-.5),1.,(b.g-.5)*1.5+(a.g-.5)));gR=mix(.8,.95,placa);
vec3 fog=mix(vec3(.55,.018,.0),vec3(3.2,.42,.02),smoothstep(.1,.55,cal));fog=mix(fog,vec3(7.5,2.6,.42),smoothstep(.55,1.,cal));gL=fog*smoothstep(.02,.3,cal)+vec3(.05,.004,.0)*(1.-placa*.6);`;
