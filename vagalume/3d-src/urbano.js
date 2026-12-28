// Detalhes da Cidade: material de cada prédio, sacadas, escadas de incêndio, telhados, letreiros, praças e viaduto.
import {CELL,VIA,VIA_Y,ANDAR} from './core.js';import {M} from './grafico.js';
const de=(a,h)=>a[Math.min(a.length-1,Math.floor(h*a.length))];
export function cria({P,folha,arvoreReal,placaL,lampGlow,sombras}){
  // e: 0 tijolo, 1 pedra com pilares, 2 vidro, 3 faixas, 4 sacadas, 6 janelas arredondadas
  function estilo(bio,cd,q,R){const r=R(28),t=R(29),d=q.d;
    if(bio===2)return{e:0,m:[M.madeira,M.reboco,M.claro][Math.floor(t*3)]};
    if(cd){const e=d===2?6:d===1?(q.h>70&&r<.45||cd.neon?2:r<.75?1:3):r<.6?0:4;return{e,m:e===2?M.concreto:e===1?M.pedra:e===3?M.concreto:de([M.reboco,M.reboco,M.claro],t)}}
    if(bio)return{e:0,m:M.concreto};
    const T=['#6f3b2c','#7c4a35','#5f3a30'],C=['#a58b6a','#9a7c5c','#b09a78'],Pd=['#a89a84','#978c7c','#b5aa96'],Co=['#8d8a83','#9b968c','#7b7a76'],Rb=['#b5a68c','#a8927a','#8f9a94','#b89a86','#9aa0a0'];
    if(d===1)return r<.42?{e:2,m:M.concreto,c:de(['#4c6470','#5a6a62','#6b6a64','#3f5566'],t)}:r<.68?{e:1,m:M.pedra,c:de(Pd,t)}:r<.86?{e:3,m:M.concreto,c:de(Co,t)}:{e:0,m:M.tijolo,c:de(T,t)};
    if(d===2)return r<.34?{e:4,m:M.reboco,c:de(Rb,t)}:r<.6?{e:0,m:M.claro,c:de(C,t)}:r<.82?{e:1,m:M.pedra,c:de(Pd,t)}:{e:0,m:M.reboco,c:de(Rb,t)};
    return r<.44?{e:0,m:M.tijolo,c:de(T,t)}:r<.66?{e:0,m:M.claro,c:de(C,t)}:r<.8?{e:4,m:M.concreto,c:de(Co,t)}:r<.9?{e:1,m:M.velho,c:de(Co,t)}:{e:0,m:M.reboco,c:de(Rb,t)}}
  // máquinas, dutos, casinha da escada e painéis em cima de um telhado
  function telhado(p,k,es,far,gr,R,dark,livre){const{box,cyl}=P,w=p.hx,l=p.hz,h=p.h;if(Math.min(w,l)<2.2)return;
    const poe=(e,m)=>{for(let t=0;t<4;t++){const x=p.cx+(R(k+e*3+t*17)*2-1)*(w-m),z=p.cz+(R(k+e*3+1+t*17)*2-1)*(l-m);if(livre(x,z,m+.4))return[x,z]}return null};
    if(Math.min(w,l)>4.2){const a=poe(1,2.6);if(a){box.add(a[0],h+1.35,a[1],3,2.7,3.6,'#8f8a80');box.add(a[0],h+2.8,a[1],3.4,.2,4,'#6b675f');box.add(a[0]+1.52,h+1.05,a[1],.06,2,1,'#3d434a')}}
    const n=[2,3,5,6][gr];for(let e=2;e<2+n;e++){const a=poe(e,1.5);if(!a)continue;const[x,z]=a,r=R(k+e+60);
      if(r<.5){box.add(x,h+.75,z,1.9,1.1,1.4,'#a4a8aa');cyl.add(x-.4,h+1.35,z,.8,.12,.8,'#33383d');cyl.add(x+.45,h+1.35,z,.8,.12,.8,'#33383d');box.add(x,h+.12,z,2.1,.2,1.6,'#54575a')}
      else if(r<.72){cyl.add(x,h+.7,z,.5,1.4,.5,'#8b8f92');cyl.add(x,h+1.5,z,.85,.35,.85,'#a7abad')}
      else if(r<.88){box.add(x,h+.5,z,.7,.55,Math.min(l,5),'#9aa0a2');box.add(x,h+.8,z+Math.min(l,5)/2-.3,.75,1.1,.75,'#9aa0a2')}
      else{cyl.add(x,h+2,z,.07,4,.07,dark);box.add(x,h+3.4,z,1.3,.05,.05,dark);box.add(x,h+2.9,z,.9,.05,.05,dark)}}}
  function urbano(q,es,far,gr,R,dark){const{box,cyl,lamp}=P,{cx,cz,h}=q,T=q.topo,L=q.forma?q.partes.filter(p=>!p.fina&&!p.via):[q];
    const pedra=es.e===2?'#5d666c':es.m===M.tijolo?'#a3917a':'#a89d8b';
    if(far<=[5,7,9,12][gr])for(const p of L){const g=p.h,a=es.e===2?.5:.95; // mureta e cornija
      for(const e of[-1,1]){box.add(p.cx+e*(p.hx-.05),g+a/2-.05,p.cz,.34,a,p.hz*2+.24,pedra);box.add(p.cx,g+a/2-.05,p.cz+e*(p.hz-.05),p.hx*2+.24,a,.34,pedra)}
      if(es.e<2&&far<=[3,5,7,9][gr])for(const e of[-1,1]){box.add(p.cx+e*(p.hx+.14),g-1.45,p.cz,.34,.28,p.hz*2+.62,pedra);box.add(p.cx,g-1.45,p.cz+e*(p.hz+.14),p.hx*2+.62,.28,.34,pedra)}}
    const ocup=[q.mast&&[q.mast.x,q.mast.z,1],q.tank&&[q.tank.x,q.tank.z,3],q.lantern&&[q.lantern.x,q.lantern.z,1.4],q.heli&&[q.heli.x,q.heli.z,2],q.crane&&[cx,cz,4]].filter(Boolean),livre=(x,z,m)=>ocup.every(o=>Math.abs(o[0]-x)>o[2]+m||Math.abs(o[1]-z)>o[2]+m)&&Math.hypot(x-T.cx,z-T.cz)>m+1.6;
    if(far<=[3,4,6,8][gr])L.forEach((p,i)=>{if(p.hx*p.hz<30)return;if(L.some(o=>o!==p&&o.y0===p.h))return;telhado(p,600+i*90,es,far,gr,R,dark,livre)});
    if(q.crane||q.vao)return void viaduto(q,far,R);
    // coroa de vidro iluminada nas torres altas
    if(es.e===2&&h>85&&far<=9&&!q.heli)for(const e of[-1,1]){P.placa.add(T.cx+e*(T.hx+.06),h-.7,T.cz,.08,.22,T.hz*2,'#cfe9ff');P.placa.add(T.cx,h-.7,T.cz+e*(T.hz+.06),T.hx*2,.22,.08,'#cfe9ff')}
    const perto=[1,2,3,4][gr];
    if(far<=perto){
      // sacadas rasas: laje e guarda-corpo, uma por andar
      if(es.e===4)for(const p of L){if(p.hx<4||p.h<14)continue;const n=Math.round((p.h-7.2)/3.8);for(let f=0;f<n;f++){const y=5.6+f*3.8+.32;if(y<p.y0+1)continue;for(const e of[-1,1]){if((f+(e>0?1:0)+q.i)%2)continue;box.add(p.cx,y,p.cz+e*(p.hz+.3),p.hx*1.5,.16,.62,'#b3ab9d');box.add(p.cx,y+.95,p.cz+e*(p.hz+.58),p.hx*1.5,.05,.05,dark);box.add(p.cx,y+.5,p.cz+e*(p.hz+.58),p.hx*1.5,.75,.03,'#59676c')}}}
      // escada de incêndio nos prédios de tijolo
      if(es.e===0&&es.m===M.tijolo&&R(30)<.8){const p=L[0],e=R(31)<.5?-1:1,z=p.cz+e*(p.hz+.42),x=p.cx+(R(32)-.5)*p.hx*.7,n=Math.min(12,Math.round((p.h-7.2)/3.8)),F='#23262a';for(let f=0;f<n;f++){const y=5.6+f*3.8+.5;box.add(x,y,z,4.4,.08,.84,F);for(const a of[.45,.95])box.add(x,y+a,z+e*.4,4.4,.05,.05,F);for(const a of[-2.18,2.18])box.add(x+a,y+.5,z+e*.4,.05,1,.05,F);if(f<n-1)box.add(x,y+1.9,z+e*.12,4.6,.07,.5,F,0,0,(f%2?1:-1)*.86)}}
      // letreiros e toldos das lojas
      for(let e=0;e<4;e++){if(R(130+e)<.35)continue;const X=e<2,sg=e%2?1:-1,p=L.filter(p=>p.y0===0).sort((a,b)=>sg*(X?b.cx+b.hx*sg-a.cx-a.hx*sg:b.cz+b.hz*sg-a.cz-a.hz*sg))[0],w=X?p.hz:p.hx;if(w<3.4)continue;const lon=(R(134+e)-.5)*(w*2-5.4),x=X?p.cx+sg*(p.hx+.14):p.cx+lon,z=X?p.cz+lon:p.cz+sg*(p.hz+.14),ry=X?sg*Math.PI/2:sg>0?0:Math.PI;
        placaL(Math.floor(R(138+e)*16),x,4.55,z,3.7,.92,ry);const c=de(['#7c2b22','#2f5a4a','#8a6a2a','#2c4560','#5c5148'],R(142+e));if(R(146+e)<.55)box.add(X?x+sg*.65:x,3.72,X?z:z+sg*.65,X?1.4:3.8,.07,X?3.8:1.4,c,X?0:sg*.38,0,X?-sg*.38:0)}
      // letreiro vertical aceso
      if(R(150)<.3&&h>22){const p=L[0],sg=R(151)<.5?-1:1,x=p.cx+sg*(p.hx+.75),z=p.cz+p.hz-1.2,c=de(['#ff6a4a','#5fd0ff','#ffd36a','#8affc0'],R(152));box.add(x,11.4,z,1.2,6.4,.3,'#1c2024');for(let y=0;y<5;y++)P.placa.add(x,13.6-y*1.15,z,.72,.72,.36,c);P.placa.add(x,11.4,z,.05,6.5,.4,c);if(gr)lampGlow.add(x,11.4,z)}}
    // painel grande no telhado
    if(far<=[3,4,6,8][gr]&&R(155)<.16&&h<75&&Math.min(T.hx,T.hz)>6&&!q.heli&&!q.crane){const sg=q.lantern&&q.lantern.z<T.cz?1:-1,z=T.cz+sg*(T.hz-1.1),ry=sg>0?0:Math.PI;box.add(T.cx,h+4,z-sg*.12,8.5,4.4,.16,'#2a2e33');placaL(16+Math.floor(R(156)*8),T.cx,h+4,z,8.2,4.1,ry);for(const e of[-3,0,3])cyl.add(T.cx+e,h+.95,z-sg*.1,.16,1.9,.16,'#33383d')}
    // semáforos nas esquinas, com as cores se alternando de rua em rua
    if(far<=perto){for(const e of[0,1]){const sg=e?1:-1,x=cx+sg*16.5,z=cz+sg*14.4;cyl.add(x,2.9,z,.15,5.8,.15,'#2b3035');box.add(x+sg*1.7,5.7,z,3.6,.12,.12,'#2b3035');box.add(x+sg*3.3,5.2,z,.36,1.05,.34,'#17191c');const c=(q.i+q.j+e)&1;P.placa.add(x+sg*3.3,c?5.53:4.88,z-sg*.18,.2,.2,.05,c?'#ff3b2a':'#35e07a')}
      if(R(160)<.5){const x=cx+(R(161)-.5)*16,z=cz+16.1;cyl.add(x,.5,z,.62,1,.62,'#2f4a3c');cyl.add(x,1.04,z,.7,.1,.7,'#23362c')}
      if(R(163)<.45){const z=cz+(R(164)-.5)*14,x=cx-16;cyl.add(x,.42,z,.34,.84,.34,'#a3281f');P.ball.add(x,.9,z,.36,.3,.36,'#a3281f')}}
    viaduto(q,far,R)}
  function banco(x,z,ry){const{box}=P,c=Math.cos(ry),s=Math.sin(ry);box.add(x,.48,z,2,.09,.55,'#6d4a2f',0,ry);box.add(x-s*.26,.85,z-c*.26,2,.45,.08,'#6d4a2f',0,ry);for(const e of[-.8,.8])box.add(x+c*e,.23,z-s*e,.1,.46,.5,'#2b2f33',0,ry)}
  function praca(q,far,R){if(far>9)return;const{box,cyl,ball}=P,{cx,cz,t}=q;
    if(t===5){for(const e of[-1,1]){box.add(cx+e*2.2,.5,cz,.4,1,4.8,'#a89d8b');box.add(cx,.5,cz+e*2.2,4.8,1,.4,'#a89d8b')}box.add(cx,.72,cz,4,.1,4,'#4d7f86');cyl.add(cx,1.5,cz,.7,2,.7,'#a89d8b');cyl.add(cx,2.5,cz,2.2,.22,2.2,'#a89d8b');
      if(far<=5){for(let e=0;e<8;e++){const a=e*.785;ball.add(cx+Math.cos(a)*.9,2.1-(e%2)*.4,cz+Math.sin(a)*.9,.14,1.3,.14,'#dfeef2')}for(let e=0;e<8;e++){const a=e*.785+.39,x=cx+Math.cos(a)*11.6,z=cz+Math.sin(a)*11.6;arvoreReal(x,0,z,.95+R(210+e)*.3,R(212+e)<.5?'#6f9a44':'#8a9a3c',R(214+e));box.add(x,.2,z,1.9,.4,1.9,'#a89d8b');sombras.add(x,.045,z,4,1,4,'#ffffff')}}
      if(far<=3)for(let e=0;e<8;e++){const a=e*.785;banco(cx+Math.sin(a)*6.2,cz+Math.cos(a)*6.2,a)}}
    else if(far<=3)for(let e=0;e<4;e++){const a=e*1.571+.785;banco(cx+Math.sin(a)*7.4,cz+Math.cos(a)*7.4,a);for(let k=0;k<3;k++)folha(cx+Math.sin(a)*(9.5+k)+k*.6,.55,cz+Math.cos(a)*(9.5+k)-k*.6,.42+R(230+e+k)*.2,'#4a7732',k)}
    if(far<=4)for(const a of[-1,1])for(const b of[-1,1]){const x=cx+a*(t===5?9:2.4),z=cz+b*(t===5?9:13);cyl.add(x,1.9,z,.13,3.8,.13,'#23282c');P.lamp.add(x,3.95,z,.5,.5,.5,'#ffe0a0');lampGlow.add(x,3.95,z)}}
  // viaduto: metade da pista em cada fileira de quarteirões
  function viaduto(q,far,R){if(q.j!==VIA&&q.j!==VIA+1||far>12)return;const{box,placa}=P,{cx,cz}=q,e=q.j===VIA?1:-1,z=cz+e*19.4,b=cz+e*16.9;
    box.add(cx,VIA_Y-.5,z,CELL,1,5.2,'#8e8a82');box.add(cx,VIA_Y+.02,z+e*.2,CELL,.05,4.7,'#3b3c3e');box.add(cx,VIA_Y+.07,cz+e*21.88,CELL,.02,.12,'#c9a040');for(let k=0;k<6;k++)box.add(cx-18.5+k*7.4,VIA_Y+.07,cz+e*19.4,3,.02,.12,'#c8c6bd');
    box.add(cx,VIA_Y+.35,b,CELL,.7,.3,'#a39e94');box.add(cx,VIA_Y+.95,b,CELL,.08,.1,'#4d5358');box.add(cx,VIA_Y-1.3,cz+e*18.2,CELL,.7,.7,'#77736b');
    for(const x of[-11,11]){box.add(cx+x,VIA_Y/2-.5,cz+e*17.6,1.2,VIA_Y-1,1.2,'#8e8a82');if(far<=5){box.add(cx+x,VIA_Y-1.35,z,1.4,.9,5.2,'#827e76');P.lamp.add(cx+x,VIA_Y-1.9,cz+e*19.4,.35,.2,.9,'#ffe0a0');lampGlow.add(cx+x,VIA_Y-2,cz+e*19.4)}}
    if(far<=5)for(const x of[-14,0,14])box.add(cx+x,VIA_Y+.62,b,.08,.6,.08,'#4d5358')}
  return{estilo,urbano,praca,viaduto}}
