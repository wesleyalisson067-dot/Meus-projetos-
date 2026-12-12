# The 7 covers of the "Aquilo que todo mundo já viveu" series: renders a clean frame of each video (no captions,
# labels or icons) and writes the headline with videos/capas/capa.py -> out/capas/capa_<name>.jpg
# usage: python3 scripts/capas.py [name ...]
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CAPA = os.path.join(ROOT, "..", "capas", "capa.py")
YEL, RED, BLUE, GREEN, ORANGE = [255, 216, 74], [226, 69, 60], [63, 111, 181], [56, 170, 96], [255, 140, 50]
COVERS = {
    "comodo": ("Comodo", 240, [{"t": "VOCÊ ENTRA NO QUARTO…"}, {"t": "E ESQUECE O QUE IA FAZER!", "banner": YEL, "fill": [20, 16, 28], "stroke": 0, "rot": 2}], "a culpa é da porta"),
    "pe_dorme": ("PeDorme", 888, [{"t": "POR QUE O PÉ"}, {"t": "DORME?", "banner": RED, "rot": -2, "size": 170}], "e depois formiga"),
    "holofote": ("Holofote", 636, [{"t": "TODO MUNDO VIU?"}, {"t": "NINGUÉM VIU!", "banner": YEL, "fill": [20, 16, 28], "stroke": 0, "rot": 2}], "o efeito holofote"),
    "ouvido": ("Ouvido", 198, [{"t": "POR QUE O OUVIDO"}, {"t": "TAMPA NO AVIÃO?", "banner": BLUE, "rot": -2}], "e estala depois"),
    "bocejo": ("Bocejo", 222, [{"t": "ELE BOCEJOU…"}, {"t": "E VOCÊ TAMBÉM!", "banner": ORANGE, "rot": 2}], "bocejou agora?"),
    "despertador": ("Despertador", 186, [{"t": "ACORDOU 5 MINUTOS"}, {"t": "ANTES DO ALARME?", "banner": RED, "rot": -2}], "tem um relógio na sua cabeça"),
    "sorvete": ("Sorvete", 234, [{"t": "UMA MORDIDA…"}, {"t": "E A TESTA DÓI!", "banner": BLUE, "rot": 2}], "o congelamento do cérebro"),
}

# covers whose subject (and its "?") sits high in the frame: the headline goes at the bottom
BOTTOM = {"comodo": "bottom"}
os.makedirs(os.path.join(ROOT, "out", "capas"), exist_ok=True)
for name in sys.argv[1:] or COVERS:
    comp, fr, lines, kicker = COVERS[name]
    pre = os.path.join(ROOT, "out", "capas", f"frame_{name}_")
    env = dict(os.environ, COMP=comp, PROPS=json.dumps({"audio": False, "clean": True, "nodof": True}))
    subprocess.run(["node", "scripts/bridge-stills.mjs", pre, str(fr), "1.0"], cwd=ROOT, env=env, check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    spec = {"frame": f"{pre}{fr}.jpg", "out": os.path.join(ROOT, "out", "capas", f"capa_{name}.jpg"), "pos": BOTTOM.get(name, "top"), "y": 1290 if name in BOTTOM else 130,
            "lines": lines, "kicker": kicker}
    subprocess.run(["python3", CAPA, json.dumps(spec)], check=True)
