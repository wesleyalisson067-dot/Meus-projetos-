// Definição da arena. Blocos em unidades de mundo; tudo que é alto acompanha a grade.
import { CELL, LEVEL } from './config.js';

const box = (x, y, z, w, h, d, kind) => ({
  minx: x - w / 2, maxx: x + w / 2, miny: y, maxy: y + h, minz: z - d / 2, maxz: z + d / 2, kind,
});
// Rampa sólida ocupando uma célula: (cx, cz) é o centro, dir é o lado que sobe
// (0:+x 1:+z 2:-x 3:-z).
const ramp = (cx, cz, dir) => ({ cx, cz, dir, y: 0 });

export const MAP = {
  boxes: [
    // Praça central: plataforma de 2x2 células com um andar de altura.
    box(0, 0, 0, CELL * 2, LEVEL, CELL * 2, 'plaza'),
    // Muros de cobogó nas laterais.
    box(-16, 0, -4, 0.5, LEVEL, CELL * 2, 'cobogo'),
    box(16, 0, 4, 0.5, LEVEL, CELL * 2, 'cobogo'),
    // Pilotis: blocos altos nas diagonais.
    box(-14, 0, 14, CELL, LEVEL, CELL, 'block'),
    box(14, 0, -14, CELL, LEVEL, CELL, 'block'),
    // Muretas baixas (cobertura agachado).
    box(-6, 0, 14, 5, 1.15, 0.7, 'low'),
    box(6, 0, -14, 5, 1.15, 0.7, 'low'),
    box(10, 0, 13, 0.7, 1.15, 5, 'low'),
    box(-10, 0, -13, 0.7, 1.15, 5, 'low'),
    // Floreiras.
    box(0, 0, 19, 3.2, 1, 1.4, 'planter'),
    box(0, 0, -19, 3.2, 1, 1.4, 'planter'),
    box(-22, 0, 8, 1.4, 1, 3.2, 'planter'),
    box(22, 0, -8, 1.4, 1, 3.2, 'planter'),
  ],
  ramps: [ramp(-6, 2, 0), ramp(6, -2, 2), ramp(-2, -6, 1), ramp(2, 6, 3)],
  spawns: [
    { x: 2, z: 24, yaw: 0 }, { x: -2, z: -24, yaw: Math.PI },
    { x: 24, z: 14, yaw: Math.PI / 2 }, { x: -24, z: -14, yaw: -Math.PI / 2 },
    { x: -22, z: 22, yaw: -Math.PI / 4 }, { x: 22, z: -22, yaw: Math.PI * 0.75 },
    { x: 22, z: 22, yaw: Math.PI / 4 }, { x: -22, z: -22, yaw: -Math.PI * 0.75 },
  ],
};
