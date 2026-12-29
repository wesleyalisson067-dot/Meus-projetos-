// PAG=.. node perto.cjs saida nivel lista,de,cenas
const [,,OUT,NIV,L]=process.argv;require('./base.cjs')({width:800,height:450},async(p)=>{const fs=require('fs');
 await p.evaluate(V=>{const v=vagalume;v.adapta=false;v.opt.graf=V;v.aplica();window.requestAnimationFrame=()=>0},NIV);await p.waitForFunction(()=>vagalume.fotos(),null,{timeout:30000,polling:200});
 for(const n of L.split(',')){const r=await p.evaluate(n=>{const v=vagalume,s=v.s,c=v.camera;v.perfil.aula=true;v.opt.clima='limpo';v.adapta=false;const vai=(m,h,x,y,z,t=.36)=>{v.trocaHeroi(h);v.trocaBioma(m);v.jogar('passeio');v.time=t;Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,ground:false,rope:null,climb:null,wall:null});for(let i=0;i<3;i++)v.update(1/60)};
  const cam=(a,b)=>{c.fov=50;c.position.set(...a);c.lookAt(...b);c.updateProjectionMatrix();c.updateMatrixWorld(true);v.draw();v.draw()};
  const perto=(ps,d,h,m)=>{const g=ps.sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z))[0];Object.assign(s,{x:g.x+g.dz*4,z:g.z+g.dx*4,y:9});v.update(1/600);cam([g.x+g.dx*d+g.dz*d*.7,h,g.z+g.dz*d+g.dx*d*.7],[g.x,m,g.z])};
  if(n==='ruaN'){vai(0,'mola',22,14,22,.80);v.opt.clima='chuva';for(let i=0;i<400;i++)v.update(1/60);s.y=20;v.time=.93;v.update(1/60);cam([22,2.4,40],[22,2.2,0]);v.opt.clima='limpo'}
  if(n==='gente'){vai(0,'mola',22,6,22);perto(v.gente(),2.3,1.6,1.05)}
  if(n==='gente2'){vai(8,'mola',22,6,22);perto(v.gente(),-2.4,1.5,1.05)}
  if(n==='carro'){vai(0,'mola',22,6,22);perto(v.carros(),4.6,2,.6)}
  if(n==='carro2'){vai(0,'mola',22,6,22);perto(v.carros(),-4.6,1.8,.6)}
  if(n==='sol'){vai(0,'mola',30,16,22,.26);cam([30,9,22],[90,16,24])}
  if(n==='sol2'){vai(4,'mola',22,16,22,.27);cam([22,8,24],[80,16,20])}
  if(n==='sol3'){vai(6,'mola',22,30,22,.31);cam([22,26,24],[90,38,30])}
  if(n==='noite'){vai(0,'mola',22,14,22,.95);cam([22,4,40],[22,9,-10])}
  if(n==='agua'){vai(1,'mola',22,14,22,.4);cam([22,3.5,40],[22,1,0])}
  if(n==='agua2'){vai(5,'mola',22,14,22,.7);cam([22,6,40],[22,1,0])}
  const voa=(k,f)=>{for(let i=0;i<k;i++){f?.(i);v.update(1/60);if(i>k-3)v.draw()}};
  if(n==='veloz'){vai(0,'parafuso',22,26,60);v.yaw=0;voa(26,()=>{s.vz=-34;s.vy=0;s.vx=0})}
  if(n==='turbo'){vai(0,'parafuso',22,26,60);v.yaw=0;v.inp.especial=true;voa(40,()=>{v.inp.especial=true;v.inp.my=-1;s.vz=Math.min(s.vz,-20);s.vy=1});v.inp.especial=false}
  if(n==='queda'){vai(0,'pintinho',22,30,22);voa(150,()=>{if(s.ground&&!window.ok){window.ok=1}});}
  if(n==='pouso'){vai(0,'vagalume',22,34,22);let q=0;for(let i=0;i<300&&q<9;i++){v.update(1/60);if(s.ground)q++}v.draw();v.draw()}
  if(n==='plana'){vai(0,'dobra',22,70,90);v.yaw=0;s.vz=-20;s.ativo=true;voa(50,i=>{v.inp.rope=v.inp.poder=true;v.inp.desliza=i>20;v.inp.my=-1})}
  if(n==='plana2'){vai(0,'dobra',22,40,90);v.yaw=0;s.vz=-20;voa(60,i=>{v.inp.rope=v.inp.poder=true;v.inp.desliza=true;v.inp.my=-1});c.position.set(s.x+4,s.y+2.5,s.z+3);c.lookAt(s.x,s.y,s.z);c.updateMatrixWorld(true);v.draw()}
  if(n==='fogo'){vai(0,'parafuso',22,26,60);v.yaw=0;voa(40,()=>{s.turbo=.5;s.vz=-30;s.vy=1;s.vx=0});c.position.set(s.x+4,s.y+2,s.z+4);c.lookAt(s.x,s.y,s.z+1);c.updateMatrixWorld(true);v.draw()}
  if(n==='agua3'){vai(1,'mola',22,14,22,.75);cam([22,2.2,30],[22,1.6,0])}
  const T=(k,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:k,key:k,bubbles:true}));
  if(n==='fogo2'){vai(0,'parafuso',22,26,60);v.yaw=0;s.vz=-25;T('KeyE',1);T('KeyW',1);voa(6);T('KeyF',1);voa(26);T('KeyF',0);const an=[];v.scene.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.visible&&q.material.opacity===.8&&q.material.fog===false)an.push([q.position.x,q.position.y,q.position.z].map(Math.round))});window.an=JSON.stringify(an);if(an[0]){v.draw();const a=an[an.length-1];cam([a[0]+9,a[1]+9,a[2]+14],[a[0],a[1],a[2]])}T('KeyE',0);T('KeyW',0)}
  if(n==='asa'){vai(0,'dobra',22,40,90);v.yaw=0;s.vz=-24;T('KeyE',1);T('KeyW',1);voa(46);T('KeyD',1);T('KeyF',1);voa(12);T('KeyD',0);T('KeyF',0);const an=[];v.scene.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.visible&&q.material.opacity===.8&&q.material.fog===false)an.push([q.position.x,q.position.y,q.position.z].map(Math.round))});window.an=JSON.stringify(an);if(an[0]){v.draw();const a=an[an.length-1];cam([a[0]+9,a[1]+9,a[2]+14],[a[0],a[1],a[2]])}T('KeyE',0);T('KeyW',0)}
  if(n==='chuva'){vai(0,'mola',22,14,22,.80);v.opt.clima='chuva';for(let i=0;i<400;i++)v.update(1/60);s.y=20;cam([22,2.4,40],[22,2.2,0]);v.opt.clima='limpo'}
  if(n==='neonia'){vai(14,'mola',22,14,22,.95);voa(120);s.y=20;cam([22,4,40],[22,8,-10])}
  if(n==='rio13'){vai(13,'mola',22,14,22,.4);const q=[];for(let i=-12;i<12;i++)for(let j=-12;j<12;j++)if(v.predio(i,j).aberto&&v.predio(i,j).rio)q.push([i,j]);cam([22,6,40],[22,1,0])}
  if(n==='porta'){vai(0,'mola',22,6,22);perto(v.carros(),2.6,.9,.6)}
  if(n.startsWith('lin')){const k=n[3],P=v.POS;vai(0,'mola',22,14,22,.36);const D=P.desenha.bind(P);P.desenha=(a,b,m,o)=>{if(k==='v')o.dens=0;if(k==='a')o.eco=2;if(k==='s')o.espelho=false;if(k==='h')a.traverse(q=>{q.receiveShadow&&=true});D(a,b,m,o)};if(k==='h')v.sun.castShadow=false;cam([22,2,30],[24,0,20]);v.sun.castShadow=true;P.desenha=D}
  if(n[0]==='H'){const[h,e]=n.slice(1).split('-');vai(0,h,22,2.4,22);voa(50);s.events.push(e);v.SOLTA.evento(e,s,h,0);voa(9);cam([s.x+2.6,s.y+1.1,s.z+3],[s.x,s.y+.2,s.z])}
  if(n==='anel'){let b;for(let i=0;i<9&&!b;i++)for(let j=0;j<9&&!b;j++){const q=v.predio(i,j);if(!q.casas&&!q.aberto&&!q.vao&&!q.forma&&!q.tank&&!q.crane)b=q}vai(0,'dobra',b.cx,b.h+16,b.cz+34);v.yaw=0;s.vz=-20;T('KeyE',1);T('KeyW',1);voa(50);const an=[];v.scene.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.visible&&q.material.opacity===.8&&q.material.fog===false)an.push([q.position.x,q.position.y,q.position.z].map(Math.round))});window.an=JSON.stringify(an);if(an[0]){v.draw();const a=an[an.length-1];cam([a[0]+9,a[1]+9,a[2]+14],[a[0],a[1],a[2]])}T('KeyE',0);T('KeyW',0)}
  return[document.querySelector('canvas').toDataURL('image/jpeg',.9),JSON.stringify({x:s.x,y:s.y,z:s.z,v:Math.hypot(s.vx,s.vy,s.vz),n:0,g:v.GN?.torso.n,an:window.an,a:v.finosA?.map(q=>q.n),p:v.finosP?.map(q=>q.n)})]},n);fs.writeFileSync(`${OUT}_${n}.jpg`,Buffer.from(r[0].split(',')[1],'base64'));console.log(n,r[1])}});
