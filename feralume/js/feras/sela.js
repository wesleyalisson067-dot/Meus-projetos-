// Arreio do cavalo domado: manta de lã, sela de couro com arção e patilha, barrigueira e estribos. Origem = ponto da sela no dorso.
import * as THREE from 'three';
let pecas;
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
    return [
      [folha(.36, 1.4, .92, .022, () => 0), la, 0, -.04],
      [folha(.36, .95, .56, .045, v => .02 + .1 * Math.abs(v) ** 3), couro, 0, .02],
      [folha(.36, 2.2, .13, .032, () => 0), escuro, 0, .06],
      ...[-1, 1].flatMap(s => [[new THREE.BoxGeometry(.012, .42, .04).translate(s * .4, -.5, .08), escuro, 0, 0], [new THREE.TorusGeometry(.07, .011, 6, 14).rotateY(0).translate(s * .405, -.77, .08), ferro, 0, 0]]),
    ];
  })();
  const g = new THREE.Group(); for (const [geo, m, y, z] of pecas) { const k = new THREE.Mesh(geo, m); k.position.set(0, y, z); k.castShadow = true; g.add(k); } return g;
}
