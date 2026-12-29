// Nada sólido nem aceso no meio dos fios que atravessam as ruas; o fio continua valendo para o cabo. PAG=outra.html compara.
const base=require('./base.cjs');base({width:640,height:360},async p=>{const r=await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;const v=vagalume,s=v.s;v.adapta=false;v.perfil.aula=true;let fios=0,presos=0,cheios=0;
 for(let m=0;m<16;m++){v.opt.graf='medio';v.aplica();v.trocaBioma(m);v.jogar('passeio');Object.assign(s,{x:22,y:40,z:22,vx:0,vy:0,vz:0,ground:false});v.update(1/600);v.draw();
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const b=v.predio(i,j);for(const w of b.strands||[]){const a=w.a;if(Math.hypot(a.x-s.x,a.z-s.z)>100)continue;fios++;if(b.anchors.includes(a))presos++;
   if(v.miudos(i,j).concat(v.miudos(i+1,j),v.miudos(i,j+1)).some(o=>Math.abs(o.x-a.x)<.8&&Math.abs(o.z-a.z)<.8&&o.y1>a.y-.4&&o.y0<a.y+.9&&!(Math.min(o.a,o.b)<.05)))cheios++}}}
 return{fios,presos,cheios}});console.log(JSON.stringify(r));if(!r.fios||r.presos!==r.fios||r.cheios)throw Error('há lampião')});
