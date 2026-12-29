require('./base.cjs')({width:500,height:400},async(p)=>{const fs=require('fs');await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.trocaHeroi('parafuso');v.jogar('passeio');Object.assign(v.s,{x:22,z:150,y:140,ground:false})});await p.keyboard.down('c');
 const r=await p.evaluate(()=>{const v=vagalume,s=v.s;for(let i=0;i<70;i++)v.update(1/60);const c=v.camera;c.position.set(s.x+4,s.y+1,s.z-2);c.lookAt(s.x,s.y,s.z);c.updateMatrixWorld(true);v.draw();return[s.picada,s.vy|0,document.querySelector('canvas').toDataURL('image/jpeg',.9)]});fs.writeFileSync('m3.jpg',Buffer.from(r.pop().split(',')[1],'base64'));console.log(r);
 // tutorial da Turbina
 console.log(await p.evaluate(()=>{const v=vagalume;v.pause();v.perfil.aula=false;v.jogar('passeio');return v.aula?.L?.map(x=>x.t)}))});
