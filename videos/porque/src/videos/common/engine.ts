// Shared timing + camera + lens engine for the "curiosidades" shorts (same rules as the previous shorts' story.ts):
// shots with crossfades, camera keys that glide (smootherstep) or cut, slow push/zoom on every hold, impact kicks,
// a per-beat lens blur, and a 3D -> screen projection the 2D overlay uses for callouts and flow lines.
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const F = (t: number) => Math.round(t * FPS);

/** word times: words.json -> W[key] by the n-th occurrence of a word (key "palavra" or "palavra2") */
export type Wd = { w: string; s: number; e: number };
export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9-]/g, "");
export const wordTimes = (list: Wd[]) => {
  const out: Record<string, number> = {}, n: Record<string, number> = {};
  for (const w of list) {
    const k = norm(w.w); if (!k) continue;
    n[k] = (n[k] ?? 0) + 1;
    out[n[k] === 1 ? k : k + n[k]] = w.s;
  }
  return new Proxy(out, { get: (o, p: string) => { if (!(p in o)) throw new Error("word not found: " + p); return o[p]; } });
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = {
  id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number;
  /** override the sky (5 stops, bottom -> top) and the fog colour, e.g. a storm or an indoor backdrop */
  sky?: string[]; fog?: string; fogNear?: number; fogFar?: number; dim?: number; clouds?: boolean; cloudTint?: string;
};
export const shotTools = (SHOTS: ShotDef[], XFADE: Record<number, number>) => {
  const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
  const layersAt = (f: number): { id: number; alpha: number }[] => {
    for (const s of SHOTS) {
      const x = XFADE[s.id];
      if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
    }
    return [{ id: shotAt(f).id, alpha: 1 }];
  };
  return { shotAt, layersAt };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** dolly toward the look point (exponential, never stops) */
export const push = (pos: V3, look: V3, f: number, f0: number, rate = 0.0022, rest: Partial<Cam> = {}): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest };
};
/** lens zoom (fov shrinks slowly): holds without walking the camera through the cast */
export const zoom = (pos: V3, look: V3, fov: number, f: number, f0: number, rate = 0.002, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.exp(-rate * Math.max(0, f - f0))), ...rest });
/** short orbit around the look point (deg per second), radius kept */
export const orbit = (pos: V3, look: V3, f: number, f0: number, degPerSec = 2, rest: Partial<Cam> = {}): Shot => {
  const a = ((degPerSec * Math.max(0, f - f0)) / FPS) * (Math.PI / 180);
  const dx = pos[0] - look[0], dz = pos[2] - look[2];
  return { pos: [look[0] + dx * Math.cos(a) - dz * Math.sin(a), pos[1], look[2] + dx * Math.sin(a) + dz * Math.cos(a)], look, ...rest };
};

export const camTools = (CAMS: Record<number, Key[]>, KICKS: [number, number][]) => {
  const kickAt = (t: number) => {
    let a = 0;
    for (const [t0, g] of KICKS) {
      const n = Math.floor((t - t0) * FPS + 1e-6);
      if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5;
    }
    return a;
  };
  const camAt = (id: number, f: number): Cam => {
    const c = run(CAMS[id], f), a = kickAt(f / FPS);
    if (!a) return c;
    const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
    const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
    const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
    return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
  };
  return { camAt, kickAt };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofTool = (DOF: Dof[]) => (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- 3D -> screen (1080 x 1920) ----------------
/** same camera as world.update(): lookAt with up = +Y, then rotateZ(roll). Returns [x, y, depth] (depth < 0 = behind) */
export const project = (c: Cam, p: V3, W = 1080, H = 1920): [number, number, number] => {
  const fx = c.look[0] - c.pos[0], fy = c.look[1] - c.pos[1], fz = c.look[2] - c.pos[2];
  const fl = Math.hypot(fx, fy, fz) || 1, f0 = fx / fl, f1 = fy / fl, f2 = fz / fl;
  // right = forward x up(0,1,0)
  let r0 = -f2, r2 = f0; const rl = Math.hypot(r0, r2) || 1; r0 /= rl; r2 /= rl;
  // up = right x forward
  const u0 = -r2 * f1, u1 = r2 * f0 - r0 * f2, u2 = r0 * f1;
  const dx = p[0] - c.pos[0], dy = p[1] - c.pos[1], dz = p[2] - c.pos[2];
  const z = dx * f0 + dy * f1 + dz * f2;
  let x = (dx * r0 + dz * r2) / z, y = (dx * u0 + dy * u1 + dz * u2) / z;
  const cr = Math.cos(-c.roll), sr = Math.sin(-c.roll);
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  const th = Math.tan((c.fov * Math.PI) / 360), tw = th * (W / H);
  return [W / 2 + (x / tw) * (W / 2), H / 2 - (y / th) * (H / 2), z];
};
