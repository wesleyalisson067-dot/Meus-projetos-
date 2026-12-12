// "Por que o bocejo é contagioso?": composition + overlay (the copy flow, labels, the 4-year chip, the question).
import React from "react";
import { makeShort, projector, Term, Flow, Chip, Bubble } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, BRAIN, LEFTP, RIGHTP, FAM, STR, YOU } from "./story";
import { build, frame, stage } from "./scene";

export const BocejoShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "bocejo_mix.wav", words, bg: "#fff6ea",
  terms: ["bocejo contagioso", "empatia"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        {id === 6 && <>
          <Flow t={t} a={W.copia - 0.1} b={W.so} P={Pj} pts={[[LEFTP[0] + 0.2, 1.75, LEFTP[2]], [BRAIN[0] - 0.5, BRAIN[1] + 0.2, BRAIN[2]], [BRAIN[0] + 0.5, BRAIN[1] + 0.2, BRAIN[2]], [RIGHTP[0] - 0.2, 1.75, RIGHTP[2]]]} arrow glow />
          <Term t={t} a={W.copia - 0.06} b={W.perto - 0.1} text="COPIA!" y={360} size={110} />
        </>}
        {id === 8 && <Term t={t} a={W.bocejo2 - 0.08} b={W.e5} text={"BOCEJO\nCONTAGIOSO"} y={360} size={110} />}
        {id === 9 && <>
          <Term t={t} a={W.familia - 0.08} b={W.estranhos - 0.12} text={"FAMÍLIA\nE AMIGOS"} P={Pj} at={[FAM[1][0] + 0.3, 2.3, FAM[1][2]]} dy={-60} size={74} rot={-4} />
          <Term t={t} a={W.estranhos - 0.08} b={W.por} text="ESTRANHOS" P={Pj} at={[STR[1][0] + 0.4, 2.3, STR[1][2]]} dy={-60} size={74} rot={4} />
        </>}
        {id === 10 && <Term t={t} a={W.empatia - 0.08} b={W.bebe} text="EMPATIA" y={360} size={120} />}
        {id === 11 && <Chip t={t} a={W.quatro - 0.1} b={W.entao} text="ATÉ ~4 ANOS: QUASE NÃO PEGA" y={1180} check={false} />}
        {id === 14 && <Bubble t={t} a={W.bocejou - 0.1} b={W.parabens} text="BOCEJOU AGORA?" P={Pj} at={[YOU[0], 1.75, YOU[2]]} dy={-260} size={60} />}
      </>
    );
  },
});
export const BOCEJO_FRAMES = TOTAL;
