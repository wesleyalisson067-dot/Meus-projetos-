// "Por que o ouvido tampa no avião?": composition + overlay (labels on the ear section, the pushing arrows, PLEC!).
import React from "react";
import { makeShort, projector, Term, Arrow, Chip } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, earW, DRUM, MOUNT } from "./story";
import { build, frame, stage } from "./scene";

export const OuvidoShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "ouvido_mix.wav", words, bg: "#f2f6ff",
  terms: ["orelha média", "trompa de eustáquio", "estalo"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        {id === 5 && <Term t={t} a={W.timpano - 0.06} b={W.salinha - 0.1} text="TÍMPANO" P={Pj} at={earW(485, 420)} dy={-60} size={74} rot={-4} />}
        {id === 6 && <Term t={t} a={W.orelha - 0.08} b={W.la} text={"ORELHA\nMÉDIA"} P={Pj} at={earW(575, 380)} dy={-90} size={104} />}
        {id === 7 && <Term t={t} a={W.ar2 - 0.06} b={W.como} text={"AR MAIS\nFRACO"} y={360} size={96} />}
        {id === 8 && <Term t={t} a={W.dois - 0.06} b={W.na} text="2.000 m" P={Pj} at={[MOUNT[0], 2.9, MOUNT[2]]} dy={-70} size={110} rot={-4} />}
        {id === 9 && <>
          <Term t={t} a={W.forte - 0.06} b={W.que2} text={"AR MAIS\nFORTE"} y={360} size={96} />
          <Arrow t={t} a={W.empurra - 0.15} b={W.que2} P={Pj} from={earW(170, 505, 0.1)} to={earW(455, 505, 0.1)} />
        </>}
        {id === 10 && <Arrow t={t} a={W.afundando - 0.25} b={W.entao} P={Pj} from={[DRUM[0], 2.05, DRUM[2]]} to={[DRUM[0], 1.05, DRUM[2]]} />}
        {id === 12 && <Term t={t} a={W.trompa - 0.08} b={W.o7} text={"TROMPA DE\nEUSTÁQUIO"} P={Pj} at={earW(720, 700)} dy={-200} size={96} />}
        {id === 13 && <>
          <Chip t={t} a={W.igual - 0.1} b={W.esse} text="PRESSÃO IGUAL" P={Pj} at={earW(575, 330)} check />
          <Term t={t} a={W.plec - 0.05} b={W.esse} text="PLEC!" P={Pj} at={earW(470, 420)} dy={-80} size={150} rot={-8} />
        </>}
        {id === 14 && <Term t={t} a={W.estalo - 0.08} b={W.mas2} text="ESTALO!" y={360} size={120} rot={5} />}
      </>
    );
  },
});
export const OUVIDO_FRAMES = TOTAL;
