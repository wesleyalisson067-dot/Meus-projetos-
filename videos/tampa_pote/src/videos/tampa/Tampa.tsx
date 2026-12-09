// "O pote da dona Zuleica": 57 s vertical short, flat characters in a 3D toon world (same post chain as
// the bridge short: ink -> lens blur -> bloom + NEUTRAL tone map + grade, MSAA 4), plus the 2D layer on top:
// word-by-word captions, number labels, charge cards. Audio: public/tampa_mix.wav.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS, W } from "./story";
import WORDS from "./words.json";

export const TAMPA_FRAMES = TOTAL;

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("tampa kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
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
  const nopost = (getInputProps() as { nopost?: boolean }).nopost;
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
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = (getInputProps() as { nodof?: boolean }).nodof ? 0 : d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  return <primitive object={world.root} dispose={null} />;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- 2D layer ----------------
const FONT = "'Inter', 'DejaVu Sans', sans-serif";
const stroke = (px: number, col = "#000") => {
  const s: string[] = [];
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a * Math.PI) / 8) * px).toFixed(1)}px ${(Math.sin((a * Math.PI) / 8) * px).toFixed(1)}px 0 ${col}`);
  return s.join(",");
};
type Wd = { w: string; s: number; e: number };
const Caption: React.FC<{ t: number }> = ({ t }) => {
  if ((getInputProps() as { clean?: boolean }).clean) return null;
  const list = WORDS as Wd[];
  let cur: Wd | null = null;
  for (let i = 0; i < list.length; i++) {
    const nx = list[i + 1];
    if (t >= list[i].s - 0.03 && (!nx || t < nx.s - 0.03) && t < list[i].e + 0.45) cur = list[i];
  }
  if (!cur) return null;
  const k = Math.min(1, (t - cur.s + 0.03) / 0.08);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1180 }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 92, color: "#fff", textShadow: `${stroke(6)}, 0 10px 18px rgba(0,0,0,.35)`,
        transform: `scale(${0.86 + 0.14 * k})`, letterSpacing: -1 }}>{cur.w}</div>
    </AbsoluteFill>
  );
};
const pop = (t: number, a: number, b: number) => {
  if (t < a || t > b) return 0;
  return Math.min(1, (t - a) / 0.12, (b - t) / 0.15);
};
const Label: React.FC<{ t: number; a: number; b: number; text: string; x: number; y: number; col?: string; size?: number; rot?: number }> = ({ t, a, b, text, x, y, col = "#ffd84a", size = 110, rot = -4 }) => {
  if ((getInputProps() as { clean?: boolean }).clean) return null;
  const k = pop(t, a, b);
  if (k <= 0) return null;
  const sc = 0.6 + 0.4 * k + (k < 1 && t - a < 0.2 ? 0.12 * Math.sin(((t - a) / 0.2) * Math.PI) : 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`, opacity: k,
      fontFamily: FONT, fontWeight: 900, fontSize: size, color: col, textShadow: `${stroke(7)}, 0 12px 20px rgba(0,0,0,.4)`, whiteSpace: "nowrap" }}>{text}</div>
  );
};
export const TampaShort: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kit = useKit();
  const mix = (getInputProps() as { audio?: boolean }).audio !== false;
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Label t={t} a={W.palmito - 0.05} b={3.55} text="PALMITO" x={540} y={330} size={150} col="#7dff8a" rot={-4} />
      <Label t={t} a={W.dia - 0.3} b={6.75} text="TODO DIA" x={540} y={330} size={140} col="#ffd84a" rot={4} />
      <Label t={t} a={W.vermelho - 0.05} b={9.0} text="VERMELHO!" x={540} y={330} size={130} col="#ff6a6a" rot={-3} />
      <Label t={t} a={W.nada - 0.05} b={11.0} text="NADA." x={540} y={330} size={170} col="#ffffff" rot={3} />
      <Label t={t} a={W.nada2 - 0.05} b={13.95} text="NADA." x={540} y={330} size={170} col="#ffffff" rot={-3} />
      <Label t={t} a={W.oitenta - 0.05} b={16.2} text="82 ANOS" x={540} y={330} size={150} col="#ff9ac0" rot={-4} />
      <Label t={t} a={W.tsss - 0.05} b={20.4} text="TSSS..." x={540} y={330} size={150} col="#9fd8ff" rot={3} />
      <Label t={t} a={W.dois - 0.05} b={22.2} text="2 DEDOS" x={540} y={330} size={150} col="#ffd84a" rot={-3} />
      <Label t={t} a={W.quente - 0.05} b={25.5} text="QUENTE" x={540} y={300} size={150} col="#ffab5a" rot={-3} />
      <Label t={t} a={W.fraco - 0.05} b={28.2} text="AR FRACO" x={540} y={300} size={140} col="#9fd8ff" rot={3} />
      <Label t={t} a={W.empurrando - 0.05} b={30.7} text="EMPURRA" x={540} y={300} size={140} col="#6fb4ff" rot={-3} />
      <Label t={t} a={W.quilometros - 0.05} b={32.6} text="KM DE AR" x={540} y={300} size={150} col="#ffffff" rot={3} />
      <Label t={t} a={W.vinte - 0.05} b={37.2} text="20 KG" x={540} y={300} size={190} col="#ffd84a" rot={-4} />
      <Label t={t} a={W.iguais - 0.05} b={41.5} text="IGUAIS" x={540} y={300} size={160} col="#7dff8a" rot={3} />
      <Label t={t} a={W.livre - 0.1} b={43.05} text="LIVRE!" x={540} y={300} size={170} col="#ffffff" rot={-3} />
      <Label t={t} a={W.plop - 0.05} b={44.85} text="PLOP!" x={540} y={330} size={200} col="#ffd84a" rot={-5} />
      <Label t={t} a={W.agua - 0.05} b={46.7} text="ÁGUA QUENTE" x={540} y={330} size={120} col="#ffab5a" rot={3} />
      <Label t={t} a={W.dilata - 0.05} b={48.9} text="DILATA" x={540} y={300} size={160} col="#ff6a2a" rot={-3} />
      <Caption t={t} />
      {mix && <Audio src={staticFile("tampa_mix.wav")} />}
    </AbsoluteFill>
  );
};
