// "Por que a gente acorda antes do despertador?": composition + overlay (terms, the sun and routine flows, the lab
// thermometers, the time chips, night tint).
import React from "react";
import { makeShort, projector, Term, Flow, Chip, Thermo, Tint, Glow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, FAILS, ICONS, PARTY, CTA, E2, CLK, SUN, ROUTINE, CLOCK, BEDS, FLAG, levelAt, dayPhase } from "./story";
import { build, frame, stage } from "./scene";

export const DespertadorShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage, FAILS, ICONS, PARTY, CTA,
  audio: "despertador_mix.wav", words, bg: "#1a2048",
  terms: ["relógio biológico", "cortisol"],
  under: (t, _f, id) => {
    const night = id === 1 || id === 2 || id === 7 || (id === 12 && !dayPhase(t));
    return <Tint col="#3a4aa8" o={night ? 0.5 : id === 3 ? 0.42 : 0} />;
  },
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        {id === 3 && <Term t={t} a={W.cinco3 - 0.06} b={W.e4} text={"5 MINUTOS\nANTES"} y={360} size={100} />}
        {id === 5 && <Term t={t} a={W.biologico - 0.1} b={W.ele} text={"RELÓGIO\nBIOLÓGICO"} y={360} size={110} />}
        {id === 6 && <>
          <Flow t={t} a={W.luz - 0.1} b={W.e7} P={Pj} pts={[[SUN[0] + 0.35, SUN[1] - 0.2, SUN[2] + 0.2], [CLK[0] - 0.6, CLK[1] + 0.5, CLK[2]], [CLK[0] - 0.35, CLK[1] + 0.1, CLK[2]]]} col={COL.gold} />
          <Flow t={t} a={W.rotina - 0.1} b={W.e7} P={Pj} pts={[[ROUTINE[1][0] + 0.3, ROUTINE[1][1], ROUTINE[1][2]], [CLK[0] - 0.6, CLK[1] - 0.6, CLK[2]], [CLK[0] - 0.35, CLK[1] - 0.15, CLK[2]]]} col={COL.ok} />
          <Term t={t} a={W.luz - 0.08} b={W.e7} text="LUZ" P={Pj} at={[SUN[0], SUN[1] + 0.6, SUN[2]]} dy={0} size={70} rot={-4} />
          <Term t={t} a={W.rotina - 0.08} b={W.e7} text="ROTINA" P={Pj} at={[ROUTINE[0][0], ROUTINE[0][1] + 0.45, ROUTINE[0][2]]} dy={0} size={70} rot={4} />
        </>}
        {id === 7 && <Term t={t} a={W.hormonio - 0.08} b={W.esse2} text="HORMÔNIO" y={360} size={96} />}
        {id === 8 && <Term t={t} a={W.cortisol - 0.1} b={W.num} text="CORTISOL" y={360} size={120} />}
        {id === 9 && <>
          <Term t={t} a={W.experimento - 0.06} b={W.alemanha - 0.1} text="EXPERIMENTO" y={330} size={96} />
          <Term t={t} a={W.alemanha - 0.06} b={W.quem} text="ALEMANHA" P={Pj} at={[FLAG[0], FLAG[1] + 0.6, FLAG[2]]} dy={0} size={88} />
          <Thermo t={t} a={W.quem - 0.05} b={W.quem2 - 0.1} level={levelAt(0, t)} label="6h" x={880} y={760} col="#ffa62b" />
          <Chip t={t} a={W.uma - 0.1} b={W.quem2 - 0.1} text="1 HORA ANTES" y={1180} col="#ffa62b" check={false} size={58} />
          <Thermo t={t} a={W.quem2 - 0.05} b={W.entao} level={levelAt(1, t)} label="9h" x={200} y={760} col="#8fd8ff" />
          <Chip t={t} a={W.nao2 - 0.1} b={W.entao} text="NÃO SUBIU" y={1180} col="#ff5a4a" check={false} size={58} />
          <Chip t={t} a={W.quem - 0.05} b={W.quem2 - 0.1} text="ACORDA ÀS 6" P={Pj} at={[BEDS[0][0], 1.75, BEDS[0][2] - 1.0]} y={1180 - 40} check={false} col={COL.gold} size={40} />
          <Chip t={t} a={W.quem2 - 0.05} b={W.entao} text="ACORDA ÀS 9" P={Pj} at={[BEDS[1][0], 1.75, BEDS[1][2] - 1.0]} y={1180 - 40} check={false} col="#8fd8ff" size={40} />
        </>}
        {id === 10 && <Chip t={t} a={W.quase - 0.1} b={W.termina - 0.15} text="QUASE PRONTO" y={1460} check={false} col={COL.ok} size={50} />}
        {id === 11 && ["23h", "2h", "21h", "1h"].map((s, k) => {
          const a = W.cada - 0.1 + 0.32 * k, ang = 0.6 + k * 1.55;
          return <Chip key={s} t={t} a={a} b={E2 - 1.4} text={s} P={Pj} at={[CLK[0] + 0.85 * Math.cos(ang), CLK[1] + 0.75 * Math.sin(ang), CLK[2] + 0.1]} check={false} col={k % 2 ? "#8fd8ff" : "#ff9f43"} size={46} />;
        })}
        {id === 12 && <>
          <Chip t={t} a={E2} b={W.e11} text={dayPhase(t) ? "06:00" : "22:00"} P={Pj} at={[CLOCK[0], CLOCK[1] + 0.3, CLOCK[2]]} check={false} col={dayPhase(t) ? COL.gold : "#8fd8ff"} size={44} />
          <Chip t={t} a={W.mesma - 0.1} b={W.e11} text="MESMA HORA" y={1180} col={COL.ok} />
        </>}
        {id === 13 && <Glow t={t} a={W.acertar - 0.15} b={W.parabens} P={Pj} at={CLK} r={150} col={COL.ok} />}
      </>
    );
  },
});
export const DESPERTADOR_FRAMES = TOTAL;
