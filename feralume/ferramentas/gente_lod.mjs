// Índices simplificados que compartilham os vértices do corpo + dentes/língua leves.
// uso: node gente_lod.mjs <raiz> <tmp> <pasta node_modules>
import fs from 'fs'; import zlib from 'zlib'; import { pathToFileURL } from 'url';
const [, , R, T, NM] = process.argv, { MeshoptSimplifier: S } = await import(pathToFileURL(NM + '/meshoptimizer/index.js').href); await S.ready;
const I = JSON.parse(fs.readFileSync(T + '/lod_in.json')), P = new Float32Array(I.P), uv = I.uv, tri = new Uint32Array(I.tri), n = P.length / 3;
// separação: cabeça (rosto+couro+boca+órbitas) e corpo
const cab = new Uint8Array(n); for (let i = 0; i < n; i++) { const u = uv[i * 2], v = uv[i * 2 + 1]; cab[i] = (u > .64 && v > .1486 && v < .83 && P[i * 3 + 1] > .6) ? 1 : (u > .755 && v < .14 && P[i * 3 + 1] > .6) ? 2 : (u < .152 && v > .545 && v < .635 && P[i * 3 + 1] > .7) ? 3 : 0; }
const parte = c => { const o = []; for (let i = 0; i < tri.length; i += 3) if (!!cab[tri[i]] === c) o.push(tri[i], tri[i + 1], tri[i + 2]); return new Uint32Array(o); };
const A = new Float32Array(n * 5); for (let i = 0; i < n; i++) { A[i * 5] = I.N[i * 3]; A[i * 5 + 1] = I.N[i * 3 + 1]; A[i * 5 + 2] = I.N[i * 3 + 2]; A[i * 5 + 3] = uv[i * 2]; A[i * 5 + 4] = uv[i * 2 + 1]; }
const trava = new Uint8Array(n); // borda do pescoço idêntica nos dois lados
{ const m = new Map(); for (let i = 0; i < n; i++) { const k = I.rv[i], c = !!cab[i] ? 2 : 1; m.set(k, (m.get(k) || 0) | c); } for (let i = 0; i < n; i++) if (m.get(I.rv[i]) === 3) trava[i] = 1; }
const rosto = I.rv.map((_, i) => cab[i] === 1 && P[i * 3 + 2] > .09 && Math.abs(P[i * 3]) < .06);
const simp = (ix, alvo, erro, w) => { const [r, e] = S.simplifyWithAttributes(ix, P, 3, A, 5, w, trava, alvo * 3, erro, ['LockBorder'].slice(0, 0)); console.log('tris', ix.length / 3, '->', r.length / 3, 'erro', e.toFixed(4)); return new Uint16Array(r); };
const C = parte(true), B = parte(false), w = [.35, .35, .35, .2, .2], out = { 'cab0': new Uint16Array(C), 'cab1': simp(C, 2600, .05, w), 'cab2': simp(C, 620, .3, w), 'cor0': simp(B, 10500, .02, w), 'cor1': simp(B, 4000, .1, w), 'cor2': simp(B, 1150, .5, w), parte: cab };
const pack = (h, bs, f) => { let hb = Buffer.from(JSON.stringify(h)); hb = Buffer.concat([hb, Buffer.alloc((4 - hb.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(hb.length); fs.writeFileSync(f, zlib.gzipSync(Buffer.concat([l, hb, bs]), { level: 9 })); console.log(f, fs.statSync(f).size >> 10, 'kb'); };
const junta = o => { const b = {}, ps = []; let k = 0; for (const n in o) { const a = Buffer.from(o[n].buffer, o[n].byteOffset, o[n].byteLength); b[n] = [k, o[n].length, o[n].constructor.name.replace('Array', '').toLowerCase()]; ps.push(a); k += a.length; const f = (4 - k % 4) % 4; ps.push(Buffer.alloc(f)); k += f; } return [b, Buffer.concat(ps)]; };
{ const [b, d] = junta(out); pack({ blocos: b }, d, R + '/assets/corpo/lod.bin.gz'); }
{ const e = JSON.parse(fs.readFileSync(T + '/extra.json')); pack({ blocos: e.blocos, expr: e.expr }, fs.readFileSync(T + '/extra.raw'), R + '/assets/corpo/extra.bin.gz'); }
// dentes e língua: simplifica a peça
for (const [src, dst, alvo] of [['teeth_base', 'dentes', 1500], ['tongue01', 'lingua', 220]]) {
  const z = zlib.gunzipSync(fs.readFileSync(T + '/' + src + '.peca.gz')), hl = z.readUInt32LE(0), h = JSON.parse(z.subarray(4, 4 + hl)), TA = { uint16: Uint16Array, float32: Float32Array }, g = k => { const [a, c, t] = h.blocos[k], s = 4 + hl + a; return new TA[t](z.buffer.slice(z.byteOffset + s, z.byteOffset + s + c * TA[t].BYTES_PER_ELEMENT)); };
  const rv = g('rv'), u = g('uv'), t = new Uint32Array(g('tri')), Q = new Float32Array(JSON.parse(fs.readFileSync(T + '/' + src + '.pos.json'))), p = new Float32Array(rv.length * 3); rv.forEach((v, i) => { for (let k = 0; k < 3; k++) p[i * 3 + k] = Q[v * 3 + k]; });
  const [r, e] = S.simplify(t, p, 3, alvo * 3, .08), usa = [...new Set(r)].sort((a, b) => a - b), mp = new Map(usa.map((v, i) => [v, i])), vs = [...new Set(usa.map(i => rv[i]))], vm = new Map(vs.map((v, i) => [v, i])), pega = (a, k, C) => new C(vs.flatMap(v => [...a.subarray(v * k, v * k + k)]));
  const o = { ref: pega(g('ref'), 3, Uint16Array), w: pega(g('w'), 3, Float32Array), off: pega(g('off'), 3, Float32Array), rv: new Uint16Array(usa.map(i => vm.get(rv[i]))), uv: new Float32Array(usa.flatMap(i => [u[i * 2], u[i * 2 + 1]])), tri: new Uint16Array([...r].map(i => mp.get(i))), esconde: new Uint16Array(0) }, [b, d] = junta(o);
  fs.mkdirSync(R + '/assets/pecas/rosto', { recursive: true }); pack({ nv: vs.length, escala: h.escala, blocos: b }, d, `${R}/assets/pecas/rosto/${dst}.peca.gz`); console.log(dst, t.length / 3, '->', r.length / 3, e);
}
