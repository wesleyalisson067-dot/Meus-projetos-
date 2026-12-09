// "O beijo errado": 57 s vertical short, flat characters in a 3D toon world (same post chain as
// the bridge short: ink -> lens blur -> bloom + NEUTRAL tone map + grade, MSAA 4), plus the 2D layer on top:
// word-by-word captions, number labels, charge cards. Audio: public/oculos_mix.wav.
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

export const OCULOS_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("oculos kit"));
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
  fx.lens.cInf = d.cInf;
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
export const OculosShort: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kit = useKit();
  const mix = (getInputProps() as { audio?: boolean }).audio !== false;
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Label t={t} a={W.sogra - 0.05} b={3.5} text="OPS!" x={540} y={330} size={170} col="#ff6a8a" rot={-5} />
      <Label t={t} a={W.dois - 0.05} b={7.0} text="2 °C" x={540} y={340} size={190} col="#9fd8ff" rot={-4} />
      <Label t={t} a={W.lurdes - 0.05} b={20.62} text="A SOGRA!" x={540} y={330} size={140} col="#ff6a8a" rot={4} />
      <Label t={t} a={W.quente - 0.05} b={23.6} text="AR QUENTE" x={540} y={330} size={130} col="#ffab5a" rot={-3} />
      <Label t={t} a={W.vapor - 0.05} b={24.75} text="VAPOR" x={540} y={330} size={150} col="#6fb4ff" rot={3} />
      <Label t={t} a={W.duzentas - 0.05} b={26.12} text="200 PESSOAS" x={540} y={330} size={120} col="#ffffff" rot={-3} />
      <Label t={t} a={W.gelada - 0.05} b={30.0} text="LENTE GELADA" x={540} y={330} size={115} col="#9fd8ff" rot={3} />
      <Label t={t} a={W.milhares - 0.05} b={34.2} text="MILHARES" x={540} y={250} size={140} col="#ffffff" rot={-3} />
      <Label t={t} a={W.mesma - 0.05} b={38.2} text="MESMA COISA" x={540} y={330} size={120} col="#ffd84a" rot={3} />
      <Label t={t} a={W.ano - 0.05} b={41.5} text="1 ANO DEPOIS" x={540} y={330} size={120} col="#ffffff" rot={-3} />
      <Label t={t} a={W.detergente - 0.05} b={44.5} text="DETERGENTE" x={540} y={330} size={125} col="#ffd84a" rot={3} />
      <Label t={t} a={W.pelicula - 0.05} b={48.7} text="PELÍCULA LISA" x={540} y={330} size={110} col="#7dff8a" rot={-3} />
      <Label t={t} a={W.transparente - 0.05} b={51.45} text="TRANSPARENTE" x={540} y={250} size={110} col="#ffffff" rot={3} />
      <Label t={t} a={W.nunca - 0.05} b={53.5} text="NUNCA MAIS" x={540} y={330} size={140} col="#7dff8a" rot={-4} />
      <Caption t={t} />
      {mix && <Audio src={staticFile("oculos_mix.wav")} />}
    </AbsoluteFill>
  );
};
