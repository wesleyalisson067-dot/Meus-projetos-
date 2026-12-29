// Base gráfica: fotos de materiais, reflexo do céu, névoa com profundidade, níveis e pós-processamento.
import * as T from 'three';
import MED from './tex/cores.json';import FOLHAS from './tex/folhas.webp';
export const NIVEIS=['baixo','medio','alto','ultra'];
export const CFG=[{aneis:7,dpr:1.25,sombra:0,pos:0,tex:256},{aneis:9,dpr:1.5,sombra:1024,area:58,pos:0,tex:512},{aneis:12,dpr:1.75,sombra:2048,area:85,pos:1,tex:512},{aneis:15,dpr:2,sombra:4096,area:110,pos:2,tex:1024}];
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
float gOcl=1.;
`;
C.common+=CEU;
troca('fog_pars_vertex','varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogP;');
troca('fog_vertex','vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;vFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;');
troca('fog_pars_fragment','varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogP;');
C.fog_fragment='';C.opaque_fragment+=`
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
export const FOTO={uTC:{value:vazio(i=>[...MED[i].map(s1),255],true)},uTN:{value:vazio(()=>[128,128,215,255])},uMed:{value:MED.map(c=>new T.Vector3(...c))}};
export const TEXG=`uniform sampler2DArray uTC,uTN;uniform vec3 uMed[16];
vec3 foto(float l,vec2 p){vec3 c=texture(uTC,vec3(p,l)).rgb;
#if NIVEL>0
 c*=mix(vec3(1.),texture(uTC,vec3(p*.137+.31,l)).rgb/uMed[int(l)],.55);
#endif
 return c;}
vec3 relevo(float l,vec2 p){vec3 t=texture(uTN,vec3(p,l)).rgb;return vec3(t.xy*2.-1.,t.z);}`;
let temTex=0;
async function decodifica(b64,s,destino,k){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
  const c=document.createElement('canvas');c.width=4*s;c.height=s;const g=c.getContext('2d',{willReadFrequently:true});let im;
  try{im=await createImageBitmap(new Blob([u],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src='data:image/webp;base64,'+b64})}
  g.imageSmoothingQuality='high';g.drawImage(im,0,0,4*s,s);im.close?.();
  for(let e=0;e<4;e++)destino.set(g.getImageData(e*s,0,s,s).data,(k*4+e)*s*s*4);await new Promise(r=>setTimeout(r))}
// Carrega aos poucos, para a abertura não travar. Trocar de nível recarrega no tamanho certo.
let pronta=0;export const fotosProntas=()=>pronta===temTex&&temTex>0;
export async function carregaFotos(nivel,aniso){const s=CFG[nivel].tex,chave=s*10+(nivel?1:0);if(temTex===chave)return;const id=temTex=chave,el=document.getElementById('fotos');if(!el)return;
  try{const J=JSON.parse(el.textContent);for(const[k,u,srgb]of[['c','uTC',true],['n','uTN',false]]){if(k==='n'&&!nivel)continue;const d=new Uint8Array(N*s*s*4);for(let i=0;i<4;i++){await decodifica(J[k][i],s,d,i);if(temTex!==id)return}
    const t=new T.DataArrayTexture(d,s,s,N);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(aniso,nivel>2?8:nivel>1?4:nivel?2:1);t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};const v=FOTO[u].value;FOTO[u].value=t;v.dispose()}pronta=chave
  }catch(e){temTex=0;console.warn('fotos',e)}}
export const folhas=(()=>{const t=new T.TextureLoader().load(FOLHAS);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t})();
/* ---------- materiais ---------- */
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
 vec3 t=relevo(l,p),Tu=cima?vec3(1.,0.,0.):lx?vec3(0.,0.,1.):vec3(1.,0.,0.),Bu=cima?vec3(0.,0.,-1.):vec3(0.,1.,0.);if(l==14.&&!cima){vec3 q=Tu;Tu=Bu;Bu=q;}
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
    this.ao=f(`varying vec2 v;uniform sampler2D d;uniform vec2 px,pj;uniform float n,f;float z(vec2 p){float q=texture2D(d,p).r;return n*f/(f-q*(f-n));}
     vec3 P(vec2 p){float q=z(p);return vec3((p*2.-1.)*pj*q,-q);}
     void main(){vec3 c=P(v);if(-c.z>140.){gl_FragColor=vec4(1.);return;}vec3 r=P(v+vec2(px.x,0.)),l=P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y));vec3 dx=abs(r.z-c.z)<abs(c.z-l.z)?r-c:c-l,dy=abs(t.z-c.z)<abs(c.z-b.z)?t-c:c-b,N=normalize(cross(dx,dy));
      float R=mix(.9,2.6,clamp(-c.z/60.,0.,1.)),a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;for(int i=0;i<10;i++){float q=(float(i)+.5)/10.,w=a+float(i)*2.4;vec2 s=v+vec2(cos(w),sin(w))*q*R/(-c.z)/pj*.5;vec3 k=P(s)-c;float D=length(k);o+=max(dot(k,N)/max(D,.001)-.12,0.)*smoothstep(R*2.,R*.4,D);}
      gl_FragColor=vec4(clamp(1.-o/10.*1.9,0.,1.),0.,0.,1.);}`,{d:{value:null},px:{value:new T.Vector2()},pj:{value:new T.Vector2()},n:{value:.08},f:{value:900}});
    this.fim=f(`varying vec2 v;uniform sampler2D a,b,o;uniform vec2 px,sol;uniform float kb,ka,vel,raio,cinza;
     #include <tonemapping_pars_fragment>
     void main(){vec3 c=texture2D(a,v).rgb;
     if(vel>.01){vec2 e=(v-.5)*vel*smoothstep(.22,.7,length(v-.5))*.05;for(int i=1;i<6;i++)c+=texture2D(a,v-e*float(i)).rgb;c/=6.;}
     if(ka>0.){vec2 q=px*1.5;float w=(texture2D(o,v+q).r+texture2D(o,v-q).r+texture2D(o,v+vec2(q.x,-q.y)).r+texture2D(o,v+vec2(-q.x,q.y)).r)*.25;c*=mix(1.,w,ka);}
     vec3 g=texture2D(b,v).rgb;c+=g*kb;
     if(raio>.01){vec2 e=(sol-v)/14.;vec3 h=vec3(0.);vec2 p=v;for(int i=0;i<12;i++){p+=e;h+=texture2D(b,p).rgb*(1.-float(i)/13.);}c+=h/12.*raio*.5;}
     c*=1.-.32*smoothstep(.35,.95,length((v-.5)*vec2(1.1,1.)));
     c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);
     c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b:{value:null},o:{value:null},px:{value:new T.Vector2()},sol:{value:new T.Vector2()},kb:{value:.5},ka:{value:0},vel:{value:0},raio:{value:0},toneMappingExposure:{value:1}})}
  ok(){const e=this.r.extensions;return e.has('EXT_color_buffer_float')||e.has('EXT_color_buffer_half_float')}
  solta(){for(const t of[this.t0,this.tA,...(this.B||[]),...(this.K||[])])t?.dispose();this.w=0}
  tamanho(modo){const s=this.r.getDrawingBufferSize(new T.Vector2());if(this.modo===modo&&this.w===s.x&&this.h===s.y)return;this.solta();this.modo=modo;this.w=s.x;this.h=s.y;const o={type:T.HalfFloatType,depthBuffer:false};
    this.t0=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:modo>1?4:2});if(modo>1){this.t0.depthTexture=new T.DepthTexture(s.x,s.y,T.UnsignedIntType);this.tA=new T.WebGLRenderTarget(s.x>>1,s.y>>1,{depthBuffer:false})}else this.tA=null;
    this.B=[];this.K=[];let w=s.x,h=s.y;for(let i=0;i<5;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);this.B.push(new T.WebGLRenderTarget(w,h,o));if(i<4)this.K.push(new T.WebGLRenderTarget(w,h,o))}}
  passa(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.cena,this.cam)}
  desenha(cena,cam,modo,o){const r=this.r;this.tamanho(modo);r.setRenderTarget(this.t0);r.render(cena,cam);const inf={...r.info.render};
    let a=this.t0;const d=this.desce.uniforms;for(let i=0;i<5;i++){d.a.value=a.texture;d.px.value.set(.5/this.B[i].width,.5/this.B[i].height);d.lim.value=i?0:1.05;this.passa(this.desce,this.B[i]);a=this.B[i]}
    const u=this.sobe.uniforms;for(let i=3;i>=0;i--){u.a.value=a.texture;u.b.value=this.B[i].texture;u.px.value.set(1/a.width,1/a.height);this.passa(this.sobe,this.K[i]);a=this.K[i]}
    const f=this.fim.uniforms;if(modo>1){const k=this.ao.uniforms;k.d.value=this.t0.depthTexture;k.px.value.set(1/this.w,1/this.h);const t=Math.tan(cam.fov*Math.PI/360);k.pj.value.set(t*cam.aspect,t);k.n.value=cam.near;k.f.value=cam.far;this.passa(this.ao,this.tA);f.o.value=this.tA.texture;f.px.value.set(1/this.tA.width,1/this.tA.height)}
    f.ka.value=modo>1?.85:0;f.a.value=this.t0.texture;f.b.value=a.texture;f.toneMappingExposure.value=r.toneMappingExposure;f.vel.value=modo>1?o.vel:0;f.raio.value=modo>1?o.raio:0;f.sol.value.set(o.sx,o.sy);f.kb.value=o.brilho;this.passa(this.fim,null);this.info=inf}
}
