// "O pote de ouro do Pedrinho" (por que não dá pra chegar no arco-íris): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, DX, RAY, BANDS, ringPt, walkX } from "./story";
import { build, frame, stage, bandPoint } from "./scene";
import { V3 } from "../common/engine";

export const ArcoirisShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "arcoiris_mix.wav", words, bg: "#a9c3e4",
  keywords: ["três", "quilômetros", "ouro", "junto.", "morro", "longe.", "ainda.", "nenhum.", "prisma:", "sol", "fundo", "cores.", "quarenta", "dois", "graus,", "olho.", "outras", "costas.", "próprio", "círculo", "inteiro,", "esconde.", "roda", "completa.", "piloto."],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const eye0: V3 = [0, 1.3, 0];
    const eyeW: V3 = [walkX(id, t), 1.25, -1.5];
    const bx = DX + 12.2, bp = bandPoint(id, t, bx);
    return (
      <>
        {id === 1 && <>
          <BigNum t={t} a={W.tres - 0.05} b={W.e} text="3 km" sub="pedalando" y={330} size={220} />
          <Chip t={t} a={W.pote - 0.1} b={W.e} text="atrás do pote de ouro" y={600} col={COL.gold} check={false} size={46} />
        </>}
        {id === 2 && <Chip t={t} a={W.foi - 0.1} b={W.depois} text="e o arco-íris foi junto" y={330} col={COL.violet} check={false} size={46} />}
        {id === 3 && <Chip t={t} a={W.chuva - 0.1} b={W.e2} text="depois da chuva" y={330} col={COL.cool} check={false} size={48} />}
        {id === 4 && <Label t={t} a={W.longe - 0.1} b={W.passou2} text="MAIS LONGE" y={330} size={130} col={COL.white} rot={-4} />}
        {id === 5 && <Label t={t} a={W.longe2 - 0.1} b={W.sabe} text="MAIS LONGE AINDA!" y={330} size={110} col={COL.energy} rot={4} />}
        {id === 6 && <Chip t={t} a={W.nao - 0.1} b={W.cada} text="não está em lugar nenhum" y={330} col={COL.gold} check={false} size={46} />}
        {id === 7 && <>
          <Flow t={t} a={W.luz - 0.1} b={W.mas} P={Pj} pts={[RAY.from, RAY.enter, RAY.back]} col="#ffffff" width={16} grow={0.6} speed={200} arrow={false} />
          <Callout t={t} a={W.luz - 0.05} b={W.mas} P={Pj} at={RAY.from} text="LUZ DO SOL" col="#fff3a8" icon="☀" dx={60} dy={-300} size={40} />
          <Callout t={t} a={W.gota - 0.05} b={W.luz} P={Pj} at={[P.drop[0] + 0.5, P.drop[1] + 0.6, P.drop[2]]} text="GOTA DE CHUVA" col="#bfe6ff" icon="💧" dx={60} dy={-420} size={40} />
          <Chip t={t} a={W.prisma - 0.1} b={W.luz} text="funciona como um prisma" y={330} col={COL.cool} check={false} size={46} />
          {BANDS.map((c, k) => <Flow key={k} t={t} a={W.bate - 0.05 + 0.03 * k} b={W.mas} P={Pj} pts={[RAY.back, RAY.exit(k), RAY.out(k)]} col={c} width={10} grow={0.9} speed={160} />)}
          <Callout t={t} a={W.cores - 0.1} b={W.mas} P={Pj} at={RAY.out(2)} text="CORES" col="#ffd08a" icon="🌈" dx={40} dy={260} size={42} />
        </>}
        {(id === 8 || id === 9 || id === 10) && <>
          <Flow t={t} a={id === 8 ? W.gotas - 0.1 : -1} b={W.e6} P={Pj} pts={[P.sun2, bp]} col="#ffffff" width={12} grow={id === 8 ? 0.5 : 0} speed={200} />
          <Flow t={t} a={id === 8 ? W.mandam - 0.1 : -1} b={W.e6} P={Pj} pts={[bp, eyeW]} col={COL.energy} width={14} grow={id === 8 ? 0.5 : 0} speed={200} />
        </>}
        {id === 8 && <>
          <Chip t={t} a={W.so - 0.1} b={W.quarenta} text="só um ângulo certinho" y={330} col={COL.gold} check={false} size={46} />
          <BigNum t={t} a={W.quarenta - 0.05} b={W.voce} text="42°" sub="do sol pro seu olho" y={330} size={240} />
        </>}
        {id === 9 && <Chip t={t} a={W.outras - 0.1} b={W.por2} text="outras gotas brilham" y={330} col={COL.ok} size={48} />}
        {id === 10 && <>
          <Callout t={t} a={W.sol2 - 0.05} b={W.e6} P={Pj} at={P.sun2} text="SOL NAS COSTAS" col="#ffd08a" icon="☀" dx={150} dy={-320} size={40} />
          <Chip t={t} a={W.costas - 0.1} b={W.e6} text="sol atrás, arco na frente" y={1180} col={COL.ok} size={44} />
        </>}
        {id === 11 && <>
          <Flow t={t} a={W.cada2 - 0.05} b={W.e7} P={Pj} pts={[[P.kids[0][0], 1.25, P.kids[0][2]], ringPt(eye0, 128)]} col={COL.energy} width={12} grow={0.5} speed={200} />
          <Flow t={t} a={W.cada2 + 0.1} b={W.e7} P={Pj} pts={[[P.kids[1][0], 1.25, P.kids[1][2]], ringPt(eye0, 75)]} col={COL.violet} width={12} grow={0.5} speed={200} />
          <Chip t={t} a={W.proprio - 0.1} b={W.e7} text="cada um vê o seu" y={330} col={COL.gold} size={48} />
        </>}
        {id === 12 && <>
          <Flow t={t} a={W.circulo - 0.1} b={W.de5} P={Pj} pts={Array.from({ length: 19 }, (_, i) => ringPt(eye0, 180 + i * 10))} col={COL.white} width={10} grow={0.8} speed={120} arrow={false} samples={4} />
          <Label t={t} a={W.circulo - 0.1} b={W.de5} text="UM CÍRCULO!" y={330} size={120} col={COL.gold} rot={-4} />
          <Chip t={t} a={W.chao - 0.1} b={W.de5} text="o chão esconde a metade" y={1180} col={COL.cool} check={false} size={44} />
        </>}
        {id === 13 && <Chip t={t} a={W.roda - 0.1} b={W.o11} text="de avião: a roda completa" y={330} col={COL.ok} size={46} />}
        {id === 14 && <Chip t={t} a={W.piloto - 0.1} b={TOTAL / 30} text="agora quer ser piloto" y={330} col={COL.gold} size={50} />}
      </>
    );
  },
});
export const ARCOIRIS_FRAMES = TOTAL;
