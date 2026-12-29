// Partículas: um desenho só. O processador diz onde e como cada uma nasce; a placa de vídeo faz o movimento.
import * as T from 'three';
export const FAISCA=0,POEIRA=1,PAPEL=2,GOTA=3;
export function cria(scene,U,cap=1400){const g=new T.BufferGeometry(),A={},f=n=>{const a=new T.BufferAttribute(new Float32Array(cap*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return A[n]=a};for(const k of['aP','aV','aC','aS'])f(k);A.aP.array.fill(-99);g.setAttribute('position',new T.BufferAttribute(new Uint8Array(cap*3),3));
  const uT={value:0},uPx={value:600},m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...U,uT,uPx},
   vertexShader:`attribute vec4 aP,aV,aC,aS;uniform float uT,uPx;varying vec4 c;varying vec3 e;
   void main(){float t=uT-aP.w,q=t/aV.w,tipo=floor(aC.w);c=vec4(aC.rgb,1.);e=vec3(tipo,q,fract(aP.w*7.13)*6.283+t*(2.+fract(aP.w*3.7)*4.));
    if(t<0.||q>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
    float k=tipo==1.?2.6:tipo==2.?1.5:.5;vec3 p=aV.xyz*(1.-exp(-k*t))/k;p.y-=aS.z*(tipo==2.?t*.5:.5*t*t);
    if(tipo==2.){float w=aP.w*11.;p+=vec3(sin(t*2.3+w),sin(t*4.1+w)*.35,cos(t*1.9+w))*.45*min(1.,t);}
    vec4 v=viewMatrix*vec4(aP.xyz+p,1.);float d=-v.z;gl_Position=projectionMatrix*v;gl_PointSize=min(uPx*mix(aS.x,aS.y,sqrt(q))/max(d,.3),260.);
    c.a=aS.w*(tipo==0.?1.-q*q:tipo==1.?smoothstep(0.,.12,q)*(1.-q):smoothstep(1.,.75,q))*smoothstep(.5,1.8,d)*smoothstep(120.,80.,d);}`,
   fragmentShader:`varying vec4 c;varying vec3 e;
   #include <common>
   float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.23)),dot(i+vec2(1,0),vec2(12.98,78.23)),dot(i+vec2(0,1),vec2(12.98,78.23)),dot(i+1.,vec2(12.98,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
   void main(){vec2 p=gl_PointCoord-.5;float r=length(p),a=c.a;vec3 luz=(uLow*.55+uTop*.35+uSolC*.16*(1.-uNight));
    if(e.x<.5){float n=smoothstep(.5,0.,r);a*=n*n;gl_FragColor=vec4(c.rgb*a*(1.+3.*smoothstep(.2,0.,r)),0.);}
    else if(e.x<1.5){float n=n1(p*5.+e.z*.35+3.)*.6+n1(p*11.-e.z*.2)*.4;a*=smoothstep(.5,.08,r+(n-.5)*.22)*(.45+.75*n);if(a<.004)discard;gl_FragColor=vec4(c.rgb*luz*(1.15-p.y*.9)*a,a);}
    else if(e.x<2.5){float s=sin(e.z),o=cos(e.z);p=mat2(o,-s,s,o)*p;p.x/=.25+.75*abs(cos(e.z*1.7));float l=smoothstep(.02,-.02,length(vec2(p.x*2.3,p.y*1.15))-.45+p.y*p.y*.5);a*=l;if(a<.05)discard;gl_FragColor=vec4(c.rgb*luz*(.75+.5*abs(cos(e.z*1.7))-.25*smoothstep(.02,.0,abs(p.x)))*a,a);}
    else{a*=smoothstep(.5,.3,r);gl_FragColor=vec4((mix(uLow,uTop,.5)*c.rgb+uSolC*.5*smoothstep(.2,0.,length(p+vec2(.12,.12))))*a,a*.75);}
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  let i=0,de=cap,ate=-1;const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=6;o.onAfterRender=()=>{de=cap;ate=-1};scene.add(o);let q=1;const cor=new T.Color(),V={};
  return{o,uPx,set quanto(v){q=v},get quanto(){return q},nasceu:0,
    // tipo, lugar, velocidade, vida, tamanho no começo e no fim, peso, cor, força e brilho (acima de 1 vira HDR)
    emite(t,x,y,z,vx,vy,vz,vida,s0,s1,g,c,a=1,hdr=1){cor.set(c);A.aP.setXYZW(i,x,y,z,uT.value+Math.random()*.01);A.aV.setXYZW(i,vx,vy,vz,vida);A.aC.setXYZW(i,cor.r*hdr,cor.g*hdr,cor.b*hdr,t+.5);A.aS.setXYZW(i,s0,s1,g,a);de=Math.min(de,i);ate=Math.max(ate,i);i=(i+1)%cap;this.nasceu++},
    n(x){x*=q;return Math.floor(x)+(Math.random()<x%1?1:0)},
    tick(dt){uT.value+=dt},
    // logo antes do desenho: leva à placa tudo o que nasceu no quadro, mesmo o que nasceu depois do tick
    envia(){if(ate>=de){for(const k in A){A[k].clearUpdateRanges();A[k].addUpdateRange(de*4,(ate-de+1)*4);A[k].needsUpdate=true}}},
    limpa(){A.aP.array.fill(-99);de=0;ate=cap-1}}}
const R=(a=1)=>(Math.random()-.5)*2*a;
// O que cada situação solta no ar
export function efeitos(P,{agua,alturaChao}){const pe=s=>s.y-.9*s.k+.06;let ac={},luzT=0;const vez=(k,dt,porS)=>{ac[k]=(ac[k]||0)+dt*porS*P.quanto;const n=Math.floor(ac[k]);ac[k]-=n;return Math.min(n,12)};
  const chaoCor=(s,b)=>b===2?'#eef4ff':b===3?'#c98f5c':b===4?'#8a7a58':'#a89f92';
  return{
    faiscas(n,cor,f,x,y,z,vx=0,vy=0,vz=0){for(let i=P.n(n);i--;)P.emite(FAISCA,x,y,z,R(f)+vx,Math.random()*f+vy,R(f)+vz,.35+Math.random()*.35,.17,.03,14,cor,1,2.6)},
    poeira(s,n,f,b,r=.4){const m=agua(s.x,s.z)&&s.y<2;for(let i=P.n(n);i--;){const a=Math.random()*6.283,v=f*(.5+Math.random()*.7),x=Math.cos(a),z=Math.sin(a);m?P.emite(GOTA,s.x+x*r,pe(s),s.z+z*r,x*v*.6,2+Math.random()*f*.9,z*v*.6,.7,.08,.04,14,'#dff2ff',.9):P.emite(POEIRA,s.x+x*r,pe(s)+.1,s.z+z*r,x*v,.5+Math.random()*.9,z*v,.7+Math.random()*.6,.35,1.5+f*.12,-.3,chaoCor(s,b),.42)}},
    papel(n,cor,x,y,z,f){for(let i=P.n(n);i--;)P.emite(PAPEL,x+R(.4),y+R(.4),z+R(.4),R(f),Math.random()*f,R(f),1.6+Math.random()*1.4,.2,.17,1.7,cor,1)},
    // o que cada poder solta, no jeito de cada herói
    evento(e,s,h,b){const p=e==='poder',c=[s.x,s.y,s.z];
      if(h==='galinha'&&(p||e==='tombo'))this.papel(p?22:12,Math.random()<.5?'#ffffff':'#f3d9b0',...c,3.2);
      else if(h==='pintinho'&&(p||e==='impacto'||e==='carro')){this.poeira(s,20,5,b,.6);for(let i=P.n(16);i--;)P.emite(PAPEL,s.x+R(.5),pe(s),s.z+R(.5),R(6),4+Math.random()*5,R(6),1.1,.16,.12,15,'#77736d',1)} // lascas do chão
      else if(h==='esquilo'&&(e==='roeu'||p))for(let i=P.n(18);i--;)P.emite(PAPEL,...c,R(3),1+Math.random()*3,R(3),.9,.09,.07,9,Math.random()<.5?'#a8733f':'#d9b07a',1);
      else if(h==='novela'&&(p||e==='pulo')){for(let i=P.n(p?26:6);i--;){const a=Math.random()*6.283,r=.4+Math.random()*.8;P.emite(FAISCA,s.x+Math.cos(a)*r,s.y+R(.7),s.z+Math.sin(a)*r,-Math.cos(a)*r*2+s.vx*.4,R(.6)+s.vy*.4,-Math.sin(a)*r*2+s.vz*.4,.5,.10,.02,0,Math.random()<.5?'#ff9ad5':'#ffe27a',1,2.6)}}
      else if(h==='mare'&&(p||e==='pouso'))for(let i=P.n(24);i--;){const a=Math.random()*6.283,v=1.5+Math.random()*3;P.emite(GOTA,s.x,pe(s)+.1,s.z,Math.cos(a)*v,2+Math.random()*4,Math.sin(a)*v,.8,.10,.05,13,'#cfeeff',.9)}
      else if(h==='mola'&&(p||e==='pulo'))for(let i=P.n(14);i--;){const a=i/14*6.283;P.emite(FAISCA,s.x+Math.cos(a)*.3,pe(s)+.1,s.z+Math.sin(a)*.3,Math.cos(a)*4,.8,Math.sin(a)*4,.4,.16,.04,2,'#b8f27a',.9,2)}
      else if(h==='vagalume'&&(e==='cabo'||e==='engate'))this.faiscas(6,'#ffd66b',2,...c);
      else if(h==='parafuso'&&(e==='turbo'||e==='retomada'))this.faiscas(20,'#5fe3f0',5,...c,-s.vx*.2,-s.vy*.2,-s.vz*.2)},
    // a cada quadro
    corre(s,h,b,dt){const v=Math.hypot(s.vx,s.vz),V=Math.hypot(v,s.vy)||1,tras=(e=.8,d=e+Math.random()*V*dt*1.1)=>[s.x-s.vx/V*d+R(.25),s.y-s.vy/V*d+R(.25),s.z-s.vz/V*d+R(.25)];
      if(s.ground&&v>5&&!s.desliza)for(let i=vez('pe',dt,v*.9);i--;)this.poeira(s,1/P.quanto,.8,b,.15);
      if(s.desliza){for(let i=vez('des',dt,46);i--;){P.emite(FAISCA,s.x+R(.3),pe(s),s.z+R(.3),-s.vx*.15+R(2),1+Math.random()*3,-s.vz*.15+R(2),.35,.1,.02,12,'#ffb45a',1,3)}for(let i=vez('desp',dt,20);i--;)this.poeira(s,1/P.quanto,1.4,b,.2)}
      if(h==='parafuso'&&(s.turbo||s.picada))for(let i=vez('t',dt,130);i--;)P.emite(FAISCA,...tras(),s.vx*.3+R(1.6),s.vy*.3+R(1.6),s.vz*.3+R(1.6),.3+Math.random()*.25,.32,.05,-1,Math.random()<.35?'#d9fbff':'#39c6d6',.9,2.4);
      if(h==='mare'&&s.ativo)for(let i=vez('j',dt,120);i--;)P.emite(GOTA,s.x+R(.25),pe(s)+.1,s.z+R(.25),-s.vx*.2+R(1.6),1.5+Math.random()*3.5,-s.vz*.2+R(1.6),.6,.11,.05,13,'#cfeeff',.9);
      if(h==='dobra'&&!s.ground&&(s.picada||s.embalo>28||s.curva))for(let i=vez('pp',dt,s.picada?16:9);i--;)P.emite(PAPEL,...tras(.6),s.vx*.35+R(2),s.vy*.35+R(2),s.vz*.35+R(2),1.3,.17,.12,1.4,Math.random()<.6?'#ffffff':'#cdbcf2',1);
      if(h==='vagalume'&&!s.ground&&V>17)for(let i=vez('v',dt,(V-14)*1.7);i--;)P.emite(FAISCA,...tras(.5),s.vx*.12+R(.7),s.vy*.12+R(.7),s.vz*.12+R(.7),.6+Math.random()*.7,.13,.03,.6,Math.random()<.5?'#ffd66b':'#ffb02e',1,2.4);
      if(h==='novela'&&s.k<.8)for(let i=vez('n',dt,14);i--;)P.emite(FAISCA,s.x+R(.3),s.y+R(.3),s.z+R(.3),R(.4),.5,R(.4),.7,.05,.01,0,'#ff9ad5',.9,2.2);
      if(h==='pintinho'&&!s.ground&&s.vy<-16)for(let i=vez('pq',dt,40);i--;)P.emite(FAISCA,...tras(.7),R(1),R(1),R(1),.3,.26,.05,0,'#ff8a3a',.9,2.4);
      if(h==='galinha'&&!s.ground&&s.ativo)for(let i=vez('gp',dt,7);i--;)P.emite(PAPEL,...tras(.4),R(1),-.4,R(1),1.5,.16,.14,1.5,'#ffffff',1);
      if(h==='mola'&&!s.ground&&V>19)for(let i=vez('m',dt,22);i--;)P.emite(FAISCA,...tras(.7),R(.6),R(.6),R(.6),.5,.13,.03,1,'#b8f27a',.8,1.6)},
    // folhas, areia, neve soprada, vapor dos bueiros e respingos de chuva em volta da câmera
    ambiente(c,o,dt){const p=(r=24)=>[c.x+R(r),c.z+R(r)];if(c.y>90)return;
      if(o.folhas)for(let i=vez('fo',dt,o.b===4?16:9);i--;){const[x,z]=p();const y=alturaChao(x,z);if(y<3)P.emite(PAPEL,x,3+Math.random()*7,z,1.2+R(.8),-.2,.6+R(.8),4.5+Math.random()*2,.2,.2,2.1,o.folhas[Math.floor(Math.random()*o.folhas.length)],1)}
      if(o.b===3)for(let i=vez('ar',dt,10);i--;){const[x,z]=p(30);P.emite(POEIRA,x,alturaChao(x,z)+.4,z,5,.3,2,3,1.2,4.5,0,'#d19a68',.16)}
      if(o.b===2)for(let i=vez('ne',dt,8);i--;){const[x,z]=p(30);P.emite(POEIRA,x,alturaChao(x,z)+.3,z,4,.5,-2,2.6,.9,3.6,0,'#ffffff',.2)}
      if(o.vapor)for(let i=vez('va',dt,13);i--;){const n=Math.floor(Math.random()*4),X=Math.round(c.x/44)*44+(n&1?20.4:-20.4),Z=Math.round(c.z/44)*44+(n&2?9.5:-9.5);if(!agua(X,Z))P.emite(POEIRA,X+R(.2),.1,Z+R(.2),.5+R(.2),1.5+Math.random(),R(.3),2.8+Math.random(),.5,3,-.15,'#e6e9ee',.2)}
      // Porto e cidades de rio: bruma rente à água. Londres e Neônia têm ar próprio; no sertão a poeira sobe quente
      const nev=o.b===1?'#dfeef2':[5,7,9,12].includes(o.mapa)?'#e9eff2':null;if(nev)for(let i=vez('br',dt,o.b===1?9:5);i--;){const[x,z]=p(34);if(agua(x,z))P.emite(POEIRA,x,.5,z,1+R(.4),.15,R(.4),4,1.5,5,0,nev,.13)}
      if(o.mapa===14)for(let i=vez('ne2',dt,16);i--;){const[x,z]=p(26);P.emite(FAISCA,x,alturaChao(x,z)+Math.random()*3,z,R(.2),.8+Math.random(),R(.2),4,.10,.05,0,Math.random()<.5?'#46f0ff':'#ff5ad0',.8,2.4)}
      if(o.mapa===15||o.mapa===13||o.mapa===8)for(let i=vez('se',dt,o.mapa===15?7:4);i--;){const[x,z]=p(30);if(!agua(x,z))P.emite(POEIRA,x,alturaChao(x,z)+.3,z,2,.35,.8,3,.9,3.6,-.02,'#d8a878',.13)}
      if(o.chuva>.1)for(let i=vez('ch',dt,120*o.chuva);i--;){const[x,z]=p(13),y=alturaChao(x,z);if(y<c.y)P.emite(GOTA,x,y+.05,z,R(.7),1.2+Math.random(),R(.7),.28,.05,.03,9,'#e8f4ff',.7)}
      if(o.noite>.5&&o.b!==2&&o.b!==3)for(let i=vez('vl',dt,3);i--;){const[x,z]=p(18);P.emite(FAISCA,x,alturaChao(x,z)+.6+Math.random()*2.5,z,R(.6),R(.3),R(.6),2.2,.11,.05,0,'#d9ff6b',.8,2)}}}}
