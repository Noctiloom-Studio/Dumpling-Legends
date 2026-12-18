"""Icônes en pixel art HD, dans la direction artistique des héros : python3 outils/icones/pixeliser.py

Étapes : les dessins de dessiner.py (traits affinés) sont rendus à 256 px dans Chromium, réduits à une grille
de 64 × 64 pixels, puis traités comme du pixel art peint à la main : silhouette nette, liseré prune d'un pixel,
arêtes éclairées en haut à gauche et ombrées en bas à droite, palette réduite avec tramage ordonné dans les
dégradés. Agrandies ×4 au plus proche voisin, elles sont écrites en PNG dans assets/ui/icones/.
"""
import io, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dessiner import DESSINS, Icone, SORTIE

GRILLE, RENDU, AGRANDI = 64, 256, 4
PRUNE = np.array([29, 16, 38], float)
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], float) + .5) / 16 - .5


def svg_pixel(nom):
    """SVG source aux traits affinés : à 64 px, un contour vectoriel de 3 unités serait trop épais."""
    i = Icone(nom); DESSINS[nom](i)
    s = i.svg()
    # Reflets blancs atténués : en pixel art, la lumière vient des teintes, pas d'un vernis brillant.
    s = re.sub(r'fill="#fff" opacity="([\d.]+)"', lambda m: f'fill="#fff3cf" opacity="{float(m.group(1)) * .45:.2f}"', s)
    return re.sub(r'stroke-width="([\d.]+)"', lambda m: f'stroke-width="{float(m.group(1)) * .62:.2f}"', s)


def rendre_tout():
    from playwright.sync_api import sync_playwright
    images = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(device_scale_factor=1)
        for nom in DESSINS:
            svg = svg_pixel(nom).replace('<svg ', f'<svg width="{RENDU}" height="{RENDU}" ', 1)
            page.set_content(f'<html><body style="margin:0;background:transparent"><div id="i" style="width:{RENDU}px;height:{RENDU}px">{svg}</div></body></html>')
            images[nom] = Image.open(io.BytesIO(page.locator('#i').screenshot(omit_background=True))).convert('RGBA')
        b.close()
    return images


def pixeliser(im, couleurs=18, tramage=.09):
    petit = np.asarray(im.resize((GRILLE, GRILLE), Image.BOX), float) / 255
    a = petit[..., 3]
    rgb = petit[..., :3] / np.maximum(a[..., None], 1e-6)   # couleur non prémultipliée
    m = a > .42
    rgb[~m] = 0
    # Volume : arête éclairée en haut à gauche, ombre propre en bas à droite (à l'intérieur de la silhouette).
    dedans = ndimage.binary_erosion(m)
    haut_g = dedans & ~(np.roll(np.roll(m, 1, 0), 1, 1) & np.roll(m, 1, 0) & np.roll(m, 1, 1))
    bas_d = dedans & ~(np.roll(np.roll(m, -1, 0), -1, 1) & np.roll(m, -1, 0) & np.roll(m, -1, 1))
    rgb[haut_g] = rgb[haut_g] * .72 + np.array([1, .97, .86]) * .28
    rgb[bas_d] = rgb[bas_d] * .78 + PRUNE / 255 * .22
    # Teintes décalées comme sur les héros : ombres vers le prune, lumières vers la crème dorée.
    v = rgb @ np.array([.3, .55, .15])
    ombre = np.clip((.42 - v) / .42, 0, 1)[..., None] * .35
    lumiere = np.clip((v - .7) / .3, 0, 1)[..., None] * .3
    rgb = rgb * (1 - ombre) + np.array([.23, .1, .36]) * ombre
    rgb = rgb * (1 - lumiere) + np.array([1, .93, .74]) * lumiere
    # Palette propre à l'icône, puis tramage ordonné : les dégradés deviennent des aplats tramés.
    pix = rgb[m]
    k = min(couleurs, max(2, len(np.unique((pix * 255).astype(int), axis=0))))
    pal, _ = kmeans2(pix, k, minit='++', seed=7)
    pal = np.clip(pal, 0, 1)
    tr = np.tile(BAYER, (GRILLE // 4, GRILLE // 4))[..., None] * tramage
    _, idx = cKDTree(pal).query((rgb + tr)[m])
    out = np.zeros((GRILLE, GRILLE, 4))
    out[m, :3] = pal[idx]; out[m, 3] = 1
    # Liseré prune d'un pixel tout autour de la silhouette.
    bord = ndimage.binary_dilation(m) & ~m
    out[bord, :3] = PRUNE / 255; out[bord, 3] = 1
    img = Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA')
    return img.resize((GRILLE * AGRANDI, GRILLE * AGRANDI), Image.NEAREST)


if __name__ == '__main__':
    os.makedirs(SORTIE, exist_ok=True)
    for f in os.listdir(SORTIE):
        if f.endswith('.png') or f.endswith('.svg'):
            os.remove(os.path.join(SORTIE, f))
    for nom, im in rendre_tout().items():
        pixeliser(im).save(os.path.join(SORTIE, nom + '.png'), optimize=True)
    print(len(DESSINS), 'icônes en pixel art HD')
