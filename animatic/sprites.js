// ===== Personagens = AS ARTES DO USUARIO (fichas recortadas) animadas por cortes de pose, escala, rotacao e efeitos =====
// f: arquivo; k: escala (px do mundo por px do sprite); face: lado para onde o sprite olha no desenho original
const SPR={
 K_stand:{k:.37,face:1},K_guard:{k:.28,face:1},K_back:{k:.29,face:1},K_shield:{k:.285,face:1},
 K_swing:{k:.37,face:1},K_over:{k:.37,face:1},K_down:{k:.36,face:1},K_sword:{k:.55,face:1},
 H_stand:{k:.267,face:1},H_side:{k:.267,face:-1},H_back:{k:.267,face:1},H_tpose:{k:.267,face:1},H_cross:{k:.267,face:1},
 H_look:{k:.267,face:-1},H_hand:{k:.267,face:1},H_crouch:{k:.267,face:-1},H_jump:{k:.267,face:-1},H_dash:{k:.267,face:-1},
 H_swordjump:{k:.267,face:-1},H_aura:{k:.267,face:1},H_kneel:{k:.267,face:-1},H_orb:{k:.267,face:-1},
 H_floatrocks:{k:.247,face:1},H_aurawrap:{k:.247,face:1},H_crouch2:{k:.247,face:-1},H_kneel2:{k:.247,face:1},H_slashfx:{k:.247,face:1},
 F_02:{k:.27,face:-1},F_22:{k:.27,face:-1},F_big0:{k:.27,face:1},F_big1:{k:.27,face:-1},F_00:{k:.27,face:1},F_21:{k:.27,face:1}
};
// nome da pose do roteiro -> sprite + ajustes finos (r = rotacao extra em graus, ox/oy em px do mundo, s = escala extra)
const PM={
 K:{idleK:['K_stand'],walkA:['K_stand'],walkB:['K_guard'],runA:['K_swing',{r:6}],runB:['K_guard',{r:4}],
  windup:['K_over'],slashDown:['K_guard',{r:14,ox:24}],guardK:['K_shield'],thrustK:['K_guard',{r:8,ox:18}],bash:['K_shield',{r:12,ox:26}],
  hit:['K_back',{r:-14}],down:['K_down'],kneel:['K_swing',{r:-6,s:.92}],rise:['K_swing'],dashLow:['K_swing',{r:10}],
  slashDiagUp:['K_over',{r:-6}],slashDiagEnd:['K_guard',{r:10}],slashH:['K_guard',{r:6}],slashBack:['K_swing'],kick:['K_guard',{r:-8,ox:10}],
  dodge:['K_swing',{r:-12}],jump:['K_over',{r:-8}],tuck:['K_swing',{r:-24,s:.9}],charge:['K_over'],pinned:['K_stand',{r:-8}],
  grab:['K_guard'],recover:['K_swing'],energy:['K_over'],flip:['K_swing',{r:-30}],tackle:['K_shield',{r:16,ox:20}],
  stagger:['K_back',{r:-8}],lunge:['K_swing',{r:8}],victory:['K_back'],beat:['K_back',{r:-6}]},
 H:{idleH:['H_stand'],walkA:['H_stand'],walkB:['H_side'],runA:['H_dash',{r:-4,s:.9}],runB:['H_crouch',{s:.9}],
  slashBack:['H_crouch'],dashLow:['H_dash',{r:-6}],slashH:['H_dash'],slashDiagUp:['H_swordjump'],slashDiagEnd:['H_slashfx'],
  dodge:['H_jump'],hit:['H_floatrocks'],down:['H_crouch2',{r:-12}],kneel:['H_kneel'],rise:['H_hand'],recover:['H_kneel2'],
  energy:['H_orb'],charge:['H_aurawrap'],kick:['H_jump',{r:10}],jump:['H_jump'],tuck:['H_crouch',{r:-20}],flip:['H_swordjump',{r:-30}],
  stagger:['H_look'],pinned:['H_tpose'],grab:['H_hand'],victory:['H_back'],beat:['H_crouch2'],lunge:['H_dash'],
  windup:['H_crouch'],thrustK:['H_dash'],guardK:['H_cross'],bash:['H_dash'],tackle:['H_dash'],slashDown:['H_swordjump',{r:20}]}
};
const IMG={};let _ld=0;
window.READY=new Promise(res=>{const names=Object.keys(SPR);names.forEach(n=>{const i=new Image();i.onload=()=>{if(++_ld===names.length)res()};i.src='sprites/'+n+'.png';IMG[n]=i})});
const _T={};function TINT(im){if(_T[im.src])return _T[im.src];const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return _T[im.src]=c}
function aura(x,y,r,a,T){ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createRadialGradient(x,y,r*.1,x,y,r);g.addColorStop(0,`rgba(190,110,255,${a*.55})`);g.addColorStop(.5,`rgba(120,40,220,${a*.35})`);g.addColorStop(1,'rgba(80,0,160,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
 for(let i=0;i<7;i++){const ang=T*5+i*.9,rr=r*(.5+.4*Math.sin(T*7+i));ctx.fillStyle=`rgba(220,160,255,${a*.5})`;ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*rr,y+Math.sin(ang)*rr*1.3);ctx.lineTo(x+Math.cos(ang+.2)*(rr+34),y+Math.sin(ang+.2)*(rr+60));ctx.lineTo(x+Math.cos(ang+.35)*rr,y+Math.sin(ang+.35)*rr*1.3);ctx.fill()}
 ctx.restore()}
function drawChar(who,p,x,f,T,o={}){
 const alpha=o.alpha??1,vx=o.vx||0;const nm=(p.n&&PM[who][p.n])||PM[who].idleH||PM[who].idleK;const key=nm[0],adj=nm[1]||{};
 let sk=key;if(p.face&&who==='H')sk=p.face;
 const sp=SPR[sk],im=IMG[sk];if(!sp||!im||!im.complete)return;
 const sc=sp.k*(adj.s||1)*(p.zs||1),w=im.width*sc,h=im.height*sc;
 const r=(adj.r||0)+((p.rot||0)-(p.r0||0));
 ctx.save();ctx.translate(x,0);ctx.globalAlpha*=alpha;
 const air=p.air||0;ctx.translate((adj.ox||0)*f,-air+(adj.oy||0));
 if(who==='H'&&p.aura>.15){aura(0,-h*.5,h*.62,p.aura,T)}
 if(who==='K'&&p.glow>.3){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(0,-h*.5,10,0,-h*.5,h*.7);g.addColorStop(0,'rgba(255,210,120,.28)');g.addColorStop(1,'rgba(255,160,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,-h*.5,h*.7,0,7);ctx.fill();ctx.restore()}
 const fl=f*sp.face;
 ctx.translate(0,-h*.5);ctx.rotate(r*D*f);ctx.scale(fl*(1+Math.min(.14,Math.abs(vx)/3600)),1-Math.min(.06,Math.abs(vx)/9000));
 if(p.hurt>.5||o.white){const oc=TINT(im);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.globalAlpha*=.6;ctx.drawImage(oc,-w/2,-h/2,w,h)}
 else ctx.drawImage(im,-w/2,-h/2,w,h);
 ctx.restore();
}
