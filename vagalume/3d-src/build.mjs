// Gera ../3d.html, um arquivo único com o Three.js (licença MIT) embutido.
import {build} from 'esbuild';import fs from 'node:fs';
// MEDIR=1 junta a medição de desempenho (só para o aplicativo de teste); SAIDA muda o arquivo gerado
const medir=!!process.env.MEDIR,saida=process.env.SAIDA||'../3d.html';
if(medir&&saida==='../3d.html')throw Error('com MEDIR=1, informe SAIDA para não sobrescrever o jogo publicado');
const r=await build({...(medir?{stdin:{contents:"import './main.js';import './medicao.js'",resolveDir:'.'}}:{entryPoints:['main.js']}),bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'inline',write:false,loader:{'.webp':'dataurl','.mp3':'dataurl'}});
// a versão é a data (UTC): o aplicativo só troca o jogo por um número maior
const versao=new Date().toISOString().replace(/\D/g,'').slice(0,12);
const js=r.outputFiles[0].text;
// fotos de materiais (ambientCG, licença CC0) dentro do próprio jogo, para a atualização automática levar tudo
const fotos=`<script type="application/json" id="fotos">${fs.readFileSync('tex/fotos.json','utf8')}</script>\n`;
fs.writeFileSync(saida,fs.readFileSync('modelo.html','utf8').replace('VERSAO',versao).replace('<!--JOGO-->',()=>`${fotos}<script>${js}</script>`));
console.log(saida,'versão',versao,Math.round(fs.statSync(saida).size/1024),'KB');
