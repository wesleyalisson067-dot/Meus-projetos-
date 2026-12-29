// Trilha e ambiente feitos na hora, sem arquivos. As camadas entram conforme a ação.
const M=[0,2,4,5,7,9,11],N=[0,2,3,5,7,8,10],P=[0,2,4,7,9],X=[0,2,4,6,7,9,10];
// tom, escala, acordes (graus), ritmo, andamento e o que se ouve em volta
export const TEMAS=[{r:50,e:M,a:[0,4,5,3],k:'reto',b:104,am:'rua'},{r:48,e:N,a:[0,5,3,4],k:'bossa',b:96,am:'mar'},{r:53,e:M,a:[0,3,5,4],k:'suave',b:84,am:'vento'},{r:45,e:N,a:[0,6,5,6],k:'reto',b:92,am:'vento'},{r:52,e:N,a:[0,2,5,3],k:'suave',b:88,am:'mata'},
 {r:50,e:M,a:[0,5,1,4],k:'bossa',b:112,am:'mar'},{r:47,e:N,a:[0,3,5,4],k:'reto',b:110,am:'rua'},{r:52,e:M,a:[0,4,6,3],k:'baiao',b:108,am:'mar'},{r:48,e:M,a:[0,2,3,4],k:'suave',b:96,am:'mata'},{r:46,e:N,a:[0,5,2,6],k:'reto',b:100,am:'rua'},{r:53,e:M,a:[0,5,3,4],k:'suave',b:92,am:'rua'},{r:51,e:P,a:[0,3,1,2],k:'reto',b:116,am:'rua'},{r:50,e:N,a:[0,6,3,4],k:'reto',b:98,am:'rua'},{r:50,e:[0,2,4,6,7,9,10],a:[0,4,6,0],k:'baiao',b:114,am:'mata'},{r:45,e:N,a:[0,5,2,6],k:'reto',b:122,am:'rua'},{r:50,e:X,a:[0,6,3,4],k:'baiao',b:114,am:'rua'}];
const RIT={reto:{b:[0,4,8,12],c:[4,12],h:[2,6,10,14]},bossa:{b:[0,6,8,14],c:[3,6,10,13],h:[0,2,4,6,8,10,12,14]},baiao:{b:[0,3,8,11],c:[6,14],h:[0,2,3,6,8,10,11,14]},suave:{b:[0,10],c:[12],h:[4,12]}};
export const freq=n=>440*Math.pow(2,(n-69)/12);
export const grau=(t,g)=>t.r+t.e[((g%t.e.length)+t.e.length)%t.e.length]+12*Math.floor(g/t.e.length);
// Notas de um dezesseis avos de tempo: função pura, para conferir sem som.
export function passo(t,k,forca){const c=Math.floor(k/16)%t.a.length,q=k%16,g=t.a[c],R=RIT[t.k],o=[];
  if(q===0)for(const x of[0,2,4])o.push({i:'pad',n:grau(t,g+x)+12});
  if(R.b.includes(q)&&forca>.12)o.push({i:'baixo',n:grau(t,g+(q===R.b.at(-1)?4:0))-12});
  if(forca>.3&&q%2===0)o.push({i:'arp',n:grau(t,g+[0,2,4,7,4,2,5,4][(q/2+Math.floor(k/16))%8])+12});
  if(forca>.45){if(q%8===0||(t.k==='baiao'&&q===3))o.push({i:'bumbo'});if(R.h.includes(q))o.push({i:'chimbal'})}if(forca>.6&&R.c.includes(q))o.push({i:'caixa'});
  if(forca>.8&&[0,3,6,10,12].includes(q))o.push({i:'solo',n:grau(t,g+[7,9,8,11,9][[0,3,6,10,12].indexOf(q)])+12});
  return o}
export function cria(ac,ruido,saida,saidaFx){
  const G=v=>{const g=ac.createGain();g.gain.value=v;return g},bus=G(.0001),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;bus.connect(lp).connect(saida);
  const eco=ac.createDelay(1),re=G(.28),ee=G(.3);eco.delayTime.value=.33;ee.connect(eco);eco.connect(re).connect(eco);eco.connect(bus);
  const nota=(tp,f,t,d,v,at=.01,e=0)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=tp;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(bus);if(e)g.connect(ee);o.start(t);o.stop(t+d+.05)};
  const chia=(t,d,v,f,tp='highpass')=>{const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=ruido;q.type=tp;q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q).connect(g).connect(bus);s.start(t,Math.random());s.stop(t+d+.02)};
  // ambiente: um chiado grave contínuo e sons soltos
  const an=ac.createBufferSource(),af=ac.createBiquadFilter(),ag=G(.0001);an.buffer=ruido;an.loop=true;af.type='lowpass';af.frequency.value=260;an.connect(af).connect(ag).connect(saidaFx);an.start();
  const bip=(f,a,d,v,t)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(a,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(saidaFx);o.start(t);o.stop(t+d+.02)};
  let k=0,prox=0,f=0,tema=0,solto=2;
  return{get forca(){return f},get passo(){return k},
    tick(dt,{mapa,jogando,vel,mult,noite,altura,pausa,chuva=0}){const t=ac.currentTime;if(ac.state!=='running')return;
      if(mapa!==tema){tema=mapa;k-=k%16}const T=TEMAS[tema%TEMAS.length],alvo=pausa?.05:jogando?Math.min(1,.18+Math.max(0,vel-6)/40+(mult-1)*.11):.34;f+=(alvo-f)*Math.min(1,dt*(alvo>f?1.6:.5));
      lp.frequency.setTargetAtTime(pausa?420:jogando?1400+f*7000:2200,t,.5);bus.gain.setTargetAtTime(pausa?.35:1,t,.4);
      if(prox<t)prox=t+.06;const d=60/T.b/4;
      while(prox<t+.18){for(const o of passo(T,k,f)){const F=o.n&&freq(o.n);if(o.i==='pad'){nota('triangle',F,prox,d*17,.028,d*3);nota('sine',F*1.004,prox,d*17,.022,d*4)}else if(o.i==='baixo')nota('triangle',F,prox,d*3,.11);else if(o.i==='arp')nota(noite>.5?'sine':'triangle',F,prox,d*2.2,.026+f*.012,.005,1);
          else if(o.i==='solo')nota('square',F,prox,d*2.4,.011,.01,1);else if(o.i==='bumbo'){const q=ac.createOscillator(),g=ac.createGain();q.frequency.setValueAtTime(120,prox);q.frequency.exponentialRampToValueAtTime(42,prox+.12);g.gain.setValueAtTime(.2,prox);g.gain.exponentialRampToValueAtTime(.0001,prox+.2);q.connect(g).connect(bus);q.start(prox);q.stop(prox+.22)}
          else if(o.i==='chimbal')chia(prox,.035,.03,7000);else chia(prox,.11,.06,1700,'bandpass')}k++;prox+=d}
      const A=T.am,onda=A==='mar'?.55+.45*Math.sin(t*.7):A==='vento'?.6+.4*Math.sin(t*.4):1,perto=Math.max(.35,1-altura/140);ag.gain.setTargetAtTime(jogando&&!pausa?(A==='mata'?.03:.075)*onda*perto+chuva*.16:.02+chuva*.05,t,.4);af.frequency.setTargetAtTime(chuva>.1?2600:A==='mar'?620:A==='vento'?480:230,t,.6);
      solto-=dt;if(solto<=0&&!pausa){solto=1.5+Math.random()*4;const v=.018*(chuva>.3?.2:1);if(noite>.6){if(A!=='vento')for(let i=0;i<5;i++)bip(4300,4250,.035,v*.6,t+i*.07)}else if(A==='mata'||Math.random()<.5){const b=2300+Math.random()*1500;for(let i=0;i<3;i++)bip(b,b*1.25,.07,v,t+i*.12)}else if(A==='rua')bip(300,296,.3,v*.7,t)}}}}
