// Arreio do cavalo domado: manta de lã, sela de couro com arção e patilha, barrigueira e estribos. Origem = ponto da sela no dorso.
import * as THREE from 'three';
let pecas, estribos;
const correia = (a, b, larg) => { const d = b.clone().sub(a), g = new THREE.BoxGeometry(.012, d.length(), larg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
// folha curvada sobre o dorso: a = meia abertura (rad), r = raio, c = comprimento, topo(z) = altura extra ao longo do dorso
function folha(r, a, c, esp, topo, nx = 20, nz = 14) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) * 2, t = u * a, k = Math.max(0, 1 - Math.abs(u) * 1.7), R = r + esp + topo(v) * k; p.setXYZ(i, Math.sin(t) * R * .92, Math.cos(t) * R - r, -v * c / 2 * (1 - .12 * Math.abs(u) ** 3)); }
  g.computeVertexNormals(); return g;
}
function pano() { // manta listrada, desenhada uma vez
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#6d2420'; x.fillRect(0, 0, 128, 128);
  for (const [y, h, k] of [[6, 5, '#d2b068'], [16, 3, '#2c1a18'], [104, 3, '#2c1a18'], [116, 5, '#d2b068']]) { x.fillStyle = k; x.fillRect(0, y, 128, h); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 230 : 0},${i % 2 ? 200 : 0},.05)`; x.fillRect(Math.random() * 128, Math.random() * 128, 3, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function criarSela() {
  pecas ||= (() => {
    const couro = new THREE.MeshStandardMaterial({ color: '#4a2a16', roughness: .55, side: THREE.DoubleSide }), escuro = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: .7, side: THREE.DoubleSide }), ferro = new THREE.MeshStandardMaterial({ color: '#8b8880', roughness: .4, metalness: .85 }), la = new THREE.MeshStandardMaterial({ map: pano(), roughness: .95, side: THREE.DoubleSide });
    const lista = [
      [folha(.36, 1.4, .92, .042, () => 0), la, 0, -.04],
      [folha(.36, .95, .56, .064, v => .02 + .1 * Math.abs(v) ** 3), couro, 0, .02],
      [folha(.36, 2.2, .13, .05, () => 0), escuro, 0, .06],
    ];
    lista.couroEscuro = escuro; lista.ferro = ferro; return lista;
  })();
  estribos ||= [-1, 1].flatMap(s => [[correia(new THREE.Vector3(s * .29, -.06, .06), new THREE.Vector3(s * .375, -.34, .1), .045), pecas.couroEscuro], [correia(new THREE.Vector3(s * .375, -.34, .1), new THREE.Vector3(s * .34, -.525, .135), .028), pecas.couroEscuro],
    [new THREE.TorusGeometry(.078, .012, 6, 12, Math.PI).translate(s * .336, -.605, .135), pecas.ferro], [new THREE.BoxGeometry(.165, .02, .085).translate(s * .336, -.612, .135), pecas.ferro]]);
  const g = new THREE.Group(), E = new THREE.Group(); for (const [geo, m, y, z] of pecas) { const k = new THREE.Mesh(geo, m); k.position.set(0, y, z); k.castShadow = true; g.add(k); }
  for (const [geo, m] of estribos) { const k = new THREE.Mesh(geo, m); k.castShadow = true; E.add(k); } g.add(E);
  g.userData.ajustar = e => E.scale.set(1, e, 1); // estribo sobe para o pé de quem é menor
  return g;
}
