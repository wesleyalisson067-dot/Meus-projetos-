// ===== Motor de animação 2D da luta (tudo desenhado por código) =====
const W=720,H=1280,D=Math.PI/180;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const E={out:t=>1-Math.pow(1-t,3),snap:t=>1-Math.pow(1-t,5),lin:t=>t,in:t=>t*t*t,io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,hold:t=>t>=1?1:0};
function rnd(s){s=Math.sin(s*127.1+311.7)*43758.5453;return s-Math.floor(s)}
// ---------- poses (ângulos em graus; membros medidos a partir de "para baixo", + = para frente) ----------
const BASE={lean:0,hd:0,hu:0,hs:0,bu:0,bs:0,au:0,as:0,cu:0,cs:0,sw:0,py:0,rot:0,air:0,aura:0,eye:0,glow:0,x:0,hurt:0};
const PO={
 idleK:{lean:3,hu:8,hs:4,bu:-10,bs:-6,au:22,as:32,cu:6,cs:26,sw:140},
 idleH:{lean:6,hu:14,hs:6,bu:-18,bs:-12,au:30,as:70,cu:10,cs:40,sw:100,py:6},
 runA:{lean:20,hu:62,hs:25,bu:-38,bs:-95,au:-35,as:-10,cu:55,cs:85,sw:165},
 runB:{lean:20,hu:-38,hs:-95,bu:62,bs:25,au:55,as:85,cu:-35,cs:-10,sw:115},
 windup:{lean:-10,hu:12,hs:8,bu:-22,bs:-16,au:165,as:175,cu:35,cs:60,sw:-25,py:4},
 slashDown:{lean:34,hu:48,hs:14,bu:-36,bs:-12,au:95,as:100,cu:-35,cs:-15,sw:150,py:34},
 guardK:{lean:10,hu:28,hs:6,bu:-28,bs:-24,au:55,as:80,cu:78,cs:100,sw:75,py:20},
 thrustK:{lean:24,hu:58,hs:10,bu:-40,bs:-34,au:88,as:90,cu:-30,cs:-10,sw:90,py:34},
 bash:{lean:28,hu:50,hs:12,bu:-38,bs:-20,au:-20,as:10,cu:92,cs:96,sw:170,py:30},
 hit:{lean:-35,hu:30,hs:55,bu:10,bs:40,au:130,as:150,cu:110,cs:140,sw:150,hd:-20},
 down:{lean:-6,hu:30,hs:10,bu:-10,bs:-30,au:60,as:80,cu:40,cs:60,sw:170,py:128,rot:-86},
 kneel:{lean:34,hu:82,hs:2,bu:-8,bs:-100,au:40,as:60,cu:30,cs:12,sw:165,py:62},
 rise:{lean:20,hu:32,hs:8,bu:-30,bs:-52,au:30,as:50,cu:20,cs:40,sw:150,py:30},
 dashLow:{lean:55,hu:72,hs:30,bu:-46,bs:-100,au:72,as:100,cu:-50,cs:-30,sw:100,py:52},
 slashDiagUp:{lean:14,hu:44,hs:12,bu:-32,bs:-20,au:150,as:140,cu:-30,cs:0,sw:30,py:20},
 slashDiagEnd:{lean:34,hu:50,hs:16,bu:-34,bs:-14,au:60,as:70,cu:-30,cs:-10,sw:150,py:34},
 slashH:{lean:24,hu:46,hs:12,bu:-34,bs:-22,au:92,as:92,cu:-30,cs:-8,sw:92,py:30},
 slashBack:{lean:8,hu:28,hs:8,bu:-30,bs:-24,au:-20,as:20,cu:20,cs:40,sw:-60,py:20},
 kick:{lean:-14,hu:98,hs:82,bu:-4,bs:-2,au:40,as:70,cu:20,cs:50,sw:125},
 dodge:{lean:-32,hu:20,hs:10,bu:-36,bs:-30,au:50,as:70,cu:40,cs:60,sw:80,py:16},
 jump:{lean:10,hu:70,hs:20,bu:58,bs:-40,au:150,as:160,cu:30,cs:60,sw:20,air:100},
 tuck:{lean:20,hu:100,hs:20,bu:95,bs:10,au:120,as:150,cu:90,cs:140,sw:60,air:140},
 charge:{lean:5,hu:30,hs:10,bu:-30,bs:-22,au:20,as:10,cu:24,cs:8,sw:172,py:26,aura:1,eye:1,glow:1},
 pinned:{lean:-12,hu:6,hs:6,bu:0,bs:5,au:14,as:8,cu:10,cs:6,sw:178,air:40,hd:-18,py:0},
 grab:{lean:12,hu:38,hs:10,bu:-32,bs:-30,au:92,as:98,cu:-20,cs:0,sw:150,py:28},
 recover:{lean:30,hu:60,hs:10,bu:-20,bs:-70,au:60,as:80,cu:30,cs:70,sw:120,py:70},
 energy:{lean:22,hu:44,hs:12,bu:-34,bs:-20,au:118,as:108,cu:-20,cs:-5,sw:70,py:30,glow:1,aura:.8,eye:1},
 flip:{lean:0,hu:60,hs:30,bu:40,bs:10,au:140,as:120,cu:60,cs:90,sw:40,air:130},
 tackle:{lean:48,hu:66,hs:16,bu:-44,bs:-60,au:30,as:50,cu:60,cs:70,sw:110,py:44},
 stagger:{lean:-20,hu:34,hs:20,bu:-22,bs:-30,au:70,as:100,cu:40,cs:70,sw:100,py:10},
 lunge:{lean:40,hu:74,hs:14,bu:-44,bs:-60,au:96,as:98,cu:-40,cs:-20,sw:96,py:44},
 victory:{lean:-4,hu:10,hs:6,bu:-12,bs:-8,au:10,as:20,cu:8,cs:16,sw:176,py:0},
 walkA:{lean:6,hu:26,hs:8,bu:-22,bs:-34,au:22,as:32,cu:6,cs:26,sw:140},
 walkB:{lean:6,hu:-22,hs:-34,bu:26,bs:8,au:22,as:32,cu:6,cs:26,sw:140},
 beat:{lean:40,hu:30,hs:10,bu:-20,bs:-30,au:40,as:70,cu:40,cs:80,sw:110,py:60,hurt:1},
};
function pose(n,o={}){return Object.assign({},BASE,PO[n],o)}
function K(t,n,x,o={}){return Object.assign({t},pose(n),{x,n,r0:(PO[n]&&PO[n].rot)||0},o)}
function mix(a,b,k){const r={};for(const key in b){if(typeof b[key]==='number')r[key]=lerp(a[key]??b[key],b[key],k);else r[key]=b[key]}return r}
function track(kfs,t){
 if(t<=kfs[0].t)return kfs[0];
 for(let i=0;i<kfs.length-1;i++){const a=kfs[i],b=kfs[i+1];
  if(t<b.t){const u=clamp((t-a.t)/(b.t-a.t));const e=E[b.e||'out'](u);const m=mix(a,b,e);m.f=a.f;m.n=(e>=.5?b.n:a.n);m.face=e>=.5?b.face:a.face;return m}}
 return kfs[kfs.length-1];
}
// ---------- desenho ----------
const OUT='#14111b';
function limb(a,b,w,fill,ol=OUT){ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=ol;ctx.lineWidth=w+7;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 ctx.strokeStyle=fill;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
function pt(from,ang,len){return{x:from.x+len*Math.sin(ang*D),y:from.y+len*Math.cos(ang*D)}}
function dot(p,r,fill){ctx.fillStyle=OUT;ctx.beginPath();ctx.arc(p.x,p.y,r+3,0,7);ctx.fill();ctx.fillStyle=fill;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();}
function poly(pts,fill,ol=OUT,lw=4){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(ol){ctx.strokeStyle=ol;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke()}}
function silver(x0,y0,x1,y1){const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#f3f5fa');g.addColorStop(.5,'#b9c0cf');g.addColorStop(1,'#6f788a');return g}
function sword(hand,sw,len,wd,kind,glow,T){
 const dir={x:Math.sin(sw*D),y:-Math.cos(sw*D)},n={x:-dir.y,y:dir.x};
 const b0={x:hand.x-dir.x*22,y:hand.y-dir.y*22},tip={x:hand.x+dir.x*len,y:hand.y+dir.y*len};
 ctx.save();
 if(glow){ctx.shadowColor=kind==='K'?'#ffd36a':'#b05cff';ctx.shadowBlur=26}
 if(kind==='K'){poly([[b0.x+n.x*wd*.5,b0.y+n.y*wd*.5],[hand.x+dir.x*30+n.x*wd,hand.y+dir.y*30+n.y*wd],[tip.x+n.x*wd*.35,tip.y+n.y*wd*.35],[tip.x+dir.x*18,tip.y+dir.y*18],[tip.x-n.x*wd*.35,tip.y-n.y*wd*.35],[hand.x+dir.x*30-n.x*wd,hand.y+dir.y*30-n.y*wd],[b0.x-n.x*wd*.5,b0.y-n.y*wd*.5]],silver(b0.x,b0.y,tip.x+n.x*30,tip.y),OUT,4);
  ctx.shadowBlur=0;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hand.x+dir.x*40,hand.y+dir.y*40);ctx.lineTo(tip.x-dir.x*10,tip.y-dir.y*10);ctx.stroke();
  const g1={x:hand.x+dir.x*28,y:hand.y+dir.y*28};limb({x:g1.x+n.x*30,y:g1.y+n.y*30},{x:g1.x-n.x*30,y:g1.y-n.y*30},9,'#c9a24a');}
 else{poly([[b0.x+n.x*wd*.5,b0.y+n.y*wd*.5],[hand.x+dir.x*24+n.x*wd*.6,hand.y+dir.y*24+n.y*wd*.6],[tip.x+n.x*2,tip.y+n.y*2],[tip.x+dir.x*10,tip.y+dir.y*10],[tip.x-n.x*wd*.5,tip.y-n.y*wd*.5],[b0.x-n.x*wd*.5,b0.y-n.y*wd*.5]],'#2b2f3d',OUT,3);
  ctx.shadowBlur=glow?20:0;ctx.strokeStyle=glow?'#e5ccff':'#dfe6ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(hand.x+dir.x*26+n.x*wd*.5,hand.y+dir.y*26+n.y*wd*.5);ctx.lineTo(tip.x,tip.y);ctx.stroke();
  const g1={x:hand.x+dir.x*22,y:hand.y+dir.y*22};limb({x:g1.x+n.x*14,y:g1.y+n.y*14},{x:g1.x-n.x*14,y:g1.y-n.y*14},6,'#7a1f2b');}
 ctx.restore();
}
function flames(p,T,alpha,seed){
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<30;i++){const ph=(T*2.0+rnd(i+seed)*5)%1,bx=(rnd(i*3+seed)-.5)*120,by=-10-rnd(i*7)*230;
  const h=80+rnd(i*5)*130,w=14+rnd(i*9)*22,yy=by-ph*h*1.1,a=Math.sin(ph*Math.PI)*alpha*.8,sw=Math.sin(T*7+i)*14;
  const g=ctx.createLinearGradient(bx,yy,bx,yy-h);g.addColorStop(0,`rgba(120,40,255,${a})`);g.addColorStop(.6,`rgba(190,110,255,${a*.8})`);g.addColorStop(1,'rgba(240,210,255,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx-w,yy);
  ctx.bezierCurveTo(bx-w*1.2+sw,yy-h*.35,bx-w*.2-sw,yy-h*.6,bx+sw*1.4,yy-h);
  ctx.bezierCurveTo(bx+w*.4-sw,yy-h*.55,bx+w*1.3+sw,yy-h*.3,bx+w,yy);ctx.closePath();ctx.fill();}
 ctx.restore();
}
function drawChar(who,p,x,f,T,o={}){
 const alpha=o.alpha??1,sc=who==='K'?1.12:1,vx=o.vx||0;
 ctx.save();ctx.translate(x,0);ctx.scale(f*sc,sc);ctx.globalAlpha*=alpha;
 const L1=76,L2=76,base=-(L1*Math.cos(8*D)+L2*Math.cos(4*D));
 const pel={x:0,y:base+p.py-p.air};
 ctx.translate(0,pel.y);ctx.rotate(p.rot*D);
 const O={x:0,y:0};
 const shoulder={x:Math.sin(p.lean*D)*105,y:-Math.cos(p.lean*D)*105};
 const hc={x:shoulder.x+Math.sin((p.lean+p.hd)*D)*30,y:shoulder.y-Math.cos((p.lean+p.hd)*D)*30};
 if(who==='H'&&p.aura>.01)flames(O,T,p.aura,3);
 const bk=(who==='K')?'#a8afbf':'#1d1a26', fr=(who==='K')?'#cdd2de':'#262232';
 // membros de trás
 const hipB={x:-6,y:0},hipF={x:6,y:0};
 const kB=pt(hipB,p.bu,L1),fB=pt(kB,p.bs,L2);
 limb(hipB,kB,who==='K'?24:20,bk);limb(kB,fB,who==='K'?22:18,bk);dot(kB,who==='K'?11:9,who==='K'?'#8e96a6':'#2a2535');
 limb(fB,{x:fB.x+22,y:fB.y},10,who==='K'?'#6f788a':'#14111b');
 const sB={x:shoulder.x-4,y:shoulder.y+6};const eB=pt(sB,p.cu,58),hB=pt(eB,p.cs,56);
 limb(sB,eB,who==='K'?20:16,bk);limb(eB,hB,who==='K'?19:15,bk);
 // capa
 const wob=Math.sin(T*9+x*.01)*10,lag=-vx*.07;
 const cx0=shoulder.x-6,cy0=shoulder.y+2,tipX=-70+lag*1.4+wob-p.lean*.5,tipY=who==='K'?135:150;
 const cap=[[cx0,cy0],[cx0-40+lag*.3,cy0+40],[tipX+10,tipY],[tipX-26,tipY+14-wob*.4],[tipX-54+(who==='H'?8:0),tipY-8+wob*.3],[tipX-84,tipY+10],[cx0-100+lag,cy0+60],[cx0-8,cy0+20]];
 poly(cap,who==='K'?'#a8181f':'#16131d',OUT,4);
 ctx.strokeStyle=who==='K'?'#e0545a':'#8a1c27';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(cx0-14,cy0+18);ctx.quadraticCurveTo(cx0-60+lag*.5,cy0+70,tipX-20,tipY-6);ctx.stroke();
 // tronco
 if(who==='K'){poly([[-26,6],[26,6],[40,-60],[30,-105],[-30,-105],[-38,-60]],silver(-30,-105,30,6),OUT,5);
  ctx.strokeStyle='#8a93a3';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-100);ctx.lineTo(0,-12);ctx.stroke();
  poly([[-28,6],[28,6],[30,-12],[-30,-12]],'#7a1f2b',OUT,4);}
 else{poly([[-22,6],[22,6],[32,-60],[26,-105],[-26,-105],[-30,-60]],'#1b1823',OUT,5);
  poly([[-12,-105],[12,-105],[0,-60]],'#c1272d',OUT,3);poly([[-24,-12],[24,-12],[25,2],[-25,2]],'#5a1822',OUT,3);}
 ctx.save();ctx.translate(0,0);
 // perna da frente
 const kF=pt(hipF,p.hu,L1),fF=pt(kF,p.hs,L2);
 limb(hipF,kF,who==='K'?26:22,fr);limb(kF,fF,who==='K'?24:20,fr);dot(kF,who==='K'?12:10,who==='K'?'#9aa2b3':'#322d40');
 limb(fF,{x:fF.x+26,y:fF.y+1},11,who==='K'?'#7d8698':'#0f0d14');
 ctx.restore();
 // ombreira / cabeça
 if(who==='K'){dot({x:shoulder.x,y:shoulder.y+4},24,silver(-20,-120,20,-80));
  // elmo
  ctx.save();ctx.translate(hc.x,hc.y);ctx.rotate(p.hd*D+p.lean*.4*D);
  poly([[-22,18],[-26,-4],[-20,-26],[0,-34],[22,-24],[28,-2],[26,18],[10,24],[-10,24]],silver(-26,-30,26,24),OUT,5);
  poly([[-6,-34],[0,-54],[16,-30]],'#c7ccd8',OUT,3);poly([[-20,-14],[-30,-30],[-12,-30]],'#a8181f',OUT,3);
  ctx.fillStyle='#0b0a10';ctx.fillRect(2,-6,26,7);ctx.fillRect(4,6,22,4);ctx.fillRect(6,14,18,3);
  ctx.strokeStyle='#eef1f7';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-14,-20);ctx.lineTo(8,-26);ctx.stroke();
  if(p.hurt){ctx.strokeStyle='#b56bff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(4,-30);ctx.lineTo(10,-14);ctx.lineTo(2,-4);ctx.lineTo(12,12);ctx.stroke();}
  ctx.restore();}
 else{ctx.save();ctx.translate(hc.x,hc.y);ctx.rotate(p.hd*D+p.lean*.3*D);
  const jaw=[[-20,-16],[8,-22],[19,-10],[27,3],[20,6],[22,13],[16,21],[5,27],[-9,27],[-21,14]];
  poly(jaw,'#e9b690',OUT,4);
  ctx.fillStyle='rgba(120,60,50,.25)';ctx.beginPath();ctx.moveTo(-18,10);ctx.lineTo(4,22);ctx.lineTo(-8,26);ctx.fill();
  const hair=[[-28,-4],[-36,-30],[-18,-22],[-20,-48],[-2,-30],[6,-54],[16,-28],[34,-38],[28,-12],[38,-4],[22,-8],[16,-16],[4,-14],[-8,-12],[-16,8],[-24,16]];
  poly(hair,'#0d0b12','#000',3);
  ctx.save();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(11,-3,9,6,-.15,0,7);ctx.fill();ctx.strokeStyle=OUT;ctx.lineWidth=2.5;ctx.stroke();
  if(p.eye>0){ctx.shadowColor='#ff2a2a';ctx.shadowBlur=22*p.eye}
  ctx.fillStyle=p.eye>0?'#ff1f1f':'#8a2a2a';ctx.beginPath();ctx.ellipse(14,-3,5,5.5,0,0,7);ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#2a0505';ctx.beginPath();ctx.ellipse(14.5,-3,1.6,4.5,0,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(12,-6,2.4,2.4);
  ctx.strokeStyle='#0d0b12';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(2,-11);ctx.lineTo(21,-7);ctx.stroke();
  ctx.restore();
  ctx.strokeStyle='#5a2a22';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(23,10);ctx.lineTo(17,11);ctx.stroke();
  if(p.hurt||p.air>0&&p.rot<-30){ctx.strokeStyle='#b0192a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(18,12);ctx.lineTo(17,21);ctx.stroke();}
  ctx.restore();}
 // braço da frente + arma
 const sF={x:shoulder.x+4,y:shoulder.y+6};const eF=pt(sF,p.au,58),hF=pt(eF,p.as,56);
 limb(sF,eF,who==='K'?22:17,fr);limb(eF,hF,who==='K'?21:16,fr);dot(eF,who==='K'?10:8,who==='K'?'#9aa2b3':'#322d40');
 dot(hF,who==='K'?11:9,who==='K'?'#7d8698':'#1a1722');
 if(who==='K'){sword(hF,p.sw,215,15,'K',p.glow);
  const sh0={x:hB.x,y:hB.y};ctx.save();ctx.translate(sh0.x+12,sh0.y);
  ctx.fillStyle=OUT;ctx.beginPath();ctx.ellipse(0,0,36,56,0,0,7);ctx.fill();
  const g=ctx.createRadialGradient(-6,-10,4,0,0,52);g.addColorStop(0,'#59606f');g.addColorStop(1,'#20232c');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,31,51,0,0,7);ctx.fill();
  ctx.strokeStyle='#c7ccd8';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,31,51,0,0,7);ctx.stroke();
  ctx.fillStyle='#a8181f';poly([[0,-26],[12,0],[0,26],[-12,0]],'#a8181f',OUT,3);ctx.restore();}
 else{sword(hF,p.sw,160,9,'H',p.glow,T);}
 ctx.restore();
}
