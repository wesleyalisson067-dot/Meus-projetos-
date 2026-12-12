// "Efeito holofote": composition + overlay (terms, the 50 % vs 1-in-4 numbers, night tint).
import React from "react";
import { makeShort, projector, Term, Tint } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, DX } from "./story";
import { build, frame, stage } from "./scene";

export const HolofoteShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "holofote_mix.wav", words, bg: "#eef4ea",
  terms: ["efeito holofote"],
  under: (_t, _f, id) => <Tint col="#3a4aa8" o={id === 4 ? 0.5 : 0} />,
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        {id === 5 && <>
          <Term t={t} a={W.tropeco - 0.06} b={W.esse} text="O TROPEÇO" P={Pj} at={[DX + 0.85, 1.7, -1.3]} dy={-120} size={62} rot={5} />
          <Term t={t} a={W.cabelo - 0.06} b={W.esse} text="O CABELO" P={Pj} at={[DX - 0.45, 2.05, -1.3]} dy={-90} size={62} rot={-5} />
          <Term t={t} a={W.roupa - 0.06} b={W.esse} text="A ROUPA" P={Pj} at={[DX + 0.45, 0.9, -1.3]} dy={0} size={62} rot={4} />
        </>}
        {id === 6 && <Term t={t} a={W.efeito - 0.08} b={W.num} text={"EFEITO\nHOLOFOTE"} P={Pj} at={[DX, 3.4, -1.4]} dy={0} size={118} />}
        {id === 7 && <>
          <Term t={t} a={W.experimento - 0.05} b={W.estudantes} text="EXPERIMENTO" y={330} size={96} />
          <Term t={t} a={W.vergonhosa - 0.05} b={W.eles} text="CAMISETA VERGONHOSA" y={330} size={72} />
          <Term t={t} a={W.metade - 0.08} b={W.na4} text={"ELES ACHARAM:\nMETADE VIU"} y={330} size={80} />
          <Term t={t} a={W.menos - 0.08} b={W.sabe} text={"NA VERDADE:\nMENOS DE 1 EM 4"} y={330} size={80} rot={4} />
        </>}
        {id === 9 && <Term t={t} a={W.cabelo2 - 0.08} b={W.parabens} text="O PRÓPRIO CABELO" y={330} size={84} />}
      </>
    );
  },
});
export const HOLOFOTE_FRAMES = TOTAL;
