// Animações que o herói faz parado: função pura do tempo, igual para os nove. Ângulos em radianos; frente é positivo.
// Batidas próprias, escritas aqui: nenhuma música de outra pessoa é tocada.
export const DANCAS=[{id:'jamal',nome:'Passinho do Jamal'},{id:'frevo',nome:'Frevo'},{id:'forro',nome:'Forró'},{id:'robo',nome:'Robô'},{id:'vitoria',nome:'Comemorar'},{id:'acenar',nome:'Acenar'},{id:'sentar',nome:'Sentar'}];
// 16 passos por compasso: b bumbo, c caixa, h chimbal, n notas (grau MIDI por passo)
export const SOM={jamal:{bpm:130,b:[0,6,10],c:[3,6,11,14],h:[0,2,4,6,8,10,12,14],n:{0:57,3:57,6:60,8:62,11:60,14:55}},frevo:{bpm:148,b:[0,4,8,12],c:[0,2,3,4,6,7,8,10,11,12,13,14],h:[],n:{0:67,2:71,4:74,6:71,8:76,10:74,12:71,14:69}},forro:{bpm:112,b:[0,3,8,11],c:[6,14],h:[0,2,3,6,8,10,11,14],n:{0:62,3:66,6:69,8:67,11:66,14:64}},robo:{bpm:110,b:[0,8],c:[4,12],h:[2,6,10,14],n:{0:45,2:57,6:52,8:45,11:60,14:52}},vitoria:{bpm:126,b:[0,4,8,12],c:[4,12],h:[2,6,10,14],n:{0:60,2:64,4:67,8:72,10:67,12:72}}};
const PI=Math.PI,sin=Math.sin,cos=Math.cos,cl=x=>Math.max(0,Math.min(1,x)),sua=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
export const PASSOS=[0,1,2,2.5,3]; // um, dois, um-dois-três
const PERNA=.33;
export function quadro(id,t){const q={aL:[0,-.12,.15],aR:[0,.12,.15],lL:[0,-.05,0],lR:[0,.05,0],x:0,y:0,rx:0,ry:0,rz:0},S=SOM[id],B=S?60/S.bpm:.5,b=t/B;let chao=true;
  if(id==='jamal'){const c=Math.floor(b/4),u=b-c*4,d=c%2?-1:1,pes=[d,-d,d,-d,d,-d],T=[...PASSOS,4]; // cinco pisadas: o compasso seguinte começa com o outro pé
    const sobe={'-1':0,1:0};let quadril=d;T.forEach((a,i)=>{const larg=i===3||i===4?.42:.62,x=(u-a+larg)/larg;if(x>0&&x<1)sobe[pes[i]]=Math.max(sobe[pes[i]],sin(x*PI));quadril=mix(quadril,-pes[i],sua((u-a+.3)/.45))}); // o quadril vai para o lado contrário do pé
    for(const[l,f]of[['lL',-1],['lR',1]]){const s=sobe[f];q[l]=[.2+.72*s,f*(.09+.1*s),-.4-1.15*s]}
    q.x=mix(-d,d,sua((u-1.7)/1.6))*.36+quadril*.05;q.rz=-quadril*.13;q.ry=quadril*.24;q.rx=-.06;
    const m=quadril;q.aL=[.62+.62*m,-.2-.22*Math.abs(m),1.35-.35*m];q.aR=[.62-.62*m,.2+.22*Math.abs(m),1.35+.35*m];q.pes=sobe}
  else if(id==='frevo'){const c=Math.floor(b/1),u=b-c,f=c%2?1:-1,k=sin(u*PI),g=Math.floor(b/8)%2;for(const[l,e]of[['lL',-1],['lR',1]])q[l]=e===f?(g?[1.25*k+.15,e*(.1+.35*k),-.9*(1-k)-.1]:[.3+.5*k,e*(.15+.55*k),-1.3+.9*k]):[.55,e*.12,-1.1];
    q.aL=[2.5+.3*sin(b*PI),-.5,.5];q.aR=[1.2+.5*cos(b*PI),1.0,.9];q.ry=sin(b*PI/4)*.7;q.rz=f*.1*k;q.pulo=.12*k}
  else if(id==='forro'){const w=sin(b*PI/2),k=Math.abs(cos(b*PI));for(const[l,e]of[['lL',-1],['lR',1]]){const s=cl(e*cos(b*PI/2))*(1-k*.5);q[l]=[.15+.45*s,e*.08,-.3-.75*s]}q.x=w*.3;q.rz=-w*.1;q.ry=b*PI/8;q.aL=[1.45,.25,.55];q.aR=[.95,-.25,1.35]}
  else if(id==='robo'){const n=Math.floor(b),u=sua((b-n)*4.5),P=[[1.5,0,1.5,-.2,0,0],[.2,0,1.5,1.5,0,1.5],[0,1.45,1.5,0,1.45,-1.4],[1.55,0,0,1.55,0,0],[0,1.45,-1.4,0,1.45,1.5],[2.8,.2,0,.1,.1,1.5]],a=P[(n+5)%6],z=P[n%6],v=i=>mix(a[i],z[i],u);q.aL=[v(0),-v(1),v(2)];q.aR=[v(3),v(4),v(5)];q.ry=mix(((n+3)%4-1.5)*.3,(n%4-1.5)*.3,u);q.lL=[.1,-.1,-.2*(n%2)];q.lR=[.1,.1,-.2*(1-n%2)]}
  else if(id==='vitoria'){const u=b/2%1,k=u<.6?sin(u/.6*PI):0,a=u<.6?0:sin((u-.6)/.4*PI);q.pulo=.75*k;q.aL=[2.95,-.35-.25*k,.2+.5*a];q.aR=[2.95,.35+.25*k,.2+.5*a];q.lL=[.1+.5*k+.55*a,-.14,-.2-1*k-1.1*a];q.lR=[.1+.2*k+.55*a,.14,-.2-1.3*k-1.1*a];q.ry=Math.floor(b/2)%4===3?sua(u/.6)*PI*2:0}
  else if(id==='acenar'){q.aR=[2.75,.42+.34*sin(t*9),.25];q.rz=.06;q.ry=.1*sin(t*2);q.lL=[.02,-.07,0];q.lR=[.1,.09,-.2]}
  else if(id==='sentar'){const m=sin(t*1.7)*.05;q.lL=[1.52,-.16,-.12];q.lR=[1.52,.16,-.5+m];q.aL=[-.55,-.3,.05];q.aR=[-.55,.3,.05];q.rx=.16+m*.4;q.y=-.6;chao=false}
  // o pé mais baixo fica no chão
  if(chao){const al=p=>PERNA*cos(p[0])*cos(p[1])+PERNA*cos(p[0]+p[2])*cos(p[1]);q.y=Math.max(al(q.lL),al(q.lR))-.66+(q.pulo||0)}
  return q}
export const passo=(id,k)=>{const s=SOM[id];if(!s)return null;const q=k%16;return{bumbo:s.b.includes(q),caixa:s.c.includes(q),chimbal:s.h.includes(q),nota:s.n[q]||0}};
export const dur16=id=>SOM[id]?60/SOM[id].bpm/4:0;
