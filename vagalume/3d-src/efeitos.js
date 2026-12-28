// Rastros, poeira do pouso, linhas de velocidade e tremor. Poucos desenhos, para ser leve.
import * as T from 'three';
export function cria(scene,camera){
  const N=22,fita=()=>{const g=new T.BufferGeometry(),p=new Float32Array(N*6),c=new Float32Array(N*8),ix=[];for(let i=0;i<N-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,4));g.setIndex(ix);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}));m.frustumCulled=false;m.visible=false;scene.add(m);return{m,p,c,h:[],f:0}};
  const fitas=[fita(),fita()],cor=new T.Color('#ffc640'),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  const aneis=Array.from({length:4},()=>{const m=new T.Mesh(new T.RingGeometry(.72,1,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#fff3d8',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));m.visible=false;scene.add(m);return{m,t:0,r:1}});let ai=0;
  const L=46,lp=new Float32Array(L*6),lc=new Float32Array(L*8).fill(1),li=Array.from({length:L},()=>({a:Math.random()*6.28,r:1.1+Math.random()*1.5,z:-Math.random()*9})),lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));
  for(let i=0;i<L;i++){lc[i*8+3]=0;lc[i*8+7]=1}lg.setAttribute('color',new T.BufferAttribute(lc,4));
  const lin=new T.LineSegments(lg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false}));lin.frustumCulled=false;lin.visible=false;lin.renderOrder=9;camera.add(lin);
  let trem=0,soco=0;
  return{iris:false,cor:c=>cor.set(c),treme(v){trem=Math.min(1,Math.max(trem,v))},soco(v){soco=Math.max(soco,v)},get fov(){return soco},
    limpa(){for(const f of fitas)f.h.length=0,f.f=0;trem=soco=0;for(const q of aneis)q.m.visible=false},
    anel(x,y,z,r){const q=aneis[ai++%aneis.length];q.t=.5;q.r=r;q.m.position.set(x,y+.06,z);q.m.visible=true},
    tick(dt,pts,vel,calmo){soco=Math.max(0,soco-soco*4*dt-dt);trem=Math.max(0,trem-dt*2.6);
      fitas.forEach((f,k)=>{f.f+=((vel>15?Math.min(1,(vel-15)/14):0)-f.f)*Math.min(1,dt*6);const h=f.h;f.ac=(f.ac||0)+dt;if(!h.length||f.ac>=1/60){f.ac=0;h.unshift(pts[k].clone());if(h.length>N)h.pop()}else h[0].copy(pts[k]);
        f.m.visible=f.f>.02&&h.length>2;if(!f.m.visible)return;for(let i=0;i<N;i++){const q=h[Math.min(i,h.length-1)],n=h[Math.min(i+1,h.length-1)],m=h[Math.max(0,Math.min(i,h.length-1)-1)];d.subVectors(m,n);a.subVectors(camera.position,q);b.crossVectors(d,a);const longe=Math.min(1,Math.max(0,(a.length()-3.2)/4)),w=.045*(1-i/N);if(b.lengthSq()<1e-8)b.set(0,0,0);else b.normalize().multiplyScalar(w);
          f.p.set([q.x+b.x,q.y+b.y,q.z+b.z,q.x-b.x,q.y-b.y,q.z-b.z],i*6);const o=f.f*.5*longe*Math.pow(1-i/N,1.6);if(this.iris)cor.setHSL((i/N+performance.now()/2500)%1,.9,.6);for(const e of[0,4])f.c.set([cor.r,cor.g,cor.b,o],i*8+e)}
        f.m.geometry.attributes.position.needsUpdate=f.m.geometry.attributes.color.needsUpdate=true});
      for(const q of aneis)if(q.t>0){q.t-=dt;const k=1-Math.max(0,q.t)/.5;q.m.scale.setScalar(.5+q.r*(1-(1-k)*(1-k)));q.m.material.opacity=.55*(1-k);if(q.t<=0)q.m.visible=false}
      const o=calmo?0:Math.max(0,Math.min(1,(vel-24)/16))*.5;lin.material.opacity=o;lin.visible=o>.01;if(lin.visible){const w=Math.max(1,camera.aspect*.8);li.forEach((q,i)=>{q.z+=dt*vel*.55;if(q.z>-1.2){q.z=-10-Math.random()*3;q.a=Math.random()*6.28;q.r=1.2+Math.random()*1.6}const x=Math.cos(q.a)*q.r*w,y=Math.sin(q.a)*q.r;lp.set([x,y,q.z-1.3,x,y,q.z],i*6)});lg.attributes.position.needsUpdate=true}
      if(trem>0&&!calmo){const k=trem*trem*.35;camera.position.x+=(Math.random()-.5)*k;camera.position.y+=(Math.random()-.5)*k;camera.position.z+=(Math.random()-.5)*k}}}}
