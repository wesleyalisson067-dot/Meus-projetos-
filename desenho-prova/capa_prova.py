from PIL import Image, ImageDraw, ImageFont
W, H = 1080, 1920
# quadro 66 s do próprio vídeo (aluno comemorando a prova "10")
import subprocess
subprocess.run(["ffmpeg","-v","error","-y","-ss","66","-i","prova_short.mp4","-frames:v","1","/tmp/claude-0/capa_t66.png"],check=True)
img = Image.open("/tmp/claude-0/capa_t66.png").convert("RGB").resize((W, H))
d = ImageDraw.Draw(img)
B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def fit(text, size, maxw):
    while True:
        f = ImageFont.truetype(B, size)
        w = d.textbbox((0,0), text, font=f, stroke_width=8)[2]
        if w <= maxw or size <= 30: return f
        size -= 4
def center(text, f, y, color, sw):
    w = d.textbbox((0,0), text, font=f, stroke_width=sw)[2]
    d.text(((W-w)//2, y), text, font=f, fill=color, stroke_width=sw, stroke_fill=(20,10,40))
maxw = W - 100
lines = [("VOLTEI NO TEMPO", (255,255,255)), ("PRA PASSAR EM", (255,255,255)), ("MATEMÁTICA!", (255,214,0))]
f = min((fit(t, 120, maxw) for t,_ in lines), key=lambda x: x.size)
y = 120
for t, c in lines:
    center(t, f, y, c, 8)
    y += f.size + 14
sub = fit("Prova amanhã e nada entra...", 56, maxw)
center("Prova amanhã e nada entra...", sub, y + 20, (255,255,255), 5)
img.save("capa_prova.png")
print("ok", f.size, sub.size)
