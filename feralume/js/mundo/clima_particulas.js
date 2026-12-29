// Chuva, neve, cinza, brasa, areia, poeira ao sol, respingos e o desenho do raio. Tudo animado na placa de vídeo, 1 desenho por tipo.
import * as THREE from 'three';
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
// tipo: n, caixa(m), queda(m/s), arrasto do vento, tamanho, risco (1 = estica na velocidade), giro (turbulência), macio
const TIPOS = {
  chuva: { n: 4200, cx: [26, 16, 26], queda: 9.5, ar: .42, tam: .0065, risco: .075, giro: 0, a: .34 },
  neve: { n: 3000, cx: [26, 14, 26], queda: 1.15, ar: .75, tam: .034, risco: .006, giro: .5, a: .95 },
  cinza: { n: 1300, cx: [26, 14, 26], queda: .55, ar: .8, tam: .02, risco: .004, giro: .8, a: .85 },
  brasa: { n: 420, cx: [30, 13, 30], queda: -.75, ar: .8, tam: .017, risco: .018, giro: 1.3, a: 1 },
  areia: { n: 2400, cx: [30, 9, 30], queda: .5, ar: 1.05, tam: .011, risco: .05, giro: .7, a: .5 },
  poeira: { n: 260, cx: [13, 6, 13], queda: .02, ar: .1, tam: .006, risco: 0, giro: .35, a: .55 },
};
const VS = /* glsl */`attribute vec4 semente; uniform vec3 uCx,uDes,uVel; uniform float uTam,uRis,uGiro,uT; varying vec2 vP; varying float vA,vS;
void main(){ vec3 s=semente.xyz*uCx+uDes; s+=vec3(sin(uT*(.7+semente.w)+semente.x*40.),sin(uT*.9+semente.w*30.)*.5,cos(uT*(.6+semente.w*.8)+semente.z*40.))*uGiro;
 vec3 rel=mod(s-cameraPosition,uCx)-.5*uCx; vec3 w=cameraPosition+rel; float d=length(rel); vec3 V=rel/max(d,.001); vec3 vel=uVel*(.8+.4*semente.w);
 vec3 eixo=normalize(vel+vec3(0.,-1e-4,0.)); vec3 lado=normalize(cross(eixo,V)); vec3 alto=uRis>0.03?eixo:normalize(cross(V,lado)); float comp=uTam+length(vel)*uRis; float larg=max(uTam*(.6+.8*semente.w),d*.0009);
 if(uRis<=.03) comp=larg+length(vel)*uRis*.5;
 w+=lado*position.x*larg+alto*position.y*comp; vP=position.xy*2.; vS=semente.w; vec3 b=abs(rel)/(.5*uCx); vA=(1.-smoothstep(.7,1.,max(b.x,max(b.y,b.z))))*smoothstep(.35,1.1,d)*min(1.,uTam*(.6+.8*semente.w)/(d*.0009)*1.4);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const FS = /* glsl */`uniform vec3 uCor; uniform float uA,uT,uFogo; varying vec2 vP; varying float vA,vS;
void main(){ float r=dot(vP,vP); float m=uFogo<0.?(1.-vP.x*vP.x)*(1.-pow(abs(vP.y),3.)):smoothstep(1.,.15,r); vec3 c=uCor; if(uFogo>.5) c*=(.35+.65*pow(.5+.5*sin(uT*(5.+9.*vS)+vS*60.),2.))*mix(vec3(1.,.55,.3),vec3(1.),vS); else c*=.75+.5*vS;
 gl_FragColor=vec4(c,m*uA*vA); if(gl_FragColor.a<.004) discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
class Enxame {
  constructor(nome, q) {
    const t = this.t = TIPOS[nome], n = this.n = Math.max(40, Math.round(t.n * q.particulas)), g = quad(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('semente', new THREE.InstancedBufferAttribute(a, 4));
    this.u = { uCx: { value: new THREE.Vector3(...t.cx) }, uDes: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uTam: { value: t.tam }, uRis: { value: t.risco }, uGiro: { value: t.giro }, uT: { value: 0 }, uCor: { value: new THREE.Color() }, uA: { value: t.a }, uFogo: { value: nome === 'brasa' ? 1 : nome === 'chuva' || nome === 'areia' ? -1 : 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: nome === 'brasa' ? THREE.AdditiveBlending : THREE.NormalBlending })); this.m.frustumCulled = false; this.m.renderOrder = 30; this.m.name = 'clima_' + nome;
  }
  passo(dt, k, vento, cor) { const u = this.u, t = this.t; this.m.visible = k > .01; if (!this.m.visible) return; this.m.geometry.instanceCount = Math.max(1, this.n * Math.min(1, k) | 0); u.uVel.value.set(vento.x * t.ar, -t.queda, vento.z * t.ar); const d = u.uDes.value; d.addScaledVector(u.uVel.value, dt); d.set(d.x % t.cx[0], d.y % t.cx[1], d.z % t.cx[2]); u.uT.value = (u.uT.value + dt) % 6283; u.uCor.value.copy(cor); }
}
export class Particulas {
  constructor(cena, q) {
    this.g = new THREE.Group(); this.g.name = 'clima'; cena.add(this.g); this.q = q; this.e = {}; this.cor = new THREE.Color(); this.c2 = new THREE.Color();
    const n = this.nr = Math.max(24, Math.round(130 * q.particulas)), g = quad(); this.res = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-9), 4); this.res.setUsage(THREE.DynamicDrawUsage); g.setAttribute('semente', this.res); this.ir = 0; this.ac = 0; this.tr = 0;
    this.ur = { uT: { value: 0 }, uCor: { value: new THREE.Color() } };
    this.mr = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.ur, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 semente; uniform float uT; varying vec2 vP; varying float vT; void main(){ float t=(uT-semente.w)/.32; vT=t; vP=position.xy*2.; vec3 w=semente.xyz; vec4 mv=viewMatrix*vec4(w,1.); float s=t<0.||t>1.?0.:.09+.1*t; mv.xy+=vec2(position.x,position.y*.8+.36)*s; mv.z+=.03; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCor; varying vec2 vP; varying float vT; void main(){ float t=vT; vec2 p=vec2(vP.x,vP.y*.5+.5); float a=0.; for(int i=0;i<6;i++){ float f=float(i)*.4-1.; vec2 c=vec2(f*(.2+.75*t),4.*t*(1.-t)*(.62+.38*sin(float(i)*2.4))*.85+.04); a+=smoothstep(.12,.02,length((p-c)*vec2(1.,1.))); } a+=smoothstep(.1,.0,abs(length(vP*vec2(1.,3.6)+vec2(0.,3.2))-t*.95))*.55*(1.-t); a*=(1.-t)*.6; if(a<.01) discard; gl_FragColor=vec4(uCor,min(a,.8));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); this.mr.frustumCulled = false; this.mr.renderOrder = 31; this.g.add(this.mr); this.mr.visible = false;
    // raio
    this.rg = new THREE.BufferGeometry(); this.rp = new Float32Array(420 * 6 * 3); this.rg.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage)); this.rm = new THREE.Mesh(this.rg, new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform float k; void main(){ gl_FragColor=vec4(vec3(.72,.8,1.)*70.*k,min(1.,k));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); this.rm.frustumCulled = false; this.rm.visible = false; this.rm.renderOrder = 29; this.g.add(this.rm);
  }
  enx(n) { return this.e[n] ||= (() => { const e = new Enxame(n, this.q); this.g.add(e.m); return e; })(); }
  // amb: radiância média do céu (Color); alt(x,z) altura do chão
  atualizar(dt, v, brasaBio, vento, amb, solCor, foco, alt, dentro) {
    this.g.visible = dentro < .6 || this.rm.visible; const f = 1 - dentro, c = this.cor;
    const P = (n, k, cor) => { k *= f; if (k > .01 || this.e[n]) this.enx(n).passo(dt, k, vento, cor); };
    P('chuva', v.chuva, c.copy(amb).multiplyScalar(1.55 + .5 * v.raio));
    // tempestade: aguaceiro em rajadas, gotas longas e deitadas pelo vento
    const ch = this.e.chuva; if (ch) { const t = v.raio || 0; ch.u.uRis.value = TIPOS.chuva.risco * (1 + .85 * t); ch.u.uTam.value = TIPOS.chuva.tam * (1 + .45 * t); ch.u.uA.value = TIPOS.chuva.a * (1 + .25 * t); ch.u.uVel.value.x = vento.x * TIPOS.chuva.ar * (1 + 1.8 * t); ch.u.uVel.value.z = vento.z * TIPOS.chuva.ar * (1 + 1.8 * t); } P('neve', v.neve, c.copy(amb).multiplyScalar(1.7).addScalar(.0)); P('cinza', v.cinza, c.copy(amb).multiplyScalar(.45)); P('brasa', Math.min(1, v.brasa + brasaBio), c.setRGB(14, 4.2, .8));
    P('areia', v.areia, c.copy(amb).multiplyScalar(1.2)); P('poeira', v.poeira * Math.min(1, solCor.r * .4), c.copy(solCor).multiplyScalar(.11).add(this.c2.copy(amb).multiplyScalar(.3)));
    const k = v.chuva * f; this.mr.visible = k > .02; this.tr += dt; if (this.tr > 1000) { this.tr = 0; this.res.array.fill(-9); this.res.needsUpdate = true; } if (this.mr.visible && alt) { this.ur.uT.value = this.tr; this.ur.uCor.value.copy(amb).multiplyScalar(1.5); this.ac += dt * this.nr / .34 * k; let n = Math.min(this.nr, this.ac | 0); this.ac -= n; if (n) { for (; n--;) { const r = 1 + Math.sqrt(Math.random()) * 9, a = Math.random() * 6.283, x = foco.x + Math.cos(a) * r, z = foco.z + Math.sin(a) * r; this.res.setXYZW(this.ir, x, alt(x, z), z, this.tr + Math.random() * dt); this.ir = (this.ir + 1) % this.nr; } this.res.needsUpdate = true; } }
  }
  // desenha um raio ramificado entre a nuvem e o chão
  raio(a, b, cam) {
    const p = this.rp; let n = 0; const T = THREE.Vector3, L = new T(), D = new T(), m = new T().addVectors(a, b).multiplyScalar(.5).sub(cam.position).normalize(), max = 420;
    const seg = (x, y, w0, w1) => { if (n >= max) return; D.subVectors(y, x); L.crossVectors(D, m).normalize(); const o = n++ * 18, q = [x.x - L.x * w0, x.y - L.y * w0, x.z - L.z * w0, x.x + L.x * w0, x.y + L.y * w0, x.z + L.z * w0, y.x + L.x * w1, y.y + L.y * w1, y.z + L.z * w1]; p.set(q, o); p.set([q[0], q[1], q[2], q[6], q[7], q[8], y.x - L.x * w1, y.y - L.y * w1, y.z - L.z * w1], o + 9); };
    const ramo = (x, y, w, nv, gal) => { const c = x.distanceTo(y), N = Math.max(4, 1 << nv); let q = [x, y]; for (let s = c * .16; q.length < N + 1; s *= .54) { const r = [q[0]]; for (let i = 1; i < q.length; i++) { const h = new T().addVectors(q[i - 1], q[i]).multiplyScalar(.5); h.x += (Math.random() - .5) * s * 2; h.y += (Math.random() - .5) * s * .8; h.z += (Math.random() - .5) * s * 2; r.push(h, q[i]); } q = r; } for (let i = 1; i < q.length; i++) { const k = (i - 1) / q.length; seg(q[i - 1], q[i], w * (1 - k * .5), w * (1 - (k + 1 / q.length) * .5)); if (gal && Math.random() < .13 && i < q.length * .85) { const e = new T().subVectors(q[i], q[i - 1]).normalize().multiplyScalar(c * (.1 + Math.random() * .22)); e.x += (Math.random() - .5) * c * .28; e.z += (Math.random() - .5) * c * .28; e.y = -Math.abs(e.y) * .8; ramo(q[i], e.add(q[i]), w * .4, nv - 2, gal - 1); } } };
    ramo(a, b, Math.max(.35, a.distanceTo(cam.position) * .0024), 6, 3); this.rg.setDrawRange(0, n * 6); this.rg.attributes.position.needsUpdate = true;
  }
}
