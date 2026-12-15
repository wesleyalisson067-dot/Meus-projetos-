import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

function radialTexture(stops, size = 256, sx = 1, sy = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  g.scale(sx, sy);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, size / 2);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(-size, -size, size * 2, size * 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Ambiente de estúdio usado só para REFLEXOS (PMREM): softboxes brancos longos
 * em cima e faixas vermelhas nas laterais. São esses reflexos que desenham as
 * curvas da carroceria preta — como numa sessão de fotos de supercarro.
 */
function studioEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x000000);
  const box = (w, h, color, pos, rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.rotation.set(...rot);
    env.add(m);
  };
  box(2.2, 14, hdr(0xffffff, 3.2), [0, 6, 0], [Math.PI / 2, 0, 0]); // faixa principal no teto
  box(1, 14, hdr(0xffffff, 1.6), [-3.2, 5.5, 0], [Math.PI / 2, 0.35, 0]);
  box(1, 14, hdr(0xffffff, 1.6), [3.2, 5.5, 0], [Math.PI / 2, -0.35, 0]);
  box(14, 1.2, hdr(0xff1a24, 3.5), [0, 1.2, -9], [0, 0, 0]); // vermelho atrás
  box(14, 0.6, hdr(0xff1a24, 2.5), [-9, 0.8, 0], [0, Math.PI / 2, 0]);
  box(14, 0.6, hdr(0xff1a24, 2.5), [9, 0.8, 0], [0, Math.PI / 2, 0]);
  box(6, 0.8, hdr(0xffffff, 1.2), [0, 2.2, 9], [0, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  return rt.texture;
}

export function buildStage(scene, renderer, q) {
  scene.background = new THREE.Color(0x000000);
  scene.environment = studioEnvironment(renderer);
  scene.fog = new THREE.FogExp2(0x000000, 0.055);

  // ---------- piso ----------
  let reflector = null;
  if (q.reflections) {
    reflector = new Reflector(new THREE.PlaneGeometry(30, 30), {
      textureWidth: Math.round(window.innerWidth * Math.min(window.devicePixelRatio, 1.5) * 0.5),
      textureHeight: Math.round(window.innerHeight * Math.min(window.devicePixelRatio, 1.5) * 0.5),
      color: 0x7a7a80,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = -0.002;
    scene.add(reflector);
  }
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x070708,
    roughness: 0.42,
    metalness: 0.1,
    transparent: !!reflector,
    opacity: reflector ? 0.84 : 1,
    envMapIntensity: 0.35,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // ---------- anéis de luz no chão ----------
  const ringMat = new THREE.MeshBasicMaterial({ color: hdr(0xff1626, 0), toneMapped: false, transparent: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.13, 160), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.004;
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(3.45, 3.46, 160), ringMat);
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.004;
  scene.add(ring, ring2);

  // brilho vermelho no piso sob o carro
  const poolMat = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, 'rgba(255,30,40,0.9)'], [0.4, 'rgba(255,20,30,0.25)'], [1, 'rgba(0,0,0,0)']]),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.006;
  scene.add(pool);

  // ---------- brilho de fundo (sempre atrás do carro, do ponto de vista da câmera) ----------
  const glowMat = new THREE.SpriteMaterial({
    map: radialTexture([[0, 'rgba(255,40,50,1)'], [0.25, 'rgba(200,10,20,0.45)'], [1, 'rgba(0,0,0,0)']], 256, 1.6, 0.7),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    opacity: 0,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.scale.set(34, 16, 1);
  scene.add(glow);

  // ---------- feixe de luz volumétrico (cone) ----------
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(0xff2030) }, uOpacity: { value: 0 } },
    vertexShader: `
      varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){
        vY = uv.y;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){
        float edge = pow(1.0 - abs(dot(vN, vV)), 1.6);
        float fall = smoothstep(0.0, 0.9, vY) * (1.0 - smoothstep(0.92, 1.0, vY));
        gl_FragColor = vec4(uColor, (1.0 - edge) * fall * uOpacity * 0.09);
      }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 3.4, 9, 64, 1, true), beamMat);
  beam.position.y = 4.5;
  scene.add(beam);

  // ---------- partículas (poeira no ar) — só se movem com o scroll ----------
  // Pontos redondos e suaves; somem perto da câmera (sem "quadrados" gigantes).
  const N = q.high ? 900 : 450;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    let x, y, z;
    do {
      x = (rnd() - 0.5) * 20;
      y = rnd() * 5;
      z = (rnd() - 0.5) * 20;
    } while (Math.hypot(x, z) < 3.2 && y < 1.9); // fora do volume do carro (cilindro: vale com a rotação)
    pos.set([x, y, z], i * 3);
    const red = rnd() < 0.65;
    col.set(red ? [1, 0.12, 0.16] : [0.9, 0.9, 0.95], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: { uOpacity: { value: 0 }, uScale: { value: 1 } },
    vertexShader: `
      uniform float uScale; varying vec3 vC; varying float vA;
      void main(){
        vC = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        vA = smoothstep(1.2, 3.0, d) * (1.0 - smoothstep(12.0, 20.0, d));
        gl_PointSize = clamp(uScale * 7.0 / d, 1.0, 6.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uOpacity; varying vec3 vC; varying float vA;
      void main(){
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vC * 0.8, a * vA * uOpacity);
      }`,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // ---------- luzes ----------
  const key = new THREE.SpotLight(0xffffff, 0, 30, 0.55, 1, 1.2);
  key.position.set(0, 7, 1.5);
  key.target.position.set(0, 0, 0);
  scene.add(key, key.target);

  const redFront = new THREE.PointLight(0xff1424, 0, 14, 1.6);
  redFront.position.set(0, 1.1, 4.2);
  scene.add(redFront);

  const rimL = new THREE.SpotLight(0xff1424, 0, 24, 0.45, 0.8, 1.3);
  rimL.position.set(-5, 4.2, -4.5);
  const rimR = new THREE.SpotLight(0xff1424, 0, 24, 0.45, 0.8, 1.3);
  rimR.position.set(5, 4.2, -4.5);
  scene.add(rimL, rimR, rimL.target, rimR.target);

  const hemi = new THREE.HemisphereLight(0x8890a0, 0x000000, 0);
  scene.add(hemi);

  return {
    floor,
    reflector,
    ring,
    ring2,
    beam,
    ringMat,
    poolMat,
    glow,
    glowMat,
    beamMat,
    dust,
    dustMat,
    lights: { key, redFront, rimL, rimR, hemi },
  };
}

/** Sombra de contato (textura pré-desfocada) — barata e convincente. */
export function contactShadow() {
  const tex = radialTexture([[0, 'rgba(0,0,0,0.95)'], [0.55, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']], 256, 0.55, 1);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 6.4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.008;
  return m;
}
