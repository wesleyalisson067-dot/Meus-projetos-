import * as THREE from 'three';

/*
 * NEXUS — hipercarro modelado proceduralmente.
 *
 * A carroceria é uma superfície paramétrica body(u, θ):
 *   u ∈ [0,1]   ao longo do comprimento (0 = traseira, 1 = bico)
 *   θ ∈ [-π/2, 3π/2]  ao redor da seção transversal (costura escondida embaixo)
 * Cada seção é uma "superelipse" (laterais quase retas, ombros arredondados),
 * deformada por para-lamas, caixas de roda e entradas de ar laterais.
 * Como a forma é uma função, os detalhes (faróis, frisos) são posicionados
 * exatamente sobre a superfície.
 *
 * Eixos: +z = frente, +y = cima, +x = lado direito. Unidades ~ metros.
 */

export const DIM = {
  L: 4.7,
  Z0: -2.35,
  wheelR: 0.36,
  wheelY: 0.36,
  wheelZF: 1.47,
  wheelZR: -1.38,
  track: 0.8,
};

// ---------- utilitários ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const S = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);

/** Spline cúbica (Hermite com tangentes de Catmull-Rom, nós não uniformes). */
function spline(pts) {
  const n = pts.length;
  const m = pts.map((p, i) => {
    if (i === 0) return (pts[1][1] - p[1]) / (pts[1][0] - p[0]);
    if (i === n - 1) return (p[1] - pts[n - 2][1]) / (p[0] - pts[n - 2][0]);
    return (pts[i + 1][1] - pts[i - 1][1]) / (pts[i + 1][0] - pts[i - 1][0]);
  });
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = x1 - x0;
    const t = (x - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1];
  };
}

// ---------- perfil da carroceria ----------
const HALF_W = spline([[0, 0.9], [0.08, 0.95], [0.21, 0.99], [0.4, 0.94], [0.55, 0.91], [0.7, 0.92], [0.81, 0.95], [0.92, 0.9], [1, 0.8]]);
const TOP = spline([[0, 0.82], [0.06, 0.87], [0.2, 0.91], [0.34, 0.88], [0.5, 0.83], [0.66, 0.79], [0.75, 0.74], [0.84, 0.67], [0.93, 0.52], [1, 0.38]]);
const BOTTOM = spline([[0, 0.24], [0.06, 0.16], [0.9, 0.14], [1, 0.19]]);

const uOf = (z) => (z - DIM.Z0) / DIM.L;
const U_FRONT_WHEEL = uOf(DIM.wheelZF);
const U_REAR_WHEEL = uOf(DIM.wheelZR);

// elipse (em forma de gota) da entrada de ar lateral; < 1 = dentro
const ZI = DIM.Z0 + 0.37 * DIM.L;
function intakeK(z, y) {
  return ((z - ZI) / (0.5 - 0.18 * clamp((z - ZI) / 0.5 + 0.5))) ** 2 + ((y - 0.5) / 0.15) ** 2;
}

export function body(u, th) {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const z = DIM.Z0 + u * DIM.L;
  const w = HALF_W(u);
  const ht = TOP(u);
  const hb = BOTTOM(u);

  // fechamento: bico arredondado e traseira "Kamm" (corte quase reto)
  const tf = u > 0.955 ? Math.sqrt(Math.max(0, 1 - ((u - 0.955) / 0.045) ** 2)) : 1;
  const tr = u < 0.01 ? Math.sqrt(Math.max(0, 1 - ((0.01 - u) / 0.01) ** 2)) : 1;
  const tap = Math.min(tf, tr);
  const tapX = Math.pow(tap, 0.35);
  const tapY = Math.pow(tap, 0.6);

  const ym = hb + (ht - hb) * 0.45; // linha de ombro
  const upper = s >= 0;
  const n = upper ? 2.7 : 8;
  let x = w * S(c, n) * tapX;
  let y = ym + (upper ? ht - ym : ym - hb) * S(s, n) * tapY;

  if (upper) {
    // para-lamas esculpidos: o capô fica num "vale" entre eles
    const xn = Math.abs(x) / w;
    const fender =
      0.13 * Math.exp(-(((u - U_FRONT_WHEEL) / 0.085) ** 2)) + 0.09 * Math.exp(-(((u - U_REAR_WHEEL) / 0.11) ** 2));
    y += fender * Math.exp(-(((xn - 0.8) / 0.17) ** 2)) * Math.pow(s, 0.6) * tapY;
  }

  // caixas de roda: recuo para dentro ao redor de cada roda
  const side = Math.pow(Math.abs(c), 0.35);
  for (const zw of [DIM.wheelZF, DIM.wheelZR]) {
    const d = Math.hypot(z - zw, y - DIM.wheelY);
    const m = smooth(0.48, 0.405, d);
    x *= 1 - 0.3 * m * side;
  }

  // entrada de ar lateral (atrás da porta, antes da roda traseira)
  x *= 1 - 0.14 * smooth(1.05, 0.7, intakeK(z, y)) * side;

  return new THREE.Vector3(x, y, z);
}

/**
 * Reparametrização do ângulo: na metade inferior a superelipse é muito
 * "quadrada" (expoente 8) e quase toda a altura da lateral fica num ângulo
 * minúsculo. Concentramos as amostras ali para uma malha uniforme na lateral.
 */
export function thetaOf(sig) {
  const sn = Math.sin(sig);
  if (sn >= 0) return sig;
  const s2 = -Math.pow(-sn, 3);
  const c2 = Math.sign(Math.cos(sig) || 1) * Math.sqrt(1 - s2 * s2);
  return Math.atan2(s2, c2);
}

/** Normal aproximada da superfície (diferenças finitas). */
function bodyNormal(u, th) {
  const e = 1e-3;
  const du = body(Math.min(1, u + e), th).sub(body(Math.max(0, u - e), th));
  const dt = body(u, th + e).sub(body(u, th - e));
  return dt.cross(du).normalize();
}
const onBody = (u, th, off = 0.006) => body(u, th).add(bodyNormal(u, th).multiplyScalar(off));

// ---------- geometria paramétrica genérica ----------
function paramGeometry(fn, segU, segV) {
  const pos = new Float32Array((segU + 1) * (segV + 1) * 3);
  const uv = new Float32Array((segU + 1) * (segV + 1) * 2);
  let p = 0;
  let q = 0;
  for (let i = 0; i <= segU; i++) {
    for (let j = 0; j <= segV; j++) {
      const v = fn(i / segU, j / segV);
      pos[p++] = v.x;
      pos[p++] = v.y;
      pos[p++] = v.z;
      uv[q++] = (i / segU) * 4;
      uv[q++] = j / segV;
    }
  }
  const idx = [];
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function tubeAlong(points, radius, mat, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 6), radius, 8, closed), mat);
}

// ---------- rodas ----------
function buildWheel(mats, q) {
  const g = new THREE.Group();
  const R = DIM.wheelR;
  const W = 0.32;

  // pneu: perfil arredondado girado (lathe)
  const prof = [];
  const rIn = 0.255;
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI;
    prof.push(new THREE.Vector2(R - 0.035 + Math.cos(a) * 0.035, (W / 2 - 0.035) * Math.sin(a) + Math.sin(a) * 0.035));
  }
  prof.unshift(new THREE.Vector2(rIn, -W / 2 + 0.02));
  prof.push(new THREE.Vector2(rIn, W / 2 - 0.02));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, q.high ? 64 : 40), mats.tire);
  tire.rotation.z = Math.PI / 2;
  g.add(tire);

  // aro: forma com 10 raios (5 duplos) extrudada
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rIn + 0.004, 0, Math.PI * 2, false);
  const spokes = 10;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2 + 0.11;
    const a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.11 + (i % 2 ? 0 : -0.06);
    const hole = new THREE.Path();
    const r0 = 0.085;
    const r1 = 0.228;
    hole.absarc(0, 0, r1, a0 + 0.02, a1, false);
    hole.lineTo(Math.cos(a1 - 0.25) * r0, Math.sin(a1 - 0.25) * r0);
    hole.lineTo(Math.cos(a0 + 0.3) * r0, Math.sin(a0 + 0.3) * r0);
    hole.closePath();
    shape.holes.push(hole);
  }
  const rimGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: q.high ? 48 : 28,
  });
  const rim = new THREE.Mesh(rimGeo, mats.rim);
  rim.rotation.y = Math.PI / 2;
  rim.position.x = W / 2 - 0.1;
  g.add(rim);

  // barril interno do aro
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, W - 0.06, 40, 1, true), mats.rim);
  barrel.rotation.z = Math.PI / 2;
  barrel.material = mats.dark;
  g.add(barrel);

  // porca central vermelha
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 6), mats.caliper);
  nut.rotation.z = Math.PI / 2;
  nut.position.x = W / 2 - 0.02;
  g.add(nut);

  // disco de freio (gira com a roda)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.028, 48), mats.disc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = 0.0;
  g.add(disc);

  return g;
}

function buildCaliper(mats) {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.235, 0.35, 1.35, false);
  s.absarc(0, 0, 0.15, 1.35, 0.35, true);
  s.closePath();
  const m = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 2 }),
    mats.caliper
  );
  m.rotation.y = Math.PI / 2;
  return m;
}

// ---------- montagem ----------
export function buildCar(mats, q) {
  const car = new THREE.Group();
  car.name = 'NEXUS';
  const segU = q.high ? 300 : 180;
  const segV = q.high ? 220 : 130;

  // carroceria
  const bodyGeo = paramGeometry((a, b) => body(a, thetaOf(-Math.PI / 2 + b * Math.PI * 2)), segU, segV);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.paint);
  car.add(bodyMesh);

  // cockpit (canopy): vidro escuro na frente, pintura atrás
  const u0 = 0.33;
  const u1 = 0.735;
  const CW = spline([[0, 0.04], [0.12, 0.38], [0.35, 0.6], [0.6, 0.65], [0.85, 0.6], [0.96, 0.42], [1, 0.05]]);
  const CT = spline([[0, 0.86], [0.15, 0.99], [0.42, 1.12], [0.62, 1.11], [0.82, 0.98], [0.95, 0.81], [1, 0.74]]);
  const canopy = (sv, b, split) => {
    const s = split[0] + sv * (split[1] - split[0]);
    const u = u0 + s * (u1 - u0);
    const phi = b * Math.PI;
    const yb = TOP(u) - 0.1;
    const x = CW(s) * S(Math.cos(phi), 2.4);
    const y = yb + (CT(s) - yb) * S(Math.sin(phi), 2.2);
    return new THREE.Vector3(x, y, DIM.Z0 + u * DIM.L);
  };
  const glass = new THREE.Mesh(paramGeometry((a, b) => canopy(a, b, [0.3, 1]), 80, 48), mats.glass);
  const roofRear = new THREE.Mesh(paramGeometry((a, b) => canopy(a, b, [0, 0.31]), 30, 48), mats.paint);
  car.add(glass, roofRear);

  // friso do vidro (moldura em carbono no contorno lateral)
  for (const sign of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const p = canopy(i / 30, sign > 0 ? 0.08 : 0.92, [0.31, 0.99]);
      pts.push(p);
    }
    car.add(tubeAlong(pts, 0.012, mats.carbon));
  }

  // ---- luzes ----
  const lights = new THREE.Group();
  for (const side of [1, -1]) {
    const th = (t) => (side > 0 ? t : Math.PI - t);
    // farol principal: lâmina fina de LED que acompanha o bico
    const head = [];
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      head.push(onBody(0.885 + k * 0.08, th(0.5 - k * 0.22), 0.004));
    }
    lights.add(tubeAlong(head, 0.011, mats.headlight));
    // segunda lâmina (assinatura em "garra")
    const head2 = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      head2.push(onBody(0.9 + k * 0.06, th(0.22 - k * 0.3), 0.004));
    }
    lights.add(tubeAlong(head2, 0.008, mats.headlight));
    // friso vermelho na lateral (linha de assinatura)
    const line = [];
    for (let i = 0; i <= 40; i++) {
      const u = 0.31 + (i / 40) * 0.38;
      line.push(onBody(u, th(-0.55), 0.004));
    }
    lights.add(tubeAlong(line, 0.0045, mats.accent));
  }
  // lanterna traseira: barra contínua vermelha + "X" nas pontas
  const zT = DIM.Z0 - 0.006;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.025, 0.02), mats.redLight);
  bar.position.set(0, 0.68, zT);
  lights.add(bar);
  for (const sx of [1, -1]) {
    for (const r of [0.55, -0.55]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.02), mats.redLight);
      b.position.set(sx * 0.74, 0.62, zT);
      b.rotation.z = r;
      lights.add(b);
    }
  }
  car.add(lights);

  // ---- peças em fibra de carbono ----
  // splitter dianteiro
  const spl = new THREE.Shape();
  spl.moveTo(-0.86, 0);
  spl.quadraticCurveTo(-0.9, 0.3, -0.55, 0.42);
  spl.quadraticCurveTo(0, 0.52, 0.55, 0.42);
  spl.quadraticCurveTo(0.9, 0.3, 0.86, 0);
  spl.closePath();
  const splitter = new THREE.Mesh(new THREE.ExtrudeGeometry(spl, { depth: 0.025, bevelEnabled: false }), mats.carbon);
  splitter.rotation.x = Math.PI / 2;
  splitter.position.set(0, 0.13, DIM.Z0 + DIM.L - 0.4);
  car.add(splitter);

  // saias laterais
  for (const sx of [1, -1]) {
    const len = DIM.wheelZF - DIM.wheelZR - 0.95;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, len), mats.carbon);
    skirt.position.set(sx * 0.9, 0.15, (DIM.wheelZF + DIM.wheelZR) / 2 + 0.02);
    car.add(skirt);
  }

  // difusor traseiro com aletas
  const diff = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 0.5), mats.carbon);
  diff.position.set(0, 0.2, DIM.Z0 + 0.3);
  diff.rotation.x = -0.22;
  car.add(diff);
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.46), mats.carbon);
    fin.position.set(i * 0.19, 0.17, DIM.Z0 + 0.3);
    fin.rotation.x = -0.22;
    car.add(fin);
  }

  // aletas do capô traseiro (sobre o motor)
  for (let i = 0; i < 7; i++) {
    const u = 0.1 + i * 0.028;
    const p = body(u, Math.PI / 2);
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.07), mats.carbon);
    slat.position.set(0, p.y + 0.008, p.z);
    slat.rotation.x = -0.35;
    car.add(slat);
  }

  // asa traseira: perfil aerodinâmico extrudado na largura
  const foil = new THREE.Shape();
  foil.moveTo(0, 0);
  foil.bezierCurveTo(0.08, 0.06, 0.28, 0.05, 0.4, 0.0);
  foil.bezierCurveTo(0.28, 0.015, 0.08, 0.005, 0, 0);
  const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(foil, { depth: 1.86, bevelEnabled: false, curveSegments: 16 }), mats.carbon);
  wing.rotation.y = Math.PI / 2;
  wing.position.set(-0.93, 1.06, DIM.Z0 + 0.48);
  wing.rotation.z = 0;
  car.add(wing);
  for (const sx of [1, -1]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.46), mats.carbon);
    plate.position.set(sx * 0.935, 1.05, DIM.Z0 + 0.3);
    car.add(plate);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.09), mats.carbon);
    const base = body(0.07, sx > 0 ? 0.9 : Math.PI - 0.9);
    strut.position.set(sx * 0.42, (base.y + 1.06) / 2, DIM.Z0 + 0.3);
    strut.scale.y = (1.06 - base.y + 0.04) / 0.26;
    car.add(strut);
  }

  // retrovisores (câmeras) em carbono
  for (const sx of [1, -1]) {
    const p = body(0.69, sx > 0 ? 0.55 : Math.PI - 0.55);
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 12), mats.carbon);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(p.x + sx * 0.12, p.y + 0.09, p.z);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.04), mats.carbon);
    stalk.position.set(p.x + sx * 0.05, p.y + 0.05, p.z);
    stalk.rotation.z = sx * 0.6;
    car.add(pod, stalk);
  }

  // fundo escuro das entradas de ar: malha que copia a superfície, só onde k < 0.8
  for (const side of [1, -1]) {
    const res = 70;
    const pts = [];
    const ins = [];
    for (let i = 0; i <= res; i++) {
      for (let j = 0; j <= res; j++) {
        const u = 0.27 + (i / res) * 0.2;
        const t = thetaOf(-0.7 + (j / res) * 1.25);
        const th = side > 0 ? t : Math.PI - t;
        const p = onBody(u, th, 0.002);
        pts.push(p);
        ins.push(intakeK(p.z, p.y) < 0.8);
      }
    }
    const pos = [];
    const idx = [];
    pts.forEach((p) => pos.push(p.x, p.y, p.z));
    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        const b = a + res + 1;
        if (ins[a] && ins[b] && ins[a + 1] && ins[b + 1]) {
          if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
          else idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    car.add(new THREE.Mesh(g, mats.intake));
  }

  // ---- rodas ----
  const wheels = [];
  for (const zw of [DIM.wheelZF, DIM.wheelZR]) {
    for (const sx of [1, -1]) {
      const holder = new THREE.Group();
      holder.position.set(sx * DIM.track, DIM.wheelY, zw);
      if (sx < 0) holder.rotation.y = Math.PI;
      const spin = buildWheel(mats, q);
      holder.add(spin);
      const cal = buildCaliper(mats);
      cal.position.x = 0.018;
      holder.add(cal);
      car.add(holder);
      wheels.push(spin);
    }
  }

  // fundo escuro (assoalho) para não ver através do carro
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 4.2), mats.dark);
  floorPan.position.y = 0.16;
  car.add(floorPan);

  car.traverse((o) => {
    if (o.isMesh) o.frustumCulled = true;
  });

  // pontos de interesse (rótulos HTML projetados na tela)
  const hotspots = {
    intake: body(0.37, 0.1).add(new THREE.Vector3(0.05, 0, 0)),
    wheel: new THREE.Vector3(DIM.track + 0.18, DIM.wheelY + 0.1, DIM.wheelZR),
    carbon: new THREE.Vector3(0.95, 0.16, 0.2),
    wing: new THREE.Vector3(0.6, 1.1, DIM.Z0 + 0.35),
    motor: new THREE.Vector3(0, 0.95, DIM.Z0 + 0.8),
    aero: new THREE.Vector3(0.6, 0.12, DIM.Z0 + DIM.L - 0.25),
  };

  return { car, wheels, hotspots, lights };
}
