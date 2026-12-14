// "Por que a gente esquece o que ia fazer quando entra em outro cômodo?": composition + overlay (terms, bubbles).
import React from "react";
import { makeShort, projector, Term, Bubble } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, FAILS, ICONS, PARTY, CTA } from "./story";
import { build, frame, stage, HEAD_C } from "./scene";
import { HOUSE } from "../common/sets";
import { walk } from "../common/people";
import { PATH_GO, SOFA_SIT, T_IDEA0, T_IDEA1 } from "./story";

export const ComodoShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "comodo_mix.wav", words, bg: "#f6e8cf",
  terms: ["limite de evento", "memória de contexto"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam), S = HOUSE.sofa, Ln = P.lanes;
    const wk = walk([[SOFA_SIT[0], 0, -2.75], ...PATH_GO.slice(1)], T_IDEA0, T_IDEA1, t);
    return (
      <>
        {id === 1 && <Term t={t} a={0.3} b={W.carregador - 0.05} text="1%" P={Pj} at={[SOFA_SIT[0] + 0.6, 1.05, SOFA_SIT[2] + 0.3]} dy={-40} size={84} rot={-8} />}
        {id === 4 && <Term t={t} a={W.guarda - 0.05} b={W.episodios - 0.1} text="HIPOCAMPO" P={Pj} at={[HEAD_C[0] - 0.08, HEAD_C[1] - 0.35, HEAD_C[2] + 0.4]} dy={120} size={58} rot={-3} />}
        {id === 7 && <Term t={t} a={W.limite - 0.08} b={W.entao} text={"LIMITE\nDE EVENTO"} P={Pj} at={[0, 2.35, -1.55]} dy={-150} size={100} />}
        {id === 10 && <Term t={t} a={W.memoria - 0.08} b={W.mas2} text={"MEMÓRIA\nDE CONTEXTO"} P={Pj} at={[S[0], 1.25, S[2]]} dy={-330} size={96} />}
        {id === 12 && <Bubble t={t} a={W.carregador2 - 0.08} b={W.repetir + 0.1} text="carregador… carregador…" P={Pj} at={[wk.p[0], 1.85, wk.p[2]]} dy={-220} size={56} />}
        {id === 13 && <>
          <Term t={t} a={W.num - 0.05} b={W.quem} text="ESTUDO DE 2011" y={330} size={96} />
          <Term t={t} a={W.quem - 0.05} b={W.parabens} text="COM PORTA" P={Pj} at={[Ln[0] - 1.0, 1.9, Ln[2] - 0.8]} dy={-40} size={62} rot={-3} />
          <Term t={t} a={W.quem + 0.1} b={W.parabens} text="SEM PORTA" P={Pj} at={[Ln[0] - 1.0, 1.75, Ln[2] + 0.8]} dy={-20} size={62} rot={-3} />
          <Term t={t} a={W.esquecia - 0.05} b={W.parabens} text="ESQUECE MAIS" P={Pj} at={[Ln[0] + 1.0, 2.2, Ln[2] - 0.8]} dy={-60} size={70} rot={4} />
        </>}
      </>
    );
  },
});
export const COMODO_FRAMES = TOTAL;
