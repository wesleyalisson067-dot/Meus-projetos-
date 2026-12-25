// Cenário: arena modernista à beira-mar, luz e céu.
import * as THREE from 'three';
import { GRID, HALF, CELL, LEVEL } from '../../shared/config.js';
import { MAP } from '../../shared/map.js';
import { rng } from '../../shared/player.js';
import { C, tiles, cobogo, floor, waves } from './palette.js';
import { wedge, bake } from './geometry.js';

export function buildScene(scene) {
  const horizon = new THREE.Color('#f6dfb8');
  scene.fog = new THREE.Fog(horizon, 90, 420);
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });

  // Luz
  const sun = new THREE.DirectionalLight('#fff0d2', 3.1);
  sun.position.set(34, 52, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 5, far: 140 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, new THREE.HemisphereLight('#cfe6ff', '#d9b98a', 1.75));

  // Céu
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: sun.position.clone().normalize() }, h: { value: horizon } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun; uniform vec3 h;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2))) * 43758.5); }
      float s(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(n(i),n(i+vec2(1,0)),f.x), mix(n(i+vec2(0,1)),n(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(h, vec3(.33,.63,.80), smoothstep(0.,.28,y)); c = mix(c, vec3(.06,.27,.53), smoothstep(.22,.95,y));
        vec2 p = v.xz / (y + .18) * 1.6; float k = s(p)*.55 + s(p*2.3)*.3 + s(p*5.)*.15;
        c = mix(c, vec3(1.,.97,.90), smoothstep(.56,.78,k) * smoothstep(.03,.25,y) * .75);
        float g = max(dot(v, sun), 0.); c += vec3(1.,.8,.5) * (pow(g, 900.)*2. + pow(g, 12.)*.16);
        gl_FragColor = vec4(c, 1.); 
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  // Mar e morros
  const sea = new THREE.Mesh(new THREE.CircleGeometry(520, 48), mat(C.sea));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -3.2;
  scene.add(sea);
  const r = rng(9), hill = new THREE.LatheGeometry([[0, 1], [0.16, 0.97], [0.34, 0.82], [0.5, 0.55], [0.68, 0.26], [1, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const hills = new THREE.InstancedMesh(hill, mat('#5f8f86'), 22), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283 + r() * 0.2, d = 230 + r() * 130, big = r();
    hills.setMatrixAt(i, M.compose(V.set(Math.cos(a) * d, -5, Math.sin(a) * d), Q, S.set(28 + big * 46, 14 + big * big * 66, 28 + big * 40)));
  }
  scene.add(hills);

  // Base da arena
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshLambertMaterial({ map: floor(GRID) }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const wave = waves(), ringMat = new THREE.MeshLambertMaterial({ map: wave }), R = 9;
  const uvScale = (g, w, d) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 6, (u.getY(i) * d) / 6); return g; };
  for (const [x, z, w, d] of [[0, HALF + R / 2, HALF * 2 + R * 2, R], [0, -HALF - R / 2, HALF * 2 + R * 2, R], [HALF + R / 2, 0, R, HALF * 2], [-HALF - R / 2, 0, R, HALF * 2]]) {
    const m = new THREE.Mesh(uvScale(new THREE.PlaneGeometry(w, d), w, d), ringMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, -0.04, z); m.receiveShadow = true;
    scene.add(m);
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + R * 2, 4, HALF * 2 + R * 2), mat(C.shade));
  base.position.y = -2.1; scene.add(base);
  const curbMat = mat(C.yellow);
  for (const [x, z, w, d] of [[0, HALF + 0.15, HALF * 2 + 0.6, 0.3], [0, -HALF - 0.15, HALF * 2 + 0.6, 0.3], [HALF + 0.15, 0, 0.3, HALF * 2], [-HALF - 0.15, 0, 0.3, HALF * 2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), curbMat);
    m.position.set(x, 0.1, z); m.receiveShadow = true; scene.add(m);
  }

  // Colunata curva em volta, inspirada no modernismo de Brasília
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 2.4, 2, 4.6); sh.lineTo(2, 5.3); sh.lineTo(-2, 5.3); sh.lineTo(-2, 4.6); sh.quadraticCurveTo(-0.35, 2.4, 0, 0);
  const colGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 8 });
  colGeo.translate(0, 0, -0.25);
  const cols = new THREE.InstancedMesh(colGeo, mat('#fbf5e8'), 68), D = HALF + 6.2;
  let n = 0;
  for (let side = 0; side < 4; side++) for (let i = 0; i < 17; i++) {
    const t = (i - 8) * 4, a = (side * Math.PI) / 2;
    Q.setFromAxisAngle(V.set(0, 1, 0), a);
    cols.setMatrixAt(n++, M.compose(V.set(Math.cos(a) * t + Math.sin(a) * D, 0, -Math.sin(a) * t + Math.cos(a) * D), Q, S.set(1, 1, 1)));
  }
  cols.castShadow = true; scene.add(cols);

  // Palmeiras
  const trunk = new THREE.CylinderGeometry(0.16, 0.28, 8, 6); trunk.translate(0, 4, 0);
  const leaf = new THREE.ConeGeometry(0.5, 3.6, 4); leaf.scale(1, 1, 0.18); leaf.translate(0, 1.8, 0); leaf.rotateZ(-1.9); leaf.translate(0, 8, 0);
  const N = 24, trunks = new THREE.InstancedMesh(trunk, mat('#8a6b4a'), N), leaves = new THREE.InstancedMesh(leaf, mat(C.green), N * 7);
  for (let i = 0; i < N; i++) {
    const side = i % 4, t = (Math.floor(i / 4) - 2.5) * 11 + r() * 3, a = (side * Math.PI) / 2, d = HALF + 8.2, k = 0.85 + r() * 0.35;
    V.set(Math.cos(a) * t + Math.sin(a) * d, 0, -Math.sin(a) * t + Math.cos(a) * d); const px = V.x, pz = V.z;
    trunks.setMatrixAt(i, M.compose(V, Q.identity(), S.set(1, k, 1)));
    for (let j = 0; j < 7; j++) { Q.setFromAxisAngle(V.set(0, 1, 0), j * 0.9 + i); leaves.setMatrixAt(i * 7 + j, M.compose(V.set(px, 8 * k - 8, pz), Q, S.set(1, 1, 1))); }
  }
  scene.add(trunks, leaves);

  // Blocos do mapa
  const mural = tiles(8, 3, C.blue, C.yellow, '#f6efdf', 5), ochre = tiles(4, 3, C.yellow, C.coral, '#f6efdf', 12);
  const top = mat(C.concrete), cob = new THREE.MeshLambertMaterial({ map: cobogo() });
  const kinds = {
    plaza: [new THREE.MeshLambertMaterial({ map: mural }), top], block: [new THREE.MeshLambertMaterial({ map: ochre }), top],
    cobogo: [cob, mat(C.concrete)], low: [mat('#f7f0e2'), mat(C.blue)], planter: [mat(C.coral), mat('#5b4632')],
  };
  const statics = new THREE.Group();
  const bush = new THREE.IcosahedronGeometry(0.42, 1), bushes = [];
  for (const b of MAP.boxes) {
    const w = b.maxx - b.minx, h = b.maxy - b.miny, d = b.maxz - b.minz, [side, cap] = kinds[b.kind];
    const thin = b.kind === 'cobogo' && w < d;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, cap, cap, thin ? cap : side, thin ? cap : side]);
    m.position.set((b.minx + b.maxx) / 2, (b.miny + b.maxy) / 2, (b.minz + b.maxz) / 2);
    m.castShadow = m.receiveShadow = true;
    statics.add(m);
    if (b.kind === 'planter') for (let i = 0; i < 6; i++) bushes.push([b.minx + 0.4 + r() * (w - 0.8), 1.02, b.minz + 0.4 + r() * (d - 0.8), 0.7 + r() * 0.4]);
  }
  const bm = new THREE.InstancedMesh(bush, mat(C.green), bushes.length);
  bushes.forEach(([x, y, z, k], i) => bm.setMatrixAt(i, M.compose(V.set(x, y, z), Q.identity(), S.set(k, k * 0.8, k))));
  bm.castShadow = true; statics.add(bm);
  const rampMat = new THREE.MeshLambertMaterial({ color: '#f4ead6' });
  for (const q of MAP.ramps) {
    const m = new THREE.Mesh(wedge(q.dir), rampMat);
    m.position.set(q.cx, 0, q.cz); m.castShadow = m.receiveShadow = true;
    statics.add(m);
    for (let i = 1; i < 5; i++) { // frisos antiderrapantes
      const k = i / 5, s = new THREE.Mesh(new THREE.BoxGeometry(q.dir % 2 ? CELL * 0.8 : 0.16, 0.03, q.dir % 2 ? 0.16 : CELL * 0.8), curbMat), o = (k - 0.5) * CELL * [1, 1, -1, -1][q.dir];
      s.position.set(q.cx + (q.dir % 2 ? 0 : o), k * LEVEL + 0.01, q.cz + (q.dir % 2 ? o : 0));
      const an = Math.atan(LEVEL / CELL); if (q.dir % 2) s.rotation.x = q.dir === 1 ? -an : an; else s.rotation.z = q.dir === 0 ? an : -an;
      statics.add(s);
    }
  }
  const strips = new THREE.Group();
  for (const m of statics.children.filter((o) => o.material === curbMat)) strips.add(m);
  bake(strips, mat('#fff', { vertexColors: true }));
  scene.add(statics, strips);

  // Barreira que só aparece quando alguém encosta no limite
  const barrier = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { p: { value: new THREE.Vector3() }, t: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.); }',
    fragmentShader: `varying vec3 w; uniform vec3 p; uniform float t; void main(){ float d = distance(w, p); float a = smoothstep(5., 1., d);
      vec2 q = fract(vec2(w.x + w.z, w.y) * 1.0) - .5; float r = smoothstep(.04, .0, abs(length(q) - .36));
      gl_FragColor = vec4(vec3(.11,.33,.71), a * (.16 + r * .75)); if (gl_FragColor.a < .01) discard; }`,
  });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 32), barrier), a = (i * Math.PI) / 2;
    m.position.set(Math.sin(a) * HALF, 16, Math.cos(a) * HALF); m.rotation.y = a; m.renderOrder = 5;
    scene.add(m);
  }
  scene.traverse((o) => { if (o !== sun) { o.updateMatrixWorld(); } });
  return { sun, barrier };
}
