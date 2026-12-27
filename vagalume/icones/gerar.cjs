// Gera os PNGs do ícone: node icones/gerar.cjs (precisa do Playwright)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');(async()=>{
const svg=fs.readFileSync(path.join(__dirname,'icone.svg'),'utf8'),b=await chromium.launch(),p=await b.newPage();
const make=async(out,size,{hide='',scale=1,round=0}={})=>{await p.setViewportSize({width:size,height:size});
 await p.setContent(`<style>*{margin:0}body{background:transparent}svg{width:${size}px;height:${size}px;display:block;border-radius:${round}%}${hide?`#${hide}{display:none}`:''}#heroi{transform-origin:256px 268px;transform:scale(${scale})}</style>${svg}`);
 await p.screenshot({path:path.join(__dirname,out),omitBackground:true})};
await make('icone-512.png',512,{round:22});await make('icone-192.png',192,{round:22});await make('icone-mascara.png',512,{scale:.82});await make('icone-apple.png',180);
const m='../android/res/mipmap-xxxhdpi/';await make(m+'icone.png',192,{round:22});await make(m+'icone_frente.png',432,{hide:'fundo',scale:.68});await make(m+'icone_fundo.png',432,{hide:'heroi'});
await b.close()})()
