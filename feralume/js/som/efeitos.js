// Efeitos do Feralume, todos sintetizados em WebAudio (nada baixado). Cada um é f(s, saida, t, tom) → agenda nós a partir de t.
export const sorte = (a, b) => a + Math.random() * (b - a);
const BUF = new WeakMap();
function chiado(c) { let b = BUF.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; BUF.set(c, b); } return b; }
export function fonteRuido(c) { const s = c.createBufferSource(); s.buffer = chiado(c); s.loop = true; return s; }
function env(c, out, t, dur, vol, a) { const g = c.createGain(), p = g.gain; p.setValueAtTime(.0001, t); p.linearRampToValueAtTime(Math.max(.0002, vol), t + a); p.exponentialRampToValueAtTime(.0001, t + Math.max(dur, a + .01)); g.connect(out); return g; }
// ruído filtrado: tipo do filtro, frequência inicial→final
export function ru(c, out, t, dur, { f = 1000, f2 = f, q = 1, tipo = 'bandpass', v = .5, a = .004 } = {}) {
  const s = fonteRuido(c), b = c.createBiquadFilter(); b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  s.connect(b); b.connect(env(c, out, t, dur, v, a)); s.start(t, Math.random() * 1.9); s.stop(t + Math.max(dur, a + .01) + .02);
}
// tom simples com queda de altura; vib = vibrato em semitons/Hz
export function to(c, out, t, dur, { f = 440, f2 = f, w = 'sine', v = .4, a = .004, vib = 0, vf = 6, lp = 0 } = {}) {
  const max = c.sampleRate * .45; if (f > max) return; f2 = Math.min(f2, max);
  const o = c.createOscillator(); o.type = w; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(16, f2), t + dur);
  if (vib) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = vf; g.gain.value = f * vib; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + dur + .02); }
  let d = env(c, out, t, dur, v, a); if (lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.connect(d); d = b; }
  o.connect(d); o.start(t); o.stop(t + Math.max(dur, a + .01) + .02);
}
const metal = (c, o, t, dur, f, v) => [1, 2.76, 5.4, 8.93].forEach((k, i) => to(c, o, t, dur / (1 + i * .5), { f: f * k * sorte(.98, 1.02), v: v / (1 + i), a: .001 }));
const graos = (c, o, t, n, dur, f, v, q = 1.5) => { for (let i = 0; i < n; i++) ru(c, o, t + sorte(0, dur), sorte(.012, .035), { f: f * sorte(.6, 1.6), q, v: v * sorte(.5, 1) }); };
const baque = (c, o, t, f, v, dur = .14) => to(c, o, t, dur, { f, f2: f * .45, v, a: .002 });

// ---------- passos por superfície
export const PASSOS = {
  grama: (c, o, t, k) => { ru(c, o, t, .14, { f: 2600 * k, f2: 1200, q: .7, v: .5, a: .02 }); baque(c, o, t, 90 * k, .25, .08); },
  terra: (c, o, t, k) => { baque(c, o, t, 110 * k, .5, .1); ru(c, o, t, .1, { f: 900 * k, q: .8, v: .45 }); graos(c, o, t, 3, .06, 2200, .2); },
  areia: (c, o, t, k) => { ru(c, o, t, .2, { f: 3800 * k, f2: 1800, q: .6, v: .32, a: .04 }); baque(c, o, t, 80 * k, .22, .1); },
  neve: (c, o, t, k) => { graos(c, o, t, 12, .13, 1900 * k, .45, 2.5); ru(c, o, t, .16, { f: 700, v: .3, a: .03 }); },
  lama: (c, o, t, k) => { ru(c, o, t, .22, { f: 1400 * k, f2: 220, q: 4, v: .8, a: .015 }); baque(c, o, t, 75, .35, .14); ru(c, o, t + .13, .07, { f: 500, f2: 1300, q: 6, v: .3 }); },
  pedra: (c, o, t, k) => { ru(c, o, t, .045, { f: 2300 * k, q: 1.4, v: .55, a: .001 }); baque(c, o, t, 150 * k, .42, .07); ru(c, o, t + .02, .08, { f: 900, v: .18 }); },
  madeira: (c, o, t, k) => { to(c, o, t, .12, { f: 190 * k, f2: 150 * k, v: .5, a: .002 }); to(c, o, t, .07, { f: 430 * k, v: .18, w: 'triangle' }); ru(c, o, t, .03, { f: 1600, v: .35, a: .001 }); },
  palha: (c, o, t, k) => { graos(c, o, t, 9, .14, 4200 * k, .25, 1); ru(c, o, t, .15, { f: 2000, v: .15, a: .03 }); },
  metal: (c, o, t, k) => { metal(c, o, t, .22, 310 * k, .2); ru(c, o, t, .04, { f: 3200, v: .35, a: .001 }); },
  telha: (c, o, t, k) => { to(c, o, t, .06, { f: 780 * k, f2: 600 * k, v: .32, w: 'triangle', a: .001 }); ru(c, o, t, .05, { f: 2900 * k, q: 3, v: .55, a: .001 }); baque(c, o, t, 130, .25, .06); },
  agua: (c, o, t, k) => { ru(c, o, t, .25, { f: 700 * k, f2: 2600, q: 1.2, v: .55, a: .015 }); graos(c, o, t + .04, 6, .2, 2400, .22, 5); },
  lava: (c, o, t, k) => { ru(c, o, t, .3, { f: 500 * k, f2: 3000, q: .7, v: .4, a: .02 }); baque(c, o, t, 70, .35); },
};
PASSOS.cinza = PASSOS.areia;

// ---------- vozes curtas: dente de serra em dois formantes
const VOGAL = { a: [800, 1200], o: [500, 900], u: [350, 700], e: [500, 1800], i: [320, 2300] };
export function voz(c, out, t, { f = 130, f2 = f * .8, dur = .25, v = .6, vg = 'a', vg2 = vg, sopro = .12, rouco = 0 } = {}) {
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.08, t + dur * .25); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  if (rouco) { const l = c.createOscillator(), g = c.createGain(); l.type = 'square'; l.frequency.value = sorte(28, 45); g.gain.value = f * rouco; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + dur + .02); }
  const e = env(c, out, t, dur, v, .025);
  VOGAL[vg].forEach((F, i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 5 + i * 3; const k = f > 190 ? 1.15 : 1; b.frequency.setValueAtTime(F * k, t); b.frequency.linearRampToValueAtTime(VOGAL[vg2][i] * k, t + dur); const g = c.createGain(); g.gain.value = i ? 1.3 : 2.2; o.connect(b); b.connect(g); g.connect(e); });
  o.start(t); o.stop(t + dur + .03); if (sopro) ru(c, out, t, dur, { f: VOGAL[vg][1], q: 2, v: v * sopro, a: .02 });
}
const FALAS = { dor: { dur: .22, vg: 'a', vg2: 'o', f2: .7, rouco: .12 }, morte: { dur: .8, vg: 'a', vg2: 'u', f2: .5, rouco: .18, sopro: .4 }, suspeita: { dur: .3, vg: 'u', vg2: 'e', f2: 1.35, v: .45 }, alerta: { dur: .34, vg: 'e', vg2: 'a', f2: 1.1, ini: 1.35 }, ataque: { dur: .2, vg: 'a', f2: .85, ini: 1.15, rouco: .2 } };
export function falaHumana(c, o, t, sexo, q, tom = 1) { const F = FALAS[q] || FALAS.dor, f = (sexo === 'fem' ? 215 : 118) * tom * sorte(.92, 1.1) * (F.ini || 1); voz(c, o, t, { ...F, f, f2: f * F.f2, v: (F.v || .6) }); }
// voz escolhida no criador (amostra de duas sílabas)
export function amostraVoz(c, o, t, nome, tom = 1) {
  let h = 0; for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const f = (/fem|doce|suave|clara/.test(nome) ? 205 : 105 + h % 45) * tom, V = 'aoeu', rouco = /rouc|grav|bruta|aspera|áspera/.test(nome) ? .2 : .02;
  voz(c, o, t, { f, f2: f * 1.05, dur: .18, vg: V[h % 4], vg2: V[(h >> 3) % 4], rouco }); voz(c, o, t + .2, { f: f * 1.1, f2: f * .85, dur: .3, vg: V[(h >> 6) % 4], vg2: 'a', rouco });
}

// ---------- animais (especie, momento)
const BICHO = {
  lobo: (c, o, t, q) => q === 'chamado' ? voz(c, o, t, { f: 330, f2: 410, dur: 1.9, vg: 'u', vg2: 'o', v: .5, sopro: .05 }) : voz(c, o, t, { f: q === 'dor' ? 520 : 140, f2: q === 'dor' ? 300 : q === 'morte' ? 80 : 190, dur: q === 'morte' ? .9 : .35, vg: 'a', vg2: 'u', rouco: .35, v: .65 }),
  urso: (c, o, t, q) => { voz(c, o, t, { f: 85, f2: q === 'morte' ? 40 : 65, dur: q === 'chamado' ? .7 : 1, vg: 'o', vg2: 'a', rouco: .45, sopro: .35, v: .85 }); ru(c, o, t, .7, { f: 300, tipo: 'lowpass', v: .3, a: .1 }); },
  javali: (c, o, t, q) => { for (let i = 0; i < (q === 'morte' ? 1 : 3); i++) voz(c, o, t + i * .13, { f: q === 'dor' || q === 'morte' ? 420 : 110, f2: 70, dur: q === 'morte' ? .8 : .1, vg: 'o', rouco: .5, sopro: .6, v: .65 }); },
  cervo: (c, o, t, q) => voz(c, o, t, { f: q === 'dor' ? 430 : 210, f2: 130, dur: q === 'chamado' ? .9 : .5, vg: 'e', vg2: 'o', rouco: .12, v: .5 }),
  cavalo: (c, o, t, q) => { to(c, o, t, q === 'chamado' ? 1 : .6, { f: 900, f2: 320, w: 'sawtooth', v: .22, vib: .16, vf: 11, lp: 2200, a: .05 }); ru(c, o, t + .7, .25, { f: 600, v: .25, a: .03 }); },
  rato: (c, o, t) => { for (let i = 0; i < 3; i++) to(c, o, t + i * .07, .05, { f: sorte(2600, 3600), f2: 2000, v: .25 }); },
};
export function fera(c, o, t, especie, q) { const k = Object.keys(BICHO).find(n => especie?.includes(n)); if (k) return BICHO[k](c, o, t, q); BICHO.urso(c, o, t, q); to(c, o, t, .8, { f: 60, f2: 35, v: .4, w: 'sawtooth', lp: 300 }); }

// ---------- poderes de lume, por elemento
export const ELEMENTO = { tornado: 'vento', onda: 'agua', lanca_raio: 'raio', raio_cadeia: 'raio', meteoro: 'fogo', nova_fogo: 'fogo', estacas_gelo: 'gelo', passo_sombrio: 'sombra', correntes: 'sombra', corvos: 'sombra', lobo_espectral: 'sombra', domo_luz: 'luz', cura: 'luz', marca_cacador: 'luz', grito: 'fisico', salto_quebra_chao: 'fisico', chuva_flechas: 'fisico', raizes: 'fisico' };
const PODER = {
  vento: (c, o, t) => { ru(c, o, t, 2.2, { f: 300, f2: 1400, q: 2.5, v: .7, a: .5 }); ru(c, o, t + .3, 1.7, { f: 2000, f2: 500, q: 5, v: .3, a: .3 }); },
  raio: (c, o, t) => { graos(c, o, t, 26, .3, 3500, .55, 1); to(c, o, t, .35, { f: 1800, f2: 90, w: 'sawtooth', v: .3 }); ru(c, o, t + .05, 1.1, { f: 900, f2: 80, tipo: 'lowpass', v: .7 }); },
  fogo: (c, o, t) => { ru(c, o, t, 1.2, { f: 200, f2: 2200, tipo: 'lowpass', v: .7, a: .15 }); graos(c, o, t + .2, 18, 1, 2600, .22, 1); baque(c, o, t + .1, 90, .6, .6); },
  agua: (c, o, t) => { ru(c, o, t, 1.3, { f: 250, f2: 2400, q: .8, v: .65, a: .35 }); graos(c, o, t + .5, 16, .7, 2500, .25, 6); },
  gelo: (c, o, t) => { for (let i = 0; i < 9; i++) to(c, o, t + i * .05, .5, { f: sorte(1800, 4200), v: .12, a: .002 }); graos(c, o, t, 14, .5, 4500, .35, 3); },
  sombra: (c, o, t) => { to(c, o, t, 1.2, { f: 220, f2: 45, w: 'sawtooth', v: .3, lp: 900, a: .2, vib: .08 }); to(c, o, t, 1.2, { f: 233, f2: 47, w: 'sawtooth', v: .25, lp: 900, a: .25 }); ru(c, o, t, 1, { f: 2500, f2: 200, q: 3, v: .3, a: .4 }); },
  luz: (c, o, t) => [523, 784, 1047, 1568].forEach((f, i) => to(c, o, t + i * .07, 1.1, { f, v: .16, a: .03, vib: .004 })),
  fisico: (c, o, t) => { baque(c, o, t, 110, .8, .5); ru(c, o, t, .6, { f: 800, f2: 120, tipo: 'lowpass', v: .7 }); graos(c, o, t + .05, 12, .35, 1500, .25); },
};

// ---------- todo o resto
const nota = m => 440 * 2 ** ((m - 69) / 12);
const sino = (c, o, t, m, v = .2, dur = .6) => { to(c, o, t, dur, { f: nota(m), v, a: .003 }); to(c, o, t, dur * .5, { f: nota(m) * 2.76, v: v * .25 }); };
const assobio = (c, o, t, ms, passo = .34) => ms.forEach((m, i) => { to(c, o, t + i * passo, passo * .95, { f: nota(m), f2: nota(m) * 1.005, v: .25, a: .04, vib: .012 }); ru(c, o, t + i * passo, passo * .8, { f: nota(m), q: 30, v: .25, a: .05 }); });
const gota = (c, o, t) => { to(c, o, t, .09, { f: 900, f2: 1900, v: .35, a: .002 }); to(c, o, t + .16, .08, { f: 1100, f2: 2100, v: .09 }); };
const zunido = (c, o, t, k, v = .55, dur = .22) => ru(c, o, t, dur, { f: 500 * k, f2: 2600 * k, q: 2.2, v, a: dur * .55 });
export const EFEITOS = {
  // armas e golpes
  espada_zunido: (c, o, t, k) => { zunido(c, o, t, k * 1.3); to(c, o, t + .08, .12, { f: 2900 * k, v: .03, a: .05 }); },
  soco_zunido: (c, o, t, k) => zunido(c, o, t, k * .6, .45, .16),
  golpe_pesado: (c, o, t, k) => { zunido(c, o, t, k * .5, .75, .34); voz(c, o, t + .05, { f: 120 * k, dur: .18, vg: 'u', v: .25 }); },
  sacar: (c, o, t, k) => { ru(c, o, t, .25, { f: 2500 * k, f2: 6500, q: 4, v: .35, a: .1 }); metal(c, o, t + .2, .35, 1300 * k, .07); },
  espada_choque: (c, o, t, k) => { metal(c, o, t, .7, 620 * k, .28); ru(c, o, t, .08, { f: 4200, v: .6, a: .001 }); },
  aparar: (c, o, t, k) => { metal(c, o, t, 1.1, 900 * k, .3); metal(c, o, t + .02, .8, 1370 * k, .14); ru(c, o, t, .06, { f: 6000, v: .55, a: .001 }); },
  bloqueio: (c, o, t, k) => { metal(c, o, t, .3, 330 * k, .25); baque(c, o, t, 160, .55); ru(c, o, t, .1, { f: 1400, v: .45, a: .001 }); },
  arco_soltar: (c, o, t, k) => { to(c, o, t, .2, { f: 220 * k, f2: 110, w: 'triangle', v: .5, vib: .09, vf: 38, a: .002 }); zunido(c, o, t + .02, k * 1.8, .25, .2); },
  acerto_carne: (c, o, t, k) => { baque(c, o, t, 140 * k, .65, .1); ru(c, o, t, .12, { f: 900 * k, f2: 300, q: 1.5, v: .65, a: .002 }); },
  acerto_pesado: (c, o, t, k) => { baque(c, o, t, 100 * k, .9, .28); ru(c, o, t, .24, { f: 1500 * k, f2: 180, q: 1, v: .7, a: .002 }); graos(c, o, t + .02, 6, .08, 2000, .3); },
  impacto_pedra: (c, o, t, k) => { baque(c, o, t, 90 * k, .8, .25); graos(c, o, t, 14, .3, 1700 * k, .4); },
  portao_quebra: (c, o, t) => { baque(c, o, t, 80, .9, .5); ru(c, o, t, .6, { f: 1200, f2: 200, v: .7 }); graos(c, o, t, 30, .7, 900, .5, 4); },
  vazio: (c, o, t) => to(c, o, t, .08, { f: 260, f2: 180, w: 'square', v: .14, lp: 900 }),
  magia_lancar: (c, o, t, k) => { zunido(c, o, t, k, .4, .4); to(c, o, t, .5, { f: 300 * k, f2: 900 * k, v: .2, vib: .03, a: .1 }); },
  esquiva_perfeita: (c, o, t) => { to(c, o, t, .9, { f: 1800, f2: 450, v: .18, a: .02 }); ru(c, o, t, .7, { f: 4000, f2: 300, q: 3, v: .35, a: .1 }); },
  // movimento e interação
  pulo: (c, o, t, k) => { ru(c, o, t, .14, { f: 700 * k, f2: 1500, v: .35, a: .04 }); baque(c, o, t, 110, .2, .07); },
  agarrar: (c, o, t, k) => { ru(c, o, t, .08, { f: 1100 * k, v: .45 }); baque(c, o, t, 170, .3, .06); },
  agarrar_forte: (c, o, t) => { ru(c, o, t, .18, { f: 800, v: .65 }); baque(c, o, t, 110, .65, .16); voz(c, o, t + .02, { f: 125, dur: .2, vg: 'u', v: .35 }); },
  feno: (c, o, t) => { graos(c, o, t, 30, .4, 4000, .25, 1); ru(c, o, t, .4, { f: 1800, v: .3, a: .08 }); },
  assobio: (c, o, t) => assobio(c, o, t, [83, 88], .2),
  capa_abrir: (c, o, t) => { ru(c, o, t, .35, { f: 250, f2: 900, tipo: 'lowpass', v: .7, a: .08 }); ru(c, o, t + .12, .12, { f: 1200, v: .3 }); },
  asa: (c, o, t) => ru(c, o, t, .28, { f: 800, f2: 200, tipo: 'lowpass', v: .75, a: .08 }),
  agua_entrar: (c, o, t, k) => { ru(c, o, t, .6, { f: 1800 * k, f2: 400, q: .7, v: .7, a: .01 }); graos(c, o, t + .1, 10, .4, 2000, .22, 6); },
  mergulho: (c, o, t) => { ru(c, o, t, 1.1, { f: 3000, f2: 200, tipo: 'lowpass', v: .85, a: .01 }); baque(c, o, t, 90, .7, .35); graos(c, o, t + .3, 14, .7, 900, .25, 8); },
  galope_salto: (c, o, t) => { for (let i = 0; i < 2; i++) PASSOS.terra(c, o, t + i * .09, .8); ru(c, o, t + .1, .3, { f: 700, v: .3, a: .1 }); },
  casco: (c, o, t, k) => { baque(c, o, t, 120 * k, .55, .09); ru(c, o, t, .05, { f: 1300 * k, q: 3, v: .4, a: .001 }); },
  revoada: (c, o, t) => { for (let i = 0; i < 16; i++) ru(c, o, t + i * .055 + sorte(0, .03), .07, { f: sorte(700, 1600), v: .35 * (1 - i / 20), a: .015 }); to(c, o, t + .1, .15, { f: 2400, f2: 3100, v: .08 }); },
  esfolar: (c, o, t) => { for (let i = 0; i < 3; i++) ru(c, o, t + i * .28, .22, { f: 1600, f2: 600, q: 2, v: .45, a: .07 }); },
  coletar: (c, o, t) => { graos(c, o, t, 8, .18, 3000, .28); sino(c, o, t + .1, 84, .12, .35); },
  equipar: (c, o, t) => { ru(c, o, t, .18, { f: 1200, v: .4, a: .05 }); metal(c, o, t + .08, .25, 800, .1); },
  moedas: (c, o, t) => { for (let i = 0; i < 6; i++) metal(c, o, t + i * .05 + sorte(0, .02), .18, sorte(2000, 2800), .08); },
  forja: (c, o, t) => { for (let i = 0; i < 3; i++) { metal(c, o, t + i * .38, .6, 740, .22); baque(c, o, t + i * .38, 130, .45, .1); } ru(c, o, t + 1.15, .8, { f: 5000, tipo: 'highpass', v: .2, a: .05 }); },
  nivel: (c, o, t) => [62, 66, 69, 74, 78].forEach((m, i) => sino(c, o, t + i * .1, m, .2, 1.1)),
  morte: (c, o, t) => { [50, 53, 57].forEach(m => to(c, o, t, 2.8, { f: nota(m), f2: nota(m - 2), w: 'sawtooth', v: .14, lp: 700, a: .2 })); baque(c, o, t, 70, .7, 1.2); },
  // interface
  ui_clique: (c, o, t) => { to(c, o, t, .05, { f: 620, f2: 480, w: 'triangle', v: .25, a: .001 }); ru(c, o, t, .02, { f: 3000, v: .14, a: .001 }); },
  ui_voltar: (c, o, t) => to(c, o, t, .09, { f: 440, f2: 290, w: 'triangle', v: .26 }),
  ui_negado: (c, o, t) => { to(c, o, t, .09, { f: 180, w: 'square', v: .16, lp: 800 }); to(c, o, t + .1, .14, { f: 150, w: 'square', v: .16, lp: 800 }); },
  ui_confirmar: (c, o, t) => { sino(c, o, t, 74, .17, .3); sino(c, o, t + .08, 81, .17, .45); },
  ui_abrir: (c, o, t) => ru(c, o, t, .2, { f: 800, f2: 2600, v: .25, a: .08 }),
  ui_salvar: (c, o, t) => [69, 73, 76].forEach((m, i) => sino(c, o, t + i * .09, m, .16, .6)),
  // cenas
  vento: (c, o, t) => ru(c, o, t, 3.5, { f: 350, f2: 700, q: 1.5, v: .6, a: 1.4 }),
  corrente: (c, o, t) => { for (let i = 0; i < 9; i++) metal(c, o, t + i * .09 + sorte(0, .05), .2, sorte(600, 1400), .1); },
  gota, ovo: (c, o, t) => { graos(c, o, t, 10, .35, 2500, .5, 4); to(c, o, t + .5, .15, { f: 1500, f2: 2100, v: .2, vib: .05, vf: 25 }); },
  colheita: (c, o, t) => { to(c, o, t, 2, { f: 180, f2: 1500, v: .2, a: .8, vib: .05 }); ru(c, o, t, 2.2, { f: 300, f2: 4000, q: 6, v: .35, a: 1.2 }); },
  passo_metal: (c, o, t) => { for (let i = 0; i < 3; i++) { PASSOS.pedra(c, o, t + i * .6, .7); metal(c, o, t + i * .6, .18, 420, .09); } },
  coracao: (c, o, t) => { for (let i = 0; i < 4; i++) { baque(c, o, t + i * .8, 62, .8, .16); baque(c, o, t + i * .8 + .22, 52, .55, .14); } },
  cantiga_assobio: (c, o, t) => assobio(c, o, t, [74, 77, 72], .55),
  cantiga_completa: (c, o, t) => assobio(c, o, t, [74, 77, 72, 74, 79, 77, 76, 72, 74], .5),
  trombeta: (c, o, t) => [[57, 0, .5], [57, .55, .25], [64, .85, 1.3]].forEach(([m, d, u]) => { to(c, o, t + d, u, { f: nota(m), w: 'sawtooth', v: .25, lp: 1400, a: .08, vib: .006 }); to(c, o, t + d, u, { f: nota(m) * 1.004, w: 'sawtooth', v: .18, lp: 1100, a: .1 }); }),
  grade: (c, o, t) => { ru(c, o, t, 1, { f: 500, f2: 900, q: 8, v: .6, a: .2 }); metal(c, o, t + 1, 1.2, 210, .3); baque(c, o, t + 1, 75, .9, .6); },
  torre: (c, o, t) => { [38, 45, 50, 57, 62].forEach((m, i) => to(c, o, t + i * .35, 4.5 - i * .35, { f: nota(m), w: 'triangle', v: .18, a: 1, vib: .004 })); ru(c, o, t + .5, 3.5, { f: 300, f2: 6000, q: 2, v: .25, a: 2 }); sino(c, o, t + 2, 86, .2, 2.5); },
  silencio: (c, o, t) => ru(c, o, t, 1.2, { f: 250, tipo: 'lowpass', v: .12, a: .3 }),
  rugido: (c, o, t) => { voz(c, o, t, { f: 105, f2: 70, dur: .9, vg: 'o', vg2: 'a', rouco: .4, sopro: .45, v: .8 }); ru(c, o, t, .9, { f: 400, tipo: 'lowpass', v: .4, a: .08 }); },
  dragao_longe: (c, o, t) => { voz(c, o, t, { f: 70, f2: 45, dur: 3, vg: 'u', vg2: 'o', rouco: .35, sopro: .5, v: .55 }); ru(c, o, t, 3.5, { f: 160, tipo: 'lowpass', v: .7, a: 1 }); },
};
for (const [e, f] of Object.entries(PODER)) EFEITOS['poder_' + e] = f;
