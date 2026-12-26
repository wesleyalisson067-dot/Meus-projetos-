// Abre uma página do jogo num navegador sem tela, roda comandos e tira fotos.
// uso: node ferramentas/foto.mjs <pagina relativa a feralume/> <saida.png> [--js "código async"] [--w 900 --h 600] [--espera "expr"] [--t 60000] [--celular]
// Cada --js roda em ordem; cada um seguido de foto: saida.png, saida_1.png, ... No máximo 3 navegadores ao mesmo tempo na máquina (trava em /tmp).
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire('/opt/')(process.env.PW || 'playwright');
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv.slice(2), js = [], o = { w: 900, h: 600, t: 90000, espera: 'window.pronto' }, p = [];
for (let i = 0; i < A.length; i++) { if (A[i] === '--js') js.push(A[++i]); else if (A[i] === '--celular') o.cel = 1; else if (A[i].startsWith('--')) o[A[i].slice(2)] = A[++i]; else p.push(A[i]); }
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e || !f.startsWith(R)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); });
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const L = '/tmp/feralume_vagas'; fs.mkdirSync(L, { recursive: true }); let vaga; const t0 = Date.now();
for (; !vaga;) { for (let i = 0; i < 3 && !vaga; i++) { const f = `${L}/${i}`; try { fs.writeFileSync(f, '' + process.pid, { flag: 'wx' }); vaga = f; } catch { try { process.kill(+fs.readFileSync(f, 'utf8'), 0); } catch (e) { if (e.code === 'ESRCH') try { fs.unlinkSync(f); } catch { } } } } if (!vaga) await new Promise(k => setTimeout(k, 400)); }
const solta = () => { try { fs.unlinkSync(vaga); } catch { } }; process.on('exit', solta); process.on('SIGTERM', () => process.exit(1)); process.on('SIGINT', () => process.exit(1));
const t1 = Date.now(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let rc = 0;
try {
  const c = await b.newContext(o.cel ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: +o.w, height: +o.h } }), g = await c.newPage(); g.setDefaultTimeout(+o.t);
  g.on('console', m => { if (!/GPU stall|ReadPixels/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); g.on('pageerror', e => { rc = 2; console.log('ERRO', (e.stack || e + '').slice(0, 900)); }); g.on('requestfailed', r => console.log('FALHOU', r.url())); g.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()); });
  await g.goto(`http://127.0.0.1:${srv.address().port}/${p[0]}`); await g.waitForFunction(o.espera); const s = p[1] || '/tmp/foto.png'; if (!js.length) js.push('');
  for (let i = 0; i < js.length; i++) { if (js[i]) { const r = await g.evaluate(`(async()=>{${js[i]}})()`); if (r !== undefined) console.log('=>', JSON.stringify(r)); } await g.screenshot({ path: i ? s.replace(/(\.\w+)$/, `_${i}$1`) : s, timeout: +o.t }); }
} catch (e) { rc = 1; console.log('FALHA', (e + '').slice(0, 900)); } finally { await b.close(); srv.close(); solta(); }
console.log(`fila ${((t1 - t0) / 1e3).toFixed(1)}s, teste ${((Date.now() - t1) / 1e3).toFixed(1)}s`); process.exit(rc);
