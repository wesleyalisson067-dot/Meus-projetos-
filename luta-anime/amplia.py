import cv2,numpy as np,glob,os
# ampliador de traco: lanczos + filtro de choque (aperta as bordas sem serrilhar)
def amplia(a,f=3):
    a=a.astype(np.float32); al=a[...,3:]/255; p=np.concatenate([a[...,:3]*al,a[...,3:]],2)
    # cor sangrada para fora da borda
    b=cv2.resize(p,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC)
    b=cv2.bilateralFilter(b[...,:3].clip(0,255),0,9,f*.8),b[...,3]
    c=np.dstack([b[0],b[1]])
    for _ in range(5):
        g=cv2.GaussianBlur(c,(0,0),f*.4); L=cv2.cvtColor(g[...,:3],cv2.COLOR_BGR2GRAY)+g[...,3]*.3
        gx=cv2.Sobel(L,5,1,0)/8; gy=cv2.Sobel(L,5,0,1)/8
        gxx=cv2.Sobel(L,5,2,0)/4; gyy=cv2.Sobel(L,5,0,2)/4; gxy=cv2.Sobel(L,5,1,1)/4
        nn=(gx*gx*gxx+2*gx*gy*gxy+gy*gy*gyy)/(gx*gx+gy*gy+1e-3)
        s=np.clip(nn*1.2,-1,1)[...,None]
        k=np.ones((3,3),np.uint8); c=c+.22*(np.maximum(-s,0)*(cv2.dilate(c,k)-c)+np.maximum(s,0)*(cv2.erode(c,k)-c))
    c=cv2.GaussianBlur(c,(0,0),.6); A=np.clip((c[...,3]-128)*1.6+128,0,255); 
    rgb=c[...,:3]/np.maximum(c[...,3:]/255,.05)
    return np.dstack([rgb.clip(0,255),A]).astype(np.uint8)
if __name__=='__main__':
    os.makedirs('hd',exist_ok=True)
    from concurrent.futures import ProcessPoolExecutor as P
    global um
    def um(f): cv2.imwrite('hd/'+os.path.basename(f),amplia(cv2.imread(f,-1)))
    cv2.setNumThreads(1); 
    import multiprocessing as mp
    with mp.get_context('fork').Pool(4) as p: p.map(um,sorted(glob.glob('rec/h[12]_*.png')))
