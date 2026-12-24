import sys,subprocess,numpy as np,cv2
# pisca visivel: residuo alinhado, por tamanho de mancha, + mapa
f,ss,n,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]
b=subprocess.run(['ffmpeg','-v','error','-ss',ss,'-i',f,'-frames:v',str(n),'-pix_fmt','bgr24','-f','rawvideo','-'],capture_output=True).stdout
a=np.frombuffer(b,np.uint8).reshape(-1,720,1280,3)
d=cv2.DISOpticalFlow_create(2);Y,X=np.mgrid[0:720,0:1280].astype(np.float32);g=[cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in a]
R={3:[],8:[],16:[]}
for i in range(1,len(a)-1):
    w=[]
    for j in (i-1,i+1):
        F=d.calc(g[i],g[j],None);w.append(cv2.remap(a[j],X+F[...,0],Y+F[...,1],1,borderMode=1).astype(np.float32))
    e=a[i].astype(np.float32)-(w[0]+w[1])/2
    for s in R:R[s].append(np.abs(cv2.GaussianBlur(e,(0,0),s)).mean(-1))
for s in R:
    r=np.array(R[s]);print(f,'sigma',s,'geral',r.mean().round(3),'frutas',r[:,300:620,300:1100].mean().round(3),'p99',np.percentile(r,99).round(2),'por quadro',r.mean((1,2)).round(2)[:12])
m=np.array(R[3]).mean(0);cv2.imwrite(out,np.vstack([a[len(a)//2],cv2.applyColorMap(np.uint8(np.clip(m*50,0,255)),2)]))
