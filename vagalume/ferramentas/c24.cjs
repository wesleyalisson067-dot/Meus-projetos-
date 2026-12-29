const B=require('./base.cjs');
const joga=(p,n,h)=>p.evaluate(({n,h})=>{const v=vagalume;v.trocaHeroi(h);v.jogar('passeio');Object.assign(v.s,{x:22,z:22,y:14,vx:0,vy:2,vz:-24,ground:false});v.yaw=0;v.time=.45;v.inp.x=0},{n,h});
(async()=>{
await B({width:900,height:560},async(p,put,run,shot)=>{ // computador: anda para a frente com W e segura o cabo
 await p.evaluate(()=>{document.querySelectorAll('#toast,#aula').forEach(e=>e.style.display='none')});
 let k=0;for(const x of[22,22]){await joga(p,0,'vagalume');await p.keyboard.down('w');await run(3);await p.keyboard.down('e');await run(k?95:26);console.log('cabo',await p.evaluate(()=>{const r=vagalume.s.rope;return r&&[r.a.kind,r.a.x-vagalume.s.x,r.a.y-vagalume.s.y,r.a.z-vagalume.s.z].map(v=>+v?v.toFixed(1):v).join(' ')}));await shot('v'+k++);await p.keyboard.up('e');await p.keyboard.up('w')}
 for(const h of['novela','mola']){await joga(p,0,h);await p.evaluate(()=>Object.assign(vagalume.s,{y:.9,vz:0,vy:0,ground:true}));await p.keyboard.down('w');await p.keyboard.down('e');await run(70);console.log(h,await p.evaluate(()=>[vagalume.s.y.toFixed(1),vagalume.s.k,!!vagalume.s.rope,vagalume.s.bola].join()));await shot(h);await p.keyboard.up('e');await p.keyboard.up('w')}
 console.log('pendulo',await p.evaluate(()=>{const v=vagalume,L=[];v.trocaHeroi('mare');v.jogar('desafio',5);L.push(v.opt.heroi,v.s.heroi);v.mostra('desafios');L.push(v.opt.heroi);v.jogar('desafio',5);v.jogar('fase',0);L.push(v.opt.heroi);return L.join()}));
});
await B({width:390,height:800},async(p,put,run,shot)=>{for(const[h,n]of[['vagalume','t0'],['novela','t1'],['dobra','t2']]){await p.evaluate(h=>{vagalume.opt.ctl='joystick';vagalume.perfil.aula=false;vagalume.trocaHeroi(h);vagalume.jogar('passeio')},h);await run(5);
 console.log(h,await p.textContent('#rope'),await p.textContent('#aula').catch(()=>''));if(h!=='vagalume'){const b=await p.locator('#rope').boundingBox();await p.touchscreen.tap(b.x+40,b.y+40);await run(4);console.log(await p.evaluate(()=>[vagalume.s.k,vagalume.s.vy.toFixed(0),vagalume.s.ground].join()))}await shot(n)}
 await p.evaluate(()=>{vagalume.pause()});await run(3);await shot('t3')},true)})()
