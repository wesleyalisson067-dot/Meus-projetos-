// Progressão: XP, níveis, conquistas, missões do dia, segredos, visuais e ranking do aparelho.
// Nada é sorteado nem vendido, e faltar um dia não tira nada de ninguém.
import {CELL,HALF,rnd,building,rua,cidade,near} from './core.js';
export const STATS=['cabos','entregas','lanternas','segredos','estrelas','manobras','perfeitas','raspoes','rasantes','mergulhos','corridas','fases','metros','nivelCombo','altura','mapas','missoes','ima','desafios','medalhas','secretas','atalhos'];
export const base=()=>({v:1,aula:false,melhorCombo:0,manobras:0,quedas:0,xp:0,migrado:false,stats:Object.fromEntries(STATS.map(k=>[k,0])),conq:{},dia:{d:'',m:[],bonus:false},seg:{},sec:{},traje:{},rastro:'heroi',rank:[],visitas:{},medalhas:{},desafios:{}});
export const custo=n=>120+60*(n-1);
export function nivel(xp){let n=1,r=xp;while(r>=custo(n)&&n<99){r-=custo(n);n++}return{n,tem:Math.floor(r),falta:custo(n)}}

export const TRAJES=[{id:0,nome:'Original',nv:1},{id:1,nome:'Aurora',nv:2,h:.45},{id:2,nome:'Coral',nv:4,h:-.13},{id:3,nome:'Meia-noite',nv:6,H:.65,s:.8,l:.55},{id:4,nome:'Geada',nv:9,H:.56,s:.45,L:.8},{id:5,nome:'Dourado',nv:13,H:.115,s:1.1}];
export const RASTROS=[{id:'heroi',nome:'Do herói',nv:1},{id:'menta',nome:'Menta',nv:3,cor:'#5ff0c0'},{id:'rosa',nome:'Rosa',nv:5,cor:'#ff6fb8'},{id:'brasa',nome:'Brasa',nv:7,cor:'#ff6a2c'},{id:'iris',nome:'Arco-íris',nv:10,cor:null}];
export const NV_MOLA=3;
export const premios=n=>[...TRAJES.filter(t=>t.nv===n&&t.id).map(t=>'Traje '+t.nome),...RASTROS.filter(t=>t.nv===n&&t.id!=='heroi').map(t=>'Rastro '+t.nome),...(n===NV_MOLA?['Herói Mola']:[]),...(n===5?['Cidade Neônia']:[])];

const C=(id,nome,txt,stat,n)=>({id,nome,txt,stat,n});
export const CONQUISTAS=[C('c1','Primeiro impulso','Faça 1 soltura perfeita com o Vagalume','perfeitas',1),C('c2','Pêndulo afinado','Faça 100 solturas perfeitas com o Vagalume','perfeitas',100),C('c3','Vai e vem','Use o cabo ou um poder 500 vezes','cabos',500),C('c4','Rede de luz','Use o cabo ou um poder 5.000 vezes','cabos',5000),
 C('c5','Cambalhota','Complete 10 manobras no ar','manobras',10),C('c6','Acrobata','Complete 300 manobras no ar','manobras',300),C('c7','Por um triz','Passe raspando em 25 paredes','raspoes',25),C('c8','Rente ao chão','Faça 25 rasantes','rasantes',25),C('c9','Sem paraquedas','Faça 20 mergulhos','mergulhos',20),
 C('c10','Bom de combo','Feche um combo de 1.000 pontos','nivelCombo',1000),C('c11','Incrível','Feche um combo de 2.500 pontos','nivelCombo',2500),C('c12','Lenda da cidade','Feche um combo de 6.000 pontos','nivelCombo',6000),
 C('c13','Primeira entrega','Faça 1 entrega na Corrida','entregas',1),C('c14','Carteiro de confiança','Faça 100 entregas','entregas',100),C('c15','Doze voltas','Termine 12 fases','fases',12),C('c16','Constelação','Junte 36 estrelas','estrelas',36),C('c17','Céu inteiro','Junte 150 estrelas','estrelas',150),
 C('c18','Quem procura','Ache 1 vaga-lume dourado','segredos',1),C('c19','Olho de coruja','Ache 20 vaga-lumes dourados','segredos',20),C('c37','Porta entreaberta','Ache 1 área secreta','secretas',1),C('c38','Dono da chave','Ache 12 áreas secretas','secretas',12),C('c39','Cidade por dentro','Ache 40 áreas secretas','secretas',40),C('c40','Corta caminho','Atravesse 25 prédios por dentro','atalhos',25),C('c20','Colecionador','Ache 50 vaga-lumes dourados','segredos',50),C('c21','Acendedor','Acenda 60 lanternas','lanternas',60),
 C('c22','Viajante','Passeie por 7 mapas','mapas',7),C('c23','Volta ao mundo','Passeie por 14 mapas','mapas',14),C('c24','Maratona no ar','Percorra 42 km','metros',42000),C('c25','Nas nuvens','Chegue a 170 m de altura','altura',170),C('c26','Tarefa cumprida','Complete 10 missões do dia','missoes',10),C('c27','Desafiante','Termine 5 desafios','desafios',5),C('c28','Peito cheio','Junte 10 medalhas','medalhas',10),C('c29','Sala de troféus','Junte 60 medalhas','medalhas',60)];
const MISSOES=[['Use o cabo ou um poder 40 vezes','cabos',40],['Faça 12 solturas perfeitas com o Vagalume','perfeitas',12],['Complete 15 manobras no ar','manobras',15],['Passe raspando em 5 paredes','raspoes',5],['Faça 5 rasantes','rasantes',5],['Faça 4 mergulhos','mergulhos',4],['Faça 6 entregas na Corrida','entregas',6],['Termine 2 fases','fases',2],['Ache 1 vaga-lume dourado','segredos',1],['Acenda 5 lanternas','lanternas',5],['Percorra 3 km','metros',3000],['Feche um combo de 800 pontos','nivelCombo',800],['Suba 60 passos pelas paredes','ima',60],['Termine 1 desafio','desafios',1],['Ganhe 1 medalha','medalhas',1]];
const MAX=new Set(['nivelCombo','altura','mapas']); // valem o maior, não a soma
export const hoje=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// As três missões dependem só da data: todo mundo tem as mesmas, sem sorteio.
export function missoes(p,d=hoje()){if(p.dia.d===d&&p.dia.m.length===3&&p.dia.m.every(a=>MISSOES[a[0]]))return p.dia;const n=d.split('-').reduce((a,b)=>a*37+ +b,7),L=[];for(let k=0;L.length<3;k++){const i=Math.floor(rnd(n%99991,k,900)*MISSOES.length);if(!L.includes(i))L.push(i)}
  p.dia={d,m:L.map(i=>[i,0]),bonus:false};return p.dia}
export const missao=a=>{const[txt,stat,n]=MISSOES[a[0]];return{txt,stat,n,tem:Math.min(n,Math.floor(a[1])),ok:a[1]>=n}};
export function ganha(p,xp,out){const a=nivel(p.xp).n;p.xp+=Math.round(xp);const b=nivel(p.xp).n;for(let n=a+1;n<=b;n++)out.push({t:'nivel',n,premios:premios(n)})}
export function conta(p,stat,q=1,out=[],d=hoje()){const s=p.stats;s[stat]=MAX.has(stat)?Math.max(s[stat]||0,q):(s[stat]||0)+q;
  missoes(p,d);for(const a of p.dia.m){const m=missao(a);if(m.stat!==stat||m.ok)continue;a[1]=MAX.has(stat)?Math.max(a[1],q):a[1]+q;if(missao(a).ok){out.push({t:'missao',txt:m.txt});s.missoes++;ganha(p,80,out);
    if(!p.dia.bonus&&p.dia.m.every(x=>missao(x).ok)){p.dia.bonus=true;out.push({t:'todas'});ganha(p,100,out)}}}
  for(const c of CONQUISTAS)if((c.stat===stat||c.stat==='missoes')&&!p.conq[c.id]&&s[c.stat]>=c.n){p.conq[c.id]=1;out.push({t:'conquista',nome:c.nome,txt:c.txt});ganha(p,60,out)}
  return out}
export function rank(p,r){p.rank=[...p.rank.filter(x=>x&&Number.isFinite(x.p)),r].sort((a,b)=>b.p-a.p).slice(0,10);return p.rank.indexOf(r)+1}
// quem já jogava recebe XP pelas estrelas e pelos recordes que tinha
export function migra(p,progs,out=[]){if(p.migrado)return out;p.migrado=true;let e=0,r=0,f=0;for(const g of progs){e+=g.estrelas.reduce((a,b)=>a+b,0);f+=g.estrelas.filter(Boolean).length;r+=g.recorde}p.stats.estrelas=e;p.stats.fases=f;ganha(p,e*40+Math.min(600,r/10),out);return out}

// Cinco vaga-lumes dourados por mapa: telhados, paredes, cruzamentos e o alto dos pontos famosos.
export function segredos(){const L=[],usados=new Set(),r=(k,e)=>rnd(k*31+(cidade?7:3),k*17+11,700+e);
  const livre=q=>!near(q.x,q.z,12).some(n=>n.partes.some(p=>Math.abs(q.x-p.cx)<p.hx+.9&&Math.abs(q.z-p.cz)<p.hz+.9&&q.y<p.h+.9&&q.y>(p.y0||0)-.9));
  if(cidade)for(const m of cidade.marcos.filter(m=>!m.longe)){if(L.length>1)break;const q={x:(m.i+(m.n-1)/2)*CELL+m.pouso[0],y:m.pouso[1]+HALF+1.2,z:(m.j+(m.n-1)/2)*CELL+m.pouso[2],tipo:'marco'};if(livre(q))L.push(q)}
  for(let k=0;L.length<5&&k<400;k++){const a=r(k,1)*6.283,d=3+r(k,2)*6,i=Math.round(Math.cos(a)*d),j=Math.round(Math.sin(a)*d),c=i+','+j,b=building(i,j);if(usados.has(c)||b.aberto||b.marco||(cidade&&cidade.ter(i,j)>=2))continue;
    const tipo=['telhado','parede','cruzamento'][L.length%3];let q;
    if(tipo==='telhado')q={x:b.topo.cx+(r(k,3)<.5?-1:1)*(b.topo.hx-2.5),y:b.h+1.6,z:b.topo.cz+(r(k,4)<.5?-1:1)*(b.topo.hz-2.5)};
    else if(tipo==='parede'){const e=r(k,3)<.5?-1:1;q=r(k,4)<.5?{x:b.cx+e*(b.hx+1.6),y:b.h*.55,z:b.cz}:{x:b.cx,y:b.h*.55,z:b.cz+e*(b.hz+1.6)}}
    else q={x:i*CELL+22,y:13+r(k,5)*8,z:j*CELL+22};
    if(cidade&&tipo!=='telhado'&&!rua(q.x,q.z)&&tipo==='cruzamento')continue;
    if(!livre(q))continue;
    usados.add(c);L.push({...q,tipo})}
  return L}
export const achou=(L,lista,s,R=3.4)=>L.findIndex((q,i)=>!lista.includes(i)&&Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z)<R);
