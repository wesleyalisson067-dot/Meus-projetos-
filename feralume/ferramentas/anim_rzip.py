"""lê arquivos soltos de um zip remoto por HTTP range. uso: rzip.py <url> lista | rzip.py <url> pega <saida> nome..."""
import sys,struct,zlib,subprocess,os,re
U=sys.argv[1]
def rg(a,b):
    for _ in range(6):
        r=subprocess.run(['curl','-sL','--max-time','240','-r',f'{a}-{b}',U],capture_output=True)
        if len(r.stdout)==b-a+1: return r.stdout
        import time; time.sleep(4)
    raise SystemExit('falhou %d'%len(r.stdout))
SZ=int(re.search(rb'(?i)content-range: bytes \d+-\d+/(\d+)',subprocess.run(['curl','-sL','-r','0-0','-D','-','-o','/dev/null',U],capture_output=True).stdout).group(1))
t=rg(SZ-65600,SZ-1); i=t.rfind(b'PK\5\6'); n,cs,co=struct.unpack('<HII',t[i+10:i+20]); cd=rg(co,co+cs-1); F={}; p=0
for _ in range(n):
    (m,cz,uz,nl,el,cl)=struct.unpack('<10xH8xII3H',cd[p:p+34]); o=struct.unpack('<I',cd[p+42:p+46])[0]; F[cd[p+46:p+46+nl].decode()]=(m,cz,uz,o); p+=46+nl+el+cl
if sys.argv[2]=='lista':
    for k,v in F.items(): print(k,v[1],v[2])
else:
    for q in sys.argv[4:]:
        k=[x for x in F if x.endswith('/'+q) and '__MACOSX' not in x][0]; m,cz,uz,o=F[k]; f=sys.argv[3]+'/'+q
        if os.path.exists(f): continue
        h=rg(o,o+29); a,b=struct.unpack('<HH',h[26:30]); d=rg(o+30+a+b,o+30+a+b+cz-1); open(f,'wb').write(zlib.decompress(d,-15) if m==8 else d); print(q,uz)
