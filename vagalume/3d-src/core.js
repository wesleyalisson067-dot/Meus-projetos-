// Núcleo sem tela. Metros; y para cima; rua em y=0. Um prédio por quarteirão.
import * as Sol from './solidos.js';import {PEQUENA} from './herois.js';
import {CIDADES} from './cidades.js';
import * as Biomas from './biomas.js';
import * as Fios from './fios.js';
import * as Turbina from './turbina.js';import * as Plana from './planadora.js';
export const CELL=44,HALF=.9,RAD=.5,REACH=52,G=25,VMAX=42;const SEED=9187;
export function rnd(i,j,k){let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(k+SEED+sem,2147483629);
  h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),2246822519);return((h^(h>>>14))>>>0)/4294967296}
const cache=new Map();
// 0 Cidade, 1 Porto, 2 Serra Nevada, 3 Cânion, 4 Floresta Gigante; de 5 em diante, as cidades famosas
export let bioma=0,cidade=null;let sem=0;
export function setBioma(n){bioma=n;cidade=CIDADES[n-5]||null;sem=n*7919;cache.clear();obras.clear()}
// Obras: o que uma fase ou uma área secreta pede para um prédio. 'macico' (sem abertura), 'atalho' (andar vazado) ou 'sala'.
const obras=new Map();export function obra(i,j,o){const k=i+','+j,a=obras.get(k);if(a)return false;const b=base(i,j);
  // quadra de casas no caminho de uma fase: dá lugar a um prédio com atalho, se ele tiver altura
  if((b.casas||b.lugar)&&o.tipo==='atalho'){obras.set(k,o);cache.clear();const p=base(i,j);if(!p.aberto&&p.h>=o.y+o.g+8)return true;obras.delete(k);cache.clear();return false}
  if(b.aberto&&!cidade&&o.tipo==='macico'){obras.set(k,o);cache.clear();return true}if(b.aberto||(o.tipo!=='macico'&&b.h<o.y+o.g+8))return false;obras.set(k,o);cache.clear();return true}
export const temObra=(i,j)=>obras.has(i+','+j);
// Metal: passarelas, helipontos e os contêineres do Porto. A Turbina gruda e recarrega mais rápido neles.
export const ehMetal=p=>!!p&&(p.fina||p.metal||bioma===1);
// Correntes de ar que sobem em alguns cruzamentos, até 130 m. Só ajudam quem voa ou plana.
export const CORR_R=7,CORR_H=130;
export const temCorrente=(i,j)=>!(bioma===0&&!cidade&&j===VIA)&&((i===1&&j===1)||rnd(i,j,18)<.11)&&rua(i*CELL+22,j*CELL+22);
export function corrente(x,z,y=0){if(y>CORR_H)return false;const i=Math.round((x-22)/CELL),j=Math.round((z-22)/CELL);return Math.hypot(x-i*CELL-22,z-j*CELL-22)<CORR_R&&temCorrente(i,j)}
export const LIM=31; // fora do mapa, o terreno da borda continua
// Na Cidade, o viaduto segue uma rua inteira a 9 m do chão, e alguns quarteirões viram praça.
export const VIA=3,VIA_Y=9;
export function terreno(i,j){if(!cidade)return bioma===0&&(i||j)&&Math.max(Math.abs(i),Math.abs(j))<LIM&&rnd(i,j,30)<.065&&!obras.has(i+','+j)?(rnd(i,j,33)<.55?3:5):0;i=Math.max(-LIM,Math.min(LIM,i));j=Math.max(-LIM,Math.min(LIM,j));const m=cidade.mapa.get(i+','+j);return m?m.ter:cidade.ter(i,j)}
const igual=(t,n)=>t===n||((t===2||t===8)&&(n===2||n===8));
// Há rua neste ponto? No mar e dentro dos blocos grandes não há. O chão desenhado usa a mesma regra.
export function rua(x,z){const i=Math.round(x/CELL),j=Math.round(z/CELL),dx=x-i*CELL,dz=z-j*CELL,ax=Math.abs(dx)>17,az=Math.abs(dz)>17;if(!ax&&!az)return false;
  const t=terreno(i,j);if(t!==2&&t<6)return true;const a=i+(dx>0?1:-1),b=j+(dz>0?1:-1);
  return(ax&&!igual(t,terreno(a,j)))||(az&&!igual(t,terreno(i,b)))||(ax&&az&&!igual(t,terreno(a,b)))}
export const naAgua=(x,z)=>{if(cidade){const i=Math.round(x/CELL),j=Math.round(z/CELL),t=terreno(i,j),d=Math.max(Math.abs(x-i*CELL),Math.abs(z-j*CELL));return t===1?d<14.2:t===2?!rua(x,z):t===8?d>15:false}
  if(bioma!==1)return false;const a=v=>Math.abs(((v+22)%CELL+CELL)%CELL-22);return Math.max(a(x),a(z))>17};
// d é o estilo; em cada cidade famosa ele vem do bairro mais perto
function bairro(i,j){let m=null,q=1e9;for(const b of cidade.bairros){const d=(b[1]-i)**2+(b[2]-j)**2;if(d<q){q=d;m=b}}return m}
export const area=(i,j)=>{if(!cidade)return'';const m=cidade.mapa.get(i+','+j);return m?m.nome:bairro(i,j)[0]};
// Nos biomas, prédios altos e algumas torres. Nas cidades famosas crescem menos: o monumento mais alto continua sendo o ponto mais alto.
function altura(i,j,d){const v=rnd(i,j,2)**1.4;if(!cidade){const A=[[40,40],[50,66],[44,48]][d];return Math.round((A[0]+v*A[1])*(rnd(i,j,11)<.07?1.3:1))}
  const A=cidade.alt[d];cidade.pico??=Math.max(...cidade.marcos.flatMap(m=>m.partes.map(p=>p.h)));return Math.round(Math.min(A[0]*1.15+v*A[1]*1.7,cidade.pico*.9))}
function base(i,j){
  const k=i+','+j;let b=cache.get(k);if(b)return b;
  const cx=i*CELL,cz=j*CELL,t=terreno(i,j),m=cidade?.mapa.get(k);
  const d=cidade?bairro(i,j)[3]:Math.floor(rnd(Math.floor((i+2)/5),Math.floor((j+2)/5),1)*3);
  if(m||t){ // monumento, água, praia, parque ou praça: sem prédio comum
    b={i,j,k,d,cx,cz,hx:0,hz:0,h:0,t,aberto:true,marco:m||null,partes:[],anchors:null};
    if(!cidade&&t===5)b.partes=[{cx,cz,hx:2.4,hz:2.4,y0:0,h:1}]; // chafariz
    if(m){if(i!==m.i||j!==m.j){b.dono=base(m.i,m.j);b.partes=b.dono.partes}
      else{const o=(m.n-1)/2*CELL;b.mx=cx+o;b.mz=cz+o;b.partes=m.partes.map(p=>({cx:b.mx+p.x,cz:b.mz+p.z,hx:p.hx,hz:p.hz,h:p.h,y0:p.y0}))}}
    cache.set(k,b);return b}
  if(cidade?.casas&&(i||j)&&!obras.has(k)&&rnd(i,j,40)<cidade.casas[d]){b={i,j,k,d,cx,cz,hx:0,hz:0,h:0,t,aberto:true,marco:null,partes:[],anchors:null};casario(b);cache.set(k,b);return b}
  const lug=!cidade&&bioma&&!obras.has(k)?Biomas.qual(bioma,i,j,rnd):null;if(lug){b={i,j,k,d,cx,cz,hx:0,hz:0,h:0,t,aberto:true,marco:null,lugar:lug,anchors:null};b.pecas=Biomas.monta(lug,rnd,i,j);b.partes=b.pecas.filter(p=>p.s).map(({x,z,s:[a,c,y0,H]})=>({cx:cx+x,cz:cz+z,hx:a,hz:c,y0,h:H}));cache.set(k,b);return b}
  const h=altura(i,j,d);
  b={i,j,k,d,cx,cz,hx:11.5+rnd(i,j,3)*2.5,hz:11.5+rnd(i,j,4)*2.5,h,y0:0,anchors:null};b.partes=[b];b.topo=b;vazar(b);if(bioma<4&&!cidade&&!b.vao&&(i||j)&&!obras.has(k))formar(b);
  if(cache.size>4000)cache.clear();cache.set(k,b);return b}
// Formas da Cidade: torre em degraus, torre sobre pódio, dois blocos com um beco no meio, L com pracinha e U com pátio.
// Tudo é sólido de verdade. b.topo é o telhado mais alto, onde ficam lanternas, mastros e entregas.
export const ANDAR=n=>Math.round((7.2+3.8*n)*10)/10; // alturas que terminam certinho em cima de uma fileira de janelas
function formar(b){const{i,j,d,cx,cz,hx,hz,h}=b,r=rnd(i,j,31),e=rnd(i,j,32),sx=rnd(i,j,34)<.5?-1:1,sz=rnd(i,j,35)<.5?-1:1,L=[],n=a=>ANDAR(Math.max(2,Math.round((h*a-7.2)/3.8)));
  const bl=(x,z,a,c,y0,H)=>{const p={cx:cx+x,cz:cz+z,hx:a,hz:c,y0,h:H};L.push(p);return p};
  const f=bioma?[0,[.3,.3,.44,.58,.58],[.22,.4,.4,.58,.7],[.62,.62,.62,.62,.62]][bioma]:[[.3,.3,.5,.72,.8],[.42,.7,.82,.82,.88],[.12,.24,.44,.66,.86]][d],q=r<f[0]?'degrau':r<f[1]?'podio':r<f[2]?'beco':r<f[3]?'ele':r<f[4]?'patio':null;if(!q)return;
  if(q==='degrau'){if(h<48)return;const a=n(.42+e*.2);bl(0,0,hx,hz,0,a);if(h>72){const c=n(.76+e*.1);bl(0,0,hx-2.4,hz-2.4,a,c);b.topo=bl(0,0,hx-4.6,hz-4.6,c,h)}else b.topo=bl(0,0,hx-2.8,hz-2.8,a,h)}
  if(q==='podio'){const w=7.4+e*1.2;bl(0,0,hx,hz,0,ANDAR(2));b.topo=bl(sx*(hx-w-1),sz*(hz-w-1),w,w,ANDAR(2),h)}
  if(q==='beco'){const g=2.3,l=n(.62+e*.2),v=e<.5,m=((v?hx:hz)-g)/2;for(const k of[-1,1]){const p=v?bl(k*(g+m),0,m,hz,0,k===sx?h:l):bl(0,k*(g+m),hx,m,0,k===sx?h:l);if(k===sx)b.topo=p}}
  if(q==='ele'){const w=hz*.55,l=n(.5+e*.22),u=hx*.56;b.topo=bl(0,-sz*(hz-w),hx,w,0,h);bl(sx*(hx-u),sz*w,u,hz-w,0,l)}
  if(q==='patio'){const w=4.4,l=n(.6+e*.2);b.topo=bl(0,-sz*(hz-w),hx,w,0,h);for(const k of[-1,1])bl(k*(hx-w+.4),sz*w,w-.4,hz-w,0,k===sx?l:n(.42))}
  b.forma=q;b.partes=L}
// Casario: duas fileiras de casas viradas para a rua, com quintal no meio. tipo 0 duas águas, 1 platibanda, 2 sobrado com loja, 3 laje com caixa-d'água.
export const FUNDO=8.6;
// O tipo de casa de cada cidade. q: até onde vai cada tipo no sorteio; n: andares de cada tipo [mínimo, sorteio].
// fach: casa com fachada de prédio (n conta fileiras de janelas acima do térreo). teto: 'empena' é o telhado inclinado.
const VILAS={
 carioca:{q:[[.12,.36,.72],[.2,.45,.7],[.22,.42,.68]],n:[[1,1.6],[1,1.8],[2,1.6],[1,3.6]]},
 paulista:{q:[[.1,.3,.75],[.2,.4,.7],[.26,.42,.72]],n:[[1,1.8],[1,1.6],[2,1.3],[2,2.2]]},
 bahia:{q:[[.12,.4,.95],[.15,.45,.95],[.2,.5,.93]],n:[[1,2],[2,1.8],[2,2.6],[1,2.6]]},
 brownstone:{fach:1,fundo:10,l:[5.2,1],n:[1,2]},paris:{fach:1,fundo:9.6,l:[8.2,3],n:[2,2]},londres:{fach:1,fundo:9,l:[5.2,.8],n:[1,1],teto:'empena'},neonia:{fach:1,fundo:9,l:[6,3],n:[0,3]},
 toquio:{fundo:8.6,l:[4.8,2.2],q:[[.45,.45,.45],[.4,.4,.4],[.62,.62,.62]],n:[[1,2],[1,1],[1,1],[2,1.8]],pe:3},superquadra:{lamina:1,fundo:9.6}};
function casario(b){const{i,j,cx,cz,d}=b,E=VILAS[cidade.est],vira=rnd(i,j,41)<.5,L=b.casas=[],F=E?.fundo||FUNDO,w0=E?.l||[5.6,3.4],lim=w0[0]-1;b.vira=vira;
  const solido=(c,p,y0,H,l=c.l+.12,a=0)=>b.partes.push({cx:c.x+(vira?0:a),cz:c.z+(vira?a:0),hx:vira?F/2*p:l/2,hz:vira?l/2:F/2*p,y0,h:H,casa:true}),nova=(a,e,l,h,o)=>{const f=e*(13.4-F/2),c={a,f,e,l:l-.12,h,F,x:cx+(vira?f:a),z:cz+(vira?a:f),...o};L.push(c);return c};
  // superquadra: dois blocos compridos sobre pilotis, com o térreo livre para passar por baixo
  if(E?.lamina){for(const e of[-1,1]){const c=nova(0,e,26.8,3.3+6*3.1,{tipo:9,andar:6,r:rnd(i,j,140+(e>0?9:0))});solido(c,1,3.3,c.h);for(const a of[-7.4,7.4])solido(c,.36,0,3.3,3.2,a)}return}
  for(const e of[-1,1]){let u=-13.4,k=0;while(u<13.3-lim){const q=k+(e>0?9:0),w=Math.min(13.4-u,w0[0]+rnd(i,j,60+q)*w0[1]),l=13.4-u-w<lim?13.4-u:w,r=rnd(i,j,80+q),z=E?.q?.[d]||[d===0?.2:.42,d===0?.45:.74,d===0?.85:.86],tipo=E?.fach?(E.teto?8:7):r<z[0]?0:r<z[1]?1:r<z[2]?2:3,n=E?.n,
      andar=E?.fach?Math.floor(n[0]+rnd(i,j,100+q)*n[1]):n?Math.floor(n[tipo][0]+rnd(i,j,100+q)*n[tipo][1]):tipo===2?2:tipo===3?1+Math.floor(rnd(i,j,100+q)*2.6):1;
    if(E?.fach||rnd(i,j,120+q)>.05||!k){const h=E?.fach?ANDAR(andar):andar*(E?.pe||3.3)+.5+(tipo===1?.7:0),c=nova(u+l/2,e,l,h,{tipo,andar,r:rnd(i,j,140+q)});
      solido(c,1,0,h);if(tipo!==3&&tipo!==1&&tipo!==7){solido(c,.62,h,h+.75);solido(c,.25,h+.75,h+1.5)}}
    u+=l;k++}}}
// Até onde vai a parede na linha do meio, nesta altura e nesta direção. Sem parede ali, devolve null.
const borda=(b,ax,e,y,f=.3)=>{let m=null;for(const p of b.partes){if(p.fina||p.metal||p.via||y<(p.y0||0)||y>p.h-1)continue;const[c,h,o,l]=ax==='x'?[p.cx,p.hx,p.cz-b.cz,p.hz]:[p.cz,p.hz,p.cx-b.cx,p.hx];if(Math.abs(o)>l-f)continue;const v=c+e*h;if(m===null||v*e>m*e)m=v}return m};
// Andar vazado: base, quatro pilares nos cantos e o resto do prédio em cima, aberto dos quatro lados. Sala: um corredor com uma entrada só.
function vazar(b){const{i,j,cx,cz,hx,hz,h}=b;let o=obras.get(b.k);if(!o&&(i||j)&&h>=52&&rnd(i,j,12)<.1)o={tipo:'andar',y:h>70&&rnd(i,j,13)<.5?44:28,g:9};if(!o||o.tipo==='macico')return;
  const y=o.y,t=y+o.g,cx_=(x,z,a,c,y0,H)=>({cx:cx+x,cz:cz+z,hx:a,hz:c,y0,h:H});b.vao=o;b.partes=[cx_(0,0,hx,hz,0,y),cx_(0,0,hx,hz,t,h)];
  if(o.tipo!=='sala'){const p=2.4;for(const a of[-1,1])for(const c of[-1,1])b.partes.push(cx_(a*(hx-p),c*(hz-p),p,p,y,t));return}
  const l=4,f=4,[dx,dz]=[[1,0],[-1,0],[0,1],[0,-1]][o.lado]; // corredor de 8 m de largura, com 4 m de parede no fundo
  if(dx){for(const c of[-1,1])b.partes.push(cx_(0,c*(hz+l)/2,hx,(hz-l)/2,y,t));b.partes.push(cx_(-dx*(hx-f/2),0,f/2,l,y,t))}
  else{for(const a of[-1,1])b.partes.push(cx_(a*(hx+l)/2,0,(hx-l)/2,hz,y,t));b.partes.push(cx_(0,-dz*(hz-f/2),l,f/2,y,t))}
  b.sala={x:cx-dx*(hx-f-2.5),y:y+1.3,z:cz-dz*(hz-f-2.5),dx,dz,ex:cx+dx*hx,ez:cz+dz*hz,y0:y,g:o.g}}
// Passarela entre dois prédios vizinhos. Quando um deles tem andar vazado, ela sai na altura desse andar.
function ponte(i,j,ax){const a=base(i,j),b=ax==='x'?base(i+1,j):base(i,j+1);if(a.aberto||b.aberto||(ax==='z'&&j===VIA&&bioma===0&&!cidade))return 0;const andar=q=>q.vao?.tipo==='andar'?q.vao.y:0,v=andar(a)||andar(b),r=rnd(i,j,ax==='x'?14:15);if(r>(v?.6:.05))return 0;
  const y=v||(rnd(i,j,16)<.5?28:44);if(Math.min(a.h,b.h)<=y+8)return 0;if((a.forma||b.forma)&&[[a,1],[b,-1]].some(([q,e])=>q.forma&&(borda(q,ax,e,y+6,2)===null||borda(q,ax,e,y+6,2)!==borda(q,ax,e,y-1,2))))return 0;return y}
export function building(i,j){
  const b=base(i,j);if(b.anchors)return b;
  const A=b.anchors=[],{cx,cz,hx,hz,h}=b;
  b.strands=[];const via=bioma===0&&!cidade&&(j===VIA||j===VIA+1);if(via){const e=j===VIA?1:-1;b.partes=[...b.partes,{cx,cz:cz+e*19.4,hx:22,hz:2.6,y0:VIA_Y-1,h:VIA_Y,via:true},...[-11,11].map(x=>({cx:cx+x,cz:cz+e*17.6,hx:.6,hz:.6,y0:0,h:VIA_Y-1,via:true}))]}
  if(b.aberto){
    if(b.marco){if(!b.dono&&cidade.casas&&Math.max(...b.partes.map(p=>p.h))<27){const o=(b.marco.n-1)*22+15.8;b.postes=[[-o,-o],[o,o],[o,-o],[-o,o]].map(([x,z])=>({x:b.mx+x,y:27,z:b.mz+z,kind:'mastro'}));A.push(...b.postes)}
      if(!b.dono)for(const p of b.partes)if(p.h>14&&p.hx+p.hz>2.4)for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:p.cx+sx*(p.hx+.7),y:p.h,z:p.cz+sz*(p.hz+.7),kind:'canto'})}
    else if(b.t!==2){if(b.lugar)for(const p of b.partes)if(p.h>14&&p.hx+p.hz>2.4)for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:p.cx+sx*(p.hx+.7),y:p.h,z:p.cz+sz*(p.hz+.7),kind:'canto'});const o=b.t===6||b.t===7?11:15.4;b.postes=[[-o,-o],[o,o],[o,-o],[-o,o]].slice(0,b.casas?2:4).map(([x,z])=>({x:cx+x,y:27,z:cz+z,kind:'mastro'}));A.push(...b.postes)}
    else{b.postes=[[16,0],[-16,0],[0,16],[0,-16]].filter(([x,z])=>rua(cx+x*1.22,cz+z*1.22)).map(([x,z])=>({x:cx+x,y:27,z:cz+z,kind:'mastro'}));A.push(...b.postes)}
    return b}
  for(const[o,ax]of[[base(i+1,j),'x'],[base(i,j+1),'z']])
    if(!o.aberto)for(let y=20;y<Math.min(h,o.h)-4;y+=16){if([b,o].some(q=>q.vao&&y>q.vao.y-1&&y<q.vao.y+q.vao.g+1))continue;const a={x:cx+(ax==='x'?CELL/2:0),y,z:cz+(ax==='z'?CELL/2:0),kind:'luz'};
      const p=borda(b,ax,1,y),q=borda(o,ax,-1,y);if(p===null||q===null)continue;A.push(a);b.strands.push({ax,a,p,q})}
  b.pontes=[];for(const[e,ax,y]of[[1,'x',ponte(i,j,'x')],[-1,'x',ponte(i-1,j,'x')],[1,'z',ponte(i,j,'z')],[-1,'z',ponte(i,j-1,'z')]])if(y){const m=Math.abs(borda(b,ax,e,y-1,1.9)-(ax==='x'?cx:cz)),c=e*(m+CELL/2)/2,l=(CELL/2-m)/2;
    const p=ax==='x'?{cx:cx+c,cz,hx:l,hz:1.9,y0:y-.7,h:y}:{cx,cz:cz+c,hx:1.9,hz:l,y0:y-.7,h:y};p.fina=true;b.partes.push(p);b.pontes.push(p)}
  const T=b.topo;for(const p of b.forma?b.partes:[b])if(!p.fina&&!p.via&&p.h>14)for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:p.cx+sx*(p.hx+.7),y:p.h,z:p.cz+sz*(p.hz+.7),kind:'canto'});
  const sx=rnd(i,j,5)<.5?-1:1,sz=rnd(i,j,6)<.5?-1:1;
  if((i||j)&&obras.get(b.k)?.tipo!=='macico'&&((bioma===1&&rnd(i,j,7)<.55&&T.cx===cx&&T.cz===cz)||(bioma===0&&b.d===1&&rnd(i,j,7)<(b.forma?.2:.45)&&T.cx===cx&&T.cz===cz))){ // onde se nasce ou se entrega não há guindaste
    const r=Math.floor(rnd(i,j,8)*4),dx=[1,-1,0,0][r],dz=[0,0,1,-1][r];
    b.crane={dx,dz};A.push({x:cx+dx*22,y:h+15,z:cz+dz*22,kind:'guindaste'})}
  else{b.mast={x:T.cx+sx*(T.hx-2),z:T.cz+sz*(T.hz-2)};
    const t=h+22+Math.round(rnd(i,j,19)*8); // heliponto: plataforma de metal bem acima do telhado, sobre um pilar que todos podem escalar
    if(h>=60&&(i||j)&&T.hx>=9.4&&T.hz>=9.4&&rnd(i,j,17)<(!cidade&&bioma?.36:.2)&&obras.get(b.k)?.tipo!=='macico'&&(!cidade||t+3<cidade.pico)){const x=T.cx-sx*(T.hx-5),z=T.cz-sz*(T.hz-5);b.heli={x,z,h:t};b.partes.push({cx:x,cz:z,hx:1.2,hz:1.2,y0:h,h:t-1,metal:true},{cx:x,cz:z,hx:4.5,hz:4.5,y0:t-1,h:t,metal:true})}
    A.push({x:b.mast.x,y:h+14,z:b.mast.z,kind:'mastro'})}
  if((bioma===0&&rnd(i,j,9)<.4)||(cidade?.tanque&&rnd(i,j,9)<cidade.tanque))b.tank={x:T.cx-sx*Math.min(5,T.hx-2.6),z:T.cz+sz*Math.min(4,T.hz-2.6)};
  if(b.heli)b.lantern={x:b.heli.x,y:b.heli.h+2,z:b.heli.z};else if(rnd(i,j,10)<.6)b.lantern={x:T.cx+sx*(T.hx-1.5),y:h+2,z:T.cz-sz*(T.hz-1.5)};
  return b}
// Sólidos miúdos deste quarteirão: os dos monumentos saem da lista de peças; os outros (árvores, carros parados, máquinas de telhado)
// chegam de quem desenha, para que tudo o que aparece por perto também tenha corpo.
let soltos=new Map();export const poeSoltos=m=>{soltos=m};
export function miudos(i,j){const b=building(i,j),o=b.dono||b;if(o.marco&&!o.miudos)o.miudos=Sol.doMarco(o.marco,o.mx,o.mz,o.partes);const a=o.miudos,c=soltos.get(i+','+j);return a&&c?a.concat(c):a||c||NADA}
const NADA=[];
export function near(x,z,r){const a=[];const add=b=>{if(b.dono)b=building(b.dono.i,b.dono.j);if(!b.marco||!a.includes(b))a.push(b)};for(let i=Math.round((x-r)/CELL);i<=Math.round((x+r)/CELL);i++)
  for(let j=Math.round((z-r)/CELL);j<=Math.round((z+r)/CELL);j++)add(building(i,j));return a}
// Altura do piso logo abaixo de y neste ponto.
export function piso(x,z,y){let f=0;for(const p of building(Math.round(x/CELL),Math.round(z/CELL)).partes)if(p.h<=y&&p.h>f&&Math.abs(x-p.cx)<p.hx&&Math.abs(z-p.cz)<p.hz)f=p.h;return Math.max(f,Sol.chao(miudos(Math.round(x/CELL),Math.round(z/CELL)),x,z,y))}
// Fração livre do segmento p→q antes de bater num prédio (1 = livre).
export function clear(p,q,list,pad=0){let best=1;
  for(const q0 of list)for(const b of q0.partes){let t0=0,t1=1,hit=true;
    for(const[o,d,lo,hi]of[[p.x,q.x-p.x,b.cx-b.hx-pad,b.cx+b.hx+pad],[p.y,q.y-p.y,b.y0?b.y0-pad:-1,b.h+pad],[p.z,q.z-p.z,b.cz-b.hz-pad,b.cz+b.hz+pad]]){
      if(Math.abs(d)<1e-9){if(o<=lo||o>=hi){hit=false;break}continue}
      let a=(lo-o)/d,c=(hi-o)/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>=t1){hit=false;break}}
    if(hit&&t0<best)best=t0}
  return best}
// Altura livre no centro do quarteirão: em cima do que houver ali, nunca dentro.
export const partida=b=>b.partes.reduce((h,p)=>Math.abs(b.cx-p.cx)<p.hx+.5&&Math.abs(b.cz-p.cz)<p.hz+.5&&(p.y0||0)<h+2?Math.max(h,p.h):h,b.aberto?0:b.h);
export function create(){const b=building(0,0);
  return{x:b.cx,y:partida(b)+HALF,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,lock:0,wall:null,wallT:0,climb:null,push:0,heroi:'vagalume',k:1,en:1,ativo:false,duplo:false,antes:false,giro:null,girou:'',coiote:0,rola:0,walk:0,lit:new Set(),events:[]}}
// Para onde o herói está indo: o joystick manda, a velocidade ajuda; parado, vale a câmera.
export function rumo(s,inp){const v=Math.hypot(s.vx,s.vz),m=Math.hypot(inp.mx,inp.mz),k=v>1?Math.min(.8,v/18)/v:0;let x=inp.mx+s.vx*k,z=inp.mz+s.vz*k;
  if(m<.1&&v<3){x=inp.fx;z=inp.fz}const l=Math.hypot(x,z);return l>.05?[x/l,z/l,v]:[inp.fx,inp.fz,v]}
// Ponto da parede de p mais perto de (X,Z), com a direção para fora. Se o lugar cai dentro do prédio, usa a face virada para o herói.
export function face(s,p,X,Z){const ex=p.hx+.06,ez=p.hz+.06;let x=Math.max(p.cx-ex,Math.min(p.cx+ex,X)),z=Math.max(p.cz-ez,Math.min(p.cz+ez,Z)),nx=0,nz=0;
  if(x===X&&z===Z){const a=Math.abs(s.x-p.cx)-p.hx,b=Math.abs(s.z-p.cz)-p.hz;if(a<=0&&b<=0)return null;if(a>b){nx=Math.sign(s.x-p.cx);x=p.cx+nx*ex}else{nz=Math.sign(s.z-p.cz);z=p.cz+nz*ez}}
  else if(Math.abs(X-x)>=Math.abs(Z-z))nx=Math.sign(X-x);else nz=Math.sign(Z-z);
  return{x,z,nx,nz}}
// O cabo prende em qualquer ponto das paredes. Para cada bloco perto, testa o ponto da parede mais
// próximo de quatro lugares ideais à frente; quanto mais rápido, mais adiante. Postes e fios também valem.
export function pick(s,fx,fz,v=0){
  const list=near(s.x,s.z,REACH),c=[],F=14+Math.min(30,v)*.3,ideal=Math.hypot(F,21);
  const soma=(a,extra)=>{const dx=a.x-s.x,dy=a.y-s.y,dz=a.z-s.z,d=Math.hypot(dx,dy,dz);if(dy<3||d<7||d>REACH)return;
    const f=dx*fx+dz*fz,l=dz*fx-dx*fz,lado=Math.abs(l)<2?0:Math.sign(l);
    c.push([Math.abs(d-ideal)+Math.abs(f-F)*.7+Math.abs(l)*.45+(f<0?40-f:0)+(lado&&lado===s.lado?5:0)+extra,a])};
  for(const b of list){
    for(const a of b.anchors)soma(a,9);
    for(const p of b.partes){if(p.h<s.y+(b.lugar?16:3)||p.hx+p.hz<2||(p.h<11&&cidade?.casas))continue; // parede baixa não segura balanço
      for(const[tf,ty]of[[F,21],[F*.7,14],[F,31],[F*1.5,17]]){
        const y=Math.max((p.y0||0)+.5,Math.min(p.h-.3,s.y+ty)),q=face(s,p,s.x+fx*tf,s.z+fz*tf);if(!q)continue;const{x,z,nx,nz}=q;
        soma({x,y,z,nx,nz,kind:'parede'},Math.max(0,-(nx*fx+nz*fz)-.4)*14)}}}
  c.sort((a,b)=>a[0]-b[0]);
  for(const[,a]of c)if(clear(s,a,list)>=.999)return a;
  return null}
export const mira=(s,inp)=>s.heroi==='vagalume'?pick(s,...rumo(s,inp)):null;
// Preso numa parede ao lado, o balanço gira em volta de um ponto sobre o caminho do herói, e não rente ao prédio.
// Seguindo uma rua, esse ponto puxa de leve para o meio dela.
function amarra(s,a,[fx,fz]){let p=a;if(a.nx||a.nz){const f=(a.x-s.x)*fx+(a.z-s.z)*fz;p={x:s.x+fx*f,y:a.y,z:s.z+fz*f};
    const meio=v=>{const c=Math.round((v-22)/CELL)*CELL+22;return Math.abs(c-v)<14?c:v};if(Math.abs(fx)>.85)p.z=meio(s.z)+(p.z-s.z)*.5;else if(Math.abs(fz)>.85)p.x=meio(s.x)+(p.x-s.x)*.5}
  const l=(a.z-s.z)*fx-(a.x-s.x)*fz;s.lado=Math.abs(l)<2?0:Math.sign(l);s.rope={a,p,L:Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z),n:0,tapa:0};s.events.push('cabo');if(s.engate>0){ // vindo do mergulho: a queda vira balanço, sem perder velocidade
    const v=Math.hypot(s.vx,s.vy,s.vz),L=s.rope.L,X=(s.x-p.x)/L,Y=(s.y-p.y)/L,Z=(s.z-p.z)/L,q=s.vx*X+s.vy*Y+s.vz*Z;if(v>26){s.events.push('engate');if(q>0){const x=s.vx-q*X,y=s.vy-q*Y,z=s.vz-q*Z,t=Math.hypot(x,y,z);if(t>v*.3){const k=Math.min(1.8,v*.95/t);s.vx=x*k;s.vy=y*k;s.vz=z*k}}}s.engate=0}}
// Escalada com ímãs: anda pela parede, para, sobe no telhado ou solta com um pulo.
// Só o Vagalume tem cabo. Nos outros, o botão grande (hold) também é o Poder.
const TETO=240,usou=s=>{if((s.descanso||0)<=0){s.descanso=.5;s.events.push('poder')}};
// sai do chão ou da parede com um impulso; empurrando contra a parede, sobe rente a ela
function impulso(s,inp,vy,frente,max){const n=s.climb||s.wall;s.climb=s.wall=null;s.wallT=0;s.giro=null;if(s.ground)s.y+=.03;s.ground=false;s.vy=s.y>TETO?Math.min(6,vy):vy;s.lock=.25;
  if(n){const k=-(inp.mx*n.x+inp.mz*n.z)>.3?2:11;s.vx=n.x*k+(n.x?0:inp.mx*6);s.vz=n.z*k+(n.z?0:inp.mz*6)}
  else{s.vx+=inp.mx*frente;s.vz+=inp.mz*frente;const v=Math.hypot(s.vx,s.vz);if(v>max){s.vx*=max/v;s.vz*=max/v}}}
export function poder(s,inp,dt){
  const h=s.heroi,ap=h!=='vagalume'&&(!!inp.poder||!!inp.hold),novo=ap&&!s.antes,largou=!ap&&s.antes,era=s.ativo,base=s.ground||s.climb;s.antes=ap;s.descanso=Math.max(0,(s.descanso||0)-dt);
  const carga=(chao,ar)=>{s.en=s.livre?1:Math.min(1,s.en+dt/(base?chao:ar))};
  // Miniatura: um toque encolhe ou cresce; segurando, vira bola e quica cada vez mais alto
  if(h==='novela'){const muda=k=>{s.y+=HALF*(k-s.k);s.k=k;s.ativo=k<1;s.duplo=s.ativo;s.quica=0;usou(s)};
    if(novo){s.cresce=s.k<1;s.seg=0;if(!s.cresce)muda(PEQUENA)}if(ap)s.seg+=dt;if(largou&&(s.cresce||s.seg>.35))muda(1);
    s.bola=ap&&s.k<1&&s.seg>.12;if(!ap)s.quica=0;
    if(s.bola&&s.ground){s.quica=Math.min(3,(s.quica||0)+1);impulso(s,inp,[0,14,19,23][s.quica],6,19);s.lock=.1;s.duplo=true;usou(s)}return}
  // Mola: do chão ou da parede o salto é de graça, e emendar um no outro aumenta a altura; no ar custa meia energia
  // Galinha: cada cacarejo empurra para cima; segurando, bate as asas e desce devagar
  if(h==='galinha'){carga(1.1,6);if(novo){const n=s.events.length;if(s.en>=.34){s.en-=.34;impulso(s,inp,Math.max(18,Math.min(23,s.vy+12)),7,21);usou(s)}if(!s.events.includes('poder',n))s.events.push('canta')} // todo toque canta, mesmo sem energia para subir
    s.ativo=ap&&!s.ground&&!s.climb;return}
  // Esquilo: com alguém por perto, o bote cai certinho no sapato da pessoa (bichos.js cuida da mordida)
  if(h==='esquilo'&&novo&&s.presa&&!s.climb&&s.y<3.6){const p=s.presa,dx=p.x-s.x,dz=p.z-s.z,q=.32+Math.hypot(dx,dz)*.026;s.y+=.03;s.ground=false;s.giro=null;s.vx=dx/q;s.vz=dz/q;s.vy=G*q/2-(s.y-HALF)/q;s.lock=q;s.saltou=q+.25;s.ativo=true;s.bote=p.id;s.chao=0;usou(s);return}
  const salto={mola:[25,4,8,21],esquilo:[24,4,11,24],pintinho:[27,4,7,20]}[h];
  if(salto){carga(1.5,5);s.saltou=Math.max(0,(s.saltou||0)-dt);s.ativo=s.saltou>0;s.chao=base?(s.chao||0)+dt:0;
    if(ap&&!s.saltou&&(base||(novo&&s.en>=.5))){if(!base)s.en-=.5;s.cadeia=base&&s.saltos&&s.chao<.25?Math.min(2,s.cadeia+1):0;s.saltos=1;impulso(s,inp,salto[0]+s.cadeia*salto[1],salto[2],salto[3]);s.saltou=.45;s.ativo=true;s.chao=0;usou(s)}
    else if(s.chao>.3)s.saltos=0;return}
  // Planadora: cada toque é um golpe de ar para cima; segurando, plana
  if(h==='dobra'){carga(1.2,7);if(novo&&s.en>=.33&&!s.picada&&!(s.retoma>0)&&!(inp.desliza&&!s.ground)){s.en-=.33;const q=Math.hypot(s.vx,s.vz);impulso(s,inp,Math.max(19,Math.min(24,s.vy+12)),6,22);Plana.golpe(s,q);usou(s)}
    s.ativo=ap&&!s.ground&&!s.climb;if(s.ativo&&!era)usou(s);return}
  if(h==='parafuso'||h==='mare'){
    const quer=ap&&(h!=='mare'||base),pode=era?s.en>0:s.en>(s.seco?.35:.12);s.ativo=!!quer&&pode;if(s.en<=0)s.seco=true;else if(s.en>.35)s.seco=false; // esgotou: espera carregar um pouco
    
    if(s.ativo){s.en=s.livre||(s.corrente&&h==='parafuso')?Math.min(1,s.en+(s.livre?1:dt/4)):Math.max(0,s.en-dt/10); // no Passeio livre a energia não acaba
      if(h==='parafuso'){s.climb=null;if(s.ground){s.ground=false;s.vy=5;s.y+=.03}}if(!era)usou(s)}
    else if(h==='parafuso'&&s.corrente)s.en=Math.min(1,s.en+dt/3);else if(!Turbina.gastando(s))carga(s.metal?.5:1.5,h==='mare'?3:8);return}
  s.ativo=false}
export function setHeroi(s,id){s.heroi=id;s.giro=null;s.rola=s.coiote=0;if(s.k<1)s.y+=HALF*(1-s.k);s.k=1;s.en=1;s.ativo=s.duplo=s.antes=s.bola=s.cresce=false;s.desliza=null;s.pousou=s.tDes=s.preDes=0;s.desA=false;s.quica=s.cadeia=s.saltos=s.saltou=s.chao=s.descanso=s.lado=0;if(id!=='vagalume')s.rope=null;Fios.solta(s);Turbina.zera(s);Plana.zera(s);s.corrente=false;s.presa=s.bote=null}
function climb(s,inp,dt){
  const n=s.climb,b=n.p,ax=s.x,ay=s.y,az=s.z,H=HALF*s.k,R=RAD*s.k,sp=s.ativo&&s.heroi==='mare'?24:s.bola?13:(3+(inp.run||7)*.55)*(s.heroi==='esquilo'?1.7:1);
  const into=-(inp.mx*n.x+inp.mz*n.z),tx=-n.z,tz=n.x,side=inp.mx*tx+inp.mz*tz,k=Math.min(1,14*dt);
  s.vy+=(into*sp-s.vy)*k;const v=s.vx*tx+s.vz*tz,l=v+(side*sp*.8-v)*k;s.vx=tx*l;s.vz=tz*l;
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(n.x){s.x=b.cx+n.x*(b.hx+R);s.z=Math.max(b.cz-b.hz+.2,Math.min(b.cz+b.hz-.2,s.z))}
  else{s.z=b.cz+n.z*(b.hz+R);s.x=Math.max(b.cx-b.hx+.2,Math.min(b.cx+b.hx-.2,s.x))}
  // beirada acima: contorna se for curta, senão para; parede ao lado: não atravessa
  if(cidade||building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes.length>1)for(const p of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){if(p===b||s.y-H>=p.h-.05||s.y+H<=p.y0)continue;
    if(Math.abs(s.x-p.cx)>=p.hx+R-.02||Math.abs(s.z-p.cz)>=p.hz+R-.02)continue;
    if(ay-H>=p.h-.3){s.y=p.h+H;s.vy=0;s.climb=s.wall=null;s.wallT=0;s.ground=true;return}
    if(p.fina){const t=n.x?'z':'x',f=p['h'+t]+R,d=((n.x?az:ax)-p['c'+t])||1; // passarela: quem vem de baixo dá a volta por ela; quem já está do lado não entra
      if(Math.abs(d)>=f-.05){s[t]=p['c'+t]+Math.sign(d)*f;continue}
      if(s.y<p.y0){s.y=ay;s.vy=0;s[t]=p['c'+t]+d+Math.sign(d)*7*dt;continue}}
    const fora=n.x?p.hx+R-(s.x-p.cx)*n.x:p.hz+R-(s.z-p.cz)*n.z;
    if(fora<4.2&&s.vy>=0&&into>.3){s.climb=s.wall={x:n.x,z:n.z,p};if(n.x)s.x+=n.x*fora;else s.z+=n.z*fora;s.y=Math.max(s.y,p.y0+.1);s.wallT=.18;return}
    s.x=ax;s.y=ay;s.z=az;s.vx=s.vz=0;s.vy=Math.min(0,s.vy)}
  const w=s.walk;s.walk+=Math.hypot(s.vy,l)*dt/1.1;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('ima');
  s.wall=n;s.wallT=.18;
  if(b.y0&&s.y+H*.4<b.y0){s.climb=s.wall=null;s.wallT=0;return}
  if(s.y-H>=b.h-.05&&s.vy>0){s.climb=s.wall=null;s.wallT=0;const j=s.ativo&&s.heroi==='mare';s.y=b.h+H+.02;s.vy=j?9:4;s.vx=-n.x*(j?16:4);s.vz=-n.z*(j?16:4)}
  else if(s.y<=H&&s.vy<=0){s.y=H;s.vy=0;s.climb=s.wall=null;s.wallT=0;s.ground=true}
}
// altura do piso logo abaixo dos pés
export function piso_(s){let f=0;const H=HALF*s.k;for(const b of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes)if(Math.abs(s.x-b.cx)<b.hx&&Math.abs(s.z-b.cz)<b.hz&&b.h<=s.y-H+.3)f=Math.max(f,b.h);return Math.max(f,Sol.chao(miudos(Math.round(s.x/CELL),Math.round(s.z/CELL)),s.x,s.z,s.y-H+.3))}
// Manobra no ar: a direção do joystick, em relação à câmera, escolhe qual.
export const DUR=.6;
function gira(s,inp){const f=inp.mx*inp.fx+inp.mz*inp.fz,l=inp.mz*inp.fx-inp.mx*inp.fz,m=Math.hypot(f,l);
  s.giro=m<.3?{e:'y',g:1,nome:'Pirueta',t:0}:Math.abs(f)>=Math.abs(l)?{e:'x',g:f>0?-1:1,nome:f>0?'Mortal':'Mortal de costas',t:0}:{e:'z',g:l>0?-1:1,nome:'Parafuso',t:0};
  if(s.vy<0)s.vy*=.55;s.events.push('manobra')}
// Os monumentos têm várias caixas: se empurrar de uma leva para dentro de outra, volta para a posição anterior e solta.
function preso(s){const H=HALF*s.k;if(s.y<H-.005)return true;
  for(const p of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes)if(Math.abs(s.x-p.cx)<p.hx-.02&&Math.abs(s.z-p.cz)<p.hz-.02&&s.y-H<p.h-.3&&s.y+H>(p.y0||0)+.1)return true;
  return false}
// Deslizar: no chão, embala e escorrega com pouco atrito. O mesmo botão, no ar, prepara o pouso:
// apertar no instante certo é um pouso perfeito; já vir segurando, um pouso deslizante.
const JANELA=.24;
function deslizar(s,inp,dt){const ap=!!inp.desliza,novo=ap&&!s.desA;s.desA=ap;s.tDes=Math.max(0,(s.tDes||0)-dt);s.pousou=Math.max(0,(s.pousou||0)-dt);s.preDes=novo&&!s.ground?JANELA:Math.max(0,(s.preDes||0)-dt);
  if(s.desliza&&(s.climb||s.rope||s.puxao||s.tensao||s.wall||s.bola))s.desliza=null;
  if(novo&&s.ground&&!s.desliza&&!s.tensao&&!s.bola&&!naAgua(s.x,s.z)){const v=Math.hypot(s.vx,s.vz),m=Math.hypot(inp.mx,inp.mz);if(v>4){const x=m>.3?inp.mx/m:s.vx/v,z=m>.3?inp.mz/m:s.vz/v,q=s.tDes>0?v:Math.max(v,Math.min(17,v+7));s.vx=x*q;s.vz=z*q;s.desliza={t:0};s.tDes=1.1;s.events.push('desliza')}}}
function escorrega(s,inp,dt){const d=s.desliza,v=Math.hypot(s.vx,s.vz);d.t+=dt;if(v<5||d.t>1.8||naAgua(s.x,s.z)||(!inp.desliza&&d.t>.4)){s.desliza=null;s.rola=.35;return}
  const l=(s.vz*inp.mx-s.vx*inp.mz)/v,a=l*1.9*dt,c=Math.cos(a),q=Math.sin(a),k=Math.max(0,v-(3+v*.12)*dt)/v,x=s.vx,z=s.vz;s.vx=(x*c+z*q)*k;s.vz=(z*c-x*q)*k}
function pousa(s,inp){const q=-s.vy,v=Math.hypot(s.vx,s.vz),agua=s.y<2&&naAgua(s.x,s.z);if(s.folha&&!agua)return Plana.pousou(s);if(q<6||s.giro||s.bola||agua)return;
  if(s.heroi==='parafuso'&&!inp.desliza&&!(s.preDes>0)&&q>9){s.ground=true;const m=Turbina.emMetal(s);s.ground=false;if(m){s.vx*=.15;s.vz*=.15;s.pousou=.4;s.events.push('imanta');return}}
  if((s.preDes||0)>0||inp.desliza){const certo=s.preDes>0&&q>9,m=Math.hypot(inp.mx,inp.mz),x=v>3?s.vx/v:m>.2?inp.mx/m:0,z=v>3?s.vz/v:m>.2?inp.mz/m:0;if(x||z){const n=Math.min(30,Math.max(v,Math.min(v+q*(certo?.45:.25),certo?28:22)));s.vx=x*n;s.vz=z*n;if(n>5){s.desliza={t:0};s.tDes=1.1}}
    s.preDes=0;s.events.push(certo?'cravado':'deslizou');return}
  if(q>25&&v<13){s.pousou=.55;s.events.push('impacto')}}
export function step(s,inp,dt){
  if(s.vento&&!s.ground&&!s.climb){s.vx+=s.vento.x*dt;s.vz+=s.vento.z*dt}
  if(!cidade&&building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes.length<2)return passo(s,inp,dt);
  const x=s.x,y=s.y,z=s.z,k=s.k,at=s.ativo;passo(s,inp,dt);if(!preso(s))return;
  if(s.k>k){s.k=k;s.ativo=at} // sem espaço para crescer
  s.x=x;s.y=y;s.z=z;s.vx=s.vz=0;s.vy=Math.min(0,s.vy);s.climb=s.wall=null;s.wallT=0;s.lock=.2;s.ground=s.y-HALF*s.k<.01}
function passo(s,inp,dt){
  poder(s,inp,dt);if(s.heroi==='vagalume')Fios.botoes(s,inp,dt);else if(s.heroi==='parafuso'||s.heroi==='dobra'){const c=!s.ground&&!s.climb&&corrente(s.x,s.z,s.y);if(c&&!s.corrente)s.events.push('corrente');s.corrente=c;if(s.heroi==='parafuso')Turbina.botoes(s,inp,dt);else Plana.botoes(s,inp,dt)}if(s.tensao)inp={...inp,mx:0,mz:0,jump:false,hold:false};const{mx,mz}=inp;const H=HALF*s.k,R=RAD*s.k,mini=s.k<1,he=s.heroi;s.lock=Math.max(0,s.lock-dt);s.wallT=Math.max(0,s.wallT-dt);if(!s.wallT)s.wall=null;
  s.coiote=Math.max(0,s.coiote-dt);s.rola=Math.max(0,s.rola-dt);if(he==='parafuso')s.metal=(s.ground||!!s.climb)&&Turbina.emMetal(s);
  if(s.giro){if(s.rope||s.climb||s.wall)s.giro=null;else if((s.giro.t+=dt)>=DUR){s.girou=s.giro.nome;s.giro=null;s.events.push('girou')}}
  // apertou Pulo um instante antes de tocar o chão: o pulo sai quando tocar
  const cedo=inp.jump&&!s.ground&&!s.wall&&!s.rope&&!s.duplo&&s.coiote<=0&&s.vy<-2&&s.y-H-piso_(s)<Math.min(2.6,-s.vy*.14);
  if(inp.jump&&!cedo){inp.jump=false;
    if(s.ground||(s.coiote>0&&!s.wall&&!s.rope)){const longo=s.desliza&&s.desliza.t>.12;s.coiote=0;s.ground=false;s.desliza=null;s.vy=he==='mare'&&s.ativo?18:longo?13.5:11.5;s.lock=.16;s.duplo=mini;s.events.push('pulo');if(longo){const v=Math.hypot(s.vx,s.vz),k=Math.min(1.2,30/(v||1));if(k>1){s.vx*=k;s.vz*=k}s.events.push('longo')}}
    else if(s.wall&&!s.rope){const j=he==='mare'&&s.ativo?1.6:1;s.climb=null;s.vx+=s.wall.x*11*j;s.vz+=s.wall.z*11*j;s.vy=11*j;s.lock=.2;s.wall=null;s.wallT=0;s.events.push('pulo','salto')}
    else if(s.duplo&&!s.rope){s.duplo=false;s.vy=13;s.lock=.12;s.events.push('pulo')}
    else if(!s.rope&&!s.giro&&!s.climb)gira(s,inp)}
  if(s.rope&&!inp.hold){s.rope=null;s.events.push('solta');
    // soltar na subida, com velocidade, dá um impulso
    const v=Math.hypot(s.vx,s.vy,s.vz);if(v>15&&s.vy>v*.3&&s.vy<v*.88){const k=Math.max(1,Math.min(1.12,VMAX/v));s.vx*=k;s.vy*=k;s.vz*=k;s.events.push('perfeita')}}
  if(he==='vagalume'&&!s.ground&&inp.hold&&!s.rope&&!s.puxao&&s.lock<=0){const f=rumo(s,inp),a=pick(s,...f);if(a)amarra(s,a,f)}
  if(s.climb){s.corre=0;s.correndo=false;climb(s,inp,dt);lanterns(s);return}
  deslizar(s,inp,dt);
  const oldFeet=s.y-H;s.correT=Math.max(0,(s.correT||0)-dt);if(!s.correT)s.correndo=false;if(s.ground||s.rope)s.corre=0;
  if(s.ground&&s.desliza)escorrega(s,inp,dt);
  else if(s.ground){
    const sp=s.ativo&&he==='mare'?30:naAgua(s.x,s.z)?Math.min(cidade?6:3.5,inp.run||7):inp.run||7;let ax=mx*sp-s.vx,az=mz*sp-s.vz;const m=Math.hypot(ax,az),k=Math.min(1,(s.rola>0&&Math.hypot(s.vx,s.vz)>sp?16:60)*dt/(m||1));
    s.vx+=ax*k;s.vz+=az*k;const w=s.walk;s.walk+=Math.hypot(s.vx,s.vz)*dt/1.5;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('passo');
  }else if(s.puxao)Fios.voa(s,inp,dt);
  else{
    s.vy-=G*(mini?.7:1)*(s.correndo?0:1)*dt;if(s.mergulho)Fios.cai(s,inp,dt);if(mini&&!s.bola&&s.vy<-11)s.vy=-11;
    if(s.rope){const r=s.rope,o=r.p||r.a,dx=s.x-o.x,dy=s.y-o.y,dz=s.z-o.z,d=Math.hypot(dx,dy,dz)||1;
      if(dy<0){const n=(mx*dx+mz*dz)/d;let px=mx-n*dx/d,py=-n*dy/d,pz=mz-n*dz/d;
        const go=(s.vx*mx+s.vz*mz>-1.5?10:3);s.vx+=px*go*dt;s.vy+=py*go*dt;s.vz+=pz*go*dt}
      {const l=s.vz*mx-s.vx*mz,q=Math.min(1,1.6*dt)*l;s.vz-=q*mx;s.vx+=q*mz} // o balanço endireita para o lado do joystick
      const k=1-.1*dt;s.vx*=k;s.vy*=k;s.vz*=k;
      const goal=Math.max(6,o.y-HALF-2);if(r.L>goal)r.L=Math.max(goal,r.L-14*dt)
    }else{const v=s.vx*mx+s.vz*mz;const solto=s.bola||he==='mola'||he==='esquilo'||he==='pintinho',ac=(solto?24:he==='vagalume'?13:17)*dt;if(v<(solto?19:14)){s.vx+=mx*ac;s.vz+=mz*ac} // sem cabo, vira melhor no ar
      if(solto&&(mx||mz)){const l=s.vz*mx-s.vx*mz,q=Math.min(1,1.5*dt)*l;s.vz-=q*mx;s.vx+=q*mz}}
    const v=Math.hypot(s.vx,s.vy,s.vz);const lim=s.lim||VMAX;if(v>lim){const k=lim/v;s.vx*=k;s.vy*=k;s.vz*=k}
    if(s.rope&&++s.rope.n%6===0){s.rope.tapa=clear(s,s.rope.a,near(s.x,s.z,REACH))<.97?s.rope.tapa+1:0;if(s.rope.tapa>3){s.rope=null;s.lock=.12;s.events.push('partiu')}} // algo sólido entrou no meio do fio
    if(he==='parafuso')Turbina.voa(s,inp,dt,TETO);
    if(he==='dobra')Plana.voa(s,inp,dt,TETO);
    if(s.ativo&&he==='galinha'&&s.vy<-5){s.vy+=(-4.4-s.vy)*Math.min(1,22*dt);const q=Math.min(1,1.1*dt);if(mx||mz){s.vx+=(mx*17-s.vx)*q;s.vz+=(mz*17-s.vz)*q}}
    if(s.wall&&!s.rope&&!s.puxao&&s.vy<-4)s.vy+=(-4-s.vy)*Math.min(1,30*dt);
  }
  s.x+=s.vx*dt;s.z+=s.vz*dt;if(!s.ground)s.y+=s.vy*dt;
  if(s.rope){const r=s.rope,o=r.p||r.a,dx=s.x-o.x,dy=s.y-o.y,dz=s.z-o.z,d=Math.hypot(dx,dy,dz);
    if(d>r.L){const nx=dx/d,ny=dy/d,nz=dz/d,vr=s.vx*nx+s.vy*ny+s.vz*nz;
      s.x=o.x+nx*r.L;s.y=o.y+ny*r.L;s.z=o.z+nz*r.L;if(vr>0){s.vx-=vr*nx;s.vy-=vr*ny;s.vz-=vr*nz}}}
  // colisão com o prédio mais perto e com a rua
  let floor=s.y-H<=0?0:null;
  for(const b of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){
    const dx=s.x-b.cx,dz=s.z-b.cz,ox=b.hx+R-Math.abs(dx),oz=b.hz+R-Math.abs(dz),feet=s.y-H;
    if(ox>0&&oz>0&&feet<=b.h&&(!b.y0||s.y+H>b.y0)){
      if(oldFeet>=b.h-.45&&s.vy<=0.01)floor=Math.max(floor??0,b.h);
      else if(b.y0&&oldFeet+2*H<=b.y0+.4&&s.vy>=0&&!s.ground){s.y=b.y0-H-.01;s.vy=0} // bateu a cabeça
      else{const n={x:0,z:0,p:b};if(ox<oz){n.x=Math.sign(dx)||1;s.x+=n.x*ox;const v=s.vx*n.x;if(v<0)s.vx-=v*n.x}
        else{n.z=Math.sign(dz)||1;s.z+=n.z*oz;const v=s.vz*n.z;if(v<0)s.vz-=v*n.z}
        const into=-(mx*n.x+mz*n.z),tg=s.vx*-n.z+s.vz*n.x,it=(mx*-n.z+mz*n.x)*Math.sign(tg);
        // rápido e quase de lado: corre pela parede por pouco mais de um segundo
        if(!s.ground&&!s.rope&&!s.puxao&&!s.mergulho&&!s.bola&&!s.ativo&&Math.abs(tg)>8&&it>.6&&into<.75&&(s.corre||0)<1.3&&s.vy>-16&&s.y-H>1&&s.y-H<b.h-1){s.corre=(s.corre||0)+dt;if(s.corre>.3&&s.corre-dt<=.3)s.events.push('correu');s.correndo=true;s.correT=.06;s.vy+=(3-s.corre*4.5-s.vy)*Math.min(1,9*dt);
          const v=Math.min(24,Math.max(14,Math.abs(tg)))*Math.sign(tg);s.vx=-n.z*v-n.x*1.5;s.vz=n.x*v-n.z*1.5;s.wall=n;s.wallT=.18;const w=s.walk;s.walk+=Math.abs(v)*dt/1.5;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('passo');continue}
        s.push=s.ground&&into>.7?s.push+dt:0;
        if(!s.ground){if(!s.wall)s.events.push('parede');s.wall=n;s.wallT=.18}
        if(!s.rope&&!s.puxao&&s.lock<=0&&(s.ground?s.push>.15:into>.5||s.agarra>0)){s.climb=s.wall=n;s.ground=false;s.push=0;s.vy=Math.max(-3,Math.min(5,s.vy));s.y=Math.max(H,s.y+.02);s.events.push('ima');lanterns(s);return}}
    }else if(s.wall?.p===b&&!s.rope&&!s.ground&&feet<b.h&&Math.hypot(s.vx,s.vz)<6&&(s.wall.x?ox>-.08&&oz>0:oz>-.08&&ox>0))s.wallT=.18}
  {const M=miudos(Math.round(s.x/CELL),Math.round(s.z/CELL));let bate=0;if(M.length)for(const m of M){const t=Sol.toca(m,s.x,s.z,s.y-H,s.y+H,R);if(!t)continue;
      if(!t.muro&&oldFeet>=t.topo-.5&&s.vy<=.01){if(s.y-H<=t.topo+.02)floor=Math.max(floor??0,t.topo);continue} // em cima, ou um degrau baixo
      if(m.y0>.3&&oldFeet+2*H<=m.y0+.4&&s.vy>=0&&!s.ground){s.y=m.y0-H-.01;s.vy=0;continue}
      if(s.puxao||s.wall?.p)continue; // puxado pelo cabo ou rente a uma parede: passa ao lado
      s.x+=t.nx*t.sai;s.z+=t.nz*t.sai;const v=s.vx*t.nx+s.vz*t.nz,fino=m.t==='c'&&m.a<.7;
      if(v<0){const q=Math.hypot(s.vx,s.vz);s.vx-=v*t.nx;s.vz-=v*t.nz;if(fino&&q>9){let e=Math.hypot(s.vx,s.vz);if(e<.5){s.vx=-t.nz;s.vz=t.nx;e=1}s.vx*=q*.88/e;s.vz*=q*.88/e}} // poste no caminho: desvia sem perder o embalo
      const sobe=t.topo-(s.y-H);if(-(mx*t.nx+mz*t.nz)>.6&&!fino&&m.t!=='l'){if(sobe<5&&!t.muro)bate=Math.max(bate,sobe);else if(!s.rope){s.ground=false;floor=null;s.vy=Math.max(s.vy,5.5)}}} // alto demais para um pulo: sobe agarrando
    // empurrando contra algo baixo: pula para cima dele
    s.galga=bate?(s.galga||0)+dt:0;if(s.galga>.14&&s.vy<3&&!s.rope&&s.lock<=0){s.vy=Math.sqrt(2*G*(mini&&!s.bola?.7:1)*(bate+.55));s.ground=false;floor=null;s.galga=0;s.lock=.1;s.events.push('pulo')}}
  if(floor!==null){if(s.rope){s.y=Math.max(s.y,floor+H);if(s.vy<0)s.vy=0}
    else if(s.vy<=0&&s.puxao){s.y=floor+H;s.vy=0} // puxado rente ao chão: desliza, não pousa
    else if(s.vy<=0){if(!s.ground){s.impacto=-s.vy;if(s.vy<-6)s.events.push('pouso');pousa(s,inp);
      if(s.giro){if(s.giro.t>DUR*.72){s.girou=s.giro.nome;s.events.push('girou')}else{s.vx*=.35;s.vz*=.35;s.events.push('tombo')}s.giro=null}
      const vh=Math.hypot(s.vx,s.vz);if(vh>13&&s.vy<-9&&!s.desliza&&!s.pousou){s.rola=.5;s.events.push('rola')}}s.y=floor+H;s.vy=0;s.ground=true;s.wall=null;s.wallT=0}}
  else if(s.ground){s.ground=false;s.coiote=.12}
  lanterns(s);
}
function lanterns(s){
  for(const q of near(s.x,s.z,6)){const l=q.lantern;if(l&&!s.lit.has(q.k)&&Math.hypot(l.x-s.x,l.y-s.y,l.z-s.z)<5){s.lit.add(q.k);s.events.push('lanterna')}}
}
