// Obreiro: levanta a geometria de um lugar fora da linha principal.
import { levantar } from './lugar_lista.js';
self.onmessage = async e => { const { n, a } = e.data; try { const r = await levantar(a); const tr = r.tr; delete r.tr; self.postMessage({ n, r }, tr); } catch (x) { self.postMessage({ n, erro: String(x.stack || x) }); } };
