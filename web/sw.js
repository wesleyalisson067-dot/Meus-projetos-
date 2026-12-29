/* Service worker do Wild's World: jogo offline sem prender o jogador em versão velha.
   Regra: com internet, o jogo e as imagens vêm SEMPRE da rede (o cache é só reserva).
   Músicas e fontes, que quase não mudam, saem do cache.
   Mude VERSAO quando trocar a lista abaixo ou substituir uma música com o mesmo nome. */
const VERSAO = 'v1';
const PREFIXO = 'wildsworn-';            // o domínio github.io é dividido com outros projetos
const CACHE = PREFIXO + VERSAO;
const ESPERA_MS = 4000;                  // rede lenta demais: usa a cópia salva

const ESSENCIAL = ['./', 'assets/atlas.png'];
const DESERTO = ['templo_fachada_ia', 'templo_interior_ia', 'adobe_domo', 'adobe_pequena', 'adobe_grande',
  'adobe_comprida', 'adobe_estreita', 'adobe_barraca', 'adobe_bancas', 'adobe_patio', 'adobe_cerca',
  'templo_parede', 'templo_cornija', 'cacto_alto', 'cacto_alto2', 'cacto_grupo', 'cacto_grupo2',
  'cacto_baixo', 'rocha_pequena', 'rocha_pequena2', 'rocha_camada', 'caverna_entrada'];
const HEROI = ['idle_01', 'idle_02', 'walk_01', 'run_01', 'jump_01', 'jump_02', 'jump_03',
  'attack_01', 'attack_02', 'attack_03', 'attack_04'];
const EXTRAS = ['manifest.webmanifest', 'logo_top.png', 'biomes.jpg', 'politica-de-privacidade.html',
  'icons/icone-192.png', 'icons/icone-512.png',
  ...DESERTO.map(n => 'assets/deserto/' + n + '.png'),
  ...HEROI.map(n => 'assets/heroi/' + n + '.png')];

const RAIZ = new URL('./', self.location).href;
// './', './index.html' e './?x' são a mesma página
function chave(url) {
  const u = new URL(url);
  u.search = ''; u.hash = '';
  return u.href === RAIZ + 'index.html' ? RAIZ : u.href;
}
const guardavel = r => r && r.status === 200 && !r.redirected;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const baixar = async p => {
      const url = new URL(p, RAIZ).href;
      const r = await fetch(url, { cache: 'reload' });
      if (!guardavel(r)) throw new Error('falhou: ' + p);
      await c.put(chave(url), r);
    };
    await Promise.all(ESSENCIAL.map(baixar));      // sem isto não instala
    await Promise.allSettled(EXTRAS.map(baixar));  // um arquivo a menos não trava nada
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith(PREFIXO) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();   // não recarrega a página: ninguém perde a partida
  })());
});

async function redePrimeiro(e) {
  const c = await caches.open(CACHE);
  const k = chave(e.request.url);
  const salvo = await c.match(k);
  const rede = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
    if (guardavel(r)) await c.put(k, r.clone()).catch(() => {});
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  if (!salvo) return rede;
  const prazo = new Promise(ok => setTimeout(() => ok(salvo.clone()), ESPERA_MS));
  return Promise.race([rede.then(r => (r.status >= 500 ? salvo.clone() : r), () => salvo.clone()), prazo]);
}

// Áudio pede pedaços (Range); o cache guarda o arquivo inteiro e recorta aqui.
async function musica(e) {
  const c = await caches.open(CACHE);
  const k = chave(e.request.url);
  const salvo = await c.match(k);
  if (!salvo) {
    e.waitUntil(fetch(k).then(r => guardavel(r) && c.put(k, r)).catch(() => {}));
    return fetch(e.request);
  }
  const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || '');
  if (!m) return salvo;
  const tudo = await salvo.arrayBuffer();
  const ini = +m[1], fim = Math.min(m[2] ? +m[2] : tudo.byteLength - 1, tudo.byteLength - 1);
  return new Response(tudo.slice(ini, fim + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${ini}-${fim}/${tudo.byteLength}`,
      'Content-Length': String(fim - ini + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

async function cachePrimeiro(e) {
  const c = await caches.open(CACHE);
  const salvo = await c.match(e.request.url);
  if (salvo) return salvo;
  const r = await fetch(e.request);
  if (r.ok || r.type === 'opaque') await c.put(e.request.url, r.clone()).catch(() => {});
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com')
    return e.respondWith(cachePrimeiro(e));
  if (!u.href.startsWith(RAIZ)) return;   // fora da pasta do jogo: não mexe
  e.respondWith(u.pathname.endsWith('.mp3') ? musica(e) : redePrimeiro(e));
});
