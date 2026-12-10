// "O pão de pedra da dona Neide" (por que o pão endurece na geladeira): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P } from "./story";
import { build, frame, stage } from "./scene";
import { V3 } from "../common/engine";

export const PaoShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "pao_mix.wav", words, bg: "#e8d0a8",
  keywords: ["geladeira", "endureceu", "rápido.", "pedra.", "toc,", "toc.", "duro", "seco.", "amido", "incha,", "água:", "macio.", "fileiras", "cristal,", "espreme", "fora.", "três", "vezes", "festa:", "música,", "espalhado,", "fila.", "freezer,", "mexer.", "forno", "quente", "amolece", "calor", "desmancha", "freezer.", "torrada"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const C = P.chains, C0 = P.chart, XB = P.xbread;
    return (
      <>
        {id === 1 && <Chip t={t} a={W.durar - 0.1} b={W.e} text="pra durar mais" y={330} col={COL.cool} check={false} size={50} />}
        {id === 2 && <Chip t={t} a={W.endureceu - 0.1} b={W.no} text="endureceu mais rápido" y={330} col={COL.energy} check={false} size={48} />}
        {id === 3 && <>
          <Callout t={t} a={W.pao2 - 0.05} b={W.pedra} P={Pj} at={[P.neide[0] + 0.25, 1.15, P.neide[2] + 0.25]} text="PÃO FRANCÊS" col="#ffd08a" icon="🥖" dx={-180} dy={-300} size={40} />
          <Label t={t} a={W.pedra - 0.05} b={W.o3} text="PEDRA!" y={330} size={170} col={COL.white} rot={-5} />
        </>}
        {id === 4 && <>
          <Label t={t} a={W.toc - 0.03} b={W.toc2 - 0.05} text="TOC!" y={380} size={170} col={COL.gold} rot={-6} />
          <Label t={t} a={W.toc2 - 0.03} b={W.sabe} text="TOC!" y={380} size={190} col={COL.gold} rot={6} />
        </>}
        {id === 5 && <>
          <Chip t={t} a={W.duro - 0.1} b={W.quando} text="pão duro ≠ pão seco" y={330} col={COL.gold} check={false} size={50} />
          <Callout t={t} a={W.seco - 0.1} b={W.quando} P={Pj} at={[XB[0] + 0.3, XB[1] + 0.1, XB[2] + 0.02]} text="A ÁGUA CONTINUA AQUI" col="#8fd8ff" icon="💧" dx={-60} dy={-420} size={38} />
        </>}
        {id === 6 && <>
          <Chip t={t} a={W.assa - 0.1} b={W.incha} text="no forno" y={330} col={COL.heat} check={false} size={50} />
          <Callout t={t} a={W.amido - 0.05} b={W.depois} P={Pj} at={[C[0] - 0.5, C[1] + 0.3, C[2]]} text="AMIDO" col="#fff3c8" icon="●" dx={-60} dy={-420} />
          <Chip t={t} a={W.incha - 0.1} b={W.segura} text="incha e se espalha" y={330} col={COL.gold} check={false} size={48} />
          <Callout t={t} a={W.agua - 0.05} b={W.depois} P={Pj} at={[C[0] + 0.6, C[1] - 0.2, C[2] + 0.2]} text="ÁGUA PRESA" col="#8fd8ff" icon="💧" dx={60} dy={400} />
          <Chip t={t} a={W.macio - 0.1} b={W.depois} text="fica macio" y={330} col={COL.ok} size={52} />
        </>}
        {id === 7 && <>
          <Chip t={t} a={W.esfria - 0.1} b={W.arrumar} text="esfriou…" y={330} col={COL.cool} check={false} size={50} />
          <Callout t={t} a={W.fileiras - 0.05} b={W.e5} P={Pj} at={[C[0] + 0.5, C[1] + 0.45, C[2]]} text="FILEIRAS APERTADAS" col="#fff3c8" icon="≡" dx={-80} dy={-420} size={40} />
          <Chip t={t} a={W.cristal - 0.1} b={W.espreme} text="feito cristal" y={330} col={COL.violet} check={false} size={50} />
          {[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2 + 0.6; return <Flow key={k} t={t} a={W.espreme - 0.1} b={W.e5} P={Pj} pts={[[C[0] + 0.55 * Math.cos(a), C[1] + 0.45 * Math.sin(a), C[2] + 0.2], [C[0] + 1.35 * Math.cos(a), C[1] + 1.05 * Math.sin(a), C[2] + 0.2]]} col={COL.cool} width={14} grow={0.3} speed={200} />; })}
          <Chip t={t} a={W.espreme - 0.1} b={W.e5} text="espreme a água pra fora" y={1180} col={COL.cool} size={44} />
        </>}
        {id === 8 && <>
          <Callout t={t} a={W.ate - 0.05} b={W.e6} P={Pj} at={[C0[0] - 1.1, 0.6, C0[2] + 0.25]} text="20 °C" col="#ffd08a" icon="🌡" dx={-30} dy={-460} size={40} />
          <Callout t={t} a={W.geladeira2 - 0.05} b={W.e6} P={Pj} at={[C0[0], 1.8, C0[2] + 0.25]} text="4 °C" col="#8fd8ff" icon="🌡" dx={150} dy={-120} size={40} />
          <BigNum t={t} a={W.tres - 0.05} b={W.e6} text="3x" sub="mais rápido" y={300} size={240} />
        </>}
        {id === 9 && <Chip t={t} a={W.musica - 0.1} b={W.acabou} text="com música: todo mundo espalhado" y={330} col={COL.gold} check={false} size={42} />}
        {id === 10 && <Chip t={t} a={W.acabou - 0.05} b={W.no3} text="acabou a música: fila!" y={330} col={COL.energy} check={false} size={48} />}
        {id === 11 && <>
          <BigNum t={t} a={W.freezer - 0.05} b={W.e8} text="-18 °C" sub="no freezer" y={330} size={200} col={COL.cool} />
          <Chip t={t} a={W.ninguem - 0.1} b={W.e8} text="ninguém se mexe" y={1180} col={COL.cool} size={50} />
        </>}
        {id === 12 && <>
          <Label t={t} a={W.forno - 0.05} b={W.porque} text="FORNO QUENTE" y={330} size={120} col={COL.heat} rot={-4} />
          <Chip t={t} a={W.amolece - 0.1} b={W.porque} text="amolece de novo" y={1180} col={COL.ok} size={50} />
        </>}
        {id === 13 && <>
          <Chip t={t} a={W.calor - 0.1} b={W.a6} text="o calor desmancha as fileiras" y={330} col={COL.heat} size={44} />
          <Callout t={t} a={W.desmancha} b={W.a6} P={Pj} at={[C[0] + 0.5, C[1] - 0.3, C[2] + 0.2]} text="ÁGUA VOLTA" col="#8fd8ff" icon="💧" dx={80} dy={400} />
        </>}
        {id === 15 && <Callout t={t} a={W.freezer2 - 0.1} b={W.e9} P={Pj} at={[P.fridge[0], 1.62, P.fridge[2]]} text="FREEZER" col="#8fd8ff" icon="❄" dx={-200} dy={-300} />}
        {id === 16 && <Chip t={t} a={W.torrada - 0.1} b={TOTAL / 30} text="a melhor torrada da casa" y={330} col={COL.gold} size={46} />}
      </>
    );
  },
});
export const PAO_FRAMES = TOTAL;
void ({} as V3);
