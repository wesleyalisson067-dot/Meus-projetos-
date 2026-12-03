// "Os sete filhotes" — ~57 s, 21 planos, bonecos em 3D. Mesma cadeia de acabamento da Torre de Pisa:
// contorno -> lente (pré + principal) -> visão dupla -> [bloom, tone map NEUTRAL, cor]. Lembrança: vinheta branca + sépia.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../pisa/ink";
import { LensBlur } from "../pisa/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../pisa/grade";
import { GatosWorld, TOTAL, FLASHES, MEMORY, shotAt, focusAt, warpF, cInfAt } from "./scene";

export const GATOS_FRAMES = TOTAL;

/** visão dupla de quem acabou de acordar: a imagem e duas cópias deslocadas */
class DoubleVision extends Effect {
  constructor() {
    super("DoubleVision", `uniform float amount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        if (amount < 0.0005) { outputColor = inputColor; return; }
        vec2 o = vec2(amount, amount * 0.18);
        vec4 a = texture2D(inputBuffer, clamp(uv + o, 0.0, 1.0));
        vec4 b = texture2D(inputBuffer, clamp(uv - o * vec2(1.0, -0.6), 0.0, 1.0));
        outputColor = vec4(inputColor.rgb * 0.46 + a.rgb * 0.30 + b.rgb * 0.24, 1.0);
      }`, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["amount", new THREE.Uniform(0)]]) });
  }
  set amount(v: number) { this.uniforms.get("amount")!.value = v; }
}

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = warpF(useCurrentFrame());
  const { camera, scene } = useThree();
  const world = useMemo(() => new GatosWorld(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    dbl: new DoubleVision(),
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
    c.addPass(new EffectPass(camera, fx.dbl));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  const dbs = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, dt) => {
    if (nopost) { gl.render(scene, camera); return; }
    gl.getSize(dbs);
    const ib = composer.inputBuffer;
    if (ib.width !== Math.round(dbs.x * gl.getPixelRatio()) || ib.height !== Math.round(dbs.y * gl.getPixelRatio())) composer.setSize(dbs.x, dbs.y);
    composer.render(dt);
  }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  world.update(f, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  const vis = world.vision(f);
  const fp = focusAt(f, world);
  fx.lens.focus = vis.blur > 0 ? 0.2 : Math.max(0.3, fp.sub(cam.position).dot(fwd));
  fx.lens.cInf = vis.blur > 0 ? vis.blur : cInfAt(f);
  fx.dbl.amount = vis.dbl;
  const s = shotAt(f);
  gradeFor(fx.grade, s.light === "day" ? "day" : "golden");
  return <primitive object={world.root} dispose={null} />;
};

export const GatosShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = FLASHES.reduce((a, F) => (f >= F && f < F + 4 ? [1, 0.7, 0.4, 0.15][f - F] : a), 0);
  const mem = f >= MEMORY[0] && f < MEMORY[1];
  const end = f >= TOTAL - 12 ? Math.min(1, (f - (TOTAL - 12)) / 10) : 0;
  return (
    <AbsoluteFill style={{ background: "#bcd6f0" }}>
      <AbsoluteFill style={{ filter: mem ? "sepia(0.45) saturate(1.1) brightness(1.04)" : undefined }}>
        <ThreeCanvas width={1080} height={1920} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
          camera={{ fov: 40, near: 0.1, far: 20000 }}>
          <Inner />
        </ThreeCanvas>
      </AbsoluteFill>
      {mem && <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 52% at 50% 50%, rgba(255,250,236,0) 55%, rgba(255,250,236,0.75) 82%, rgba(255,250,236,0.97) 100%)" }} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {end > 0 && <AbsoluteFill style={{ background: "#000000", opacity: end }} />}
    </AbsoluteFill>
  );
};
