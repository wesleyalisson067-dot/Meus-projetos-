"""Gera os ícones do app a partir de logo_top.png.  Uso: cd web && python3 gerar_icones.py"""
from PIL import Image, ImageDraw

logo = Image.open('logo_top.png').convert('RGB')
FUNDO = logo.getpixel((2, 2))

def arte(lado, x0, x1):
    """Tela quadrada de `lado` pixels com o recorte das montanhas (x0..x1) e um chão."""
    corte = logo.crop((x0, 0, x1, logo.height))
    w, h = corte.size
    tela = Image.new('RGB', (lado, lado), FUNDO)
    mx, my = (lado - w) // 2, (lado - h) // 2 - 8
    # esmaece as laterais para o recorte não terminar numa borda reta
    mask = Image.new('L', (w, h), 255)
    d = ImageDraw.Draw(mask)
    for i in range(12):
        a = int(255 * i / 12)
        d.line([(i, 0), (i, h)], fill=a)
        d.line([(w - 1 - i, 0), (w - 1 - i, h)], fill=a)
    tela.paste(corte, (mx, my), mask)
    # chão em degraus de pixel, cobrindo a base cortada da arte
    d = ImageDraw.Draw(tela)
    base = my + h
    for x in range(0, lado, 4):
        t = base - 3 - (2 if (x // 4) % 3 == 0 else 0)
        d.rectangle([x, t, x + 3, lado], fill=(22, 44, 38))
        d.rectangle([x, t, x + 3, t + 1], fill=(61, 107, 74))
    return tela

def salvar(img, tam, nome):
    grande = img.resize((img.width * 8, img.height * 8), Image.NEAREST)
    grande.resize((tam, tam), Image.LANCZOS).convert('RGBA').save('icons/' + nome, optimize=True)

normal = arte(160, 50, 210)
salvar(normal, 192, 'icone-192.png')
salvar(normal, 512, 'icone-512.png')
# maskable: o desenho fica dentro do círculo central (80%) que o Android nunca recorta
salvar(arte(200, 56, 204), 512, 'icone-maskable-512.png')
