// Base gráfica: fotos de materiais, reflexo do céu, névoa com profundidade, níveis e pós-processamento.
import * as T from 'three';
import {gera as geraNormais} from './normais.js';
import MED from './tex/cores.json';import FOLHAS from './tex/folhas.webp';
export const NIVEIS=['baixo','medio','alto','ultra'];
export const CFG=[{aneis:7,dpr:1.25,sombra:0,pos:0,tex:256},{aneis:9,dpr:1.5,sombra:1024,area:58,pos:1,tex:512},{aneis:12,dpr:1.75,sombra:2048,area:85,pos:2,tex:512},{aneis:15,dpr:2,sombra:4096,area:110,pos:3,tex:1024}];
// camadas de foto
export const M={tijolo:0,claro:1,concreto:2,velho:3,reboco:4,pedra:5,asfalto:6,calcada:7,brita:8,grama:9,chapa:10,rocha:11,casca:12,neve:13,madeira:14,terra:15};
const C=T.ShaderChunk,troca=(k,a,b)=>{if(!C[k].includes(a))throw Error('engine mudou: '+k);C[k]=C[k].replace(a,b)};
// O mesmo céu serve para o fundo, a névoa e os reflexos. Por isso tudo combina em qualquer hora do dia.
const CEU=`
uniform vec3 uTop,uLow,uSun,uSolC;uniform float uNight,uTime,uChuva;
vec3 ceu(vec3 v){vec3 c=mix(uLow,uTop,1.-exp(-max(v.y,0.)*3.4));float a=max(dot(v,uSun),0.);return c+uSolC*(pow(a,5.)*.07+pow(a,40.)*.16);}
float ceuH(float n){return fract(sin(n*37.71)*4375.85);}
// reflexo: céu em cima, silhueta de prédios no horizonte e chão embaixo
vec3 reflexo(vec3 v,float r){vec3 c=ceu(v);float z=atan(v.z,v.x)*7.,i=floor(z),h=.05+.34*ceuH(i)*ceuH(i+9.),s=smoothstep(h+.015+r*.35,h-.015-r*.35,v.y);
 vec3 p=(uLow*.30+uTop*.12)*(.6+.8*ceuH(i+3.));p+=vec3(1.,.66,.32)*uNight*.16*step(.55,ceuH(i*7.+floor(v.y*42.)*3.+floor(fract(z)*5.)))*(1.-r);
 return mix(c,mix(p,uLow*.16,smoothstep(.0,-.25,v.y)),s);}
float gOcl=1.,gEsp=0.;
`;
C.common+=CEU;
troca('fog_pars_vertex','varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogP;');
troca('fog_vertex','vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;vFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;');
troca('fog_pars_fragment','varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogP;');
C.fog_fragment='';C.opaque_fragment+=`
#if defined(OPAQUE)&&defined(NIVEL)&&NIVEL>1 && !defined(SEM_ACABAMENTO)
 gl_FragColor.a=1.-gEsp; // o canal livre conta ao acabamento o quanto este ponto espelha a cena
#endif
#ifdef USE_FOG
 {float fD=length(vFogP),fX=max(fD-fogNear,0.)/(fogFar-fogNear),fF=1.-exp(-1.35*fX*fX-.15*fX);fF=max(fF,smoothstep(.82,1.,fD/fogFar));vec3 fV=vFogP/max(fD,.01);fV.y=max(fV.y,0.)*.75;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,ceu(normalize(fV)),fF);}
#endif
`;
C.lights_fragment_end=`
#if defined(STANDARD)&&defined(NIVEL)&&NIVEL>0
 radiance+=reflexo(inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),material.roughness)*mix(1.,.45,material.roughness)*gOcl;
#endif
#ifdef STANDARD
 irradiance*=gOcl;
#endif
`+C.lights_fragment_end;
// No nível Baixo a conta de luz é a mais simples possível: sol, sombra do próprio lado e luz do céu.
C.lights_physical_pars_fragment+=`
#if defined(NIVEL)&&NIVEL<1
 void RE_Direct_B(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight r){r.directDiffuse+=saturate(dot(n,l.direction))*l.color*BRDF_Lambert(m.diffuseColor);}
 void RE_Indir_B(const in vec3 i,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight r){r.indirectDiffuse+=i*BRDF_Lambert(m.diffuseColor);}
 #undef RE_Direct
 #undef RE_IndirectDiffuse
 #undef RE_IndirectSpecular
 #define RE_Direct RE_Direct_B
 #define RE_IndirectDiffuse RE_Indir_B
#endif
`;
/* ---------- fotos ---------- */

const N=16,vazio=(f,srgb)=>{const d=new Uint8Array(N*4);for(let i=0;i<N;i++)d.set(f(i),i*4);const t=new T.DataArrayTexture(d,1,1,N);if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t},s1=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055));
export const FOTO={uTC:{value:vazio(i=>[...MED[i].map(s1),255],true)},uTN:{value:vazio(()=>[128,128,215,255])},uMed:{value:MED.map(c=>new T.Vector3(...c))},uNM:{value:geraNormais()}};
export const TEXG=`uniform sampler2DArray uTC,uTN,uNM;uniform vec3 uMed[16];
vec3 foto(float l,vec2 p){vec3 c=texture(uTC,vec3(p,l)).rgb;
#if NIVEL>0
 c*=mix(vec3(1.),texture(uTC,vec3(p*.137+.31,l)).rgb/uMed[int(l)],.55);
#endif
 return c;}
// x e y apontam para onde u e v crescem. A foto traz o y ao contrário (padrão OpenGL, de baixo para cima); o mapa gerado, não.
vec3 relevo(float l,vec2 p){vec3 t=texture(uTN,vec3(p,l)).rgb;
#if NIVEL>0
 // segundo mapa de normais, bem mais fino: poros e riscos que só aparecem de perto
 vec3 m=texture(uNM,vec3(p*4.7,2.)).rgb;return vec3((t.xy*2.2-1.1)*vec2(1.,-1.)+(m.xy*2.-1.)*(l==10.||l==13.?.18:.42),t.z*mix(1.08,.94,m.z));
#else
 return vec3(t.x*2.-1.,1.-t.y*2.,t.z);
#endif
}`;
let temTex=0;
async function decodifica(b64,s,destino,k){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
  const c=document.createElement('canvas');c.width=4*s;c.height=s;const g=c.getContext('2d',{willReadFrequently:true});let im;
  try{im=await createImageBitmap(new Blob([u],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src='data:image/webp;base64,'+b64})}
  g.imageSmoothingQuality='high';g.drawImage(im,0,0,4*s,s);im.close?.();
  for(let e=0;e<4;e++)destino.set(g.getImageData(e*s,0,s,s).data,(k*4+e)*s*s*4);await new Promise(r=>setTimeout(r))}
// Carrega aos poucos, para a abertura não travar. Trocar de nível recarrega no tamanho certo.
let pronta=0,vez=0;export const fotosProntas=()=>pronta===temTex&&temTex>0;
export async function carregaFotos(nivel,aniso){const s=CFG[nivel].tex,chave=s*10+(nivel?1:0);if(temTex===chave)return;temTex=chave;const id=++vez,el=document.getElementById('fotos');if(!el)return;
  try{const J=JSON.parse(el.textContent);for(const[k,u,srgb]of[['c','uTC',true],['n','uTN',false]]){if(k==='n'&&!nivel)continue;const d=new Uint8Array(N*s*s*4);for(let i=0;i<4;i++){await decodifica(J[k][i],s,d,i);if(vez!==id)return}
    const t=new T.DataArrayTexture(d,s,s,N);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(aniso,nivel>2?8:nivel>1?4:nivel?2:1);t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};const v=FOTO[u].value;FOTO[u].value=t;v.dispose()}pronta=chave
  }catch(e){if(vez===id)temTex=0;console.warn('fotos',e)}}
// O aparelho pode tomar a memória da placa de volta (ao trocar de aplicativo). As fotos já saíram da memória comum, então são lidas de novo.
export function refazFotos(nivel,aniso){for(const[u,f,srgb]of[['uTC',i=>[...MED[i].map(s1),255],true],['uTN',()=>[128,128,215,255]]]){const v=FOTO[u].value;FOTO[u].value=vazio(f,srgb);v.dispose()}temTex=pronta=0;vez++;return carregaFotos(nivel,aniso)}
export const folhas=(()=>{const t=new T.TextureLoader().load(FOLHAS);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t})();
/* ---------- materiais ---------- */
// sem acabamento, o canal livre iria direto para a tela e deixaria a página aparecer através da água e do vidro
export const semAcabamento=()=>{C.common='#define SEM_ACABAMENTO\n'+C.common};
const todos=new Set();let nivelAtual=1;
export function prepara(U){Object.assign(U,{uSolC:{value:new T.Color()}},FOTO);T.Material.prototype.onBeforeCompile=function(q){Object.assign(q.uniforms,U)}}
// Peças soltas ganham textura de verdade pela posição no mundo, para não parecerem de plástico.
// Cada peça ganha a matéria que a cor dela pede: marrom é madeira, cinza é concreto ou metal, verde é planta, cor viva é chapa pintada.
export const TRI=`
float materia(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),s=(a-b)/max(a,.001);
 if(s<.22)return a<.10?10.:a>.62?4.:2.;if(a>.34&&s<.72)return 4.;if(c.g>=c.r&&c.g>c.b*1.15)return 9.;if(c.r>c.g&&c.g>c.b&&s<.88&&a<.42)return 14.;if(c.r>c.g&&c.g>c.b&&s<.62)return 5.;return 10.;}
// foto e relevo em três lados, pela posição no mundo
void veste(vec3 P,vec3 No,float l,float e,inout vec3 cor,inout float ru,inout vec3 nor){vec3 N=normalize(No),a=abs(N);bool cima=a.y>.6,lx=a.x>a.z;vec2 p=(cima?P.xz:lx?P.zy:P.xy)*e;if(l==14.&&!cima)p=p.yx;
 vec3 f=texture(uTC,vec3(p,l)).rgb/uMed[int(l)];float fo=l==9.?.55:l==10.?.5:.9;
#if NIVEL>0
 f*=mix(vec3(1.),texture(uTC,vec3(p*.137+.31,l)).rgb/uMed[int(l)],.5);
 vec3 t=relevo(l,p),Tu=cima?vec3(1.,0.,0.):lx?vec3(0.,0.,1.):vec3(1.,0.,0.),Bu=cima?vec3(0.,0.,1.):vec3(0.,1.,0.);if(l==14.&&!cima){vec3 q=Tu;Tu=Bu;Bu=q;}
 nor=normalize(nor+(viewMatrix*vec4((Tu*t.x+Bu*t.y)*(l==10.?.35:.8),0.)).xyz);ru=clamp(ru*mix(.7,1.12,t.z),.05,1.);
#endif
 cor*=mix(vec3(1.),clamp(f,.25,2.2),fo);}
`;
export function material(o={},U,liso){const{r=.82,metal=0,quina=0,camada=-1,...p}=o,m=new T.MeshStandardMaterial({roughness:r,metalness:metal,...p});m.defines.NIVEL=nivelAtual;if(quina)m.defines.QUINA=1;todos.add(m);if(liso)return m;
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMp,vMn;\n#ifdef QUINA\nvarying vec3 vQl;flat varying vec3 vQs;\n#endif').replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 mp=vec4(transformed,1.);vec3 mn=objectNormal;
  #ifdef USE_INSTANCING
  mp=instanceMatrix*mp;mat3 im=mat3(instanceMatrix);vec3 es=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));mn=im*(mn/es);
  #ifdef QUINA
  vQs=sqrt(es);vQl=position*vQs;
  #endif
  #endif
  vMp=(modelMatrix*mp).xyz;vMn=mat3(modelMatrix)*mn;}`);
   q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMp,vMn;\n#ifdef QUINA\nvarying vec3 vQl;flat varying vec3 vQs;\n#endif\n'+TEXG+TRI).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec3 a=abs(normalize(vMn));float l=${camada<0?'materia(diffuseColor.rgb)':camada.toFixed(1)},pw=length(fwidth(vMp));
  #ifdef QUINA
   // tábuas, emendas de chapa e quina gasta, na medida real da peça
   vec3 b=vQs*.5-abs(vQl);float x1=min(b.x,min(b.y,b.z)),x3=max(b.x,max(b.y,b.z)),q=b.x+b.y+b.z-x1-x3,per=1.-smoothstep(.02,.12,pw),me=min(vQs.x,min(vQs.y,vQs.z));
   if(me>1.35&&max(vQs.x,vQs.z)>2.6&&(l==14.||l==9.||l==10.&&max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))>.1))l=4.; // parede pintada
   if(l==14.&&per>.01){float u=a.y>.6?(vQs.x<vQs.z?vQl.x:vQl.z):vQl.y,k=abs(fract(u/.2)-.5)*.2,id=floor(u/.2);if(me>.12)diffuseColor.rgb*=mix(1.,(.86+.24*fract(sin(id*41.3)*437.5))*mix(.45,1.,smoothstep(.0,.012+pw,.1-k)),per);}
  #endif
   veste(vMp,vMn,l,l==14.?.42:l==9.?.4:l==12.?.6:.31,diffuseColor.rgb,roughnessFactor,normal);
  #ifdef QUINA
   if(me>.3){float gasto=(1.-smoothstep(.0,.035+pw*.5,q))*per;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+.035,gasto*.65);float fr=smoothstep(.03,.16,q);diffuseColor.rgb*=mix(1.,mix(.86,1.,fr),per);}
  #endif
   if(l==10.){roughnessFactor=min(roughnessFactor,.55);
  #if NIVEL>0
    float fe=smoothstep(1.02,1.5,texture(uTC,vec3(vMp.xz*.11+vMp.y*.13,3.)).g/uMed[3].g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.055,.025),fe*.45);roughnessFactor=mix(roughnessFactor,.95,fe);
  #endif
   }
   // sujeira que sobe do chão e lado de baixo escuro
   diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,1.1,vMp.y));gOcl*=mix(.72,1.,a.y>.6&&vMn.y<0.?0.:1.);}`)};return m}
export function registra(m){m.defines.NIVEL=nivelAtual;todos.add(m);return m}
export function mudaNivel(n){if(n===nivelAtual)return;nivelAtual=n;for(const m of todos){m.defines.NIVEL=n;m.needsUpdate=true}}
/* ---------- pós-processamento ---------- */
const VQ='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Pos{
  constructor(r){this.r=r;this.cena=new T.Scene();this.cam=new T.Camera();this.q=new T.Mesh(new T.PlaneGeometry(2,2),null);this.q.frustumCulled=false;this.cena.add(this.q);this.modo=0;this.w=0;
    const f=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:VQ,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
    this.desce=f(`varying vec2 v;uniform sampler2D a;uniform vec2 px;uniform float lim;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=texture2D(a,v+px).rgb+texture2D(a,v-px).rgb+texture2D(a,v+vec2(px.x,-px.y)).rgb+texture2D(a,v+vec2(-px.x,px.y)).rgb;c/=8.;c=min(c,vec3(24.));if(lim>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-lim,0.)/max(l,.001);}gl_FragColor=vec4(c,1.);}`,{a:{value:null},px:{value:new T.Vector2()},lim:{value:0}});
    this.sobe=f(`varying vec2 v;uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(a,v+vec2(px.x,0.)).rgb+texture2D(a,v-vec2(px.x,0.)).rgb+texture2D(a,v+vec2(0.,px.y)).rgb+texture2D(a,v-vec2(0.,px.y)).rgb;c*=2.;c+=texture2D(a,v+px).rgb+texture2D(a,v-px).rgb+texture2D(a,v+vec2(px.x,-px.y)).rgb+texture2D(a,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/12.*.85+texture2D(b,v).rgb,1.);}`,{a:{value:null},b:{value:null},px:{value:new T.Vector2()}});
    // oclusão de ambiente: escurece cantos, frestas e o encontro com o chão, medindo a profundidade ao redor
    this.ao=f(`varying vec2 v;uniform sampler2D d;uniform vec2 px,pj;uniform float n,f;float b2(vec2 p){p=mod(floor(p),2.);return mod(3.*p.x+2.*p.y,4.);}float z(vec2 p){float q=texture2D(d,p).r;return n*f/(f-q*(f-n));}
     vec3 P(vec2 p){p=(floor(p/px)+.5)*px;float q=z(p);return vec3((p*2.-1.)*pj*q,-q);}
     void main(){// em meia resolução v cai bem na divisa de dois pontos: escolhe um só, senão os vizinhos se repetem e a normal some em listras
      vec2 m=(floor(v/px-.25)+.5)*px;vec3 c=P(m);if(-c.z>140.){gl_FragColor=vec4(1.);return;}vec3 r=P(m+vec2(px.x,0.)),l=P(m-vec2(px.x,0.)),t=P(m+vec2(0.,px.y)),b=P(m-vec2(0.,px.y));vec3 dx=abs(r.z-c.z)<abs(c.z-l.z)?r-c:c-l,dy=abs(t.z-c.z)<abs(c.z-b.z)?t-c:c-b,N=normalize(cross(dx,dy));
      float R=mix(.9,2.6,clamp(-c.z/60.,0.,1.)),a=(4.*b2(gl_FragCoord.xy)+b2(gl_FragCoord.xy*.5))/16.*6.283,o=0.;for(int i=0;i<AMOS;i++){float q=(float(i)+.5)/float(AMOS),w=a+float(i)*2.4;vec2 s=v+vec2(cos(w),sin(w))*q*R/(-c.z)/pj*.5;vec3 k=P(s)-c;float D=length(k);o+=max(dot(k,N)/max(D,.001)-.12,0.)*smoothstep(R*2.,R*.4,D);}
      gl_FragColor=vec4(clamp(1.-o/float(AMOS)*1.9,0.,1.),0.,0.,1.);}`,{d:{value:null},px:{value:new T.Vector2()},pj:{value:new T.Vector2()},n:{value:.08},f:{value:900}});
    // luz volumétrica: anda pelo ar em cada pixel e pergunta ao mapa de sombra se ali bate sol; à noite, o halo dos postes
    this.vol=f(`varying vec2 v;uniform highp sampler2D d;uniform highp sampler2DShadow sh;uniform mat4 ip,sm;uniform vec3 cp,sol,csol;uniform vec4 lp[6];uniform float dens,noite,temS,passos;
     float b2(vec2 p){p=mod(floor(p),2.);return mod(3.*p.x+2.*p.y,4.);}float bay(vec2 p){return 4.*b2(p)+b2(p*.5);}
     float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(12.566*k*sqrt(k));}
     void main(){float z=texture2D(d,v).r;vec4 q=ip*vec4(v*2.-1.,z*2.-1.,1.);vec3 r=q.xyz/q.w-cp;float D=length(r);r/=D;float M=min(D,ALCANCE);
      float a=(bay(gl_FragCoord.xy)+.5)/16.,o=0.,dt=M/passos;
      if(temS>.5)for(int i=0;i<PASSOS;i++){if(float(i)>=passos)break;vec3 p=cp+r*(float(i)+a)*dt;vec4 s=sm*vec4(p,1.);float l=1.;if(s.x>.01&&s.x<.99&&s.y>.01&&s.y<.99&&s.z<1.)l=texture(sh,vec3(s.xy,s.z-.0015));o+=l*exp(-max(p.y,0.)*.022);}
      float c=dot(r,sol);vec3 k=csol*o*dt*dens*(hg(c,.72)*.75+hg(c,.2)*.35);
      k/=1.+max(k.r,k.g)*1.1; // o ar claro nunca apaga a cena
      if(noite>.02)for(int i=0;i<6;i++){vec3 L=lp[i].xyz-cp;float b=dot(r,L),h=sqrt(max(dot(L,L)-b*b,0.)+.35);k+=vec3(1.,.62,.28)*lp[i].w*noite*(atan((D-b)/h)+atan(b/h))/h*.05/(1.+h*.14);}
      gl_FragColor=vec4(k,D);}`,{d:{value:null},sh:{value:null},ip:{value:new T.Matrix4()},sm:{value:new T.Matrix4()},cp:{value:new T.Vector3()},sol:{value:new T.Vector3()},csol:{value:new T.Color()},lp:{value:Array.from({length:6},()=>new T.Vector4())},dens:{value:0},noite:{value:0},temS:{value:0},passos:{value:8}});this.vol.defines={PASSOS:8,ALCANCE:'90.'};
    // reflexos em tempo real: segue o raio pela própria imagem, só onde a superfície espelha (água, poça, vidro)
    this.ssr=f(`varying vec2 v;uniform sampler2D a;uniform highp sampler2D d;uniform highp sampler2DArray nm;uniform mat4 ip,vp;uniform vec3 cp;uniform vec2 px,nf;uniform float tempo,passos;
     float lon(vec2 p){float q=texture2D(d,p).r;return nf.x*nf.y/(nf.y-q*(nf.y-nf.x));}
     vec3 W(vec2 p){p=(floor(p/px)+.5)*px;vec4 q=ip*vec4(p*2.-1.,texture2D(d,p).r*2.-1.,1.);return q.xyz/q.w;}
     void main(){float e=1.-texture2D(a,v).a;gl_FragColor=vec4(0.);if(e<.03)return;vec2 m=(floor(v/px-.25)+.5)*px;vec3 c=W(m),r=W(m+vec2(px.x,0.)),l=W(m-vec2(px.x,0.)),t=W(m+vec2(0.,px.y)),b=W(m-vec2(0.,px.y));
      vec3 dx=distance(r,c)<distance(l,c)?r-c:c-l,dy=distance(t,c)<distance(b,c)?t-c:c-b,N=normalize(cross(dx,dy)),V=c-cp;float D=length(V);V/=D;if(D>130.)return;
      if(N.y>.85){vec2 n=texture(nm,vec3(c.xz*.11+tempo*vec2(.02,.013),0.)).xy+texture(nm,vec3(c.zx*.31-tempo*vec2(.03,.02),0.)).yx-1.;N=normalize(vec3(n.x*.09,1.,n.y*.09));}
      vec3 R=reflect(V,N);float F=.10+.90*pow(1.-clamp(dot(-V,N),0.,1.),4.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),s=.25+D*.01,k=1.+3.2/passos;s*=1.+j*(k-1.);vec3 o=c+N*(.03+D*.002);float ant=0.;
      for(int i=0;i<24;i++){if(float(i)>=passos)break;vec4 q=vp*vec4(o+R*s,1.);if(q.w<nf.x)return;vec2 u=q.xy/q.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return;float z=lon(u);
       if(z<q.w&&q.w-z<(s-ant)*1.6+.4){float A=ant,B=s;for(int n=0;n<4;n++){float M=(A+B)*.5;q=vp*vec4(o+R*M,1.);u=q.xy/q.w*.5+.5;if(lon(u)<q.w)B=M;else A=M;}
        vec2 g=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);float w=e*F*g.x*g.y*(1.-smoothstep(80.,130.,D));gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(8.))*w,w);return;}
       ant=s;s*=k;s+=.35;}}`,{a:{value:null},d:{value:null},nm:FOTO.uNM,ip:{value:new T.Matrix4()},vp:{value:new T.Matrix4()},cp:{value:new T.Vector3()},px:{value:new T.Vector2()},nf:{value:new T.Vector2()},tempo:{value:0},passos:{value:14}});
    this.fim=f(`varying vec2 v;uniform sampler2D a,b,o,w,e;uniform highp sampler2D d;uniform vec2 px,pw,sol,nf;uniform float kb,ka,kv,ke,borrao,raio,perto;uniform mat4 ip,va;
     #include <tonemapping_pars_fragment>
     float lon(vec2 p){float q=texture2D(d,p).r;return nf.x*nf.y/(nf.y-q*(nf.y-nf.x));}
     void main(){vec3 c=texture2D(a,v).rgb;
     if(ke>0.){vec4 s=texture2D(e,v);c=c*(1.-s.a)+s.rgb;}
     // desfoque de movimento: onde este ponto do mundo estava no quadro anterior. O herói e o que está junto dele ficam nítidos
     if(borrao>.004){float z=texture2D(d,v).r,l=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));vec4 q=ip*vec4(v*2.-1.,z*2.-1.,1.);q=va*vec4(q.xyz/q.w,1.);vec2 e=(v-(q.xy/q.w*.5+.5))*borrao*smoothstep(perto,perto+5.,l);float m=length(e);e*=min(1.,.05/max(m,1e-5));
      if(m>.0008){float s=1.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;for(int i=0;i<TIROS;i++){vec2 p=v+e*((float(i)+.5+j)/float(TIROS)-.5);
       float k=1.;
       #if MODO>1
        k=step(perto+.6,lon(p));
       #endif
       c+=texture2D(a,p).rgb*k;s+=k;}c/=s;}}
     if(ka>0.){vec2 q=px,p=floor(v/px+.5)*px;float w=(texture2D(o,p+q).r+texture2D(o,p-q).r+texture2D(o,p+vec2(q.x,-q.y)).r+texture2D(o,p+vec2(-q.x,q.y)).r)*.25;c*=mix(1.,w,ka);}
     if(kv>0.){float D=min(lon(v),200.),S=1e-4;vec2 p=floor(v/pw+.5);vec3 h=vec3(0.);for(int i=0;i<4;i++){vec4 t=texture2D(w,(p+vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.))*pw);float g=1./(.04+abs(min(t.a,200.)-D)/D);h+=t.rgb*g;S+=g;}c+=h/S*kv;}
     vec3 g=texture2D(b,v).rgb;c+=g*kb;
     #if MODO>1
     if(raio>.01){vec2 e=(sol-v)/14.;vec3 h=vec3(0.);vec2 p=v;for(int i=0;i<12;i++){p+=e;h+=texture2D(b,p).rgb*(1.-float(i)/13.);}c+=h/12.*raio*.35;}
     #endif
     c*=1.-.32*smoothstep(.35,.95,length((v-.5)*vec2(1.1,1.)));
     c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);
     c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b:{value:null},o:{value:null},w:{value:null},e:{value:null},ke:{value:0},d:{value:null},px:{value:new T.Vector2()},pw:{value:new T.Vector2()},sol:{value:new T.Vector2()},nf:{value:new T.Vector2(.08,900)},kb:{value:.5},ka:{value:0},kv:{value:0},borrao:{value:0},perto:{value:9},raio:{value:0},ip:{value:new T.Matrix4()},va:{value:new T.Matrix4()},toneMappingExposure:{value:1}});this.fim.defines={TIROS:5,MODO:1};this.vp=new T.Matrix4();this.va=new T.Matrix4();this.tem=false}
  ok(){const e=this.r.extensions;return e.has('EXT_color_buffer_float')||e.has('EXT_color_buffer_half_float')}
  solta(){for(const t of[this.t0,this.tA,this.tV,this.tE,...(this.B||[]),...(this.K||[])])t?.dispose();this.w=0;this.tem=false}
  // modo 1 (Médio): brilho, volume em um quarto da resolução e desfoque curto. 2 (Alto): tudo maior. 3 (Ultra): também a sombra de canto
  tamanho(modo){const s=this.r.getDrawingBufferSize(new T.Vector2());if(this.modo===modo&&this.w===s.x&&this.h===s.y)return;this.solta();this.modo=modo;this.w=s.x;this.h=s.y;const o={type:T.HalfFloatType,depthBuffer:false},e=modo>1?1:2;
    this.t0=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:modo>1?4:2});this.t0.depthTexture=new T.DepthTexture(s.x,s.y,T.UnsignedIntType);this.tE=modo>1?new T.WebGLRenderTarget(s.x>>1,s.y>>1,o):null;this.tA=modo>1?new T.WebGLRenderTarget(s.x>>1,s.y>>1,{depthBuffer:false}):null;this.tV=new T.WebGLRenderTarget(s.x>>e,s.y>>e,o);
    this.B=[];this.K=[];this.nB=modo>1?5:4;let w=s.x>>(e-1),h=s.y>>(e-1);for(let i=0;i<this.nB;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);this.B.push(new T.WebGLRenderTarget(w,h,o));if(i<this.nB-1)this.K.push(new T.WebGLRenderTarget(w,h,o))}
    this.vol.defines={PASSOS:[0,8,12,18][modo],ALCANCE:modo>1?'120.':'90.'};this.fim.defines={TIROS:[0,5,8,11][modo],MODO:modo};this.ao.defines={AMOS:modo>2?10:6};this.ao.needsUpdate=this.vol.needsUpdate=this.fim.needsUpdate=true}
  passa(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.cena,this.cam)}
  desenha(cena,cam,modo,o){const r=this.r;this.tamanho(modo);r.setRenderTarget(this.t0);r.render(cena,cam);const inf={...r.info.render};
    let a=this.t0;const d=this.desce.uniforms,n=this.nB;for(let i=0;i<n;i++){d.a.value=a.texture;d.px.value.set(.5/this.B[i].width,.5/this.B[i].height);d.lim.value=i?0:1.05;this.passa(this.desce,this.B[i]);a=this.B[i]}
    const u=this.sobe.uniforms;for(let i=n-2;i>=0;i--){u.a.value=a.texture;u.b.value=this.B[i].texture;u.px.value.set(1/a.width,1/a.height);this.passa(this.sobe,this.K[i]);a=this.K[i]}
    const f=this.fim.uniforms,dp=this.t0.depthTexture,eco=o.eco|0,ao=modo>1&&eco<2,ssr=ao&&o.espelho;this.usa={ao,ssr,passos:0};if(ao){const k=this.ao.uniforms;k.d.value=dp;k.px.value.set(1/this.w,1/this.h);const t=Math.tan(cam.fov*Math.PI/360);k.pj.value.set(t*cam.aspect,t);k.n.value=cam.near;k.f.value=cam.far;this.passa(this.ao,this.tA);f.o.value=this.tA.texture;f.px.value.set(1/this.tA.width,1/this.tA.height)}
    this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const ip=f.ip.value.copy(this.vp).invert(),k=this.vol.uniforms,vol=o.dens>0||o.noite>.02;
    if(vol){const S=o.luz.shadow,m=S.map?.depthTexture;k.d.value=dp;k.temS.value=+(!!m&&o.dens>0);if(m)k.sh.value=m;k.sm.value.copy(S.matrix);k.ip.value.copy(ip);k.cp.value.setFromMatrixPosition(cam.matrixWorld);k.sol.value.copy(o.sol);k.csol.value.copy(o.luz.color).multiplyScalar(o.luz.intensity);k.dens.value=o.dens;this.usa.passos=k.passos.value=Math.max(4,Math.round([0,8,12,18][modo]*[1,.75,.5,.5][eco]));k.noite.value=o.noite;o.postes.forEach((p,i)=>k.lp.value[i].copy(p));this.passa(this.vol,this.tV)}
    if(ssr){const e=this.ssr.uniforms;e.a.value=this.t0.texture;e.d.value=dp;e.ip.value.copy(ip);e.vp.value.copy(this.vp);e.cp.value.setFromMatrixPosition(cam.matrixWorld);e.px.value.set(1/this.w,1/this.h);e.nf.value.set(cam.near,cam.far);e.tempo.value=o.tempo;e.passos.value=modo>2?22:14;this.passa(this.ssr,this.tE);f.e.value=this.tE.texture}f.ke.value=+ssr;
    f.kv.value=vol?1:0;f.w.value=this.tV.texture;f.pw.value.set(1/this.tV.width,1/this.tV.height);
    f.va.value.copy(this.tem?this.va:this.vp);this.va.copy(this.vp);this.tem=true;f.d.value=dp;f.nf.value.set(cam.near,cam.far);f.perto.value=o.perto;f.borrao.value=o.borrao;
    f.ka.value=ao?.85:0;f.a.value=this.t0.texture;f.b.value=a.texture;f.toneMappingExposure.value=r.toneMappingExposure;f.raio.value=o.raio;f.sol.value.set(o.sx,o.sy);f.kb.value=o.brilho;this.passa(this.fim,null);this.info=inf}
}

// Palpite para a primeira abertura, pelo que o aparelho conta de si. Depois quem manda é o jogador, e o ajuste automático corrige.
export function palpite(r,celular){try{const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),n=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)),mem=navigator.deviceMemory||4,cpu=navigator.hardwareConcurrency||4;
  return classifica(n,mem,cpu,celular)}catch(e){return'medio'}}
export function classifica(n,mem,cpu,celular){let m;if(/swiftshader|llvmpipe|software/i.test(n))return'baixo';if(mem<=2||cpu<=4&&celular&&mem<4)return'baixo';
  if(m=n.match(/Adreno[^0-9]*(\d{3})/i))return+m[1]>=740?'alto':+m[1]>=610?'medio':'baixo';
  if(m=n.match(/Mali-G(\d+)/i)){const g=+m[1];return g>=710&&!/MC[12]\b/.test(n)?'alto':[31,51,52].includes(g)?'baixo':'medio'}
  if(/Mali-[T4]|PowerVR|Adreno.*[345]\d\d/i.test(n))return'baixo';if(/Xclipse|Immortalis/i.test(n))return'alto';return celular?'medio':/NVIDIA|Radeon|Apple M/i.test(n)?'alto':'medio'}
