// Jato de fogo, gelo, veneno ou água saído da boca. 1 chamada de desenho, só visível enquanto há partículas. Partículas em espaço de mundo.
import * as THREE from 'three';
const _p = new THREE.Vector3, _d = new THREE.Vector3, _q = new THREE.Quaternion;
export const TINTAS = { fogo: ['#fff1b8', '#ff7a14', '#5a0d02', '#0b0908'], gelo: ['#ffffff', '#9fe0ff', '#3a7fb8', '#c8dce8'], veneno: ['#e8ffa0', '#7fc228', '#26460c', '#1c2a10'], agua: ['#ffffff', '#a8d4dc', '#3f7480', '#8fb0b4'], roxo: ['#ffe0ff', '#b05cff', '#3b0f6b', '#140a1c'] };
export class Sopro {
  constructor(tipo = 'fogo', n = 110) {
    this.n = n; const g = new THREE.InstancedBufferGeometry; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.a); g.setAttribute('iV', this.b); g.instanceCount = n;
    const c = TINTAS[tipo].map(x => new THREE.Color(x)); this.gas = tipo === 'fogo' || tipo === 'roxo'; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { c0: { value: c[0] }, c1: { value: c[1] }, c2: { value: c[2] }, c3: { value: c[3] }, uAd: { value: this.gas ? 1 : 0 } },
      vertexShader: `attribute vec4 iP;attribute vec2 iV;varying vec2 u;varying float v,s;void main(){u=position.xy;v=iV.x;s=iV.y;float a=s*6.28+v*2.*(s-.5);vec4 p=viewMatrix*vec4(iP.xyz,1.);p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*iP.w*step(v,.999);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 u;varying float v,s;uniform vec3 c0,c1,c2,c3;uniform float uAd;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float r=length(u);if(r>1.||v>=1.)discard;vec2 q=u*1.7+s*37.;float f=n(q*1.3+v*1.5)*.55+n(q*3.1-v*3.)*.3+n(q*6.7)*.15;float d=smoothstep(.95,.1,r+(.5-f)*1.1);float t=clamp(v*1.25+(.5-f)*.7+r*.25,0.,1.);vec3 c=t<.3?mix(c0*2.2,c1*1.7,t/.3):t<.62?mix(c1*1.7,c2,(t-.3)/.32):mix(c2,c3,(t-.62)/.38);float al=d*(1.-smoothstep(.55,1.,v))*mix(.75,.55,uAd);float so=mix(1.,smoothstep(.45,.85,t),uAd);gl_FragColor=vec4(c*al,al*mix(.25,1.,so));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); m.toneMapped = true;
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; this.vel = new Float32Array(n * 3); this.vida = new Float32Array(n).fill(9); this.dur = new Float32Array(n).fill(1); this.k = 0; this.ac = 0; for (let i = 0; i < n; i++) this.b.setXY(i, 1, Math.random());
  }
  // origem: Object3D na boca; dir: vetor de mundo; esc: escala do bicho; ligado: 0..1
  atualizar(dt, origem, dir, esc, ligado, alcance = 9) {
    const P = this.a.array, V = this.vel; let vivo = 0; if (ligado > 0) { origem.getWorldPosition(_p); this.ac += dt * this.n * 1.5 * ligado; const vv = alcance * esc * 1.9; while (this.ac > 1) { this.ac--; const i = this.k = (this.k + 1) % this.n, j = i * 4, f = Math.random() * dt; P[j] = _p.x + dir.x * vv * f; P[j + 1] = _p.y + dir.y * vv * f; P[j + 2] = _p.z + dir.z * vv * f; P[j + 3] = .1 * esc; const a = .11, w = .8 + Math.random() * .35; V[i * 3] = (dir.x + (Math.random() - .5) * a) * vv * w; V[i * 3 + 1] = (dir.y + (Math.random() - .5) * a) * vv * w; V[i * 3 + 2] = (dir.z + (Math.random() - .5) * a) * vv * w; this.vida[i] = 0; this.dur[i] = .55 + Math.random() * .4; } }
    for (let i = 0; i < this.n; i++) { if (this.vida[i] >= this.dur[i]) { this.b.setX(i, 1); continue; } vivo++; this.vida[i] += dt; const j = i * 4, l = i * 3, dr = Math.exp(-2.1 * dt), t = Math.min(1, this.vida[i] / this.dur[i]); V[l] *= dr; V[l + 1] = V[l + 1] * dr + (this.gas ? 1.8 : -5) * esc * dt * t; V[l + 2] *= dr; P[j] += V[l] * dt; P[j + 1] += V[l + 1] * dt; P[j + 2] += V[l + 2] * dt; if (this.y !== undefined && P[j + 1] < this.y + P[j + 3] * .3) { P[j + 1] = this.y + P[j + 3] * .3; V[l + 1] = Math.abs(V[l + 1]) * .15; } P[j + 3] = esc * (.09 + .85 * Math.pow(t, .8)); this.b.setX(i, t); }
    this.m.visible = vivo > 0; if (vivo) { this.a.needsUpdate = this.b.needsUpdate = true; } return vivo;
  }
  dispose() { this.m.geometry.dispose(); this.m.material.dispose(); this.m.removeFromParent(); }
}
// liga um Sopro a um monstro: chamado de `depois`. Usa o canal 'sopro' do ataque: [inicio, fim]
export function soprar(M, dt, tipo, alcance, tam = 1) {
  const A = M.atq, j = A?.a.sopro, on = j && A.t >= j[0] && A.t < j[1] ? 1 : 0; if (!on && !M.sop) return; if (!M.sop) { M.sop = new Sopro(j[2] || tipo); M.extras = [M.sop.m]; } if (!M.sop.m.parent && M.g.parent) M.g.parent.add(M.sop.m);
  const i = M.cab, m = M.mq[M.ix.mandibula ?? i]; _d.set(0, -.10, 1).applyQuaternion(_q.copy(M.mq[i]).slerp(m, .4)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, M.ry); if (on) M.g.updateMatrixWorld(true); M.sop.y = M.chao(M.g.position.x + _d.x * 4 * M.esc, M.g.position.z + _d.z * 4 * M.esc); if (!M.sop.atualizar(dt, M.boca, _d, M.esc * tam, on, alcance) && !on) M.sop.m.visible = false; M.dirSopro = (M.dirSopro || new THREE.Vector3).copy(_d);
}
