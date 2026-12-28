// Bichos pequenos em volta do jogador, com rotina simples, sem combate nem colisão:
// corvos e abutres rondam, pousam e voam quando alguém chega; lagartos e lebres andam, param e fogem;
// borboletas de dia, vaga-lumes de noite. Instanciado: 4 chamadas de desenho.
import * as THREE from 'three';
const tri = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
// asas com ponta em y=1: a escala em y vira a batida
const ASAS = () => tri([0, 0, .25, -1, 1, -.05, 0, 0, -.15, 0, 0, .25, 0, 0, -.15, 1, 1, -.05, 0, 0, .45, -.09, 0, -.4, .09, 0, -.4]);
function bicho() { // corpo, cabeça e cauda em octaedros
  const P = [], oct = (x, y, z, a, b, c) => { const g = new THREE.OctahedronGeometry(1); g.scale(a, b, c); g.translate(x, y, z); P.push(...g.attributes.position.array); };
  oct(0, .12, 0, .1, .09, .24); oct(0, .18, .25, .06, .06, .09); oct(0, .09, -.34, .025, .025, .2);
  for (const x of [-.09, .09]) for (const z of [-.12, .13]) oct(x, .04, z, .025, .05, .04);
  return tri(P);
}
const AVE = { campina: ['#17151a', .55], floresta: ['#141316', .5], picos: ['#2b2622', .8], brasas: ['#1a1210', .9], deserto: ['#4a3728', 1.25], pantano: ['#1d201c', .55], costa: ['#d8d8d2', .6] };
const CHAO = { campina: ['#8a7358', 1.1], floresta: ['#6b5440', 1], deserto: ['#a8874e', .9], brasas: ['#3a1e14', 1], picos: ['#d9d6cf', 1], pantano: ['#46523a', 1], costa: ['#8d8570', .9] };
export class Vida {
  constructor(d) {
    this.d = d; this.t = 0; const k = { baixa: .5, media: .75, alta: 1 }[d.q.nivel] || .75;
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
    const faz = (g, n, m = mat()) => { const x = new THREE.InstancedMesh(g, m, n); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, new THREE.Color()); x.count = 0; d.g.add(x); return x; };
    this.aves = faz(ASAS(), Math.round(10 * k)); this.chao = faz(bicho(), Math.round(10 * k)); this.borb = faz(ASAS(), Math.round(24 * k), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.luz = faz(new THREE.OctahedronGeometry(.035), Math.round(60 * k), new THREE.MeshBasicMaterial({ color: '#d8ff7a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.b = []; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  _nasce(f, r0, r1) { const t = this.d.terreno; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, y = t.altura(x, z); if (!(t.agua(x, z) > y - .1) && !t.lava?.(x, z)) return { x, y, z, a: Math.random() * 6.283, e: Math.random(), t: Math.random() * 20, medo: 0 }; } return null; }
  _lista(nome, n, f, r0, r1, longe) { const L = this[nome + '_'] ||= []; for (let i = 0; i < n; i++) { const b = L[i]; if (!b || (b.x - f.x) ** 2 + (b.z - f.z) ** 2 > longe * longe) L[i] = this._nasce(f, r0, r1); } return L; }
  _poe(m, x, y, z, ry, sx, sy, sz, cor) { const o = this.o, i = m.count++; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (cor) m.setColorAt(i, cor); }
  atualizar(dt, camera, f, noite) {
    this.t += dt; const t = this.t, T = this.d.terreno, reg = T.bioma?.(f.x, f.z) || 'campina', dia = noite < .5, M = [this.aves, this.chao, this.borb, this.luz]; for (const m of M) m.count = 0;
    if (dia) {
      // aves: rondam em grupo; de tempos em tempos descem para pousar, e sobem se o jogador chega perto
      const [ca, ea] = AVE[reg]; this.c.set(ca);
      for (const b of this._lista('av', this.aves.instanceMatrix.count, f, 25, 80, 150)) {
        if (!b) continue; b.t += dt; const perto = (b.x - f.x) ** 2 + (b.z - f.z) ** 2 < 144; if (perto) b.medo = 6; b.medo -= dt;
        const pousa = b.medo <= 0 && (b.t % 40) > 28, alvo = pousa ? 0 : 1; b.h = (b.h ?? 1) + Math.max(-dt * .25, Math.min(dt * .4, alvo - (b.h ?? 1)));
        const h = b.h * b.h * (3 - 2 * b.h), w = (b.t * .28 + b.e * 6) * (b.e < .5 ? 1 : -1), R = 6 + b.e * 9, x = b.x + Math.cos(w) * R * h, z = b.z + Math.sin(w) * R * h;
        const y = T.altura(x, z) + .12 * ea + h * (9 + b.e * 9) * (reg === 'deserto' ? 1.5 : 1), voa = b.h > .03, bat = voa ? Math.sin(t * (reg === 'deserto' ? 3 : 9) + b.e * 9) * (reg === 'deserto' ? .18 : .45) + .1 : .12;
        this._poe(this.aves, x, y, z, voa ? -w + (b.e < .5 ? 0 : Math.PI) : b.a, ea * (voa ? 1 : .35), ea * bat, ea, this.c);
      }
      // bichos do chão: andam um pouco, param para comer, fogem do jogador
      const [cc, ec] = CHAO[reg]; this.c.set(cc);
      for (const b of this._lista('ch', this.chao.instanceMatrix.count, f, 10, 45, 60)) {
        if (!b) continue; b.t += dt; const dx = b.x - f.x, dz = b.z - f.z; if (dx * dx + dz * dz < 36) { b.medo = 1.6; b.a = Math.atan2(dx, dz); } b.medo -= dt;
        const anda = b.medo > 0 ? 6 : (b.t % 6) < 1.8 ? 1.1 : 0; if (anda) { if (b.medo <= 0) b.a += Math.sin(b.t * 2 + b.e * 9) * dt * 2; const x = b.x + Math.sin(b.a) * anda * dt, z = b.z + Math.cos(b.a) * anda * dt, y = T.altura(x, z); if (T.agua(x, z) > y - .1) b.a += 2; else { b.x = x; b.z = z; b.y = y; } }
        const e = ec * (.7 + .5 * b.e), salto = anda && (reg === 'campina' || reg === 'floresta') ? Math.abs(Math.sin(b.t * 11)) * .1 : 0; this._poe(this.chao, b.x, b.y + salto, b.z, b.a, e, e, e, this.c);
      }
      if (reg === 'campina' || reg === 'floresta' || reg === 'costa') for (const b of this._lista('bo', this.borb.instanceMatrix.count, f, 3, 22, 30)) {
        if (!b) continue; const x = b.x + Math.sin(t * .7 + b.e * 20) * 1.4, z = b.z + Math.cos(t * .5 + b.e * 31) * 1.4; this.c.setHSL(b.e < .4 ? .12 : b.e < .7 ? .58 : .02, .8, b.e < .2 ? .85 : .55);
        this._poe(this.borb, x, b.y + .7 + .4 * Math.sin(t * 1.9 + b.e * 9), z, b.a + Math.sin(t + b.e) * 2, .09, .09 * Math.sin(t * 17 + b.e * 50), .12, this.c);
      }
    } else if (reg !== 'picos' && reg !== 'deserto') {
      for (const b of this._lista('lu', this.luz.instanceMatrix.count, f, 3, 30, 38)) {
        if (!b) continue; const s = Math.max(.15, Math.sin(t * 2 + b.e * 40)); this.c.set(reg === 'brasas' ? '#ff7a2a' : reg === 'pantano' ? '#7affc8' : '#d8ff7a');
        this._poe(this.luz, b.x + Math.sin(t * .4 + b.e * 20), b.y + .4 + b.e * 1.8 + .3 * Math.sin(t * .9 + b.e * 9), b.z + Math.cos(t * .3 + b.e * 17), 0, s, s, s, this.c);
      }
    }
    this.luz.material.color.set('#ffffff'); for (const m of M) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
