import * as THREE from 'three';

/** Textura de fibra de carbono (trama twill 2x2) gerada em canvas — nenhum asset externo. */
function carbonCanvas(size = 512, cells = 32) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const s = size / cells;
  g.fillStyle = '#0b0b0c';
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      // twill: a direção do fio alterna em diagonal
      const horiz = ((x + y) >> 1) % 2 === 0;
      const grad = horiz ? g.createLinearGradient(0, y * s, 0, y * s + s) : g.createLinearGradient(x * s, 0, x * s + s, 0);
      grad.addColorStop(0, '#0d0d0f');
      grad.addColorStop(0.5, horiz ? '#2c2c31' : '#1c1c20');
      grad.addColorStop(1, '#0d0d0f');
      g.fillStyle = grad;
      g.fillRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1);
    }
  }
  return c;
}

export function createMaterials(maxAnisotropy = 4) {
  const carbonTex = new THREE.CanvasTexture(carbonCanvas());
  carbonTex.colorSpace = THREE.SRGBColorSpace;
  carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping;
  carbonTex.repeat.set(3, 3);
  carbonTex.anisotropy = maxAnisotropy;

  const carbonRough = new THREE.CanvasTexture(carbonCanvas(256, 32));
  carbonRough.wrapS = carbonRough.wrapT = THREE.RepeatWrapping;
  carbonRough.repeat.set(3, 3);

  return {
    // pintura: preto "nero" metálico com verniz (clearcoat) — os reflexos desenham a forma
    paint: new THREE.MeshPhysicalMaterial({
      color: 0x16161a,
      metalness: 0.55,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.25,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x020203,
      metalness: 0.2,
      roughness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0,
      envMapIntensity: 1.6,
    }),
    carbon: new THREE.MeshPhysicalMaterial({
      map: carbonTex,
      roughnessMap: carbonRough,
      metalness: 0.35,
      roughness: 0.45,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.1,
    }),
    tire: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.85, metalness: 0 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x2a2b30, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x55565c, metalness: 1, roughness: 0.42 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: 0xd0101a, metalness: 0.1, roughness: 0.25, clearcoat: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.9, metalness: 0 }),
    intake: new THREE.MeshStandardMaterial({ map: carbonTex, color: 0x2a2a2a, roughness: 0.85, metalness: 0.1, envMapIntensity: 0.12 }),
    // luzes: cores acima de 1.0 (HDR) para alimentar o bloom
    headlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(0), toneMapped: false }),
    redLight: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1020).multiplyScalar(0), toneMapped: false }),
    accent: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1020).multiplyScalar(0), toneMapped: false }),
  };
}
