// The cutaway head: a giant head of the main character on a museum plinth, cut through the middle (the near half taken
// away) so the brain is seen from inside. Layers on the cut rim (hair, skin, scalp, skull with its spongy middle,
// dura), the inside wall of the skull with its vessels, the brain hemisphere seen from the middle (corpus callosum,
// thalamus, the glowing hippocampus, pituitary), the eye with the optic nerve, the brainstem and spinal cord going
// down the neck, the neck section (vertebrae, cord, oesophagus, trachea) and signals running along the nerves.
import * as THREE from "three";
import { ctex } from "../bridge/paint";
import { BaseWorld } from "./world";
import { V3 } from "./engine";
import { brain, own, col, mesh } from "./sets";
import { skinMat, lp } from "./char3d";

export type CutHead = { curves: Record<string, THREE.Curve<THREE.Vector3>>; sparks: THREE.Mesh[]; brain: THREE.Group; hippo: V3 };

const C_UNIT = 0.15;                                   // the cut plane, in head units (0 = through the middle)
const R_HAIR = 1.035, R_SKIN = 1.0, R_FAT = 0.955, R_BONE_OUT = 0.935, R_DIPLOE_OUT = 0.915, R_DIPLOE_IN = 0.865, R_BONE_IN = 0.845, R_DURA = 0.82;
const hairline = (x: number, y: number) => y > 0.12 + 0.38 * Math.max(0, x) - 0.1 * Math.max(0, -x);

/** a sphere of radius r keeping only z <= c (exact edge on the cut plane) */
const capGeo = (r: number, c: number, wS = 72, hS = 48) => {
  const t0 = Math.acos(Math.max(-1, Math.min(1, c / r)));
  const g = new THREE.SphereGeometry(r, wS, hS, 0, Math.PI * 2, t0, Math.PI - t0); g.rotateX(Math.PI / 2); return g;
};
/** keeps the triangles of an indexed geometry whose 3 vertices pass the test */
const keepTris = (g: THREE.BufferGeometry, ok: (v: THREE.Vector3) => boolean) => {
  const p = g.attributes.position, idx = g.index!, keep: number[] = [], v = new THREE.Vector3();
  const pass = (i: number) => ok(v.fromBufferAttribute(p, i));
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2); if (pass(a) && pass(b) && pass(c)) keep.push(a, b, c); }
  g.setIndex(keep); return g;
};

/** the cut rim: concentric layers painted on a ring (planar UVs: u,v = position / outer radius) */
const rimTex = (hair: string, skin: string) => ctex("cutRim" + hair + skin, 1024, 1024, (g, rnd) => {
  const S = 1024, Ro = Math.sqrt(R_HAIR ** 2 - C_UNIT ** 2), px = (r: number) => (Math.sqrt(Math.max(0, r * r - C_UNIT * C_UNIT)) / Ro) * (S / 2);
  const ring = (r0: number, r1: number, c: string) => { g.beginPath(); g.arc(S / 2, S / 2, px(r1), 0, 7); g.arc(S / 2, S / 2, px(r0), 0, 7, true); g.fillStyle = c; g.fill("evenodd"); };
  // hair only where the head has hair (top and back): drawn point by point on the outer band
  const img = g.createImageData(S, S); const hc = new THREE.Color(hair);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const ux = (x / (S / 2) - 1) * Ro, uy = (1 - y / (S / 2)) * Ro, rr = Math.sqrt(ux * ux + uy * uy + C_UNIT * C_UNIT);
    if (rr > R_SKIN - 0.004 && rr <= R_HAIR && hairline(ux, uy)) {
      const i = (y * S + x) * 4, k = 0.85 + 0.25 * Math.sin(Math.atan2(uy, ux) * 90);     // strands
      img.data[i] = hc.r * 255 * k; img.data[i + 1] = hc.g * 255 * k; img.data[i + 2] = hc.b * 255 * k; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  ring(R_FAT, R_SKIN, skin);                           // skin
  ring(R_BONE_OUT, R_FAT, "#ffd36e");                  // scalp fat
  ring(R_DIPLOE_OUT, R_BONE_OUT, "#fbf3e2");           // outer table of the skull
  ring(R_DIPLOE_IN, R_DIPLOE_OUT, "#e8cfa8");          // spongy bone...
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, px(R_DIPLOE_OUT), 0, 7); g.arc(S / 2, S / 2, px(R_DIPLOE_IN), 0, 7, true); g.clip("evenodd");
  for (let k = 0; k < 2600; k++) { const a = rnd() * 7, r = px(R_DIPLOE_IN) + rnd() * (px(R_DIPLOE_OUT) - px(R_DIPLOE_IN)); g.fillStyle = rnd() < 0.5 ? "#c99a74" : "#d9ae86"; g.beginPath(); g.arc(S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a), 1.5 + rnd() * 3.5, 0, 7); g.fill(); }
  g.restore();
  ring(R_BONE_IN, R_DIPLOE_IN, "#fbf3e2");             // inner table
  ring(R_DURA, R_BONE_IN, "#b8323e");                  // dura mater
  // dark contour lines between the layers (the drawn look)
  g.strokeStyle = "#3a1e24"; g.lineWidth = 3;
  for (const r of [R_SKIN, R_FAT, R_BONE_OUT, R_BONE_IN, R_DURA]) { g.beginPath(); g.arc(S / 2, S / 2, px(r), 0, 7); g.stroke(); }
});
/** the inside wall of the skull: pale dura with the meningeal arteries and veins */
const wallTex = () => ctex("skullWall", 1024, 512, (g, rnd) => {
  g.fillStyle = "#f2c4b4"; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = rnd() < 0.5 ? "rgba(214,150,140,.35)" : "rgba(255,226,214,.4)"; g.beginPath(); g.arc(rnd() * 1024, rnd() * 512, 2 + rnd() * 6, 0, 7); g.fill(); }
  const branch = (x: number, y: number, a: number, w: number, c: string, d: number) => {
    if (d > 6 || w < 0.8) return;
    const L = 40 + rnd() * 60, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (rnd() - 0.5) * 30, (y + y2) / 2 + (rnd() - 0.5) * 30, x2, y2); g.stroke();
    branch(x2, y2, a + (rnd() - 0.5) * 0.9, w * 0.8, c, d + 1);
    if (rnd() < 0.6) branch(x2, y2, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), w * 0.6, c, d + 1);
  };
  for (let k = 0; k < 7; k++) branch(rnd() * 1024, 360 + rnd() * 120, -Math.PI / 2 + (rnd() - 0.5) * 1.2, 9, "#c42b36", 0);
  for (let k = 0; k < 5; k++) branch(rnd() * 1024, 380 + rnd() * 100, -Math.PI / 2 + (rnd() - 0.5) * 1.4, 7, "#4b63c8", 0);
});
/** the neck seen in section, back (left) to front (right): skin, back muscles, vertebrae with the cord, oesophagus, trachea */
const neckTex = (skin: string) => ctex("neckCut" + skin, 512, 512, (g) => {
  g.fillStyle = "#c8505a"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(120,30,40,.5)"; g.lineWidth = 3;
  for (let y = 10; y < 512; y += 26) { g.beginPath(); g.moveTo(30, y); g.bezierCurveTo(90, y + 8, 120, y - 6, 165, y + 4); g.stroke(); }   // muscle fibres
  g.fillStyle = skin; g.fillRect(0, 0, 26, 512); g.fillRect(486, 0, 26, 512);
  g.fillStyle = "#ffd36e"; g.fillRect(26, 0, 12, 512); g.fillRect(474, 0, 12, 512);
  g.fillStyle = "#f7e9cf"; g.strokeStyle = "#3a1e24"; g.lineWidth = 4;
  for (let y = 0; y < 512; y += 64) {                                    // vertebral bodies + spinous processes
    g.beginPath(); g.roundRect(250, y + 6, 78, 46, 10); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(150, y + 14, 50, 30, 10); g.fill(); g.stroke();
    g.fillStyle = "#8fb3d9"; g.fillRect(252, y + 52, 74, 12); g.fillStyle = "#f7e9cf";
  }
  g.fillStyle = "#fff2b8"; g.fillRect(208, 0, 34, 512); g.strokeRect(208, -4, 34, 520);   // spinal cord
  g.fillStyle = "#e88a96"; g.fillRect(340, 0, 40, 512); g.strokeRect(340, -4, 40, 520);   // oesophagus
  g.fillStyle = "#d9eef7"; g.fillRect(392, 0, 70, 512); g.strokeRect(392, -4, 70, 520);   // trachea + rings
  g.fillStyle = "#f7fbff"; for (let y = 6; y < 512; y += 30) { g.beginPath(); g.roundRect(394, y, 66, 16, 6); g.fill(); g.stroke(); }
});

/** C: head centre; rad: half-sizes (front-back, height, width); the face looks toward +x, the cut faces +z */
export const cutHead = (R: THREE.Group, w: BaseWorld, C: V3, rad: V3, look: { skin: string; hair: string }): CutHead => {
  const G = new THREE.Group(); G.position.set(...C); G.scale.set(...rad); R.add(G);
  const cz = C[2] + C_UNIT * rad[2];
  const skin = skinMat(look.skin);
  // outside: skin + hair cap + nose; inside: the skull wall; the layered rim on the cut
  G.add(mesh(capGeo(R_SKIN, C_UNIT), skin, [0, 0, 0]));
  G.add(mesh(keepTris(capGeo(R_HAIR, C_UNIT - 0.004, 96, 64), (v) => hairline(v.x / R_HAIR, v.y / R_HAIR)), lp(look.hair, 0.2), [0, 0, 0]));
  const nose = mesh(new THREE.IcosahedronGeometry(0.14, 1), skin, [0.985, -0.2, -0.02]); nose.scale.set(1.1, 0.95, 0.9); G.add(nose);
  const wallM = new THREE.MeshLambertMaterial({ map: wallTex(), side: THREE.BackSide });
  const wall = mesh(capGeo(R_DURA, C_UNIT), wallM, [0, 0, 0], false); G.add(wall);
  const Ro = Math.sqrt(R_HAIR ** 2 - C_UNIT ** 2), Ri = Math.sqrt(R_DURA ** 2 - C_UNIT ** 2);
  const ringG = new THREE.RingGeometry(Ri, Ro, 160, 1);
  const uv = ringG.attributes.uv, p = ringG.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / Ro + 1) / 2, (p.getY(i) / Ro + 1) / 2);
  const rim = mesh(ringG, new THREE.MeshLambertMaterial({ map: rimTex(look.hair, "#" + (skin.color as THREE.Color).getHexString()), transparent: false, alphaTest: 0.5, emissive: new THREE.Color("#2a1a1a") }), [0, 0, C_UNIT], false);
  G.add(rim);

  // the plinth and the neck (cut on the same plane)
  const base = new THREE.Group(); R.add(base);
  base.add(mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.22, 10), col("#6b4a35"), [C[0] - 0.2, 0.11, C[2]]));
  base.add(mesh(new THREE.CylinderGeometry(0.88, 0.95, 0.06, 10), col("#8a6446"), [C[0] - 0.2, 0.25, C[2]]));
  const nr = 0.55, d = cz - C[2], th0 = Math.acos(d / nr), yTop = C[1] - 0.82 * rad[1], yBot = 0.28;
  const neckG = new THREE.CylinderGeometry(nr, nr, yTop - yBot, 40, 1, true, th0, Math.PI * 2 - 2 * th0);
  base.add(mesh(neckG, skin, [C[0] - 0.2, (yTop + yBot) / 2, C[2]]));
  const nw = 2 * Math.sqrt(nr * nr - d * d);
  const neckFace = new THREE.Mesh(new THREE.PlaneGeometry(nw, yTop - yBot), new THREE.MeshLambertMaterial({ map: neckTex("#" + (skin.color as THREE.Color).getHexString()), emissive: new THREE.Color("#2a1010") }));
  neckFace.position.set(C[0] - 0.2, (yTop + yBot) / 2, cz - 0.003); base.add(neckFace);

  // the brain: only the far hemisphere (seen from the middle), front toward the face
  const s = 0.9, bAt: V3 = [C[0] - 0.08, C[1] - 0.3, C[2]];
  const b = brain("brain", w, bAt, s);
  const inner = b.children[0] as THREE.Group; inner.rotation.y = Math.PI / 2;
  inner.children[1].visible = false;                                   // the near hemisphere is cut away
  const cer = inner.children[2]; cer.scale.x = 0.7; cer.position.x = 0.12;
  const yc = bAt[1] + 0.35 * s;                                        // the hemisphere's centre height
  // the hemisphere's middle surface (where to lay the deep parts so they show)
  const medZ = (dx: number, dy: number) => C[2] - 0.38 * s + 0.64 * s * Math.sqrt(Math.max(0.05, 1 - (dx / (0.98 * s)) ** 2 - (dy / ((dy > 0 ? 0.7 : 0.55) * s)) ** 2)) + 0.03;
  const P = (dx: number, dy: number, dz = 0) => new THREE.Vector3(bAt[0] + dx, yc + dy, medZ(dx, dy) + dz);
  const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material, name: string) => {
    const cv = new THREE.CatmullRomCurve3(pts); curves[name] = cv;
    const t = mesh(new THREE.TubeGeometry(cv, 64, r, 10, false), m, [0, 0, 0], false); R.add(t);
    for (const e of [pts[0], pts[pts.length - 1]]) R.add(mesh(new THREE.SphereGeometry(r, 10, 8), m, [e.x, e.y, e.z], false));
    return cv;
  };
  const curves: Record<string, THREE.Curve<THREE.Vector3>> = {};
  // corpus callosum (white C over the middle), thalamus, the pericallosal artery above it
  tube([P(0.42, -0.04), P(0.36, 0.1), P(0.15, 0.17), P(-0.12, 0.16), P(-0.34, 0.1), P(-0.46, -0.02), P(-0.38, -0.08)], 0.075, lp("#fbf1e0", 0.3), "callosum");
  tube([P(0.5, -0.02, 0.01), P(0.42, 0.2, 0.01), P(0.15, 0.28, 0.01), P(-0.15, 0.27, 0.01), P(-0.42, 0.16, 0.01)], 0.022, lp("#e0303c", 0.25), "artery");
  const thal = mesh(new THREE.SphereGeometry(0.14, 18, 12), lp("#e9a0b4", 0.3), [P(-0.04, -0.12).x, P(-0.04, -0.12).y, P(-0.04, -0.12).z]); thal.scale.set(1.45, 0.9, 0.6); R.add(thal);
  // the hippocampus: the curled "seahorse" where the day is cut into episodes (lights up)
  const hip = tube([P(0.24, -0.24, 0.02), P(0.16, -0.33, 0.03), P(0.0, -0.36, 0.03), P(-0.18, -0.3, 0.03), P(-0.3, -0.18, 0.02), P(-0.3, -0.06, 0.02)], 0.065, own(w, "hippo", "#ff7a1a"), "hippo");
  const hp = hip.getPoint(0.4);
  // pituitary on its stalk, optic chiasm, the eye and the optic nerve
  const chi = P(0.3, -0.42, -0.02);
  R.add(mesh(new THREE.SphereGeometry(0.06, 12, 10), lp("#e06a86", 0.3), [chi.x - 0.02, chi.y - 0.13, chi.z], false));
  tube([chi.clone().add(new THREE.Vector3(-0.02, -0.02, 0)), chi.clone().add(new THREE.Vector3(-0.02, -0.1, 0))], 0.018, lp("#e06a86", 0.3), "stalk");
  const eye = new THREE.Vector3(C[0] + 0.72 * rad[0], C[1] - 0.26 * rad[1], C[2] - 0.12 * rad[2]);
  const eyeG = new THREE.Group(); eyeG.position.copy(eye); R.add(eyeG);
  eyeG.add(mesh(new THREE.SphereGeometry(0.19, 24, 16), lp("#ffffff", 0.35, false), [0, 0, 0], false));
  const iris = mesh(new THREE.SphereGeometry(0.09, 18, 12), lp("#4a8fe0", 0.3), [0.155, 0, 0], false); iris.scale.set(0.35, 1, 1); eyeG.add(iris);
  const pup = mesh(new THREE.SphereGeometry(0.045, 14, 10), col("#101018"), [0.185, 0, 0], false); pup.scale.set(0.3, 1, 1); eyeG.add(pup);
  for (const [a, c] of [[0.6, "#d84b55"], [-0.6, "#d84b55"]] as [number, string][]) { const m = mesh(new THREE.TorusGeometry(0.19, 0.02, 6, 24, 1.6), col(c), [0, 0, 0], false); m.rotation.set(a, Math.PI / 2, 0); eyeG.add(m); }   // eye muscles
  tube([eye.clone().add(new THREE.Vector3(-0.16, 0, 0)), new THREE.Vector3(eye.x - 0.32, eye.y - 0.06, (eye.z + chi.z) / 2), chi], 0.035, lp("#f6d76a", 0.3), "optic");
  // brainstem down into the neck as the spinal cord (matches the cord painted on the neck section)
  const cordX = C[0] - 0.2 - nw / 2 + nw * (225 / 512);
  tube([P(-0.2, -0.28, -0.04), new THREE.Vector3(bAt[0] - 0.24, yc - 0.62, C[2] + 0.06), new THREE.Vector3(cordX, yTop + 0.05, C[2] + 0.1), new THREE.Vector3(cordX, yTop - 0.06, cz - 0.03)], 0.07, lp("#fff2b8", 0.3), "cord");
  // the superior sagittal sinus: the blue vein along the top of the skull
  const sin: THREE.Vector3[] = []; for (let k = 0; k <= 8; k++) { const a = 0.35 + (Math.PI - 0.7) * (k / 8); sin.push(new THREE.Vector3(C[0] + Math.cos(a) * 0.79 * rad[0], C[1] + Math.sin(a) * 0.79 * rad[1], C[2] + 0.02)); }
  tube(sin, 0.04, lp("#4b63c8", 0.25), "sinus");

  // signals: little sparks running along the nerves (positioned every frame)
  const sparks: THREE.Mesh[] = [];
  const sm = new THREE.MeshBasicMaterial({ color: "#fff6a0" });
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), sm); R.add(m); sparks.push(m); }
  return { curves, sparks, brain: b, hippo: [hp.x, hp.y, hp.z] };
};

/** moves the sparks along the optic nerve, the corpus callosum and the cord (call every frame) */
export const runSparks = (h: CutHead, t: number, on = true) => {
  const paths = ["optic", "optic", "optic", "callosum", "callosum", "callosum", "cord", "cord", "hippo"];
  h.sparks.forEach((m, k) => {
    m.visible = on; if (!on) return;
    const u = (t * (paths[k] === "hippo" ? 0.5 : 0.75) + k / 3) % 1, cv = h.curves[paths[k]];
    const pt = cv.getPoint(paths[k] === "optic" ? u : paths[k] === "cord" ? 1 - u : u);
    m.position.copy(pt); m.scale.setScalar(0.7 + 0.6 * Math.sin(u * Math.PI));
  });
};
