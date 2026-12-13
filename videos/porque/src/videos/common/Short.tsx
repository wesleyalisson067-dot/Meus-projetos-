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
import { FPS, ShotDef, Cam, V3, Wd, project, norm, clamp01, hh } from "./engine";

const props = () => getInputProps() as { nopost?: boolean; nodof?: boolean; clean?: boolean; audio?: boolean; post?: { dpr?: number } };
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

export type FailDef = { at: number; back: number; hold?: number; rew?: number };
export type IconDef = { a: number; b: number; kind: "pause" | "play" | "ff" };
export type ShortSpec = WorldSpec & {
  TOTAL: number; FLASH_AT: number[];
  layersAt: (f: number) => { id: number; alpha: number }[];
  dofAt: (f: number) => { cInf: number; focus?: (f: number) => V3 };
  audio: string; words: Wd[];
  /** technical terms: every occurrence of each phrase is shown in yellow in the one-word caption */
  terms: string[];
  /** failures: the picture freezes in black and white at `at` (s), then rewinds to `back` (s) */
  FAILS?: FailDef[];
  /** pause / play / fast-forward icons in the top-right corner */
  ICONS?: IconDef[];
  /** "Parabéns!" party (confetti + hearts) from this time, and the call to action from CTA */
  PARTY?: number; CTA?: number;
  overlay?: (t: number, f: number, id: number, cam: Cam) => React.ReactNode;
  /** part of the picture (tints, vignettes): drawn under the overlay and kept during freezes */
  under?: (t: number, f: number, id: number, cam: Cam) => React.ReactNode;
  bg?: string;
};

const Inner: React.FC<{ id: number; kit: Kit; spec: ShortSpec; fw: number }> = ({ id, spec, fw }) => {
  const f = fw;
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

export const ShotView: React.FC<{ id: number; kit: Kit; alpha: number; spec: ShortSpec; fw: number }> = ({ id, kit, alpha, spec, fw }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(props().post?.dpr ? { dpr: props().post!.dpr } : {})} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 1500 }}>
      <Inner id={id} kit={kit} spec={spec} fw={fw} />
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

// ---------------- new reference patterns (the bridge video) ----------------
export const YELLOW = "#ffd84a";
const cap1 = (w: string) => { const c = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); return c ? c[0].toUpperCase() + c.slice(1) : ""; };
/** indices of the words that belong to a technical term */
const termIdx = (words: Wd[], terms: string[]) => {
  const on = new Set<number>(), nw = words.map((w) => norm(w.w));
  for (const t of terms) {
    const tw = t.split(/\s+/).map(norm).filter(Boolean);
    for (let i = 0; i + tw.length <= nw.length; i++) if (tw.every((x, k) => nw[i + k] === x)) for (let k = 0; k < tw.length; k++) on.add(i + k);
  }
  return on;
};
/** one-word caption (the bridge video): the word being spoken, alone, capitalised, centre of the screen; terms in yellow */
export const WordCaption: React.FC<{ t: number; words: Wd[]; keys: Set<number>; hide?: boolean }> = ({ t, words, keys, hide }) => {
  if (props().clean || hide) return null;
  let i = -1;
  for (let k = 0; k < words.length; k++) if (t >= words[k].s - 0.03) i = k; else break;
  if (i < 0) return null;
  const w = words[i];
  if (t > w.e + 0.45) return null;
  const txt = cap1(w.w);
  if (!txt) return null;
  const k = clamp01((t - w.s + 0.03) / 0.08);
  const isKey = keys.has(i);
  return (
    <div style={{ position: "absolute", left: 0, width: 1080, top: 1330, transform: `translateY(-50%) scale(${0.86 + 0.14 * ease(k)})`, textAlign: "center",
      fontFamily: FONT, fontWeight: 900, fontSize: 92, letterSpacing: -1, color: isKey ? YELLOW : "#ffffff",
      textShadow: `${strokeTxt(7, "#0d0b12")}, 0 8px 14px rgba(0,0,0,.45)` }}>{txt}</div>
  );
};
/** term label: yellow CAPS with a dark outline, slightly tilted, pinned to a 3D point (or a screen point) */
export const Term: React.FC<{ t: number; a: number; b: number; text: string; P?: Proj; at?: V3; x?: number; y?: number; dy?: number; size?: number; rot?: number }> = ({ t, a, b, text, P, at, x = 540, y = 360, dy = 0, size = 92, rot = -5 }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.14, 0.18);
  if (k <= 0) return null;
  let X = x, Y = y;
  if (P && at) { const [px, py, z] = P(at); if (z <= 0) return null; X = px; Y = Math.max(240, Math.min(1180, py + dy)); }
  const half = Math.min(500, 0.31 * size * Math.max(...text.split("\n").map((l) => l.length)));
  X = Math.max(half + 30, Math.min(1050 - half, X));
  const u = clamp01((t - a) / 0.25), over = 1 + 0.18 * Math.sin(u * Math.PI) * (1 - u);
  return (
    <div style={{ position: "absolute", left: X, top: Y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${(0.5 + 0.5 * ease(k)) * over})`, opacity: k,
      fontFamily: FONT, fontWeight: 900, fontSize: size, color: YELLOW, whiteSpace: "pre", textAlign: "center", lineHeight: 1.0, letterSpacing: 1,
      textShadow: `${strokeTxt(8, "#2a1a08")}, 0 12px 18px rgba(0,0,0,.4)` }}>{text}</div>
  );
};
/** red force arrow between two 3D points (or screen points), dark outline, grows in */
export const Arrow: React.FC<{ t: number; a: number; b: number; P?: Proj; from: V3 | [number, number]; to: V3 | [number, number]; col?: string; width?: number; pulse?: boolean }> = ({ t, a, b, P, from, to, col = "#ff3b30", width = 26, pulse = true }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.12, 0.15);
  if (k <= 0) return null;
  const sp = (p: V3 | [number, number]): [number, number, number] => (p.length === 3 && P ? P(p as V3) : [p[0], p[1], 1]);
  const [x0, y0, z0] = sp(from), [x1f, y1f, z1] = sp(to);
  if (z0 <= 0 || z1 <= 0) return null;
  const g = ease(clamp01((t - a) / 0.25)) * (pulse ? 1 + 0.06 * Math.sin((t - a) * 10) : 1);
  const x1 = x0 + (x1f - x0) * g, y1 = y0 + (y1f - y0) * g;
  const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 4) return null;
  const hw = width * 1.25, hl = width * 1.7;
  const nx = -Math.sin(ang), ny = Math.cos(ang), bx = x1 - Math.cos(ang) * hl, by = y1 - Math.sin(ang) * hl;
  const pts = [[x0 + nx * width / 2, y0 + ny * width / 2], [bx + nx * width / 2, by + ny * width / 2], [bx + nx * hw, by + ny * hw], [x1, y1],
    [bx - nx * hw, by - ny * hw], [bx - nx * width / 2, by - ny * width / 2], [x0 - nx * width / 2, y0 - ny * width / 2]];
  const d = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L") + " Z";
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
      <path d={d} fill={col} stroke="#1a0d0d" strokeWidth={6} strokeLinejoin="round" />
    </svg>
  );
};
/** pause / play / fast-forward icon (top right), rewind icon (top centre) */
const IconSvg: React.FC<{ kind: "pause" | "play" | "ff" | "rew"; x: number; y: number; s: number; o: number }> = ({ kind, x, y, s, o }) => {
  const st = { fill: "#ffffff", stroke: "#20232c", strokeWidth: 0.09, strokeLinejoin: "round" as const };
  const tri = (x0: number, dir: number) => `M${x0},0.15 L${x0 + dir * 0.48},0.5 L${x0},0.85 Z`;
  return (
    <svg width={s} height={s} viewBox="0 0 1 1" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, opacity: o, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))", overflow: "visible" }}>
      {kind === "pause" && <><rect x={0.2} y={0.12} width={0.2} height={0.76} rx={0.05} {...st} /><rect x={0.6} y={0.12} width={0.2} height={0.76} rx={0.05} {...st} /></>}
      {kind === "play" && <path d="M0.24,0.1 L0.86,0.5 L0.24,0.9 Z" {...st} />}
      {kind === "ff" && <><path d={tri(0.06, 1)} {...st} /><path d={tri(0.48, 1)} {...st} /></>}
      {kind === "rew" && <><path d={tri(0.52, -1)} {...st} /><path d={tri(0.94, -1)} {...st} /></>}
    </svg>
  );
};
/** horizontal VHS streaks of the rewind */
const RewindLines: React.FC<{ t: number }> = ({ t }) => {
  const ys: number[] = [];
  for (let i = 0; i < 26; i++) ys.push(((i * 83 + Math.floor(t * 30) * 37 * (i % 3 + 1)) % 1920));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {ys.map((y, i) => <rect key={i} x={0} y={y} width={1080} height={i % 4 ? 3 : 6} fill="#ffffff" opacity={i % 4 ? 0.55 : 0.8} />)}
    </svg>
  );
};
/** confetti + floating hearts (the happy ending) */
export const Party: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  if (props().clean || t < a) return null;
  const u = t - a, cols = ["#ff5a7a", "#ffd84a", "#5ec2e0", "#9a6aff", "#5ee08a", "#ff9f43"];
  const conf = Array.from({ length: 70 }, (_, i) => {
    const x0 = hh(i, 1) * 1080, sp = 260 + 260 * hh(i, 2), y = -60 + (u - hh(i, 3) * 0.6) * sp, x = x0 + 60 * Math.sin(u * (2 + 3 * hh(i, 4)) + i);
    if (y < -60 || y > 1980) return null;
    return <rect key={"c" + i} x={x} y={y} width={14} height={26} rx={3} fill={cols[i % 6]} transform={`rotate(${(u * 300 * (hh(i, 5) - 0.5) + i * 40).toFixed(1)} ${x + 7} ${y + 13})`} />;
  });
  const hearts = Array.from({ length: 14 }, (_, i) => {
    const t0 = hh(i, 7) * 1.4, v = u - t0;
    if (v < 0) return null;
    const x = 120 + hh(i, 8) * 840 + 40 * Math.sin(v * 3 + i), y = 1250 - v * (220 + 120 * hh(i, 9)), s = 50 + 50 * hh(i, 10), o = clamp01(3 - v);
    if (y < 120 || o <= 0) return null;
    return <path key={"h" + i} transform={`translate(${x},${y}) scale(${s / 100})`} opacity={o}
      d="M0,30 C-55,-10 -40,-55 0,-28 C40,-55 55,-10 0,30 Z" fill="#ff3d73" stroke="#7a0b2a" strokeWidth={6} />;
  });
  return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>{hearts}{conf}</svg>;
};
/** call to action: comment + follow the channel */
export const CtaBar: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  if (props().clean || t < a) return null;
  const k = ease(clamp01((t - a) / 0.3)), k2 = ease(clamp01((t - a - 0.5) / 0.3));
  return (
    <>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 250, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * -40}px)`, fontFamily: FONT, fontWeight: 900 }}>
        <div style={{ fontSize: 46, color: "#ffffff", textShadow: strokeTxt(5, "#0d0b12"), letterSpacing: 0.5 }}>QUAL É O PRÓXIMO PORQUÊ?</div>
        <div style={{ fontSize: 70, color: YELLOW, textShadow: `${strokeTxt(7, "#2a1a08")}, 0 10px 16px rgba(0,0,0,.4)`, marginTop: 6 }}>COMENTA AQUI 👇</div>
      </div>
      <div style={{ position: "absolute", left: 540, top: 1490, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * k2})`, opacity: k2, background: "rgba(13,11,18,.82)",
        border: "5px solid #ffffff", borderRadius: 26, padding: "12px 34px", fontFamily: FONT, fontWeight: 900, fontSize: 54, color: "#ffffff", whiteSpace: "nowrap",
        boxShadow: "0 10px 24px rgba(0,0,0,.4)" }}>Ciência Desenhada</div>
    </>
  );
};

/** speech bubble pinned to a 3D point (a head), tail pointing down to it */
export const Bubble: React.FC<{ t: number; a: number; b: number; text: string; P?: Proj; at?: V3; x?: number; y?: number; dx?: number; dy?: number; size?: number; col?: string }> = ({ t, a, b, text, P, at, x = 540, y = 600, dx = 0, dy = -170, size = 52, col = "#ffffff" }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.12, 0.15);
  if (k <= 0) return null;
  let X = x, Y = y;
  if (P && at) { const [px, py, z] = P(at); if (z <= 0) return null; X = px; Y = py; }
  const hw = Math.min(520, 0.29 * size * text.length + 40), bx = Math.max(hw + 20, Math.min(1060 - hw, X + dx)), by = Math.max(260, Y + dy);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
        <path d={`M${bx - 30},${by + 20} L${X + (bx - X) * 0.25},${Y - 40} L${bx + 30},${by + 20} Z`} fill={col} stroke="#14101c" strokeWidth={7} strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", left: bx, top: by, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * ease(k)})`, opacity: k, background: col, border: "7px solid #14101c",
        borderRadius: 40, padding: "14px 30px", fontFamily: FONT, fontWeight: 900, fontSize: size, color: "#14101c", whiteSpace: "nowrap", boxShadow: "0 10px 20px rgba(0,0,0,.3)" }}>{text}</div>
    </>
  );
};
/** night / mood tint over the picture (multiply) */
export const Tint: React.FC<{ col: string; o: number }> = ({ col, o }) => (o > 0 ? <AbsoluteFill style={{ background: col, mixBlendMode: "multiply", opacity: o }} /> : null);
/** thermometer (the reference's measuring graphic): level 0..1, label under it */
export const Thermo: React.FC<{ t: number; a: number; b: number; level: number; label: string; x?: number; y?: number; col?: string }> = ({ t, a, b, level, label, x = 900, y = 520, col = "#ff3b30" }) => {
  if (props().clean) return null;
  const k = pop(t, a, b, 0.15, 0.2);
  if (k <= 0) return null;
  const H = 300, lv = clamp01(level);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * ease(k)})`, opacity: k }}>
      <svg width={140} height={420} style={{ overflow: "visible" }}>
        <rect x={45} y={10} width={50} height={H} rx={25} fill="#ffffff" stroke="#14101c" strokeWidth={8} />
        <rect x={57} y={10 + 12 + (H - 24) * (1 - lv)} width={26} height={(H - 24) * lv + 20} rx={13} fill={col} />
        <circle cx={70} cy={H + 30} r={44} fill={col} stroke="#14101c" strokeWidth={8} />
        {[0.25, 0.5, 0.75].map((q, i) => <line key={i} x1={95} x2={110} y1={10 + H * q} y2={10 + H * q} stroke="#14101c" strokeWidth={6} />)}
      </svg>
      <div style={{ position: "absolute", left: 70, top: 395, transform: "translateX(-50%)", fontFamily: FONT, fontWeight: 900, fontSize: 64, color: "#ffffff", textShadow: strokeTxt(6, "#14101c"), whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
};

// ---------------- the composition ----------------
const FAIL_HOLD = 0.62, FAIL_REW = 0.78;
/** world frame for a real frame: freezes on each failure, then plays backwards to the rewind target */
export const remapFor = (FAILS: FailDef[] = []) => (f: number) => {
  for (const fl of FAILS) {
    const a = Math.round(fl.at * FPS), h = Math.round((fl.at + (fl.hold ?? FAIL_HOLD)) * FPS), r = Math.round((fl.at + (fl.hold ?? FAIL_HOLD) + (fl.rew ?? FAIL_REW)) * FPS);
    if (f >= a && f < h) return a;
    if (f >= h && f < r) { const u = (f - h) / (r - h); return Math.round(a + (Math.round(fl.back * FPS) - a) * (u * u * (3 - 2 * u))); }
  }
  return f;
};
/** the end of a failure (freeze + rewind): the next shot starts here */
export const failEnd = (fl: FailDef) => fl.at + (fl.hold ?? FAIL_HOLD) + (fl.rew ?? FAIL_REW);
const failState = (FAILS: FailDef[] = [], t: number) => {
  for (const fl of FAILS) {
    const h = fl.at + (fl.hold ?? FAIL_HOLD), r = failEnd(fl);
    if (t >= fl.at && t < h) return { gray: 1, rew: 0, k: (t - fl.at) / (h - fl.at) };
    if (t >= h && t < r) return { gray: 0, rew: 1, k: (t - h) / (r - h) };
  }
  return { gray: 0, rew: 0, k: 0 };
};

export const makeShort = (spec: ShortSpec) => {
  const remap = remapFor(spec.FAILS);
  const keys = termIdx(spec.words, spec.terms);
  const Comp: React.FC = () => {
    const f = useCurrentFrame(), t = f / FPS;
    const [kit, setKit] = useState<Kit | null>(null);
    const [handle] = useState(() => delayRender("kit"));
    useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
    const mixOn = props().audio !== false;
    if (!kit) return null;
    const fw = remap(f);
    let flash = 0;
    for (const fa of spec.FLASH_AT) if (f >= fa && f < fa + 4) flash = [1, 0.75, 0.45, 0.2][f - fa];
    const layers = spec.layersAt(fw);
    const top = layers[layers.length - 1].id;
    const cam = spec.camAt(top, fw);
    const fs = failState(spec.FAILS, t);
    const filt = fs.gray ? "grayscale(1) contrast(1.08) brightness(1.04)" : fs.rew ? "grayscale(0.55) saturate(0.8) brightness(1.18) contrast(0.9)" : "none";
    const zoomK = fs.gray ? 1 + 0.05 * ease(fs.k) : fs.rew ? 1.05 - 0.05 * fs.k : 1;
    const icon = (spec.ICONS ?? []).find((ic) => t >= ic.a && t < ic.b);
    const clean = props().clean;
    return (
      <AbsoluteFill style={{ background: spec.bg ?? "#cfe3f2", overflow: "hidden" }}>
        <AbsoluteFill style={{ filter: filt, transform: `scale(${zoomK})` }}>
          {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} spec={spec} fw={fw} />)}
          {spec.under?.(fw / FPS, fw, top, cam)}
          {!fs.rew && !fs.gray && spec.overlay?.(fw / FPS, fw, top, cam)}
        </AbsoluteFill>
        {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
        {fs.rew > 0 && !clean && <><AbsoluteFill style={{ background: "#ffffff", opacity: 0.12 }} /><RewindLines t={t} /><IconSvg kind="rew" x={540} y={420} s={150} o={1} /></>}
        {icon && !fs.rew && !fs.gray && !clean && <IconSvg kind={icon.kind} x={950} y={230} s={92} o={icon.kind === "play" ? clamp01((icon.b - t) / 0.15) : clamp01((t - icon.a) / 0.1)} />}
        {spec.PARTY !== undefined && <Party t={t} a={spec.PARTY} />}
        {spec.CTA !== undefined && <CtaBar t={t} a={spec.CTA} />}
        <WordCaption t={t} words={spec.words} keys={keys} hide={fs.gray > 0 || fs.rew > 0} />
        {mixOn && <Audio src={staticFile(spec.audio)} />}
      </AbsoluteFill>
    );
  };
  return Comp;
};
export const projector = (cam: Cam): Proj => (p: V3) => project(cam, p);
