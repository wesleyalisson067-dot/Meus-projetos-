require('./base.cjs')({width:844,height:390},async(p,put,run,shot)=>{
 await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.opt.ctl='joystick';v.trocaHeroi('vagalume');v.jogar('passeio');window.lote=(h,o,n,q)=>{v.trocaHeroi(h);Object.assign(v.s,{x:22,z:150,y:.9,ground:true,vx:0,vy:0,vz:0,rope:null,climb:null,wall:null,desliza:null,pousou:0},o);v.yaw=.5;v.pitch=-.1}});
 const box=async id=>{const b=await p.locator(id).boundingBox();return[b.x+b.width/2,b.y+b.height/2]},st=()=>p.evaluate(()=>{const s=vagalume.s;return JSON.stringify({d:!!s.desliza,v:+Math.hypot(s.vx,s.vz).toFixed(1),y:+s.y.toFixed(1),p:s.pousou,combo:vagalume.mano.feitas})});
 const[x,y]=await box('#desliza');await p.mouse.move(x,y);
 await p.evaluate(()=>{lote('vagalume',{vz:-11})});await p.mouse.down();await run(14);await shot('g1-a');console.log('desliza',await st());await p.mouse.up();
 await p.evaluate(()=>{lote('mare',{vz:-11})});await p.mouse.down();await run(14);await shot('g1-b');console.log('mare',await st());await p.mouse.up();
 await p.evaluate(()=>{lote('vagalume',{y:32,ground:false})});await run(1);for(let i=0;i<200;i++){if(await p.evaluate(()=>{vagalume.update(1/60);return vagalume.s.ground}))break}await run(9);await shot('g1-c');console.log('impacto',await st());
 await p.evaluate(()=>{vagalume.trocaBioma(0);Object.assign(vagalume.s,{x:22,z:22,y:4,ground:false,vy:8});vagalume.yaw=.7;vagalume.pitch=.35});await run(6);await shot('g1-d');
 await p.evaluate(()=>{Object.assign(vagalume.s,{x:22,z:22,y:120,ground:false,vy:2});vagalume.yaw=.7;vagalume.pitch=-.25});await run(6);await shot('g1-e');
 await p.evaluate(()=>{vagalume.trocaBioma(9);Object.assign(vagalume.s,{x:22,z:22,y:60,ground:false,vy:2});vagalume.yaw=.3;vagalume.pitch=0});await run(6);await shot('g1-f');console.log('cheio',await p.evaluate(()=>vagalume.cheio()))},true);
