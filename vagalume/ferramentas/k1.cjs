require('./base.cjs')({width:760,height:440},async(p,put,run,shot)=>{const fs=require('fs');
 await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.opt.ctl='joystick';v.jogar('passeio');v.time=.4});let n=0;
 const R=await p.evaluate(async()=>{const v=vagalume,o=[],tira=(cx,cy,cz,tx,ty,tz)=>{const c=v.camera;c.position.set(cx,cy,cz);c.lookAt(tx,ty,tz);c.updateMatrixWorld(true);v.draw();return document.querySelector('canvas').toDataURL('image/jpeg',.85)};
  for(const b of[0,1,3,4,9,14]){v.trocaBioma(b);const q=v.secs[0],s=v.s;const pos=(x,y,z)=>{Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,ground:false,rope:null,climb:null,wall:null});v.update(1/120)};
   pos(q.ex+q.dx*4,q.y0+3,q.ez+q.dz*4);o.push(tira(q.ex+q.dx*22+8,q.y0+7,q.ez+q.dz*22+8,q.ex,q.y0+2,q.ez));
   pos(q.x+q.dx*8,q.y0+1,q.z+q.dz*8);o.push(tira(q.ex-q.dx*2,q.y0+3.4,q.ez-q.dz*2,q.x,q.y0+2,q.z));}
  return o});
 R.forEach((d,i)=>fs.writeFileSync(`k${i}.jpg`,Buffer.from(d.split(',')[1],'base64')));
 console.log('cheio',await p.evaluate(()=>vagalume.cheio()))});
