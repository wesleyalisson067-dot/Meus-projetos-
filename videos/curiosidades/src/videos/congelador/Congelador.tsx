// "A garrafa do Juninho" (por que a água cresce quando congela): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, Glow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, LAKE, openAt } from "./story";
import { build, frame, stage } from "./scene";
import { V3, lerp } from "../common/engine";

export const CongeladorShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "congelador_mix.wav", words, bg: "#2a3458",
  keywords: ["congelador,", "dez", "minutinhos.", "dormiu.", "pá!", "acordou.", "vidro", "congelado.", "encolhe", "frio.", "rebelde:", "gelo,", "cresce", "nove", "cento.", "buracos,", "favo", "mel.", "braços:", "espaço.", "boca.", "empurrou,", "estourou.", "boia.", "cima:", "cobertor,", "fundo,", "quatro", "graus.", "conserto.", "obrigado."],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const F0 = P.fridge, K0 = P.beaker, M = P.mol, BT = P.bottle, L0 = P.lake;
    const bot = LAKE.top - LAKE.d;
    const op = openAt(t), half = (lerp(0.4, 0.85, op) * 4) / 2 + 0.35;
    return (
      <>
        {id === 1 && <Chip t={t} a={W.so - 0.05} b={W.e} text="só 10 minutinhos" y={330} col={COL.cool} check={false} size={50} />}
        {id === 2 && <Chip t={t} a={W.madrugada - 0.1} b={W.pa} text="de madrugada…" y={330} col={COL.violet} check={false} size={50} />}
        <Label t={t} a={W.pa - 0.03} b={W.o2} text="PÁ!" y={340} size={240} col={COL.gold} rot={-7} />
        {id === 4 && <>
          <Callout t={t} a={W.caco - 0.05} b={W.sabe} P={Pj} at={[F0[0] - 0.15, 1.4, F0[2] - 0.05]} text="CACO DE VIDRO" col="#c8f0d0" icon="⚠" dx={100} dy={320} size={40} />
          <Callout t={t} a={W.refrigerante2 - 0.05} b={W.sabe} P={Pj} at={[F0[0] + 0.2, 1.48, F0[2] - 0.05]} text="REFRI CONGELADO" col="#ffd08a" icon="🧊" dx={60} dy={-330} size={40} />
        </>}
        {id === 5 && <>
          <Chip t={t} a={W.encolhe - 0.1} b={W.mas} text="no frio, quase tudo encolhe" y={330} col={COL.cool} check={false} size={44} />
          <Flow t={t} a={W.encolhe} b={W.mas} P={Pj} pts={[[P.balloon[0] - 0.9, 1.2, P.balloon[2]], [P.balloon[0] - 0.45, 1.2, P.balloon[2]]]} col={COL.cool} width={14} grow={0.3} speed={200} />
        </>}
        {id === 6 && <>
          <Callout t={t} a={W.agua - 0.05} b={W.quando} P={Pj} at={[K0[0] + 0.2, 0.4, K0[2] + 0.3]} text="ÁGUA" col="#8fd8ff" icon="💧" dx={170} dy={-260} />
          <Callout t={t} a={W.gelo - 0.05} b={W.as} P={Pj} at={[K0[0] + 0.2, 0.55, K0[2] + 0.3]} text="GELO" col="#e2f4ff" icon="🧊" dx={170} dy={-300} />
          <Flow t={t} a={W.vira - 0.05} b={W.as} P={Pj} pts={[[K0[0] - 0.45, 0.65, K0[2] + 0.36], [K0[0] + 0.45, 0.65, K0[2] + 0.36]]} col={COL.white} width={8} grow={0.2} speed={60} arrow={false} glow={false} />
          <Chip t={t} a={W.vira - 0.05} b={W.as} P={Pj} at={[K0[0] - 0.75, 0.65, K0[2] + 0.36]} text="antes" col={COL.white} check={false} size={34} />
          <BigNum t={t} a={W.nove - 0.05} b={W.as} text="+9%" sub="de volume" y={330} size={240} col={COL.cool} />
        </>}
        {id === 7 && <>
          <Callout t={t} a={W.moleculas - 0.05} b={W.desenho} P={Pj} at={[M[0] + 0.3, M[1] + 0.3, M[2]]} text="MOLÉCULA DE ÁGUA" col="#ffb0a8" icon="●" dx={60} dy={-420} size={38} />
          <Callout t={t} a={W.buracos - 0.05} b={W.e4} P={Pj} at={[M[0], M[1], M[2]]} text="BURACO" col="#ffffff" icon="○" dx={-140} dy={-460} size={40} />
          <Chip t={t} a={W.favo - 0.1} b={W.e4} text="feito favo de mel" y={1180} col={COL.gold} size={50} />
        </>}
        {id === 8 && <>
          <Flow t={t} a={W.abre - 0.1} b={W.a3} P={Pj} pts={[[P.line[0], 2.15, P.line[2]], [P.line[0] - half, 2.15, P.line[2]]]} col={COL.gold} width={16} grow={0.3} speed={200} />
          <Flow t={t} a={W.abre - 0.1} b={W.a3} P={Pj} pts={[[P.line[0], 2.15, P.line[2]], [P.line[0] + half, 2.15, P.line[2]]]} col={COL.gold} width={16} grow={0.3} speed={200} />
          <Chip t={t} a={W.ocupa - 0.1} b={W.a3} text="ocupa muito mais espaço" y={330} col={COL.gold} size={46} />
          <Label t={t} a={W.foto - 0.1} b={W.abre} text="📸 CLICK" y={1150} size={90} col={COL.white} rot={-3} />
        </>}
        {id === 9 && <>
          <Chip t={t} a={W.cheia - 0.1} b={W.o3} text="cheia até a boca" y={330} col={COL.cool} size={50} />
          {[[0.32, 0.5], [-0.32, 0.5], [0.3, 0.2], [-0.3, 0.2]].map(([dx, y], i) => (
            <Flow key={i} t={t} a={W.empurrou - 0.05} b={W.estourou - 0.05} P={Pj} pts={[[BT[0] + dx * 0.4, y + 0.3, BT[2] + 0.3], [BT[0] + dx * 1.9, y + 0.3, BT[2] + 0.3]]} col={COL.energy} width={16} grow={0.25} speed={220} />
          ))}
          <Label t={t} a={W.estourou - 0.03} b={W.e6} text="CRACK!" y={360} size={190} col={COL.gold} rot={-6} />
        </>}
        {id === 10 && <>
          <Callout t={t} a={W.gelo3 - 0.05} b={W.e7} P={Pj} at={[P.glass[0], 0.52, P.glass[2]]} text="GELO" col="#e2f4ff" icon="🧊" dx={-180} dy={-300} />
          <Chip t={t} a={W.boia - 0.1} b={W.e7} text="mais leve que a água: boia" y={330} col={COL.ok} size={44} />
        </>}
        {id === 11 && <>
          <Chip t={t} a={W.so2 - 0.1} b={W.a5} text="congela só por cima" y={330} col={COL.cool} check={false} size={48} />
          <Callout t={t} a={W.tampa - 0.05} b={W.e8} P={Pj} at={[L0[0] + 0.6, LAKE.top - 0.1, L0[2] + 1.0]} text="TAMPA DE GELO" col="#e2f4ff" icon="🧊" dx={-120} dy={-330} size={40} />
          <Chip t={t} a={W.cobertor - 0.1} b={W.e8} text="vira um cobertor" y={1180} col={COL.gold} size={48} />
        </>}
        {id === 12 && <>
          <Callout t={t} a={W.peixes - 0.05} b={W.a7} P={Pj} at={[L0[0] - 0.4, bot + 0.55, L0[2] + 0.6]} text="PEIXES" col="#ffd08a" icon="🐟" dx={160} dy={-300} size={40} />
          <BigNum t={t} a={W.quatro - 0.05} b={W.a7} text="4 °C" sub="no fundo do lago" y={330} size={230} col={COL.cool} />
        </>}
        {id === 14 && <Chip t={t} a={W.bem - 0.1} b={TOTAL / 30} text="os peixes vão bem" y={330} col={COL.ok} size={50} />}
      </>
    );
  },
});
export const CONGELADOR_FRAMES = TOTAL;
void Glow; void ({} as V3);
