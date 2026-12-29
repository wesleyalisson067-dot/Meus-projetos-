// Luta real na masmorra: leva o jogador ao primeiro guarda, ataca várias vezes e fotografa. uso: node ferramentas/luta.mjs pasta
import fs from 'node:fs';
let s = fs.readFileSync(new URL('./fumaca.mjs', import.meta.url), 'utf8');
const a = s.indexOf('try {'), b = s.indexOf("console.log([...new Set(erros)]");
s = s.slice(0, a) + `try {
  await g.goto(url.replace('foto&', 'foto&direto&')); await jogando();
  await g.evaluate(() => { const e = J.inimigos.find(x => x.vivo); J.jogador.teleportar(e.pos.x, e.pos.y, e.pos.z + 1.4, Math.PI); J.jogador.vida = J.jogador.vidaMax = 999; });
  for (let i = 0; i < 6; i++) { await g.keyboard.down('KeyJ'); await g.waitForTimeout(250); await g.keyboard.up('KeyJ'); await g.waitForTimeout(1200); }
  await g.screenshot({ path: saida + '/luta.png', timeout: 90000 });
  console.log('luta', await g.evaluate(() => JSON.stringify({ guardas: J.inimigos.map(e => Math.round(e.vida)), vida: Math.round(J.jogador.vida), fx: !!J.fx })));
} catch (e) { console.log('FALHA', e.message.split('\\n')[0]); }
` + s.slice(b);
const tmp = new URL('./_luta_tmp.mjs', import.meta.url); fs.writeFileSync(tmp, s); try { await import(tmp); } finally { fs.rmSync(tmp); }
