// "Por que o pé dorme?": composition + overlay (terms, force arrows).
import React from "react";
import { makeShort, projector, Term, Arrow } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, LEG, SOFA_SIT } from "./story";
import { build, frame, stage, nerveAt, toW } from "./scene";

export const PeDormeShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "pe_dorme_mix.wav", words, bg: "#f6e8cf",
  terms: ["nervo", "formigamento", "parestesia"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam), knee = toW(318, 462);
    return (
      <>
        {id === 4 && <>
          <Term t={t} a={W.joelho - 0.05} b={W.recados - 0.1} text="JOELHO" P={Pj} at={[knee[0] + 0.3, knee[1], knee[2]]} dy={-160} size={84} />
          <Term t={t} a={W.cerebro - 0.05} b={W.esse} text="CÉREBRO" P={Pj} at={[LEG[0] - 0.25, LEG[1] + 2.4, LEG[2]]} dy={-110} size={70} rot={4} />
        </>}
        {id === 5 && <Term t={t} a={W.nervo - 0.08} b={W.com} text="NERVO" P={Pj} at={nerveAt(0.3)} dy={-120} size={120} />}
        {id === 6 && <>
          <Arrow t={t} a={W.peso - 0.08} b={W.sem} P={Pj} from={[knee[0] - 0.5, knee[1] + 1.0, knee[2] + 0.3]} to={[knee[0] - 0.4, knee[1] + 0.35, knee[2] + 0.3]} />
          <Term t={t} a={W.peso - 0.08} b={W.aperta - 0.1} text="PESO" P={Pj} at={[knee[0] - 0.5, knee[1] + 1.1, knee[2]]} dy={-60} size={90} />
          <Term t={t} a={W.sangue - 0.08} b={W.sem} text="SANGUE" P={Pj} at={[knee[0] + 0.35, knee[1] - 0.4, knee[2]]} dy={40} size={76} rot={4} />
        </>}
        {id === 7 && <Term t={t} a={W.dormente - 0.08} b={W.entao} text="DORMENTE" P={Pj} at={toW(380, 900)} dy={-200} size={96} />}
        {id === 10 && <>
          <Term t={t} a={W.formigamento - 0.08} b={W.o13} text="FORMIGAMENTO" P={Pj} at={[SOFA_SIT[0] + 0.2, 0.8, SOFA_SIT[2]]} dy={-80} size={84} />
          <Term t={t} a={W.parestesia - 0.08} b={W.mas2} text="PARESTESIA" P={Pj} at={[SOFA_SIT[0], 2.1, SOFA_SIT[2]]} dy={-60} size={104} />
        </>}
      </>
    );
  },
});
export const PE_DORME_FRAMES = TOTAL;
