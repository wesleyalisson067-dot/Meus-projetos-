require('./base.cjs')({width:760,height:400},async(p,put,run,shot)=>{const fs=require('fs');
 await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.opt.ctl='joystick';v.trocaHeroi('parafuso');v.jogar('passeio')});
 const R=await p.evaluate(()=>{const v=vagalume,s=v.s,o=[],T=(a,b)=>{const c=v.camera;c.position.set(...a);c.lookAt(...b);c.updateMatrixWorld(true);v.draw();return document.querySelector('canvas').toDataURL('image/jpeg',.88)};
  const base={x:22,z:150,y:60,vx:0,vy:0,vz:0,ground:false,rope:null,climb:null,wall:null,turbo:false,parado:false,picada:false,ativo:false};
  for(const pre of[{turbo:true,vz:-34},{parado:true},{picada:true,vy:-38,vz:-8,segD:9}]){for(let i=0;i<40;i++){Object.assign(s,base,pre);v.update(1/60)}Object.assign(s,base,pre);o.push(T([s.x+4,s.y+1.2,s.z-3],[s.x,s.y,s.z]))}
  v.time=.4;Object.assign(s,base,{x:0,z:0,y:70});v.update(1/60);o.push(T([-12,75,-12],[66,58,66]));
  let q;for(let r=1;r<9&&!q;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const b=v.predio(i,j);if(b.heli&&!q)q=b.heli}Object.assign(s,base,{x:q.x,z:q.z,y:q.h+1});for(let i=0;i<40;i++)v.update(1/60);o.push(T([q.x+16,q.h+8,q.z+18],[q.x,q.h-4,q.z]));
  v.time=.9;v.update(1/60);o.push(T([q.x+30,q.h+2,q.z+30],[q.x,q.h-25,q.z]));return o});
 R.forEach((d,i)=>fs.writeFileSync(`k${i}.jpg`,Buffer.from(d.split(',')[1],'base64')));console.log(await p.evaluate(()=>[vagalume.cheio(),vagalume.info().calls]))});
