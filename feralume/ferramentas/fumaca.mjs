// Teste de ponta: jogo novo pelo menu, salva, recarrega e continua. uso: node ferramentas/fumaca.mjs pasta
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { fs.readFile(path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 844, height: 390 } });
const erros = []; g.on('pageerror', e => erros.push(e.message)); g.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) erros.push(m.text().slice(0, 200)); });
const url = `http://127.0.0.1:${srv.address().port}/index.html?foto&q=baixa`, saida = process.argv[2] || '/tmp', jogando = () => g.waitForFunction('window.J?.jogando', null, { timeout: 200000 });
const estado = () => g.evaluate(() => JSON.stringify({ pos: [J.jogador.pos.x, J.jogador.pos.y, J.jogador.pos.z].map(v => +v.toFixed(1)), arma: J.jogador.arma, dano: !!J.jogador.calcular, obj: J.regras.missoes.objetivoAtual()?.texto, salvo: Object.keys(localStorage) }));
try {
  await g.goto(url.replace('foto&', 'foto&direto&')); await jogando(); console.log('novo', await estado());
  await g.evaluate(() => { J.jogador.teleportar(J.jogador.pos.x + 1, J.jogador.pos.y, J.jogador.pos.z - 1.5, 0); }); await g.waitForTimeout(3000);
  console.log('salvou', await g.evaluate(() => { localStorage.setItem('feralume_cfg', JSON.stringify({ povo: 'humano', roupa: 'prisioneiro' })); return J.salvar(); }), await estado());
  await g.goto(url); await g.getByText('Continuar').first().click({ timeout: 120000 }); await jogando(); await g.waitForTimeout(4000); console.log('continuou', await estado());
  await g.screenshot({ path: saida + '/continuou.png', timeout: 90000 });
} catch (e) { console.log('FALHA', e.message.split('\n')[0]); await g.screenshot({ path: saida + '/falha.png', timeout: 60000 }).catch(() => {}); }
console.log([...new Set(erros)].slice(0, 10).join('\n') || 'sem erros'); await b.close(); srv.close();
