// Abre o jogo pelo menu, vai até o criador e fotografa cada passo. uso: node ferramentas/foto_criador.mjs pasta
import fs from 'node:fs';
let s = fs.readFileSync(new URL('./foto_jogo.mjs', import.meta.url), 'utf8').split("const saida = process.argv[2]")[0].replace('index.html?direto&foto&q=media', 'index.html?foto&q=media').replace('width: 960, height: 540', "width: 844, height: 390");
s += `const saida = process.argv[2] || '/tmp'; const foto = async n => { await g.waitForTimeout(9000); await g.screenshot({ path: saida + '/' + n + '.png', timeout: 120000 }); };
const clica = async t => { await g.getByText(t, { exact: false }).first().click({ timeout: 90000 }); };
try { await g.getByText('Novo jogo').waitFor({ timeout: 200000 }); await foto('menu'); await clica('Novo jogo'); await foto('criador1'); await clica('Minotauro'); await foto('criador2'); await clica('Cabelo'); await foto('criador3'); }
catch (e) { console.log('FALHA', e.message.split('\\n')[0]); await foto('falha').catch(() => {}); }
console.log(erros.filter(e => !/404|lugar /.test(e)).slice(0, 8).join('\\n')); await b.close(); srv.close();
`;
const tmp = new URL('./_criador_tmp.mjs', import.meta.url); fs.writeFileSync(tmp, s); try { await import(tmp); } finally { fs.rmSync(tmp); }
