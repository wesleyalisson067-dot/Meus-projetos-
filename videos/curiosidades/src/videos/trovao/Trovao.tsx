// "Seu Zé e o trovão" (por que o raio vem antes do trovão): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, Glow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, countAt, soundAt } from "./story";
import { build, frame, stage } from "./scene";
import { V3, lerp3 } from "../common/engine";

const S = P.sbolt;
export const TrovaoShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "trovao_mix.wav", words, bg: "#5d6a80",
  keywords: ["distância", "tempestade", "dedos.", "Clarão!", "nove.", "trovão.", "quilômetros,", "mesmo", "instante.", "trinta", "mil", "graus,", "cinco", "sol.", "explode:", "luz", "som", "pé:", "trezentos", "quarenta", "Três", "segundos", "quilômetro.", "chute", "depois.", "clarão.", "um.", "rápido"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const n = countAt(t);
    const boat: V3 = [0, 0.9, 0];
    const far: V3 = [P.bolt[0], 8, P.bolt[2]];
    return (
      <>
        {id === 1 && <Chip t={t} a={W.contando - 0.1} b={W.ele} text="contando nos dedos" y={330} col={COL.gold} check={false} size={50} />}
        <Label t={t} a={W.clarao - 0.03} b={W.seu2} text="CLARÃO!" y={330} size={160} col={COL.white} rot={-5} />
        {id === 4 && n > 0 && <BigNum t={t} a={W.um - 0.05} b={W.ai - 0.05} text={String(n)} sub="segundos" y={320} size={260} />}
        <Label t={t} a={W.trovao - 0.05} b={W.tres2} text="BRRRUM!" y={330} size={160} col={COL.cool} rot={4} />
        {id === 6 && <>
          <BigNum t={t} a={W.tres2 - 0.05} b={W.sabe - 0.05} text="3 km" sub="9 segundos ÷ 3" y={300} size={220} />
          <Chip t={t} a={W.da - 0.05} b={W.sabe} text="dá tempo" y={1170} col={COL.ok} size={52} />
        </>}
        {id === 7 && <>
          <Callout t={t} a={W.raio - 0.05} b={W.o4 + 0.1} P={Pj} at={[S[0] + 0.15, 3.2, S[2]]} text="RAIO" col="#fff3a8" icon="⚡" dx={170} dy={-200} />
          <Callout t={t} a={W.trovao2 - 0.05} b={W.o4 + 0.1} P={Pj} at={[S[0] - 0.15, 1.4, S[2]]} text="TROVÃO" col="#bfe6ff" icon="🔊" dx={-150} dy={180} />
          <Chip t={t} a={W.mesmo - 0.1} b={W.o4 + 0.1} text="nascem no mesmo instante" y={300} col={COL.ok} size={44} />
        </>}
        {id === 8 && <>
          <Glow t={t} a={W.esquenta - 0.05} b={W.o6} P={Pj} at={[S[0], 2.2, S[2]]} r={150} col={COL.heat} />
          <BigNum t={t} a={W.trinta - 0.05} b={W.cinco - 0.1} text="30.000 °C" sub="ar em volta do raio" y={300} size={150} />
          <BigNum t={t} a={W.cinco - 0.05} b={W.o6} text="5x" sub="mais quente que o Sol" y={300} size={230} />
          <Callout t={t} a={W.superficie - 0.05} b={W.o6} P={Pj} at={[S[0] + 1.0, 2.75, S[2] - 0.6]} text="SOL ~5.500 °C" col="#ffd08a" icon="☀" dx={-60} dy={330} size={40} />
        </>}
        {id === 9 && <>
          <Chip t={t} a={W.estufa - 0.05} b={W.explode} text="o ar estufa" y={300} col={COL.heat} check={false} size={50} />
          <Label t={t} a={W.explode - 0.05} b={W.isso} text="BUUM!" y={330} size={180} col={COL.gold} rot={-5} />
          <Callout t={t} a={W.trovao3 - 0.05} b={W.so2 + 0.1} P={Pj} at={[S[0] + 0.9, 2.3, S[2]]} text="TROVÃO" col="#bfe6ff" icon="🔊" dx={0} dy={-480} />
        </>}
        {id === 10 && <>
          <Flow t={t} a={W.luz - 0.05} b={W.e6} P={Pj} pts={[far, lerp3(far, boat, 0.5), boat]} col="#fff3a8" width={16} grow={0.15} speed={900} />
          <Callout t={t} a={W.luz - 0.05} b={W.som - 0.1} P={Pj} at={lerp3(far, boat, 0.62)} text="LUZ: na hora" col="#fff3a8" icon="⚡" dx={-80} dy={-260} size={40} />
          <Flow t={t} a={W.som - 0.05} b={W.e6} P={Pj} pts={[far, lerp3(far, boat, 0.001 + 0.999 * soundAt(t))]} col={COL.cool} width={22} grow={0} speed={120} />
          <Callout t={t} a={W.som - 0.05} b={W.e6} P={Pj} at={lerp3(far, boat, soundAt(t))} text="SOM: a pé" col="#bfe6ff" icon="🔊" dx={120} dy={-200} size={40} />
          <BigNum t={t} a={W.trezentos - 0.05} b={W.tres3 - 0.1} text="340 m/s" sub="velocidade do som" y={280} size={170} />
          <BigNum t={t} a={W.tres3 - 0.05} b={W.e6} text="3 s = 1 km" y={280} size={150} />
        </>}
        {id === 11 && <>
          <Callout t={t} a={W.jogador - 0.05} b={W.remaram} P={Pj} at={[P.player[0], 1.6, P.player[2]]} text="CHUTE" col="#ffd9a8" icon="⚽" dx={0} dy={-260} size={42} />
          <Chip t={t} a={W.chutar - 0.05} b={W.ouvir} text="vê agora" y={420} col={COL.gold} size={50} />
          <Flow t={t} a={W.chutar} b={W.remaram} P={Pj} pts={[[P.player[0], 1.0, P.player[2]], [P.fan[0] + 0.3, 1.4, P.fan[2] - 1]]} col={COL.cool} width={18} grow={W.ouvir - W.chutar} speed={160} />
          <Label t={t} a={W.ouvir - 0.05} b={W.remaram} text="TUM!" y={760} size={150} col={COL.cool} rot={5} />
          <Chip t={t} a={W.ouvir - 0.05} b={W.remaram} text="ouve depois" y={420} col={COL.cool} size={50} />
        </>}
        {id === 13 && <>
          <Label t={t} a={W.clarao2 - 0.03} b={W.seu3} text="CLARÃO!" y={330} size={160} col={COL.white} rot={-5} />
          <BigNum t={t} a={W.um2 - 0.05} b={W.e8} text="1" sub="segundo… 333 metros!" y={330} size={260} col={COL.energy} />
        </>}
        <Label t={t} a={W.nunca - 0.05} b={TOTAL / 30} text="REMA!!!" y={330} size={180} col={COL.gold} rot={-6} />
      </>
    );
  },
});
export const TROVAO_FRAMES = TOTAL;
