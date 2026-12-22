# Baixa os modelos, texturas e céus gratuitos (Poly Haven, CC0) para ativos/.   python baixar.py
import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor as P
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ativos')+'/'
def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=120).read()
M='jacaranda_tree quiver_tree_01 quiver_tree_02 island_tree_01 island_tree_02 tree_small_02 searsia_lucida pachira_aquatica_01 fern_02 grass_medium_01 grass_medium_02 grass_bermuda_01 shrub_01 shrub_02 shrub_03 shrub_04 weed_plant_02 nettle_plant celandine_01 flower_gazania flower_ursinia flower_heliophila flower_empodium dandelion_01 periwinkle_plant moss_01 anthurium_botany_01 calathea_orbifolia_01 boulder_01 namaqualand_boulder_02 namaqualand_boulder_03 namaqualand_boulder_05 namaqualand_boulder_06 namaqualand_cliff_02 rock_moss_set_01 rock_moss_set_02 coast_rocks_01 coast_rocks_05 coastal_cliff_01 coastal_cliff_04 mountainside root_cluster_01 dead_tree_trunk_02 tree_stump_01 rock_07 rock_09 rock_face_01'.split()
T='aerial_rocks_02 aerial_grass_rock rocky_terrain_02 forrest_ground_01 brown_mud_leaves_01 coast_sand_rocks_02 cliff_side dark_rock_02 volcanic_rock_tiles rock_face_03 aerial_beach_01 leafy_grass red_laterite_soil_stones burned_ground_01 mossy_rock gravel_ground_01 rock_boulder_dry'.split()
J=[]
def plan(a):
    n,tex=a
    try: d=json.loads(g('https://api.polyhaven.com/files/'+n))
    except Exception as e: return [(None,n+' '+str(e))]
    if tex:
        r=[]
        for m in('Diffuse','nor_gl','Rough','Displacement'):
            if m in d: r.append((d[m]['2k']['jpg']['url'],f'{D}tex/{n}_{m}.jpg'))
        return r
    b=d['blend'].get('2k') or d['blend']['1k']; b=b['blend']; r=[(b['url'],f'{D}{n}/{n}.blend')]
    for k,v in (b.get('include') or {}).items(): r.append((v['url'],f'{D}{n}/{k}'))
    return r
def get(j):
    u,p=j
    if not u: return p
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for _ in range(3):
        try: b=g(u); open(p+'.t','wb').write(b); os.rename(p+'.t',p); return
        except Exception as e: er=str(e)
    return p+er
with P(12) as x:
    for r in x.map(plan,[(m,0) for m in M]+[(t,1) for t in T]): J+=r
    print(len(J),[e for e in x.map(get,J) if e])
os.makedirs(D+'ceu',exist_ok=True)
L='kloofendal_48d_partly_cloudy_puresky qwantani_late_afternoon_puresky qwantani_afternoon_puresky kloppenheim_06_puresky belfast_sunset_puresky evening_road_01_puresky qwantani_sunset_puresky industrial_sunset_puresky kloofendal_43d_clear_puresky wasteland_clouds_puresky autumn_field_puresky qwantani_night_puresky qwantani_dusk_2_puresky kloppenheim_02_puresky kloofendal_misty_morning_puresky table_mountain_2_puresky drakensberg_solitary_mountain_puresky mpumalanga_veld_puresky'.split()
def f(n):
    p=f'{D}ceu/{n}.hdr'
    if os.path.exists(p): return
    d=json.loads(g('https://api.polyhaven.com/files/'+n))['hdri']; k='8k' if '8k' in d else '4k'; b=g(d[k]['hdr']['url']); open(p,'wb').write(b)
print(len(list(P(4).map(f,L))),'ceus')
