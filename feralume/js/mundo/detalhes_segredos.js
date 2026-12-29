// Pontos de interesse com razão de existir: cavernas com tesouro, acampamentos abandonados com um bilhete que
// aponta onde o dono enterrou as coisas, e Passagens dos Antigos (pares de arcos que levam um ao outro).
// Posições ancoradas e ids por região: não mexem nos ids dos baús antigos, então o jogo salvo continua valendo.
const REG = {
  campina: { caverna: [-520, -180], abandono: [420, 260], bilhete: 'Três noites ouvindo lobos. Se eu não voltar, o que juntei está enterrado' },
  floresta: { caverna: [-1380, 180], abandono: [-760, -120], bilhete: 'Os sátiros levaram a mula. Escondi as moedas na terra' },
  picos: { caverna: [-800, -1180], abandono: [-200, -1420], bilhete: 'A neve fechou a trilha. Deixei o peso para trás, enterrado' },
  brasas: { caverna: [960, -1060], abandono: [1440, -880], bilhete: 'O chão queima as botas. Volto pelo ouro quando esfriar; está' },
  deserto: { caverna: [1640, -80], abandono: [1120, 40], bilhete: 'Só resta um odre. Enterrei a carga da caravana' },
  pantano: { caverna: [-1340, 1320], abandono: [-640, 1440], bilhete: 'A febre não passa. Guardem isto para minha filha: está' },
  costa: { caverna: [1400, 1340], abandono: [180, 1560], bilhete: 'Os cobradores chegam de navio. A parte deles eu enterrei' },
};
const PASSAGENS = [['passo', [-340, -700], [760, -620], 'Passagem do Norte'], ['mar', [-260, 900], [900, 900], 'Passagem do Sul'], ['extremos', [-1500, 520], [1560, 620], 'Passagem dos Extremos']];
const rumo = (dx, dz) => ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'][Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) & 7];

// ponto livre e plano perto da âncora (espiral)
function achar(d, x0, z0, r, plano) {
  for (let i = 0; i < 600; i++) { const q = i * .7, a = i * 2.4, x = x0 + Math.cos(a) * q, z = z0 + Math.sin(a) * q; if (d._livre(x, z, r, 1.15) && d._plano(x, z, r * .8, plano)) return [x, z]; }
  return null;
}
function sitio(d, id, tipo, nome, p, r, ry) {
  const [x, z] = p, y = d.terreno.altura(x, z), S = { tipo, x, z, r, ry }; d.reservar(x, z, r);
  d.pois.push({ id, tipo, nome, x, y, z, r, regiao: d.terreno.bioma?.(x, z) }); return S;
}
const bau = (d, S, id, lx, lz, ry, tabela) => { const p = d._em(S, 'bau', lx, lz, ry, { e: 1.25 }); if (p) d.baus.push({ id, ...p, ry: S.ry + ry, sitio: S.tipo, tabela }); };

export function segredos(d) {
  d.bilhetes = []; d.tesouros = []; d.passagens = [];
  Object.entries(REG).forEach(([reg, R], k) => {
    // caverna: três paredões e um teto de rocha; a boca olha para +z local
    let p = achar(d, ...R.caverna, 11, 2.5);
    if (p) {
      const S = sitio(d, 'caverna_' + reg, 'caverna', 'Caverna', p, 12, k * 2.1), h = d.terreno.altura(...p);
      d._em(S, 'penhasco', -4.4, -.5, Math.PI / 2, { y: h - 1, e: 1.05 });
      d._em(S, 'penhasco', 4.4, -.5, -Math.PI / 2, { y: h - 1, e: 1.05 });
      d._em(S, 'penhasco', 0, -4.8, 0, { y: h - 1, e: 1.25 });
      d._em(S, 'penhasco', 0, -1.4, Math.PI, { y: h + 3, ex: 1.45, ey: .55, ez: 1.7 });
      for (const [a, b, e] of [[-4.6, 3, 2.2], [4.8, 2.6, 2.6], [-5.6, 4.6, 1.2], [6, 4.4, 1]]) d._em(S, 'rocha_e', a, b, a, { e, afunda: .3 * e });
      d._em(S, 'cristal_lume', -1.6, -2.4, 1, { e: 1.1, afunda: .05 }); d._em(S, 'cristal_lume', 1.9, -1.2, 4, { e: .7, afunda: .05 });
      d._em(S, 'cranio', .9, 2.8, 2, { e: .8, afunda: .08 }); d._em(S, 'cranio', -1.3, 1.4, 5, { e: .6, afunda: .08 });
      bau(d, S, 'seg_caverna_' + reg, 0, -2.3, 0, 'bau_raro');
    }
    // acampamento abandonado + tesouro que o bilhete indica
    p = achar(d, ...R.abandono, 8, 1.8); if (!p) return;
    const S = sitio(d, 'abandono_' + reg, 'abandono', 'Acampamento abandonado', p, 9, k * 1.3 + .5);
    d._em(S, 'barraca', -3, -1, 1.9, { afunda: .15, rz: .1, cor: [.55, .47, .36] }); d._em(S, 'toldo', 2.2, -3.4, .5, { afunda: .5, rz: -.1 });
    d._em(S, 'fogueira', 0, 0, 0, { e: 1.1, afunda: .12, cor: [.35, .33, .32] }); // fria: ninguém volta há muito
    d._em(S, 'banco_tronco', 1.8, .4, 1.9); d._em(S, 'barril', 3, -1, 1, { rz: 1.5, y: d.terreno.altura(S.x, S.z) + .25 }); d._em(S, 'caixote', 2.6, 1.8, 2, { rx: .5 });
    d._em(S, 'vaso', 1.1, -1.4, 0, { e: 1.5, rz: 1.5 }); d._em(S, 'cesto', -1.4, 1.9, 1, { e: 1.5 }); d._em(S, 'cranio', -2.2, 2.6, 3, { e: .55, afunda: .06 }); d._em(S, 'estandarte', 4, 2.4, .6, { rz: .45 });
    // o que sobrou da fuga: carroça tombada, segunda barraca caída, lenha espalhada, machado largado e mato tomando conta
    d._em(S, 'carroca_quebrada', -4.6, 3.6, 2.3, { afunda: .12 }); d._em(S, 'barraca', 3.4, 4.4, 3.7, { afunda: .75, rz: -.42, cor: [.42, .36, .28] });
    d._em(S, 'lenha', -1.9, -.4, .4, { afunda: .08 }); d._em(S, 'lenha', 1.2, 2.9, 2.2, { afunda: .12 }); d._em(S, 'toco', -2.6, -3.6, 1, { e: .75 });
    d._em(S, 'machado', -2.6, -3.6, 1, { y: d.terreno.altura(S.x, S.z) + .45, rz: 2.5, e: 1.1, semColisor: true });
    for (const [lx, lz, g, e] of [[-.9, -3, 1.4, 1.1], [4.4, .6, 4, .9], [-4.2, .8, 2.6, 1]]) d._em(S, 'caixote', lx, lz, g, { e, rz: g * .4, afunda: .2, cor: [.6, .55, .48] });
    for (const [lx, lz, g] of [[-3.6, -2.4, 0], [2.4, -4.6, 2], [-5, -.6, 4], [1, 4.8, 1]]) d._em(S, 'raizes', lx, lz, g, { e: .7, afunda: .12 });
    for (let i = 0; i < 7; i++) d._em(S, 'escombros', Math.cos(i * 2.3) * (2.2 + i * .35), Math.sin(i * 2.3) * (2.2 + i * .35), i, { e: .45, afunda: .12 });
    const a = k * 2.4 + 1, t = achar(d, p[0] + Math.cos(a) * 75, p[1] + Math.sin(a) * 75, 3, 1.2); if (!t) return;
    const T = sitio(d, 'tesouro_' + reg, 'tesouro', 'Marca de pedras', t, 4, k);
    for (let i = 0; i < 6; i++) d._em(T, 'rocha_d', Math.cos(i * 1.047) * 1.6, Math.sin(i * 1.047) * 1.6, i, { e: .42, afunda: .05 });
    d._em(T, 'monolito', 0, -2.3, 0, { e: .42, afunda: .15, rz: .1 });
    d.tesouros.push({ id: 'seg_tesouro_' + reg, x: t[0], y: d.terreno.altura(...t), z: t[1] });
    const dx = t[0] - p[0], dz = t[1] - p[1], passos = Math.round(Math.hypot(dx, dz) / .75 / 10) * 10;
    d.bilhetes.push({ id: 'bilhete_' + reg, x: S.x, y: d.terreno.altura(S.x, S.z), z: S.z, texto: `“${R.bilhete} a ${passos} passos ao ${rumo(dx, dz)}, num círculo de pedras.”`, alvo: { x: t[0], z: t[1] } });
  });
  for (const [id, A, B, nome] of PASSAGENS) {
    const a = achar(d, ...A, 8, 2), b = achar(d, ...B, 8, 2); if (!a || !b) continue;
    const pontas = [a, b].map((p, i) => {
      const S = sitio(d, `passagem_${id}_${i}`, 'passagem', nome, p, 8, i * Math.PI);
      d._em(S, 'arco', 0, 0, 0, { e: 1.35, afunda: .2 });
      for (const s of [-1, 1]) { d._em(S, 'monolito', s * 4.6, 1.6, 0, { e: 1.1, afunda: .3 }); d._em(S, 'cristal_lume', s * 3.4, .4, s, { e: 1.2, afunda: .05 }); d._em(S, 'obelisco', s * 6, -3, 0, { e: .55, afunda: .1 }); }
      return S;
    });
    pontas.forEach((S, i) => { const o = pontas[1 - i]; d.passagens.push({ x: S.x, y: d.terreno.altura(S.x, S.z), z: S.z, nome, destino: { x: o.x + Math.sin(o.ry) * 3.5, z: o.z + Math.cos(o.ry) * 3.5, ry: o.ry } }); });
  }
}

// interações no jogo: usa o mesmo caminho dos baús (J.interacoes + historia.interagir)
export function ligarSegredos(d, J, regras) {
  const e = () => regras.e, perto = (L, r) => { const p = J.jogador.pos; return J.jogador.vivo ? L.find(o => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < r * r && Math.abs(o.y - p.y) < 2.5) : null; };
  const acao = () => {
    const t = perto(d.tesouros, 1.8); if (t && !e().baus.includes(t.id)) return { em: t, texto: 'Cavar', fazer: () => regras.abrirBau(t.id, 'bau_raro', e().nivel) };
    const b = perto(d.bilhetes, 3); if (b) return { em: b, texto: 'Ler o bilhete', fazer: () => { J.ui.legenda?.('Bilhete', b.texto, 9); J.ui.revelar?.(b.alvo.x, b.alvo.z, 30); } };
    const s = perto(d.passagens, 2.4); if (s) return { em: s, texto: 'Atravessar: ' + s.nome, fazer: () => {
      const o = s.destino, vai = () => J.jogador.teleportar(o.x, d.terreno.altura(o.x, o.z), o.z, o.ry);
      if (J.ui.transicao) J.ui.transicao(async () => vai()); else vai();
    } };
    return null;
  };
  J.interacoes.push(() => { const a = acao(); return a && { texto: a.texto, nome: '', x: a.em.x, y: a.em.y, z: a.em.z }; });
  const H = J.historia, antes = H.interagir;
  H.interagir = () => { if (antes()) return true; const a = acao(); if (!a) return false; a.fazer(); return true; };
}
