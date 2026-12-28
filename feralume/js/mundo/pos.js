// Pós-processamento. completa: HDR + AO + brilho + raios de sol + foco + exposição do olho + FXAA. leve: um passe só. sem pós: tom direto no material.
import * as THREE from 'three';
import { U, GLSL_TOM } from './clima_nucleo.js';
export { configurarRenderer } from './ceu.js';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', HF = THREE.HalfFloatType, LN = THREE.LinearFilter, { Vector2, Vector3 } = THREE;
// camadas de destaque do olho de fera
export const CAMADA = { inimigo: 10, aliado: 11, objeto: 12 }, COR = { inimigo: new THREE.Color(1, .16, .07), aliado: new THREE.Color(.2, .75, 1), objeto: new THREE.Color(1, .74, .2) };
/** marca um objeto (e filhos) para brilhar no olho de fera; tipo null tira */
export function marcar(obj, tipo) { obj.traverse(o => { for (const k in CAMADA) o.layers.disable(CAMADA[k]); if (tipo) o.layers.enable(CAMADA[tipo]); }); }
const PROF = `uniform sampler2D tP; uniform vec2 uNF; float prof(vec2 u){ float z=texture2D(tP,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }`;
const COMP = /* glsl */`varying vec2 vUv; uniform sampler2D tC,tB,tAO,tR,tM,tE; uniform vec2 uTx; uniform float uExpo,uBri,uFoco,uAb,uRa,uMs,uT; uniform vec2 uS; ${PROF} ${GLSL_TOM}
vec3 foca(vec2 u,vec3 c){
#ifdef FOCO
 float d=prof(u),k=clamp(abs(d-uFoco)/max(d,.05)*uAb,0.,1.); if(k<.04) return c; vec3 s=c; float w=1.; float r=k*9.; for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.,a=float(i)*2.39996; vec2 q=u+vec2(cos(a),sin(a))*sqrt(f)*r*uTx*1.6; float e=prof(q),m=clamp(abs(e-uFoco)/max(e,.05)*uAb,0.,1.); m=e<d-.3?m:1.; vec3 x=textureLod(tC,q,k*2.6).rgb; x=min(x,vec3(30.)); s+=x*m; w+=m; } return s/w;
#else
 return c;
#endif
}
void main(){ vec2 u=vUv; vec3 c=texture2D(tC,u).rgb;
#ifdef LEVE
 { vec3 a=texture2D(tC,u+uTx*vec2(-.5,-.5)).rgb,b=texture2D(tC,u+uTx*vec2(.5,-.5)).rgb,d=texture2D(tC,u+uTx*vec2(-.5,.5)).rgb,e=texture2D(tC,u+uTx*vec2(.5,.5)).rgb; const vec3 L=vec3(.3,.59,.11); float la=dot(a,L),lb=dot(b,L),ld=dot(d,L),le=dot(e,L),lm=dot(c,L); la/=la+1./uExpo;lb/=lb+1./uExpo;ld/=ld+1./uExpo;le/=le+1./uExpo;lm/=lm+1./uExpo;
  float mi=min(lm,min(min(la,lb),min(ld,le))),ma=max(lm,max(max(la,lb),max(ld,le))); if(ma-mi>max(.03,ma*.12)){ vec2 g=vec2(-((la+lb)-(ld+le)),(la+ld)-(lb+le)); float r=1./(min(abs(g.x),abs(g.y))+max((la+lb+ld+le)*.03125,.0078)); g=clamp(g*r,-8.,8.)*uTx; vec3 A=.5*(texture2D(tC,u-g*.1667).rgb+texture2D(tC,u+g*.1667).rgb),B=A*.5+.25*(texture2D(tC,u-g*.5).rgb+texture2D(tC,u+g*.5).rgb); float l=dot(B,L); l/=l+1./uExpo; c=(l<mi||l>ma)?A:B; } }
 c=foca(u,c);
 vec3 bl=vec3(0.); for(int k=0;k<4;k++){ float l=3.+float(k); vec2 o=uTx*exp2(l)*.5; bl+=(min(textureLod(tC,u+o*vec2(1.,.4),l).rgb,vec3(20.))+min(textureLod(tC,u+o*vec2(-.4,1.),l).rgb,vec3(20.))+min(textureLod(tC,u+o*vec2(-1.,-.4),l).rgb,vec3(20.))+min(textureLod(tC,u+o*vec2(.4,-1.),l).rgb,vec3(20.)))*.0625; }
 c=mix(c,bl,uBri);
 if(uRa>0.){ vec2 d=(uS-u)*.55/10.; vec2 v=u+d*ferIGN(gl_FragCoord.xy); vec3 s=vec3(0.); float w=1.; for(int i=0;i<10;i++){ float z=step(.99999,texture2D(tP,v).r)*step(0.,v.x)*step(v.x,1.)*step(0.,v.y)*step(v.y,1.); vec2 k=(v-uS)*vec2(1.6,1.); s+=min(textureLod(tC,v,3.).rgb,vec3(3./uExpo))*z*w*exp(-dot(k,k)*5.); v+=d; w*=.9; } c+=s*.1*uRa; }
 float expo=uExpo;
#else
 c=foca(u,c); float ao=texture2D(tAO,u).r; float l=dot(c,vec3(.2126,.7152,.0722))*uExpo; c*=mix(vec3(1.),mix(vec3(ao),vec3(ao)*vec3(1.05,1.,.96)+vec3(.0),.5),1.-.65*smoothstep(.25,1.2,l));
 c=mix(c,texture2D(tB,u).rgb,uBri); c+=texture2D(tR,u).rgb*uRa; float expo=uExpo*texture2D(tE,vec2(.5)).r;
#endif
 vec3 o=ferTom(c,expo);
 if(uMs>0.){ vec4 m=texture2D(tM,u); vec2 e=uTx*2.2; vec4 s=vec4(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; s+=texture2D(tM,u+vec2(cos(a),sin(a))*e); } s*=.125; float bo=clamp(s.a-m.a,0.,1.); vec3 cor=s.rgb/max(s.a,.01); float on=.75+.25*sin(uT*3.); o=mix(o,cor*(.35+.5*dot(o,vec3(.33)))*1.1,m.a*uMs*.62*on); o+=cor*bo*uMs*1.1; }
 gl_FragColor=vec4(o,1.);
#ifdef LEVE
 #include <colorspace_fragment>
#else
 gl_FragColor=sRGBTransferOETF(gl_FragColor); // vai para um alvo intermediário (o three não converte nele) e o FXAA só copia para a tela
#endif
 { vec2 p=gl_FragCoord.xy+fract(uT*7.13)*vec2(137.,71.); float n=ferIGN(p)+ferIGN(p.yx+31.7)-1.; float l=dot(gl_FragColor.rgb,vec3(.333)); gl_FragColor.rgb+=n*.017*(1.-.6*l)*(.35+l); }
}`;
export class Pos {
  constructor({ renderer, cena, camera, q }) {
    Object.assign(this, { r: renderer, cena, camera, q }); this.modo = q.pos || false; this.olhoFera = 0; this._d = 0; this._ds = 0; this.brilho = .045; this.vinheta = .42; this._foco = 0; this._fa = 0; this.t = 0; this.raiosSol = 1; this.ceu = null;
    this.cQ = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.cQ.add(this.quad); this.camQ = new THREE.Camera(); renderer.info.autoReset = false;
    const w = renderer.getDrawingBufferSize(new Vector2()); this.w = w.x; this.h = w.y; this.tx = new Vector2(); this.nf = new Vector2(); this._v = new Vector3();
  }
  /** vermelho nas bordas; decai sozinho */
  dano(k = 1) { this._d = Math.min(1, Math.max(this._d, k)); }
  /** 0..1 fixo até mudar (morte, memória) */
  dessaturar(k) { this._ds = k; }
  /** distância do foco em metros (diálogo); 0/null desliga. abertura 1..4 */
  foco(dist, abertura = 1.7) { this._foco = dist || 0; if (dist) { this._fd = dist; this._ab = abertura; } }
  tamanho(w, h) { const v = this.r.getDrawingBufferSize(new Vector2()); this.w = v.x; this.h = v.y; this._solta(); }
  _solta() { if (this.alvos) { Object.values(this.alvos).flat().forEach(t => t.dispose?.()); this.alvos = null; } this.mas?.dispose(); this.mas = null; }
  _rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, minFilter: LN, magFilter: LN, depthBuffer: false, ...o }); }
  _m(fs, u, defines) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); }
  _cria(comp) {
    const { w, h } = this, A = this.alvos = { completo: comp }; const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); A.cena = this._rt(w, h, { depthBuffer: true, depthTexture: d, samples: comp ? this.q.amostras || 4 : 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.tx.set(1 / w, 1 / h);
    const base = { tC: { value: A.cena.texture }, tP: { value: d }, uNF: { value: this.nf }, uTx: { value: this.tx } }; this.base = base;
    if (comp) {
      A.ldr = this._rt(w, h, { type: THREE.UnsignedByteType }); A.ao = this._rt(w / 2, h / 2, { type: THREE.UnsignedByteType }); A.ao2 = this._rt(w / 2, h / 2, { type: THREE.UnsignedByteType }); A.ra = this._rt(w / 4, h / 4); A.ra2 = this._rt(w / 4, h / 4); A.ex = [this._rt(1, 1), this._rt(1, 1)];
      A.bd = []; A.bu = []; for (let i = 0, x = w / 2, y = h / 2; i < 6 && y > 6; i++, x /= 2, y /= 2) { A.bd.push(this._rt(x, y)); A.bu.push(this._rt(x, y)); }
    }
    this.mats ||= this._materiais(); const M = this.mats; for (const k in M) for (const n in base) if (M[k].uniforms?.[n] && k !== 'desce' && k !== 'sobe' && k !== 'fxaa' && k !== 'borraAo' && k !== 'raioB') M[k].uniforms[n].value = base[n].value;
  }
  _materiais() {
    const b = () => ({ tC: { value: null }, tP: { value: null }, uNF: { value: this.nf }, uTx: { value: this.tx } }), cu = () => ({ ...b(), ...U, tB: { value: null }, tAO: { value: null }, tR: { value: null }, tM: { value: null }, tE: { value: null }, uExpo: { value: 1 }, uBri: { value: 0 }, uFoco: { value: 0 }, uAb: { value: 0 }, uRa: { value: 0 }, uMs: { value: 0 }, uT: { value: 0 }, uS: { value: new Vector2() } }), c = cu(), l = cu();
    return {
      comp: this._m(COMP, c), compF: this._m(COMP, c, { FOCO: 1 }), leve: this._m(COMP, l, { LEVE: 1 }), leveF: this._m(COMP, l, { LEVE: 1, FOCO: 1 }),
      ao: this._m(/* glsl */`varying vec2 vUv; uniform vec4 uPr; uniform vec2 uTx; ${PROF} float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); } vec3 pos(vec2 u){ float z=prof(u); return vec3((u*2.-1.)*uPr.xy*z,-z); }
void main(){ vec3 p=pos(vUv); if(-p.z>160.){ gl_FragColor=vec4(1.); return; } vec2 e=uTx*1.5; vec3 a=pos(vUv+vec2(e.x,0.))-p,b=p-pos(vUv-vec2(e.x,0.)),c=pos(vUv+vec2(0.,e.y))-p,d=p-pos(vUv-vec2(0.,e.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float R=mix(.55,2.2,smoothstep(6.,60.,-p.z)),r=R/(-p.z*uPr.y)*.5; r=clamp(r,.004,.16); float j=ign(gl_FragCoord.xy),o=0.; for(int i=0;i<11;i++){ float f=(float(i)+j)/11.,t=(float(i)+j*7.)*2.39996; vec2 u=vUv+vec2(cos(t)*uPr.y/uPr.x,sin(t))*r*f; vec3 v=pos(u)-p; float dd=dot(v,v),vn=dot(v,n)-.012-.0022*-p.z; o+=max(0.,vn)*max(0.,1.-dd/(R*R))/(sqrt(dd)+.02); }
 float ao=clamp(1.-o*2.5/11.,0.,1.); gl_FragColor=vec4(mix(ao*ao*.35+ao*.65,1.,smoothstep(90.,160.,-p.z))); }`, { ...b(), uPr: { value: new THREE.Vector4() } }),
      borraAo: this._m(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uD; ${PROF} void main(){ float z=prof(vUv),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+uD*float(i); float k=exp(-float(i*i)*.12)*max(0.,1.-abs(prof(u)-z)/(.03*z+.06)); s+=texture2D(tC,u).r*k; w+=k; } gl_FragColor=vec4(s/max(w,.001)); }`, { ...b(), uD: { value: new Vector2() } }),
      desce: this._m(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uD; uniform float uK; vec3 s(float x,float y){ vec3 c=min(max(texture2D(tC,vUv+vec2(x,y)*uD).rgb,vec3(0.)),vec3(60.)); // max antes: um pixel inválido não vira mancha preta no brilho
 return uK>0.?c/(1.+max(c.r,max(c.g,c.b))*uK):c; } void main(){ vec3 c=s(0.,0.)*.125+(s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125+(s(0.,2.)+s(0.,-2.)+s(-2.,0.)+s(2.,0.))*.0625+(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125; if(uK>0.) c/=max(.02,1.-max(c.r,max(c.g,c.b))*uK); gl_FragColor=vec4(c,1.); }`, { tC: { value: null }, uD: { value: new Vector2() }, uK: { value: 0 } }),
      sobe: this._m(`varying vec2 vUv; uniform sampler2D tC,tB; uniform vec2 uD; uniform float uK; void main(){ vec3 s=texture2D(tC,vUv).rgb*4.; for(int i=0;i<4;i++){ float a=float(i)*1.5708; vec2 d=vec2(cos(a),sin(a)); s+=texture2D(tC,vUv+d*uD).rgb*2.; s+=texture2D(tC,vUv+vec2(d.x-d.y,d.x+d.y)*uD).rgb; } gl_FragColor=vec4(mix(texture2D(tB,vUv).rgb,s/16.,uK),1.); }`, { tC: { value: null }, tB: { value: null }, uD: { value: new Vector2() }, uK: { value: .6 } }),
      raio: this._m(`varying vec2 vUv; uniform sampler2D tC,tP; uniform vec2 uS; uniform float uLim; void main(){ vec2 d=(uS-vUv)*.55/20.; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 u=vUv+d*j; vec3 s=vec3(0.); float w=1.; for(int i=0;i<20;i++){ float z=step(.99999,texture2D(tP,u).r)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); vec2 q=(u-uS)*vec2(1.6,1.); s+=min(textureLod(tC,u,2.).rgb,vec3(uLim))*z*w*exp(-dot(q,q)*5.); u+=d; w*=.95; } gl_FragColor=vec4(s/20.,1.); }`, { ...b(), uS: { value: new Vector2() }, uLim: { value: 20 } }),
      raioB: this._m(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uS; void main(){ vec2 d=(uS-vUv)*.03; vec3 s=vec3(0.); for(int i=0;i<6;i++) s+=texture2D(tC,vUv+d*(float(i)-1.)).rgb; gl_FragColor=vec4(s/6.,1.); }`, { tC: { value: null }, uS: { value: new Vector2() } }),
      exp: this._m(`varying vec2 vUv; uniform sampler2D tC,tB; uniform float uE,uK; void main(){ float s=0.,w=0.; for(int j=0;j<5;j++) for(int i=0;i<7;i++){ vec2 u=(vec2(float(i),float(j))+.5)/vec2(7.,5.); vec2 q=u-vec2(.5,.45); float k=exp(-dot(q,q)*5.); s+=log2(clamp(dot(textureLod(tC,u,5.).rgb,vec3(.2126,.7152,.0722))*uE,.004,8.))*k; w+=k; } float m=s/w,a=exp2(clamp((log2(.2)-m)*.42,-1.15,.8)); float v=texture2D(tB,vec2(.5)).r; if(!(v>.01&&v<100.)) v=a; gl_FragColor=vec4(vec3(mix(v,a,uK)),1.); }`, { ...b(), tB: { value: null }, uE: { value: 1 }, uK: { value: 1 } }),
      fxaa: this._m(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx; float L(vec3 c){ return dot(c,vec3(.3,.59,.11)); } void main(){ vec3 c=texture2D(tC,vUv).rgb,a=texture2D(tC,vUv+uTx*vec2(-1.,-1.)).rgb,b=texture2D(tC,vUv+uTx*vec2(1.,-1.)).rgb,d=texture2D(tC,vUv+uTx*vec2(-1.,1.)).rgb,e=texture2D(tC,vUv+uTx*vec2(1.,1.)).rgb; float la=L(a),lb=L(b),ld=L(d),le=L(e),lm=L(c),mi=min(lm,min(min(la,lb),min(ld,le))),ma=max(lm,max(max(la,lb),max(ld,le))); vec3 o=c;
 if(ma-mi>max(.045,ma*.13)){ vec2 g=vec2(-((la+lb)-(ld+le)),(la+ld)-(lb+le)); float r=1./(min(abs(g.x),abs(g.y))+max((la+lb+ld+le)*.03125,.0078)); g=clamp(g*r,-8.,8.)*uTx; vec3 A=.5*(texture2D(tC,vUv-g*.1667).rgb+texture2D(tC,vUv+g*.1667).rgb),B=A*.5+.25*(texture2D(tC,vUv-g*.5).rgb+texture2D(tC,vUv+g*.5).rgb); float l=L(B); o=(l<mi||l>ma)?A:B; } else o=c+(c-(a+b+d+e)*.25)*.22;
 gl_FragColor=vec4(clamp(o,0.,1.),1.); }`, { tC: { value: null }, uTx: { value: this.tx } }),
      flat: Object.fromEntries(Object.keys(COR).map(k => [k, new THREE.MeshBasicMaterial({ color: COR[k], fog: false, toneMapped: false, depthTest: false, depthWrite: false, transparent: true, opacity: .55 })])),
    };
  }
  _p(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.cQ, this.camQ); }
  _destaques(rt, op) { // desenha só as camadas marcadas, em cor chapada
    const r = this.r, c = this.camera, s = this.cena, M = (this.mats ||= this._materiais()).flat, l = c.layers.mask, bg = s.background, env = s.environment, sh = r.shadowMap.enabled, fog = s.fog; r.shadowMap.autoUpdate = false; s.background = null; r.setRenderTarget(rt); if (rt) { r.setClearColor(0, 0); r.clear(); }
    for (const k in CAMADA) { c.layers.set(CAMADA[k]); M[k].opacity = op; M[k].blending = rt ? THREE.NoBlending : THREE.NormalBlending; s.overrideMaterial = M[k]; r.render(s, c); } s.overrideMaterial = null; c.layers.mask = l; s.background = bg; r.shadowMap.autoUpdate = true;
  }
  render(dt = .016) {
    const { r, cena, camera: c } = this; this.t = (this.t + dt) % 1000; r.info.reset(); this._d *= Math.exp(-dt * 1.7); if (this._d < .004) this._d = 0;
    const g = U.uFerG0.value; g.set(this._ds, this._d, this.olhoFera, this.vinheta); this._fa += ((this._foco ? 1 : 0) - this._fa) * (1 - Math.exp(-dt * 6)); const of = this.olhoFera > .01, fo = this._fa > .02;
    const ac = r.autoClear; let modo = this.modo; if (!modo && fo) modo = 'leve';
    if (!modo) { U.uFerRes.value.set(this.w, this.h, 0, 0); r.setRenderTarget(null); r.render(cena, c); if (of) { r.autoClear = false; this._destaques(null, .5 * this.olhoFera); r.autoClear = ac; } return; }
    const comp = modo === 'completa'; if (!this.alvos || this.alvos.completo !== comp) { this._solta(); this._cria(comp); } const A = this.alvos, M = this.mats, E = r.toneMappingExposure; this.nf.set(c.near, c.far); U.uFerRes.value.set(this.w, this.h, 0, 0);
    r.setRenderTarget(A.cena); r.render(cena, c); r.autoClear = false;
    if (of) { this.mas ||= this._rt(this.w / 2, this.h / 2, { type: THREE.UnsignedByteType }); this._destaques(this.mas, 1); }
    const m = M[(comp ? 'comp' : 'leve') + (fo ? 'F' : '')], u = m.uniforms; u.uExpo.value = E; u.uBri.value = this.brilho; u.uFoco.value = this._fd || 5; u.uAb.value = (this._ab || 1.7) * this._fa; u.uMs.value = of ? this.olhoFera : 0; u.tM.value = this.mas?.texture || null; u.uT.value = this.t;
    const ce = this.ceu || cena.userData.ceu; u.uRa.value = 0; let kr = 0, sx = 0, sy = 0; // sol na tela (raios)
    if (ce && ce.interior < .9 && this.raiosSol) { const v = this._v.copy(ce.dirLuz).multiplyScalar(1000).add(c.position).project(c), fr = c.getWorldDirection(this._v2 ||= new Vector3()).dot(ce.dirLuz); kr = Math.min(1, Math.max(0, (fr - .25) / .4)) * (1 - ce.interior) * this.raiosSol * (ce.usaLua ? .5 : 1); sx = v.x * .5 + .5; sy = v.y * .5 + .5; }
    if (!comp) { u.uRa.value = kr > .01 ? kr * .75 : 0; u.uS.value.set(sx, sy); this._p(m, null); r.autoClear = ac; return; }
    const v = this._v; // AO
    const q = M.ao.uniforms, ty = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1); q.uPr.value.set(ty * c.aspect, ty, 0, 0); this._p(M.ao, A.ao); const b = M.borraAo.uniforms; b.tP.value = A.cena.depthTexture; b.tC.value = A.ao.texture; b.uD.value.set(2 / this.w, 0); this._p(M.borraAo, A.ao2); b.tC.value = A.ao2.texture; b.uD.value.set(0, 2 / this.h); this._p(M.borraAo, A.ao); u.tAO.value = A.ao.texture;
    // brilho
    const D = M.desce.uniforms, S = M.sobe.uniforms, n = A.bd.length; let src = A.cena; for (let i = 0; i < n; i++) { D.tC.value = src.texture; D.uD.value.set(1 / src.width, 1 / src.height); D.uK.value = i ? 0 : E * .6; this._p(M.desce, A.bd[i]); src = A.bd[i]; }
    for (let i = n - 2; i >= 0; i--) { S.tC.value = src.texture; S.tB.value = A.bd[i].texture; S.uD.value.set(1 / src.width, 1 / src.height); this._p(M.sobe, A.bu[i]); src = A.bu[i]; } u.tB.value = src.texture;
    // raios de sol
    u.tR.value = A.ra.texture; if (kr > .01) { M.raio.uniforms.uS.value.set(sx, sy); M.raio.uniforms.uLim.value = 3 / E; this._p(M.raio, A.ra2); M.raioB.uniforms.tC.value = A.ra2.texture; M.raioB.uniforms.uS.value.set(sx, sy); this._p(M.raioB, A.ra); u.uRa.value = kr * .28; }
    // olho se adapta
    const e = M.exp.uniforms; e.uE.value = E; e.tB.value = A.ex[0].texture; e.uK.value = this._ini ? 1 - Math.exp(-dt * 1.6) : 1; this._ini = 1; this._p(M.exp, A.ex[1]); A.ex.reverse(); u.tE.value = A.ex[0].texture;
    this._p(m, A.ldr); M.fxaa.uniforms.tC.value = A.ldr.texture; this._p(M.fxaa, null); r.autoClear = ac;
  }
  /** faz a exposição do olho saltar direto para o valor certo (corte de câmera) */
  corte() { this._ini = 0; }
}
