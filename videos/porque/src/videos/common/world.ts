// The base three.js world shared by the shorts: shader sky (per-shot override for storms / indoor backdrops), sun +
// hemisphere light frozen per shot relative to the camera, painted clouds, fog = horizon colour, and the cast pass
// (flat character cards + 2D effect cards from the video's stage()). Each video adds its own sets in build() and
// moves its props in frame().
import * as THREE from "three";
import { Batch, V, Kit } from "../bridge/build";
import { ctex, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx, Place, FxPlace } from "../bridge/cast";
import { FPS, ShotDef, Cam, V3 } from "./engine";
import { Char3D } from "./char3d";
import type { Place3 } from "./castkit";

export const loadKit = async (): Promise<Kit> => ({});
export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

/** painted text panel (signs, labels on props) */
export const textTex = (key: string, lines: { s: string; c: string; k?: number }[], bg: string, w = 1024, h = 256, border: string | null = "#ffffff", font = "'DejaVu Sans', sans-serif") => ctex("txt" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); }
  g.textAlign = "center"; g.textBaseline = "middle";
  const tot = lines.reduce((a, l) => a + (l.k ?? 1), 0);
  let y = 0;
  for (const l of lines) {
    const hh = (h * 0.8 * (l.k ?? 1)) / tot;
    let size = hh * 0.8;
    g.font = `bold ${size}px ${font}`;
    size = Math.min(size, (size * (w - 90)) / Math.max(1, g.measureText(l.s).width));
    g.font = `bold ${size}px ${font}`;
    g.fillStyle = l.c; g.fillText(l.s, w / 2, h * 0.1 + y + hh / 2);
    y += hh;
  }
});
/** a soft radial backdrop (the "diagram studio" wall) */
export const studioTex = (key: string, c0: string, c1: string) => ctex("studio" + key, 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
});
/** transparent "x-ray" glass material */
export const glassMat = (color: string, opacity = 0.22) => new THREE.MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false });
/** unlit glowing material (bloom catches it when the colour is pushed over 1) */
export const glowMat = (color: string, k = 1.6) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(k); return m; };

const skyMat = () => new THREE.ShaderMaterial({
  uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
    c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
    void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
      vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
      c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});

export type WorldSpec = {
  SHOTS: ShotDef[];
  camAt: (id: number, f: number) => Cam;
  stage: (id: number, t: number, cam: CamInfo) => Stage;
  /** build the sets: b = inked batch, bn = batch without the ink silhouette pass (interiors), R = root */
  build: (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => void;
  /** move props per frame */
  frame?: (id: number, t: number, w: BaseWorld) => void;
};

export class BaseWorld {
  root = new THREE.Group();
  /** named objects the video moves in frame() */
  obj: Record<string, THREE.Object3D> = {};
  mats: Record<string, THREE.Material> = {};
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private chars = new Map<string, Char3D>();
  private cutCache = new Map<number, number[]>();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(private spec: WorldSpec) {
    const R = this.root;
    this.skyM = skyMat();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyM);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.userData.x0 = m.position.x; this.clouds.push(m); R.add(m);
    }
    const b = new Batch(), bn = new Batch();
    spec.build(R, b, bn, this);
    b.build(R); bn.build(R, false);
  }

  add(name: string, o: THREE.Object3D) { this.obj[name] = o; this.root.add(o); return o; }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = this.spec.camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  /** frames where the camera cuts inside a shot (a jump bigger than a normal glide) */
  private cuts(id: number) {
    let c = this.cutCache.get(id);
    if (c) return c;
    const s = this.spec.SHOTS.find((x) => x.id === id)!;
    c = [s.a];
    let prev = this.spec.camAt(id, s.a);
    for (let f = s.a + 1; f < s.b; f++) {
      const k = this.spec.camAt(id, f);
      const d = Math.hypot(k.pos[0] - prev.pos[0], k.pos[1] - prev.pos[1], k.pos[2] - prev.pos[2]) + Math.hypot(k.look[0] - prev.look[0], k.look[1] - prev.look[1], k.look[2] - prev.look[2]);
      if (d > 0.35) c.push(f);
      prev = k;
    }
    this.cutCache.set(id, c);
    return c;
  }
  /** 3D cast: one Char3D per person (by index + occurrence), facing from the real motion (stage sampled around t),
   *  standing / sitting people turned toward the camera of the current camera segment (fixed between cuts) */
  private fallBox = new THREE.Box3();
  private pose3D(id: number, t: number, f: number, places: Place3[], ci: CamInfo) {
    const keyed = (ps: Place3[]) => { const n: Record<number, number> = {}, m = new Map<string, Place3>(); for (const p of ps) { const i = p.c3!.i; n[i] = (n[i] ?? 0) + 1; m.set(i + "|" + n[i], p); } return m; };
    const memo = new Map<number, Map<string, Place3>>();
    const at = (tt: number) => { const k = Math.round(tt * 1000); let m = memo.get(k); if (!m) { m = keyed((this.spec.stage(id, tt, ci).places as Place3[]).filter((p) => p.c3)); memo.set(k, m); } return m; };
    const now = keyed(places);
    const vel = (key: string, tt: number): [number, number] | null => {
      const a = at(tt - 0.05).get(key), b = at(tt + 0.05).get(key);
      if (!a || !b) return null;
      const vx = (b.x - a.x) / 0.1, vz = (b.z - a.z) / 0.1;
      return Math.hypot(vx, vz) > 0.25 ? [vx, vz] : null;
    };
    const cuts = this.cuts(id); let seg = cuts[0]; for (const c of cuts) if (c <= f) seg = c;
    const cs = this.spec.camAt(id, seg);
    const used = new Set<Char3D>();
    for (const [key, p] of now) {
      const c3 = p.c3!;
      const ck = key + "|" + JSON.stringify(c3.o);
      let ch = this.chars.get(ck);
      if (!ch) { ch = new Char3D(c3.o); this.chars.set(ck, ch); this.root.add(ch.root); }
      used.add(ch);
      const sc = (p.scale ?? 1) * 0.97;
      ch.root.position.set(p.x, p.y, p.z);
      ch.root.scale.setScalar(sc);
      const mode = c3.fo.mode ?? "stand";
      let yaw: number;
      const fy = (c3.fo as { p3?: { yaw?: number } }).p3?.yaw;
      if (fy !== undefined) yaw = fy;
      else if (p.yaw !== undefined && p.pitch !== undefined) yaw = p.yaw;
      else {
        let toCam = Math.atan2(cs.pos[0] - p.x, cs.pos[2] - p.z);
        if (mode === "sit") { const base = Math.abs(toCam) < Math.PI / 2 ? 0 : Math.PI; let d = toCam - base; d = Math.atan2(Math.sin(d), Math.cos(d)); toCam = base + Math.max(-0.45, Math.min(0.45, d)); }
        const v = mode === "sit" ? null : vel(key, t);
        if (v) yaw = Math.atan2(v[0], v[1]);
        else {
          yaw = toCam;
          for (const back of [0.12, 0.25, 0.4, 0.55]) {
            const vb = mode === "sit" ? null : vel(key, t - back);
            if (vb) { const ty = Math.atan2(vb[0], vb[1]); let d = toCam - ty; d = Math.atan2(Math.sin(d), Math.cos(d)); const u = back / 0.6; yaw = ty + d * u * u * (3 - 2 * u); break; }
          }
        }
      }
      ch.root.rotation.set(p.pitch ?? 0, yaw, p.roll ?? 0);
      ch.pose(c3.fo, t, c3.i);
      ch.root.visible = true;
      if (mode === "fall") {
        // caído: encosta o ponto mais baixo do boneco no chão (nada atravessa o piso)
        ch.root.updateMatrixWorld(true);
        const lo = this.fallBox.setFromObject(ch.root, true).min.y;
        ch.root.position.y += 0.01 - lo;
      }
    }
    for (const ch of this.chars.values()) if (!used.has(ch)) ch.root.visible = false;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = this.spec.SHOTS.find((x) => x.id === id)!, L = LIGHTS[s.light], K = LOOK[s.light];
    const c = this.spec.camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.02; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    const sunDir = this.shotSun(id, s, L);
    const dim = s.dim ?? 1;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * dim;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * dim;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 4, 3, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 120); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(L.lit[0] * dim, L.lit[1] * dim, L.lit[2] * dim); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(L.charTint[0] * Math.sqrt(dim), L.charTint[1] * Math.sqrt(dim), L.charTint[2] * Math.sqrt(dim)); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyM.uniforms;
    (s.sky ?? K.sky.c).forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(s.fog ?? L.fog, this.fog.color); this.fog.near = s.fogNear ?? L.fogNear; this.fog.far = s.fogFar ?? L.fogFar * 1.6;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.visible = s.clouds !== false; (m.material as THREE.MeshBasicMaterial).color.set(s.cloudTint ?? "#ffffff").multiplyScalar(s.cloudTint ? 1 : 1.1); m.position.x = cam.position.x + m.userData.x0; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    this.spec.frame?.(id, t, this);
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = this.spec.stage(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    const p3 = (stg.places as Place3[]).filter((p) => p.c3);
    this.pose3D(id, t, f, p3, { pos: cam.position, right, sun: sunDir, light: s.light });
    for (const p of stg.places) {
      if ((p as Place3).c3) continue;
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, kk] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, kk, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(p.pitch ?? 0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
export type { V3 };
