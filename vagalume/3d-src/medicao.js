// Medição de desempenho na Cidade. Só entra no aplicativo de teste (MEDIR=1 no build); o jogo publicado não a carrega.
const v=window.vagalume,abriu=Math.round(performance.now()),SEG=window.MEDIR_SEG||60,RODADAS=['medio','alto','medio','alto'],NOME={medio:'Médio',alto:'Alto'};
// percurso fixo pelo meio das ruas (x ou z = 22 + 44k): baixo, subida, meia altura e vista do alto. A posição depende só do relógio.
export const PERCURSO=[[22,14,198],[22,14,-198],[22,60,-198],[242,60,-198],[242,36,-198],[242,36,66],[242,130,66],[-198,130,66],[-198,24,66],[-198,24,198]];
const trechos=PERCURSO.slice(1).map((b,i)=>{const a=PERCURSO[i];return{a,b,L:Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])}}),TOTAL=trechos.reduce((t,s)=>t+s.L,0);
function ponto(k){let d=Math.min(.9999,k)*TOTAL,i=0;while(d>trechos[i].L)d-=trechos[i++].L;const{a,b,L}=trechos[i],f=d/L,u=[0,1,2].map(e=>(b[e]-a[e])/L);return{p:[0,1,2].map(e=>a[e]+(b[e]-a[e])*f),u}}
let olhar=0;
function poe(k){const{p,u}=ponto(k),q=TOTAL/SEG,s=v.s;Object.assign(s,{x:p[0],y:p[1],z:p[2],vx:u[0]*q,vy:u[1]*q,vz:u[2]*q,ground:false,climb:null,wall:null,rope:null});if(Math.hypot(u[0],u[2])>.1)olhar=Math.atan2(-u[0],-u[2]);v.yaw=olhar;v.pitch=-.08;v.time=.3}
const quadro=()=>new Promise(r=>requestAnimationFrame(r));
const caixa=document.createElement('div');caixa.id='medir';caixa.hidden=true;caixa.style.cssText='position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:10px;box-sizing:border-box;font:14px sans-serif;color:#fff;overflow:auto';document.body.append(caixa);
const css=document.createElement('style');css.textContent='#medir button{color:#111;background:#ffd34d;border:0;border-radius:6px;font:bold 14px sans-serif;margin:0 4px;padding:4px 10px}';document.head.append(css);
const faixa=t=>`<div style="background:#000c;padding:6px 12px;border-radius:8px">${t}</div>`;
let parar=false;
async function rodada(g,n){const t0=performance.now(),diz=t=>{caixa.querySelector('span').textContent=`${n+1}/${RODADAS.length} · ${NOME[g]} · ${t}`};
  Object.assign(v.opt,{graf:g,qual:'alta',clima:'limpo',fps:'nao'});v.aplica();v.trocaBioma(0);v.jogar('passeio');v.adapta=false;v.aplica();
  while(!v.fotos()){if(performance.now()-t0>60000)throw Error('as texturas não carregaram');poe(0);await quadro()}
  const carga=Math.round(performance.now()-t0);let ini=performance.now();diz('preparando');while(performance.now()-ini<Math.min(4000,SEG*200)){poe(0);await quadro()}
  const L=[];let antes=await quadro(),agora=antes;ini=antes;
  while((agora-ini)/1000<SEG){const k=(agora-ini)/1000/SEG;poe(k);diz(`${Math.round(k*100)}%`);agora=await quadro();if(parar||!v.playing||document.hidden)throw Error('medição interrompida');L.push(agora-antes);antes=agora}
  const o=[...L].sort((a,b)=>a-b),em=q=>o[Math.min(o.length-1,Math.floor(o.length*q))],c=v.renderer.domElement;
  return{g,carga,quadros:L.length,fps:1000*L.length/L.reduce((a,b)=>a+b,0),med:em(.5),p95:em(.95),p99:em(.99),pior:o[o.length-1],l33:L.filter(x=>x>33.4).length,l50:L.filter(x=>x>50).length,mem:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,tela:c.width+'x'+c.height}}
export async function mede(){parar=false;caixa.hidden=false;caixa.innerHTML=faixa('Medindo, não toque na tela. <span></span> <button id="mpara">Parar</button>');document.getElementById('mpara').onclick=()=>parar=true;
  const R=[];let erro='';try{for(let n=0;n<RODADAS.length;n++)R.push(await rodada(RODADAS[n],n))}catch(e){erro=e.message}
  v.pause();const gl=v.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info'),f=(n,c=1)=>n.toFixed(c).replace('.',',');
  const txt=[`Vagalume ${document.querySelector('meta[name=vagalume-versao]').content} · percurso ${SEG} s · abertura ${f(abriu/1000)} s`,
    `${x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'placa não informada'} · tela ${screen.width}x${screen.height} x${f(devicePixelRatio,2)}`,
    ...R.map((r,i)=>`${i+1}. ${NOME[r.g]}: ${f(r.fps)} fps · quadro típico ${f(r.med)} ms · 95% até ${f(r.p95)} · 99% até ${f(r.p99)} · pior ${f(r.pior,0)} · acima de 33 ms: ${r.l33} · acima de 50 ms: ${r.l50} · carga ${f(r.carga/1000)} s · memória ${r.mem??'não informada'}${r.mem?' MB':''} · imagem ${r.tela}`),
    erro&&'AVISO: '+erro].filter(Boolean).join('\n');
  caixa.style.background='#101436';caixa.innerHTML=`<b>Resultado (tire um print ou copie)</b><textarea readonly style="width:100%;flex:1;min-height:200px;margin:8px 0;font:13px monospace"></textarea><div><button id="mcopia" style="padding:10px 18px">Copiar</button> <button id="mfecha" style="padding:10px 18px">Fechar</button></div>`;
  const area=caixa.querySelector('textarea');area.value=txt;document.getElementById('mcopia').onclick=e=>{area.select();const ok=document.execCommand('copy');e.target.textContent=ok?'Copiado':'Selecione o texto e copie'};document.getElementById('mfecha').onclick=()=>{caixa.hidden=true};return{R,txt,erro}}
const b=document.createElement('button');b.className='modo';b.id='bmedir';b.innerHTML='<b>Medir desempenho</b><span>Cerca de 5 minutos, sem tocar na tela</span>';b.style.borderColor='#ffd34d';b.onclick=()=>{v.perfil.aula=true;mede()};
document.querySelector('section[data-tela=inicio]').prepend(b);window.medicao={mede,PERCURSO,ponto};
