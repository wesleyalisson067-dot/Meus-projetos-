// Constantes de jogo compartilhadas entre cliente e servidor.
export const TICK = 60;
export const DT = 1 / TICK;

export const CELL = 4;        // lado da célula de construção (m)
export const LEVEL = 3;       // altura de um andar (m)
export const GRID = 14;       // células por lado da arena
export const HALF = (GRID * CELL) / 2;
export const MAX_LEVEL = 9;
export const CEILING = MAX_LEVEL * LEVEL + 5;

export const PLAYER = {
  radius: 0.35, height: 1.8, crouchHeight: 1.15, slideHeight: 1.0,
  eye: 1.6, crouchEye: 1.0, slideEye: 0.85,
  walk: 5.4, sprint: 7.8, crouch: 2.9, ads: 4.0,
  groundAccel: 75, airAccel: 24, friction: 60,
  gravity: 24, jump: 8.7, terminal: 32,
  coyote: 0.1, jumpBuffer: 0.12, step: 0.45,
  slideSpeed: 11.2, slideTime: 0.75, slideCooldown: 0.55,
  hp: 100, shield: 50,
};

// Bits de botões enviados em cada input.
export const B = {
  FWD: 1, BACK: 2, LEFT: 4, RIGHT: 8, JUMP: 16, SPRINT: 32,
  CROUCH: 64, FIRE: 128, ADS: 256, RELOAD: 512,
};

export const RIFLE = 1, SHOTGUN = 2, SNIPER = 3, PISTOL = 4;

// near/far: início e fim da queda de dano; minMul: dano mínimo relativo.
export const WEAPONS = {
  [RIFLE]: {
    name: 'Rifle de assalto', short: 'Rifle', dmg: 21, head: 1.5, pellets: 1, interval: 0.1,
    mag: 30, reserve: 150, reload: 1.9, spread: 0.009, adsSpread: 0.0025, bloom: 0.0035, bloomMax: 0.022,
    near: 28, far: 60, minMul: 0.6, build: 24, adsFov: 0.72, adsDist: 2.1, recoil: 0.0055,
  },
  [SHOTGUN]: {
    name: 'Escopeta', short: 'Escopeta', dmg: 10, head: 1.4, pellets: 10, interval: 0.82,
    mag: 6, reserve: 36, reload: 2.2, spread: 0.05, adsSpread: 0.04, bloom: 0, bloomMax: 0,
    near: 7, far: 20, minMul: 0.2, build: 9, adsFov: 0.86, adsDist: 2.4, recoil: 0.035,
  },
  [SNIPER]: {
    name: 'Sniper', short: 'Sniper', dmg: 95, head: 2, pellets: 1, interval: 1.35,
    mag: 5, reserve: 20, reload: 2.6, spread: 0.045, adsSpread: 0, bloom: 0, bloomMax: 0,
    near: 200, far: 201, minMul: 1, build: 110, adsFov: 0.26, adsDist: 0, recoil: 0.045,
  },
  [PISTOL]: {
    name: 'Pistola', short: 'Pistola', dmg: 27, head: 1.6, pellets: 1, interval: 0.21,
    mag: 12, reserve: Infinity, reload: 1.2, spread: 0.007, adsSpread: 0.002, bloom: 0.007, bloomMax: 0.028,
    near: 20, far: 45, minMul: 0.55, build: 26, adsFov: 0.8, adsDist: 2.2, recoil: 0.012,
  },
};
export const SWITCH_TIME = 0.24;
export const SHOT_RANGE = 140;

export const WALL = 1, RAMP = 2, FLOOR = 3, ROOF = 4;
export const PIECES = {
  [WALL]: { name: 'Parede', hp: 160, full: 511 },
  [RAMP]: { name: 'Rampa', hp: 140, full: 15 },
  [FLOOR]: { name: 'Piso', hp: 140, full: 15 },
  [ROOF]: { name: 'Telhado', hp: 140, full: 15 },
};
export const BUILD_INTERVAL = 0.11;
export const BUILD_GROW = 2.2;     // segundos até a vida cheia
export const BUILD_START_HP = 0.55;
export const THICK = 0.2;
export const ROOF_RISE = 1.6;
export const MAX_PIECES = 170;     // por jogador; a mais antiga cai
export const EDIT_RANGE = 7.5;

export const CAMERA = { side: 0.8, up: 0.32, dist: 3.5 };
