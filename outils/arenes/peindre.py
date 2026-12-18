"""Boîte à outils de peinture pixel art HD pour les arènes de combat.

Tout est calculé (aucune image extérieure, aucun service payant) : formes éclairées par des normales,
rampes de couleurs à décalage de teinte, tramage ordonné, liseré sombre comme sur les héros.
Les coordonnées sont en « pixels d'art » ; le jeu les met à l'échelle de l'écran.
"""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

BAYER4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], float) + .5) / 16 - .5
LISERE = np.array([29, 16, 38], float) / 255


def hexa(c):
    c = c.lstrip('#')
    return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], float) / 255


def rampe(*couleurs):
    return np.stack([hexa(c) for c in couleurs])


def bayer(h, w, decalage=(0, 0)):
    y0, x0 = decalage
    return np.tile(BAYER4, (h // 4 + 2, w // 4 + 2))[y0 % 4:y0 % 4 + h, x0 % 4:x0 % 4 + w]


def hachage(*a):
    """Bruit blanc déterministe à partir d'entiers (tableaux numpy acceptés)."""
    x = np.zeros(np.broadcast(*a).shape, np.uint64) + np.uint64(0x9E3779B97F4A7C15)
    for i, v in enumerate(a):
        v = np.asarray(v).astype(np.int64).astype(np.uint64)
        x ^= (v + np.uint64(0x632BE59BD9B4E019) * np.uint64(i + 1))
        x = (x ^ (x >> np.uint64(30))) * np.uint64(0xBF58476D1CE4E5B9)
        x = (x ^ (x >> np.uint64(27))) * np.uint64(0x94D049BB133111EB)
        x ^= x >> np.uint64(31)
    return (x >> np.uint64(11)).astype(np.float64) / float(1 << 53)


def bruit_valeur(x, y, graine=0):
    xi, yi = np.floor(x), np.floor(y)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = hachage(xi, yi, graine); b = hachage(xi + 1, yi, graine)
    c = hachage(xi, yi + 1, graine); d = hachage(xi + 1, yi + 1, graine)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def fbm(x, y, octaves=4, graine=0, persistance=.5):
    t, amp, tot = 0, 1, 0
    for o in range(octaves):
        t = t + amp * bruit_valeur(x, y, graine + o * 17)
        tot += amp; amp *= persistance; x = x * 2.03 + 5.1; y = y * 2.03 + 1.7
    return t / tot


def lisser(t, a=0., b=1.):
    t = np.clip((t - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def normales(h, force=1.):
    gy, gx = np.gradient(h)
    n = np.dstack([-gx * force, -gy * force, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def eclairage(n, lumiere=(-.35, -.7, .62)):
    l = np.array(lumiere, float); l /= np.linalg.norm(l)
    return np.clip((n * l).sum(2), 0, 1)


def par_rampe(valeur, r, tramage=None, force=1.):
    """Valeur 0..1 → couleur de la rampe, avec tramage ordonné entre deux teintes voisines."""
    k = len(r) - 1
    v = np.clip(valeur, 0, 1) * k
    if tramage is not None:
        v = v + tramage * force
    i = np.clip(np.rint(v), 0, k).astype(int)
    return r[i]


class Calque:
    """Image RGBA en flottants, composition « par-dessus »."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.rgb = np.zeros((h, w, 3)); self.a = np.zeros((h, w))

    def poser(self, rgb, masque, x0=0, y0=0):
        """Pose une couleur (h,w,3 ou 3) sous un masque (h,w) 0..1 à la position x0,y0."""
        mh, mw = masque.shape
        xa, ya = max(0, x0), max(0, y0)
        xb, yb = min(self.w, x0 + mw), min(self.h, y0 + mh)
        if xa >= xb or ya >= yb:
            return
        m = masque[ya - y0:yb - y0, xa - x0:xb - x0][..., None]
        c = rgb if np.ndim(rgb) == 1 else rgb[ya - y0:yb - y0, xa - x0:xb - x0]
        zone = self.rgb[ya:yb, xa:xb]
        self.rgb[ya:yb, xa:xb] = zone * (1 - m) + c * m
        self.a[ya:yb, xa:xb] = self.a[ya:yb, xa:xb] * (1 - m[..., 0]) + m[..., 0]

    def calque_sur(self, autre, x0=0, y0=0):
        self.poser(autre.rgb, autre.a, x0, y0)

    def lisere(self, couleur=LISERE, seuil=.5, epaisseur=1):
        m = self.a > seuil
        bord = ndimage.binary_dilation(m, iterations=epaisseur) & ~m
        self.rgb[bord] = couleur; self.a[bord] = 1

    def image(self):
        from PIL import Image
        arr = np.dstack([np.clip(self.rgb, 0, 1), np.clip(self.a, 0, 1)[..., None]])
        return Image.fromarray((arr * 255 + .5).astype(np.uint8), 'RGBA')


def quantifier(rgb, nb=40, tramage=.06, graine=3, palette=None, masque=None):
    """Réduit à une palette (k-moyennes) avec tramage ordonné : la cohésion du pixel art."""
    h, w, _ = rgb.shape
    pix = rgb.reshape(-1, 3)
    sel = pix if masque is None else pix[masque.reshape(-1) > .5]
    if palette is None:
        from scipy.cluster.vq import kmeans2
        rng = np.random.default_rng(graine)
        ech = sel[rng.choice(len(sel), min(len(sel), 40000), replace=False)]
        palette, _ = kmeans2(ech, nb, minit='++', seed=graine)
    d = bayer(h, w).reshape(-1, 1) * tramage
    _, idx = cKDTree(palette).query(pix + d)
    return palette[idx].reshape(h, w, 3), palette


def ellipse(w, h, cx, cy, rx, ry):
    y, x = np.mgrid[0:h, 0:w]
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2


def disque_lumineux(w, h, cx, cy, rx, ry):
    d = np.sqrt(ellipse(w, h, cx, cy, rx, ry))
    return np.clip(1 - d, 0, 1) ** 2
