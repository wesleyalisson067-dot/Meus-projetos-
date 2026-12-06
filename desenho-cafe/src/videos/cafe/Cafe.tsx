// "O café e os cinco gatos" — ~108 s, 37 planos, bonecos em 3D. Mesma cadeia de acabamento da Torre de Pisa:
// contorno -> lente (pré + principal) -> visão dupla -> [bloom, tone map NEUTRAL, cor]. Por cima: flashes, as
// rachaduras na realidade (SVG) e o apagão final.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../pisa/ink";
import { LensBlur } from "../pisa/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../pisa/grade";
import { CafeWorld, TOTAL, FLASHES, shotAt, crackAt, END_FADE } from "./scene";

export const CAFE_FRAMES = TOTAL;

/** visão dupla: a imagem e duas cópias deslocadas */
class DoubleVision extends Effect {
  constructor() {
    super("DoubleVision", `uniform float amount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        if (abs(amount) < 0.0005) { outputColor = inputColor; return; }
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
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new CafeWorld(), []);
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
  fx.lens.focus = Math.max(0.3, world.focus.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = world.blur > 0 ? Math.max(world.blur, world.cInf) : world.cInf;
  fx.dbl.amount = world.dbl;
  const s = shotAt(f);
  gradeFor(fx.grade, s.light === "day" ? "day" : "golden");
  return <primitive object={world.root} dispose={null} />;
};

// rachaduras na realidade: linhas quebradas a partir de um ponto, que crescem com k
const CRACKS = (() => {
  const out: { d: string; len: number }[] = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 11; i++) {
    let x = 620, y = 760, a = (i / 11) * Math.PI * 2 + rnd() * 0.4, len = 0;
    let d = `M${x} ${y}`;
    for (let k = 0; k < 9; k++) {
      const step = 70 + rnd() * 110; a += (rnd() - 0.5) * 0.9;
      x += Math.cos(a) * step; y += Math.sin(a) * step; len += step; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    out.push({ d, len });
  }
  return out;
})();

export const CafeShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = FLASHES.reduce((a, F) => (f >= F && f < F + 4 ? [1, 0.7, 0.4, 0.15][f - F] : a), 0);
  const end = f >= END_FADE[0] ? Math.min(1, (f - END_FADE[0]) / (END_FADE[1] - END_FADE[0])) : 0;
  const ck = crackAt(f);
  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.1, far: 20000 }}>
        <Inner />
      </ThreeCanvas>
      {ck > 0.001 && (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          {CRACKS.map((c, i) => (
            <g key={i}>
              <path d={c.d} fill="none" stroke="#ffffff" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} strokeDasharray={c.len} strokeDashoffset={c.len * (1 - ck)} />
              <path d={c.d} fill="none" stroke="#120818" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={c.len} strokeDashoffset={c.len * (1 - ck)} />
              <path d={c.d} fill="none" stroke="#d8f4ff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={c.len} strokeDashoffset={c.len * (1 - ck)} />
            </g>
          ))}
        </svg>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {end > 0 && <AbsoluteFill style={{ background: "#000000", opacity: end }} />}
    </AbsoluteFill>
  );
};
