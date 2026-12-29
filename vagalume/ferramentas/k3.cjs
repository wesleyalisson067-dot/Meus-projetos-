require('./base.cjs')({width:760,height:400},async(p,put,run,shot)=>{
 await p.evaluate(()=>{const v=vagalume;v.perfil.aula=true;v.opt.ctl='joystick';v.opt.bio=0;v.jogar('passeio')});
 const r=await p.evaluate(()=>{const v=vagalume,q=v.secs[2],s=v.s,x0=v.perfil.xp;Object.assign(s,{x:q.ex+q.dx*3,y:q.y0+2,z:q.ez+q.dz*3,vx:-q.dx*8,vz:-q.dz*8,ground:false});v.update(1/60);const a=document.getElementById('seg').textContent;let n=0;for(;n<400&&!(v.perfil.sec[0]||[]).length;n++){Object.assign(s,{vx:-q.dx*8,vz:-q.dz*8});v.update(1/60)}for(let i=0;i<40;i++)v.update(1/60);
  return[a,n,JSON.stringify(v.perfil.sec),v.perfil.xp-x0,v.perfil.stats.secretas,document.getElementById('tt').textContent,document.getElementById('ts').textContent,JSON.parse(localStorage['vagalume3d-perfil']).sec]});console.log(r);await shot('k3');
 console.log(await p.evaluate(()=>{vagalume.pause();vagalume.mostra('mapas');return document.body.innerText.match(/.*secretas.*/g)?.slice(0,2)}))});
