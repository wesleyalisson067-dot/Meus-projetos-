// Abre index.html?direto&foto e fotografa o jogo de verdade. uso: node ferramentas/foto_jogo.mjs pasta
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/tmp/claude-0/s/637253342454/scratchpad/node/node_modules/playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const p = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const g = await b.newPage({ viewport: { width: 960, height: 540 } });
const erros = []; g.on('pageerror', e => { erros.push(e.message); console.log('ERRO', e.message); b.close().then(() => process.exit(1)); }); g.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
await g.goto(`http://127.0.0.1:${srv.address().port}/index.html?direto&foto&q=media`);
const saida = process.argv[2] || '/tmp';
const t0 = Date.now(), timer = setInterval(async () => { const s = await g.evaluate(() => document.querySelector('#ui')?.innerText.replace(/\s+/g, ' ').slice(0, 120)).catch(() => 'ocupado'); console.log(((Date.now() - t0) / 1000 | 0) + 's', s, erros.filter(e => !/404|lugar /.test(e)).slice(0, 3).join(' / ')); }, 30000);
try { await g.waitForFunction('window.J?.jogando', null, { timeout: 420000 }); clearInterval(timer); await g.waitForTimeout(8000); await g.screenshot({ path: saida + '/jogo1.png', timeout: 120000 });
  for (const [i, js] of process.argv.slice(3).entries()) { console.log(await g.evaluate(js)); await g.waitForTimeout(6000); await g.screenshot({ path: saida + '/jogo' + (i + 2) + '.png', timeout: 120000 }); }
  console.log(await g.evaluate(() => JSON.stringify({ pos: J.jogador.pos, est: J.jogador.estado, guardas: J.inimigos.length, tri: J.renderer.info.render.triangles })));
} catch (e) { console.log('FALHA', e.message.split('\n')[0]); await g.screenshot({ path: saida + '/jogo1.png', timeout: 60000 }).catch(() => {}); }
console.log(erros.slice(0, 15).join('\n')); await b.close(); srv.close();
