/* Cenas animadas das fórmulas. Cada cena recebe (g, W, H, estado, P), em que P são os parâmetros da fórmula. */
(()=>{
const PI=Math.PI,TAU=2*PI,rad=d=>d*PI/180,S=d=>Math.sin(rad(d)),C=d=>Math.cos(rad(d));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),fin=(...a)=>a.every(Number.isFinite);
const CL={};
function readColors(){const p=document.getElementById('probe');for(const k of['ink','muted','line','acc','red','warm','green','bg','panel']){p.hidden=false;p.style.color=`var(--${k})`;CL[k]=getComputedStyle(p).color;p.hidden=true}}
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
const nf=(v,d=2)=>{if(!Number.isFinite(v))return'—';const a=Math.abs(v);if(a!==0&&(a>=1e5||a<1e-2)){const e=Math.floor(Math.log10(a)),m=+(v/10**e).toFixed(2);return String(m).replace('.',',')+'×10'+String(e).split('').map(c=>SUP[c]).join('')}return(+v.toFixed(d)).toLocaleString('pt-BR')};
function arrow(g,x1,y1,x2,y2,col,w=2.5){const a=Math.atan2(y2-y1,x2-x1),L=Math.hypot(x2-x1,y2-y1);if(!(L>2))return;g.strokeStyle=g.fillStyle=col;g.lineWidth=w;g.setLineDash([]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();const s=Math.min(11,L*.45);g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-s*Math.cos(a-.42),y2-s*Math.sin(a-.42));g.lineTo(x2-s*Math.cos(a+.42),y2-s*Math.sin(a+.42));g.fill()}
function label(g,t,x,y,col,al='left',bold=false,sz=14){g.font=`${bold?'600 ':''}${sz}px Inter,system-ui,sans-serif`;g.textAlign=al;g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=4;g.strokeStyle=CL.bg;g.strokeText(t,x,y);g.fillStyle=col||CL.ink;g.fillText(t,x,y)}
function info(g,lines){lines.filter(Boolean).forEach((l,i)=>label(g,l,14,-48+i*20,i?CL.muted:CL.ink,'left',i===0))}
function ln(g,x1,y1,x2,y2,col,w=1,dash){g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])}
function dot(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,Math.max(.5,r),0,TAU);g.fill()}
function ring(g,x,y,r,col,w=2,dash){g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();g.arc(x,y,Math.max(.5,r),0,TAU);g.stroke();g.setLineDash([])}
function box(g,x,y,w,h,fill,stroke,lw=2){if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.strokeRect(x,y,w,h)}}
function spring(g,x1,y1,x2,y2,n=12,amp=8,col){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,a=Math.min(12,L*.1);g.strokeStyle=col||CL.ink;g.lineWidth=2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x1+ux*a,y1+uy*a);for(let i=0;i<n;i++){const t=a+(L-2*a)*(i+.5)/n,s=i%2?-1:1;g.lineTo(x1+ux*t-uy*amp*s,y1+uy*t+ux*amp*s)}g.lineTo(x2-ux*a,y2-uy*a);g.lineTo(x2,y2);g.stroke()}
function car(g,x,y,col,w=56){const h=w*.3;g.fillStyle=col;g.fillRect(x-w/2,y-h-9,w,h);g.fillRect(x-w*.2,y-h*1.65-9,w*.42,h*.7);dot(g,x-w*.3,y-8,8,CL.ink);dot(g,x+w*.3,y-8,8,CL.ink);dot(g,x-w*.3,y-8,3,CL.bg);dot(g,x+w*.3,y-8,3,CL.bg)}
function niceStep(span,n=6){const raw=span/n,mag=10**Math.floor(Math.log10(raw));return[1,2,5,10].map(k=>k*mag).find(k=>k>=raw)}
function ticks(g,x0,x1,y,vmin,vmax,unit){const span=vmax-vmin;if(!(span>0))return;const st=niceStep(span,Math.max(2,Math.floor((x1-x0)/90)));for(let v=Math.ceil(vmin/st)*st;v<=vmax+st*1e-6;v+=st){const x=x0+(v-vmin)/span*(x1-x0);ln(g,x,y,x,y+6,CL.muted);label(g,nf(v,2)+(unit?' '+unit:''),x,y+22,CL.muted,'center',false,13)}}
function warn(g,W,H){label(g,'Esses valores saem do domínio da fórmula',W/2,H/2,CL.red,'center',true)}
const loop=(t,T,pause=.8)=>Math.min(t%(T+pause),T);
function bars(g,x,y,w,h,list,max){const bw=Math.min(46,(w-10*(list.length-1))/list.length);list.forEach(([n,v,c],i)=>{const hh=max>0?h*cl(v/max,0,1):0,bx=x+i*(bw+10);box(g,bx,y+h-hh,bw,hh,c);box(g,bx,y,bw,h,null,CL.line,1);label(g,n,bx+bw/2,y+h+18,CL.ink,'center',false,13)})}
function hatch(g,x1,y,x2,dir=1){ln(g,x1,y,x2,y,CL.ink,2);for(let x=x1;x<x2;x+=12)ln(g,x,y,x-8,y+10*dir,CL.muted,1)}
function rotRect(g,cx,cy,w,h,ang,fill,stroke){g.save();g.translate(cx,cy);g.rotate(ang);box(g,-w/2,-h/2,w,h,fill,stroke);g.restore()}
const tempCol=t=>`hsl(${cl(220-2.2*t,0,220)},78%,52%)`;
function wl2rgb(nm){let r=0,gg=0,b=0;if(nm<380)return'rgb(150,90,255)';if(nm>750)return'rgb(170,20,20)';if(nm<440){r=(440-nm)/60;b=1}else if(nm<490){gg=(nm-440)/50;b=1}else if(nm<510){gg=1;b=(510-nm)/20}else if(nm<580){r=(nm-510)/70;gg=1}else if(nm<645){r=1;gg=(645-nm)/65}else r=1;return`rgb(${r*255|0},${gg*230|0},${b*255|0})`}

const SC={};

/* ---------- cinemática ---------- */
SC.move=(g,W,H,s,P)=>{
  const s0=P.s0||0,v0=P.v0||0,a=P.a||0,T=P.T;if(!fin(s0,v0,a,T)||T<=0)return warn(g,W,H);
  const sAt=t=>s0+v0*t+a*t*t/2,vAt=t=>v0+a*t,pts=[0,T];if(a){const tv=-v0/a;if(tv>0&&tv<T)pts.push(tv)}
  const ss=pts.map(sAt);let lo=Math.min(0,...ss),hi=Math.max(...ss);if(hi-lo<1e-9)hi=lo+1;
  const L=44,R=W-44,road=H*.6,X=v=>L+(v-lo)/(hi-lo)*(R-L);
  const D=cl(T,1.6,5),t=loop(s.t,D,1)/D*T;
  box(g,0,road,W,H-road,CL.panel);ln(g,0,road,W,road,CL.ink,2);ticks(g,L,R,road,lo,hi,'m');
  let lx=-1e9;for(let i=0;i<=6;i++){const ti=T*i/6,x=X(sAt(ti));ln(g,x,road-34,x,road-2,CL.muted,1,[3,3]);if(Math.abs(x-lx)>48){label(g,nf(ti,2)+' s',x,road+46,CL.acc,'center',false,13);lx=x}}
  const x=X(sAt(t)),v=vAt(t),vm=Math.max(Math.abs(v0),Math.abs(vAt(T)),1e-9);
  car(g,x,road,CL.red);arrow(g,x,road-62,x+cl(v/vm,-1,1)*70,road-62,CL.green,3);label(g,'v = '+nf(v)+' m/s',x,road-72,CL.green,'center',true);
  info(g,[P.lab||'Movimento','t = '+nf(t)+' s   s = '+nf(sAt(t))+' m',a?'Marcas azuis em tempos iguais: o espaçamento muda porque v muda':'Marcas em tempos iguais com espaçamento igual: velocidade constante']);
};
SC.fall=(g,W,H,s,P)=>{
  const h=P.h,gr=P.g||10,m=P.m;if(!fin(h,gr)||h<=0||gr<=0)return warn(g,W,H);
  const T=Math.sqrt(2*h/gr),D=cl(T,1.2,4),t=loop(s.t,D,1)/D*T,top=46,bot=H-34,X=W*.45,Y=y=>bot-(y/h)*(bot-top);
  hatch(g,X-90,bot,X+90);ln(g,X-120,Y(0),X-120,Y(h),CL.ink,1.5);
  for(let i=0;i<=5;i++){const y=h*i/5;ln(g,X-126,Y(y),X-114,Y(y),CL.ink);label(g,nf(y,1)+' m',X-132,Y(y)+5,CL.muted,'right',false,13)}
  for(let i=0;i<=5;i++){const ti=T*i/5,y=h-gr*ti*ti/2;g.globalAlpha=.25;dot(g,X,Y(y),11,CL.red);g.globalAlpha=1;label(g,nf(ti,2)+' s',X+20,Y(y)+5,CL.muted,'left',false,13)}
  const y=h-gr*t*t/2,v=gr*t;dot(g,X,Y(y),12,CL.red);arrow(g,X,Y(y)+14,X,Y(y)+14+70*v/(gr*T),CL.green,3);label(g,'v = '+nf(v)+' m/s',X-18,Y(y)+40,CL.green,'right',true);
  if(fin(m)){const E=m*gr*h;bars(g,W-140,60,120,H-130,[['Ep',m*gr*y,CL.acc],['Ec',m*v*v/2,CL.green]],E)}
  info(g,['Queda livre','t = '+nf(t)+' s   altura = '+nf(y)+' m','Imagens em tempos iguais: a distância entre elas cresce']);
};
SC.proj=(g,W,H,s,P)=>{
  const v0=P.v0,th=P.th,gr=P.g||10;if(!fin(v0,th,gr)||v0<=0||gr<=0||th<=0||th>=90)return warn(g,W,H);
  const vx=v0*C(th),vy=v0*S(th),T=2*vy/gr,A=vx*T,Hm=vy*vy/(2*gr),L=48,B=34,Tp=56,Rt=20,sc=Math.min((W-L-Rt)/(A*1.04),(H-B-Tp)/(Hm*1.15)),X=a=>L+a*sc,Y=b=>H-B-b*sc;
  ln(g,L-10,Y(0),W-6,Y(0),CL.ink,2);ticks(g,L,L+A*1.04*sc,Y(0),0,A*1.04,'m');
  g.setLineDash([6,5]);g.strokeStyle=CL.acc;g.lineWidth=2;g.beginPath();for(let i=0;i<=80;i++){const t=T*i/80;i?g.lineTo(X(vx*t),Y(vy*t-gr*t*t/2)):g.moveTo(X(0),Y(0))}g.stroke();g.setLineDash([]);
  ln(g,X(A/2),Y(Hm),X(A/2),Y(0),CL.muted,1,[4,4]);label(g,'H = '+nf(Hm,1)+' m',X(A/2)+8,Y(Hm/2),CL.muted);label(g,'A = '+nf(A,1)+' m',X(A),Y(0)-10,CL.red,'right',true);
  const t=loop(s.t,cl(T,1.5,4),1)/cl(T,1.5,4)*T,bx=vx*t,by=vy*t-gr*t*t/2,vyy=vy-gr*t,k=60/v0;
  arrow(g,X(bx),Y(by),X(bx)+vx*k,Y(by),CL.green);arrow(g,X(bx),Y(by),X(bx),Y(by)-vyy*k,CL.warm);dot(g,X(bx),Y(by),8,CL.red);
  label(g,'vₓ',X(bx)+vx*k+6,Y(by)+18,CL.green,'left',true);label(g,'vᵧ = '+nf(vyy,1),X(bx)-12,Y(by)-vyy*k*.5,CL.warm,'right',true);
  info(g,['Lançamento oblíquo','t = '+nf(t)+' s de '+nf(T)+' s','Na horizontal vₓ não muda; na vertical vᵧ diminui g a cada segundo']);
};
SC.circle=(g,W,H,s,P)=>{
  const R=P.R,w=P.w;if(!fin(R,w)||R<=0||w<=0)return warn(g,W,H);
  const cx=W*.42,cy=H*.55,r=Math.min(W*.28,H*.34),ang=s.t*cl(w,.6,4),px=cx+r*Math.cos(ang),py=cy-r*Math.sin(ang);
  ring(g,cx,cy,r,CL.line,2);dot(g,cx,cy,4,CL.ink);ln(g,cx,cy,px,py,CL.muted,1.5,[4,4]);label(g,'R',(cx+px)/2+6,(cy+py)/2,CL.muted,'left',true);
  g.strokeStyle=CL.acc;g.lineWidth=4;g.beginPath();g.arc(cx,cy,r,-ang,-ang+.9);g.stroke();
  arrow(g,px,py,px-70*Math.sin(ang),py-70*Math.cos(ang),CL.green,3);arrow(g,px,py,px+(cx-px)*.45,py+(cy-py)*.45,CL.red,3);dot(g,px,py,10,CL.ink);
  label(g,'v',px-80*Math.sin(ang),py-80*Math.cos(ang),CL.green,'center',true);label(g,P.Flab||'a꜀ₚ',px+(cx-px)*.55+8,py+(cy-py)*.55,CL.red,'left',true);
  const v=w*R;info(g,[P.lab||'Movimento circular uniforme','v = ωR = '+nf(v)+' m/s   T = 2π/ω = '+nf(TAU/w)+' s','a꜀ₚ = v²/R = '+nf(v*v/R)+' m/s²'+(fin(P.m)?'   F꜀ₚ = '+nf(P.m*v*v/R)+' N':'')]);
};

/* ---------- dinâmica ---------- */
SC.forces=(g,W,H,s,P)=>{
  const th=P.th||0,arr=(P.arrows||[]).filter(a=>fin(a[2])),cx=W*.45,cy=H*.66,ux=C(th),uy=-S(th),nx=uy,ny=-ux;
  g.strokeStyle=CL.ink;g.lineWidth=2;g.beginPath();g.moveTo(cx-ux*W,cy-uy*W);g.lineTo(cx+ux*W,cy+uy*W);g.stroke();
  if(th>0){g.fillStyle=CL.panel;g.beginPath();g.moveTo(cx-ux*W,cy-uy*W);g.lineTo(cx+ux*W,cy+uy*W);g.lineTo(cx+ux*W,H);g.lineTo(cx-ux*W,H);g.fill();label(g,'θ = '+nf(th,0)+'°',W-90,H-14,CL.muted)}else box(g,0,cy,W,H-cy,CL.panel);
  const a=P.a||0,tt=loop(s.t,2.5,.8),d=cl(a,-30,30)*tt*tt*5,bx=cx+ux*d+nx*30,by=cy+uy*d+ny*30;
  rotRect(g,bx,by,76,60,CL.warm,CL.ink,rad(-th));if(P.mlab)label(g,P.mlab,bx,by+5,CL.ink,'center',true);
  const max=Math.max(...arr.map(a=>Math.abs(a[2])),1e-9);
  arr.forEach(([n,an,m,c])=>{const L=28+82*Math.abs(m)/max,ex=bx+L*C(an),ey=by-L*S(an);arrow(g,bx,by,ex,ey,c,3);label(g,n+' = '+nf(m)+' N',ex+(C(an)>=0?8:-8),ey+(S(an)>0?-6:16),c,C(an)>=0?'left':'right',true)});
  info(g,[P.lab||'Forças no bloco',...(P.info||[])]);
};
SC.spring=(g,W,H,s,P)=>{
  const k=P.k,m=P.m||1,x=P.x;if(!fin(k,x)||k<=0)return warn(g,W,H);
  const wall=40,y=H*.62,L0=W*.36,A=W*.16,osc=P.mode==='osc',w=Math.sqrt(k/m),Tv=cl(TAU/w,1,4);
  const pos=osc?A*Math.cos(TAU*s.t/Tv):A*Math.sign(x||1),bx=wall+L0+pos;
  box(g,0,y+26,W,H-y-26,CL.panel);ln(g,0,y+26,W,y+26,CL.ink,2);box(g,wall-14,y-60,14,86,CL.muted);
  spring(g,wall,y,bx-32,y,14,10);box(g,bx-32,y-28,64,54,CL.warm,CL.ink);label(g,'m',bx,y+5,CL.ink,'center',true);
  ln(g,wall+L0,y-70,wall+L0,y+40,CL.muted,1,[4,4]);label(g,'posição natural',wall+L0,y-76,CL.muted,'center',false,13);
  if(osc){const v=-Math.sin(TAU*s.t/Tv),a=-Math.cos(TAU*s.t/Tv);arrow(g,bx,y-40,bx+v*60,y-40,CL.green,3);arrow(g,bx,y+46,bx+a*60,y+46,CL.red,3);label(g,'v',bx+v*60+(v>0?8:-8),y-36,CL.green,v>0?'left':'right',true);label(g,'a',bx+a*60+(a>0?8:-8),y+50,CL.red,a>0?'left':'right',true);
    info(g,[P.lab||'Massa-mola (MHS)','T = 2π√(m/k) = '+nf(TAU/w)+' s   ω = '+nf(w)+' rad/s','No centro a velocidade é máxima; nas pontas a aceleração é máxima'])}
  else{const F=k*x;arrow(g,bx,y-44,bx-Math.sign(x||1)*80,y-44,CL.red,3);label(g,'F = '+nf(Math.abs(F))+' N',bx-Math.sign(x||1)*40,y-52,CL.red,'center',true);
    ln(g,wall+L0,y+40,bx,y+40,CL.acc,2);label(g,'x = '+nf(x)+' m',(wall+L0+bx)/2,y+60,CL.acc,'center',true);
    info(g,[P.lab||'Mola deformada','F = k·x = '+nf(F)+' N'+(P.E?'   E = kx²/2 = '+nf(k*x*x/2)+' J':''),'A força da mola sempre aponta para a posição natural'])}
};
SC.lever=(g,W,H,s,P)=>{
  const F1=P.F1,d1=P.d1,F2=P.F2,d2=P.d2;if(!fin(F1,d1,F2,d2))return warn(g,W,H);
  const cx=W/2,cy=H*.58,sc=(W*.4)/Math.max(d1,d2,1e-9),net=F2*d2-F1*d1,tq=Math.max(F1*d1,F2*d2,1e-9),ang=cl(net/tq,-1,1)*rad(12)+Math.sin(s.t*3)*.004;
  g.fillStyle=CL.ink;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx-22,cy+40);g.lineTo(cx+22,cy+40);g.fill();ln(g,cx-80,cy+40,cx+80,cy+40,CL.ink,2);
  g.save();g.translate(cx,cy);g.rotate(ang);box(g,-d1*sc-14,-7,(d1+d2)*sc+28,14,CL.warm,CL.ink);
  const fm=Math.max(F1,F2,1e-9);arrow(g,-d1*sc,-60-60*F1/fm,-d1*sc,-9,CL.acc,3);arrow(g,d2*sc,-60-60*F2/fm,d2*sc,-9,CL.red,3);
  label(g,'F₁ = '+nf(F1)+' N',-d1*sc,-70-60*F1/fm,CL.acc,'center',true);label(g,'F₂ = '+nf(F2)+' N',d2*sc,-70-60*F2/fm,CL.red,'center',true);
  label(g,'d₁ = '+nf(d1)+' m',-d1*sc/2,30,CL.muted,'center');label(g,'d₂ = '+nf(d2)+' m',d2*sc/2,30,CL.muted,'center');g.restore();
  info(g,[P.lab||'Alavanca','M₁ = F₁·d₁ = '+nf(F1*d1)+' N·m   M₂ = F₂·d₂ = '+nf(F2*d2)+' N·m',Math.abs(net)<tq*1e-3?'Momentos iguais: equilíbrio':'Momentos diferentes: a barra gira para o lado do maior']);
};

/* ---------- energia ---------- */
SC.ramp={init(s,P){s.x=-4;s.vx=0},step(s,P,dt){const h=P.h,mu=P.mu||0;if(!fin(h)||h<=0)return;const k=h/16;for(let i=0;i<20;i++){const d=dt/20,yp=2*k*s.x,ypp=2*k;const ax=-(9.8*yp+yp*ypp*s.vx*s.vx)/(1+yp*yp)-mu*s.vx;s.vx+=ax*d;s.x+=s.vx*d}},
draw(g,W,H,s,P){const h=P.h,m=P.m||1;if(!fin(h)||h<=0)return warn(g,W,H);if(s.x===undefined)SC.ramp.init(s,P);
  const Lh=4,k=h/16,bw=Math.min(150,W*.3),tw=W-bw-36,B=30,sc=Math.min(tw/(2*Lh*1.08),(H-B-70)/(h*1.1)),cx=20+tw/2,X=a=>cx+a*sc,Y=b=>H-B-b*sc;
  g.fillStyle=CL.panel;g.beginPath();g.moveTo(X(-Lh*1.05),H);for(let i=0;i<=60;i++){const a=-Lh*1.05+2.1*Lh*i/60;g.lineTo(X(a),Y(k*a*a))}g.lineTo(X(Lh*1.05),H);g.fill();
  g.strokeStyle=CL.ink;g.lineWidth=3;g.beginPath();for(let i=0;i<=60;i++){const a=-Lh*1.05+2.1*Lh*i/60;i?g.lineTo(X(a),Y(k*a*a)):g.moveTo(X(a),Y(k*a*a))}g.stroke();
  const y=k*s.x*s.x,yp=2*k*s.x,n=Math.hypot(1,yp);dot(g,X(s.x)-yp/n*11,Y(y)-11/n,11,CL.red);ln(g,X(-Lh),Y(h),X(Lh),Y(h),CL.muted,1,[5,5]);label(g,'h₀ = '+nf(h,1)+' m',X(-Lh),Y(h)-8,CL.muted);
  const v2=s.vx*s.vx*(1+yp*yp),E0=m*9.8*h,Ec=m*v2/2,Ep=m*9.8*y;bars(g,W-bw-6,56,bw,H-B-80,[['Ep',Ep,CL.acc],['Ec',Ec,CL.green],['Calor',Math.max(0,E0-Ec-Ep),CL.warm]],E0);
  info(g,[P.lab||'Conservação da energia','Ep + Ec = '+nf(Ep+Ec,0)+' J (início: '+nf(E0,0)+' J)','v = '+nf(Math.sqrt(v2))+' m/s']);
}};
SC.power=(g,W,H,s,P)=>{
  const top=60,bot=H-30,mx=W*.32,span=bot-top-90,yy=bot-30-((s.t*60)%span);
  box(g,mx-90,top-30,180,12,CL.ink);box(g,mx-34,top-18,68,40,CL.acc,CL.ink);label(g,'motor',mx,top+7,'#fff','center',true);
  ln(g,mx,top+22,mx,yy-30,CL.ink,2);box(g,mx-32,yy-30,64,54,CL.warm,CL.ink);arrow(g,mx+48,yy+10,mx+48,yy-40,CL.green,3);label(g,'v',mx+56,yy-20,CL.green,'left',true);hatch(g,mx-100,bot,mx+100);
  const list=[];if(fin(P.Pt))list.push(['Total',P.Pt,CL.acc]);if(fin(P.P))list.push(['Útil',P.P,CL.green]);if(fin(P.Pt)&&fin(P.P))list.push(['Perdas',Math.max(0,P.Pt-P.P),CL.warm]);
  bars(g,W*.62,50,Math.min(200,W*.34),H-110,list,Math.max(...list.map(l=>l[1]),1e-9));
  info(g,[P.lab||'Potência',...(P.info||[])]);
};

/* ---------- impulso ---------- */
SC.collision=(g,W,H,s,P)=>{
  const m1=P.m1,v1=P.v1,m2=P.m2||0,v2=P.v2||0,e=P.e||0;if(!fin(m1,v1)||m1<=0)return warn(g,W,H);
  const y=H*.62;box(g,0,y,W,H-y,CL.panel);ln(g,0,y,W,y,CL.ink,2);
  if(!m2){const D=3,c=loop(s.t,D,.6),k=(W-140)/D/Math.max(Math.abs(v1),1e-9),x=70+(v1>=0?c:D-c)*Math.abs(v1)*k,w1=40+20*Math.cbrt(m1);box(g,x-w1/2,y-44,w1,44,CL.red,CL.ink);arrow(g,x,y-60,x+Math.sign(v1)*80,y-60,CL.acc,4);label(g,'Q = '+nf(m1*v1)+' kg·m/s',x,y-72,CL.acc,'center',true);info(g,[P.lab||'Quantidade de movimento','m = '+nf(m1)+' kg   v = '+nf(v1)+' m/s','Q tem direção e sentido: é um vetor como a velocidade']);return}
  const tot=m1*v1+m2*v2,f1=(tot-m2*e*(v1-v2))/(m1+m2),f2=(tot+m1*e*(v1-v2))/(m1+m2),vm=Math.max(Math.abs(v1),Math.abs(v2),Math.abs(f1),Math.abs(f2),1e-9),D=1.6,k=W*.3/(vm*D),c=loop(s.t,2*D,.8)-D,w1=36+18*Math.cbrt(m1),w2=36+18*Math.cbrt(m2);
  const x1=W/2-w1/2+(c<0?v1:f1)*c*k,x2=W/2+w2/2+(c<0?v2:f2)*c*k,u1=c<0?v1:f1,u2=c<0?v2:f2;
  box(g,x1-w1/2,y-42,w1,42,CL.red,CL.ink);box(g,x2-w2/2,y-42,w2,42,CL.acc,CL.ink);
  [[x1,u1,m1,CL.red],[x2,u2,m2,CL.acc]].forEach(([x,u,m,col])=>{if(Math.abs(u)>1e-9)arrow(g,x,y-56,x+u/vm*60,y-56,col,3);label(g,nf(u)+' m/s',x,y-66,col,'center',true)});
  info(g,[P.lab||'Colisão',(c<0?'Antes':'Depois')+' do choque   Q total = '+nf(tot)+' kg·m/s','Velocidade relativa: '+nf(Math.abs(u1-u2))+' m/s   e = '+nf(e)]);
};
SC.impulse=(g,W,H,s,P)=>{
  let F=P.F,dt=P.dt,I=P.I;if(!fin(I)&&fin(F,dt))I=F*dt;if(!fin(F)){dt=.1;F=I/dt}if(!fin(F,dt,I))return warn(g,W,H);
  const gx=50,gy=H-46,gw=W*.42,gh=H-120,T=dt*3,X=t=>gx+t/T*gw,Y=f=>gy-f/(Math.abs(F)*1.25||1)*gh;
  ln(g,gx,gy,gx+gw,gy,CL.ink,1.5);ln(g,gx,gy,gx,gy-gh,CL.ink,1.5);label(g,'F (N)',gx,gy-gh-8,CL.muted);label(g,'t (s)',gx+gw,gy+20,CL.muted,'right');
  g.fillStyle=CL.acc;g.globalAlpha=.35;g.fillRect(X(dt),Y(F),X(2*dt)-X(dt),gy-Y(F));g.globalAlpha=1;box(g,X(dt),Y(F),X(2*dt)-X(dt),gy-Y(F),null,CL.acc);
  label(g,'área = I = '+nf(I)+' N·s',X(1.5*dt),Y(F)-10,CL.acc,'center',true);
  const tl=loop(s.t,3,.6),bx0=W*.62,ax=bx0+40,v0=P.v0||0,v=fin(P.v)?P.v:v0+(fin(P.m)?I/P.m:1),hit=tl>1,x=hit?ax+(tl-1)*30*Math.sign(v||1)*cl(Math.abs(v)/Math.max(Math.abs(v),Math.abs(v0),1e-9),.2,1)*3:ax-(1-tl)*30*cl(v0/Math.max(Math.abs(v),1e-9),-1,1)*3;
  dot(g,cl(x,bx0-10,W-20),H*.5,18,CL.red);if(tl>.9&&tl<1.15)arrow(g,bx0-30,H*.5,bx0+10,H*.5,CL.warm,5);
  label(g,hit?'depois: v = '+nf(v)+' m/s':'antes: v₀ = '+nf(v0)+' m/s',W*.62+40,H*.5+44,CL.ink,'center',true);
  info(g,[P.lab||'Impulso','I = F·Δt'+(fin(P.m)?' = m·v − m·v₀':''),!fin(P.F)?'Δt ilustrativo de 0,1 s no gráfico':'']);
};

/* ---------- gravitação ---------- */
SC.orbit=(g,W,H,s,P)=>{
  const mode=P.mode,cx=W*.42,cy=H*.55,R0=Math.min(W,H)*.12;
  if(mode==='force'){const x1=W*.28,x2=W*.68;dot(g,x1,cy,R0,CL.acc);dot(g,x2,cy,R0*.45,CL.warm);arrow(g,x1+R0+4,cy,x1+R0+80,cy,CL.red,3);arrow(g,x2-R0*.45-4,cy,x2-R0*.45-80,cy,CL.red,3);ln(g,x1,cy+R0+20,x2,cy+R0+20,CL.muted,1,[4,4]);label(g,'d',(x1+x2)/2,cy+R0+38,CL.muted,'center',true);label(g,'M',x1,cy+5,'#fff','center',true);label(g,'m',x2,cy+5,CL.ink,'center',true);
    info(g,[P.lab||'Atração gravitacional','F = '+nf(P.F)+' N nos dois corpos (ação e reação)','Dobrar d divide F por 4']);return}
  if(mode==='g'){const pr=Math.min(W,H)*.9,py=H+pr*.55;dot(g,W/2,py,pr,CL.acc);const t=loop(s.t,1.2,.5),ay=H*.2+(py-pr-H*.2-10)*(t/1.2)**2;dot(g,W/2,ay,10,CL.red);arrow(g,W/2+24,H*.25,W/2+24,H*.25+60,CL.green,3);label(g,'g = '+nf(P.g)+' m/s²',W/2+34,H*.25+40,CL.green,'left',true);
    info(g,[P.lab||'Gravidade na superfície','g = GM/R² depende só da massa e do raio do planeta','Não depende da massa do corpo que cai']);return}
  if(mode==='escape'){dot(g,W*.2,cy,R0,CL.acc);const t=(s.t%4)/4,r=R0+(W*.75-R0)*(1-(1-t)**2);dot(g,W*.2+r,cy,7,CL.red);arrow(g,W*.2+r+10,cy,W*.2+r+10+50*(1-t)+10,cy,CL.green,3);label(g,'v diminui mas nunca chega a zero',W*.55,cy-30,CL.muted,'center');
    info(g,[P.lab||'Velocidade de escape','vₑ = '+nf(P.v)+' m/s','Energia cinética inicial igual à energia para chegar ao infinito']);return}
  const r=Math.min(W*.32,H*.36),Tv=4,a=TAU*s.t/Tv,px=cx+r*Math.cos(a),py=cy-r*Math.sin(a);dot(g,cx,cy,R0*.8,CL.acc);ring(g,cx,cy,r,CL.line,1.5,[4,4]);
  arrow(g,px,py,px-60*Math.sin(a),py-60*Math.cos(a),CL.green,3);arrow(g,px,py,px+(cx-px)*.3,py+(cy-py)*.3,CL.red,3);dot(g,px,py,8,CL.warm);
  info(g,[P.lab||'Órbita circular','T = '+nf(P.T)+' s'+(fin(P.T)?' ≈ '+nf(P.T/3600,1)+' h':''),'v = '+nf(P.v)+' m/s   r = '+nf(P.r)+' m']);
};

/* ---------- hidrostática ---------- */
SC.fluid=(g,W,H,s,P)=>{
  const mode=P.mode,water='rgba(60,140,230,.32)';
  if(mode==='dens'){const tx=W*.18,tw=W*.5,ty=H*.3,th=H*.58;box(g,tx,ty+th*.25,tw,th*.75,water);ln(g,tx,ty,tx,ty+th,CL.ink,2);ln(g,tx+tw,ty,tx+tw,ty+th,CL.ink,2);ln(g,tx,ty+th,tx+tw,ty+th,CL.ink,2);
    const d=P.d,f=cl(d/1000,0,1),cs=80,wy=ty+th*.25,cy=d>=1000?ty+th-cs:wy-cs*(1-f)+Math.sin(s.t*2)*2;box(g,tx+tw/2-cs/2,cy,cs,cs,CL.warm,CL.ink);label(g,d>=1000?'afunda':nf(f*100,0)+'% submerso',tx+tw/2,cy-10,CL.ink,'center',true);
    info(g,[P.lab||'Densidade','d = m/V = '+nf(d)+' kg/m³','Comparado à água (1000 kg/m³): '+(d<1000?'flutua':d>1000?'afunda':'fica em equilíbrio')]);return}
  if(mode==='press'){const A=P.A,F=P.F,w=cl(Math.sqrt(A)*W*.6,30,W*.5),x=W*.45-w/2,y=H*.68;box(g,0,y,W,H-y,CL.panel);ln(g,0,y,W,y,CL.ink,2);box(g,x,y-70,w,70,CL.warm,CL.ink);const n=Math.max(3,Math.round(w/14));for(let i=0;i<n;i++){const ax=x+(i+.5)*w/n,L=cl(P.p/(P.p+2000),.15,1)*40;arrow(g,ax,y+4,ax,y+4+L,CL.red,2)}arrow(g,W*.45,y-150,W*.45,y-74,CL.acc,4);label(g,'F = '+nf(F)+' N',W*.45+10,y-120,CL.acc,'left',true);
    info(g,[P.lab||'Pressão','p = F/A = '+nf(P.p)+' Pa','Mesma força em área menor: pressão maior (por isso a faca afiada corta)']);return}
  if(mode==='stevin'){const tx=W*.15,tw=W*.42,ty=50,th=H-80,h=P.h,hm=Math.max(h*1.2,1),Y=d=>ty+d/hm*th;box(g,tx,ty,tw,th,water);box(g,tx,ty,tw,th,null,CL.ink);const py=Y(h);dot(g,tx+tw/2,py,7,CL.red);ln(g,tx+tw+10,ty,tx+tw+10,py,CL.acc,2);arrow(g,tx+tw+10,ty,tx+tw+10,py,CL.acc,2);label(g,'h = '+nf(h)+' m',tx+tw+18,(ty+py)/2,CL.acc,'left',true);
    for(let i=1;i<=4;i++){const d=hm*i/5;label(g,nf(P.p0+P.rho*P.g*d,0)+' Pa',tx+6,Y(d)+5,CL.ink,'left',false,13)}label(g,'p = '+nf(P.p,0)+' Pa',tx+tw/2+12,py-10,CL.red,'left',true);
    info(g,[P.lab||'Pressão no líquido','p = p₀ + ρgh','A pressão só depende da profundidade, não do formato do recipiente']);return}
  if(mode==='buoy'){const tx=W*.2,tw=W*.4,ty=H*.42,th=H*.5,sub=cl(.5+.5*Math.sin(s.t*.8),0,1),bh=70,by=ty-bh+sub*bh+18;box(g,tx,ty,tw,th,water);box(g,tx,ty-30,tw,th+30,null,CL.ink);ln(g,tx+tw/2,30,tx+tw/2,by,CL.ink,1.5);box(g,tx+tw/2-18,20,36,30,CL.panel,CL.ink);box(g,tx+tw/2-32,by,64,bh,CL.warm,CL.ink);
    const E=(P.E||0)*sub;arrow(g,tx+tw/2-50,by+bh/2,tx+tw/2-50,by+bh/2+60,CL.red,3);label(g,'P',tx+tw/2-58,by+bh/2+60,CL.red,'right',true);if(E>0){arrow(g,tx+tw/2+50,by+bh/2,tx+tw/2+50,by+bh/2-60*E/(P.P||1),CL.acc,3);label(g,'E',tx+tw/2+58,by+bh/2-30,CL.acc,'left',true)}
    label(g,'dinamômetro: '+nf((P.P||0)-E)+' N',tx+tw/2+28,40,CL.ink,'left',true);info(g,[P.lab||'Empuxo','Quanto mais submerso, maior o empuxo','E = ρ·V_sub·g'+(fin(P.P)?'   P_ap = P − E':'')]);return}
  if(mode==='pascal'){const y=H*.5,w1=cl(Math.sqrt(P.A1/P.A2)*W*.25,24,W*.2),w2=W*.25,x1=W*.18,x2=W*.6,dy=Math.sin(s.t*1.5)*20,dy2=-dy*(w1*w1)/(w2*w2);box(g,x1,y+dy,w1,H-y-30-dy,water);box(g,x2,y+dy2,w2,H-y-30-dy2,water);box(g,x1,H-60,x2+w2-x1,30,water);box(g,x1,y-10+dy,w1,10,CL.ink);box(g,x2,y-10+dy2,w2,10,CL.ink);
    arrow(g,x1+w1/2,y-80+dy,x1+w1/2,y-14+dy,CL.red,3);arrow(g,x2+w2/2,y-14+dy2,x2+w2/2,y-100+dy2,CL.acc,4);label(g,'F₁ = '+nf(P.F1)+' N',x1+w1/2,y-88+dy,CL.red,'center',true);label(g,'F₂ = '+nf(P.F2)+' N',x2+w2/2,y-108+dy2,CL.acc,'center',true);
    info(g,[P.lab||'Prensa hidráulica','A pressão se transmite igual: F₁/A₁ = F₂/A₂','A força é multiplicada, mas o êmbolo maior anda menos']);return}
};

/* ---------- termologia ---------- */
SC.thermo=(g,W,H,s,P)=>{
  const TC=P.TC;if(!fin(TC))return warn(g,W,H);const sc=[['°C',TC,-40,120],['°F',TC*9/5+32,-40,248],['K',TC+273,233,393]],top=50,bot=H-50;
  sc.forEach(([u,v,lo,hi],i)=>{const x=W*(.22+.25*i),Y=t=>bot-(t-lo)/(hi-lo)*(bot-top-20);box(g,x-9,top,18,bot-top,CL.panel,CL.ink,1.5);dot(g,x,bot+8,15,CL.red);box(g,x-5,Y(cl(v,lo,hi)),10,bot-Y(cl(v,lo,hi))+6,CL.red);
    [[u==='°C'?0:u==='°F'?32:273,'gelo'],[u==='°C'?100:u==='°F'?212:373,'água ferve']].forEach(([t,n])=>{ln(g,x-16,Y(t),x+16,Y(t),CL.muted);if(i===2)label(g,n,x+24,Y(t)+5,CL.muted,'left',false,13)});
    label(g,nf(v,1)+' '+u,x,top-14,CL.ink,'center',true)});
  info(g,[P.lab||'Escalas termométricas','Mesma temperatura em três escalas']);
};
SC.expand=(g,W,H,s,P)=>{
  const mode=P.mode||'L',heat=.5+.5*Math.sin(s.t*1.2),frac=fin(P.r)?P.r:0,ex=frac>0?.25/frac:1,grow=1+frac*ex*heat,cx=W*.45,cy=H*.55,b=Math.min(W*.35,H*.3);
  const col=tempCol(20+80*heat);
  if(mode==='L'){box(g,cx-b,cy-14,2*b,28,null,CL.muted,1);box(g,cx-b,cy-14,2*b*grow,28,col,CL.ink);ln(g,cx+b,cy-30,cx+b,cy+30,CL.muted,1,[4,4])}
  else if(mode==='A'){const L=b*1.2;box(g,cx-L/2,cy-L/2,L,L,null,CL.muted,1);const L2=L*Math.sqrt(grow);box(g,cx-L/2,cy-L/2,L2,L2,col,CL.ink);box(g,cx-L/2,cy-L/2,L,L,null,CL.muted,1)}
  else{const L=b,L2=L*Math.cbrt(grow),d=L2*.35;g.fillStyle=col;g.beginPath();g.moveTo(cx-L/2,cy-L/2+20);g.lineTo(cx-L/2+L2,cy-L/2+20);g.lineTo(cx-L/2+L2+d,cy-L/2+20-d);g.lineTo(cx-L/2+d,cy-L/2+20-d);g.fill();box(g,cx-L/2,cy-L/2+20,L2,L2,col,CL.ink);g.globalAlpha=.7;g.beginPath();g.moveTo(cx-L/2+L2,cy-L/2+20);g.lineTo(cx-L/2+L2+d,cy-L/2+20-d);g.lineTo(cx-L/2+L2+d,cy-L/2+20-d+L2);g.lineTo(cx-L/2+L2,cy-L/2+20+L2);g.fill();g.globalAlpha=1;box(g,cx-L/2,cy-L/2+20,L,L,null,CL.muted,1)}
  info(g,[P.lab||'Dilatação térmica','Aquecendo e esfriando: variação relativa real de '+nf(frac*100,4)+'%','Desenho exagerado cerca de '+nf(ex,0)+' vezes para dar para ver']);
};
SC.heat=(g,W,H,s,P)=>{
  const lat=P.mode==='lat',T0=20,Tf=lat?0:T0+(P.dT||20),bx=W*.12,by=H*.35,bw=W*.24,bh=H*.42,pr=loop(s.t,4,1)/4;
  box(g,bx,by,bw,bh,null,CL.ink);let T=lat?0:T0+(Tf-T0)*pr;box(g,bx+2,by+bh*.25,bw-4,bh*.75-2,lat?(pr<1?'rgba(200,230,255,.8)':'rgba(60,140,230,.32)'):`hsla(${cl(220-2.2*T,0,220)},80%,55%,.4)`);
  if(lat){const n=Math.round(6*(1-pr));for(let i=0;i<n;i++)box(g,bx+12+i*(bw-30)/6,by+bh*.4,16,16,'#fff',CL.acc,1)}
  for(let i=0;i<3;i++){const fx=bx+bw*(.25+.25*i),fh=18+8*Math.sin(s.t*12+i*2);g.fillStyle=CL.warm;g.beginPath();g.moveTo(fx-9,by+bh+40);g.quadraticCurveTo(fx,by+bh+40-fh*2,fx+9,by+bh+40);g.fill()}
  label(g,nf(T,1)+' °C',bx+bw/2,by-12,CL.red,'center',true);
  const gx=W*.5,gy=H-50,gw=W*.44,gh=H-130;ln(g,gx,gy,gx+gw,gy,CL.ink,1.5);ln(g,gx,gy,gx,gy-gh,CL.ink,1.5);label(g,'T',gx-8,gy-gh,CL.muted,'right',true);label(g,'Q fornecido',gx+gw,gy+20,CL.muted,'right');
  const Yt=t=>gy-10-(t+10)/(Math.max(Tf,T0)+30)*(gh-20);g.strokeStyle=CL.acc;g.lineWidth=3;g.beginPath();if(lat){g.moveTo(gx,Yt(0));g.lineTo(gx+gw*pr,Yt(0))}else{g.moveTo(gx,Yt(T0));g.lineTo(gx+gw*pr,Yt(T))}g.stroke();
  info(g,[P.lab||'Calor',lat?'Durante a fusão, todo o calor muda o estado: T fica em 0 °C':'Q = m·c·ΔT: a temperatura sobe em linha reta',P.Qtxt||'']);
};
SC.mix=(g,W,H,s,P)=>{
  const {T1,T2,T}=P;if(!fin(T1,T2,T))return warn(g,W,H);const k=1-Math.exp(-loop(s.t,5,1.2)),a=T1+(T-T1)*k,b=T2+(T-T2)*k,y=H*.55,w=W*.22;
  box(g,W*.18,y-60,w,120,tempCol(a),CL.ink);box(g,W*.18+w,y-60,w,120,tempCol(b),CL.ink);label(g,nf(a,1)+' °C',W*.18+w/2,y+5,'#fff','center',true);label(g,nf(b,1)+' °C',W*.18+w*1.5,y+5,'#fff','center',true);
  arrow(g,W*.18+w*(a>b?.6:1.4),y-80,W*.18+w*(a>b?1.4:.6),y-80,CL.red,3);label(g,'calor',W*.18+w,y-88,CL.red,'center',true);label(g,'equilíbrio: '+nf(T,1)+' °C',W*.18+w,y+90,CL.ink,'center',true);
  info(g,[P.lab||'Trocas de calor','O calor vai do mais quente para o mais frio até igualar','Calor cedido + calor recebido = 0']);
};
SC.wall=(g,W,H,s,P)=>{
  const e=P.e,ww=cl(e*800,30,W*.4),x=W*.45-ww/2,gr=g.createLinearGradient(x,0,x+ww,0);gr.addColorStop(0,tempCol(90));gr.addColorStop(1,tempCol(10));g.fillStyle=gr;g.fillRect(x,50,ww,H-90);box(g,x,50,ww,H-90,null,CL.ink);
  const n=Math.round(cl(P.Phi/50,3,24));for(let i=0;i<n;i++){const t=(s.t*.4+i/n)%1,yy=60+((i*53)%(H-110));dot(g,x-40+t*(ww+80),yy,4,CL.red)}
  label(g,'lado quente',x-12,H-20,CL.red,'right',true);label(g,'lado frio',x+ww+12,H-20,CL.acc,'left',true);label(g,'e = '+nf(e)+' m',x+ww/2,44,CL.ink,'center',true);
  info(g,[P.lab||'Condução de calor','Φ = '+nf(P.Phi)+' W','Parede mais grossa ou material isolante: menos calor passa']);
};

/* ---------- gases ---------- */
SC.gas={init(s,P){s.p=[];const N=36;for(let i=0;i<N;i++){const a=Math.random()*TAU;s.p.push([Math.random(),Math.random(),Math.cos(a),Math.sin(a)])}},
step(s,P,dt){if(!s.p)SC.gas.init(s,P);const T=s.T||300,sp=.3*Math.sqrt(cl(T,10,3000)/300);s.p.forEach(q=>{q[0]+=q[2]*sp*dt;q[1]+=q[3]*sp*dt;for(const j of[0,1]){if(q[j]<0){q[j]=-q[j];q[j+2]*=-1}if(q[j]>1){q[j]=2-q[j];q[j+2]*=-1}}})},
draw(g,W,H,s,P){if(!s.p)SC.gas.init(s,P);const st=P.states||[];if(!st.length||!st.every(q=>fin(q.p,q.V,q.T)))return warn(g,W,H);
  const k=st.length>1?.5-.5*Math.cos(s.t*1.2):0,a=st[0],b=st[st.length-1],V=a.V+(b.V-a.V)*k,p=a.p+(b.p-a.p)*k,T=a.T+(b.T-a.T)*k;s.T=T;
  const Vmax=Math.max(...st.map(q=>q.V))*1.3,x0=24,y0=60,bh=H-110,bwM=W*.42,bw=bwM*V/Vmax;
  box(g,x0,y0,bw,bh,CL.panel);g.strokeStyle=CL.ink;g.lineWidth=3;g.beginPath();g.moveTo(x0+bw,y0);g.lineTo(x0,y0);g.lineTo(x0,y0+bh);g.lineTo(x0+bw,y0+bh);g.stroke();box(g,x0+bw,y0-6,10,bh+12,CL.muted);
  s.p.forEach(q=>dot(g,x0+6+q[0]*(bw-12),y0+6+q[1]*(bh-12),4.5,tempCol((T-150)/6)));
  if(fin(P.Q))arrow(g,x0+bw/2,H-6,x0+bw/2,y0+bh+6,CL.red,4);if(fin(P.Q))label(g,'Q = '+nf(P.Q)+' J',x0+bw/2+10,H-12,CL.red,'left',true);
  if(fin(P.tau))arrow(g,x0+bw+12,y0+bh/2,x0+bw+60,y0+bh/2,CL.green,4);if(fin(P.tau))label(g,'τ = '+nf(P.tau)+' J',x0+bw+14,y0+bh/2-10,CL.green,'left',true);
  const gx=W*.58,gy=H-46,gw=W*.36,gh=H-120,pm=Math.max(...st.map(q=>q.p))*1.3,X=v=>gx+v/Vmax*gw,Y=q=>gy-q/pm*gh;
  ln(g,gx,gy,gx+gw,gy,CL.ink,1.5);ln(g,gx,gy,gx,gy-gh,CL.ink,1.5);label(g,'p',gx-8,gy-gh+4,CL.muted,'right',true);label(g,'V',gx+gw,gy+20,CL.muted,'right',true);
  if(st.length>1){if(Math.abs(a.p-b.p)<1e-9*a.p){g.fillStyle=CL.green;g.globalAlpha=.25;g.fillRect(X(a.V),Y(a.p),X(b.V)-X(a.V),gy-Y(a.p));g.globalAlpha=1;label(g,'área = τ',(X(a.V)+X(b.V))/2,gy-12,CL.green,'center',true)}
    ln(g,X(a.V),Y(a.p),X(b.V),Y(b.p),CL.acc,2);label(g,'1',X(a.V)-8,Y(a.p)-8,CL.ink,'right',true);label(g,'2',X(b.V)+8,Y(b.p)-8,CL.ink,'left',true);dot(g,X(b.V),Y(b.p),5,CL.acc)}
  dot(g,X(a.V),Y(a.p),5,CL.acc);dot(g,X(V),Y(p),7,CL.red);
  info(g,[P.lab||'Gás ideal','p = '+nf(p)+' '+(P.pu||'Pa')+'   V = '+nf(V)+' '+(P.Vu||'m³')+'   T = '+nf(T,0)+' K',P.note||'Partículas mais rápidas quando T sobe']);
}};
SC.engine=(g,W,H,s,P)=>{
  const Qq=P.Qq||1,tau=P.tau,Qf=fin(P.Qf)?P.Qf:Qq-tau;if(!fin(tau))return warn(g,W,H);const cx=W*.4,wq=8+30,wt=cl(tau/Qq,0,1)*38+2,wf=cl(Qf/Qq,0,1)*38+2;
  box(g,cx-110,30,220,44,CL.red);label(g,'fonte quente'+(fin(P.Tq)?' '+nf(P.Tq,0)+' K':''),cx,58,'#fff','center',true);box(g,cx-110,H-74,220,44,CL.acc);label(g,'fonte fria'+(fin(P.Tf)?' '+nf(P.Tf,0)+' K':''),cx,H-46,'#fff','center',true);
  ring(g,cx,H/2,36,CL.ink,3);label(g,'motor',cx,H/2+5,CL.ink,'center',true);
  box(g,cx-wq/2,74,wq,H/2-110,'rgba(214,64,47,.35)');box(g,cx-wf/2,H/2+36,wf,H/2-110,'rgba(29,78,216,.35)');box(g,cx+36,H/2-wt/2,W*.25,wt,'rgba(22,138,78,.4)');
  for(let i=0;i<4;i++){const t=(s.t*.5+i/4)%1;dot(g,cx,74+t*(H/2-110),4,CL.red);dot(g,cx,H/2+36+t*(H/2-110),4,CL.acc);dot(g,cx+36+t*W*.25,H/2,4,CL.green)}
  label(g,'Q_q',cx+28,110,CL.red,'left',true);label(g,'Q_f',cx+28,H-90,CL.acc,'left',true);label(g,'τ = '+nf(tau)+' J',cx+40+W*.25,H/2-wt/2-8,CL.green,'right',true);
  info(g,[P.lab||'Máquina térmica','η = τ/Q_q = '+nf(tau/Qq*100,1)+'%','Parte do calor sempre vai para a fonte fria']);
};

/* ---------- óptica ---------- */
SC.refract=(g,W,H,s,P)=>{
  const n1=P.n1||1,n2=P.n2||1.5,mode=P.mode;let t1=P.t1;if(mode==='limit')t1=P.L+12*Math.sin(s.t*.8)-4;if(!fin(n1,n2,t1))return warn(g,W,H);
  const cx=W*.45,cy=H*.52,L=Math.min(W*.4,H*.42);box(g,0,cy,W,H-cy,n2>n1?'rgba(60,140,230,.18)':CL.panel);if(n1>n2)box(g,0,0,W,cy,'rgba(60,140,230,.18)');ln(g,0,cy,W,cy,CL.ink,2);ln(g,cx,cy-L,cx,cy+L,CL.muted,1,[5,5]);
  const ix=cx-L*S(t1),iy=cy-L*C(t1);arrow(g,ix,iy,cx,cy,CL.warm,3);const sn=n1*S(t1)/n2;
  if(Math.abs(sn)<=1){const t2=Math.asin(sn)*180/PI;arrow(g,cx,cy,cx+L*S(t2),cy+L*C(t2),CL.red,3);label(g,'θ₂ = '+nf(t2,1)+'°',cx+20,cy+60,CL.red,'left',true);g.globalAlpha=.3;arrow(g,cx,cy,cx+L*S(t1),cy-L*C(t1),CL.warm,2);g.globalAlpha=1}
  else{arrow(g,cx,cy,cx+L*S(t1),cy-L*C(t1),CL.warm,3);label(g,'reflexão total',cx+30,cy-40,CL.warm,'left',true)}
  label(g,'θ₁ = '+nf(t1,1)+'°',cx-20,cy-60,CL.warm,'right',true);label(g,'n₁ = '+nf(n1),14,cy-12,CL.ink);label(g,'n₂ = '+nf(n2),14,cy+24,CL.ink);
  if(mode==='n'){for(let i=0;i<6;i++){const t=(s.t*.25+i/6)%1;const x=t<.5?20+t*2*(cx-20):cx+(t-.5)*2*(cx-20)/n2;dot(g,x,t<.5?cy-H*.38:cy+H*.38,5,CL.acc)}label(g,'a luz anda mais devagar no meio de índice maior',W/2,H-10,CL.muted,'center',false,13)}
  info(g,[P.lab||'Refração',mode==='limit'?'Ângulo limite L = '+nf(P.L,1)+'°: acima dele não há refração':'n₁ sen θ₁ = n₂ sen θ₂','Ângulos medidos a partir da normal (tracejada)']);
};
SC.mirrors=(g,W,H,s,P)=>{
  const al=P.al;if(!fin(al)||al<=0||al>180)return warn(g,W,H);const cx=W*.45,cy=H*.6,R=Math.min(W,H)*.34,ph=al*.35;
  ring(g,cx,cy,R,CL.line,1,[3,4]);ln(g,cx,cy,cx+R*1.15,cy,CL.acc,4);ln(g,cx,cy,cx+R*1.15*C(al),cy-R*1.15*S(al),CL.acc,4);
  const imgs=[];for(let k=-12;k<=12;k++){imgs.push(2*k*al+ph,2*k*al-ph)}const uniq=[...new Set(imgs.map(a=>((Math.round(a*1000)/1000)%360+360)%360))];
  uniq.forEach(a=>{const own=Math.abs(a-ph)<1e-6;const inside=a>0&&a<al;if(own||(!inside)){g.globalAlpha=own?1:.6;dot(g,cx+R*.75*C(a),cy-R*.75*S(a),own?10:8,own?CL.red:CL.warm);g.globalAlpha=1}});
  info(g,[P.lab||'Espelhos associados','N = 360°/α − 1 = '+nf(360/al-1,1)+' imagens','Objeto em vermelho; imagens em laranja']);
};
SC.lens=(g,W,H,s,P)=>{
  if(P.mode==='mirror'){const f=P.f;if(!fin(f)||f<=0)return warn(g,W,H);const vx=W*.75,cy=H/2,R=2*f,sc=(W*.6)/(R*1.1),Rp=R*sc;g.strokeStyle=CL.acc;g.lineWidth=4;g.beginPath();g.arc(vx-Rp,cy,Rp,-.45,.45);g.stroke();ln(g,10,cy,W-10,cy,CL.line);
    dot(g,vx-Rp,cy,4,CL.ink);label(g,'C',vx-Rp,cy+20,CL.muted,'center',true);dot(g,vx-Rp/2,cy,4,CL.red);label(g,'F',vx-Rp/2,cy+20,CL.red,'center',true);
    for(let i=-2;i<=2;i++){if(!i)continue;const y=cy+i*Rp*.09,hx=vx-Rp+Math.sqrt(Rp*Rp-(y-cy)**2);ln(g,20,y,hx,y,CL.warm,1.6);ln(g,hx,y,vx-Rp/2,cy,CL.warm,1.6)}
    info(g,[P.lab||'Espelho côncavo','Raios paralelos ao eixo se encontram no foco','f = R/2 = '+nf(f)+' cm']);return}
  const f=P.f,p=P.p;if(!fin(f,p)||!f||p<=0)return warn(g,W,H);const pp=1/(1/f-1/p),ho=5,inf=!isFinite(pp)||Math.abs(pp)>1e4,hi=inf?0:-pp/p*ho;
  const xmin=-Math.max(p,Math.abs(f))*1.25-4,xm=Math.min(Math.max(inf?40:Math.abs(pp),Math.abs(f),20)*1.2,140),sx=(W-40)/(xm-xmin),hm=Math.max(ho,Math.min(Math.abs(hi),30))*1.25,sy=(H/2-30)/hm,X=a=>20+(a-xmin)*sx,Y=b=>H/2+10-b*sy;
  ln(g,0,Y(0),W,Y(0),CL.line);[[f,'F′'],[-f,'F']].forEach(([a,n])=>{dot(g,X(a),Y(0),3.5,CL.ink);label(g,n,X(a),Y(0)+20,CL.muted,'center')});
  ln(g,X(0),Y(hm*.92),X(0),Y(-hm*.92),CL.acc,3);arrow(g,X(-p),Y(0),X(-p),Y(ho),CL.ink,3);const y3=-ho*f/(p-f);
  [ho,0,y3].forEach((yL,i)=>{if(!isFinite(yL)||Math.abs(yL)>hm*3)return;const col=[CL.warm,CL.green,CL.red][i];g.strokeStyle=col;g.lineWidth=1.8;g.beginPath();g.moveTo(X(-p),Y(ho));g.lineTo(X(0),Y(yL));let dx,dy;if(inf){dx=p;dy=-ho}else if(pp>0){dx=pp;dy=hi-yL}else{dx=-pp;dy=yL-hi}const t=xm/dx;g.lineTo(X(dx*t),Y(yL+dy*t));g.stroke();if(!inf&&pp<0)ln(g,X(0),Y(yL),X(pp),Y(hi),col,1.4,[4,4])});
  if(!inf){g.globalAlpha=pp<0?.55:1;arrow(g,X(pp),Y(0),X(pp),Y(hi),CL.red,3);g.globalAlpha=1}
  info(g,[P.lab||'Formação de imagem',inf?'Imagem no infinito':'p′ = '+nf(pp,1)+' cm   A = '+nf(-pp/p),inf?'':(pp>0?'real':'virtual')+', '+(hi*ho<0?'invertida':'direita')+', '+(Math.abs(hi)>ho?'maior':'menor')]);
};

/* ---------- ondas ---------- */
SC.wave=(g,W,H,s,P)=>{
  const la=P.la,f=P.f,A=P.A||1;if(!fin(la,f)||la<=0||f<=0)return warn(g,W,H);const Lw=Math.max(4*la,1e-9),X=a=>20+a*(W-40)/Lw,amp=H*.22,ff=cl(f,.2,3)*(P.fs||1),yv=a=>amp*Math.sin(TAU*(a/la-ff*s.t));
  ln(g,10,H/2+10,W-10,H/2+10,CL.line);g.strokeStyle=CL.acc;g.lineWidth=3;g.beginPath();for(let i=0;i<=300;i++){const a=Lw*i/300;i?g.lineTo(X(a),H/2+10-yv(a)):g.moveTo(X(a),H/2+10-yv(a))}g.stroke();
  const mx=Lw*.3;dot(g,X(mx),H/2+10-yv(mx),8,CL.red);const yy=H/2+10-amp-22;ln(g,X(la),yy,X(2*la),yy,CL.ink,1.5);ln(g,X(la),yy-6,X(la),yy+6,CL.ink,1.5);ln(g,X(2*la),yy-6,X(2*la),yy+6,CL.ink,1.5);label(g,'λ = '+nf(la)+' m',X(1.5*la),yy-8,CL.ink,'center',true);
  const cx=X((ff*s.t*la)%Lw);arrow(g,cx,H-30,cx+50,H-30,CL.green,3);label(g,'v',cx+56,H-25,CL.green,'left',true);
  info(g,[P.lab||'Onda periódica','v = λ·f = '+nf(la*f)+' m/s   T = '+nf(1/f)+' s','O ponto vermelho só sobe e desce; a forma da onda é que anda']);
};
SC.standing=(g,W,H,s,P)=>{
  const n=Math.max(1,Math.round(P.n||1)),mode=P.mode||'string',x0=40,x1=W-40,cy=H*.55,amp=H*.2,ph=Math.cos(s.t*5);
  const kx=mode==='closed'?n*PI/2:n*PI,y=u=>mode==='closed'?Math.sin(kx*(1-u))*amp*ph:mode==='open'?Math.cos(kx*u)*amp*ph:Math.sin(kx*u)*amp*ph;
  if(mode==='string'){dot(g,x0,cy,5,CL.ink);dot(g,x1,cy,5,CL.ink)}else{box(g,x0,cy-amp-16,x1-x0,2*amp+32,CL.panel);ln(g,x0,cy-amp-16,x1,cy-amp-16,CL.ink,3);ln(g,x0,cy+amp+16,x1,cy+amp+16,CL.ink,3);if(mode==='closed')ln(g,x1,cy-amp-16,x1,cy+amp+16,CL.ink,5)}
  g.strokeStyle=CL.acc;g.lineWidth=3;g.beginPath();for(let i=0;i<=200;i++){const u=i/200;i?g.lineTo(x0+u*(x1-x0),cy-y(u)):g.moveTo(x0,cy-y(0))}g.stroke();
  g.globalAlpha=.25;g.beginPath();for(let i=0;i<=200;i++){const u=i/200;i?g.lineTo(x0+u*(x1-x0),cy+y(u)):g.moveTo(x0,cy+y(0))}g.stroke();g.globalAlpha=1;
  info(g,[P.lab||'Ondas estacionárias',(mode==='closed'?'Tubo fechado: '+n+'º harmônico (só ímpares)':n+'º harmônico: '+n+' “barriga(s)”')+'   f = '+nf(P.fn)+' Hz','L = '+nf(P.L)+' m']);
};
SC.doppler=(g,W,H,s,P)=>{
  const v=P.v||340,vf=P.vf||0,vo=P.vo||0,k=cl(vf/v,-.8,.8),cy=H*.55,c=60,T=.35,x0=W*.25,sx=x0+((s.t*k*c)%(W*.4)),age=s.t%T;
  for(let i=0;i<12;i++){const te=s.t-age-i*T,ex=x0+((te*k*c)%(W*.4)+W*.4)%(W*.4);const r=(s.t-te)*c;if(r>0&&r<W)ring(g,ex,cy,r,CL.acc,1.5)}
  dot(g,sx,cy,10,CL.red);if(vf)arrow(g,sx,cy-24,sx+Math.sign(vf)*40,cy-24,CL.red,3);
  const ox=W*.85;dot(g,ox,cy,9,CL.green);label(g,'observador',ox,cy+30,CL.green,'center',true);label(g,'fonte',sx,cy+30,CL.red,'center',true);
  info(g,[P.lab||'Efeito Doppler','f emitida = '+nf(P.f)+' Hz   f percebida = '+nf(P.fo)+' Hz','À frente da fonte as frentes de onda se espremem: som mais agudo']);
};
SC.sound=(g,W,H,s,P)=>{
  const b=P.b;if(!fin(b))return warn(g,W,H);const sx=W*.14,cy=H*.48;box(g,sx-30,cy-26,24,52,CL.ink);g.fillStyle=CL.ink;g.beginPath();g.moveTo(sx-6,cy-26);g.lineTo(sx+26,cy-50);g.lineTo(sx+26,cy+50);g.lineTo(sx-6,cy+26);g.fill();
  for(let i=0;i<5;i++){const r=40+((s.t*80+i*40)%200);g.globalAlpha=cl(b/120,.15,1)*(1-r/240);g.strokeStyle=CL.acc;g.lineWidth=3;g.beginPath();g.arc(sx+20,cy,r,-.6,.6);g.stroke()}g.globalAlpha=1;
  const bx=W*.52,bw=W*.42,y=H-60,X=v=>bx+v/140*bw;box(g,bx,y-16,bw,16,CL.panel,CL.line,1);box(g,bx,y-16,X(cl(b,0,140))-bx,16,b>85?CL.red:CL.acc);
  [[0,'limiar'],[30,'sussurro'],[60,'conversa'],[90,'trânsito'],[120,'show'],[140,'dor']].forEach(([v,n],i)=>{ln(g,X(v),y,X(v),y+6,CL.muted);label(g,v+'',X(v),y+20,CL.muted,'center',false,13);if(i%2===0||W>620)label(g,n,X(v),y-24-(i%2)*18,CL.muted,'center',false,13)});
  info(g,[P.lab||'Nível sonoro','β = '+nf(b,1)+' dB','+10 dB = intensidade 10 vezes maior']);
};
SC.pendulum=(g,W,H,s,P)=>{
  const L=P.L,gr=P.g||10;if(!fin(L,gr)||L<=0||gr<=0)return warn(g,W,H);const T=TAU*Math.sqrt(L/gr),Tv=cl(T,1,4),a=rad(18)*Math.cos(TAU*s.t/Tv),px=W*.42,py=40,len=H-110,bx=px+len*Math.sin(a),by=py+len*Math.cos(a);
  box(g,px-60,py-10,120,10,CL.ink);ln(g,px,py,px,py+len,CL.line,1,[4,4]);ln(g,px,py,bx,by,CL.ink,2);dot(g,bx,by,16,CL.red);
  g.strokeStyle=CL.muted;g.setLineDash([3,4]);g.beginPath();g.arc(px,py,len,PI/2-rad(18),PI/2+rad(18));g.stroke();g.setLineDash([]);
  info(g,[P.lab||'Pêndulo simples','T = 2π√(L/g) = '+nf(T)+' s','Massa e amplitude (pequena) não mudam o período']);
};

/* ---------- eletricidade ---------- */
SC.charges=(g,W,H,s,P)=>{
  const mode=P.mode,cy=H*.55;
  if(mode==='count'){const n=Math.min(200,Math.round(cl(Math.log10(P.n||1)*12,10,200)));for(let i=0;i<n;i++){const t=(s.t*.15+i/n)%1;dot(g,30+t*(W-60),cy-40+((i*37)%80),4,CL.acc)}info(g,[P.lab||'Carga quantizada','Q = n·e = '+nf(P.Q)+' C','Cada elétron leva 1,6×10⁻¹⁹ C; nunca existe meio elétron']);return}
  if(mode==='field'||mode==='pot'){const cx=W*.4,R=Math.min(W,H)*.42;for(let i=0;i<16;i++){const a=i*TAU/16;arrow(g,cx+22*Math.cos(a),cy+22*Math.sin(a),cx+R*Math.cos(a),cy+R*Math.sin(a),CL.line,1.5)}if(mode==='pot')for(let i=1;i<=4;i++)ring(g,cx,cy,R*i/4.5,CL.acc,1.2,[4,4]);
    dot(g,cx,cy,18,CL.red);label(g,'+',cx,cy+6,'#fff','center',true,18);const px=cx+R*.62;dot(g,px,cy,6,CL.ink);if(mode==='field')arrow(g,px,cy,px+60,cy,CL.green,3);ln(g,cx,cy+30,px,cy+30,CL.muted,1,[4,4]);label(g,'d',(cx+px)/2,cy+48,CL.muted,'center',true);
    info(g,[P.lab||(mode==='field'?'Campo elétrico':'Potencial elétrico'),mode==='field'?'E = '+nf(P.E)+' N/C, para fora de carga positiva':'V = '+nf(P.V)+' V; tracejados: mesmo potencial',mode==='field'?'Linhas mais juntas perto da carga: campo mais forte':'O potencial cai com 1/d (o campo com 1/d²)']);return}
  const x1=W*.3,x2=W*.65,F=P.F;dot(g,x1,cy,20,CL.red);dot(g,x2,cy,16,CL.red);label(g,'+',x1,cy+6,'#fff','center',true,18);label(g,'+',x2,cy+6,'#fff','center',true,18);
  const L=50+10*Math.sin(s.t*3);arrow(g,x1-24,cy,x1-24-L,cy,CL.acc,3);arrow(g,x2+20,cy,x2+20+L,cy,CL.acc,3);ln(g,x1,cy+40,x2,cy+40,CL.muted,1,[4,4]);label(g,'d = '+nf(P.d)+' m',(x1+x2)/2,cy+58,CL.muted,'center',true);
  info(g,[P.lab||'Força elétrica',mode==='energy'?'Eₚ = '+nf(P.Ep)+' J':'F = '+nf(F)+' N (repulsão: mesmo sinal)','Sinais opostos se atraem; iguais se repelem']);
};
SC.capacitor=(g,W,H,s,P)=>{
  const x1=W*.28,x2=W*.62,top=60,bot=H-50;box(g,x1-10,top,10,bot-top,CL.red);box(g,x2,top,10,bot-top,CL.acc);
  const n=7;for(let i=0;i<n;i++){const y=top+(i+.5)*(bot-top)/n;label(g,'+',x1-26,y+5,CL.red,'center',true);label(g,'−',x2+26,y+5,CL.acc,'center',true);arrow(g,x1+6,y,x2-6,y,CL.line,1.2)}
  const t=loop(s.t,1.6,.6)/1.6,px=x1+10+(x2-x1-20)*t*t;dot(g,px,(top+bot)/2,7,CL.red);arrow(g,px,(top+bot)/2-16,px+30,(top+bot)/2-16,CL.green,2);
  ln(g,x1,bot+16,x2,bot+16,CL.muted,1,[4,4]);label(g,'d',(x1+x2)/2,bot+34,CL.muted,'center',true);
  info(g,[P.lab||'Capacitor de placas',...(P.info||['Campo uniforme entre as placas'])]);
};
function loopCircuit(g,W,H,s,i,parts,txt){const m=Math.min(60,W*.12),x0=m,y0=56,x1=W-m,y1=H-40,w=x1-x0,h=y1-y0,per=2*(w+h),by=(y0+y1)/2;
  g.strokeStyle=CL.ink;g.lineWidth=3;g.strokeRect(x0,y0,w,h);
  if(parts.bat){box(g,x0-14,by-18,28,36,CL.bg);ln(g,x0-16,by-8,x0+16,by-8,CL.ink,3);ln(g,x0-8,by+8,x0+8,by+8,CL.ink,6);label(g,parts.bat,x0+22,by+5,CL.ink,'left',true)}
  const rx=(x0+x1)/2,rw=Math.min(140,w*.4);box(g,rx-rw/2,y0-12,rw,24,CL.bg);g.strokeStyle=CL.warm;g.lineWidth=3;g.beginPath();g.moveTo(rx-rw/2,y0);for(let k=1;k<8;k++)g.lineTo(rx-rw/2+rw*k/8,y0+(k%2?-10:10));g.lineTo(rx+rw/2,y0);g.stroke();label(g,parts.res||'R',rx,y0-20,CL.warm,'center',true);
  if(parts.motor){box(g,x1-20,by-20,40,40,CL.bg);ring(g,x1,by,18,CL.ink,3);label(g,'M',x1,by+5,CL.ink,'center',true);label(g,parts.motor,x1-26,by+5,CL.ink,'right',true)}
  const pos=u=>{let d=((u%1)+1)%1*per;if(d<h/2)return[x0,by-d];d-=h/2;if(d<w)return[x0+d,y0];d-=w;if(d<h)return[x1,y0+d];d-=h;if(d<w)return[x1-d,y1];d-=w;return[x0,y1-d]};
  s.u=((s.u||0)+.004*cl(i,0,20))%1;for(let k=0;k<26;k++){const[px,py]=pos(s.u+k/26);dot(g,px,py,4,CL.acc)}label(g,'i = '+nf(i)+' A',(x0+x1)/2,y1+26,CL.acc,'center',true);info(g,txt)}
SC.circuit=(g,W,H,s,P)=>{const i=P.i;if(!fin(i))return warn(g,W,H);loopCircuit(g,W,H,s,i,P.parts||{bat:'U',res:'R'},[P.lab||'Circuito',...(P.info||[])])};
SC.wire=(g,W,H,s,P)=>{
  const L=cl((P.L||1)/(P.Lref||P.L||1),.3,2)*W*.3,r=cl(Math.sqrt((P.A||1)/(P.Aref||P.A||1)),.3,2)*22,x0=W*.45-L/2,cy=H*.55;
  g.fillStyle=CL.warm;g.fillRect(x0,cy-r,L,2*r);g.beginPath();g.ellipse(x0+L,cy,r*.4,r,0,0,TAU);g.fill();g.fillStyle=CL.panel;g.beginPath();g.ellipse(x0,cy,r*.4,r,0,0,TAU);g.fill();g.strokeStyle=CL.ink;g.lineWidth=1.5;g.stroke();
  const n=Math.round(cl(r/2,4,16)),spd=fin(P.i)?cl(P.i,.2,6):1.5;for(let k=0;k<n*3;k++){const t=(s.t*.12*spd+k/(n*3))%1;dot(g,x0+t*L,cy-r*.8+((k*17)%n)/n*r*1.6,3,CL.acc)}
  if(P.mode==='count'){ln(g,W*.45,cy-r-16,W*.45,cy+r+16,CL.red,2,[4,4]);label(g,'seção do fio',W*.45,cy-r-22,CL.red,'center',true)}
  else{ln(g,x0,cy+r+16,x0+L,cy+r+16,CL.muted,1,[4,4]);label(g,'L',x0+L/2,cy+r+34,CL.muted,'center',true);label(g,'A',x0-r,cy-r-8,CL.muted,'center',true)}
  info(g,[P.lab||'Fio condutor',...(P.info||[])]);
};
SC.resistors=(g,W,H,s,P)=>{
  const Rs=(P.Rs||[]).filter(Number.isFinite),par=P.mode==='par',x0=50,x1=W-50,y0=70,y1=H-40;if(!Rs.length)return warn(g,W,H);
  const zig=(x,y,w,lab,vert)=>{box(g,x-w/2,y-12,w,24,CL.bg);g.strokeStyle=CL.warm;g.lineWidth=3;g.beginPath();g.moveTo(x-w/2,y);for(let k=1;k<8;k++)g.lineTo(x-w/2+w*k/8,y+(k%2?-9:9));g.lineTo(x+w/2,y);g.stroke();label(g,lab,x,y-18,CL.warm,'center',true)};
  g.strokeStyle=CL.ink;g.lineWidth=3;
  if(!par){g.strokeRect(x0,y0,x1-x0,y1-y0);Rs.forEach((R,i)=>zig(x0+(x1-x0)*(i+1)/(Rs.length+1),y0,Math.min(90,(x1-x0)/(Rs.length+1)*.7),'R'+(i+1)+' = '+nf(R)+' Ω'))}
  else{const ys=Rs.map((_,i)=>y0+(i)*(y1-y0-40)/Math.max(1,Rs.length-1));ln(g,x0,y0,x0,y1,CL.ink,3);ln(g,x0,y1,x1,y1,CL.ink,3);ln(g,x1,y1,x1,y0,CL.ink,3);const xa=W*.35,xb=W*.75;ln(g,xa,ys[0],xa,ys[ys.length-1],CL.ink,3);ln(g,xb,ys[0],xb,ys[ys.length-1],CL.ink,3);ln(g,x0,y0,xa,y0,CL.ink,3);ln(g,xb,y0,x1,y0,CL.ink,3);Rs.forEach((R,i)=>{ln(g,xa,ys[i],xb,ys[i],CL.ink,3);zig((xa+xb)/2,ys[i],Math.min(110,(xb-xa)*.6),'R'+(i+1)+' = '+nf(R)+' Ω')})}
  box(g,x0-14,(y0+y1)/2-16,28,32,CL.bg);ln(g,x0-14,(y0+y1)/2-6,x0+14,(y0+y1)/2-6,CL.ink,3);ln(g,x0-7,(y0+y1)/2+8,x0+7,(y0+y1)/2+8,CL.ink,6);
  const t=(s.t*.3)%1;if(!par){dot(g,x0+t*(x1-x0),y0,5,CL.acc)}else Rs.forEach((R,i)=>{const sp=1/R/Math.max(...Rs.map(r=>1/r));const ys=y0+(i)*(y1-y0-40)/Math.max(1,Rs.length-1);dot(g,W*.35+((s.t*.3*sp)%1)*W*.4,ys,5,CL.acc)});
  info(g,[P.lab||'Associação de resistores','R_eq = '+nf(P.Req)+' Ω',par?'Em paralelo a corrente se divide: mais corrente no menor R':'Em série passa a mesma corrente por todos']);
};
SC.bfield=(g,W,H,s,P)=>{
  for(let x=30;x<W;x+=40)for(let y=70;y<H;y+=40){dot(g,x,y,2.5,CL.line)}label(g,'B saindo da tela (•)',W-14,H-10,CL.muted,'right',false,13);
  if(P.mode==='wire'){const cy=H*.6,L=W*.5;ln(g,W*.25,cy,W*.25+L,cy,CL.warm,6);arrow(g,W*.3,cy+22,W*.45,cy+22,CL.acc,3);label(g,'i',W*.47,cy+27,CL.acc,'left',true);const F=12+6*Math.sin(s.t*3);arrow(g,W*.5,cy-8,W*.5,cy-8-60-F,CL.red,4);label(g,'F = '+nf(P.F)+' N',W*.5+10,cy-70,CL.red,'left',true);
    info(g,[P.lab||'Força em fio com corrente','F = B·i·L·sen θ','Regra da mão direita: dedos no B, polegar em i, palma empurra']);return}
  const cx=W*.45,cy=H*.55,R=Math.min(W,H)*.3,a=s.t*1.5,px=cx+R*Math.cos(a),py=cy+R*Math.sin(a);ring(g,cx,cy,R,CL.line,1.5,[4,4]);
  arrow(g,px,py,px-60*Math.sin(a),py+60*Math.cos(a),CL.green,3);arrow(g,px,py,px+(cx-px)*.35,py+(cy-py)*.35,CL.red,3);dot(g,px,py,9,CL.red);label(g,'v',px-70*Math.sin(a),py+70*Math.cos(a),CL.green,'center',true);label(g,'F',px+(cx-px)*.45,py+(cy-py)*.45-6,CL.red,'center',true);
  info(g,[P.lab||'Carga em campo magnético','A força é sempre perpendicular a v: a carga faz um círculo',fin(P.R)?'R = '+nf(P.R)+' m':fin(P.F)?'F = '+nf(P.F)+' N':'']);
};
SC.bsource=(g,W,H,s,P)=>{
  const cx=W*.45,cy=H*.55,mode=P.mode;
  if(mode==='wire'){for(let i=1;i<=5;i++){const r=i*Math.min(W,H)*.08;ring(g,cx,cy,r,CL.acc,1.5);const a=s.t*(1.2/i)+i;arrow(g,cx+r*Math.cos(a),cy+r*Math.sin(a),cx+r*Math.cos(a+.25),cy+r*Math.sin(a+.25),CL.acc,2)}dot(g,cx,cy,12,CL.warm);dot(g,cx,cy,3,CL.ink);label(g,'i saindo da tela',cx,cy+30,CL.warm,'center',true);
    info(g,[P.lab||'Campo de fio retilíneo','B = μ₀i/(2πd) = '+nf(P.B)+' T','Linhas circulares: o campo cai com a distância']);return}
  if(mode==='loop'){g.strokeStyle=CL.warm;g.lineWidth=6;g.beginPath();g.ellipse(cx,cy,30,Math.min(W,H)*.28,0,0,TAU);g.stroke();for(let i=-2;i<=2;i++){const y=cy+i*18;ln(g,cx-W*.3,y,cx+W*.3,y,CL.acc,1.5);const t=(s.t*.4+i*.1)%1;arrow(g,cx-W*.3+t*W*.6,y,cx-W*.3+t*W*.6+14,y,CL.acc,2)}
    info(g,[P.lab||'Campo no centro da espira','B = μ₀i/(2R) = '+nf(P.B)+' T','No centro o campo é perpendicular ao plano da espira']);return}
  const L=W*.5,x0=cx-L/2,n=Math.round(cl((P.N||10)/(P.L||1)/500,6,24));for(let i=0;i<n;i++){g.strokeStyle=CL.warm;g.lineWidth=4;g.beginPath();g.ellipse(x0+i*L/(n-1),cy,10,50,0,0,TAU);g.stroke()}
  for(let i=-1;i<=1;i++){const y=cy+i*20;ln(g,x0-40,y,x0+L+40,y,CL.acc,2);const t=(s.t*.4+i*.2)%1;arrow(g,x0-40+t*(L+80),y,x0-40+t*(L+80)+14,y,CL.acc,2)}
  info(g,[P.lab||'Campo no solenoide','B = μ₀Ni/L = '+nf(P.B)+' T','Dentro do solenoide o campo é quase uniforme, como num ímã']);
};
SC.induction=(g,W,H,s,P)=>{
  const mode=P.mode,cy=H*.55;
  if(mode==='bar'){const x0=W*.15,x1=W*.85,yt=cy-70,yb=cy+70;for(let x=x0;x<x1;x+=34)for(let y=yt+16;y<yb;y+=34)label(g,'×',x+10,y+6,CL.line,'center',false,16);ln(g,x0,yt,x1,yt,CL.ink,3);ln(g,x0,yb,x1,yb,CL.ink,3);ln(g,x0,yt,x0,yb,CL.ink,3);
    const bx=x0+40+((s.t*60)%(x1-x0-80));ln(g,bx,yt-10,bx,yb+10,CL.warm,7);arrow(g,bx,cy,bx+60,cy,CL.green,3);label(g,'v',bx+66,cy+5,CL.green,'left',true);box(g,x0+4,yt+4,bx-x0-8,yb-yt-8,'rgba(29,78,216,.08)');
    info(g,[P.lab||'Barra em movimento','ε = B·L·v = '+nf(P.eps)+' V','A área do circuito cresce, o fluxo varia e aparece corrente']);return}
  if(mode==='faraday'){const cx=W*.55;for(let i=0;i<8;i++){g.strokeStyle=CL.warm;g.lineWidth=4;g.beginPath();g.ellipse(cx+i*10,cy,8,46,0,0,TAU);g.stroke()}const mx=W*.12+(W*.28)*(.5+.5*Math.sin(s.t*1.6));box(g,mx,cy-18,50,36,CL.red);box(g,mx+50,cy-18,50,36,CL.acc);label(g,'N',mx+25,cy+5,'#fff','center',true);label(g,'S',mx+75,cy+5,'#fff','center',true);
    const nd=Math.cos(s.t*1.6),gx=W*.8,gy=H*.28;ring(g,gx,gy,34,CL.ink,2);ln(g,gx,gy,gx+30*Math.sin(nd*.9),gy-30*Math.cos(nd*.9),CL.red,3);label(g,'corrente induzida',gx,gy+54,CL.muted,'center',false,13);
    info(g,[P.lab||'Indução de Faraday','|ε| = ΔΦ/Δt = '+nf(P.eps)+' V','Ímã parado: nada acontece. Ímã em movimento: corrente']);return}
  const th=P.th||0,ang=rad(th)+(P.spin?s.t:0),cx=W*.45;for(let y=60;y<H-20;y+=32){ln(g,40,y,W-40,y,CL.line,1.5);arrow(g,W-80,y,W-50,y,CL.line,1.5)}
  g.strokeStyle=CL.warm;g.lineWidth=5;g.beginPath();g.ellipse(cx,cy,Math.max(3,Math.abs(60*Math.cos(ang))),90,0,0,TAU);g.stroke();
  info(g,[P.lab||'Fluxo magnético','Φ = B·A·cos θ = '+nf(P.Phi)+' Wb','Espira de frente para o campo: fluxo máximo']);
};
SC.transformer=(g,W,H,s,P)=>{
  const {U1,U2,N1,N2}=P;if(!fin(U1,U2,N1,N2))return warn(g,W,H);const cx=W*.45,cy=H*.55,cw=W*.36,ch=H*.5;box(g,cx-cw/2,cy-ch/2,cw,ch,CL.muted);box(g,cx-cw/2+30,cy-ch/2+30,cw-60,ch-60,CL.bg);
  const coil=(x,n,col)=>{const k=Math.round(cl(n/Math.max(N1,N2)*12,2,12));for(let i=0;i<k;i++){const y=cy-ch/2+40+i*(ch-80)/Math.max(1,k-1);g.strokeStyle=col;g.lineWidth=4;g.beginPath();g.ellipse(x,y,26,6,0,0,TAU);g.stroke()}};
  coil(cx-cw/2+15,N1,CL.red);coil(cx+cw/2-15,N2,CL.acc);
  const sw=(x,amp,col)=>{g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();for(let i=0;i<=60;i++){const xx=x+i;const y=H*.14-amp*Math.sin(i/8-s.t*5);i?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke()};const mU=Math.max(U1,U2);sw(cx-cw/2-30,26*U1/mU,CL.red);sw(cx+cw/2-30,26*U2/mU,CL.acc);
  label(g,'N₁ = '+nf(N1,0),cx-cw/2+15,cy+ch/2+22,CL.red,'center',true);label(g,'N₂ = '+nf(N2,0),cx+cw/2-15,cy+ch/2+22,CL.acc,'center',true);
  info(g,[P.lab||'Transformador','U₁ = '+nf(U1)+' V → U₂ = '+nf(U2)+' V',U2<U1?'Abaixador: menos espiras no secundário':'Elevador: mais espiras no secundário']);
};

/* ---------- física moderna ---------- */
SC.photon=(g,W,H,s,P)=>{
  const nm=fin(P.la)?P.la*1e9:fin(P.f)?3e8/P.f*1e9:500,col=wl2rgb(nm),mx=W*.72,cy=H*.55,t=loop(s.t,2,.8)/2,px=30+t*(mx-60);
  box(g,mx,60,W-mx-20,H-100,CL.muted);label(g,'metal',mx+(W-mx-20)/2,54,CL.muted,'center',true);
  g.strokeStyle=col;g.lineWidth=3;g.beginPath();const wl=cl(nm/25,8,40);for(let i=0;i<=80;i++){const x=px-80+i;const env=Math.exp(-(((i-40)/22)**2));const y=cy-18*env*Math.sin(TAU*x/wl);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
  if(P.mode==='photo'){const ok=(P.Ec||0)>0;if(t>=1||t>.98){}const et=loop(s.t,2,.8);if(ok&&et>1.9-.01){} if(ok){const k=(s.t%2.8)-2;if(k>0){const ex=mx-k*cl(P.Ec,0.2,5)*60;dot(g,ex,cy-30,7,CL.acc);arrow(g,ex,cy-46,ex-40,cy-46,CL.acc,2);label(g,'elétron',ex,cy-56,CL.acc,'center',true)}}else label(g,'energia insuficiente: nenhum elétron sai',mx-10,cy+60,CL.red,'right',true)}
  info(g,[P.lab||'Fóton','λ ≈ '+nf(nm,0)+' nm'+(nm>=380&&nm<=750?' (luz visível)':nm<380?' (ultravioleta)':' (infravermelho)'),P.mode==='photo'?'E_c = hf − W = '+nf(P.Ec)+' eV':'E = '+nf(P.E)+' J']);
};
SC.matter=(g,W,H,s,P)=>{
  const cy=H*.55,x=40+((s.t*80)%(W-80));g.strokeStyle=CL.acc;g.lineWidth=2.5;g.beginPath();for(let i=0;i<=160;i++){const xx=x-80+i,env=Math.exp(-(((i-80)/40)**2));const y=cy-30*env*Math.sin(xx/9);i?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke();dot(g,x,cy,8,CL.red);
  info(g,[P.lab||'Onda de matéria','λ = h/(m·v) = '+nf(P.la)+' m','Para um elétron é do tamanho de um átomo; para uma bola, impossível de medir']);
};
SC.mc2=(g,W,H,s,P)=>{
  const E=P.E;if(!fin(E))return warn(g,W,H);const cx=W*.3,cy=H*.55,pulse=.5+.5*Math.sin(s.t*3);
  for(let i=0;i<14;i++){const a=i*TAU/14+s.t*.3,r=40+pulse*50;arrow(g,cx+30*Math.cos(a),cy+30*Math.sin(a),cx+r*Math.cos(a),cy+r*Math.sin(a),CL.warm,2)}dot(g,cx,cy,24,CL.red);label(g,'m',cx,cy+5,'#fff','center',true);
  const rows=[['Energia',nf(E)+' J'],['Em kWh',nf(E/3.6e6)+' kWh'],['TNT equivalente',nf(E/4.184e9)+' t'],['Casas por 1 mês (150 kWh)',nf(E/3.6e6/150,0)]];rows.forEach(([a,b],i)=>{label(g,a,W*.55,90+i*34,CL.muted);label(g,b,W*.55,110+i*34-4,CL.ink,'left',true)});
  info(g,[P.lab||'Massa é energia','E = m·c²']);
};
SC.relativity=(g,W,H,s,P)=>{
  const gm=P.gm;if(!fin(gm)||gm<1)return warn(g,W,H);const cy=H*.58,h=H*.36,Tr=1.2,Tm=Tr*gm,cx1=W*.22;
  const clock=(x,y,t,T,lab,col,move)=>{box(g,x-30,y-h/2-6,60,6,CL.ink);box(g,x-30,y+h/2,60,6,CL.ink);const u=(t%T)/T,yy=u<.5?y+h/2-u*2*h:y-h/2+(u-.5)*2*h;dot(g,x,yy,6,col);label(g,lab,x,y+h/2+28,CL.ink,'center',true)};
  clock(cx1,cy,s.t,Tr,'em repouso',CL.acc);const v=Math.sqrt(1-1/(gm*gm)),x=W*.45+((s.t*v*90)%(W*.45));clock(x,cy,s.t,Tm,'em movimento',CL.red);
  if(P.mode==='length'){const L0=W*.28;box(g,W*.15,60,L0,20,CL.acc);box(g,W*.55,60,L0/gm,20,CL.red);label(g,'L₀',W*.15+L0/2,54,CL.acc,'center',true);label(g,'L = L₀/γ',W*.55+L0/gm/2,54,CL.red,'center',true)}
  info(g,[P.lab||'Relatividade','γ = '+nf(gm,3)+' (v = '+nf(v,3)+'c)',P.mode==='length'?'':'O relógio em movimento bate '+nf(gm,2)+' vezes mais devagar']);
};
SC.decay=(g,W,H,s,P)=>{
  const {m0,T,t}=P;if(!fin(m0,T,t)||T<=0)return warn(g,W,H);const tt=loop(s.t,4,1.2)/4*t,f=Math.pow(2,-tt/T),N=100,gx=20,gy=56,cs=Math.min((W*.45-gx)/10,(H-80)/10);
  for(let i=0;i<N;i++){const r=((i*7919)%N)/N,alive=r<f;dot(g,gx+(i%10+.5)*cs,gy+(Math.floor(i/10)+.5)*cs,cs*.36,alive?CL.green:CL.line)}
  const px=W*.52,py=H-40,pw=W*.44,ph=H-110,X=u=>px+u/Math.max(t,T)*pw,Y=v=>py-v*ph;ln(g,px,py,px+pw,py,CL.ink,1.5);ln(g,px,py,px,py-ph,CL.ink,1.5);
  g.strokeStyle=CL.acc;g.lineWidth=2.5;g.beginPath();for(let i=0;i<=60;i++){const u=Math.max(t,T)*i/60;i?g.lineTo(X(u),Y(2**(-u/T))):g.moveTo(X(0),Y(1))}g.stroke();
  for(let k=1;X(k*T)<=px+pw;k++){ln(g,X(k*T),py,X(k*T),Y(2**-k),CL.muted,1,[3,3]);label(g,k+'T',X(k*T),py+18,CL.muted,'center',false,13)}dot(g,X(tt),Y(f),6,CL.red);
  info(g,[P.lab||'Meia-vida','resta '+nf(f*100,1)+'% = '+nf(m0*f)+' g','A cada meia-vida, metade dos núcleos restantes decai']);
};

window.CENAS={SC,readColors,CL,nf};
})();
