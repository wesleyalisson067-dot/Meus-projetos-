// Gera ../3d.html, um arquivo único com o Three.js (licença MIT) embutido.
import {build} from 'esbuild';import fs from 'node:fs';
const r=await build({entryPoints:['main.js'],bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'inline',write:false,loader:{'.webp':'dataurl','.mp3':'dataurl'}});
// a versão é a data (UTC): o aplicativo só troca o jogo por um número maior
const versao=new Date().toISOString().replace(/\D/g,'').slice(0,12);
const js=r.outputFiles[0].text;
// fotos de materiais (ambientCG, licença CC0) dentro do próprio jogo, para a atualização automática levar tudo
const fotos=`<script type="application/json" id="fotos">${fs.readFileSync('tex/fotos.json','utf8')}</script>\n`;
fs.writeFileSync('../3d.html',fs.readFileSync('modelo.html','utf8').replace('VERSAO',versao).replace('<!--JOGO-->',()=>`${fotos}<script>${js}</script>`));
console.log('3d.html versão',versao,Math.round(fs.statSync('../3d.html').size/1024),'KB');
