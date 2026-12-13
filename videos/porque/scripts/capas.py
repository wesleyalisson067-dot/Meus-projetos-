# As 7 capas da série em 3D: renderiza as composições Capa* (bonecos do vídeo em poses exageradas, src/videos/covers.tsx)
# e escreve a frase com videos/capas/capa.py -> out/capas/capa_<nome>.jpg
# uso: python3 scripts/capas.py [nome ...]
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CAPA = os.path.join(ROOT, "..", "capas", "capa.py")
YEL, RED, BLUE, GREEN, ORANGE = [255, 216, 74], [226, 69, 60], [63, 111, 181], [56, 170, 96], [255, 140, 50]
DARK = {"fill": [20, 16, 28], "stroke": 0}
COVERS = {
    "comodo": ("CapaComodo", [{"t": "ENTROU NO QUARTO…"}, {"t": "E ESQUECEU?!", "banner": YEL, **DARK, "rot": 2, "size": 160}], "a culpa é da porta"),
    "pe_dorme": ("CapaPeDorme", [{"t": "SEU PÉ DORMIU?"}, {"t": "É O NERVO!", "banner": RED, "rot": -2, "size": 160}], "e depois vem o formigamento"),
    "holofote": ("CapaHolofote", [{"t": "TODO MUNDO VIU?"}, {"t": "QUASE NINGUÉM!", "banner": YEL, **DARK, "rot": 2}], "o efeito holofote"),
    "ouvido": ("CapaOuvido", [{"t": "O OUVIDO TAMPOU?"}, {"t": "ENGOLE QUE ESTALA!", "banner": BLUE, "rot": -2}], "por que dói no avião"),
    "bocejo": ("CapaBocejo", [{"t": "ELE BOCEJOU…"}, {"t": "E VOCÊ TAMBÉM!", "banner": ORANGE, "rot": 2}], "bocejou agora?"),
    "despertador": ("CapaDespertador", [{"t": "ACORDOU ANTES"}, {"t": "DO ALARME?!", "banner": RED, "rot": -2, "size": 160}], "tem um relógio na sua cabeça"),
    "sorvete": ("CapaSorvete", [{"t": "UMA MORDIDA…"}, {"t": "E A TESTA DÓI!", "banner": BLUE, "rot": 2}], "o congelamento do cérebro"),
}
names = sys.argv[1:] or list(COVERS)
out = os.path.join(ROOT, "out", "capas")
os.makedirs(out, exist_ok=True)
subprocess.run(["node", "scripts/capa-stills.mjs", out, ",".join(COVERS[n][0] for n in names), "1.0"], cwd=ROOT, check=True,
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for name in names:
    comp, lines, kicker = COVERS[name]
    spec = {"frame": os.path.join(out, f"{comp}.jpg"), "out": os.path.join(out, f"capa_{name}.jpg"), "pos": "top", "y": 130, "lines": lines, "kicker": kicker}
    subprocess.run(["python3", CAPA, json.dumps(spec)], check=True)
