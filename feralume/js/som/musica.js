// Música original gerada em código: cada estado tem escala, acordes, melodia própria e percussão. Agenda em colcheias.
import { to, ru, sorte } from './efeitos.js';
const hz = m => 440 * 2 ** ((m - 69) / 12);
const ESC = { dorico: [0, 2, 3, 5, 7, 9, 10], eolio: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10], maior: [0, 2, 4, 5, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11] };
const grau = (E, tom, g) => tom + E[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
const _ = null;
/* t: tônica midi · bpm · n: colcheias por compasso · ac: grau do acorde por compasso · mel: melodia em graus (um por colcheia)
   melCada: toca a melodia a cada N voltas (respiro) · inst: alaude|flauta|sino|cordas|metal · dr: batida por colcheia (T tambor, t aro, s chocalho) */
export const TEMAS = {
  menu: { t: 50, e: 'dorico', bpm: 66, n: 8, ac: [0, 6, 3, 0], mel: [7, _, 8, 9, 11, _, 9, _, 10, _, 9, 8, 6, _, _, _, 7, _, 9, 10, 12, _, 11, 9, 8, _, 6, _, 7, _, _, _], inst: 'flauta', arp: 'alaude', pad: .5, dr: 'T.......' },
  explorar: { t: 55, e: 'mixo', bpm: 72, n: 8, ac: [0, 3, 6, 0], mel: [_, _, 4, _, 7, 8, _, _, 9, _, _, 7, _, _, _, _, 6, _, 8, _, 7, _, 4, _, 2, _, 4, _, _, _, _, _], inst: 'flauta', arp: 'alaude', melCada: 2, pad: .4 },
  noite: { t: 57, e: 'eolio', bpm: 54, n: 8, ac: [0, 5, 3, 4], mel: [11, _, _, _, 9, _, _, _, _, _, 7, _, _, _, _, _, 12, _, _, 11, _, _, 9, _, _, _, _, _, _, _, _, _], inst: 'sino', pad: .55 },
  vila: { t: 55, e: 'maior', bpm: 100, n: 6, ac: [0, 4, 3, 0, 5, 3, 4, 0], mel: [7, _, 9, 11, _, 9, 8, _, 11, 8, _, _, 10, 9, 8, 10, _, 12, 11, _, 9, 7, _, _, 12, _, 11, 9, _, 7, 10, _, 12, 10, 9, 8, 8, _, 9, 11, _, 8, 7, _, _, 7, _, _], inst: 'flauta', arp: 'alaude', pad: .25, dr: 'T.st.s' },
  furtivo: { t: 45, e: 'frigio', bpm: 70, n: 8, ac: [0, 0, 1, 0], mel: [_, _, _, _, 7, _, 8, _, _, _, _, _, _, _, _, _], inst: 'sino', pad: .5, dr: 'T..T....', baixo: 1, vol: .8 },
  combate: { t: 50, e: 'harm', bpm: 132, n: 8, ac: [0, 0, 5, 4], mel: [7, _, 7, 9, 8, _, 6, _, 7, _, 11, _, 10, 9, 8, _, 12, _, 11, 9, 11, _, 9, 8, 6, _, 8, _, 11, _, _, _], inst: 'metal', ost: [0, 0, 4, 0, 0, 3, 4, 2], dr: 'T.tTT.ts', baixo: 1, melCada: 2, pad: .3 },
  chefe: { t: 47, e: 'frigio', bpm: 150, n: 8, ac: [0, 1, 0, 6, 0, 1, 3, 1], mel: [7, _, _, 8, 7, _, 11, _, 8, _, _, _, 10, 9, 8, _, 7, _, 11, _, 14, _, 12, 11, 10, _, 8, _, 7, _, _, _], inst: 'metal', ost: [0, 7, 0, 1, 0, 7, 3, 1], dr: 'TtsTTtTs', baixo: 1, pad: .6, coro: 1 },
  fortaleza: { t: 45, e: 'eolio', bpm: 80, n: 8, ac: [0, 0, 5, 6], mel: [7, _, _, _, 9, _, 8, _, 7, _, _, _, 4, _, _, _], inst: 'metal', pad: .6, dr: 'T...T.tt', baixo: 1, melCada: 2 },
  torre: { t: 50, e: 'maior', bpm: 60, n: 8, ac: [0, 3, 5, 3], mel: [11, _, 9, _, 14, _, _, _, 12, _, 11, _, 9, _, _, _], inst: 'sino', arp: 'sino', pad: .7, coro: 1 },
  sagrado: { t: 48, e: 'harm', bpm: 58, n: 8, ac: [0, 3, 4, 0], mel: [_, _, 7, _, 8, _, 9, _, 11, _, _, 10, 9, _, _, _], inst: 'flauta', pad: .65, coro: 1, dr: 'T.......' },
};
function instrumento(c, o, t, m, dur, nome, v) {
  const f = hz(m);
  if (nome === 'alaude') { to(c, o, t, Math.max(.5, dur * 2), { f, w: 'sawtooth', v: v * .6, lp: f * 3.5, a: .003 }); to(c, o, t, .25, { f: f * 2, w: 'triangle', v: v * .25 }); }
  else if (nome === 'flauta') { to(c, o, t, dur * 1.4, { f, w: 'triangle', v, a: .07, vib: .006, vf: 5 }); ru(c, o, t, dur, { f: f * 2, q: 12, v: v * .25, a: .05 }); }
  else if (nome === 'sino') { to(c, o, t, 2.2, { f: f * 2, v: v * .7 }); to(c, o, t, 1, { f: f * 5.52, v: v * .12 }); }
  else for (const d of [.997, 1.003]) to(c, o, t, dur * 1.2, { f: f * d, w: 'sawtooth', v: v * .45, lp: f * 4, a: .04 });
}
// agenda a colcheia i do tema T em t; devolve a duração da colcheia
export function colcheia(c, o, T, i, t, tom = 0) {
  const E = ESC[T.e], d = 60 / T.bpm / 2, p = i % T.n, comp = Math.floor(i / T.n), g = T.ac[comp % T.ac.length], raiz = T.t + tom, v = T.vol || 1;
  if (p === 0) {
    const dur = d * T.n * 1.15;
    for (const k of [0, 2, 4]) for (const det of [.996, 1.004]) to(c, o, t, dur, { f: hz(grau(E, raiz, g + k)) * det, w: 'sawtooth', v: .028 * T.pad * v, lp: 900, a: dur * .3 });
    to(c, o, t, dur, { f: hz(grau(E, raiz - 12, g)), w: 'triangle', v: .12 * T.pad * v, a: .1 });
    if (T.coro) for (const k of [7, 9]) to(c, o, t, dur, { f: hz(grau(E, raiz, g + k)), v: .035, a: dur * .4, vib: .008, vf: 4.5 });
  }
  if (T.arp && p % 2 === 0) instrumento(c, o, t + sorte(0, .012), grau(E, raiz, g + [0, 4, 7, 4][(p / 2) % 4]), d * 2, T.arp, .09 * v);
  if (T.ost) instrumento(c, o, t, grau(E, raiz - 12, g + T.ost[p % T.ost.length]), d * .6, 'metal', (p % 4 ? .09 : .15) * v);
  if (T.baixo && p % 4 === 0) to(c, o, t, d * 3, { f: hz(grau(E, raiz - 12, g)), w: 'square', v: .09 * v, lp: 220 });
  const L = T.mel.length, m = T.mel[i % L];
  if (m != null && Math.floor(i / L) % (T.melCada || 1) === 0) { let n = 1; while (n < 4 && T.mel[(i + n) % L] == null) n++; instrumento(c, o, t, grau(E, raiz, m), d * n, T.inst, .16 * v); }
  const b = T.dr?.[p % T.dr.length];
  if (b === 'T') { to(c, o, t, .28, { f: 105, f2: 45, v: .5 * v, a: .002 }); ru(c, o, t, .1, { f: 350, tipo: 'lowpass', v: .25 * v }); }
  else if (b === 't') ru(c, o, t, .07, { f: 900, q: 2, v: .22 * v, a: .001 });
  else if (b === 's') ru(c, o, t, .06, { f: 7000, tipo: 'highpass', v: .09 * v, a: .01 });
  return d;
}
