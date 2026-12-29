// Climas: tabela de números, transição suave, sorteio por bioma e raios.
// cob cobertura, ext extinção da nuvem(1/m), base/esp altura e espessura, cir cirros, sol luz direta que passa, nub céu coberto, mie bruma,
// nev névoa(1/m), vale névoa baixa, valeH escala, som sombra de nuvem, um umidade, ac neve acumulada, po poeira(peso), pc cor da poeira
const Z = { cob: .42, ext: .035, base: 1300, esp: 1500, cir: .5, tam: 5200, ero: .42, sol: 1, nub: 0, mie: 1.1, nev: 1.0e-4, vale: 2.6e-4, valeH: 45, som: .55, chuva: 0, neve: 0, cinza: 0, brasa: 0, areia: 0, poeira: .35, vento: 2.2, um: 0, ac: 0, po: 0, pr: .5, pg: .4, pb: .3, raio: 0 };
export const CLIMAS = {
  limpo: { ...Z },
  nublado: { ...Z, cob: .8, ext: .026, base: 1050, esp: 1500, cir: .7, tam: 6200, ero: .34, sol: .16, nub: .72, mie: 1.8, nev: 1.0e-4, vale: 3.5e-4, som: .25, vento: 4, poeira: 0 },
  chuva: { ...Z, cob: .93, ext: .03, base: 750, esp: 1900, cir: 0, tam: 6800, ero: .26, sol: .035, nub: .78, mie: 2.4, nev: 5.2e-4, vale: 7e-4, valeH: 70, som: 0, chuva: .6, vento: 6.5, um: .95, poeira: 0 },
  tempestade: { ...Z, cob: .97, ext: .045, base: 620, esp: 2600, cir: 0, tam: 7400, ero: .3, sol: .012, nub: .8, mie: 3, nev: 9e-4, vale: 7e-4, valeH: 80, som: 0, chuva: 1, vento: 13, um: 1, raio: 1, poeira: 0 },
  neblina: { ...Z, cob: .5, ext: .02, base: 700, esp: 1000, cir: .3, sol: .22, nub: .88, mie: 4, nev: 4.2e-3, vale: 1.5e-2, valeH: 40, som: 0, vento: .7, um: .3, poeira: 0 },
  neve: { ...Z, cob: .9, ext: .022, base: 700, esp: 1500, cir: 0, tam: 6400, ero: .25, sol: .07, nub: .9, mie: 2, nev: 1.3e-3, vale: 8e-4, valeH: 90, som: 0, neve: 1, vento: 3.4, ac: 1, poeira: 0 },
  cinzas: { ...Z, cob: .78, ext: .05, base: 900, esp: 1700, cir: 0, tam: 5600, ero: .3, sol: .3, nub: .35, mie: 5, nev: 5.5e-4, vale: 9e-4, valeH: 60, som: .2, cinza: 1, brasa: .8, vento: 3.2, po: .62, pr: .42, pg: .27, pb: .2, poeira: 0 },
  areia: { ...Z, cob: .2, ext: .02, cir: .2, sol: .2, nub: .1, mie: 6, nev: 9.5e-3, vale: 8e-3, valeH: 60, som: 0, areia: 1, vento: 17, po: .93, pr: .68, pg: .45, pb: .24, poeira: 0 },
};
// ajuste de base por bioma (multiplica) e sorteio de clima
export const BIOMAS = {
  campina: { vale: 1, sorte: { limpo: 6, nublado: 3, chuva: 1.6, tempestade: .6, neblina: .7 } },
  floresta: { vale: 1.7, nev: 1.5, sorte: { limpo: 4, nublado: 3, chuva: 2.4, tempestade: .7, neblina: 1.6 } },
  picos: { vale: .5, sorte: { limpo: 3.5, nublado: 2.5, neve: 4, neblina: .6 } },
  brasas: { vale: 1.4, nev: 2, mie: 2.2, brasa: .25, sorte: { cinzas: 6, limpo: 1.5, tempestade: .5 } },
  deserto: { vale: .35, nev: 1.1, mie: 1.8, cob: .45, sorte: { limpo: 7, areia: 1.8, nublado: .8 } },
  pantano: { vale: 4.5, nev: 2.6, mie: 1.8, sorte: { neblina: 4, nublado: 3, chuva: 2.5, limpo: 1.5, tempestade: .8 } },
  costa: { vale: .8, nev: 1.5, mie: 1.5, sorte: { limpo: 5, nublado: 3, chuva: 2, tempestade: 1.2, neblina: 1 } },
};
const CH = Object.keys(Z);
export class Clima {
  constructor() { this.tipo = 'limpo'; this.v = { ...Z }; this.de = { ...Z }; this.k = 1; this.seg = 1; this.auto = true; this.prox = 110; this.bio = { vale: 1, nev: 1, mie: 1, cob: 1, brasa: 0 }; this.raios = []; this.tRaio = 4; this.flash = 0; this._s = []; this.bioma = 'campina'; }
  definir(tipo, seg = 12) { if (!CLIMAS[tipo]) return console.warn('clima desconhecido', tipo); for (const c of CH) this.de[c] = this.v[c]; this.tipo = tipo; this.seg = Math.max(.001, seg); this.k = seg <= 0 ? 1 : 0; if (seg <= 0) { Object.assign(this.v, CLIMAS[tipo]); } }
  sortear(b) { const s = (BIOMAS[b] || BIOMAS.campina).sorte; let t = 0; for (const k in s) t += s[k]; t *= Math.random(); for (const k in s) if ((t -= s[k]) <= 0) return k; return 'limpo'; }
  atualizar(dt, bioma) {
    if (bioma && bioma !== this.bioma) { this.bioma = bioma; if (this.auto) { const s = BIOMAS[bioma]?.sorte; if (s && !s[this.tipo]) this.definir(this.sortear(bioma), 25); } }
    const b = BIOMAS[this.bioma] || BIOMAS.campina, f = 1 - Math.exp(-dt * .35), B = this.bio; for (const c in B) B[c] += ((b[c] ?? (c === 'brasa' ? 0 : 1)) - B[c]) * f;
    if (this.auto && (this.prox -= dt) < 0) { this.prox = 130 + Math.random() * 130; let n = this.tipo; for (let i = 0; i < 6 && n === this.tipo; i++) n = this.sortear(this.bioma); this.definir(n, 25); }
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.seg); const A = CLIMAS[this.tipo], k = this.k, e = k * k * (3 - 2 * k), tarde = Math.max(0, (k - .45) / .55), cedo = Math.min(1, k / .55); for (const c of CH) { let q = e; if (c === 'chuva' || c === 'neve' || c === 'cinza' || c === 'areia') q = A[c] > this.de[c] ? tarde : cedo; else if (c === 'um' || c === 'ac') continue; this.v[c] = this.de[c] + (A[c] - this.de[c]) * q; } }
    // o chão molha em ~25 s de chuva e seca em ~2 min; neve acumula em ~40 s
    const A = CLIMAS[this.tipo], v = this.v; const alvoU = Math.min(1, Math.max(v.chuva * 1.7, A.um * this.k)); v.um += Math.sign(alvoU - v.um) * Math.min(Math.abs(alvoU - v.um), dt * (alvoU > v.um ? .04 : .008)); v.ac += Math.sign(A.ac * v.neve - v.ac) * Math.min(Math.abs(A.ac * v.neve - v.ac), dt * (A.ac > v.ac ? .025 : .01));
    return v;
  }
  assentar() { Object.assign(this.v, CLIMAS[this.tipo]); this.k = 1; const b = BIOMAS[this.bioma] || {}; for (const c in this.bio) this.bio[c] = b[c] ?? (c === 'brasa' ? 0 : 1); }
}
