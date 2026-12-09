# Builds a 1080x1920 cover: a clean frame + a punchy two-line headline (white line, then a coloured banner line)
# and a small kicker; dark gradient behind the text for legibility.
import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
spec = json.loads(sys.argv[1])
img = Image.open(spec["frame"]).convert("RGB").resize((1080, 1920), Image.LANCZOS)
W, H = img.size
top = spec.get("pos", "top") == "top"
# gradient behind the text
grad = Image.new("L", (1, H))
for y in range(H):
    u = y / H if top else 1 - y / H
    grad.putpixel((0, y), int(200 * max(0, 1 - u / 0.42) ** 1.6))
shade = Image.new("RGB", (W, H), (10, 8, 20))
img = Image.composite(shade, img, grad.resize((W, H)))
def fit(text, maxw, size):
    while True:
        f = ImageFont.truetype(FONT, size)
        if f.getlength(text) <= maxw or size < 40: return f
        size -= 4
def layer_text(text, f, fill, stroke=14, banner=None, rot=0.0, shadow=True):
    tw = int(f.getlength(text)); asc, desc = f.getmetrics(); th = asc + desc
    pad = 34 if banner else 0
    L = Image.new("RGBA", (tw + 2 * stroke + 2 * pad + 40, th + 2 * stroke + 2 * pad + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    if banner:
        d.rounded_rectangle([20, 20 + pad * 0.35, L.width - 20, L.height - 20 - pad * 0.1], radius=26, fill=banner, outline=(0, 0, 0), width=10)
    d.text((20 + stroke + pad, 20 + stroke + pad * 0.6), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0))
    if rot: L = L.rotate(rot, resample=Image.BICUBIC, expand=True)
    if shadow:
        sh = Image.new("RGBA", L.size, (0, 0, 0, 0)); sh.putalpha(L.split()[3].point(lambda a: int(a * 0.55)))
        sh = sh.filter(ImageFilter.GaussianBlur(12))
        return L, sh
    return L, None
y = spec.get("y", 150 if top else 1300)
blocks = []
for i, ln in enumerate(spec["lines"]):
    f = fit(ln["t"], 960 if not ln.get("banner") else 900, ln.get("size", 150))
    blocks.append(layer_text(ln["t"], f, tuple(ln.get("fill", (255, 255, 255))), ln.get("stroke", 14), tuple(ln["banner"]) if ln.get("banner") else None, ln.get("rot", 0)))
for L, sh in blocks:
    x = (W - L.width) // 2
    img.paste(sh, (x + 8, y + 14), sh); img.paste(L, (x, y), L)
    y += L.height - 24
if spec.get("kicker"):
    f = ImageFont.truetype(FONT, spec.get("ksize", 64))
    L, sh = layer_text(spec["kicker"], f, tuple(spec.get("kfill", (255, 216, 74))), 10)
    x = (W - L.width) // 2; img.paste(sh, (x + 6, y + 18), sh); img.paste(L, (x, y + 10), L)
img.save(spec["out"], quality=93)
print(spec["out"])
