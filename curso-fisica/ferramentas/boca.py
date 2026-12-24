"""Mede o volume da voz 20 vezes por segundo (0 a 9) para mover a boca do professor.
Uso: python3 ferramentas/boca.py audio/m0-a1 > aulas/m0-a1-boca.js   (requer ffmpeg)"""
import array, pathlib, subprocess, sys
p = pathlib.Path(sys.argv[1]); out = {}
for f in sorted(p.glob('*.mp3')):
    a = array.array('h', subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True, check=True).stdout)
    r = [(sum(x * x for x in a[i:i + 400]) / 400) ** .5 for i in range(0, len(a), 400)]
    ref = sorted(r)[int(len(r) * .95)]
    out[f.stem] = ''.join(str(min(9, int(9 * (v / ref) ** .8))) for v in r)
print("Curso.boca = Curso.boca || {};\nCurso.boca['%s'] = {\n%s\n};" % (p.name, '\n'.join(f"  {k}: '{v}'," for k, v in out.items())))
