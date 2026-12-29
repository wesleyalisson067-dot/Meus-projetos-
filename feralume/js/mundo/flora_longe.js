// Copas de longe para as árvores gigantes dos lugares (silhueta): massa irregular de folhagem em vez de um disco liso.
// Uso, dentro de um Obra no modo 'dados': copaLonge(O, x, y, z, raio, meiaAltura, cor). Sem THREE: roda também no obreiro.
const h = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export function copaLonge(O, x, y, z, r, a, c = [1, 1.05, .8]) {
  if (O.malha) return;
  O.sil('folha', () => {
    const b = O.b(), s = x * 1.7 + z * 2.3 + O.F.x * .31 + O.F.z * .17, cor = k => O._cs('folha', [c[0] * k, c[1] * k, c[2] * k]), P = (X, Y, Z, nx, ny, nz, k) => O._v(b, null, x, y, z, X, Y, Z, nx, ny, nz, 0, 0, cor(k), 0);
    // miolo escuro e caroçudo
    const M = 9, V = 5, id = []; for (let j = 0; j <= V; j++) for (let i = 0; i < M; i++) { const t = j / V * Math.PI, f = i / M * 6.2832, q = .62 + .22 * h(i + j * M, s), sn = Math.sin(t), X = Math.cos(f) * sn, Z = Math.sin(f) * sn, Y = -Math.cos(t); id.push(P(X * r * q, Y * a * q * 1.1, Z * r * q, X * .8, .3 + Y * .6, Z * .8, .42 + .3 * (Y + 1) / 2)); }
    for (let j = 0; j < V; j++) for (let i = 0; i < M; i++) { const n = (i + 1) % M, A = id[j * M + i], B = id[j * M + n], C = id[j * M + M + i], D = id[j * M + M + n]; b.t(A, C, B); b.t(B, C, D); }
    // tufos: leques pontudos espalhados pela casca, mais claros em cima
    const N = Math.round(Math.min(110, 26 + r * r * 1.5) * (O.q === 'baixa' ? .55 : 1)); for (let i = 0; i < N; i++) {
      const f = i * 2.39996 + h(i, s + 1), v = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - v * v), k = .68 + .34 * h(i, s + 2), n = [Math.cos(f) * q, v, Math.sin(f) * q], X = n[0] * r * k, Y = n[1] * a * k * 1.15, Z = n[2] * r * k, e = (.5 + .3 * Math.sqrt(r)) * (.7 + .7 * h(i, s + 3));
      const g = h(i, s + 4) * 6.28, u = [Math.cos(g), (h(i, s + 5) - .5) * .9, Math.sin(g)], w = [n[1] * u[2] - n[2] * u[1] + n[0] * .5, n[2] * u[0] - n[0] * u[2] - .25, n[0] * u[1] - n[1] * u[0] + n[2] * .5], L = (.72 + .62 * k * (.6 + .4 * v)) * (.8 + .4 * h(i, s + 6)), m = P(X, Y, Z, n[0] * .75, .35 + v * .6, n[2] * .75, L * .9); let ant, pri;
      for (let j = 0; j < 7; j++) { const t = j / 7 * 6.2832, R = e * (j % 2 ? .5 : 1) * (.75 + .5 * h(i * 7 + j, s + 7)), C = Math.cos(t) * R, D = Math.sin(t) * R, p = P(X + u[0] * C + w[0] * D, Y + u[1] * C + w[1] * D, Z + u[2] * C + w[2] * D, n[0] * .75, .35 + v * .6, n[2] * .75, L * 1.1); if (j) b.t(m, ant, p); else pri = p; ant = p; } b.t(m, ant, pri);
    }
  });
}
