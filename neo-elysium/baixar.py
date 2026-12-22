# Baixa os recursos CC0 do Poly Haven para at/
import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor as P
D='/opt/bl/at/'
def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=90).read()
M='jacaranda_tree island_tree_01 island_tree_02 tree_small_02 searsia_lucida pachira_aquatica_01 shrub_01 shrub_02 shrub_03 shrub_04 fern_02 grass_medium_01 flower_gazania periwinkle_plant potted_plant_02 calathea_orbifolia_01'.split()
T='granite_tile concrete_pavers_02 large_floor_tiles_02 clean_asphalt leafy_grass concrete_panels brushed_concrete marble_01 aerial_grass_rock'.split()
C='kloofendal_48d_partly_cloudy_puresky qwantani_late_afternoon_puresky qwantani_sunset_puresky belfast_sunset_puresky kloppenheim_06_puresky qwantani_dusk_2_puresky qwantani_afternoon_puresky evening_road_01_puresky'.split()
def plan(a):
    n,t=a; d=json.loads(g('https://api.polyhaven.com/files/'+n))
    if t=='t': return [(d[m]['2k']['jpg']['url'],f'{D}tex/{n}_{m}.jpg') for m in('Diffuse','nor_gl','Rough') if m in d]
    if t=='c': return [(d['hdri']['4k']['hdr']['url'],f'{D}ceu/{n}.hdr')]
    b=(d['blend'].get('1k') or d['blend']['2k'])['blend']; return [(b['url'],f'{D}m/{n}/{n}.blend')]+[(v['url'],f'{D}m/{n}/{k}') for k,v in (b.get('include') or {}).items()]
def get(j):
    u,p=j
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for _ in range(3):
        try: b=g(u); open(p+'.t','wb').write(b); os.rename(p+'.t',p); return
        except Exception as e: er=str(e)
    return p+er
with P(16) as x:
    J=sum(x.map(plan,[(m,'m') for m in M]+[(t,'t') for t in T]+[(c,'c') for c in C]),[])
    print(len(J),[e for e in x.map(get,J) if e]); print('FIM')
