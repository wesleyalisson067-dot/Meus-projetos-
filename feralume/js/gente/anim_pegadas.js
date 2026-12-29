// Pegadas e passos por terreno: chamado a cada pisada (Animador.aoPisar). Marcas somem sozinhas.
import * as THREE from 'three';
// opacidade e cor da marca; solo duro (pedra, madeira, grama) não marca
const MARCA = { terra: [.34, 0x2a1d10], areia: [.3, 0x5a4426], neve: [.4, 0x5d7186], lama: [.55, 0x1c1208], cinza: [.4, 0x1c1a18] };
const POEIRA = new Set(['terra', 'areia', 'cinza', 'neve']);
const N = 40, VIDA = 14;
export class Pegadas {
  constructor(cena) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.filter = 'blur(2px)';
    for (const [x, y, rx, ry] of [[16, 22, 10, 16], [16, 49, 8, 9]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
    const tex = new THREE.CanvasTexture(c), geo = new THREE.PlaneGeometry(.13, .29).rotateX(-Math.PI / 2);
    this.l = Array.from({ length: N }, () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ alphaMap: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; cena.add(m); return { m, t: 0, a: 0 }; });
    this.i = 0;
  }
  marcar(x, y, z, ry, solo) {
    const s = MARCA[solo]; if (!s) return; const q = this.l[this.i++ % N]; q.a = s[0]; q.t = VIDA; q.m.material.color.setHex(s[1]); q.m.material.opacity = q.a; q.m.position.set(x, y + .012, z); q.m.rotation.y = ry + Math.PI; q.m.visible = true;
  }
  atualizar(dt) { for (const q of this.l) if (q.t > 0) { q.t -= dt; q.m.material.opacity = q.a * Math.min(1, Math.max(0, q.t) / 4); if (q.t <= 0) q.m.visible = false; } }
}
const V = new THREE.Vector3();
export function pisar(jog, lado, forca) {
  const J = jog.J, P = jog.pessoa, pe = P?.esq?.o?.['foot_' + lado]; if (!pe) return;
  pe.getWorldPosition(V); const c = jog.F.chao(V.x, V.z, jog.pos.y + .4, .05), solo = jog.raso > .03 ? 'agua' : c.solo;
  J.som?.passo?.(solo, forca * (jog.agachado ? .35 : 1), V);
  if (solo === 'agua') return void J.fx?.respingo?.({ x: V.x, y: c.y + jog.raso, z: V.z }, .12 + forca * .2);
  if (!c.corpo && J.cena) (jog.pegadas ||= new Pegadas(J.cena)).marcar(V.x, c.y, V.z, jog.ry, solo);
  if (forca > .8 && POEIRA.has(solo)) J.fx?.poeira?.({ x: V.x, y: c.y, z: V.z }, solo, .12);
}
