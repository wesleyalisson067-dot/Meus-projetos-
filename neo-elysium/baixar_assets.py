import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor as T
D='/tmp/claude-0/s/606887859580/scratchpad/ph/a/'
def get(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    return subprocess.run(['curl','-sf','-m','200','-A','asset-fetch/1.0',u,'-o',p]).returncode
def files(a):
    return json.loads(subprocess.run(['curl','-s','-m','60','-A','asset-fetch/1.0','https://api.polyhaven.com/files/'+a],capture_output=True).stdout)
def model(a):
    f=files(a);r=f.get('gltf',{});r=r.get('1k') or r.get('2k');g=r['gltf'];e=get(g['url'],D+a+'/'+os.path.basename(g['url']));t=g['size']
    for k,v in g['include'].items():
        assert '..' not in k;e|=get(v['url'],D+a+'/'+k);t+=v['size']
    return a,e,t//10**6
def tex(a):
    f=files(a);e=0
    for k in f:
        if k in('Diffuse','nor_gl','Rough'):e|=get(f[k]['2k']['jpg']['url'],D+a+f'/{k}.jpg')
    return a,e,[k for k in f][:9]
M='street_lamp_02 modular_street_seating planter_box_01 planter_box_02 metal_trash_can fire_hydrant CoffeeCart_01 outdoor_table_chair_set_01 cardboard_box_01 plastic_crate_01 potted_plant_01 pachira_aquatica_01 WetFloorSign_01 hand_truck water_manhole_cover utility_box_01 plastic_broom trashbag shrub_02 fern_02 security_camera_01 tree_small_02 jacaranda_tree island_tree_02 croissant wine_bottles_01 food_apple_01 lemon food_pomegranate_01 bar_chair_round_01 modern_ceiling_lamp_01 ceramic_vase_01'.split()
X='clean_asphalt asphalt_02 granite_tile large_grey_tiles concrete_pavers_02 marble_01 brushed_concrete'.split()
with T(6) as p:
    for r in list(p.map(model,M))+list(p.map(tex,X)):print(*r)
