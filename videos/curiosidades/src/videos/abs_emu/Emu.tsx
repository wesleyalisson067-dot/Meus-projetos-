// Capítulo 1: composição + gráficos explicativos.
import React from "react";
import { makeShort, projector, Label, BigNum, Chip, Callout, Flow, COL } from "../common/Short";
import { W, T, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt } from "./story";
import { build, frame, stage } from "./scene";

export const EMU_FRAMES = TOTAL;
export const EmuShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "abs_emu_mix.wav", words,
  keywords: ["exército", "guerra", "passarinhos.", "perdeu.", "emus.", "moto", "trigo,", "metralhadoras", "balas.", "choveu,", "emperrou.", "caminhão.", "tiro.", "grupinhos,", "gude", "emu.", "cerca.", "navio", "rei"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    return (
      <>
        <Label t={t} a={W.perdeu - 0.05} b={T.aus - 0.1} text="PERDEU!" y={330} size={180} col={COL.energy} rot={-6} />
        {id === 2 && <BigNum t={t} a={W.mil - 0.1} b={W.quando - 0.2} text="1932" sub="oeste da Austrália" y={300} size={220} />}
        <BigNum t={t} a={W.vinte - 0.05} b={T.size - 0.1} text="20.000" sub="emus" y={300} size={220} />
        {id === 3 && <Callout t={t} a={W.tamanho - 0.1} b={W.mas - 0.2} P={Pj} at={[-0.45, 1.95, 0.6]} text="TAMANHO DE GENTE" dx={60} dy={-300} />}
        {id === 3 && <Chip t={t} a={W.voa - 0.05} b={W.corre - 0.05} text="✗ não voa" y={420} col={COL.energy} check={false} size={60} />}
        <BigNum t={t} a={W.moto - 0.2} b={T.eat - 0.1} text="50 km/h" sub="correndo" y={320} size={180} col={COL.gold} />
        <Label t={t} a={W.derrubando} b={T.army - 0.2} text="CRAC!" y={420} size={170} col={COL.heat} rot={7} />
        {id === 5 && <Chip t={t} a={W.duas - 0.05} b={W.dez - 0.05} text="2 metralhadoras" y={380} col={COL.gold} check={false} size={56} />}
        <BigNum t={t} a={W.dez - 0.05} b={W.parecia - 0.1} text="10.000" sub="balas" y={320} size={220} />
        <Label t={t} a={W.abriram} b={T.jam - 0.1} text="RATATATÁ!" y={400} size={140} col={COL.gold} rot={-5} />
        <Label t={t} a={W.caminhao2 + 0.3} b={W.atirador - 0.1} text="PLOFT! PLOFT!" y={380} size={110} col={COL.white} rot={4} />
        {id === 8 && <BigNum t={t} a={W.conseguiu - 0.05} b={T.why - 0.1} text="0" sub="tiros disparados" y={350} size={260} col={COL.energy} />}
        {id === 9 && <Chip t={t} a={W.sabe} b={W.porque - 0.05} text="Por que era tão difícil?" y={300} col={COL.cool} check={false} size={52} />}
        {id === 9 && [[[0, 0.5, -1.5], [-4.2, 0.5, -7]], [[0, 0.5, -1.5], [3.8, 0.5, -6]], [[0, 0.5, -1.5], [-3.6, 0.5, 4]], [[0, 0.5, -1.5], [3.4, 0.5, 4.5]]].map((pts, i) => (
          <Flow key={i} t={t} a={W.grupinhos - 0.2 + i * 0.08} b={T.marbles - 0.1} P={Pj} pts={pts as [number, number, number][]} col={COL.gold} width={14} />
        ))}
        <BigNum t={t} a={W.menos - 0.05} b={W.umas - 0.15} text="- de 1.000" sub="aves abatidas" y={300} size={150} />
        <BigNum t={t} a={W.umas - 0.05} b={T.leave - 0.1} text="10 balas" sub="para cada emu" y={300} size={190} col={COL.energy} />
        <Label t={t} a={W.continuaram} b={T.fence - 0.1} text="EMUS 1 x 0" y={340} size={150} col={COL.gold} rot={-4} />
        {id === 13 && <Chip t={t} a={W.cerca - 0.05} b={T.ship - 0.1} text="arma secreta: cerca" y={330} col={COL.ok} size={56} />}
        {id === 14 && <Label t={t} a={W.navio - 0.1} b={TOTAL / 30} text="A SEGUIR…" y={320} size={130} col={COL.white} rot={-3} />}
      </>
    );
  },
});
