"""Intègre des planches d'icônes peintes (générées ou dessinées) : python3 outils/icones/importer.py p1.png p2.png …

Chaque planche est une grille 3 × 3 sur fond transparent ou uni (vert, blanc, n'importe quelle couleur unie).
Les planches sont lues dans l'ordre de PLANCHES : l'icône n est la n-ième en lisant de gauche à droite, ligne par
ligne. Le fond est retiré, chaque icône est détourée, centrée et réduite dans un PNG transparent de 256 × 256.
Option --planche=N pour n'importer qu'une planche (numérotée à partir de 1) : python3 importer.py --planche=2 elements.png
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SORTIE = os.path.join(RACINE, 'assets', 'ui', 'icones')
PLANCHES = [
    ['piece', 'cristal', 'coffre', 'cadeau', 'sac', 'missions', 'invocation', 'heros', 'equipe'],
    ['el-feu', 'el-eau', 'el-foudre', 'el-glace', 'el-lune', 'el-nature', 'el-ombre', 'el-terre', 'el-vent'],
    ['role-gardien', 'role-combattant', 'role-assassin', 'role-archer', 'role-mage', 'role-soigneur', 'role-boss', 'epee', 'etoile'],
    ['aventure', 'donjon', 'raid', 'reglages', 'retour', 'fleche', 'pause', 'menu', 'son'],
]
TAILLE, MARGE = 256, 10


def masque_planche(im):
    """Alpha si la planche est transparente, sinon distance à la couleur du fond (prise sur les bords)."""
    a = np.asarray(im.convert('RGBA'), float)
    if (a[..., 3] < 250).mean() > .05:
        return a[..., 3] / 255, a
    rgb = a[..., :3]
    bord = np.concatenate([rgb[:6].reshape(-1, 3), rgb[-6:].reshape(-1, 3), rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)])
    fond = np.median(bord, 0)
    d = np.linalg.norm(rgb - fond, axis=2)
    seuil = max(28., np.percentile(np.linalg.norm(bord - fond, axis=1), 99) * 1.6)
    alpha = np.clip((d - seuil * .55) / (seuil * .9), 0, 1)
    # Retire la teinte du fond qui bave sur les bords (fond vert, blanc…).
    bordure = (alpha > 0) & (alpha < 1)
    k = alpha[..., None]
    rgb2 = np.where(bordure[..., None], (rgb - fond * (1 - k)) / np.maximum(k, .2), rgb)
    a[..., :3] = np.clip(rgb2, 0, 255); a[..., 3] = alpha * 255
    return alpha, a


def decouper(chemin, noms):
    im = Image.open(chemin)
    alpha, rgba = masque_planche(im)
    plein = ndimage.binary_closing(alpha > .5, iterations=3)
    etiq, n = ndimage.label(plein)
    tailles = ndimage.sum(plein, etiq, range(1, n + 1))
    h, w = alpha.shape
    # Regroupe chaque morceau dans la case de la grille 3 × 3 où tombe son centre (étincelles, houppes détachées).
    cases = {}
    for k, (sl, t) in enumerate(zip(ndimage.find_objects(etiq), tailles), 1):
        if t < h * w * .0004:
            continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        case = int(cy / h * 3) * 3 + int(cx / w * 3)
        cases.setdefault(case, []).append(k)
    sorties = []
    for i, nom in enumerate(noms):
        if i not in cases:
            print('  case vide pour', nom); continue
        m = np.isin(etiq, cases[i])
        m = ndimage.binary_dilation(m, iterations=2)
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        morceau = rgba[y0:y1, x0:x1].copy()
        morceau[..., 3] *= m[y0:y1, x0:x1]
        img = Image.fromarray(morceau.astype(np.uint8), 'RGBA')
        cote = TAILLE - 2 * MARGE
        k = cote / max(img.width, img.height)
        img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
        toile = Image.new('RGBA', (TAILLE, TAILLE), (0, 0, 0, 0))
        toile.alpha_composite(img, ((TAILLE - img.width) // 2, (TAILLE - img.height) // 2))
        toile.save(os.path.join(SORTIE, nom + '.png'), optimize=True)
        sorties.append(nom)
    return sorties


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    depart = next((int(a.split('=')[1]) - 1 for a in sys.argv[1:] if a.startswith('--planche=')), 0)
    for j, chemin in enumerate(args):
        noms = PLANCHES[depart + j]
        faits = decouper(chemin, noms)
        print(os.path.basename(chemin), '→', ', '.join(faits))
