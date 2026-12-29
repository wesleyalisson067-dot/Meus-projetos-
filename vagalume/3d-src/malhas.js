// Malhas detalhadas de quem anda e de quem roda. De longe continua a versão simples.
import * as T from 'three';import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';import {torno} from './herois3d.js';
const PI=Math.PI,cor=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const esf=(r,x,y,z,c,sx=1,sy=1,sz=1,a=10,b=8)=>cor(new T.SphereGeometry(r,a,b).scale(sx,sy,sz).translate(x,y,z),c),tor=(p,c,o)=>cor(torno(p,o),c),cx=(w,h,l,x,y,z,c)=>cor(new T.BoxGeometry(w,h,l).translate(x,y,z),c);
/* ---------- gente (a frente é −z; medidas em metros) ---------- */
export function gente(){
  const torso=mergeGeometries([tor([[.0,.90],[.17,.90],[.185,.96],[.175,1.08],[.20,1.22],[.215,1.33],[.19,1.41],[.09,1.455],[.06,1.46]],'#ffffff',{n:14,m:12,sz:.66,f:(t,a,y)=>1+.02*Math.sin(a*5+y*30)}),
    tor([[.0,.80],[.15,.80],[.182,.86],[.182,.93],[.165,.955]],'#77777f',{n:12,m:5,sz:.72}),tor([[.186,.925],[.194,.93],[.194,.955],[.184,.96]],'#2c2622',{n:12,m:3,sz:.70}),
    tor([[.066,1.44],[.088,1.445],[.09,1.475],[.07,1.485]],'#d8d8dc',{n:12,m:3,sz:.9}),...[-1,1].map(s=>esf(.078,s*.205,1.375,0,'#ffffff',1,1,.95)),cx(.012,.40,.01,0,1.2,-.138,'#c4c4ca')]);
  const cab=mergeGeometries([esf(.118,0,1.635,0,'#ffffff',.92,1.18,1.04,14,12),esf(.075,0,1.56,-.03,'#ffffff',1,.8,1,10,7),tor([[.052,1.42],[.05,1.47],[.056,1.54]],'#f0f0f0',{n:10,m:4}),esf(.018,0,1.625,-.125,'#f4ece6',.8,1.35,1,7,6),
    ...[-1,1].flatMap(s=>[esf(.017,s*.042,1.655,-.108,'#ffffff',1.1,.75,.6,7,5),esf(.0095,s*.042,1.655,-.117,'#120c0a',1,1,.7,6,5),cx(.036,.007,.012,s*.042,1.682,-.113,'#3a2a22'),esf(.026,s*.108,1.63,.004,'#f2e2da',.45,1.2,.9,7,6)]),cx(.044,.009,.012,0,1.578,-.107,'#a8584e')]);
  const curto=mergeGeometries([cor(new T.SphereGeometry(.129,14,9,0,PI*2,0,1.55).scale(.95,1.16,1.06).rotateX(.34).translate(0,1.645,.008),'#ffffff')]),
    longo=mergeGeometries([curto.clone(),cor(new T.SphereGeometry(.13,12,9,0,PI,0,PI).scale(1,1.75,.62).rotateY(0).translate(0,1.55,.045),'#e8e8e8')]);
  const m=(p,c,o)=>tor(p,c,{n:10,m:8,...o}),dedos=mergeGeometries([esf(.034,0,-.31,0,'#ffffff',.6,1.25,1,8,6),esf(.013,0,-.285,-.034,'#ffffff',1,1.7,1,6,5)]);
  return{torso,cab,curto,longo,coxa:mergeGeometries([m([[.02,-.44],[.056,-.42],[.066,-.25],[.084,-.06],[.075,.03],[.02,.05]],'#ffffff',{f:(t,a)=>1+.03*Math.sin(a*3+t*9)})]),
    canela:mergeGeometries([m([[.05,-.385],[.058,-.375],[.056,-.25],[.062,-.12],[.056,.0],[.02,.035]],'#ffffff',{f:(t,a)=>1+.04*Math.sin(t*20+a)}),cor(new T.CapsuleGeometry(.043,.13,3,8).rotateX(PI/2).scale(1.05,.95,1).translate(0,-.405,-.045),'#17151a'),cx(.088,.022,.25,0,-.44,-.045,'#8c8a86')]),
    braco:m([[.02,-.29],[.042,-.275],[.05,-.15],[.058,-.03],[.045,.04],[.01,.055]],'#ffffff'),ante:m([[.034,-.265],[.041,-.26],[.044,-.13],[.045,-.0],[.02,.03]],'#ffffff'),mao:dedos,
    mochila:mergeGeometries([cor(new T.CapsuleGeometry(.12,.17,4,10).scale(1.1,1,.62).translate(0,1.2,.19),'#ffffff'),cor(new T.CapsuleGeometry(.07,.08,3,8).scale(1.1,1,.5).translate(0,1.12,.27),'#c8c8c8'),...[-1,1].map(s=>cor(new T.TorusGeometry(.15,.014,5,12,PI).rotateY(PI/2).rotateX(-.05).rotateZ(PI).scale(1,1.1,1).rotateX(PI).translate(s*.105,1.28,0),'#8a8a8a'))])}}
/* ---------- carro ---------- */
const linha=(P,n=3)=>new T.CatmullRomCurve3(P.map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal').getPoints(P.length*n).map(p=>[p.x,p.y]);
function casco(P,larg,c,{afina=0,b=.05,seg=2,barriga=0}={}){const s=new T.Shape(P.map(p=>new T.Vector2(p[0],p[1]))),L=larg-2*b;let g=new T.ExtrudeGeometry(s,{depth:L,bevelEnabled:true,bevelSize:b*.8,bevelThickness:b,bevelSegments:seg,curveSegments:2,steps:1});g.translate(0,0,-L/2);g.rotateY(-PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i);let x=p.getX(i);if(afina&&y>.85)x*=1-afina*(y-.85);if(barriga)x*=1-barriga*Math.pow(Math.abs(p.getZ(i))/2.2,4);p.setX(i,x)}
  for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);g=toCreasedNormals(g,.62);return cor(g,c)}
export function carro(van){const L=van?2.35:2.2,R=[],arco=(z,r=.44)=>Array.from({length:9},(_,i)=>{const a=PI*i/8;return[z-Math.cos(a)*r*-1,.335+Math.sin(a)*r]}),baixo=[[L-.04,.32],...arco(1.34),...arco(-1.32),[-L+.04,.32]];
  // contorno: por baixo com as caixas de roda, por cima com as curvas do capô, do teto e do porta-malas
  const cima=van?linha([[-L,.42],[-L-.02,.72],[-L+.06,.95],[-L+.58,1.12],[-L+1.12,1.80],[-L+1.45,1.90],[L-.5,1.92],[L-.1,1.80],[L-.0,1.0],[L+.01,.45]]):linha([[-L,.42],[-L-.02,.62],[-L+.08,.78],[-L+.5,.885],[-L+1.2,.965],[L-1.2,.985],[L-.45,.985],[L-.08,.93],[L+.02,.70],[L,.42]]);
  R.push(casco([...baixo,...cima].filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.012),van?1.86:1.84,'#ffffff',{b:.09,seg:3,afina:van?.10:0,barriga:.10}));
  if(van){R.push(casco([[-L+.70,1.14],[-L+1.2,1.74],[L-.42,1.74],[L-.35,1.14]],1.885,'#0b0f14',{afina:.10,b:.012,seg:1}),casco([[-L+.50,1.14],[-L+1.06,1.80],[-L+1.2,1.80],[-L+.7,1.14]],1.6,'#0b0f14',{afina:.10,b:.02,seg:1}));for(const z of[-.35,.85])R.push(cx(1.9,.62,.09,0,1.44,z,'#ffffff'));for(const x of[-.62,.62])R.push(cx(.04,.05,2.6,x,1.94,.4,'#2a2d31'))}
  else{R.push(casco(linha([[-L+1.05,.94],[-L+1.45,1.21],[-L+1.88,1.425],[-.1,1.47],[L-1.35,1.44],[L-.95,1.22],[L-.5,.95]],2),1.62,'#0b0f14',{afina:.28,b:.05}),casco(linha([[-L+1.74,1.395],[-L+1.98,1.485],[-.05,1.525],[L-1.5,1.495],[L-1.24,1.40]],2),1.5,'#ffffff',{afina:.16,b:.05}));R.push(cx(1.55,.5,.08,0,1.18,.12,'#ffffff'));
    for(const x of[-1,1]){const pi=(z0,y0,z1,y1)=>{const l=Math.hypot(z1-z0,y1-y0),g=new T.BoxGeometry(.05,.055,l).rotateX(-Math.atan2(y1-y0,z1-z0)).translate(0,(y0+y1)/2,(z0+z1)/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+x*(.80-(p.getY(i)-.95)*.235));return cor(g,'#ffffff')};R.push(pi(-L+1.12,.97,-L+1.86,1.44),pi(L-1.35,1.45,L-.6,.98))}}
  // por baixo, para-choques, grade, faróis com lente, placas, espelhos, limpador e escapamento
  R.push(cx(1.46,.34,2*L-.35,0,.42,0,'#0d0e10'),cx(1.66,.42,1.66,0,.64,.01,'#0d0e10'),cx(1.90,.09,1.72,0,.33,.01,'#17191d'));
  for(const[z,s]of[[-L-.06,-1],[L+.055,1]])R.push(cor(new T.CapsuleGeometry(.075,1.46,3,8).rotateZ(PI/2).scale(1,1,.7).translate(0,.45,z),'#1c1e22'),cx(.46,.12,.02,0,.60,z+s*.045,'#d8d8d0'));
  for(let i=0;i<4;i++)R.push(cx(.86,.018,.03,0,.60+i*.042,-L-.105,'#6f757c'));R.push(cx(.9,.19,.03,0,.665,-L-.09,'#0c0d0f'));
  for(const x of[-.68,.68]){R.push(cor(new T.SphereGeometry(.12,10,7).scale(1.45,.62,.55).translate(x,.71,-L-.065),'#fff9e8'),cor(new T.TorusGeometry(.105,.014,5,14).scale(1.5,.68,1).translate(x,.71,-L-.075),'#8c9299'),cor(new T.SphereGeometry(.11,9,6).scale(1.5,.62,.45).translate(x,.77,L+.06),'#b3140e'),cor(new T.SphereGeometry(.085,8,6).scale(.75,.72,1).translate(x*1.51,1.03,-L+1.38),'#ffffff'),cx(.12,.025,.05,x*1.38,.985,-L+1.38,'#1c1e22'),cx(.5,.014,.02,x*.45,van?1.13:.975,-L+(van?.55:1.0),'#0c0d0f'))}
  R.push(cor(new T.CylinderGeometry(.035,.035,.16,8,1,true).rotateX(PI/2).translate(.55,.29,L+.04),'#8a8f96'));
  // roda: pneu redondo, aro fundo e cubo
  for(const x of[-1,1])for(const z of[-1.32,1.34]){const t=(g,c,d)=>cor(g.rotateZ(PI/2).translate(x*(.80+d),.335,z),c);R.push(t(new T.LatheGeometry([[.20,-.10],[.29,-.115],[.325,-.09],[.337,0],[.325,.09],[.29,.115],[.20,.10]].map(p=>new T.Vector2(...p)),18),'#141518',0),t(new T.CylinderGeometry(.215,.215,.17,18),'#9a9fa6',.012),t(new T.CylinderGeometry(.05,.06,.21,8),'#44484e',.012))}
  return mergeGeometries(R)}
