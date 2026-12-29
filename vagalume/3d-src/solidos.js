// Corpo sólido das peças que não são prédio: telhados, torres, cúpulas, troncos, postes, carros parados, bancos, caixas.
// Cada uma guarda a forma de verdade: 'b' caixa (pode girar e afinar no topo), 'c' cilindro ou cone, 'e' elipsoide.
// {t,x,z,a,b,y0,y1,c,s,ka,kb}: a e b são meias larguras; c e s, o giro; ka e kb, quanto sobra da largura no topo.
export const forma=(t,x,z,a,b,y0,y1,ry=0,ka=1,kb=ka)=>({t,x,z,a,b,y0,y1,c:Math.cos(ry),s:Math.sin(ry),ka,kb,r:Math.hypot(a,b)*Math.max(1,ka,kb)});
// barra ou cilindro deitado ou inclinado, de um ponto a outro; e casca de revolução (arquibancadas, coberturas em anel)
export const barra=(x,y,z,X,Y,Z,r)=>({t:'l',x:(x+X)/2,z:(z+Z)/2,p:[x,y,z],q:[X,Y,Z],a:r,b:r,y0:Math.min(y,Y)-r,y1:Math.max(y,Y)+r,c:1,s:0,ka:1,kb:1,r:Math.hypot(X-x,Z-z)/2+r});
export const casca=(x,y,z,P)=>({t:'z',x,z,P:P.map(a=>[a[0],a[1]+y]),y0:y+Math.min(...P.map(a=>a[1]))-.05,y1:y+Math.max(...P.map(a=>a[1]))+.02,c:1,s:0,ka:1,kb:1,a:0,b:0,r:Math.max(...P.map(a=>a[0]))+.1});
function tocaBarra(m,x,z,pe,cab,R){const[ax,ay,az]=m.p,ux=m.q[0]-ax,uy=m.q[1]-ay,uz=m.q[2]-az;let best=null;
  for(const k of[.12,.5,.95]){const y=mix(pe,cab,k),l=ux*ux+uy*uy+uz*uz||1,t=Math.max(0,Math.min(1,((x-ax)*ux+(y-ay)*uy+(z-az)*uz)/l)),dy=y-ay-t*uy;if(Math.abs(dy)>=m.a+.1)continue;const X=ax+t*ux,Z=az+t*uz,d=Math.hypot(x-X,z-Z),e=Math.sqrt(Math.max(0,m.a*m.a-dy*dy)),sai=e+R-d;if(sai<=0||best&&best.sai>=sai)continue;best={nx:d>1e-3?(x-X)/d:1,nz:d>1e-3?(z-Z)/d:0,sai,topo:Math.abs(uy)<.3*Math.hypot(ux,uz)?ay+t*uy+Math.sqrt(Math.max(0,m.a*m.a-Math.min(d*d,m.a*m.a))):m.y1}}
  return best}
function tocaCasca(m,x,z,pe,cab,R){const d=Math.hypot(x-m.x,z-m.z)||1e-3;let topo=null,sai=0,lado=0;
  for(let i=1;i<m.P.length;i++){const[a,b]=m.P[i-1],[c,e]=m.P[i];
    if(Math.abs(c-a)>.01&&d>=Math.min(a,c)&&d<=Math.max(a,c)){const y=b+(e-b)*(d-a)/(c-a);if(y<=pe+.5&&y>=pe-.3&&(topo===null||y>topo))topo=y}
    let lo=pe+.55,hi=cab;if(Math.max(b,e)<lo||Math.min(b,e)>hi)continue;const na=y=>Math.abs(e-b)<.01?null:a+(c-a)*Math.max(0,Math.min(1,(y-b)/(e-b)));const r0=na(lo)??a,r1=na(hi)??c,p=Math.max(Math.min(r0,r1),Math.min(Math.max(r0,r1),d)),f=R-Math.abs(d-p);if(f>sai){sai=f;lado=d>=p?1:-1;if(d===p)lado=d>(r0+r1)/2?1:-1}}
  if(sai>0)return{nx:(x-m.x)/d*lado,nz:(z-m.z)/d*lado,sai,topo:topo??m.y1,muro:true};return topo===null?null:{nx:0,nz:0,sai:0,topo}}
const mix=(a,b,k)=>a+(b-a)*k;
// quanto da largura existe nesta altura
function corte(m,y){const k=Math.max(0,Math.min(1,(y-m.y0)/(m.y1-m.y0)));if(m.t==='e'){const v=(Math.max(m.y0,Math.min(m.y1,y))-m.cy)/m.ry;const q=Math.sqrt(Math.max(0,1-v*v));return[m.a*q,m.b*q]}return[m.a*mix(1,m.ka,k),m.b*mix(1,m.kb,k)]}
// altura da superfície de cima neste ponto (em coordenadas da peça)
function topo(m,u,v){
  if(m.t==='e'){const q=(u/m.a)**2+(v/m.b)**2;return Math.min(m.y1,m.cy+m.ry*Math.sqrt(Math.max(0,1-q)))}
  let k=1;if(m.t==='c'){const d=Math.hypot(u/m.a,v/m.b);if(m.ka<1&&d>m.ka)k=(1-d)/(1-m.ka)}
  else{if(m.ka<1&&Math.abs(u)>m.a*m.ka)k=Math.min(k,(1-Math.abs(u)/m.a)/(1-m.ka));if(m.kb<1&&Math.abs(v)>m.b*m.kb)k=Math.min(k,(1-Math.abs(v)/m.b)/(1-m.kb))}
  return m.y0+(m.y1-m.y0)*Math.max(0,Math.min(1,k))}
// Encosta o herói (cilindro de raio R, dos pés à cabeça) na peça. Devolve null, ou quanto sair, para que lado, e a altura do topo ali.
export function toca(m,x,z,pe,cab,R){const dx=x-m.x,dz=z-m.z;if(dx*dx+dz*dz>(m.r+R)**2||pe>m.y1+.015||cab<=m.y0)return null;if(m.t==='l')return tocaBarra(m,x,z,pe,cab,R);if(m.t==='z')return tocaCasca(m,x,z,pe,cab,R);
  const u=dx*m.c-dz*m.s,v=dx*m.s+dz*m.c,[a0,b0]=corte(m,Math.max(pe,m.y0)),[a1,b1]=corte(m,Math.min(cab,m.y1)),a=Math.max(a0,a1),b=Math.max(b0,b1);if(a<.01||b<.01)return null;let nu,nv,sai,pu,pv;
  if(m.t==='b'){pu=Math.max(-a,Math.min(a,u));pv=Math.max(-b,Math.min(b,v));const ou=a+R-Math.abs(u),ov=b+R-Math.abs(v);if(ou<=0||ov<=0)return null;const e=Math.hypot(u-pu,v-pv);if(e>=R)return null;
    if(ou<ov){nu=Math.sign(u)||1;nv=0;sai=ou}else{nu=0;nv=Math.sign(v)||1;sai=ov}}
  else{const d=Math.hypot(u,v),q=d>1e-4?1/Math.hypot(u/d/a,v/d/b):Math.min(a,b);if(d>=q+R)return null;nu=d>1e-4?u/d:1;nv=d>1e-4?v/d:0;sai=q+R-d;const k=Math.min(1,q/(d||1));pu=u*k;pv=v*k}
  return{nx:nu*m.c+nv*m.s,nz:-nu*m.s+nv*m.c,sai,topo:topo(m,pu*.999,pv*.999)}}
export function chao(L,x,z,y){let f=0;for(const m of L){const dx=x-m.x,dz=z-m.z;if(dx*dx+dz*dz>m.r*m.r||m.y0>y)continue;if(m.t==='l'||m.t==='z'){const t=toca(m,x,z,y-.25,y+.3,.05);if(t&&t.topo<=y&&t.topo>f)f=t.topo;continue}const u=dx*m.c-dz*m.s,v=dx*m.s+dz*m.c;if(m.t==='b'?Math.abs(u)>m.a||Math.abs(v)>m.b:(u/m.a)**2+(v/m.b)**2>1)continue;const t=topo(m,u,v);if(t<=y&&t>f)f=t}return f}
// uma peça já coberta pelas caixas grandes do lugar não precisa de corpo próprio
export function coberta(m,P,f=.3){const E=[-.92,0,.92];let n=0,d=0;for(const i of E)for(const j of E)for(const k of[.12,.5,.88]){if(m.t!=='b'&&i&&j)continue;const y=mix(m.y0,m.y1,k),[a,b]=corte(m,y),u=i*a,v=j*b,X=m.x+u*m.c+v*m.s,Z=m.z-u*m.s+v*m.c;n++;if(P.some(q=>Math.abs(X-q.cx)<=q.hx+f&&Math.abs(Z-q.cz)<=q.hz+f&&y>=(q.y0||0)-f&&y<=q.h+f))d++}return d===n}
// Monumentos: a mesma lista de peças que vira desenho vira corpo.
export function doMarco(m,ox,oz,P){const L=[];for(const p of m.pecas){if(p.v===0)continue;let q=null;const x=ox+p.x,z=oz+p.z;
    if(p.f==='b'){if(p.h<.35&&p.y<.5||Math.min(p.w,p.d)<.12)continue;q=forma('b',x,z,p.w/2,p.d/2,p.y,p.y+p.h,0,p.q||p.qx||1,p.q||p.qz||1)}
    else if(p.f==='c'&&(p.rx||p.rz)){const r=Math.max(p.r,p.t);if(r<.12)continue;let u=p.rx?[0,p.h/2]:[p.h/2,0];if(p.ry)u=[u[0]*Math.cos(p.ry)+u[1]*Math.sin(p.ry),u[1]*Math.cos(p.ry)-u[0]*Math.sin(p.ry)];L.push(barra(x-u[0],p.y,z-u[1],x+u[0],p.y,z+u[1],r));continue}
    else if(p.f==='l'){if(p.r>=.2)L.push(barra(x,p.y,z,ox+p.X,p.Y,oz+p.Z,p.r));continue}
    else if(p.f==='z'||p.p){L.push(casca(x,p.y,z,p.p));continue}
    else if(p.f==='m')q=forma('b',x,z,p.w*.5+.3,p.w*.5+.3,p.y,p.y+p.h);
    else if(p.f==='a'){if(p.t<.22||p.rz)continue;const n=p.t2?14:8,g=p.t2?6.2832:Math.PI,at=i=>{const a=g*i/n,c=Math.cos(a)*p.r,s=Math.sin(a)*p.r;return p.rx?[x+c,p.y,z+s]:p.ry?[x,p.y+s,z-c]:[x+c,p.y+s,z]};for(let i=0;i<n;i++)L.push(barra(...at(i),...at(i+1),p.t));continue}
    else if(p.f==='c'){if(p.h<.35&&p.y<.5||Math.max(p.r,p.t)<.1)continue;const r=Math.max(p.r,.01),c=p.n&&p.n<=4;q=c?forma('b',x,z,r*.7071,r*.7071,p.y,p.y+p.h,(p.ry||0)+Math.PI/4,p.t/r):forma('c',x,z,r,r,p.y,p.y+p.h,0,p.t/r)}
    else if(p.f==='e'){q=forma('e',x,z,p.a,p.d,p.y-(p.m>0?0:p.b),p.y+(p.m<0?0:p.b));q.cy=p.y;q.ry=p.b}
    if(q&&!(q.y1-q.y0<.12)&&!coberta(q,P))L.push(q)}
  return L}
