require('./base.cjs')({width:844,height:390},async(p,put,run)=>{
 const E=[];p.on('pageerror',e=>E.push(e.message));p.on('console',m=>m.type()==='error'&&E.push(m.text()));
 await p.evaluate(()=>{vagalume.opt.ctl='joystick';vagalume.trocaHeroi('vagalume');vagalume.jogar('passeio');Object.assign(vagalume.s,{x:22,z:22,y:14,ground:false})});await run(6);
 const shot=n=>p.screenshot({path:'f1-'+n+'.png'});
 const cen=async id=>{const b=await p.locator(id).boundingBox();return[b.x+b.width/2,b.y+b.height/2]},st=()=>p.evaluate(()=>{const s=vagalume.s;return{puxao:!!s.puxao,tensao:s.tensao?.q,rope:!!s.rope,merg:s.mergulho,y:+s.y.toFixed(1),v:+Math.hypot(s.vx,s.vy,s.vz).toFixed(1),m:document.querySelector('#mark').hidden,m2:document.querySelector('#mark2').hidden}});
 await shot('livre');console.log('livre',await st());
 let[x,y]=await cen('#puxa');await p.mouse.move(x,y);await p.mouse.down();await run(3);await p.mouse.up();await run(15);await shot('puxao');console.log('puxao',await st());
 await run(240);console.log('depois',await st());
 await p.evaluate(()=>Object.assign(vagalume.s,{x:22,z:22,y:.9,vx:0,vy:0,vz:0,climb:null,wall:null,rope:null,puxao:null}));await run(18);
 await p.mouse.down();await run(60);await shot('tensao');console.log('tensao',await st());await p.mouse.up();await run(18);await shot('lanca');console.log('lanca',await st());
 [x,y]=await cen('#rope');await p.mouse.move(x,y);await p.mouse.down();await run(36);await shot('cabo');console.log('cabo',await st());await p.mouse.up();
 await p.evaluate(()=>Object.assign(vagalume.s,{x:22,z:22,y:90,vx:0,vy:-3,vz:-12,rope:null,ground:false}));await run(6);
 [x,y]=await cen('#jump');await p.mouse.move(x,y);await p.mouse.down();await run(54);await shot('merg');console.log('merg',await st());await p.mouse.up();await run(6);console.log('erros',E)},true);