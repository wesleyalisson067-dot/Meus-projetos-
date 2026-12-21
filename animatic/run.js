const FS_total=70;let FS=1;
(function(){let s=0;for(const x of SH)s+=x.d;FS=FS_total/s;window.__designTotal=s})();
function frame(T){
 let acc=0,shot=SH[SH.length-1],lt=0;
 for(const s of SH){const real=s.d*FS;if(T<acc+real){shot=s;lt=(T-acc)/FS;break}acc+=real;lt=(T-acc)/FS}
 const c=track(shot.cam,lt);CAM={x:c.x,y:c.y,z:c.z,r:c.r,s:c.s};
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
 sky(shot.theme,T);
 ctx.save();
 const sh=CAM.s*Math.max(0,1-0)*1;const ox=Math.sin(T*83)*sh,oy=Math.cos(T*97)*sh;
 ctx.translate(W/2+ox,H*.64+oy);ctx.rotate(CAM.r);ctx.scale(CAM.z,CAM.z);ctx.translate(-CAM.x,-CAM.y);
 bgWorld(shot,T,lt);
 const kt=track(shot.K,lt),ht=track(shot.H,lt);
 const kv=(kt.x-track(shot.K,lt-.05).x)/.05,hv=(ht.x-track(shot.H,lt-.05).x)/.05;
 drawShadow(kt.x,70*1.1);drawShadow(ht.x,60);
 const gh=shot.gh||{};
 for(const [who,n,tr,v] of [['K',gh.K||0,shot.K,kv],['H',gh.H||0,shot.H,hv]])
  for(let i=n;i>=1;i--){const g=track(tr,lt-i*.035);ctx.save();ctx.globalAlpha=.42/i*1.4;drawChar(who,g,g.x,g.f,T,{vx:v});ctx.restore()}
 drawChar('K',kt,kt.x,kt.f,T,{vx:kv});drawChar('H',ht,ht.x,ht.f,T,{vx:hv});
 fxWorld(shot.fx||[],lt,T);
 ctx.restore();
 ambient(T);fxScreen(shot.fx||[],lt,T);vignette();caption(shot.txt,lt);
 return shot.name;
}
window.frame=frame;window.SHOTS=SH.map(s=>s.d);
