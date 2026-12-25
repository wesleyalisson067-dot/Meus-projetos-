// Servidor dedicado: entrega os arquivos do jogo e hospeda salas 1v1 autoritativas.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { HostSession } from '../src/shared/session.js';
import { TICK } from '../src/shared/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = /^\/(index\.html|(css|src|vendor)\/[\w./-]+)$/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const MAX_ROOMS = +process.env.MAX_ROOMS || 300, MAX_RATE = 240, WAIT_LIMIT = 15 * 60e3;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createServer() {
  const rooms = new Map(); // código -> { session, quick, born }

  const server = http.createServer(async (req, res) => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); res.end(body); };
    let p;
    try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(400, 'Pedido inválido'); }
    if (p === '/api/status') return send(200, JSON.stringify({ game: 'cobogo', rooms: rooms.size }), TYPES['.js'].replace('text/javascript', 'application/json'));
    if (p === '/') p = '/index.html';
    if (!PUBLIC.test(p) || p.includes('..')) return send(404, 'Não encontrado');
    const file = path.join(ROOT, p);
    try {
      const s = await stat(file);
      if (!s.isFile()) return send(404, 'Não encontrado');
      const tag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`, head = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', etag: tag, 'cache-control': 'no-cache' };
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
      res.writeHead(200, { ...head, 'content-length': s.size });
      if (req.method === 'HEAD') return res.end();
      return createReadStream(file).pipe(res);
    } catch { return send(404, 'Não encontrado'); }
  });

  const newCode = () => { let c; do c = Array.from({ length: 5 }, () => ALPHABET[randomInt(32)]).join(''); while (rooms.has(c)); return c; };

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });
  wss.on('connection', (ws) => {
    ws.alive = true;
    let room = null, count = 0, since = Date.now();
    const link = {
      onmessage: null, onclose: null,
      // Descarta quadros antigos se o cliente não acompanha, em vez de acumular memória
      send: (m) => { if (ws.readyState === 1 && !(m.t === 's' && ws.bufferedAmount > 65536)) ws.send(JSON.stringify(m)); },
      close: () => ws.close(),
    };
    const err = (m) => link.send({ t: 'err', m });
    const enter = (code, name, quick) => {
      room = code;
      link.send({ t: 'room', code, quick });
      rooms.get(code).session.join(link, name);
    };
    const open = (name, quick) => {
      if (rooms.size >= MAX_ROOMS) return err('Servidor cheio. Tente em instantes.');
      const code = newCode(), session = new HostSession({ mode: 'duel', humans: 2 });
      session.onEmpty = () => rooms.delete(code);
      rooms.set(code, { session, quick, born: Date.now() });
      return enter(code, name, quick);
    };
    ws.on('message', (data, binary) => {
      const now = Date.now();
      if (now - since > 1000) { since = now; count = 0; }
      if (++count > MAX_RATE) { ws.close(1008, 'excesso de mensagens'); return; }
      if (binary) return;
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (room) { link.onmessage?.(m); return; }
      if (m.t === 'create') open(m.name, false);
      else if (m.t === 'join') {
        const code = String(m.code ?? '').toUpperCase(), r = rooms.get(code);
        if (!r) err('Sala não encontrada. Confira o código.');
        else if (r.session.full || r.session.match) err('A sala já está cheia.');
        else enter(code, m.name, false);
      } else if (m.t === 'quick') {
        const free = [...rooms].find(([, r]) => r.quick && !r.session.full && !r.session.match);
        if (free) enter(free[0], m.name, true); else open(m.name, true);
      }
    });
    ws.on('pong', () => { ws.alive = true; });
    ws.on('close', () => link.onclose?.());
    ws.on('error', () => ws.terminate());
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
    for (const [, r] of rooms) if (!r.session.match && Date.now() - r.born > WAIT_LIMIT) for (const l of [...r.session.clients.keys()]) l.close();
  }, 10000);

  let last = performance.now(), acc = 0;
  const loop = setInterval(() => {
    const now = performance.now();
    acc = Math.min(acc + (now - last) / 1000, 0.25); last = now;
    while (acc >= 1 / TICK) {
      acc -= 1 / TICK;
      for (const [code, r] of rooms) {
        try { r.session.tick(); } catch (e) { // uma sala com defeito não derruba as demais
          console.error(`sala ${code}:`, e); for (const l of [...r.session.clients.keys()]) l.close(); rooms.delete(code);
        }
      }
    }
  }, 5);
  server.on('close', () => { clearInterval(beat); clearInterval(loop); for (const ws of wss.clients) ws.terminate(); });
  return { server, rooms };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +process.env.PORT || 8080;
  createServer().server.listen(port, () => console.log(`COBOGÓ no ar: http://localhost:${port}`));
}
