"""Refaz só os clipes feitos por poses (sem precisar das capturas) e remenda assets/anim/anim.bin.gz.  uso: python anim_remendar.py [saida_pasta]
Roda anim_gerar.py comando por comando: o que depende de captura falha e o clipe antigo fica como está."""
import ast,gzip,json,os,sys,io,contextlib
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI);from anim_base import *
SAI=sys.argv[1] if len(sys.argv)>1 else RAIZ+'/assets/anim';novo=Banco()
g={'__file__':AQUI+'/anim_gerar.py','__name__':'remendo'};sys.argv=['x','/nao_existe']
with contextlib.redirect_stdout(io.StringIO()):
    for n in ast.parse(open(AQUI+'/anim_gerar.py').read()).body:
        src=ast.unparse(n)
        if src.startswith('B.gravar'):continue
        if isinstance(n,ast.For) and 'exec(' in src:
            for f in sorted(x for x in os.listdir(AQUI) if x.startswith('anim_poses_') and x.endswith('.py')):
                for m in ast.parse(open(AQUI+'/'+f).read()).body:
                    try:exec(compile(ast.Module([m],[]),f,'exec'),g)
                    except Exception:pass
            continue
        try:exec(compile(ast.Module([n],[]),'anim_gerar','exec'),g)
        except Exception:pass
        if 'B' in g and g['B'] is not novo and 'Banco' in src:g['B']=novo
b=gzip.decompress(open(RAIZ+'/assets/anim/anim.bin.gz','rb').read());nj=int.from_bytes(b[:4],'little');h=json.loads(b[4:4+nj]);dados=b[4+nj+(-nj)%4:]
saida=Banco();trocados=[]
for nome,c in h['clipes'].items():
    if nome in novo.c:
        c2=dict(novo.c[nome]);o=c2['o'];tam=2*c2['n']*(len(c2['t'])*3+3+(3 if c2.get('r') else 0));bloco=bytes(novo.b[o:o+tam]);trocados.append(nome)
    else:
        c2=dict(c);o=c2['o'];tam=2*c2['n']*(len(c2['t'])*3+3+(3 if c2.get('r') else 0));bloco=dados[o:o+tam]
    c2['o']=len(saida.b);saida.b+=bloco;h['clipes'][nome]=c2
j=json.dumps(h,separators=(',',':')).encode();os.makedirs(SAI,exist_ok=True)
open(SAI+'/anim.bin.gz','wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+bytes((-len(j))%4)+bytes(saida.b),9,mtime=0))
print(len(trocados),'clipes refeitos de',len(h['clipes']));print(' '.join(trocados))
