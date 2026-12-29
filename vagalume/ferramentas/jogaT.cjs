// joga de verdade um mapa: laço do jogo rodando, heróis trocados, teclado ao acaso; anota tudo que for estranho. node jogaT.cjs mapa
const m=+process.argv[2];require('./base.cjs')({width:800,height:400},async(p,put,run,shot)=>{const HS=['vagalume','parafuso','mare','novela','dobra','mola','esquilo','galinha','pintinho'];
await p.evaluate(m=>{const v=vagalume;v.adapta=false;v.opt.graf='baixo';v.aplica();v.perfil.aula=true;v.trocaBioma(m);v.adapta=false},m);const R=[];
for(let h=0;h<4;h++){const id=HS[(m*4+h)%9],modo=['passeio','corrida','passeio','fases'][h];
 const r=await p.evaluate(async([id,modo,h,m])=>{const v=vagalume,s=v.s,C={},no=(k,d)=>{(C[k]??=[]).push(d);if(C[k].length>3)C[k].length=3};v.trocaHeroi(id);v.jogar(modo==='fases'?'fase':modo,0);let r=m*131+h*17+3;const rd=()=>(r=(r*16807)%2147483647)/2147483647,K=['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','KeyE','KeyF','KeyC','ControlLeft','KeyB','ArrowLeft','ArrowRight'],ap={};
  const tecla=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c.replace('Key','').toLowerCase(),bubbles:true}));let maxV=0,maxY=0,dist=0,ox=s.x,oz=s.z,cam=0,q=0,presoT=0,alto=0;
  for(let k=0;k<60*40;k++){if(k%25===0)for(const c of K){const d=rd()<(c==='KeyW'?.8:c==='Space'?.5:.18);if(d!==!!ap[c]){tecla(c,d);ap[c]=d}}
   v.update(1/60);q++;if(!v.playing){v.jogar('passeio');for(const c in ap)if(ap[c])tecla(c,false),ap[c]=false}
   const V=Math.hypot(s.vx,s.vy,s.vz);maxV=Math.max(maxV,V);maxY=Math.max(maxY,s.y);dist+=Math.hypot(s.x-ox,s.z-oz);const pulo=Math.hypot(s.x-ox,s.z-oz);if(pulo>4)no('salto de posição',[k,pulo.toFixed(1),s.heroi]);ox=s.x;oz=s.z;
   if(![s.x,s.y,s.z,s.vx,s.vy,s.vz].every(Number.isFinite))no('número inválido',k);if(s.y<.2)no('abaixo do chão',[k,s.y]);if(V>120)no('rápido demais',[k,V|0]);
   const c=v.camera.position,b=v.predio(Math.round(c.x/44),Math.round(c.z/44));if(![c.x,c.y,c.z].every(Number.isFinite))no('câmera inválida',k);
   if(c.y<.15)no('câmera sob o chão',[k,c.y.toFixed(2)]);if(b.partes.some(p=>Math.abs(c.x-p.cx)<p.hx-.2&&Math.abs(c.z-p.cz)<p.hz-.2&&c.y>(p.y0||0)+.2&&c.y<p.h-.2)){cam++;no('câmera em parede',[k,b.lugar||b.vao?.tipo||b.marco?.nome||'',c.x.toFixed(1),c.y.toFixed(1),c.z.toFixed(1)])}
   const dc=c.distanceTo({x:s.x,y:s.y,z:s.z});if(dc>45)no('câmera longe',[k,dc|0]);if(rd()<.002)await 0}
  for(const c in ap)if(ap[c])tecla(c,false);const t=document.body.innerText;if(/undefined|NaN|null|\[object/.test(t))no('texto quebrado',t.match(/.{0,30}(undefined|NaN|null|\[object).{0,30}/)[0]);const ch=v.cheio();if(ch.length)no('cheio',ch);v.draw();
  return{id,modo,maxV:maxV|0,maxY:maxY|0,dist:dist|0,cam:(cam/q*100).toFixed(1)+'%',estranho:C}},[id,modo,h,m]);R.push(r);await shot(`T${m}_${h}`)}
for(const r of R)console.log(m,JSON.stringify(r))})
