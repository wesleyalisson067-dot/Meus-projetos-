// Fantasma da melhor partida das Fases: grava o caminho e o tempo em cada arco, e devolve a posição em qualquer instante.
const CHAVE='vagalume3d-fantasmas-2',PASSO=.2,MAX=80,LONGO=600;
export function abre(ls){let L={};try{const o=JSON.parse(ls.getItem(CHAVE)||'{}');if(o&&typeof o==='object')for(const k in o){const g=o[k];if(/^\d+:\d+$/.test(k)&&g&&g.t>0&&Array.isArray(g.p)&&g.p.length%3===0&&g.p.length>=6&&g.p.every(Number.isFinite)&&Array.isArray(g.a))L[k]=g}}catch(e){}
  return{pega:(b,n)=>L[b+':'+n]||null,
    // só guarda se for melhor que o fantasma atual; se faltar espaço, os mais antigos saem
    guarda(b,n,g){const k=b+':'+n;if(L[k]&&L[k].t<=g.t)return false;delete L[k];L[k]=g;const c=Object.keys(L);while(c.length>MAX)delete L[c.shift()];
      for(;;){try{ls.setItem(CHAVE,JSON.stringify(L));return true}catch(e){const v=c.shift();if(!v||v===k)return false;delete L[v]}}}}}
export const grava=h=>({h,p:[],a:[],u:[0,0,0]});
// Posições em decímetros, guardadas como diferença da anterior para ocupar pouco.
export function anota(g,s,tempo){while(g.p.length/3*PASSO<=tempo&&g.p.length/3*PASSO<LONGO){const q=[s.x,s.y,s.z].map(v=>Math.round(v*10));g.p.push(q[0]-g.u[0],q[1]-g.u[1],q[2]-g.u[2]);g.u=q}}
export const fecha=(g,t)=>({t:+t.toFixed(2),h:g.h,p:g.p,a:g.a.map(v=>+v.toFixed(2))});
export function toca(g){const P=[];let x=0,y=0,z=0;for(let i=0;i<g.p.length;i+=3)P.push([(x+=g.p[i])/10,(y+=g.p[i+1])/10,(z+=g.p[i+2])/10]);
  return{h:g.h,t:g.t,a:g.a,em(t){const f=Math.max(0,Math.min(P.length-1,t/PASSO)),i=Math.floor(f),k=f-i,a=P[i],b=P[Math.min(i+1,P.length-1)];return[0,1,2].map(e=>a[e]+(b[e]-a[e])*k)}}}
