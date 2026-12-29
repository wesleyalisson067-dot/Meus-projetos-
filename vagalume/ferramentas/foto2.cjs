// node foto.cjs saida mapa nivel '[[cam],[alvo],hora]...'
const [,,OUT,B,VIS,L]=process.argv;require('./base.cjs')({width:800,height:450},async(p)=>{const fs=require('fs');
 await p.evaluate(V=>{const v=vagalume;v.adapta=false;v.opt.graf=V;v.aplica()},VIS);await p.waitForFunction(()=>vagalume.fotos(),null,{timeout:30000,polling:200});
 const R=await p.evaluate(([B,VIS,L])=>{const v=vagalume,s=v.s,o=[];v.perfil.aula=true;v.opt.graf=VIS;v.opt.clima='limpo';v.aplica();v.adapta=false;v.trocaBioma(+B);v.jogar('passeio');
  for(const[a,b,t]of L){v.time=t||.36;Object.assign(s,{x:a[0],y:a[1]+3,z:a[2],vx:0,vy:0,vz:0,ground:false,rope:null,climb:null,wall:null});for(let i=0;i<3;i++)v.update(1/60);const c=v.camera;c.fov=62;c.position.set(...a);c.lookAt(...b);c.updateProjectionMatrix();c.updateMatrixWorld(true);v.draw();const i=v.info();o.push([document.querySelector('canvas').toDataURL('image/jpeg',.9),i.calls,i.triangles])}return o},[B,VIS,JSON.parse(L)]);
 R.forEach((r,i)=>fs.writeFileSync(`${OUT}${i}.jpg`,Buffer.from(r[0].split(',')[1],'base64')));console.log(R.map(r=>r.slice(1).join('/')).join(' '),'cheio',await p.evaluate(()=>vagalume.cheio()))});
