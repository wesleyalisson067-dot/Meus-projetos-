// "O chef que chorou" (por que a cebola faz chorar): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, Glow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, CELL } from "./story";
import { build, frame, stage } from "./scene";

const C = P.cell, O = P.onion, E = P.bigEye;
export const CebolaShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "cebola_mix.wav", words,
  keywords: ["durão", "chorou", "emoção.", "lágrima.", "dez", "cebolas", "armadilha.", "gavetas", "separadas.", "rompe", "gás,", "olho.", "ardência", "lágrimas,", "alarme", "anti-ladrão", "gelada", "frio,", "afiada", "esmagar.", "perdeu.", "chorou."],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        <Label t={t} a={W.chorou - 0.05} b={3.0} text="BUÁÁÁ!" y={300} size={170} col={COL.cool} rot={-5} />
        {id === 1 && <Chip t={t} a={W.emocao - 0.1} b={4.5} text="✗ não foi emoção" y={500} col={COL.energy} check={false} size={48} />}
        <BigNum t={t} a={W.trinta - 0.05} b={W.na2 - 0.1} text="30 ANOS" sub="de cozinha" y={290} size={170} />
        {id === 2 && <Chip t={t} a={W.lagrima - 0.1} b={W.na2} text="0 lágrimas" y={540} col={COL.cool} check={false} size={48} />}
        <BigNum t={t} a={W.dez - 0.05} b={W.na3 - 0.1} text="10" sub="cebolas em 1 minuto" y={300} size={230} />
        {id === 4 && <Chip t={t} a={W.terceira - 0.1} b={W.quinta - 0.05} text="cebola nº 3" y={400} col={COL.heat} check={false} size={50} />}
        {id === 4 && <Chip t={t} a={W.quinta - 0.05} b={W.os} text="cebola nº 5" y={400} col={COL.energy} check={false} size={50} />}
        <Label t={t} a={W.solucava - 0.05} b={W.os} text="SNIF!" y={620} size={150} col={COL.cool} rot={6} />
        <Label t={t} a={W.nota - 0.05} b={W.sabe - 0.05} text="NOTA 10!" y={300} size={150} col={COL.gold} rot={-4} />
        {id === 6 && <>
          <Callout t={t} a={W.cebola - 0.05} b={W.dentro} P={Pj} at={[O[0] + 0.45, O[1] + 0.35, O[2]]} text="CEBOLA" col="#ffd9a8" icon="🧅" dx={120} dy={-330} />
          <Label t={t} a={W.armadilha - 0.05} b={W.dentro} text="ARMADILHA!" y={1130} size={120} col={COL.energy} rot={3} />
        </>}
        {id === 7 && <>
          <Callout t={t} a={W.dois - 0.05} b={W.quando + 0.1} P={Pj} at={[C[0] - 0.2, C[1] + 0.4, C[2] + 0.25]} text="ENZIMA" col="#ffb27a" icon="A" dx={-150} dy={-420} />
          <Callout t={t} a={W.ingredientes + 0.2} b={W.quando + 0.1} P={Pj} at={[C[0] + 0.2, C[1] - 0.45, C[2] + 0.25]} text="ENXOFRE" col="#e8f07a" icon="B" dx={170} dy={330} />
          <Chip t={t} a={W.gavetas - 0.05} b={W.quando + 0.1} text="gavetas separadas" y={300} col={COL.ok} size={46} />
        </>}
        {id === 8 && <>
          <Glow t={t} a={W.rompe - 0.05} b={W.misturam + 0.3} P={Pj} at={[C[0], C[1], C[2] + 0.25]} r={130} col={COL.energy} />
          <Label t={t} a={W.rompe - 0.05} b={W.misturam} text="CRAC!" y={330} size={150} col={COL.white} rot={-6} />
          <Chip t={t} a={W.misturam - 0.05} b={W.gas - 0.1} text="misturou" y={330} col={COL.heat} check={false} size={50} />
          <Callout t={t} a={W.gas - 0.05} b={W.voa + 0.1} P={Pj} at={[C[0] + 0.1, C[1] + CELL.h / 2 + 0.15, C[2]]} text="GÁS" col="#eef59a" icon="☁" dx={150} dy={-160} />
        </>}
        {id === 9 && <>
          <Flow t={t} a={W.voa - 0.05} b={W.o4 + 0.2} P={Pj} pts={[[0.05, 1.02, -2.45], [0.18, 1.2, -2.6], [0.12, 1.36, -2.85], P.eye]} col="#e8f07a" width={18} grow={0.7} />
          <Glow t={t} a={W.olho2 - 0.05} b={W.o4 + 0.2} P={Pj} at={P.eye} r={70} col={COL.energy} />
        </>}
        {id === 10 && <>
          <Glow t={t} a={W.ardencia - 0.05} b={W.abre} P={Pj} at={[E[0], E[1] - 0.05, E[2]]} r={260} col={COL.energy} />
          <Callout t={t} a={W.torneira - 0.1} b={W.e5} P={Pj} at={[E[0] + 0.45, E[1] + 0.12, E[2]]} text="GLÂNDULA LACRIMAL" col="#bfe6ff" icon="💧" dx={-140} dy={-430} size={40} />
          <Chip t={t} a={W.lavar - 0.1} b={W.e5 + 0.1} text="lava o gás" y={1170} col={COL.ok} size={50} />
        </>}
        {id === 11 && <>
          <Label t={t} a={W.alarme - 0.05} b={W.por2} text="ALARME!" y={300} size={160} col={COL.energy} rot={-4} />
          <Chip t={t} a={W.cebola2 - 0.1} b={W.por2} text="defesa contra quem come a cebola" y={1170} col={COL.heat} check={false} size={36} />
        </>}
        {id === 12 && <>
          <Callout t={t} a={W.por2} b={W.e6} P={Pj} at={P.oN} text="NORMAL" col="#ffd9a8" icon="🌡" dx={-120} dy={-560} size={40} />
          <Callout t={t} a={W.gelada - 0.05} b={W.e6} P={Pj} at={P.oG} text="GELADA" col="#bfe6ff" icon="❄" dx={110} dy={-330} size={40} />
          <Flow t={t} a={W.por2 + 0.2} b={W.e6} P={Pj} pts={[[P.oN[0], 0.62, P.oN[2]], [P.oN[0] + 0.05, 1.3, P.oN[2]], [P.oN[0], 2.05, P.oN[2]]]} col="#e8f07a" width={20} grow={0.8} />
          <Flow t={t} a={W.frio - 0.05} b={W.e6} P={Pj} pts={[[P.oG[0], 0.62, P.oG[2]], [P.oG[0], 0.85, P.oG[2]]]} col="#e8f07a" width={12} grow={0.6} speed={90} />
          <Chip t={t} a={W.sobe - 0.1} b={W.e6} text="menos gás" y={1170} col={COL.ok} size={50} />
        </>}
        {id === 13 && <>
          <Callout t={t} a={W.afiada - 0.05} b={W.no2} P={Pj} at={[P.oG[0] - 0.05, P.oG[1] + 0.3, P.oG[2] + 0.12]} text="FACA AFIADA" col="#e6ecf4" icon="🔪" dx={0} dy={-430} size={42} />
          <Chip t={t} a={W.corta - 0.05} b={W.no2} text="corta sem esmagar" y={1170} col={COL.ok} size={48} />
        </>}
        {id === 14 && <>
          <Chip t={t} a={W.no2 - 0.05} b={W.levou} text="1 ano depois" y={300} col={COL.gold} check={false} size={52} />
          <Callout t={t} a={W.cebola4 - 0.05} b={W.e7} P={Pj} at={[0.8, 1.02, -2.5]} text="CEBOLA GELADA" col="#bfe6ff" icon="❄" dx={-80} dy={-460} size={42} />
        </>}
        <Label t={t} a={W.perdeu - 0.05} b={W.nenhum - 0.1} text="PERDEU!" y={320} size={170} col={COL.energy} rot={-4} />
        {id === 15 && <Chip t={t} a={W.chorou2 - 0.1} b={TOTAL / 30} text="0 lágrimas" y={330} col={COL.cool} check={false} size={56} />}
      </>
    );
  },
});
export const CEBOLA_FRAMES = TOTAL;
