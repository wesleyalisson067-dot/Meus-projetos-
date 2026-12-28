// Céu, sol, lua, luz ambiente, sombra, névoa e clima do Feralume.
import * as THREE from 'three';
import { U, UMIDADE, NEVE, GLSL_CEU, LUT_W, LUT_H, instalar, trocarLut } from './clima_nucleo.js';
import { tabelas, transmitancia, ceuCpu, materialCeuLut } from './clima_atmosfera.js';
import { Nuvens } from './clima_nuvens.js';
import { Clima, CLIMAS, BIOMAS } from './clima.js';
import { Particulas } from './clima_particulas.js';
import { G as KIT } from './kit.js';
export { UMIDADE, NEVE, CLIMAS, BIOMAS, U as UNIFORMES_CEU };
const BASE = new URL('../../assets/mundo/ceu/', import.meta.url).href;
// EL (lua) é bem mais forte que na vida real: a noite fica na mesma escala das tochas e janelas do jogo (exposição até 7, não 34)
const ES = 6, EL = .5, NOITE = 11, EXP_MAX = 7, AMB_KIT = KIT.ambMin.value.clone(), RAD = Math.PI / 180, { Vector3, Color, Matrix3, Matrix4 } = THREE;
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lum = c => c.r * .2126 + c.g * .7152 + c.b * .0722;
// gradação por região: [sombras rgb, contraste, luzes rgb, saturação]
const GRAD = {
  campina: [-.02, 0, .03, .0, .035, .01, -.04, .02], floresta: [-.05, .04, .0, .03, .03, .03, -.05, .0], picos: [-.05, 0, .07, .02, -.01, .0, .03, -.06], brasas: [.05, -.03, -.05, .07, .07, .0, -.09, .02],
  deserto: [.0, .0, .03, .02, .06, .01, -.09, .0], pantano: [-.05, .05, .01, .02, .0, .03, -.06, -.12], costa: [-.05, .02, .05, .0, .03, .01, -.02, .04], masmorra: [-.03, .0, .05, .06, .06, .01, -.06, -.04],
};
/** O líder cria o renderer e chama isto antes de desenhar. */
export function configurarRenderer(renderer, q = {}) {
  const baixa = q.nivel === 'baixa';
  instalar({ cascata: !baixa });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = baixa ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap; // básica = 4 leituras interpoladas (clima_nucleo)
  return renderer;
}
const DOMO_V = 'varying vec3 vD; void main(){ vec4 p=vec4(position.xy,1.,1.); vec4 v=inverse(projectionMatrix)*p; vD=(inverse(viewMatrix)*vec4(v.xyz/v.w,0.)).xyz; gl_Position=vec4(position.xy,1.,1.); }';
const DOMO_F = /* glsl */`varying vec3 vD; ${GLSL_CEU}
uniform sampler2D tA,tB,tLua,tVia; uniform float uMis,uNoite,uPx; uniform vec3 uSolD,uSolC,uLuaD,uLuaX,uLuaY,uLuaF,uLuaC,uChao; uniform mat3 uCel; uniform vec4 uRaio; uniform vec2 uLuaT,uTm;
vec3 estrelas(vec3 d){ vec3 a=abs(d); vec2 p; float f; if(a.x>a.y&&a.x>a.z){p=d.yz/a.x;f=d.x>0.?0.:1.;}else if(a.y>a.z){p=d.xz/a.y;f=d.y>0.?2.:3.;}else{p=d.xy/a.z;f=d.z>0.?4.:5.;}
 vec3 S=vec3(0.); for(int k=0;k<2;k++){ float n=k==0?38.:95.; vec2 g=p*n,i=floor(g),q=g-i; float h=ferH(i+f*131.+float(k)*57.),h2=ferH(i*1.7+f*71.+9.); if(h>(k==0?.55:.45)){ vec2 c=vec2(ferH(i+3.3+f),ferH(i+8.1+f))*.7+.15; float r=length(q-c)/n; float s=max(uPx*.75,.00042); float m=k==0?pow(h2,7.)*3.2+.10:pow(h2,4.)*.16+.02;
  float b=exp(-r*r/(s*s))*m*(k==0?.72+.28*sin(uFerLig.w*(2.+6.*h2)+h*90.):1.); S+=b*mix(vec3(1.,.74,.5),vec3(.66,.8,1.),smoothstep(.1,.75,fract(h*37.))); } } return S; }
void main(){ vec3 d=normalize(vD); vec3 c=ferCeu(d);
#ifdef AMBIENTE
 if(d.y<0.) { gl_FragColor=vec4(mix(ferCeu(vec3(d.x,.0,d.z)),uChao,smoothstep(0.,-.12,d.y)),1.); return; }
#endif
 vec2 uv=vec2(atan(d.z,d.x)*.1591549+.5,sqrt(clamp(asin(clamp(d.y,0.,1.))*.63662,0.,1.))); vec2 pq=uTm*.5; vec4 n=.25*(mix(texture2D(tA,uv+pq),texture2D(tB,uv+pq),uMis)+mix(texture2D(tA,uv-pq),texture2D(tB,uv-pq),uMis)+mix(texture2D(tA,uv+vec2(pq.x,-pq.y)),texture2D(tB,uv+vec2(pq.x,-pq.y)),uMis)+mix(texture2D(tA,uv+vec2(-pq.x,pq.y)),texture2D(tB,uv+vec2(-pq.x,pq.y)),uMis)); float hz=smoothstep(-.004,.02,d.y); n=mix(vec4(0.,0.,0.,1.),n,hz); vec3 e=vec3(0.);
#ifndef AMBIENTE
 float T=n.a*n.a;
 if(T>.01&&d.y>-.02){ float cs=dot(d,uSolD),an=acos(clamp(cs,-1.,1.)); const float RS=.0072; if(an<RS*1.3){ float r=min(an/RS,1.); e+=uSolC*(1.-smoothstep(RS-.0003-uPx,RS+uPx,an))*(.45+.55*sqrt(max(0.,1.-r*r))); }
  e+=uSolC*.0022*exp(-an*26.)+uSolC*.012*exp(-an*120.);
  float mascara=1.; float cl=dot(d,uLuaD); if(cl>.999){ vec2 q=vec2(dot(d,uLuaX),dot(d,uLuaY))/uLuaT.x; float r2=dot(q,q); if(r2<1.05){ vec3 N=vec3(q,sqrt(max(0.,1.-r2))); float a=pow(texture2D(tLua,q*vec2(.49,.49)+.5).r,1.5)*1.6; float l=pow(clamp(dot(N,uLuaF),0.,1.),.55); float bo=smoothstep(1.,.965,r2); mascara=1.-bo; e+=uLuaC*(a*l+.012*a)*bo; } }
  e+=uLuaC*uLuaT.y*(.012*exp(-acos(clamp(cl,-1.,1.))*24.)+.0035*exp(-acos(clamp(cl,-1.,1.))*7.));
  if(uNoite>.01){ vec3 k=uCel*d; float ho=smoothstep(.0,.35,d.y); e+=mascara*uNoite*ho*(estrelas(k)*1.5+pow(texture2D(tVia,vec2(atan(k.z,k.x)*.1591549,.5-asin(clamp(k.y,-1.,1.))*.8952)).rgb,vec3(1.6))*step(abs(k.y),.529)*.16); }
  e*=T*exp(-min(ferOd(cameraPosition.y,vec3(d.x,max(d.y,.01),d.z),9000.),30.)*.35);
 }
#endif
 c=(c+e)*n.a+n.rgb; if(uRaio.w>0.){ float g=max(dot(d,uRaio.xyz),0.); c+=vec3(.6,.7,1.)*uRaio.w*(.05+.5*pow(g,24.)+.18*pow(g,5.))*(1.2-n.a); }
#ifdef AMBIENTE
 gl_FragColor=vec4(min(c,vec3(60.)),1.);
#else
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
#endif
}`;
export class Ceu {
  constructor({ cena, renderer, camera, q, terreno }) {
    Object.assign(this, { cena, renderer, camera, q, terreno }); this.baixa = q.nivel === 'baixa'; instalar({ cascata: !this.baixa });
    this._h = 10; this.velocidade = 24 / (20 * 60); cena.userData.ceu = this; // dia inteiro em 20 min; Pos acha o céu pela cena
    this.dia = 11; // dia da lunação (0 nova, 14.7 cheia)
    this.estado = new Clima(); this.vento = new Vector3(2, 0, 1); this.noite = 0; this.interior = 0; this._int = 0; this.exposicao = 1; this.ganhoExposicao = 1; this.expMasmorra = 1.45; this.autoGrad = true; this._raioCb = []; this._raios = []; this.regiao = 'campina';
    this.dirSol = new Vector3(0, 1, 0); this.dirLua = new Vector3(0, 1, 0); this.dirLuz = new Vector3(0, 1, 0); this.corSol = new Color(); this.corAmbiente = new Color(); this.corHorizonte = new Color(); this.corChao = new Color(.16, .15, .11);
    cena.fog = new THREE.FogExp2(0x9fb0c0, .0004); cena.background = null;
    // luzes
    const s = this.sol = new THREE.DirectionalLight(0xffffff, 3); s.name = 'sol'; s.castShadow = true; const meia = this.meia = this.baixa ? q.distSombra * .5 : q.nivel === 'alta' ? 17 : 14; this._sombra(s, q.sombra, meia); cena.add(s, s.target);
    if (!this.baixa) { const l = this.longe = new THREE.DirectionalLight(0xffffff, 0); l.name = 'sol_longe'; l.castShadow = true; this.meiaL = q.distSombra * 1.15; this._sombra(l, q.ultra ? 4096 : q.sombra > 1600 ? 2048 : 1024, this.meiaL); l.shadow.autoUpdate = false; cena.add(l, l.target); }
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .2); cena.add(this.hemi);
    // LUT do céu
    this.lut = new THREE.WebGLRenderTarget(LUT_W, LUT_H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false }); trocarLut(this.lut.texture);
    this.mLut = materialCeuLut(); this.cenaQ = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mLut); this.quad.frustumCulled = false; this.cenaQ.add(this.quad); this.camQ = new THREE.Camera();
    this.nuvens = new Nuvens(renderer, q);
    // domo
    const V = () => ({ value: new Vector3() }), u = this.uD = { ...U, tA: { value: null }, tB: { value: null }, tLua: { value: null }, tVia: { value: null }, uMis: { value: 0 }, uNoite: { value: 0 }, uPx: { value: .001 }, uSolD: V(), uSolC: V(), uLuaD: V(), uLuaX: V(), uLuaY: V(), uLuaF: V(), uLuaC: V(), uChao: V(), uCel: { value: new Matrix3() }, uRaio: { value: new THREE.Vector4() }, uLuaT: { value: new THREE.Vector2(.0165, 1) }, uTm: { value: new THREE.Vector2(1 / this.nuvens.w, 1 / this.nuvens.h) } };
    const mk = amb => new THREE.ShaderMaterial({ uniforms: u, vertexShader: DOMO_V, fragmentShader: DOMO_F, defines: amb ? { AMBIENTE: 1 } : {}, depthWrite: false, depthTest: !amb, fog: false, toneMapped: !amb });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.domo = new THREE.Mesh(g, mk(false)); this.domo.frustumCulled = false; this.domo.renderOrder = 20; this.domo.name = 'domo'; this.domo.raycast = () => { }; cena.add(this.domo);
    this.cenaA = new THREE.Scene(); const da = new THREE.Mesh(g, mk(true)); da.frustumCulled = false; this.cenaA.add(da);
    this.part = new Particulas(cena, q); this._fr = 0; this._acE = 9; this._forcar = true; this._passoA = 0;
    this._t = { a: [0, 0, 0], v: new Vector3(), v2: new Vector3(), c: new Vector3(), m: new Matrix4(), x: new Vector3(), y: new Vector3(), z: new Vector3(), up: new Vector3(0, 1, 0) };
    this._alt = (x, z) => this.terreno?.altura ? Math.max(this.terreno.altura(x, z), this.terreno.agua?.(x, z) ?? -1e9) : this._fy;
    this.dirs = [[0, 1, 0, .3]]; for (let i = 0; i < 6; i++) for (const [e, w] of [[.5, .4], [.18, .16]]) this.dirs.push([Math.cos(i * 1.047) * Math.sqrt(1 - e * e), e, Math.sin(i * 1.047) * Math.sqrt(1 - e * e), w / 6 * 1.2]); this.dirs = this.dirs.map(d => [new Vector3(d[0], d[1], d[2]), d[3]]);
    this.g1 = new Float32Array(GRAD.campina);
  }
  _sombra(l, n, m) { const s = l.shadow; s.mapSize.set(n, n); Object.assign(s.camera, { left: -m, right: m, top: m, bottom: -m, near: 1, far: 420 }); s.camera.updateProjectionMatrix(); const tx = 2 * m / n; s.normalBias = Math.max(.012, tx * 1.3); s.bias = -.00012 - tx * .0009; s.radius = 1.6; }
  async carregar(prog) {
    tabelas(); prog?.(.2); const tl = new THREE.TextureLoader(), p = n => tl.loadAsync(BASE + n + '.webp');
    const [lua, via] = await Promise.all([p('lua'), p('vialactea'), this.nuvens.carregar(BASE + 'nuvem128.webp')]); via.wrapS = THREE.RepeatWrapping; via.generateMipmaps = false; via.minFilter = THREE.LinearFilter; lua.anisotropy = 4; this.uD.tLua.value = lua; this.uD.tVia.value = via; prog?.(.7);
    this.terreno?.cenaAgua?.traverse(o => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !m.defines?.SEM_CLIMA) { m.defines = { ...m.defines, SEM_CLIMA: 1 }; m.needsUpdate = true; } }); // rio não junta neve nem poça
    this._iniciarAmbiente(); this._forcar = true; this.atualizar(0, this.camera.position); prog?.(1); return this;
  }
  get hora() { return this._h; } set hora(h) { h = ((h % 24) + 24) % 24; const d = Math.abs(h - this._h); if (Math.min(d, 24 - d) > .12) this._forcar = true; if (h < this._h - 12) this.dia = (this.dia + 1) % 29.53; this._h = h; }
  get clima() { return this.estado.tipo; }
  /** troca o clima; seg=0 é na hora. Desliga o sorteio automático por alguns minutos (climaAuto=false desliga de vez). */
  definirClima(tipo, seg = 12) { this.estado.definir(tipo, seg); this.estado.prox = 300; if (seg <= 0) { this.estado.assentar(); this._forcar = true; } }
  get climaAuto() { return this.estado.auto; } set climaAuto(v) { this.estado.auto = v; }
  /** true = lugar fechado: sol e céu somem, névoa escura, sem chuva. forca 0..1 permite meio-termo (varanda). */
  luzAmbiente(interior, forca = 1) { this._int = interior ? forca : 0; }
  aoRaio(cb) { this._raioCb.push(cb); return () => { this._raioCb = this._raioCb.filter(f => f !== cb); }; }
  _posAstros() {
    const h = this._h, lat = 33 * RAD, dec = 13 * RAD, H = (h - 12.2) / 24 * 2 * Math.PI, e = (H, dec, o) => { const sa = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H); const x = -Math.cos(dec) * Math.sin(H), z = -(Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H)); return o.set(x, sa, -z * -1).normalize(); };
    e(H, dec, this.dirSol); // nasce a leste (+x), passa ao sul (+z), põe a oeste
    e(H + Math.PI * (1.06 + .16 * Math.sin(this.dia * .9)), 8 * RAD, this.dirLua); // a lua sempre cobre a noite; a fase muda por dia
    const f = this.dia / 29.53 * 2 * Math.PI; this.fase = (1 - Math.cos(f)) / 2; this.uD.uLuaF.value.set(Math.sin(f), .18 * Math.cos(f), -Math.cos(f)).normalize();
    const X = this.uD.uLuaX.value, Y = this.uD.uLuaY.value; X.crossVectors(this._t.up, this.dirLua).normalize().negate(); Y.crossVectors(X, this.dirLua).normalize(); if (Y.y < 0) Y.negate();
    const a = h / 24 * 2 * Math.PI + this.dia * .017; this._t.m.makeRotationAxis(this._t.v.set(0, Math.sin(lat), -Math.cos(lat)), -a); this.uD.uCel.value.setFromMatrix4(this._t.m.multiply(new Matrix4().makeRotationX(.9)));
  }
  // cores em CPU: sol, lua, ambiente, névoa, exposição
  _luzes() {
    const v = this.estado.v, B = this.estado.bio, o = this._t.a, S = this.dirSol, L = this.dirLua, mie = v.mie * B.mie;
    const so = suave(-.018, .03, S.y); transmitancia(.35, Math.max(.004, S.y), mie, o); this.corSol.setRGB(o[0], o[1], o[2]).multiplyScalar(ES * so); this.uD.uSolC.value.set(o[0], o[1], o[2]).multiplyScalar(ES * 46 * suave(-.012, .004, S.y) * (1 - v.nub * .9) * (1 - v.po));
    const el = EL * (.4 + .6 * this.fase), lo = suave(-.01, .12, L.y) * suave(.02, -.12, S.y); transmitancia(.35, Math.max(.004, L.y), mie, o); const cL = this._cL ||= new Color(); cL.setRGB(o[0] * .78, o[1] * .92, o[2] * 1.22).multiplyScalar(el * lo * 1.2);
    this.uD.uLuaC.value.set(o[0], o[1], o[2]).multiplyScalar(4.2 * suave(-.02, .02, L.y) * (1 - v.nub * .85) * (1 - v.po)); this.uD.uLuaT.value.y = this.fase;
    // radiância do céu limpo
    const amb = this.corAmbiente.setRGB(0, 0, 0), E = this._E ||= new Color(), hz = this.corHorizonte.setRGB(0, 0, 0); E.setRGB(0, 0, 0); let sw = 0;
    const base = this._bN ||= new Vector3(); base.set(.00042, .00062, .00115).multiplyScalar(NOITE * (1 + .6 * this.fase) * suave(.12, -.1, S.y)); const es = ES * (1 + 4 * suave(.01, -.07, S.y)); // crepúsculo mais claro que o real, para não haver buraco escuro entre o sol e a lua
    for (const [d, w] of this.dirs) { ceuCpu(d, S, mie, o); const r = o[0] * es + base.x, g = o[1] * es + base.y, b = o[2] * es + base.z; ceuCpu(d, L, mie, o); const k = EL * (.4 + .6 * this.fase), R = r + o[0] * k, G = g + o[1] * k, Bz = b + o[2] * k; E.r += R * w; E.g += G * w; E.b += Bz * w; sw += w; if (d.y < .3) { hz.r += R / 6; hz.g += G / 6; hz.b += Bz / 6; } }
    E.multiplyScalar(1 / sw); // radiância média do hemisfério
    const mu = Math.max(0, S.y), ml = Math.max(0, L.y), totR = this.corSol.r * (mu + .06) + cL.r * ml + E.r * Math.PI, totG = this.corSol.g * (mu + .06) + cL.g * ml + E.g * Math.PI, totB = this.corSol.b * (mu + .06) + cL.b * ml + E.b * Math.PI;
    // céu coberto: luz difusa que atravessa a nuvem (22%), quase cinza
    const tl = totR * .2126 + totG * .7152 + totB * .0722, esc = 1 - .66 * v.raio, n = this.mLut.uniforms.uNub.value, kN = .25 / Math.PI * esc; n.set((totR * .35 + tl * .65) * kN * .93, (totG * .35 + tl * .65) * kN * .985, (totB * .35 + tl * .65) * kN * 1.09, v.nub);
    const po = this.mLut.uniforms.uPo.value, kP = .62 / Math.PI; po.set(totR * kP * v.pr, totG * kP * v.pg, totB * kP * v.pb, v.po);
    amb.copy(E); amb.lerp(this._t2 ||= new Color(), 0); const mix3 = (c, w, a) => { c.r += (w.x - c.r) * a; c.g += (w.y - c.g) * a; c.b += (w.z - c.b) * a; }; mix3(amb, n, v.nub); mix3(amb, po, v.po); mix3(hz, n, v.nub); mix3(hz, po, v.po);
    // luz direta que chega ao chão
    const d = v.sol; this.corSol.multiplyScalar(d); cL.multiplyScalar(lim(d * 1.2)); this.usaLua = lum(cL) > lum(this.corSol);
    this.dirLuzAlvo = this.usaLua ? L : S; const c = this.usaLua ? cL : this.corSol; this._corLuz = c;
    this.noite = suave(.02, -.14, S.y); this.uD.uNoite.value = suave(-.06, -.24, S.y) * (1 - .35 * this.fase * suave(0, .3, L.y));
    // chão visto no reflexo
    const y = Math.max(.02, this.dirLuzAlvo.y), g = this.corChao; this.uD.uChao.value.set(g.r * (c.r * y + amb.r * 3.14) / Math.PI, g.g * (c.g * y + amb.g * 3.14) / Math.PI, g.b * (c.b * y + amb.b * 3.14) / Math.PI);
    // exposição: olho humano, a noite continua mais escura que o dia
    const Et = lum(c) * (.34 + .66 * y) + lum(amb) * Math.PI, dia = 5.6, alvo = .92 * Math.pow(dia / Et, .86) * .8; this._expAlvo = Math.min(alvo, EXP_MAX) * (1 - .68 * (1 - .8 * v.nub) * this.noite * (1 - .35 * suave(.35, -.0, L.y))); // noite é noite: bem mais escura que o dia, sem virar breu
    const U1 = this.mLut.uniforms; U1.uSol.value.copy(S); U1.uLua.value.copy(L); U1.uEs.value.setScalar(es); U1.uEl.value.set(.8, .93, 1.2).multiplyScalar(EL * (.4 + .6 * this.fase)); U1.uMie.value = mie; U1.uBase.value.copy(base);
    // nuvens: sol na altura delas
    const N = this.nuvens.mat.uniforms, luaN = this.usaLua || S.y < -.07 && L.y > 0; if (luaN) { transmitancia(2, Math.max(.002, L.y), mie, o); N.uL.value.copy(L); N.uLc.value.set(o[0] * .8, o[1] * .93, o[2] * 1.2).multiplyScalar(EL * (.4 + .6 * this.fase) * suave(-.01, .08, L.y)); } else { transmitancia(2.2, S.y + .024, mie, o); N.uL.value.copy(S); if (S.y < .03) { N.uL.value.y = .03; N.uL.value.normalize(); } N.uLc.value.set(o[0], o[1], o[2]).multiplyScalar(es * suave(-.075, .0, S.y)); }
    const e = 1 - .55 * v.raio - .1 * v.chuva; N.uAt.value.set(E.r, E.g, E.b).multiplyScalar(1.0 * e); N.uAb.value.set(totR, totG, totB).multiplyScalar(.055 * e).add(this._t.v.set(E.r, E.g, E.b).multiplyScalar(.28 * e)); if (v.po > 0) { N.uAb.value.lerp(this._t.v.set(po.x, po.y, po.z), v.po * .8); N.uAt.value.lerp(this._t.v, v.po * .8); }
    N.uP.value.set(v.cob * (.55 + .45 * B.cob), v.ext, v.base, v.esp); N.uQ.value.set(v.cir, 62000 / (1 + v.mie * .22), v.tam, v.ero);
  }
  _quad(mat, rt) { const r = this.renderer, a = r.getRenderTarget(), c = r.autoClear; r.autoClear = false; this.quad.material = mat; r.setRenderTarget(rt); r.render(this.cenaQ, this.camQ); r.setRenderTarget(a); r.autoClear = c; }
  // ambiente PMREM em passos: 6 faces do cubo, conversão, desfoques, cópia (1 passo por quadro)
  _iniciarAmbiente() {
    const r = this.renderer, n = 64; this.cubo = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false }); this.camC = new THREE.CubeCamera(.1, 10, this.cubo); this.camC.coordinateSystem = r.coordinateSystem; this.camC.updateCoordinateSystem(); this.camC.updateMatrixWorld(true);
    const p = this.pm = new THREE.PMREMGenerator(r); p._setSize(n); this.envB = p._allocateTargets(); this.envA = p._allocateTargets(); this.cena.environment = this.envA.texture; this.nPassos = 7 + p._lodPlanes.length;
    this.mCopia = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, uniforms: { t: { value: this.envB.texture } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vUv); }' });
    this.envA.scissorTest = false; this.envA.viewport.set(0, 0, this.envA.width, this.envA.height); this._eixos = [[1, 1.618, 0], [-1, 1.618, 0], [0, 1, 1.618], [1.618, 0, 1], [-1.618, 0, 1]].map(a => new Vector3(...a).normalize());
  }
  _passoAmbiente(tudo) {
    if (!this.pm) return; const r = this.renderer, p = this.pm, ac = r.autoClear, alvo = r.getRenderTarget(), face = r.getActiveCubeFace(), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; if (tudo) this._passoA = 0; // refaz as 6 faces: metade velha + exposição nova estourava a imagem
    do { const i = this._passoA++; if (i < 6) { r.setRenderTarget(this.cubo, i); r.render(this.cenaA, this.camC.children[i]); } else if (i === 6) p._textureToCubeUV(this.cubo.texture, this.envB); else if (i < this.nPassos - 1) { const k = i - 6, s = p._sigmas; p._blur(this.envB, k - 1, k, Math.sqrt(s[k] * s[k] - s[k - 1] * s[k - 1]), this._eixos[i % 5]); } else { this._quad(this.mCopia, this.envA); this._passoA = 0; } } while (tudo && this._passoA);
    r.setRenderTarget(alvo, face); r.autoClear = ac; r.toneMapping = tm;
  }
  _seguir(luz, meia, foco, dir, passo) { // encaixa o centro na grade do mapa de sombra: borda não treme
    const t = this._t, n = luz.shadow.mapSize.x, tx = 2 * meia / n * (passo || 1); t.m.lookAt(dir, t.c.set(0, 0, 0), t.up); t.x.setFromMatrixColumn(t.m, 0); t.y.setFromMatrixColumn(t.m, 1); t.z.setFromMatrixColumn(t.m, 2);
    const a = Math.round(foco.dot(t.x) / tx) * tx, b = Math.round(foco.dot(t.y) / tx) * tx, c = foco.dot(t.z); luz.target.position.set(0, 0, 0).addScaledVector(t.x, a).addScaledVector(t.y, b).addScaledVector(t.z, c); luz.position.copy(luz.target.position).addScaledVector(dir, 200); luz.updateMatrixWorld(); luz.target.updateMatrixWorld();
  }
  _raio(foco) {
    const ol = this.camera.getWorldDirection(this._ol ||= new Vector3()), a = Math.random() < .7 ? Math.atan2(ol.z, ol.x) + (Math.random() - .5) * 1.1 : Math.random() * 6.283, d = 220 + Math.random() ** 1.5 * 1300, x = foco.x + Math.cos(a) * d, z = foco.z + Math.sin(a) * d, y = this._alt(x, z), p = new Vector3(x, y, z), topo = new Vector3(x + (Math.random() - .5) * 300, y + 620, z + (Math.random() - .5) * 300);
    this.part.raio(topo, p, this.camera); this._fl = { t: 0, dur: .65 + Math.random() * .4, f: lim(1.25 - d / 2400, .4, 1), s: Math.random() * 10, topo }; this._raioCb.forEach(f => f({ pos: p, distancia: d, atraso: d / 340, forca: this._fl.f }));
  }
  /** força um raio agora (testes, poderes) */
  raioAgora(foco) { this._raio(foco || this.camera.position); }
  atualizar(dt, foco = this.camera.position, bioma) {
    const U0 = U, C = this.estado, t = this._t; dt = Math.min(dt, .25); this._fy = foco.y; this._fr++;
    if (this.velocidade && dt) { this._h += this.velocidade * dt; if (this._h >= 24) { this._h -= 24; this.dia = (this.dia + 1) % 29.53; } }
    const masm = foco.y < -100, B = bioma || C.bioma; const v = C.atualizar(dt, bioma), bi = C.bio;
    const alvoI = masm ? 1 : this._int; this.interior += (alvoI - this.interior) * (this._forcar ? 1 : 1 - Math.exp(-dt * 3.2)); const it = this.interior;
    // vento com rajadas
    const T = U0.uFerLig.value.w = (U0.uFerLig.value.w + dt) % 3600, raj = .75 + .35 * Math.sin(T * .37) * Math.sin(T * .13 + 1) + .15 * Math.sin(T * 1.7), an = .55 + .35 * Math.sin(T * .021); this.vento.set(Math.cos(an), 0, Math.sin(an)).multiplyScalar(v.vento * raj * (1 - it)); this.nuvens.desl.x -= Math.cos(.55) * (6 + v.vento * 1.5) * dt; this.nuvens.desl.z -= Math.sin(.55) * (6 + v.vento * 1.5) * dt; this.nuvens.desl.y -= dt * .8;
    this._posAstros(); const forc = this._forcar; this._acE += dt;
    if (forc || this._acE > .25) { this._acE = 0; this._luzes(); this._quad(this.mLut, this.lut); }
    U0.uFerLig.value.x = 1; U0.uFerLig.value.y = it; U0.uFerLig.value.z = 1;
    const n = this.nuvens; if (it < .98 || forc) n.atualizar(dt, forc); this.uD.tA.value = n.texA; this.uD.tB.value = n.texB; this.uD.uMis.value = n.mis;
    this.uD.uSolD.value.copy(this.dirSol); this.uD.uLuaD.value.copy(this.dirLua); this.uD.uPx.value = this.camera.fov * RAD / (this.renderer.domElement.height || 800); this.domo.visible = !masm;
    if (forc || it < .98) this._passoAmbiente(forc);
    // raios
    const F = this._fl; let fl = 0; if (v.raio > .3 && it < .9 && (C.tRaio -= dt) < 0) { C.tRaio = 2.5 + Math.random() * 7; this._raio(foco); }
    if (this._fl) { const f = this._fl; f.t += dt; const k = f.t / f.dur; if (k >= 1) { this._fl = null; this.part.rm.visible = false; } else { fl = f.f * Math.pow(1 - k, 1.6) * (.45 + .55 * Math.abs(Math.sin(f.t * 34 + f.s))) * (k < .08 ? k / .08 * .5 + .5 : 1); this.part.rm.visible = it < .5; this.part.rm.material.uniforms.k.value = Math.min(1, fl * 1.5) * (this.noite > .3 ? .5 : 1); } }
    this.flash = fl;
    // luz direta (direção em degraus de 0,2° para a sombra não arrastar)
    const s = this.sol, c = this._corLuz, D = this.dirLuz, alvoD = this.dirLuzAlvo; if (forc || D.dot(alvoD) < .999994) { D.copy(alvoD); if (D.y < .055) { D.y = .055; D.normalize(); } }
    let dirU = D; const m = Math.max(c.r, c.g, c.b, 1e-6); s.color.setRGB(c.r / m, c.g / m, c.b / m); s.intensity = m * (1 - it);
    const amb = lum(this.corAmbiente); if (fl > .02 && this._fl) { dirU = t.v2.copy(this._fl.topo).sub(foco).normalize(); dirU.y = Math.max(dirU.y, .35); dirU.normalize(); s.color.setRGB(.72, .82, 1); s.intensity = Math.max(s.intensity, amb * 26 * fl * (1 - it)); }
    const cam = this.camera; cam.getWorldDirection(t.v); t.v.y = 0; t.v.normalize(); const P = t.c2 ||= new Vector3(); P.copy(foco).addScaledVector(t.v, this.meia * .5); this._seguir(s, this.meia, P, dirU);
    if (this.longe) { const l = this.longe; if (forc || this._fr % 4 === 0 || fl > .02 && this._fr % 2 === 0) { P.copy(foco).addScaledVector(t.v, this.meiaL * .45); this._seguir(l, this.meiaL, P, dirU, 8); l.shadow.needsUpdate = true; } l.intensity = 0; }
    // ambiente
    KIT.ambMin.value.copy(AMB_KIT).multiplyScalar(.1 + .9 * it); KIT.forca.value = 1.35 * (.4 + .6 * it) * Math.min(1, 1.7 / Math.max(.1, this.exposicao)); // a tocha acompanha o olho: não estoura quem está perto; o mínimo de luz do kit é para lugar fechado: ao ar livre deixava gente e parede acesas à noite
    this.cena.environmentIntensity = .85 * (1 - it * .93) * (1 + fl * 2.2); const hi = this.hemi, a = this.corAmbiente, am = Math.max(a.r, a.g, a.b, 1e-6); hi.color.setRGB(a.r / am, a.g / am, a.b / am); hi.groundColor.setRGB(this.uD.uChao.value.x / am, this.uD.uChao.value.y / am, this.uD.uChao.value.z / am); hi.intensity = am * Math.PI * .16 * (1 - it) + it * (masm ? .012 : .03) * (masm ? 1 : lim(amb * 1.2 + .25));
    if (it > .5) { hi.color.lerp(t.ci ||= new Color(.75, .82, 1), it); hi.groundColor.lerp(t.cj ||= new Color(.5, .38, .28), it); }
    // contorno dos personagens: luz de trás na cor do sol/lua, mais um fio de céu (lugar fechado: brasa quente)
    { const R = U0.uFerRim.value, f = 1 - it, ex = Math.max(.05, this.exposicao); R.set((c.r * .16 + a.r * 1.1) * f + it * .2 / ex, (c.g * .16 + a.g * 1.25) * f + it * .13 / ex, (c.b * .17 + a.b * 1.6) * f + it * .085 / ex, 1); const teto = .42 / ex, M = Math.max(R.x, R.y, R.z); if (M > teto) { R.x *= teto / M; R.y *= teto / M; R.z *= teto / M; } }
    this.uD.uRaio.value.set(0, 1, 0, 0); if (this._fl) { t.v.copy(this._fl.topo).sub(cam.position).normalize(); this.uD.uRaio.value.set(t.v.x, t.v.y, t.v.z, fl * Math.max(.35, amb * 6)); }
    // névoa: manhã e entardecer juntam neblina no vale
    const h = this._h, man = Math.exp(-(((h - 6.4) / 1.3) ** 2)), tar = Math.exp(-(((h - 19) / 1.6) ** 2)); U0.uFerNev.value.set(v.nev * bi.nev, v.vale * bi.vale * (1 + 3.6 * man + .9 * tar + .8 * this.noite), this.nivelVale ?? 16, 1 / v.valeH);
    U0.uFerDen.value.set(.0022, .0021, .0024, masm ? .018 : .01); this.cena.fog.color.copy(this.corHorizonte);
    UMIDADE.value = v.um * (1 - it); NEVE.value = v.ac * (1 - it); U0.uFerCli.value.set(UMIDADE.value, NEVE.value, v.chuva * (1 - it), v.som * (1 - it) * (fl > .02 ? 0 : 1) * suave(.04, .2, D.y)); U0.uFerNuv.value.set(-this.nuvens.desl.x * -1, this.nuvens.desl.z, v.cob, v.base); U0.uFerLuz.value.set(D.x, D.y, D.z, 0);
    this.part.atualizar(dt, v, bi.brasa * (1 - v.chuva), this.vento, a, s.color.clone === undefined ? a : (t.cs ||= new Color()).copy(s.color).multiplyScalar(s.intensity), foco, this._alt, it);
    // exposição e gradação
    const eA = this._expAlvo * (1 + it * (masm ? 14 * 0 + 0 : 1.1)) * this.ganhoExposicao, ef = masm ? this.expMasmorra : it > .5 ? Math.min(3.6, Math.max(1.4, eA * 1.6)) : eA; this.exposicao = forc ? ef : this.exposicao + (ef - this.exposicao) * (1 - Math.exp(-dt * (ef < this.exposicao ? 2.4 : .9))); this.renderer.toneMappingExposure = this.exposicao / (1 + fl * .8);
    if (this.autoGrad) { const g = GRAD[masm ? 'masmorra' : B] || GRAD.campina, k = forc ? 1 : 1 - Math.exp(-dt * .5), G = this.g1; for (let i = 0; i < 8; i++) G[i] += (g[i] - G[i]) * k; const ou = suave(.3, .04, Math.abs(this.dirSol.y - .06)) * (1 - v.nub), no = this.noite * (1 - it); U0.uFerG1.value.set(G[0] - .16 * no - .02 * ou, G[1] - .03 * no, G[2] + .16 * no + .04 * ou, G[3] + .02 * v.nub); U0.uFerG2.value.set(G[4] - .1 * no + .05 * ou, G[5] - .02 * no, G[6] + .08 * no - .05 * ou, G[7] - .26 * no - .06 * v.chuva); }
    this._forcar = false;
  }
}
