import assert from 'assert'; import { Fisica } from '../js/fisica.js';
const f = new Fisica({ altura: () => 0, solo: () => 'grama' }); f.caixa(0, 0, 5, 4, 3, 2, 0); f.rampa(10, 0, 0, 2, 2, 4, 0); f.caixa(20, 0, 0, 4, 2, 1, Math.PI / 4); f.cilindro(-5, 0, 0, .5, 6);
assert.equal(f.chao(0, 5, 10).y, 3); assert.equal(f.chao(0, 5, 0).y, 0); assert(Math.abs(f.chao(10, 0, 1).y - 1) < 1e-6);
const p = { x: 0, y: 0, z: 3.9 }; const h = f.empurrar(p); assert(Math.abs(p.z - 3.68) < 1e-6 && h[0].nz === -1);
let r = f.raio({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, 20); assert(Math.abs(r.dist - 4) < 1e-6 && r.nz === -1);
r = f.raio({ x: 0, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, 20); assert(r.terreno && Math.abs(r.dist - 5) < .01);
r = f.raio({ x: -10, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 20); assert(Math.abs(r.dist - 4.5) < 1e-6);
r = f.raio({ x: 20, y: 1, z: -5 }, { x: 0, y: 0, z: 1 }, 20); assert(r && Math.abs(r.dist - (5 - .5 * Math.SQRT2)) < 1e-3, JSON.stringify(r));
assert(!f.visao({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 10 })); assert(f.visao({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: 10 })); console.log('física ok');
