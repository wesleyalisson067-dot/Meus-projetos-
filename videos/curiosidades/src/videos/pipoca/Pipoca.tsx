// "O piruá do seu Ademar" (por que a pipoca estoura): composition + explainer overlay.
import React from "react";
import { makeShort, projector, Label, BigNum, Callout, Chip, Flow, Glow, COL } from "../common/Short";
import { W, words, TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, P, KH, KR, pressAt } from "./story";
import { build, frame, stage } from "./scene";
import { V3 } from "../common/engine";

const K = P.kernel;
export const PipocaShort = makeShort({
  TOTAL, SHOTS, FLASH_AT, layersAt, camAt, dofAt, build, frame, stage,
  audio: "pipoca_mix.wav", words, bg: "#e8d0a8",
  keywords: ["famosa", "piruá.", "estourar:", "explicação.", "panelinha", "pressão.", "água", "casca", "dura.", "vapor,", "sair.", "dez", "vezes", "cento", "oitenta", "graus,", "póc!", "amido", "espuma", "piruá?", "seco", "rachada.", "escapa", "apitar.", "crocante.", "dobro"],
  overlay: (t, _f, id, cam) => {
    const Pj = projector(cam);
    const top: V3 = [K[0], K[1] + KH * 0.98, K[2]];
    const pr = pressAt(t);
    return (
      <>
        {id === 2 && <Callout t={t} a={W.pirua - 0.05} b={W.um} P={Pj} at={[P.client[0] - 0.25, 0.95, P.client[2] + 0.38]} text="PIRUÁ" col="#ffd08a" icon="🌽" dx={-170} dy={-230} />}
        {id === 3 && <Chip t={t} a={W.exigiu - 0.05} b={W.sabe} text="exigiu explicação" y={330} col={COL.energy} check={false} size={50} />}
        {id === 4 && <>
          <Callout t={t} a={W.grao - 0.05} b={W.dentro} P={Pj} at={[K[0] + KR * 0.6, K[1] + KH * 0.6, K[2]]} text="GRÃO DE MILHO" col="#ffd08a" icon="🌽" dx={-120} dy={-420} size={40} />
          <Callout t={t} a={W.panelinha - 0.05} b={W.dentro} P={Pj} at={[P.cooker[0], 0.75, P.cooker[2]]} text="PANELA DE PRESSÃO" col="#dfe6ef" icon="♨" dx={-60} dy={-430} size={38} />
          <Label t={t} a={W.panelinha - 0.05} b={W.dentro} text="=" y={1000} size={170} col={COL.gold} rot={0} />
        </>}
        {id === 5 && <>
          <Callout t={t} a={W.gotinha - 0.05} b={W.no2} P={Pj} at={[K[0] + 0.05, K[1] + KH * 0.55, K[2] + KR * 0.45]} text="ÁGUA" col="#8fd8ff" icon="💧" dx={-260} dy={-200} />
          <Callout t={t} a={W.casca - 0.05} b={W.no2} P={Pj} at={[K[0] + KR * 0.95, K[1] + KH * 0.45, K[2]]} text="CASCA DURA" col="#ffd08a" icon="🛡" dx={180} dy={160} />
          <Chip t={t} a={W.presa - 0.05} b={W.no2} text="presa lá dentro" y={330} col={COL.cool} check={false} size={48} />
        </>}
        {id === 6 && <>
          <Glow t={t} a={W.fogo - 0.05} b={W.a3} P={Pj} at={[K[0], 0.35, K[2]]} r={140} col={COL.heat} />
          <Callout t={t} a={W.vapor - 0.05} b={W.a3} P={Pj} at={[K[0] + 0.2, K[1] + KH * 0.6, K[2] + KR * 0.5]} text="VAPOR" col="#ffffff" icon="♨" dx={210} dy={-230} />
          <Flow t={t} a={W.nao - 0.05} b={W.a3} P={Pj} pts={[[K[0], K[1] + KH * 0.55, K[2] + KR * 0.5], [K[0] + 0.28, K[1] + KH * 0.8, K[2] + KR * 0.5], [K[0] + 0.35, K[1] + KH * 0.4, K[2] + KR * 0.5], [K[0], K[1] + KH * 0.3, K[2] + KR * 0.5]]} col={COL.cool} width={14} grow={0.4} speed={300} />
          <Chip t={t} a={W.sair - 0.1} b={W.a3} text="sem saída" y={330} col={COL.energy} check={false} size={50} />
        </>}
        {id === 7 && <>
          <Chip t={t} a={W.sobe - 0.1} b={W.la2} text="pressão subindo" y={330} col={COL.energy} check={false} size={48} />
          <BigNum t={t} a={W.dez - 0.05} b={W.la2} text="10x" sub="a pressão do ar" y={470} size={240} />
          <Gauge t={t} a={W.a3} b={W.la2} v={pr} />
        </>}
        {id === 8 && <>
          <BigNum t={t} a={W.cento - 0.05} b={W.poc - 0.08} text="180 °C" sub="a casca não aguenta" y={330} size={200} col={COL.heat} />
          <Gauge t={t} a={W.la2} b={W.poc - 0.08} v={pr} />
          <Label t={t} a={W.poc - 0.03} b={W.o3} text="PÓC!" y={420} size={230} col={COL.gold} rot={-6} />
        </>}
        {id === 9 && <>
          <Callout t={t} a={W.amido - 0.05} b={W.e6} P={Pj} at={[K[0] + 0.3, K[1] + 0.85, K[2] + 0.4]} text="AMIDO" col="#fff3c8" icon="●" dx={230} dy={-260} />
          <Chip t={t} a={W.estufa - 0.05} b={W.espuma} text="estufa" y={330} col={COL.gold} check={false} size={50} />
          <Chip t={t} a={W.espuma - 0.05} b={W.e6} text="espuma crocante" y={330} col={COL.ok} size={50} />
        </>}
        {id === 10 && <>
          <Label t={t} a={W.pirua2 - 0.05} b={W.e7} text="E O PIRUÁ?" y={330} size={120} col={COL.gold} rot={-4} />
          <Callout t={t} a={W.seco - 0.05} b={W.o6} P={Pj} at={[P.dry[0], 0.8, P.dry[2]]} text="SECO DEMAIS" col="#ffd08a" icon="☀" dx={60} dy={-430} size={38} />
          <Callout t={t} a={W.rachada - 0.05} b={W.o6} P={Pj} at={[P.cracked[0], 0.85, P.cracked[2]]} text="CASCA RACHADA" col="#ff9f8a" icon="⚡" dx={-60} dy={-600} size={38} />
        </>}
        {id === 11 && <>
          <Callout t={t} a={W.escapa - 0.05} b={W.seu2} P={Pj} at={[P.cracked[0] - 0.05, P.cracked[1] + 0.55, P.cracked[2] + 0.25]} text="VAPOR ESCAPA" col="#ffffff" icon="♨" dx={-200} dy={-300} size={40} />
          <Gauge t={t} a={W.o6} b={W.seu2} v={0.14 + 0.03 * Math.sin(t * 4)} />
          <Chip t={t} a={W.nunca - 0.1} b={W.seu2} text="nunca estoura" y={330} col={COL.energy} check={false} size={50} />
        </>}
        {id === 13 && <Callout t={t} a={W.crocante2 - 0.05} b={W.pelo} P={Pj} at={[P.cart[0] + 0.45, 1.3, P.cart[2] + 0.42]} text="CROCANTE" col="#ffd84a" icon="★" dx={200} dy={-260} />}
        {id === 14 && <BigNum t={t} a={W.dobro - 0.05} b={TOTAL / 30} text="2x" sub="o preço" y={330} size={260} col={COL.gold} />}
      </>
    );
  },
});
export const PIPOCA_FRAMES = TOTAL;

/** a pressure gauge (dial) in screen space, at the lower third */
const Gauge: React.FC<{ t: number; a: number; b: number; v: number }> = ({ t, a, b, v }) => {
  if (t < a || t > b) return null;
  const k = Math.min(1, (t - a) / 0.2, (b - t) / 0.15);
  const ang = -120 + 240 * Math.max(0, Math.min(1, v));
  const R = 120, cx = 840, cy = 1060;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: k }}>
      <circle cx={cx} cy={cy} r={R + 14} fill="#2e3340" stroke="#000" strokeWidth={8} />
      <circle cx={cx} cy={cy} r={R} fill="#f6f1e6" />
      <path d={arc(cx, cy, R - 18, 60, 120)} stroke="#ff5a4a" strokeWidth={22} fill="none" />
      {Array.from({ length: 11 }, (_, i) => { const a2 = ((-120 + 24 * i - 90) * Math.PI) / 180; return <line key={i} x1={cx + Math.cos(a2) * (R - 8)} y1={cy + Math.sin(a2) * (R - 8)} x2={cx + Math.cos(a2) * (R - 30)} y2={cy + Math.sin(a2) * (R - 30)} stroke="#241726" strokeWidth={6} />; })}
      <line x1={cx} y1={cy} x2={cx + Math.cos(((ang - 90) * Math.PI) / 180) * (R - 26)} y2={cy + Math.sin(((ang - 90) * Math.PI) / 180) * (R - 26)} stroke="#c2453c" strokeWidth={12} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={16} fill="#241726" />
    </svg>
  );
};
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (d: number) => [cx + Math.cos(((d - 90) * Math.PI) / 180) * r, cy + Math.sin(((d - 90) * Math.PI) / 180) * r];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
};
