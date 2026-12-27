// NÚCLEO — números e utilidades puras (sem Three). Usado por todos os outros arquivos de js/rpg.
// O líder quase não precisa daqui: ELEMENTOS (cor de efeito e aura), RARIDADES (cor de item), xpPara(nivel), esc(nivel).
// Para deixar o jogo mais fácil/difícil: DIFICULDADES. Para subir mais rápido/devagar: xpPara().
export const NIVEL_MAX = 40;
export const PONTOS_ATRIBUTO = 3; // por nível
export const DIFICULDADES = {
  historia: { nome: 'História', desc: 'Para quem quer viver o enredo.', danoRecebido: 0.55, vidaInimigo: 0.75, deteccao: 0.7 },
  normal: { nome: 'Aventura', desc: 'Equilibrado. Errar dói, mas ensina.', danoRecebido: 1, vidaInimigo: 1, deteccao: 1 },
  dificil: { nome: 'Voraz', desc: 'O rei não perdoa. Nem os guardas dele.', danoRecebido: 1.5, vidaInimigo: 1.25, deteccao: 1.35 },
};
// forte: causa 1,3x em quem é do elemento listado. fraco: causa 0,75x.
export const ELEMENTOS = {
  fisico: { nome: 'Físico', cor: '#d8d2c4', forte: [], fraco: [], efeito: null },
  vento: { nome: 'Vento', cor: '#bfe8dc', forte: ['agua'], fraco: ['raio'], efeito: { id: 'desequilibrio', nome: 'Desequilíbrio', dur: 3, lentidao: 0.15, guarda: 0.5 } },
  raio: { nome: 'Raio', cor: '#8fc4ff', forte: ['agua', 'vento'], fraco: ['sombra'], efeito: { id: 'choque', nome: 'Choque', dur: 2, atordoa: 0.6 } },
  fogo: { nome: 'Fogo', cor: '#ff8a3c', forte: ['vento', 'sombra'], fraco: ['agua'], efeito: { id: 'queimando', nome: 'Queimando', dur: 4, danoSeg: 0.06 } },
  agua: { nome: 'Água', cor: '#4fb0c9', forte: ['fogo'], fraco: ['vento'], efeito: { id: 'gelado', nome: 'Gelado', dur: 4, lentidao: 0.35 } },
  sombra: { nome: 'Sombra', cor: '#8a5bd0', forte: ['raio', 'luz'], fraco: ['luz'], efeito: { id: 'medo', nome: 'Medo', dur: 3, foge: true } },
  luz: { nome: 'Luz', cor: '#ffe6a3', forte: ['sombra'], fraco: ['fogo'], efeito: { id: 'cegueira', nome: 'Cegueira', dur: 3, precisao: 0.5 } },
};
export const RARIDADES = {
  comum: { nome: 'Comum', cor: '#b9b4a8', mult: 1, afixos: 0, preco: 1 },
  incomum: { nome: 'Bem-feito', cor: '#7fb069', mult: 1.08, afixos: 1, preco: 1.8 },
  raro: { nome: 'Raro', cor: '#5a93d6', mult: 1.16, afixos: 2, preco: 3.2 },
  epico: { nome: 'Épico', cor: '#a869d6', mult: 1.25, afixos: 3, preco: 6 },
  lendario: { nome: 'Lendário', cor: '#e0a03a', mult: 1.35, afixos: 3, preco: 12 },
};
export const ORDEM_RARIDADE = Object.keys(RARIDADES);

export const limitar = (v, a, b) => v < a ? a : v > b ? b : v;
// crescimento do dano de arma e armadura por nível
export const esc = n => Math.pow(1.055, n - 1);
// crescimento da vida dos inimigos (acompanha arma + atributos + habilidades do jogador)
export const escVida = n => Math.pow(1.055, n - 1) * (1 + 0.042 * (n - 1));
// crescimento do dano dos inimigos (acompanha a vida e a armadura do jogador)
export const escDano = n => 1 + 0.105 * (n - 1) + 0.0032 * (n - 1) ** 2;
// xp para sair do nível n
export const xpPara = n => n >= NIVEL_MAX ? Infinity : Math.round((90 + 62 * n + 5.2 * n * n) / 10) * 10;
// recompensa de xp como fração de um nível (missão peso 1 = um nível inteiro daquele nível)
export const xpMissao = (nivel, peso) => Math.round(xpPara(Math.min(nivel, NIVEL_MAX - 1)) * peso * 0.78 / 10) * 10;
export const ouroMissao = (nivel, peso) => Math.round((40 + 22 * nivel) * peso / 5) * 5;

// sorteio determinístico: mesma seed, mesma sequência. `estado` vai no save.
export class Sorte {
  constructor(seed = 1) { this.estado = (typeof seed === 'string' ? semente(seed) : seed) >>> 0; }
  f() {
    let t = this.estado = (this.estado + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  entre(a, b) { return a + (b - a) * this.f(); }
  int(a, b) { return Math.floor(this.entre(a, b + 1)); }
  um(lista) { return lista[Math.floor(this.f() * lista.length)]; }
  chance(p) { return this.f() < p; }
  peso(lista, campo = 'peso') {
    let s = 0; for (const i of lista) s += i[campo];
    let r = this.f() * s;
    for (const i of lista) if ((r -= i[campo]) < 0) return i;
    return lista[lista.length - 1];
  }
}
export function semente(txt) { let h = 2166136261; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619); return h >>> 0; }
export const clonar = o => JSON.parse(JSON.stringify(o));
