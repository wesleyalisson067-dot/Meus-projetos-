// Manobras, combos e pontos por habilidade. Sem tela, para poder ser testado.
import {CELL,HALF,RAD,building} from './core.js';
export const VALOR={'Cabo':10,'Impulso':10,'Puxão':30,'Lançamento':45,'Corrida na parede':35,'Engate':50,'Deslizamento':25,'Salto longo':40,'Pouso de impacto':40,'Pouso deslizante':35,'Pouso perfeito':70,'Atalho':60,'Turbo':20,'Retomada':55,'Pouso magnético':40,'Corrente de ar':25,'Embalo':55,'Curva fechada':25,'Pouso de folha':40,'Pouso certeiro':90,'Térmica':45,'Troca rápida':20,'Salto da parede':25,'Lanterna':30,'Soltura perfeita':40,'Rolamento':30,'Raspão':50,'Rasante':60,'Mergulho':80,'Nas alturas':80,'Pirueta':50,'Mortal':60,'Mortal de costas':70,'Parafuso':65};
export const TEMPO=3.2,MULT_MAX=10;
export const novo=()=>({pts:0,mult:1,n:0,t:0,usos:{},tipos:0,topo:0,soltou:9,perto:0,baixo:0,alto:false,q:0,total:0,melhor:0,feitas:{},giros:0});
const zera=c=>{c.pts=0;c.mult=1;c.n=0;c.t=0;c.usos={};c.tipos=0};
export const nivelCombo=p=>p>=6000?'Lendário!':p>=2500?'Incrível!':p>=1000?'Ótimo!':p>=300?'Muito bom!':'';
// Repetir a mesma manobra vale cada vez menos; variar aumenta o multiplicador.
export function soma(c,nome,out){const u=c.usos[nome]||0;c.usos[nome]=u+1;if(!u)c.tipos++;
  const p=Math.max(2,Math.round(VALOR[nome]*Math.pow(.6,u)));c.pts+=p;c.n++;c.mult=Math.min(MULT_MAX,Math.max(1,c.tipos-1)+Math.floor(c.n/8));c.t=TEMPO;c.feitas[nome]=(c.feitas[nome]||0)+1;
  out.push({t:'manobra',nome,p})}
export function fecha(c,out,perda=1){if(!c.n)return;const p=Math.round(c.pts*c.mult*perda),r={t:perda<1?'tombo':'combo',p,n:c.n,mult:c.mult};zera(c);c.total+=p;if(p>c.melhor){c.melhor=p;r.recorde=true}out.push(r)}
// distância até a parede mais próxima, na altura do herói
export function parede(s){let m=99;for(const b of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){if(s.y>b.h||s.y<(b.y0||0))continue;
  const dx=Math.abs(s.x-b.cx)-b.hx,dz=Math.abs(s.z-b.cz)-b.hz;m=Math.min(m,Math.hypot(Math.max(0,dx),Math.max(0,dz)))}return m-RAD*s.k}
export function tick(c,s,ev,dt){const out=[],v=Math.hypot(s.vx,s.vy,s.vz),ar=!s.ground&&!s.climb;
  c.soltou+=dt;
  for(const e of ev){
    if(e==='cabo'||e==='poder'){soma(c,e==='cabo'?'Cabo':'Impulso',out);if(e==='cabo'&&c.soltou<.55)soma(c,'Troca rápida',out);if(c.topo-s.y>28)soma(c,'Mergulho',out);c.topo=s.y}
    else if(e==='solta')c.soltou=0;
    else if(e==='chegou')soma(c,'Puxão',out);else if(e==='lanca')soma(c,'Lançamento',out);else if(e==='correu')soma(c,'Corrida na parede',out);else if(e==='engate')soma(c,'Engate',out);else if(e==='desliza')soma(c,'Deslizamento',out);else if(e==='longo')soma(c,'Salto longo',out);else if(e==='impacto')soma(c,'Pouso de impacto',out);else if(e==='deslizou')soma(c,'Pouso deslizante',out);else if(e==='cravado')soma(c,'Pouso perfeito',out);
    else if(e==='turbo')soma(c,'Turbo',out);else if(e==='retomada')soma(c,'Retomada',out);else if(e==='imanta')soma(c,'Pouso magnético',out);else if(e==='corrente')soma(c,'Corrente de ar',out);else if(e==='embalo')soma(c,'Embalo',out);else if(e==='curva')soma(c,'Curva fechada',out);else if(e==='folha')soma(c,'Pouso de folha',out);else if(e==='certeira')soma(c,'Pouso certeiro',out);else if(e==='termica')soma(c,'Térmica',out);
    else if(e==='perfeita')soma(c,'Soltura perfeita',out);
    else if(e==='salto')soma(c,'Salto da parede',out);
    else if(e==='rola'){if(c.n)soma(c,'Rolamento',out)}
    else if(e==='lanterna'){if(c.n||ar)soma(c,'Lanterna',out)}
    else if(e==='girou'){c.giros++;soma(c,s.girou||'Pirueta',out)}
    else if(e==='tombo')fecha(c,out,.5);
    else if(e==='buzina')fecha(c,out)}
  {const b=building(Math.round(s.x/CELL),Math.round(s.z/CELL)),o=b.vao,d=o&&o.tipo!=='sala'&&s.y>o.y&&s.y<o.y+o.g&&Math.abs(s.x-b.cx)<b.hx&&Math.abs(s.z-b.cz)<b.hz;
    if(d){c.dentro=(c.dentro||0)+Math.hypot(s.vx,s.vz)*dt;c.dt=(c.dt||0)+dt}else if(c.dentro){if(c.dentro>7&&c.dentro/c.dt>9&&s.y>o?.y-3)soma(c,'Atalho',out);c.dentro=c.dt=0}} // atravessou um prédio por dentro, sem parar
  if(ar){c.topo=s.rope||s.ativo||s.turbo||s.parado?s.y:Math.max(c.topo,s.y);
    // perto da parede e rápido, sem encostar
    if(++c.q%4===0){const d=v>18&&!s.wall?parede(s):99;if(d<1.25)c.perto=Math.max(c.perto,v);else{if(c.perto&&d>1.6&&!s.wall)soma(c,'Raspão',out);if(d>1.6||s.wall)c.perto=0}}
    if(s.wall)c.perto=0;
    if(s.y<HALF+2.6&&v>17){c.baixo+=dt;if(c.baixo>.3&&c.baixo-dt<=.3)soma(c,'Rasante',out)}else c.baixo=0;
    if(s.y>130&&!s.ativo&&!s.turbo&&!s.parado&&!s.corrente&&!c.alto){c.alto=true;soma(c,'Nas alturas',out)}
  }else{c.topo=s.y;c.perto=c.baixo=0}
  if(s.y<90)c.alto=false;
  if(c.n){c.t-=dt*(ar?.45:s.climb?.8:1.3);if(c.t<=0)fecha(c,out)}
  return out}
