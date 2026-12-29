// Nuvens volumétricas pintadas aos poucos num mapa do céu (azimute x elevação) e misturadas entre duas fotos: volume de verdade a custo de celular.
import * as THREE from 'three';
import { U, GLSL_CEU } from './clima_nucleo.js';
const TAM = { baixa: [1024, 256, 40, 16], media: [1536, 384, 48, 26], alta: [2048, 512, 48, 40] }; // largura, altura, ladrilhos (quadros por foto), passos
async function ruido3d(url) {
  const b = await (await fetch(url)).blob(), im = await createImageBitmap(b), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const s = x.getImageData(0, 0, c.width, c.height).data, N = 128, d = new Uint8Array(N * N * N); for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) { let o = (((k >> 4) * N + j) * c.width + (k & 15) * N) * 4, p = (k * N + j) * N; for (let i = 0; i < N; i++, o += 4) d[p++] = s[o]; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export class Nuvens {
  constructor(renderer, q) {
    this.r = renderer; [this.w, this.h, this.n, this.passos] = (q.ultra ? [3072, 768, 64, 56] : TAM[q.nivel]) || TAM.media;
    this.rt = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false }); t.scissorTest = true; return t; });
    this.a = 0; this.b = 0; this.c = 1; this.i = 0; this.mis = 1; this.desl = new THREE.Vector3(); this.sem = 0;
    const V = () => new THREE.Vector3();
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, glslVersion: THREE.GLSL3, defines: { PASSOS: this.passos },
      uniforms: { ...U, tN: { value: null }, uL: { value: V() }, uLc: { value: V() }, uAt: { value: V() }, uAb: { value: V() }, uV: { value: V() }, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4() }, uSem: { value: 0 } },
      vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`precision highp sampler3D; in vec2 vUv; out vec4 sai; uniform sampler3D tN; uniform vec3 uL,uLc,uAt,uAb,uV; uniform vec4 uP,uQ; uniform float uSem; // uP: cobertura, extinção, base, espessura; uQ: cirros, alcance, tamanho, erosão
${GLSL_CEU.replaceAll('texture2D', 'texture')}
const float R=6360000.;
float topo(float mu,float h){ float r=R+150.,q=R+h; return -r*mu+sqrt(r*r*(mu*mu-1.)+q*q); }
float hg(float c,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
float cobre(vec2 x){ float w=textureLod(tN,vec3(x/26000.,.37),0.).r*.65+textureLod(tN,vec3(x/9000.,.71),0.).r*.35; return clamp(uP.x+(w-.38)*1.5*(1.-abs(uP.x*2.-1.)*.75),0.,1.); }
float dens(vec3 p,float alt,float lod){ float h=(alt-uP.z)/uP.w; if(h<=0.||h>=1.) return 0.; vec3 q=p+uV; q.xz+=uV.xz*.15*h; float c=cobre(q.xz); if(c<.02) return 0.;
 float perf=smoothstep(0.,.07+.1*c,h)*smoothstep(1.,.28+.4*c,h); float n=textureLod(tN,q/uQ.z,lod).r; n=mix(n,1.,c*c*c*.6);
 float d=clamp((n*perf-(1.-c))/max(c,.05),0.,1.); if(d<=0.) return 0.;
 if(lod<1.){ float e=textureLod(tN,q.zxy/(uQ.z*.21)+.3,0.).r*.65+textureLod(tN,q.yzx/(uQ.z*.063),0.).r*.35; e=mix(e,1.-e,clamp(h*2.5,0.,1.)); d=clamp((d-e*uQ.w)/(1.-e*uQ.w),0.,1.); }
 return d*(.35+.65*smoothstep(0.,.55,h)); }
void main(){ float az=(vUv.x-.5)*6.2831853,el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(cos(el)*cos(az),max(sin(el),.0005),cos(el)*sin(az)); float cL=dot(d,uL); vec3 S=vec3(0.); float T=1.;
 vec3 ceu=ferCeu(d); float ta=topo(d.y,uP.z),tb=min(topo(d.y,uP.z+uP.w),ta+14000.);
 if(uP.x>.01&&ta<uQ.y){ float dt=(tb-ta)/float(PASSOS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSem*5.588,vec2(.06711056,.00583715)))),tm=0.,tw=0.; vec3 o=vec3(0.,R+150.,0.);
  float f1=hg(cL,.82)*.55+hg(cL,-.12)*.45,f2=hg(cL,.5)*.55+hg(cL,-.06)*.45,f3=.0795775;
  float t=ta+j*dt; bool fino=false; float vaz=0.;
  for(int i=0;i<PASSOS*2;i++){ if(t>tb||T<.012) break; vec3 p=o+d*t; float alt=length(p)-R; vec3 pp=vec3(p.x,alt,p.z); float s=dens(pp,alt,0.)*uP.y;
   if(!fino){ if(s>1e-5){ fino=true; vaz=0.; t-=dt*(.98); t=max(t,ta); t+=dt*.2*j; } else t+=dt; continue; }
   float df=dt*.2; if(s<1e-5){ vaz+=1.; if(vaz>6.) fino=false; t+=df; continue; } vaz=0.; df*=1.+2.*(1.-T);
   float od=0.,ls=uP.w*.03; vec3 l=pp; for(int k=0;k<5;k++){ l+=uL*ls; od+=dens(l,l.y,k<2?0.:1.)*ls; ls*=1.8; } od*=uP.y;
   float h=clamp((alt-uP.z)/uP.w,0.,1.); float luz=f1*exp(-od)*1.5+f2*1.5*exp(-od*.3)+f3*1.75*exp(-od*.075); luz*=mix(1.,1.-exp(-s*70.),.5*clamp(.7-cL,0.,1.));
   vec3 E=uLc*luz+mix(uAb,uAt,h*h*.8+.2)*(.5+.6*h); float ab=exp(-s*df); S+=T*(1.-ab)*E; tw+=T*(1.-ab); tm+=T*(1.-ab)*t; T*=ab; t+=df; }
  if(T<.012) T=0.;
  if(tw>0.){ float a=exp(-pow(tm/tw/(uQ.y*.62),1.35)*1.6); S=mix(ceu*tw,S,a); }
  float bo=smoothstep(uQ.y,uQ.y*.7,ta); S*=bo; T=mix(1.,T,bo); }
 if(uQ.x>.01&&T>.02){ float t=topo(d.y,8500.); vec2 x=(d*t).xz+uV.xz*1.6; float w=textureLod(tN,vec3(x/60000.,.2),0.).r; x+=vec2(w*7000.,-w*3000.); float n=textureLod(tN,vec3(x.x/52000.,x.y/13000.,.5),0.).r*.6+textureLod(tN,vec3(x.x/15000.,x.y/4200.,.8),0.).r*.28+textureLod(tN,vec3(x.x/4100.,x.y/1500.,.1),0.).r*.12;
  float a=smoothstep(.42,.85,n*(.55+.9*w))*uQ.x*exp(-t/90000.); a*=.75; vec3 E=uLc*(hg(cL,.75)*.8+.05)+uAt*.75; S+=T*a*E; T*=1.-a; }
 sai=vec4(min(S,vec3(200.)),T); }` });
    this.cena = new THREE.Scene(); this.cena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)); this.cena.children[0].frustumCulled = false; this.cam = new THREE.Camera(); this.pronta = false;
  }
  async carregar(url) { this.mat.uniforms.tN.value = await ruido3d(url); this.pronta = true; }
  _ladrilho(rt, i, n) { const w = Math.ceil(this.w / n), r = this.r, a = r.getRenderTarget(), c = r.autoClear; rt.scissor.set(i * w, 0, Math.min(w, this.w - i * w), this.h); if (i * w >= this.w) return; r.autoClear = false; r.setRenderTarget(rt); r.render(this.cena, this.cam); r.setRenderTarget(a); r.autoClear = c; }
  // forcar: foto inteira na hora (troca de hora, início)
  atualizar(dt, forcar) {
    if (!this.pronta) return;
    this.mat.uniforms.uV.value.copy(this.desl); // muda por ladrilho: a emenda anda junto com o vento e não aparece
    if (forcar) { this.mat.uniforms.uSem.value = 0; this._ladrilho(this.rt[this.c], 0, 1); const t = this.b; this.b = this.c; this.a = this.b; this.c = t === this.b ? (this.b + 1) % 3 : t; this.mis = 1; this.i = 0; return; }
    if (this.i === 0) { this.mat.uniforms.uSem.value = this.sem = (this.sem + 1) % 8; this._v ||= new THREE.Vector3(); this._v.copy(this.desl); }
    this.mat.uniforms.uV.value.copy(this._v); this._ladrilho(this.rt[this.c], this.i++, this.n); this.mis = this.i / this.n;
    if (this.i >= this.n) { const v = [0, 1, 2].find(k => k !== this.b && k !== this.c); this.a = this.b; this.b = this.c; this.c = v; this.i = 0; this.mis = 0; }
  }
  get texA() { return this.rt[this.a].texture; } get texB() { return this.rt[this.b].texture; }
}
