// Transportes online. Todos entregam o mesmo "link" ({ send, onmessage, onclose, close }).
//  - WebSocket: salas num servidor Node dedicado (server/index.js), que é a autoridade.
//  - P2P: WebRTC via PeerJS, para hospedagem estática; quem cria a sala é a autoridade.
import { HostSession, linkPair } from '../shared/session.js';
import { TICK } from '../shared/config.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeCode = (n = 5) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => ALPHABET[v % 32]).join('');
const params = new URLSearchParams(location.search);

export function wsUrl(base) {
  if (!base) return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${location.pathname.replace(/[^/]*$/, '')}ws`;
  const u = new URL(/^[a-z]+:\/\//i.test(base) ? base : `wss://${base}`);
  u.protocol = u.protocol === 'http:' || u.protocol === 'ws:' ? 'ws:' : 'wss:';
  if (u.pathname === '/') u.pathname = '/ws';
  return u.href;
}

/** Descobre se existe servidor dedicado; senão, usa P2P. */
export async function detect(server) {
  const custom = params.get('server') || server;
  if (custom) return { kind: 'ws', url: wsUrl(custom) };
  if (!location.protocol.startsWith('http') || params.has('p2p')) return { kind: 'p2p' };
  try {
    const r = await fetch('./api/status', { signal: AbortSignal.timeout(2500), cache: 'no-store' });
    if (r.ok && (await r.json()).game === 'cobogo') return { kind: 'ws', url: wsUrl() };
  } catch { /* hospedagem estática */ }
  return { kind: 'p2p' };
}

export class NetError extends Error {}

// ---------- WebSocket ----------

function openWs(url, first) {
  return new Promise((ok, fail) => {
    let ws, done = false;
    const stop = (m) => { if (!done) { done = true; fail(new NetError(m)); try { ws?.close(); } catch { /* já fechado */ } } };
    try { ws = new WebSocket(url); } catch { stop('Endereço de servidor inválido.'); return; }
    const timer = setTimeout(() => stop('O servidor não respondeu.'), 8000);
    const link = { onmessage: null, onclose: null, send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: () => ws.close() };
    ws.onopen = () => link.send(first);
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (!done) {
        if (m.t === 'err') { clearTimeout(timer); stop(m.m); } else if (m.t === 'room') { clearTimeout(timer); done = true; ok({ link, code: m.code, quick: m.quick }); }
        return;
      }
      link.onmessage?.(m);
    };
    ws.onclose = () => { clearTimeout(timer); if (done) link.onclose?.(); else stop('Não foi possível conectar ao servidor.'); };
  });
}

// ---------- P2P ----------

/** Relógio de 60 Hz que continua rodando com a aba em segundo plano. */
function steadyClock(tick) {
  let last = performance.now(), acc = 0, worker = null, timer = 0;
  const pump = () => {
    const now = performance.now();
    acc = Math.min(acc + (now - last) / 1000, 0.5); last = now;
    while (acc >= 1 / TICK) { acc -= 1 / TICK; tick(); }
  };
  try {
    worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),8)'], { type: 'text/javascript' })));
    worker.onmessage = pump;
  } catch { timer = setInterval(pump, 8); }
  return () => { worker?.terminate(); clearInterval(timer); };
}

let peerLib = null;
const loadPeer = () => (peerLib ??= new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = new URL('../../vendor/peerjs.min.js', import.meta.url).href;
  s.onload = () => ok(window.Peer); s.onerror = () => { peerLib = null; fail(new NetError('Falha ao carregar o módulo de conexão.')); };
  document.head.append(s);
}));
const PREFIX = 'cobogo-v1-';
function peerOptions() { // ?peer=host:porta usa outro serviço de sinalização
  const p = params.get('peer');
  if (!p) return {};
  const [host, port] = p.split(':');
  return { host, port: +port || 443, path: '/', secure: !port || port === '443' };
}
const PEER_ERRORS = {
  'peer-unavailable': 'Sala não encontrada. Confira o código.', 'unavailable-id': 'Código em uso, tente de novo.',
  'browser-incompatible': 'Este navegador não suporta conexão direta.',
};
const peerMsg = (e) => PEER_ERRORS[e?.type] || 'Não foi possível conectar. Verifique a internet ou use um servidor.';

function peerLink(conn) {
  const link = { onmessage: null, onclose: null, send: (m) => { if (conn.open) conn.send(m); }, close: () => conn.close() };
  let closed = false;
  // Fechar o navegador à força não avisa o outro lado: um pulso por segundo detecta a queda.
  let heard = performance.now();
  const pulse = setInterval(() => { link.send({ t: 'hb' }); if (performance.now() - heard > 7000 && conn.open) { bye(); conn.close(); } }, 1000);
  const bye = () => { if (!closed) { closed = true; clearInterval(pulse); link.onclose?.(); } };
  conn.on('data', (m) => { heard = performance.now(); if (m?.t !== 'hb') link.onmessage?.(m); });
  conn.on('close', bye); conn.on('error', bye);
  conn.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') bye(); });
  addEventListener('pagehide', () => conn.close());
  return link;
}

async function hostP2p(name) {
  const Peer = await loadPeer(), code = makeCode(), peer = new Peer(PREFIX + code, peerOptions());
  await new Promise((ok, fail) => {
    const t = setTimeout(() => fail(new NetError('O serviço de salas não respondeu.')), 12000);
    peer.on('open', () => { clearTimeout(t); ok(); });
    peer.on('error', (e) => { clearTimeout(t); fail(new NetError(peerMsg(e))); });
  }).catch((e) => { peer.destroy(); throw e; });
  const session = new HostSession({ mode: 'duel', humans: 2 }), [mine, client] = linkPair();
  const stop = steadyClock(() => session.tick());
  session.join(mine, name);
  peer.on('connection', (conn) => {
    const link = peerLink(conn);
    link.onmessage = (m) => {
      if (m?.t !== 'hello') return;
      if (!session.join(link, m.name)) { link.send({ t: 'err', m: 'A sala já está cheia.' }); setTimeout(() => link.close(), 400); }
    };
  });
  const close = client.close;
  client.close = () => {
    for (const l of [...session.clients.keys()]) if (l !== mine) l.send({ t: 'left' });
    close(); setTimeout(() => { stop(); peer.destroy(); }, 250);
  };
  return { link: client, code, host: true };
}

async function joinP2p(code, name) {
  const Peer = await loadPeer(), peer = new Peer(peerOptions());
  return new Promise((ok, fail) => {
    let done = false;
    const stop = (m) => { if (!done) { done = true; clearTimeout(t); peer.destroy(); fail(new NetError(m)); } };
    const t = setTimeout(() => stop('Sem resposta do outro jogador. A rede pode bloquear conexão direta.'), 15000);
    peer.on('error', (e) => stop(peerMsg(e)));
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }), link = peerLink(conn), early = [];
      link.onclose = () => stop('A conexão foi encerrada.');
      link.onmessage = (m) => {
        if (!done && m.t === 'err') { stop(m.m); return; }
        early.push(m);
        if (done) return;
        done = true; clearTimeout(t);
        const close = link.close; link.onclose = null;
        link.close = () => { close(); setTimeout(() => peer.destroy(), 250); };
        ok({ link, code, early });
      };
      conn.on('open', () => link.send({ t: 'hello', name }));
    });
  });
}

export const online = {
  create: (net, name) => (net.kind === 'ws' ? openWs(net.url, { t: 'create', name }) : hostP2p(name)),
  join: (net, code, name) => (net.kind === 'ws' ? openWs(net.url, { t: 'join', code, name }) : joinP2p(code, name)),
  quick: (net, name) => openWs(net.url, { t: 'quick', name }),
};

/** Partida local: a sessão avança junto com o cliente, então pausar congela tudo. */
export function local(opts, name) {
  const session = new HostSession({ ...opts, humans: 1 }), [host, client] = linkPair();
  return { link: client, session, start: () => session.join(host, name) };
}
