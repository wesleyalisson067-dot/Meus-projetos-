# Créditos: corpo, rosto, pele, olhos e cabelo

| Recurso | Autor | Origem | Licença | Usado em |
|---|---|---|---|---|
| Malha base, alvos de forma, esqueleto e expressões | Equipe MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier e colaboradores) | github.com/makehumancommunity/makehuman | CC0 1.0 (recursos do MakeHuman) | `assets/corpo/*.bin.gz` |
| Peles de sistema (jovem, meia-idade, idosa; várias origens) | Equipe MakeHuman | makehumancommunity.org, pacotes "system skins" | CC0 1.0 | `assets/corpo/pele/*` (cabelo pintado apagado, poros, rugas e máscaras refeitos por nós) |
| Olho cinza de base | Equipe MakeHuman | idem | CC0 1.0 | `assets/corpo/olho/olho.webp` |
| Malhas de sobrancelha 001, 002, 003, 004, 005, 008, 010 e 012, malha de cílios 01 e textura de cílios 02 | Equipe MakeHuman | idem | CC0 1.0 | `assets/pecas/rosto/sobr_*`, `cilios`, `assets/pecas/cabelo/fios.webp` |
| Dentes e língua | Equipe MakeHuman | idem | CC0 1.0 | `assets/pecas/rosto/{dentes,lingua}` |

Feitos para o Feralume, sem material de terceiros: 22 penteados e 8 barbas (`ferramentas/gente_cabelo.py`), textura de fios, riscos das
sobrancelhas, cicatrizes, pinturas, tatuagens e sardas (`ferramentas/gente_marcas.py`), 24 rostos (`js/gente/aparencia_rostos.js`) e os
sombreadores de pele, olho e cabelo. O brilho do cabelo segue a ideia publicada por Kajiya e Kay (1989) e a versão de dois lóbulos de
Scheuermann (2004), com código próprio.
