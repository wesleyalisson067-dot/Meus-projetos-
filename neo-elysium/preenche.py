# completa os quadros impares que faltam a partir dos pares vizinhos (movimento por fluxo)
import sys,os
SP='/tmp/claude-0/s/606887859580/scratchpad/';d,p,n,k,K=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
sys.argv=['x',f'{SP}pares/{p}_',str(n//2),'/tmp/nao_existe.mp4'];sys.path.insert(0,'.')
import suave60 as s,numpy as np,cv2
def limpo(i):s.lim[i]=s.rd(i);return s.lim[i]
s.limpo=limpo;s.rd(0);falta=[i for i in range(n) if not os.path.exists(f'{SP}{d}/{p}_{i:04d}.png')]
for i in np.array_split(falta,K)[k]:
    j=int(i)//2;o=s.meio(j,.5) if j+1<n//2 else s.rd(j)
    cv2.imwrite(f'{SP}cheio/{p}_{i:04d}.png',(np.clip(o,0,1)*255+.5).astype(np.uint8))
    for D in(s.im,s.lim,s.fl):
        for z in [z for z in D if (z if isinstance(z,int) else min(z[:2]))<j]:del D[z]
print('ok',p,k)
