// mediana e mínimo de quadros, etapas alternadas na mesma página. PAG=… M=mapa G=nivel node custo3.cjs
require('./base.cjs')({width:800,height:400},async p=>{await p.evaluate(h=>{location.hash=h},process.env.M+','+process.env.G);console.log(process.env.G,await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const[m,g]=location.hash.slice(1).split(','),v=vagalume,s=v.s;v.adapta=false;v.perfil.aula=true;v.opt.graf=g;v.opt.clima='limpo';v.aplica();v.trocaBioma(+m);v.jogar('passeio');v.time=.3;Object.assign(s,{x:22,y:30,z:30,vx:0,vy:0,vz:0});v.yaw=0;v.update(1/600);
 const gl=v.renderer.getContext(),px=new Uint8Array(4),P=v.POS,D=P&&P.desenha.bind(P);let mud=null;if(P)P.desenha=(a,b,k,q)=>{mud&&mud(q);D(a,b,k,q)};
 const C={tudo:null};v.draw();if(P&&P.usa){C.semSSReAO=q=>{q.eco=2};C.semVolume=q=>{q.dens=0;q.noite=0}}
 const R={};for(const k in C)R[k]=[];const um=f=>{mud=f;const t=performance.now();v.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t};for(let i=0;i<4;i++)um(null);
 const fim=performance.now()+12000;while(performance.now()<fim)for(const k in C)R[k].push(um(C[k]));
 const o={};for(const k in R){const a=R[k].sort((x,y)=>x-y);o[k]=`med ${a[a.length>>1].toFixed(0)} min ${a[0].toFixed(0)} (${a.length})`}return JSON.stringify(o)}))})
