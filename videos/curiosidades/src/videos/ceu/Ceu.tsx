// "O céu laranja da Lia" (por que o céu é azul e o pôr do sol é laranja): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, OBS, SUN_NOON, SUN_LOW, ATMO_EDGE, splitAt } from "./story";
import { build, frame, stage } from "./scene";
import { V3, lerp3 } from "../common/engine";

const RAIN = ["#ff4a3a", "#ff9f2a", "#ffe23a", "#4ad86a", "#3a9aff", "#8a5aff"];
export const CeuShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "ceu_mix.wav", words, bg: "#1e2a4a",
  keywords: ["laranja.", "errado,", "azul.", "depende", "hora.", "branca,", "mistura", "cores.", "bilhões", "moléculas", "azul", "quica:", "cinco", "vezes", "vermelho,", "inteiro.", "fliperama:", "lado.", "baixinho,", "muito", "ar", "caminho,", "laranja", "vermelho", "inteiros.", "dez.", "caramelo,", "Marte.", "contrário."],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const E0 = P.easel, PR = P.prism, S1 = P.sun1, A = P.air, M0 = P.meadow;
    const eye: V3 = [M0[0], 1.2, M0[2]];
    return (
      <>
        {id === 1 && <Callout t={t} a={W.laranja - 0.1} b={W.a2} P={Pj} at={[E0[0], 1.5, E0[2] + 0.06]} text="CÉU LARANJA" col="#ffb066" icon="🎨" dx={180} dy={-320} />}
        {id === 2 && <>
          <Label t={t} a={W.errado - 0.05} b={W.o2} text="ERRADO!" y={330} size={150} col={COL.energy} rot={-5} />
          <Chip t={t} a={W.ceu2 - 0.1} b={W.a3} text="o céu é azul" y={330} col={COL.cool} check={false} size={52} />
        </>}
        {id === 3 && <Chip t={t} a={W.depende - 0.1} b={W.sabe} text="depende da hora" y={330} col={COL.gold} size={54} />}
        {id === 4 && <>
          <Flow t={t} a={W.luz - 0.1} b={W.quando} P={Pj} pts={[S1, [PR[0] - 0.25, PR[1] + 0.05, PR[2]]]} col="#ffffff" width={18} grow={0.4} speed={200} arrow={false} />
          <Chip t={t} a={W.branca - 0.1} b={W.mas} text="parece branca" y={330} col={COL.white} check={false} size={50} />
          {RAIN.map((c, k) => <Flow key={k} t={t} a={W.mistura - 0.2 + 0.04 * k} b={W.quando} P={Pj} pts={[[PR[0] + 0.2, PR[1] - 0.02, PR[2]], [PR[0] + 1.55, PR[1] - 0.45 - 0.2 * k, PR[2]]]} col={c} width={12} grow={0.4 * splitAt(t) + 0.3} speed={180} />)}
          <Chip t={t} a={W.mistura - 0.1} b={W.quando} text="mistura de todas as cores" y={330} col={COL.gold} size={46} />
        </>}
        {id === 5 && <>
          <Callout t={t} a={W.moleculas - 0.1} b={W.e3} P={Pj} at={[A[0] + 0.4, A[1] + 0.3, A[2]]} text="MOLÉCULAS DO AR" col="#c8d8f0" icon="●" dx={-250} dy={-200} size={40} />
          <BigNum t={t} a={W.bilhoes - 0.05} b={W.e3} text="bilhões" sub="pequenininhas" y={330} size={170} col={COL.cool} />
        </>}
        {id === 6 && <>
          <Chip t={t} a={W.azul2 - 0.1} b={W.ele} text="o azul é o que mais quica" y={330} col={COL.cool} size={46} />
          <BigNum t={t} a={W.cinco - 0.05} b={W.e6} text="5x" sub="mais espalhado que o vermelho" y={330} size={240} col={COL.cool} />
          <Chip t={t} a={W.espalha - 0.1} b={W.e7} text="pelo céu inteiro" y={330} col={COL.cool} size={50} />
          <Chip t={t} a={W.vermelho - 0.1} b={W.e7} text="vermelho: passa direto" y={1180} col={COL.energy} check={false} size={42} />
        </>}
        {id === 7 && <>
          <Chip t={t} a={W.bolinhas - 0.1} b={W.entao} text="fliperama" y={330} col={COL.violet} check={false} size={52} />
          <Chip t={t} a={W.pequenas - 0.1} b={W.entao} text="pequenas: pra todo lado" y={1180} col={COL.cool} check={false} size={44} />
        </>}
        {id === 8 && <>
          {[[-1.4, 6, -7], [1.2, 7, -8], [-2.0, 4.5, -6], [1.8, 4.8, -6], [0, 8, -9], [-0.4, 5.5, -10]].map(([x, y, z], i) => (
            <Flow key={i} t={t} a={W.olha - 0.1 + 0.05 * i} b={W.mas2} P={Pj} pts={[[M0[0] + x, y, M0[2] + z], eye]} col={COL.cool} width={12} grow={0.4} speed={200} />
          ))}
          <Chip t={t} a={W.chega - 0.1} b={W.mas2} text="pra onde olha, chega azul" y={330} col={COL.cool} size={46} />
        </>}
        {id === 9 && <>
          <Flow t={t} a={W.mas2} b={W.o7} P={Pj} pts={[SUN_NOON, OBS]} col="#ffffff" width={12} grow={0.3} speed={150} />
          <Callout t={t} a={W.mas2} b={W.o7} P={Pj} at={lerp3(SUN_NOON, OBS, 0.4)} text="MEIO-DIA: pouco ar" col="#ffffff" icon="☀" dx={150} dy={-260} size={36} />
          <Flow t={t} a={W.baixinho - 0.1} b={W.o7} P={Pj} pts={[SUN_LOW, OBS]} col={COL.heat} width={14} grow={0.5} speed={150} />
          <Callout t={t} a={W.atravessa - 0.1} b={W.o7} P={Pj} at={lerp3(SUN_LOW, OBS, 0.35)} text="FIM DA TARDE: muito ar" col="#ffb066" icon="🌅" dx={-60} dy={300} size={36} />
        </>}
        {id === 10 && <>
          <Flow t={t} a={-1} b={W.so} P={Pj} pts={[SUN_LOW, ATMO_EDGE, lerp3(ATMO_EDGE, OBS, 0.5)]} col="#ffffff" width={14} grow={0} speed={150} arrow={false} />
          <Flow t={t} a={-1} b={W.so} P={Pj} pts={[lerp3(ATMO_EDGE, OBS, 0.5), OBS]} col={COL.heat} width={14} grow={0} speed={150} />
          <Chip t={t} a={W.azul4 - 0.1} b={W.so} text="o azul fica pelo caminho" y={330} col={COL.cool} check={false} size={46} />
        </>}
        {id === 11 && <Chip t={t} a={W.so - 0.05} b={W.a6} text="só laranja e vermelho chegam" y={330} col={COL.heat} size={44} />}
        {id === 12 && <Chip t={t} a={W.dez - 0.1} b={W.ai} text="nota dez" y={330} col={COL.ok} size={52} />}
        {id === 13 && <>
          <Callout t={t} a={W.caramelo - 0.1} b={W.e13} P={Pj} at={[0.2, 1.25, -2.2]} text="CÉU CARAMELO" col="#e8c08a" icon="🎨" dx={-60} dy={-380} size={40} />
          <Callout t={t} a={W.azul5 - 0.1} b={W.e13} P={Pj} at={[0.2, 1.12, -2.2]} text="PÔR DO SOL AZUL" col="#9ac8ff" icon="🌅" dx={-40} dy={320} size={40} />
        </>}
        {id === 14 && <>
          <Label t={t} a={W.marte - 0.05} b={TOTAL / 30} text="MARTE" y={330} size={170} col="#ffb066" rot={-4} />
          <Chip t={t} a={W.tudo2 - 0.1} b={TOTAL / 30} text="lá é tudo ao contrário" y={560} col={COL.cool} size={46} />
        </>}
      </>
    );
  },
});
export const CEU_FRAMES = TOTAL;
