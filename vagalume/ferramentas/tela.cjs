require('./base.cjs')({width:800,height:390},async(p)=>{
 console.log(JSON.stringify(await p.evaluate(()=>{const v=vagalume,o=[],RE=/[^\n]*\b(cabos?|fios?|ganchos?|teias?|pux[ãa]o|losango|lan[çc]amento)\b[^\n]*/gi;v.perfil.aula=true;v.perfil.xp=99999;
  const vis=q=>{const e=document.getElementById(q);return!!e&&!e.hidden&&getComputedStyle(e).display!=='none'};
  for(const h of['vagalume','parafuso','mare','novela','dobra','mola'])for(const c of['joystick','auto']){v.pause();v.opt.ctl=c;v.trocaHeroi(h);const T={};for(const t of['inicio','ajustes','herois','pausa','ajuda','progresso','desafios','fases']){try{v.mostra(t)}catch(e){continue}const m=document.getElementById('menu').innerText.match(RE);if(m)T[t]=[...new Set(m)].map(x=>x.slice(0,110))}
   v.jogar('passeio');for(let i=0;i<30;i++)v.update(1/60);o.push([h,c,{rope:vis('rope')&&document.getElementById('rope').textContent,puxa:vis('puxa'),mark:vis('mark'),mark2:vis('mark2')},T])}
  return o}),null,1))},true);
