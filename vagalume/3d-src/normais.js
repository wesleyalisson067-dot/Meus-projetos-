// Mapas de normais feitos na abertura do jogo, que repetem sem emenda: 0 ondas, 1 tecido com pregas, 2 poros e riscos. O canal B guarda a altura.
import * as T from 'three';
export function gera(n=256){const N=3,d=new Uint8Array(n*n*4*N),h=new Float32Array(n*n),TAU=Math.PI*2;let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const ruido=(p,t=p)=>{const g=Float32Array.from({length:p*t},r);return(x,y)=>{x*=p;y*=t;const i=Math.floor(x),j=Math.floor(y),f=x-i,k=y-j,u=f*f*(3-2*f),v=k*k*(3-2*k),a=(i%p+p)%p,b=(a+1)%p,c=((j%t+t)%t)*p,e=((j+1)%t+t)%t*p;return(g[a+c]*(1-u)+g[b+c]*u)*(1-v)+(g[a+e]*(1-u)+g[b+e]*u)*v}};
  const on=Array.from({length:22},(_,i)=>{const k=2+Math.floor(i*.7),a=r()*TAU;return[Math.round(Math.cos(a)*k)||1,Math.round(Math.sin(a)*k),r()*TAU,1/(1+k*.55)]}),n4=ruido(4),d1=ruido(9,3),d2=ruido(21,6),n8=ruido(8),n16=ruido(16),n40=ruido(40),n90=ruido(90);
  const F=[[(x,y)=>{let q=0;for(const[a,b,f,p]of on)q+=p*(1-Math.abs(Math.sin((a*x+b*y)*Math.PI+f))*1.6);return q*.16},9],
   [(x,y)=>{const d=n4(x,y)*.14;return d1(x+d,y)*.62+d2(x-d,y)*.34+(Math.sin(x*TAU*64)*Math.sin(y*TAU*64))*.045+n40(x,y)*.05},6],
   [(x,y)=>n16(x,y)*.3+n40(x,y)*.42+n90(x,y)*.38-Math.pow(1-Math.min(1,Math.abs(n8(x,y)-.5)*18),2)*.35,3.2]];
  F.forEach(([f,k],l)=>{let a=9,b=-9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=h[j*n+i]=f(i/n,j/n);a=Math.min(a,v);b=Math.max(b,v)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(l*n*n+j*n+i)*4,x=(h[j*n+(i+n-1)%n]-h[j*n+(i+1)%n])*k,y=(h[((j+n-1)%n)*n+i]-h[((j+1)%n)*n+i])*k,m=1/Math.hypot(x,y,1);d[o]=(x*m*.5+.5)*255;d[o+1]=(y*m*.5+.5)*255;d[o+2]=(h[j*n+i]-a)/(b-a)*255;d[o+3]=255}});
  const t=new T.DataArrayTexture(d,n,n,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
