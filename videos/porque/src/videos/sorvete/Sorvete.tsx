// "Dor de cabeça do sorvete": composition + overlay (the heat thermometer, the labels on the cross-section, the
// closing / opening arrows, the names, the chips).
import React from "react";
import { makeShort, projector, Term, Chip, Thermo, Arrow, Glow, COL } from "../common/Short";
import { clamp01 } from "../common/engine";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, PAL, GANG, FORE, HP } from "./story";
import { build, frame, stage } from "./scene";

const off = (p: [number, number, number], dy: number): [number, number, number] => [p[0], p[1] + dy, p[2] + 0.12];

export const SorveteShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "sorvete_mix.wav", words, bg: "#fff6ea",
  terms: ["nervo trigêmeo", "cefaleia por estímulo frio", "congelamento do cérebro"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        {id === 1 && <Thermo t={t} a={W.calor - 0.1} b={W.o} level={0.93} label="35°" x={880} y={620} col="#ff3b30" />}
        {id === 3 && <Term t={t} a={W.mordida - 0.05} b={W.dor - 0.2} text="NHAC!" y={360} size={120} rot={-8} />}
        {id === 4 && <>
          <Term t={t} a={W.ceu - 0.06} b={W.vasinhos - 0.15} text="CÉU DA BOCA" P={Pj} at={off(PAL, 0.32)} size={78} />
          <Term t={t} a={W.vasinhos - 0.06} b={W.o3} text={"VASINHOS\nDE SANGUE"} P={Pj} at={off(PAL, 0.36)} size={74} rot={4} />
          <Chip t={t} a={W.gelado - 0.1} b={W.o3} text="GELADO" P={Pj} at={HP(800, 700, 0.12)} check={false} col="#8fd8ff" size={50} />
        </>}
        {id === 5 && <>
          <Term t={t} a={W.fecharem - 0.08} b={W.logo} text="FECHAM!" y={360} size={110} />
          <Arrow t={t} a={W.fecharem - 0.1} b={W.logo} P={Pj} from={off(PAL, 0.3)} to={off(PAL, 0.08)} col="#5aa8ff" />
          <Arrow t={t} a={W.fecharem - 0.1} b={W.logo} P={Pj} from={off(PAL, -0.3)} to={off(PAL, -0.08)} col="#5aa8ff" />
          <Term t={t} a={W.abrirem - 0.08} b={W.quem} text="ABREM!" y={360} size={110} rot={4} />
          <Arrow t={t} a={W.abrirem - 0.1} b={W.quem} P={Pj} from={off(PAL, 0.08)} to={off(PAL, 0.32)} />
          <Arrow t={t} a={W.abrirem - 0.1} b={W.quem} P={Pj} from={off(PAL, -0.08)} to={off(PAL, -0.32)} />
        </>}
        {id === 6 && <Glow t={t} a={W.nervo - 0.1} b={W.esse2} P={Pj} at={off(GANG, 0)} r={80} col={COL.gold} />}
        {id === 7 && <Term t={t} a={W.trigemeo - 0.1} b={W.so} text={"NERVO\nTRIGÊMEO"} y={360} size={110} />}
        {id === 8 && <>
          <Chip t={t} a={W.cerebro - 0.1} b={W.testa2 - 0.1} text="CÉREBRO" y={1180} check={false} col={COL.gold} size={50} />
          <Glow t={t} a={W.testa2 - 0.1} b={W.por} P={Pj} at={off(FORE, 0)} r={110} col="#ff3b30" />
          <Term t={t} a={W.testa2 - 0.08} b={W.por} text="A TESTA?!" y={360} size={100} />
        </>}
        {id === 10 && <>
          <Chip t={t} a={W.nome - 0.1} b={W.cefaleia - 0.05} text="NOME OFICIAL" y={1180} check={false} col={COL.gold} size={50} />
          <Term t={t} a={W.cefaleia - 0.1} b={W.congelamento - 0.12} text={"CEFALEIA POR\nESTÍMULO FRIO"} y={380} size={84} />
          <Term t={t} a={W.congelamento - 0.1} b={W.entao} text={"CONGELAMENTO\nDO CÉREBRO"} y={380} size={88} rot={4} />
        </>}
        {id === 11 && <>
          <Chip t={t} a={W.quentinha - 0.1} b={W.dor3 - 0.15} text="LÍNGUA QUENTINHA" y={1460} check={false} col="#ff9f43" size={50} />
          <Chip t={t} a={W.some - 0.1} b={W.mas3} text="SOME EM SEGUNDOS" y={1180} col={COL.ok} size={50} />
        </>}
        {id === 13 && <>
          <Chip t={t} a={W.devagar - 0.1} b={W.deixando - 0.15} text="DEVAGAR" y={1180} col={COL.ok} size={56} />
          <Thermo t={t} a={W.deixando - 0.05} b={W.parabens} level={0.2 + 0.45 * clamp01((t - W.esquentar2 + 0.1) / 1.0)} label="BOCA" x={880} y={760} col="#ff9f43" />
        </>}
      </>
    );
  },
});
export const SORVETE_FRAMES = TOTAL;
