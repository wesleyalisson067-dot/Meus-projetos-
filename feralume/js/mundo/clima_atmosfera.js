// Atmosfera física (Rayleigh, Mie, ozônio e espalhamento múltiplo), segundo Hillaire 2020 (EGSR). Tabelas em CPU, céu em GPU.
import * as THREE from 'three';
import { LUT_W, LUT_H } from './clima_nucleo.js';
const RT = 6360, HA = 70, BR = [.005802, .013558, .0331], BM = .003996, BMe = .00444, BO = [.00065, .001881, .000085]; // por km
const TW = 256, TH = 32, MW = 32, MH = 12;
let tab = null; // {T:Float32Array(rgba), M:Float32Array(rgb), texT, texM}
const oz = h => Math.max(0, 1 - Math.abs(h - 25) / 15);
const topo = (r, mu, R) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + Math.sqrt(d); };
const chao = (r, mu) => { const d = r * r * (mu * mu - 1) + RT * RT; return mu < 0 && d >= 0; };
function lerT(h, mu, o, mie = 1) {
  const x = Math.sqrt(Math.max(0, (mu + .2) / 1.2)) * (TW - 1), y = Math.sqrt(Math.min(1, Math.max(0, h / HA))) * (TH - 1), x0 = Math.min(TW - 2, x | 0), y0 = Math.min(TH - 2, y | 0), fx = Math.min(1, x - x0), fy = y - y0, T = tab.T;
  const a = (y0 * TW + x0) * 4, b = a + 4, c = a + TW * 4, d = c + 4, m = k => (T[a + k] * (1 - fx) + T[b + k] * fx) * (1 - fy) + (T[c + k] * (1 - fx) + T[d + k] * fx) * fy;
  const e = Math.exp(-m(3) * mie); o[0] = m(0) * e; o[1] = m(1) * e; o[2] = m(2) * e; return o;
}
function lerM(h, mu, o) {
  const x = Math.min(1, Math.max(0, (mu + .3) / 1.3)) * (MW - 1), y = Math.sqrt(Math.min(1, Math.max(0, h / HA))) * (MH - 1), x0 = Math.min(MW - 2, x | 0), y0 = Math.min(MH - 2, y | 0), fx = x - x0, fy = y - y0, M = tab.M, a = (y0 * MW + x0) * 4, c = a + MW * 4;
  for (let k = 0; k < 3; k++) o[k] = (M[a + k] * (1 - fx) + M[a + 4 + k] * fx) * (1 - fy) + (M[c + k] * (1 - fx) + M[c + 4 + k] * fx) * fy; return o;
}
export function tabelas() {
  if (tab) return tab; tab = { T: new Float32Array(TW * TH * 4), M: new Float32Array(MW * MH * 4) };
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const h = (j / (TH - 1)) ** 2 * HA + .001, mu = (i / (TW - 1)) ** 2 * 1.2 - .2, r = RT + h, a = (j * TW + i) * 4; if (chao(r, mu)) { tab.T[a + 3] = 9; continue; }
    const L = topo(r, mu, RT + HA), N = 48; let dr = 0, dm = 0, doz = 0; for (let k = 0; k < N; k++) { const t = (k + .5) / N * L, hh = Math.sqrt(r * r + t * t + 2 * r * t * mu) - RT; dr += Math.exp(-hh / 8); dm += Math.exp(-hh / 1.2); doz += oz(hh); }
    const s = L / N; for (let c = 0; c < 3; c++) tab.T[a + c] = Math.exp(-(BR[c] * dr + BO[c] * doz) * s); tab.T[a + 3] = BMe * dm * s;
  }
  const dirs = []; for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, f = i * 2.39996, s = Math.sqrt(1 - y * y); dirs.push([s * Math.cos(f), y, s * Math.sin(f)]); }
  const T = [0, 0, 0];
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const h = (j / (MH - 1)) ** 2 * HA + .01, ms = i / (MW - 1) * 1.3 - .3, sx = Math.sqrt(1 - ms * ms), r = RT + h, L2 = [0, 0, 0], F = [0, 0, 0];
    for (const d of dirs) {
      const g = chao(r, d[1]), q = r * r * (d[1] * d[1] - 1) + RT * RT, L = g ? -r * d[1] - Math.sqrt(q) : topo(r, d[1], RT + HA), N = 16, V = [1, 1, 1];
      for (let k = 0; k < N; k++) { const t0 = (k / N) ** 2 * L, t1 = ((k + 1) / N) ** 2 * L, dt = t1 - t0, t = (t0 + t1) / 2, x = d[0] * t, y = r + d[1] * t, z = d[2] * t, rr = Math.hypot(x, y, z), hh = Math.max(0, rr - RT), er = Math.exp(-hh / 8), em = Math.exp(-hh / 1.2), eo = oz(hh); lerT(hh, (x * sx + y * ms) / rr, T); for (let c = 0; c < 3; c++) { const sc = BR[c] * er + BM * em, ex = BR[c] * er + BMe * em + BO[c] * eo, st = Math.exp(-ex * dt), it = V[c] * (1 - st) / Math.max(ex, 1e-9); L2[c] += it * sc * T[c] / (4 * Math.PI); F[c] += it * sc; V[c] *= st; } }
      if (g && ms > 0) { lerT(0, ms, T); for (let c = 0; c < 3; c++) L2[c] += V[c] * T[c] * ms * .25 / Math.PI; }
    }
    const a = (j * MW + i) * 4; for (let c = 0; c < 3; c++) tab.M[a + c] = L2[c] / dirs.length / (1 - Math.min(.95, F[c] / dirs.length)); tab.M[a + 3] = 1;
  }
  const tx = (d, w, h) => { const u = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) u[i] = THREE.DataUtils.toHalfFloat(d[i]); const t = new THREE.DataTexture(u, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  tab.texT = tx(tab.T, TW, TH); tab.texM = tx(tab.M, MW, MH); return tab;
}
export const transmitancia = (h, mu, mie, o) => { tabelas(); return lerT(h, mu, o, mie); };
// radiância do céu (por unidade de irradiância solar) em CPU: usada só para cor de ambiente e exposição
const _t = [0, 0, 0], _m = [0, 0, 0];
export function ceuCpu(dir, sol, mie, o) {
  tabelas(); o[0] = o[1] = o[2] = 0; const r = RT + .25, L = topo(r, Math.max(.0, dir.y), RT + HA), dy = Math.max(0, dir.y), N = 14, c = dir.dot(sol), fr = 3 / (16 * Math.PI) * (1 + c * c), g = .8, fm = 3 / (8 * Math.PI) * (1 - g * g) * (1 + c * c) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * c, 1.5)); let v0 = 1, v1 = 1, v2 = 1;
  for (let k = 0; k < N; k++) { const t0 = (k / N) ** 2 * L, t1 = ((k + 1) / N) ** 2 * L, dt = t1 - t0, t = (t0 + t1) / 2, x = dir.x * t, y = r + dy * t, z = dir.z * t, rr = Math.hypot(x, y, z), h = Math.max(0, rr - RT), er = Math.exp(-h / 8), em = Math.exp(-h / 1.2) * mie, eo = oz(h), mu = (x * sol.x + y * sol.y + z * sol.z) / rr; lerT(h, mu, _t, mie); lerM(h, mu, _m);
    for (let q = 0; q < 3; q++) { const sr = BR[q] * er, sm = BM * em, ex = sr + BMe * em + BO[q] * eo, st = Math.exp(-ex * dt), v = q === 0 ? v0 : q === 1 ? v1 : v2; o[q] += v * (1 - st) / Math.max(ex, 1e-9) * (_t[q] * (sr * fr + sm * fm) + _m[q] * (sr + sm)); if (q === 0) v0 *= st; else if (q === 1) v1 *= st; else v2 *= st; } }
  return o;
}
export function materialCeuLut() {
  const t = tabelas(), V = () => new THREE.Vector3();
  return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, uniforms: { tT: { value: t.texT }, tM: { value: t.texM }, uSol: { value: V() }, uLua: { value: V() }, uEs: { value: V() }, uEl: { value: V() }, uMie: { value: 1 }, uNub: { value: new THREE.Vector4() }, uPo: { value: new THREE.Vector4() }, uBase: { value: V() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tT,tM; uniform vec3 uSol,uLua,uEs,uEl,uBase; uniform float uMie; uniform vec4 uNub,uPo;
const float RT=6360.,HA=70.; const vec3 BR=vec3(.005802,.013558,.0331),BO=vec3(.00065,.001881,.000085);
vec3 trans(float h,float mu){ vec4 t=texture2D(tT,vec2((sqrt(max(0.,(mu+.2)/1.2))*${TW - 1}.+.5)/${TW}.,(sqrt(clamp(h/HA,0.,1.))*${TH - 1}.+.5)/${TH}.)); return t.rgb*exp(-t.a*uMie); }
vec3 multi(float h,float mu){ return texture2D(tM,vec2((clamp((mu+.3)/1.3,0.,1.)*${MW - 1}.+.5)/${MW}.,(sqrt(clamp(h/HA,0.,1.))*${MH - 1}.+.5)/${MH}.)).rgb; }
float fM(float c){ const float g=.8; return .1193662*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5)); }
void main(){
 float az=(vUv.x-.5)*6.2831853, v=clamp((vUv.y*${LUT_H}.-.5)/${LUT_H - 1}.,0.,1.), el=v*v*1.5707963; vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 float r=RT+.25, L=-r*d.y+sqrt(r*r*(d.y*d.y-1.)+(RT+HA)*(RT+HA)); vec3 V=vec3(1.),S=vec3(0.); float cs=dot(d,uSol),cl=dot(d,uLua); float rs=.0596831*(1.+cs*cs),rl=.0596831*(1.+cl*cl),ms=fM(cs),ml=fM(cl);
 const int N=28; for(int i=0;i<N;i++){ float a=float(i)/float(N),b=float(i+1)/float(N),t0=a*a*L,t1=b*b*L,dt=t1-t0,t=.5*(t0+t1); vec3 p=vec3(0.,r,0.)+d*t; float rr=length(p),h=max(rr-RT,0.); vec3 up=p/rr;
  vec3 sr=BR*exp(-h/8.); float em=exp(-h/1.2)*uMie,sm=.003996*em; vec3 ex=sr+.00444*em+BO*max(0.,1.-abs(h-25.)/15.),st=exp(-ex*dt); float mu=dot(up,uSol),ml2=dot(up,uLua);
  vec3 f=uEs*(trans(h,mu)*(sr*rs+sm*ms)+multi(h,mu)*(sr+sm))+uEl*(trans(h,ml2)*(sr*rl+sm*ml)+multi(h,ml2)*(sr+sm));
  S+=V*f*(1.-st)/max(ex,vec3(1e-9)); V*=st; }
 S+=uBase*(1.+.6*exp(-el*6.));
 S=mix(S,uNub.rgb*(.86+.5*sin(el))*(1.+.35*pow(max(cs,0.),4.)),uNub.a);
 S=mix(S,uPo.rgb*(1.05-.35*sin(el))*(1.+.8*pow(max(cs,0.),6.)),uPo.a);
 gl_FragColor=vec4(min(S,vec3(500.)),1.); }` });
}
