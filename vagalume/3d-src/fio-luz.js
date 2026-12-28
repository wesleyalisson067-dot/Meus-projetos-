// Desenho dos fios de energia: dois filamentos trançados com um halo, em um só desenho por fio.
import * as T from 'three';
const N=30,geo=(()=>{const P=[],A=[],I=[];for(const c of[0,1,2]){const L=c<2?4:6,b=P.length/3;for(let i=0;i<=N;i++)for(let k=0;k<L;k++){const a=k/L*6.2832;P.push(Math.cos(a),i/N,Math.sin(a));A.push(c)}
  for(let i=0;i<N;i++)for(let k=0;k<L;k++){const p=b+i*L+k,q=b+i*L+(k+1)%L;I.push(p,p+L,q,q,p+L,q+L)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('cam',new T.Float32BufferAttribute(A,1));g.setIndex(I);return g})();
const VS=`attribute float cam;uniform vec3 uA,uB;uniform float uP,uT,uR,uOnda,uQ;varying float vC,vY,vL;
void main(){vec3 D=uB-uA;float L=max(length(D),.01),y=position.y*uP;D/=L;vec3 u=normalize(cross(D,abs(D.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),w=cross(u,D);
 float pontas=smoothstep(0.,.06,position.y)*smoothstep(0.,.06,1.-position.y),d=y*L;
 vec3 c=uA+D*d+(u*sin(d*1.1-uT*26.)+w*sin(d*.8-uT*21.))*uOnda*pontas+w*sin(uT*70.+d*3.)*uQ*.05*pontas;
 float a=d*2.6-uT*5.+cam*3.1416,vis=clamp(distance(c,cameraPosition)/7.,.14,2.);vec3 h=cam<1.5?(u*cos(a)+w*sin(a))*.055*(1.-uQ*.5)*vis*pontas:vec3(0.);
 float r=uR*vis*(cam<1.5?.028:.13+.05*uQ)*(cam<1.5?1.:.8+.35*sin(d*.9-uT*16.));vC=cam;vY=position.y;vL=d;
 gl_Position=projectionMatrix*viewMatrix*vec4(c+h+(u*position.x+w*position.z)*r,1.);}`;
const FS=`uniform vec3 uCor,uCor2;uniform float uT,uF,uQ,uP;varying float vC,vY,vL;
void main(){float pulso=pow(.5+.5*sin(vL*1.3-uT*15.),8.),ponta=smoothstep(.9,1.,vY)*step(uP,.99);vec3 c;float a;
 if(vC<1.5){c=mix(uCor,vec3(1.),.35+.65*max(pulso,ponta));a=1.;}else{c=mix(uCor2,vec3(1.,.55,.25),uQ*.6)*(.42+.5*pulso+.5*ponta+.35*uQ);a=.0;}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*uF,a*uF);}`;
export function cria(scene,brilho){
  const novo=()=>{const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uA:{value:new T.Vector3()},uB:{value:new T.Vector3()},uCor:{value:new T.Color('#fff3b8')},uCor2:{value:new T.Color('#ffc640')},uP:{value:1},uT:{value:0},uR:{value:1},uOnda:{value:0},uQ:{value:0},uF:{value:1}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));m.frustumCulled=false;m.visible=false;m.renderOrder=3;scene.add(m);return{m,u:m.material.uniforms,alvo:null,t:0,some:0}};
  const F=[novo(),novo()],velho=novo(),luz=()=>{const q=new T.Sprite(new T.SpriteMaterial({map:brilho,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));q.visible=false;scene.add(q);return q},no=[luz(),luz()],mao=luz();
  const solta=f=>{velho.u.uA.value.copy(f.u.uA.value);velho.u.uB.value.copy(f.u.uB.value);velho.some=.28;velho.u.uQ.value=0;f.alvo=null;f.m.visible=false};
  return{limpa(){for(const f of F)f.alvo=null,f.m.visible=false;velho.some=0},
    // alvos: até dois pontos {x,y,z}; maos: de onde sai cada fio. Devolve true no instante em que um fio encosta.
    tick(dt,t,alvos,maos,q,perto){let bateu=null;F.forEach((f,k)=>{const a=alvos[k]||null;if(f.alvo&&f.alvo!==a)solta(f);if(a&&!f.alvo){f.alvo=a;f.t=0}
        no[k].visible=f.m.visible=!!a;if(!a)return;const u=f.u,A=u.uA.value.copy(maos[k]),B=u.uB.value.set(a.x,a.y,a.z),L=A.distanceTo(B),dur=.05+L*.0022,antes=f.t;f.t+=dt;if(antes<dur&&f.t>=dur)bateu=a;
        const p=Math.min(1,f.t/dur);u.uP.value=p;u.uT.value=t;u.uOnda.value=.32*Math.exp(-Math.max(0,f.t-dur*.6)*9);u.uQ.value=q;
        no[k].position.copy(A).lerp(B,p);no[k].scale.setScalar((p<1?.9:1.1+2.4*Math.exp(-(f.t-dur)*8))*(1+q*.4))});
      mao.visible=!!alvos[0]&&!perto;if(mao.visible){mao.position.copy(maos[0]);mao.scale.setScalar(.8+q*1.4+Math.sin(t*20)*.06)}
      velho.m.visible=velho.some>0;if(velho.some>0){velho.some-=dt;const k=Math.max(0,velho.some/.28);velho.u.uT.value=t;velho.u.uF.value=k*k;velho.u.uOnda.value=(1-k)*.9;velho.u.uB.value.y-=dt*3}
      return bateu}}}
