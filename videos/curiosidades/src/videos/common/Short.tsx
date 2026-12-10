// The composition shell shared by the shorts: one ThreeCanvas per crossfade layer (post chain: ink -> lens blur ->
// bloom + NEUTRAL tone map + grade, MSAA 4, composer built by hand), a white flash, and the 2D overlay layer with the
// reference-style explainer graphics: phrase captions with the key word in orange, callout chips with a leader line to
// a 3D point, status chips with a check, animated dashed flow lines along 3D paths, giant numbers and pop labels.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { BaseWorld, WorldSpec, loadKit } from "./world";
import { FPS, ShotDef, Cam, V3, Wd, project, norm, clamp01 } from "./engine";

const props = () => getInputProps() as { nopost?: boolean; nodof?: boolean; clean?: boolean; audio?: boolean; post?: { dpr?: number } };
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

export type ShortSpec = WorldSpec & {
  TOTAL: number; FLASH_AT: number[];
  layersAt: (f: number) => { id: number; alpha: number }[];
  dofAt: (f: number) => { cInf: number; focus?: (f: number) => V3 };
  audio: string; words: Wd[]; keywords: string[];
  overlay?: (t: number, f: number, id: number, cam: Cam) => React.ReactNode;
  /** full-screen tint per shot (e.g. the microscope vignette) */
  bg?: string;
};

const Inner: React.FC<{ id: number; kit: Kit; spec: ShortSpec }> = ({ id, spec }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new BaseWorld(spec), [spec]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const gl = useThree((st) => st.gl);
  const size = useThree((st) => st.size);
  const nopost = props().nopost;
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre));
    c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => { if (nopost) gl.render(scene, camera); else composer.render(dt); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = spec.dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = props().nodof ? 0 : d.cInf;
  gradeFor(fx.grade, (spec.SHOTS.find((s) => s.id === id) as ShotDef).light);
  return <primitive object={world.root} dispose={null} />;
};

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number; spec: ShortSpec }> = ({ id, kit, alpha, spec }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(props().post?.dpr ? { dpr: props().post!.dpr } : {})} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 1500 }}>
      <Inner id={id} kit={kit} spec={spec} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- 2D overlay kit ----------------
export const FONT = "'Inter', 'DejaVu Sans', sans-serif";
export const ORANGE = "#ffa62b";
export const COL = { energy: "#ff6b5a", cool: "#8fd8ff", ok: "#5ee08a", heat: "#ff9f43", gold: "#ffd84a", violet: "#c59bff", white: "#ffffff" };
export const strokeTxt = (px: number, col = "#000") => {
  const s: string[] = [];
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a * Math.PI) / 8) * px).toFixed(1)}px ${(Math.sin((a * Math.PI) / 8) * px).toFixed(1)}px 0 ${col}`);
  return s.join(",");
};
const pop = (t: number, a: number, b: number, fin = 0.12, fout = 0.15) => (t < a || t > b ? 0 : Math.min(1, (t - a) / fin, (b - t) / fout));
const ease = (k: number) => 1 - (1 - k) * (1 - k);

/** phrase caption: the current sentence chunk (up to 4 words, breaking on punctuation), words appear as spoken;
 *  key words in orange */
export const Caption: React.FC<{ t: number; words: Wd[]; keys: string[] }> = ({ t, words, keys }) => {
  if (props().clean) return null;
  // chunks of <= 4 words, cut after punctuation
  const chunks: Wd[][] = [];
  let cur: Wd[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const end = /[.?!,:;…]$/.test(w.w) || cur.length >= 4 || i === words.length - 1;
    if (end) { chunks.push(cur); cur = []; }
  });
  let ch: Wd[] | null = null;
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i], nx = chunks[i + 1];
    if (t >= c[0].s - 0.05 && (!nx || t < nx[0].s - 0.05) && t < c[c.length - 1].e + 0.6) ch = c;
  }
  if (!ch) return null;
  const k = Math.min(1, (t - ch[0].s + 0.05) / 0.1);
  const keyset = new Set(keys.map(norm));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1290 }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 76, lineHeight: 1.1, color: "#fff", textShadow: `${strokeTxt(6, "#14101c")}, 0 10px 18px rgba(0,0,0,.35)`,
        transform: `scale(${0.92 + 0.08 * k})`, letterSpacing: -1, maxWidth: 960, textAlign: "center" }}>
        {ch.map((w, i) => {
          const on = t >= w.s - 0.04;
          const isKey = keyset.has(norm(w.w));
          return <span key={i} style={{ color: isKey ? ORANGE : "#fff", opacity: on ? 1 : 0.35 }}>{w.w}{i < ch!.length - 1 ? " " : ""}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/** big pop label (onomatopoeia / headline word) */
export const Label: React.FC<{ t: number; a: number; b: number; text: string; x?: number; y?: number; col?: string; size?: number; rot?: number }> = ({ t, a, b, text, x = 540, y = 330, col = COL.gold, size = 130, rot = -4 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b);
  if (k <= 0) return null;
  const sc = 0.6 + 0.4 * k + (k < 1 && t - a < 0.2 ? 0.12 * Math.sin(((t - a) / 0.2) * Math.PI) : 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`, opacity: k,
      fontFamily: FONT, fontWeight: 900, fontSize: size, color: col, textShadow: `${strokeTxt(7)}, 0 12px 20px rgba(0,0,0,.4)`, whiteSpace: "nowrap" }}>{text}</div>
  );
};

/** giant number (the key figure of the explanation), with a small unit/subtitle under it */
export const BigNum: React.FC<{ t: number; a: number; b: number; text: string; sub?: string; x?: number; y?: number; col?: string; size?: number }> = ({ t, a, b, text, sub, x = 540, y = 300, col = ORANGE, size = 210 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.15, 0.2);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * ease(k)})`, opacity: k, textAlign: "center", fontFamily: FONT }}>
      <div style={{ fontWeight: 900, fontSize: size, lineHeight: 1, color: col, textShadow: `${strokeTxt(8, "#14101c")}, 0 14px 24px rgba(0,0,0,.45)`, whiteSpace: "nowrap", letterSpacing: -4 }}>{text}</div>
      {sub && <div style={{ marginTop: 6, fontWeight: 800, fontSize: 50, color: "#fff", textShadow: `${strokeTxt(5, "#14101c")}`, whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
};

type Proj = (p: V3) => [number, number, number];
/** callout chip: rounded pill (icon dot + CAPS name) with a thin leader line to a 3D point; slides in on `a` */
export const Callout: React.FC<{ t: number; a: number; b: number; P: Proj; at: V3; text: string; dx?: number; dy?: number; col?: string; icon?: string; size?: number }> = ({ t, a, b, P, at, text, dx = 160, dy = -220, col = "#ffffff", icon = "●", size = 44 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.2, 0.2);
  if (k <= 0) return null;
  const [x, y, z] = P(at);
  if (z <= 0) return null;
  const lx = x + dx, ly = y + dy, e = ease(k);
  const ex = x + (lx - x) * e, ey = y + (ly - y) * e;
  const dark = col === "#ffffff" ? "#1a1626" : "#1a1626";
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
        <line x1={x} y1={y} x2={ex} y2={ey} stroke="#14101c" strokeWidth={9} strokeLinecap="round" />
        <line x1={x} y1={y} x2={ex} y2={ey} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
        <circle cx={x} cy={y} r={11} fill="#ffffff" stroke="#14101c" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: ex, top: ey, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * e})`, opacity: k,
        background: col, border: "5px solid #14101c", borderRadius: 22, padding: "10px 24px 10px 16px", boxShadow: "0 8px 0 #14101c, 0 14px 26px rgba(0,0,0,.35)",
        fontFamily: FONT, fontWeight: 900, fontSize: size, color: dark, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 14, letterSpacing: 0.5 }}>
        <span style={{ display: "inline-flex", width: size * 1.05, height: size * 1.05, borderRadius: 12, background: "#14101c", color: col, fontSize: size * 0.62, alignItems: "center", justifyContent: "center" }}>{icon}</span>
        {text}
      </div>
    </>
  );
};

/** small status chip ("caminho fechado ✓"), at a screen point or next to a 3D point */
export const Chip: React.FC<{ t: number; a: number; b: number; text: string; x?: number; y?: number; P?: Proj; at?: V3; col?: string; check?: boolean; size?: number }> = ({ t, a, b, text, x = 540, y = 1180, P, at, col = COL.ok, check = true, size = 40 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.15, 0.2);
  if (k <= 0) return null;
  let X = x, Y = y;
  if (P && at) { const [px, py, z] = P(at); if (z <= 0) return null; X = px + (x - 540); Y = py + (y - 1180); }
  return (
    <div style={{ position: "absolute", left: X, top: Y, transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * ease(k)})`, opacity: k,
      background: "rgba(20,16,28,.88)", border: `4px solid ${col}`, borderRadius: 18, padding: "8px 22px", fontFamily: FONT, fontWeight: 800, fontSize: size,
      color: col, whiteSpace: "nowrap", boxShadow: "0 10px 22px rgba(0,0,0,.35)" }}>{text}{check ? " ✓" : ""}</div>
  );
};

/** animated dashed flow along a 3D polyline: grows from start over `grow` s, dashes travel at `speed` px/s (negative
 *  = backwards); optional glow and arrow head */
export const Flow: React.FC<{ t: number; a: number; b: number; P: Proj; pts: V3[]; col?: string; width?: number; grow?: number; speed?: number; dash?: number; arrow?: boolean; glow?: boolean; samples?: number }> = ({ t, a, b, P, pts, col = COL.gold, width = 16, grow = 0.6, speed = 260, dash = 46, arrow = true, glow = true, samples = 12 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.01, 0.25);
  if (k <= 0) return null;
  // densify in 3D, project, cut at the grow fraction
  const dense: V3[] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < samples; s++) {
    const u = s / samples, p0 = pts[i], p1 = pts[i + 1];
    dense.push([p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, p0[2] + (p1[2] - p0[2]) * u]);
  }
  dense.push(pts[pts.length - 1]);
  const scr = dense.map(P).filter((p) => p[2] > 0);
  if (scr.length < 2) return null;
  const gk = grow > 0 ? clamp01((t - a) / grow) : 1;
  const n = Math.max(2, Math.round(scr.length * gk));
  const pp = scr.slice(0, n);
  const d = pp.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const off = -((t - a) * speed);
  const [x1, y1] = pp[pp.length - 1], [x0, y0] = pp[pp.length - 2];
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const ah = width * 2.2;
  const head = `M${x1 + Math.cos(ang) * ah * 0.6},${y1 + Math.sin(ang) * ah * 0.6} L${x1 + Math.cos(ang + 2.4) * ah},${y1 + Math.sin(ang + 2.4) * ah} L${x1 + Math.cos(ang - 2.4) * ah},${y1 + Math.sin(ang - 2.4) * ah} Z`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
      {glow && <path d={d} fill="none" stroke={col} strokeOpacity={0.35} strokeWidth={width * 2.6} strokeLinecap="round" strokeLinejoin="round" style={{ filter: "blur(10px)" }} />}
      <path d={d} fill="none" stroke="#14101c" strokeWidth={width + 8} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.55} />
      <path d={d} fill="none" stroke={col} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${dash} ${dash * 0.6}`} strokeDashoffset={off} />
      {arrow && <path d={head} fill={col} stroke="#14101c" strokeWidth={5} strokeLinejoin="round" />}
    </svg>
  );
};

/** soft glow ring at a 3D point (the "here it happens" highlight) */
export const Glow: React.FC<{ t: number; a: number; b: number; P: Proj; at: V3; r?: number; col?: string; pulse?: boolean }> = ({ t, a, b, P, at, r = 90, col = COL.ok, pulse = true }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.15, 0.25);
  if (k <= 0) return null;
  const [x, y, z] = P(at);
  if (z <= 0) return null;
  const s = pulse ? 1 + 0.12 * Math.sin((t - a) * 9) : 1;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
      <circle cx={x} cy={y} r={r * s} fill="none" stroke={col} strokeWidth={14} strokeOpacity={0.9} style={{ filter: "blur(3px)" }} />
      <circle cx={x} cy={y} r={r * s * 1.25} fill="none" stroke={col} strokeWidth={30} strokeOpacity={0.25} style={{ filter: "blur(10px)" }} />
    </svg>
  );
};

// ---------------- the composition ----------------
export const makeShort = (spec: ShortSpec) => {
  const Comp: React.FC = () => {
    const f = useCurrentFrame(), t = f / FPS;
    const [kit, setKit] = useState<Kit | null>(null);
    const [handle] = useState(() => delayRender("kit"));
    useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
    const mixOn = props().audio !== false;
    if (!kit) return null;
    let flash = 0;
    for (const fa of spec.FLASH_AT) if (f >= fa && f < fa + 4) flash = [1, 0.75, 0.45, 0.2][f - fa];
    const layers = spec.layersAt(f);
    const top = layers[layers.length - 1].id;
    const cam = spec.camAt(top, f);
    return (
      <AbsoluteFill style={{ background: spec.bg ?? "#cfe3f2" }}>
        {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} spec={spec} />)}
        {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
        {spec.overlay?.(t, f, top, cam)}
        <Caption t={t} words={spec.words} keys={spec.keywords} />
        {mixOn && <Audio src={staticFile(spec.audio)} />}
      </AbsoluteFill>
    );
  };
  return Comp;
};
export const projector = (cam: Cam): Proj => (p: V3) => project(cam, p);
