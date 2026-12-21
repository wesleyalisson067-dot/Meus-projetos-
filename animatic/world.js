// ===== cenário, efeitos, câmera e roteiro =====
let CAM={x:0,y:0,z:1,r:0,s:0};
const HOR=-170;
function wy(y){return H*.64+(y-CAM.y)*CAM.z}
function sky(theme,T){
 const top=theme==='dark'?'#120a1c':'#1c1230',mid=theme==='dark'?'#4a1230':'#7a2a3a',bot=theme==='dark'?'#a8321c':'#f29a3a';
 const hz=clamp(wy(HOR),H*.2,H*1.2);
 const g=ctx.createLinearGradient(0,0,0,hz);g.addColorStop(0,top);g.addColorStop(.55,mid);g.addColorStop(1,bot);ctx.fillStyle=g;ctx.fillRect(0,0,W,Math.max(hz,0));
 const sx=W*.5-CAM.x*.03*CAM.z,sy=hz-95*CAM.z;
 const sg=ctx.createRadialGradient(sx,sy,10,sx,sy,260*CAM.z);sg.addColorStop(0,'rgba(255,240,190,1)');sg.addColorStop(.18,'rgba(255,200,110,.95)');sg.addColorStop(.5,'rgba(255,130,60,.35)');sg.addColorStop(1,'rgba(255,100,40,0)');
 ctx.fillStyle=sg;ctx.fillRect(0,0,W,hz+40);
 // nuvens em faixas
 for(let i=0;i<9;i++){const yy=hz-(40+i*58)*CAM.z,xx=((rnd(i)*W*2-CAM.x*.05*CAM.z+T*(8+i*2))%(W*1.6))-W*.3;
  ctx.fillStyle=`rgba(40,14,34,${.55-i*.03})`;ctx.beginPath();ctx.ellipse(xx,yy,(190+rnd(i+9)*160)*CAM.z,(14+rnd(i+3)*12)*CAM.z,0,0,7);ctx.fill();}
 // montanhas
 ctx.fillStyle='#2a0f22';ctx.beginPath();ctx.moveTo(0,hz);
 for(let i=0;i<=12;i++)ctx.lineTo(i*W/12,hz-(30+rnd(i*1.7)*70)*CAM.z-CAM.x*0);ctx.lineTo(W,hz);ctx.fill();
}
function column(x,y,h,w,col,broken){
 ctx.fillStyle=col;ctx.strokeStyle='#0c060c';ctx.lineWidth=3;
 if(broken<0){ctx.beginPath();ctx.rect(x-w/2,y-h,w,h);ctx.fill();ctx.stroke();ctx.fillRect(x-w*.7,y-h-14,w*1.4,16);ctx.fillRect(x-w*.7,y-6,w*1.4,10);
  ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=2;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x-w/2+i*w/4,y-h);ctx.lineTo(x-w/2+i*w/4,y);ctx.stroke()}}
 else{const b=broken,hb=h*.38;ctx.beginPath();ctx.rect(x-w/2,y-hb,w,hb);ctx.fill();ctx.stroke();
  ctx.save();ctx.translate(x+w*.4,y-hb);const a=clamp(b*1.6,0,1.1);ctx.rotate(a);ctx.translate(0,-(h-hb)*.5-b*60);
  ctx.beginPath();ctx.rect(-w/2,-(h-hb)/2,w,h-hb);ctx.fill();ctx.stroke();ctx.restore();}
}
function ground(T){
 const x0=CAM.x-2200,x1=CAM.x+2200;
 const g=ctx.createLinearGradient(0,HOR,0,520);g.addColorStop(0,'#5a2a20');g.addColorStop(.25,'#3c1d19');g.addColorStop(1,'#150b0c');
 ctx.fillStyle=g;ctx.fillRect(x0,HOR,x1-x0,800);
 ctx.fillStyle='rgba(255,150,70,.18)';ctx.fillRect(x0,HOR,x1-x0,26);
 ctx.strokeStyle='rgba(0,0,0,.32)';ctx.lineWidth=2;
 for(let i=-18;i<=18;i++){ctx.beginPath();ctx.moveTo(CAM.x+i*20,HOR);ctx.lineTo(CAM.x+i*210,520);ctx.stroke()}
 for(let j=1;j<8;j++){const yy=HOR+Math.pow(j/8,2)*700;ctx.beginPath();ctx.moveTo(x0,yy);ctx.lineTo(x1,yy);ctx.stroke()}
 // rachaduras fixas
 ctx.strokeStyle='#0c0608';ctx.lineWidth=3;
 for(let i=0;i<30;i++){let px=-1500+i*130+rnd(i)*60,py=20+rnd(i+4)*120;ctx.beginPath();ctx.moveTo(px,py);for(let k=0;k<4;k++){px+=(rnd(i*5+k)-.3)*60;py+=(rnd(i*3+k)-.5)*26;ctx.lineTo(px,py)}ctx.stroke()}
}
function bgWorld(shot,T,lt){
 ground(T);
 // colunas distantes (parallax) e médias
 for(let i=-6;i<=6;i++){const f=.4;const bx=i*330+rnd(i)*90+CAM.x*(1-f);column(bx,HOR+6,150+rnd(i+2)*80,26,'#3a1a26',-1)}
 for(let i=-6;i<=6;i++){const f=.7;const bx=i*470+160+rnd(i+11)*120+CAM.x*(1-f);column(bx,-80,230+rnd(i+5)*120,44,'#4a2230',-1)}
 if(shot.wall){const wx=shot.wall;ctx.fillStyle='#4a2a2a';ctx.strokeStyle='#0c060c';ctx.lineWidth=4;ctx.fillRect(wx,-560,700,620);ctx.strokeRect(wx,-560,700,620);
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;for(let r=0;r<14;r++){const yy=-560+r*44;ctx.beginPath();ctx.moveTo(wx,yy);ctx.lineTo(wx+700,yy);ctx.stroke();for(let c=0;c<10;c++){const xx=wx+(c*72+(r%2)*36);ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx,yy+44);ctx.stroke()}}}
 if(shot.col){const b=lt>shot.col.tb?(lt-shot.col.tb):-1;column(shot.col.x,0,420,70,'#5a2c36',b)}
}
function drawShadow(x,w){ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x,8,w,12,0,0,7);ctx.fill()}
// ---------- efeitos ----------
function starburst(x,y,R,a){const n=14;ctx.beginPath();for(let i=0;i<n*2;i++){const r=i%2?R*.36:R*(i%4===0?1:.72);const ang=i*Math.PI/n+.2;ctx.lineTo(x+Math.cos(ang)*r,y+Math.sin(ang)*r)}ctx.closePath();
 ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.fill();ctx.strokeStyle=`rgba(255,190,60,${a})`;ctx.lineWidth=8;ctx.stroke();}
function fxWorld(list,lt,T){
 for(const f of list){const u=lt-f.t0;if(u<0)continue;
  if(f.k==='impact'){const d=f.d||.28;if(u>d)continue;const p=u/d;starburst(f.x,f.y,(f.s||150)*(.5+E.snap(p)),1-p*.9);
   ctx.strokeStyle=`rgba(255,255,255,${1-p})`;ctx.lineWidth=10*(1-p);ctx.beginPath();ctx.arc(f.x,f.y,(f.s||150)*(.4+p*1.6),0,7);ctx.stroke();}
  if(f.k==='ring'){const d=f.d||.6;if(u>d)continue;const p=u/d;ctx.strokeStyle=(f.c||'rgba(255,255,255,')+(1-p)+')';ctx.lineWidth=14*(1-p)+2;ctx.beginPath();ctx.ellipse(f.x,f.y,(f.s||200)*E.out(p),(f.s||200)*E.out(p)*.35,0,0,7);ctx.stroke();}
  if(f.k==='slash'){const d=f.d||.22;if(u>d+.15)continue;const pr=E.out(clamp(u/d));const a0=f.a0*D,a1=f.a1*D;const head=lerp(a0,a1,pr),tail=lerp(a0,a1,Math.max(0,pr-.7)+ (u>d?(u-d)/.15*.3:0));
   const R=f.r,th=f.w||34;ctx.save();ctx.shadowColor=f.c||'#fff';ctx.shadowBlur=24;ctx.fillStyle=f.c||'#fff';ctx.globalAlpha*=1-clamp((u-d)/.15)*.8;
   ctx.beginPath();const n=18;for(let i=0;i<=n;i++){const a=lerp(tail,head,i/n);ctx.lineTo(f.x+Math.cos(a)*R,f.y+Math.sin(a)*R)}
   for(let i=n;i>=0;i--){const a=lerp(tail,head,i/n);const k=Math.sin(i/n*Math.PI*.5);ctx.lineTo(f.x+Math.cos(a)*(R-th*k),f.y+Math.sin(a)*(R-th*k))}ctx.closePath();ctx.fill();ctx.restore();}
  if(f.k==='sparks'){const d=.45;if(u>d)continue;const p=u/d;ctx.strokeStyle=`rgba(255,${200+rnd(1)*50|0},90,${1-p})`;ctx.lineWidth=4*(1-p)+1;
   for(let i=0;i<16;i++){const a=rnd(i+f.t0*7)*6.28,r0=20+p*60*(.5+rnd(i*3)),r1=r0+30*(1-p)+8;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r0,f.y+Math.sin(a)*r0*.8);ctx.lineTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1*.8);ctx.stroke()}}
  if(f.k==='dust'){const d=.9;if(u>d)continue;const p=u/d;for(let i=0;i<(f.n||5);i++){const rr=(14+rnd(i)*20)*(1+p*2.2);ctx.fillStyle=`rgba(150,100,70,${.5*(1-p)})`;ctx.beginPath();ctx.arc(f.x+(rnd(i+2)-.5)*120*p*2,f.y-8-p*50*rnd(i+5),rr,0,7);ctx.fill()}}
  if(f.k==='crack'){const p=E.out(clamp(u/(f.d||.35)));ctx.strokeStyle='#0a0407';ctx.lineWidth=5;ctx.lineCap='round';
   for(let b=0;b<(f.n||5);b++){let px=f.x,py=f.y;ctx.beginPath();ctx.moveTo(px,py);const a=(f.wall?(b/(f.n||5))*6.28:(b-(f.n||5)/2)*.28);for(let k=1;k<=7*p;k++){const ang=f.wall?a+(rnd(b*9+k)-.5)*.9:a+(rnd(b*9+k)-.5)*.6;px+=(f.wall?Math.cos(ang):Math.cos(ang*.3)*1.0+.3*(b-(f.n||5)/2))*34;py+=(f.wall?Math.sin(ang):Math.sin(ang)*.25)*34;ctx.lineTo(px,py)}ctx.stroke()}}
  if(f.k==='proj'){if(u>(f.t1-f.t0))continue;const p=u/(f.t1-f.t0);const x=lerp(f.x0,f.x1,p),y=lerp(f.y0,f.y1,p);const dir=Math.sign(f.x1-f.x0)||1;
   ctx.save();ctx.shadowColor='#b05cff';ctx.shadowBlur=40;ctx.translate(x,y);ctx.rotate(Math.atan2(f.y1-f.y0,f.x1-f.x0));
   ctx.fillStyle='#e8d0ff';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-40,-(f.s||150),-130,0);ctx.quadraticCurveTo(-40,(f.s||150),0,0);ctx.fill();
   ctx.fillStyle='rgba(170,90,255,.6)';ctx.beginPath();ctx.moveTo(-110,0);ctx.quadraticCurveTo(-60,-(f.s||150)*.9,-300,0);ctx.quadraticCurveTo(-60,(f.s||150)*.9,-110,0);ctx.fill();ctx.restore();}
  if(f.k==='split'){const d=.5;if(u>d)continue;const p=E.out(u/d);ctx.save();ctx.shadowColor='#b05cff';ctx.shadowBlur=30;ctx.globalAlpha=1-p;ctx.fillStyle='#e8d0ff';
   for(const s of[-1,1]){ctx.save();ctx.translate(f.x+s*0*p,f.y+s*p*150);ctx.rotate(s*p*.5);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(40,s*-(f.s||150)*.6,130,0);ctx.quadraticCurveTo(40,0,0,0);ctx.fill();ctx.restore()}ctx.restore();}
 }
}
function fxScreen(list,lt,T){
 for(const f of list){const u=lt-f.t0;
  if(f.k==='speed'&&lt>=f.t0&&lt<=f.t1){const seed=Math.floor(T*14);const n=70;ctx.save();ctx.fillStyle=`rgba(255,255,255,${f.a||.5})`;
   for(let i=0;i<n;i++){if(f.m==='h'){const y=rnd(i+seed*3)*H,len=160+rnd(i*5+seed)*420,x=((rnd(i*7)*1.6*W+T*(1800+rnd(i)*900))%(W+len))-len;ctx.fillRect(x,y,len,2+rnd(i*3)*4)}
    else{const a=rnd(i+seed*9)*6.283,r0=(.28+rnd(i*5+seed)*.12)*H,r1=H*.95,w=(.004+rnd(i*3+seed)*.012);ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*r0,H*.5+Math.sin(a)*r0);ctx.lineTo(W/2+Math.cos(a-w)*r1,H*.5+Math.sin(a-w)*r1);ctx.lineTo(W/2+Math.cos(a+w)*r1,H*.5+Math.sin(a+w)*r1);ctx.fill()}}ctx.restore()}
  if(f.k==='flash'&&u>=0&&u<(f.d||.2)){ctx.fillStyle=(f.c||'rgba(255,255,255,')+(f.a??.9)*(1-u/(f.d||.2))+')';ctx.fillRect(0,0,W,H)}
  if(f.k==='hold'&&u>=0){const p=clamp((u-(f.h||0))/(f.d||.5));ctx.fillStyle=`rgba(255,255,255,${1-p})`;if(p<1)ctx.fillRect(0,0,W,H)}
  if(f.k==='neg'&&u>=0&&u<(f.d||.12)){ctx.save();ctx.globalCompositeOperation='difference';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.restore()}
  if(f.k==='bars'){const b=f.h||110;ctx.fillStyle='#000';ctx.fillRect(0,0,W,b);ctx.fillRect(0,H-b,W,b)}
  if(f.k==='black'&&u>=0){ctx.fillStyle=`rgba(0,0,0,${clamp(u/(f.d||.6))})`;ctx.fillRect(0,0,W,H)}
 }
}
function caption(txt,lt){for(const c of txt||[]){if(lt>=c.t0&&lt<=c.t1){ctx.save();ctx.font='bold 46px "DejaVu Sans",Arial,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
 const lines=c.s.split('|');lines.forEach((ln,i)=>{const y=H-170+i*56-(lines.length-1)*56;ctx.strokeStyle='#000';ctx.lineWidth=10;ctx.strokeText(ln,W/2,y);ctx.fillStyle=c.c||'#fff';ctx.fillText(ln,W/2,y)});ctx.restore()}}}
function ambient(T){ctx.save();for(let i=0;i<46;i++){const x=((rnd(i)*W*1.5+T*(120+rnd(i+1)*160))%(W+80))-40,y=rnd(i+9)*H;ctx.fillStyle=`rgba(255,200,150,${.12+rnd(i+3)*.18})`;ctx.fillRect(x,y,6+rnd(i)*18,2)}ctx.restore()}
function vignette(){const g=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.78);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
// ---------- linha do tempo ----------
const kk=(t,n,x,o)=>K(t,n,x,Object.assign({f:1},o)),hh=(t,n,x,o)=>K(t,n,x,Object.assign({f:-1},o));
const cm=(t,x,y,z,r=0,s=0,e)=>({t,x,y,z,r,s,e});
function runKF(c,x0,x1,t0,t1,step,mk){const a=[];const n=Math.round((t1-t0)/step);for(let i=0;i<=n;i++){const u=i/n;a.push(mk(t0+i*step,i%2?'runB':'runA',lerp(x0,x1,u)))}return a}
function dusts(x0,x1,t0,t1,step){const a=[];for(let t=t0;t<t1;t+=step)a.push({k:'dust',t0:t,x:lerp(x0,x1,(t-t0)/(t1-t0)),y:0,n:3});return a}
const SH=[];
function S(o){SH.push(o)}
