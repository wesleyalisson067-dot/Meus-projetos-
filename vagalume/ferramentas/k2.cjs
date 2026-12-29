require('./base.cjs')({width:760,height:440},async(p,put,run,shot)=>{const fs=require('fs');
 await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.opt.ctl='joystick';v.jogar('passeio');v.time=.4});
 const R=await p.evaluate(async()=>{const v=vagalume,o=[],s=v.s,tira=(cx,cy,cz,tx,ty,tz)=>{const c=v.camera;c.position.set(cx,cy,cz);c.lookAt(tx,ty,tz);c.updateMatrixWorld(true);v.draw();return document.querySelector('canvas').toDataURL('image/jpeg',.85)},pos=(x,y,z)=>{Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,ground:false,rope:null,climb:null,wall:null});v.update(1/120)};
  for(const b of[0,1,3,4,9,14]){v.trocaBioma(b);const q=v.secs[1];pos(q.ex+q.dx*4,q.y0+3,q.ez+q.dz*4);o.push(tira(q.ex+q.dx*20+7,q.y0+7,q.ez+q.dz*20+7,q.ex,q.y0+2,q.ez));
   const a=v.vaos(['atalho','andar'][o.length%4>>1]);if(a){pos(a.x+22,a.y+4,a.z+22);o.push(tira(a.x+24,a.y+9,a.z+27,a.x,a.y+4,a.z))}else o.push(o.at(-1))}
  return o});
 R.forEach((d,i)=>fs.writeFileSync(`k${i}.jpg`,Buffer.from(d.split(',')[1],'base64')));console.log('cheio',await p.evaluate(()=>vagalume.cheio()))});
