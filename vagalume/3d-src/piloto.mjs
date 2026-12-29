// Mãos do robô de teste: usa o poder de cada herói como uma pessoa usaria. dir = [x,z]; longe = metros até o alvo; topo = altura a vencer
export function piloto(){let t=0,corda=0,q0=0;return(s,q,dir,{longe=99,topo=0}={},dt=1/120)=>{t+=dt;const h=s.heroi;q.mx=q.fx=dir[0];q.mz=q.fz=dir[1];q.hold=q.jump=false;if(longe<13&&s.y>topo&&topo)return;const chega=longe<22,ar=!s.ground&&!s.climb,alto=s.y>topo+2;
  if(h==='vagalume'){if(s.rope){corda+=dt;const v=Math.hypot(s.vx,s.vy,s.vz);q.hold=!((s.vy>v*.45&&corda>.3)||corda>2.6)}else{corda=0;q.hold=ar&&s.vy<-1&&!chega&&!s.wall}if(s.ground&&(!chega||!alto)&&t%.4<dt)q.jump=true}
  else if(h==='parafuso')q.hold=longe<10&&alto?false:chega?true:s.en>.05&&(s.ativo||s.en>.6||s.ground);
  else if(h==='mare'){q.hold=!chega||!alto;if(s.ground&&!chega&&s.en>.2&&t-q0>.7){q.jump=true;q0=t}}
  else if(h==='novela'){q.hold=!chega||(!alto&&!s.climb)||s.climb!=null;if(ar&&s.duplo&&s.vy<0&&s.vy>-3&&!s.wall)q.jump=true}
  else if(h==='dobra'||h==='galinha'){if(chega&&alto)q.hold=false;else if(!s.climb&&(s.vy<-1||s.ground)&&s.en>=.34){q.hold=t-q0>.1;if(!s.antes&&q.hold)q0=t;else if(s.antes){q.hold=false;q0=t-.05}}else q.hold=!s.climb;if(s.climb&&s.en>=.34&&!s.antes)q.hold=true}
  else if(['mola','esquilo','pintinho'].includes(h))q.hold=!chega||!alto}}
