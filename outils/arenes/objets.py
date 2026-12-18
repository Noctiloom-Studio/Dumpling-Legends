"""Éléments de décor peints par le code : ciel, nuages, montagnes, architecture, végétation, lanternes.

Chaque élément est dessiné dans un Calque RGBA à partir de formes simples dont on connaît la normale
(cylindre, boîte, sphère, amas de sphères). L'éclairage est classé en bandes et converti en teintes
d'une rampe, avec tramage ordonné, puis un liseré sombre entoure la silhouette comme sur les héros.
"""
import numpy as np
from scipy import ndimage
from peindre import Calque, hexa, rampe, bayer, fbm, hachage, lisser, LISERE

LUMIERE = np.array([-.55, -.6, .58]); LUMIERE /= np.linalg.norm(LUMIERE)


def valeur_eclairee(n, base=3., contraste=2.2, bandes=True, lumiere=LUMIERE):
    """Normales → valeur de rampe. Le résultat est quantifié en paliers (look pixel art)."""
    nl = np.clip((n * lumiere).sum(-1), -1, 1)
    v = base + nl * contraste
    return v


def colorer(v, r, tramage=.85, decalage=(0, 0)):
    h, w = v.shape
    t = bayer(h, w, decalage) * tramage
    return r[np.clip(np.rint(v + t), 0, len(r) - 1).astype(int)]


def grille(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    return x + .5, y + .5


# ---------------------------------------------------------------- ciel

def ciel(w, h, arrets, nb=12, graine=1):
    """Dégradé en bandes tramées. arrets : [(position 0..1, '#rrggbb'), …] du haut vers le bas."""
    pos = np.array([a[0] for a in arrets]); cols = np.stack([hexa(a[1]) for a in arrets])
    t = np.linspace(0, 1, nb)
    r = np.stack([np.interp(t, pos, cols[:, i]) for i in range(3)], 1)
    y = (np.arange(h) + .5) / h
    v = np.interp(y, pos, np.linspace(0, 1, len(pos))) if False else y
    v = np.repeat(v[:, None], w, 1) * (nb - 1)
    c = Calque(w, h)
    c.poser(colorer(v, r, .95), np.ones((h, w)))
    return c


def soleil(c, cx, cy, rayon, coeur='#fff3c4', halo=('#ffd27a', '#ffad6b', '#f07c7c')):
    x, y = grille(c.w, c.h)
    d = np.hypot(x - cx, (y - cy) * 1.0) / rayon
    t = bayer(c.h, c.w) * .35
    for i, (lim, col) in enumerate([(2.8, halo[2]), (2.0, halo[1]), (1.4, halo[0])]):
        m = (d + t < lim) * (.35 + .2 * i)
        c.poser(hexa(col), m * .55)
    c.poser(hexa(coeur), (d < 1).astype(float))


def nuages(c, y0, y1, couleurs, densite=.52, echelle=(220, 34), soleil_xy=None, graine=3, opacite=1.):
    """Bancs de nuages étirés ; dessous éclairés par le couchant, dessus dans l'ombre."""
    x, y = grille(c.w, c.h)
    bande = lisser(y, y0, (y0 + y1) / 2) * lisser(-y, -y1, -(y0 + y1) / 2)
    d = fbm(x / echelle[0], y / echelle[1], 5, graine) * bande
    m = d > densite * .62
    if not m.any():
        return
    lisse = ndimage.gaussian_filter(d, 3)
    gy, gx = np.gradient(lisse)
    n = np.dstack([-gx * 60, -gy * 60, np.ones_like(d)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    if soleil_xy is not None:
        l = np.dstack([soleil_xy[0] - x, soleil_xy[1] - y, np.full_like(x, 260)])
        l /= np.linalg.norm(l, axis=2, keepdims=True)
    else:
        l = np.array([0, 1, .4]) / np.linalg.norm([0, 1, .4])
    nl = (n * l).sum(-1)
    epais = ndimage.distance_transform_edt(m)
    v = 1.2 + nl * 2.2 + np.minimum(epais, 6) * .12
    r = rampe(*couleurs)
    c.poser(colorer(v, r, .8), m.astype(float) * opacite)


def montagnes(c, base, amplitude, couleurs, echelle=260, graine=5, pics=None, opacite=1.):
    x, y = grille(c.w, c.h)
    xs = np.arange(c.w) + .5
    crete = base - (fbm(xs / echelle, np.full_like(xs, graine * 3.1), 5, graine)) * amplitude
    if pics:
        for (px, ph, pw) in pics:
            crete = np.minimum(crete, base - ph + np.abs(xs - px) / pw * ph * .9 + (fbm(xs / 40, 0 * xs, 3, graine + 2) - .5) * 30)
    m = y > crete[None, :]
    pente = np.gradient(ndimage.gaussian_filter1d(crete, 6))
    pente = np.repeat(pente[None, :], c.h, 0)
    prof = np.clip((y - crete[None, :]) / max(amplitude, 1), 0, 2)
    v = 2 + np.clip(-pente * 3, -1.5, 1.5) - prof * .9 + (fbm(x / 30, y / 30, 3, graine + 9) - .5) * 1.4
    r = rampe(*couleurs)
    c.poser(colorer(v, r, .8), m.astype(float) * opacite)


# ---------------------------------------------------------------- primitives éclairées

def cylindre(c, x0, x1, y0, y1, r, base=3., contraste=2.2):
    """r : rampe de couleurs."""
    """Colonne verticale vue de face (légère plongée)."""
    w = int(np.ceil(x1 - x0)); h = int(np.ceil(y1 - y0))
    if w <= 0 or h <= 0:
        return
    x = (np.arange(w) + .5) / w * 2 - 1
    nx = np.repeat(x[None, :], h, 0)
    nz = np.sqrt(np.clip(1 - nx ** 2, 0, 1))
    n = np.dstack([nx, np.zeros_like(nx), nz])
    v = valeur_eclairee(n, base, contraste)
    c.poser(colorer(v, r, .8, (int(y0), int(x0))), np.ones((h, w)), int(x0), int(y0))


def boite(c, x0, y0, w, h, r, base=3., face=(0, 0, 1)):
    n = np.zeros((int(h), int(w), 3)) + np.array(face, float) / np.linalg.norm(face)
    v = valeur_eclairee(n, base)
    c.poser(colorer(v, r, .8, (int(y0), int(x0))), np.ones((int(h), int(w))), int(x0), int(y0))


def polygone_masque(w, h, pts):
    """Masque d'un polygone (liste de (x, y))."""
    from matplotlib.path import Path
    x, y = grille(w, h)
    return Path(pts).contains_points(np.stack([x.ravel(), y.ravel()], 1)).reshape(h, w)


def remplir(c, masque, r, base=3., normale=None, x0=0, y0=0, tramage=.8, bruit=0., graine=0):
    h, w = masque.shape
    if normale is None:
        v = np.full((h, w), base, float)
    elif np.ndim(normale) == 1:
        v = valeur_eclairee(np.zeros((h, w, 3)) + np.array(normale) / np.linalg.norm(normale), base)
    else:
        v = valeur_eclairee(normale, base)
    if bruit:
        xx, yy = grille(w, h)
        v = v + (fbm(xx / 6, yy / 6, 3, graine) - .5) * bruit
    c.poser(colorer(v, r, tramage, (y0, x0)), masque.astype(float), x0, y0)


def amas(c, boules, r, base=3., contraste=2.4, graine=0, grain=1.2, decoupe=None):
    """Amas de sphères (feuillage, fleurs, nuages bas, rochers ronds). boules : [(x, y, rayon), …]."""
    if not boules:
        return
    b = np.array(boules, float)
    x0 = int(np.floor((b[:, 0] - b[:, 2]).min())) - 1; y0 = int(np.floor((b[:, 1] - b[:, 2]).min())) - 1
    x1 = int(np.ceil((b[:, 0] + b[:, 2]).max())) + 1; y1 = int(np.ceil((b[:, 1] + b[:, 2]).max())) + 1
    w, h = x1 - x0, y1 - y0
    x, y = grille(w, h); x += x0; y += y0
    haut = np.full((h, w), -1e9); n = np.zeros((h, w, 3))
    for (bx, by, br) in b:
        dx, dy = (x - bx) / br, (y - by) / br
        dd = dx * dx + dy * dy
        dedans = dd < 1
        z = np.sqrt(np.clip(1 - dd, 0, 1)) * br + by * .02
        mieux = dedans & (z - by * 0 > haut)
        haut[mieux] = z[mieux]
        n[mieux] = np.dstack([dx, dy, np.sqrt(np.clip(1 - dd, 0, 1))])[mieux]
    m = haut > -1e8
    if decoupe is not None:
        m &= decoupe(x, y)
    v = valeur_eclairee(n, base, contraste)
    v += (fbm(x / 5, y / 5, 2, graine) - .5) * grain
    c.poser(colorer(v, r, .85, (y0, x0)), m.astype(float), x0, y0)


def lisere_sur(c, couleur=LISERE):
    c.lisere(couleur)


def lueur(c, cx, cy, rx, ry, couleur, force=.6, paliers=4):
    """Halo tramé (pas de flou) : cercles concentriques de plus en plus transparents."""
    x, y = grille(c.w, c.h)
    d = np.hypot((x - cx) / rx, (y - cy) / ry)
    t = bayer(c.h, c.w) * .5 / paliers
    a = np.floor(np.clip(1 - d + t, 0, 1) * paliers) / paliers * force
    c.poser(hexa(couleur), a)


# ---------------------------------------------------------------- objets composés

def torii(w=520, h=400, rouge=None, noir=None, orr=None):
    """Portail torii : deux piliers, linteau supérieur incurvé (kasagi), traverse (nuki), plaque dorée."""
    rouge = rouge if rouge is not None else rampe('#3a0d1e', '#6a1424', '#9c2128', '#c93a2c', '#e8603a', '#ff9a5a')
    noir = noir if noir is not None else rampe('#120a18', '#22142c', '#352040', '#4d3056', '#6a4670')
    orr = orr if orr is not None else rampe('#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0')
    c = Calque(w, h)
    pil = w * .075; ecart = w * .3
    for sgn in (-1, 1):
        cx = w / 2 + sgn * ecart
        # pilier légèrement évasé : socle noir + fût rouge
        cyl = Calque(int(pil * 1.3) + 2, h)
        x = (np.arange(cyl.w) + .5)
        yy = np.arange(h)[:, None] + .5
        demi = pil / 2 * (1 + (yy / h) * .18)
        nx = (x[None, :] - cyl.w / 2) / demi
        m = np.abs(nx) <= 1
        n = np.dstack([np.clip(nx, -1, 1), np.zeros_like(nx * yy), np.sqrt(np.clip(1 - nx ** 2, 0, 1))])
        v = valeur_eclairee(n, 2.6, 2.3)
        cyl.poser(colorer(v, rouge, .8), (m & (yy > h * .18)).astype(float))
        socle = (np.abs(nx) <= 1.15) & (yy > h - 40)
        v2 = valeur_eclairee(np.dstack([np.clip(nx / 1.15, -1, 1), np.zeros_like(nx * yy), np.sqrt(np.clip(1 - (nx / 1.15) ** 2, 0, 1))]), 2., 2)
        cyl.poser(colorer(v2, noir, .8), socle.astype(float))
        c.calque_sur(cyl, int(cx - cyl.w / 2), 0)
    # nuki (traverse) : boîte rouge
    yN = h * .34
    boite(c, w / 2 - ecart - pil * 1.4, yN, 2 * ecart + pil * 2.8, h * .055, rouge, base=2.9, face=(0, -.3, 1))
    boite(c, w / 2 - ecart - pil * 1.4, yN + h * .055, 2 * ecart + pil * 2.8, 4, rouge, base=1.0, face=(0, 1, .3))
    # shimaki + kasagi : linteau supérieur incurvé, extrémités relevées
    xs = np.linspace(0, w, 400)
    courbe = lambda xx: -((np.abs(xx - w / 2) / (w / 2)) ** 3) * h * .09
    haut = h * .12
    pts = [(x, haut + courbe(x)) for x in xs] + [(x, haut + h * .075 + courbe(x) * .7) for x in xs[::-1]]
    m = polygone_masque(w, h, pts)
    yy = np.arange(h)[:, None] + .5 + np.zeros((1, w))
    rel = (yy - (haut + courbe(np.arange(w)[None, :] + .5))) / (h * .075)
    n = np.dstack([np.zeros_like(rel), (rel - .3) * 1.6, np.ones_like(rel)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    remplir(c, m, noir, normale=n, base=1.6)
    pts2 = [(x, haut + h * .075 + courbe(x) * .7) for x in xs[20:-20]] + [(x, haut + h * .125 + courbe(x) * .5) for x in xs[20:-20][::-1]]
    remplir(c, polygone_masque(w, h, pts2), rouge, base=2.4, normale=(0, -.2, 1))
    # gakuzuka + plaque dorée
    boite(c, w / 2 - pil * .45, h * .19, pil * .9, yN - h * .19, rouge, base=2.4)
    pw, ph = pil * 1.5, h * .13
    boite(c, w / 2 - pw / 2 - 3, h * .2 - 3, pw + 6, ph + 6, orr, base=2.2)
    boite(c, w / 2 - pw / 2, h * .2, pw, ph, noir, base=1.4)
    # Emblème doré : disque bombé au centre de la plaque.
    amas(c, [(w / 2, h * .2 + ph / 2, pw * .3)], orr, base=2.6, contraste=2.2, grain=.6)
    c.lisere()
    return c


def lanterne_pierre(echelle=1., pierre=None, flamme='#ffd27a', mousse=None):
    """Tōrō de pierre : socle, fût, foyer ajouré lumineux, toit à quatre pans, bouton sommital."""
    pierre = pierre if pierre is not None else rampe('#2a1a30', '#463048', '#665064', '#8a7482', '#b09ca4', '#d6c6c4')
    s = echelle
    w, h = int(120 * s), int(230 * s)
    c = Calque(w, h)
    cx = w / 2

    def dalle(y, larg, haut, base=2.6):
        boite(c, cx - larg / 2, y, larg, haut * .38, pierre, base=base + 1.1, face=(0, -1, .55))
        boite(c, cx - larg / 2, y + haut * .38, larg, haut * .62, pierre, base=base, face=(-.15, .2, 1))

    dalle(h - 26 * s, 92 * s, 26 * s, 2.2)                   # socle
    cylindre(c, cx - 15 * s, cx + 15 * s, h - 110 * s, h - 24 * s, pierre, base=2.4)  # fût
    dalle(h - 124 * s, 74 * s, 18 * s, 2.5)                  # plateau
    # foyer : cube ajouré, fenêtre lumineuse
    boite(c, cx - 30 * s, h - 168 * s, 60 * s, 46 * s, pierre, base=2.3)
    fen = Calque(int(34 * s), int(28 * s))
    yy, xx = np.mgrid[0:fen.h, 0:fen.w]
    v = 3 - np.hypot(xx - fen.w / 2, yy - fen.h * .6) / (fen.w / 2) * 2.2
    feu = rampe('#b8461e', '#f08a34', '#ffc860', '#fff1b8')
    fen.poser(colorer(v, feu, .7), np.ones((fen.h, fen.w)))
    c.calque_sur(fen, int(cx - fen.w / 2), int(h - 160 * s))
    boite(c, cx - 2 * s, h - 160 * s, 4 * s, 28 * s, pierre, base=1.2)
    # toit : trapèze aux coins relevés
    yt = h - 206 * s
    pts = [(cx - 58 * s, yt + 40 * s), (cx - 50 * s, yt + 30 * s), (cx - 16 * s, yt + 8 * s), (cx + 16 * s, yt + 8 * s),
           (cx + 50 * s, yt + 30 * s), (cx + 58 * s, yt + 40 * s), (cx + 40 * s, yt + 44 * s), (cx - 40 * s, yt + 44 * s)]
    m = polygone_masque(w, h, pts)
    xx, yy = grille(w, h)
    n = np.dstack([(xx - cx) / (60 * s) * .9, -np.ones_like(xx) * .9, np.ones_like(xx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    remplir(c, m, pierre, base=2.7, normale=n, bruit=1.0)
    amas(c, [(cx, yt + 4 * s, 9 * s)], pierre, base=3, contraste=2)
    amas(c, [(cx, yt - 8 * s, 6 * s)], pierre, base=3.2, contraste=2)
    if mousse is not None:
        mo = fbm(xx / 7, yy / 7, 3, 4) > .6
        mm = (c.a > .5) & mo & ((yy % 40) < 14)
        c.rgb[mm] = mousse[np.clip((fbm(xx / 3, yy / 3, 2, 1)[mm] * 4).astype(int), 0, len(mousse) - 1)]
    c.lisere()
    return c, (cx, h - 146 * s)


def poteau_lanterne(hauteur=520, bois=None, papier=None):
    """Mât de bois avec potence et lanterne de papier rouge suspendue."""
    bois = bois if bois is not None else rampe('#1c0e18', '#341a24', '#52282c', '#743a34', '#9a5440', '#c47a56')
    papier = papier if papier is not None else rampe('#5a0e1e', '#9a1c26', '#d0362e', '#f26a3a', '#ffa45a', '#ffd690')
    w, h = 150, hauteur
    c = Calque(w, h)
    cylindre(c, 12, 36, 0, h - 12, bois, base=2.4)
    boite(c, 4, h - 16, 40, 16, rampe('#2a1a30', '#463048', '#665064', '#8a7482', '#b09ca4'), base=2.4)
    boite(c, 24, 26, 92, 12, bois, base=3.2, face=(0, -1, .6))
    boite(c, 24, 38, 92, 6, bois, base=1.4, face=(0, 1, .4))
    # cordon + lanterne
    boite(c, 98, 44, 3, 16, bois, base=1.2)
    lx, ly, lr = 100, 106, 34
    xx, yy = grille(w, h)
    dx, dy = (xx - lx) / lr, (yy - ly) / (lr * 1.25)
    m = dx * dx + dy * dy < 1
    n = np.dstack([dx, dy * .6, np.sqrt(np.clip(1 - dx * dx - dy * dy, 0, 1))])
    v = valeur_eclairee(n, 3.6, 1.6) + np.where((np.abs((yy - ly) % 12) < 1.5), -1.2, 0)
    c.poser(colorer(v, papier, .8), m.astype(float))
    noir = rampe('#120a18', '#2a1a30', '#4a3050')
    boite(c, lx - 18, ly - lr * 1.25 - 2, 36, 8, noir, base=1.4)
    boite(c, lx - 16, ly + lr * 1.25 - 6, 32, 8, noir, base=1.4)
    for k in range(3):
        boite(c, lx - 6 + k * 5, ly + lr * 1.25 + 2, 2, 18 + k % 2 * 4, rampe('#b8862a', '#f0c050'), base=.8)
    c.lisere()
    return c, (lx, ly)


def cerisier_houppier(c, cx, cy, rx, ry, fleurs=None, nb=70, graine=4, base=3.):
    """Houppier de cerisier : amas de boules roses tramées, troué, éclairé en haut à gauche."""
    fleurs = fleurs if fleurs is not None else rampe('#5a1e46', '#8e3266', '#c45088', '#ec7eac', '#ffb2cf', '#ffe2ee')
    nl = max(3, int(nb / 7))
    feuillage(c, lobes_houppier(cx, cy, rx, ry, nl, graine), fleurs, graine=graine, base=base - .3, eclats=fleurs[-1])


def tronc(c, pts, epaisseurs, bois=None):
    """Tronc ou branche : suite de segments épais, ombrés comme des cylindres."""
    bois = bois if bois is not None else rampe('#1a0c16', '#2e1622', '#4a222e', '#6a3438', '#8c4c46')
    for (a, b), (e0, e1) in zip(zip(pts[:-1], pts[1:]), zip(epaisseurs[:-1], epaisseurs[1:])):
        n = int(np.hypot(b[0] - a[0], b[1] - a[1]) / 2) + 2
        boules = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (e0 + (e1 - e0) * t) / 2) for t in np.linspace(0, 1, n)]
        amas(c, boules, bois, base=2.0, contraste=2.0, grain=1.4)


def toit(c, x0, x1, y, hauteur, tuiles=None, rive=None, debord=.12):
    """Toit asiatique vu de face : pan incurvé, rives relevées, rangs de tuiles."""
    tuiles = tuiles if tuiles is not None else rampe('#120c22', '#1e1636', '#2c2250', '#3c3266', '#52467e', '#6c62a0')
    larg = x1 - x0
    xs = np.linspace(x0 - larg * debord, x1 + larg * debord, 300)
    t = (xs - x0 + larg * debord) / (larg * (1 + 2 * debord))
    bas = y + hauteur - (np.abs(t - .5) * 2) ** 4 * hauteur * .35
    haut = y + (np.abs(t - .5) * 2) ** 2 * hauteur * .25
    pts = [(xx, yy) for xx, yy in zip(xs, haut)] + [(xx, yy) for xx, yy in zip(xs[::-1], bas[::-1])]
    m = polygone_masque(c.w, c.h, pts)
    xx, yy = grille(c.w, c.h)
    rangs = ((xx - x0) % 14) < 2.5
    v = 2.6 - (yy - y) / hauteur * 1.2 + np.where(rangs, -1.1, 0)
    c.poser(colorer(v, tuiles, .8), m.astype(float))
    # faîtage et rive
    rive = rive if rive is not None else rampe('#2a1a30', '#d49432', '#f6cf63')
    bord = m & ~np.roll(m, -3, 0)
    c.rgb[bord] = rive[1]


def feuillage(c, lobes, r, graine=0, bouffees=.2, contraste=3.2, base=2.6, eclats=None, densite_eclats=.02, grain=1.1):
    """Feuillage ou floraison en lobes : chaque lobe est un massif bosselé de petites bouffées.

    Le lobe donne la grande forme (lumière en haut à gauche, ombre en bas à droite), les bouffées donnent
    la silhouette dentelée, un grain de 2 px imite les fleurs ou les feuilles, un trait sombre sépare les lobes.
    lobes : [(x, y, rayon), …] — dessinés du fond (haut) vers l'avant (bas).
    """
    rng = np.random.default_rng(abs(int(graine)))
    for li, (lx, ly, R) in enumerate(sorted(lobes, key=lambda b: b[1])):
        rp = max(2.5, R * .3 * bouffees / .3 * .9)
        n = int(max(8, (R / rp) ** 2 * 1.5))
        ang = rng.uniform(0, 2 * np.pi, n); dist = np.sqrt(rng.random(n)) * (R - rp * .5)
        px, py = lx + np.cos(ang) * dist, ly + np.sin(ang) * dist * .85
        pr = rp * rng.uniform(.7, 1.35, n)
        x0, y0 = int(np.floor(lx - R - 2 * rp)) - 2, int(np.floor(ly - R - 2 * rp)) - 2
        w = h = int(np.ceil(2 * (R + 2 * rp))) + 5
        x, y = grille(w, h); x += x0; y += y0
        gx, gy = (x - lx) / R, (y - ly) / R
        # Silhouette : disque du lobe déformé par du bruit, plus les bouffées qui dépassent.
        brt = fbm(x / (rp * 1.2), y / (rp * 1.2), 3, graine + li * 7)
        masque = (gx * gx + gy * gy) < (.78 + (brt - .5) * .5) ** 2
        npx = np.zeros((h, w, 3)); npx[..., 2] = 1
        for bx, by, br in zip(px, py, pr):
            dx, dy = (x - bx) / br, (y - by) / br
            dd = dx * dx + dy * dy
            ded = dd < 1
            npx[ded] = np.dstack([dx, dy, np.sqrt(np.clip(1 - dd, 0, 1))])[ded] * .6 + npx[ded] * .4
            masque |= ded & (rng.random() < .9)
        nl = np.dstack([gx, gy, np.sqrt(np.clip(1 - gx * gx - gy * gy, .05, 1))])
        nn = nl * .85 + npx * .4
        nn /= np.linalg.norm(nn, axis=2, keepdims=True) + 1e-9
        v = valeur_eclairee(nn, base, contraste) - np.clip(gy, 0, 1) * 1.0
        g2 = hachage(np.floor(x / 2), np.floor(y / 2), graine + li) - .5
        v = v + g2 * grain
        # Creux d'ombre à l'intérieur du massif.
        creux = (fbm(x / (rp * .7), y / (rp * .7), 2, graine + 31 + li) > .72) & (gy > -.3)
        v = np.where(creux & ndimage.binary_erosion(masque, iterations=3), np.minimum(v, .6), v)
        col = colorer(v, r, .75, (y0, x0))
        c.poser(col, masque.astype(float), x0, y0)
        cont = masque & ~ndimage.binary_erosion(masque) & (gy > 0)
        c.poser(r[0], cont.astype(float), x0, y0)
        if eclats is not None:
            k = (hachage(np.floor(x / 2), np.floor(y / 2), graine + 99 + li) < densite_eclats)
            e = k & masque & ((gy + gx * .6) < .1)
            c.poser(eclats, e.astype(float), x0, y0)
    # Fleurs isolées autour du massif.
    if eclats is not None and lobes:
        b = np.array(lobes)
        for _ in range(int(len(lobes) * 6)):
            k = rng.integers(len(b)); a = rng.uniform(0, 2 * np.pi)
            fx = b[k, 0] + np.cos(a) * b[k, 2] * rng.uniform(.95, 1.25); fy = b[k, 1] + np.sin(a) * b[k, 2] * rng.uniform(.95, 1.2)
            fx, fy = int(fx), int(fy)
            if 1 <= fx < c.w - 2 and 1 <= fy < c.h - 2:
                c.rgb[fy:fy + 2, fx:fx + 2] = r[-3]; c.a[fy:fy + 2, fx:fx + 2] = 1
                c.rgb[fy, fx] = r[-1]


def lobes_houppier(cx, cy, rx, ry, nb, graine=0, rmin=.28, rmax=.45):
    rng = np.random.default_rng(abs(int(graine)))
    out = []
    for _ in range(nb):
        a = rng.uniform(0, 2 * np.pi); t = np.sqrt(rng.random()) * .85
        R = rng.uniform(rmin, rmax) * (rx + ry) / 2
        out.append((cx + np.cos(a) * rx * t, cy + np.sin(a) * ry * t, R))
    return out


# ---------------------------------------------------------------- deuxième série : bambous, temples, forge, cristaux, trésor

def miroir(c):
    m = Calque(c.w, c.h); m.rgb = c.rgb[:, ::-1].copy(); m.a = c.a[:, ::-1].copy()
    return m


def feuille(c, x, y, longueur, angle, largeur, r, base=3.):
    """Feuille lancéolée (bambou, saule) : deux moitiés de teintes différentes, nervure claire."""
    L = longueur; W = largeur
    t = np.linspace(0, 1, 24)
    prof = np.sin(np.pi * t ** .8) * W / 2
    ca, sa = np.cos(angle), np.sin(angle)
    for cote, b in ((1, base + .6), (-1, base - .6)):
        pts = [(x + ca * L * tt - sa * cote * p, y + sa * L * tt + ca * cote * p) for tt, p in zip(t, prof)] + [(x, y)]
        x0, y0 = int(min(p[0] for p in pts)) - 1, int(min(p[1] for p in pts)) - 1
        x1, y1 = int(max(p[0] for p in pts)) + 2, int(max(p[1] for p in pts)) + 2
        if x1 - x0 < 2 or y1 - y0 < 2:
            continue
        m = polygone_masque(x1 - x0, y1 - y0, [(px - x0, py - y0) for px, py in pts])
        remplir(c, m, r, base=b, x0=x0, y0=y0)


def bambou(c, x, y_bas, y_haut, ep, r, feuilles=None, graine=0, noeuds=70):
    """Tige de bambou : cylindre segmenté (nœuds clairs et sombres), feuilles en éventail."""
    cylindre(c, x - ep / 2, x + ep / 2, y_haut, y_bas, r, base=2.6, contraste=2.4)
    rng = np.random.default_rng(abs(int(graine)))
    y = y_bas - rng.uniform(.3, 1) * noeuds
    while y > y_haut + 10:
        boite(c, x - ep / 2 - 1, y, ep + 2, 3, r, base=4.2)
        boite(c, x - ep / 2, y + 3, ep, 2, r, base=1.0)
        if feuilles is not None and rng.random() < .45 and y < y_bas - 120:
            sens = rng.choice([-1, 1])
            for k in range(rng.integers(3, 6)):
                a = (np.pi if sens < 0 else 0) + sens * rng.uniform(-.2, .9) + (.25 if sens > 0 else -.25)
                feuille(c, x + sens * ep / 2, y + 2, rng.uniform(34, 60), a, rng.uniform(7, 11), feuilles, base=rng.uniform(2.2, 3.6))
        y -= noeuds * rng.uniform(.85, 1.15)


def bosquet_bambous(w, h, r, feuilles, nb=5, graine=1, ep=(14, 22), sens=1):
    c = Calque(w, h)
    rng = np.random.default_rng(abs(int(graine)))
    xs = sorted(rng.uniform(10, w * .7, nb))
    for i, x in enumerate(xs):
        e = rng.uniform(*ep)
        bambou(c, x if sens > 0 else w - x, h, rng.uniform(-40, h * .12), e, r, feuilles, graine + i)
    c.lisere()
    return c


def pilier(c, cx, y_bas, hauteur, rayon, r, chap=None, base_v=2.6):
    """Colonne avec socle et chapiteau."""
    chap = chap if chap is not None else r
    cylindre(c, cx - rayon, cx + rayon, y_bas - hauteur, y_bas, r, base=base_v, contraste=2.3)
    for (yy, hh, k) in [(y_bas - 18, 18, 1.5), (y_bas - 26, 8, 1.3), (y_bas - hauteur, 14, 1.45), (y_bas - hauteur - 10, 10, 1.65)]:
        cylindre(c, cx - rayon * k, cx + rayon * k, yy, yy + hh, chap, base=base_v + .3, contraste=2.2)


def banniere(c, x, y, w, h, tissu, orr, embleme='lotus'):
    """Bannière suspendue à une hampe dorée, bas en pointe, emblème au centre."""
    boite(c, x - 6, y - 8, w + 12, 8, orr, base=3.0, face=(0, -1, .6))
    pts = [(x, y), (x + w, y), (x + w, y + h), (x + w / 2, y + h + w * .28), (x, y + h)]
    m = polygone_masque(c.w, c.h, pts)
    xx, yy = grille(c.w, c.h)
    pli = np.sin((xx - x) / w * np.pi * 3) * .6
    v = 2.4 + pli - (yy - y) / h * .6
    c.poser(colorer(v, tissu, .8), m.astype(float))
    bord = m & ~np.roll(np.roll(m, 3, 1), -0, 0) | (m & ~np.roll(m, -3, 1))
    c.rgb[bord & m] = orr[3]
    ex, ey, er = x + w / 2, y + h * .45, w * .3
    if embleme == 'croissant':
        d1 = np.hypot(xx - ex, yy - ey) < er
        d2 = np.hypot(xx - ex - er * .45, yy - ey + er * .2) < er * .85
        c.poser(colorer(np.full_like(xx, 3.) - (yy - ey) / er, orr, .8), (d1 & ~d2).astype(float))
    elif embleme == 'cercle':
        d = np.hypot(xx - ex, yy - ey)
        c.poser(orr[3], ((d < er) & (d > er * .7)).astype(float))
        c.poser(orr[2], (d < er * .35).astype(float))
    else:
        for k in range(5):
            a = -np.pi / 2 + (k - 2) * .55
            feuille(c, ex, ey + er * .6, er * (1.25 if k == 2 else 1.0), a, er * .55, orr, base=3)


def cristal(c, x, y_bas, h, w, r, inclinaison=0.):
    """Prisme pointu à facettes : face gauche claire, face droite sombre, arête lumineuse."""
    sx = inclinaison * h
    pointe = (x + sx, y_bas - h)
    gauche = [(x - w / 2, y_bas), (x - w / 2 + sx * .75, y_bas - h * .72), pointe, (x + sx * .8, y_bas - h * .7), (x, y_bas + w * .12)]
    droite = [(x, y_bas + w * .12), (x + sx * .8, y_bas - h * .7), pointe, (x + w / 2 + sx * .75, y_bas - h * .72), (x + w / 2, y_bas)]
    for pts, b in ((gauche, 3.6), (droite, 1.6)):
        m = polygone_masque(c.w, c.h, pts)
        xx, yy = grille(c.w, c.h)
        v = b + (y_bas - yy) / h * 1.2
        c.poser(colorer(v, r, .8), m.astype(float))
    xx, yy = grille(c.w, c.h)
    arete = polygone_masque(c.w, c.h, [(x - 1, y_bas), (x + sx * .8 - 1, y_bas - h * .7), pointe, (x + sx * .8 + 1.5, y_bas - h * .7), (x + 1.5, y_bas)])
    c.poser(r[-1], arete.astype(float))


def amas_cristaux(w, h, r, nb=6, graine=0, echelle=1.):
    c = Calque(w, h)
    rng = np.random.default_rng(abs(int(graine)))
    elems = []
    for i in range(nb):
        x = w / 2 + rng.normal(0, w * .16); hh = rng.uniform(.35, 1) * h * .85 * echelle
        elems.append((x, h - rng.uniform(2, 14), hh, hh * rng.uniform(.28, .4), (x - w / 2) / w * rng.uniform(.4, .9)))
    for (x, y, hh, ww, inc) in sorted(elems, key=lambda e: e[1]):
        cristal(c, x, y, hh, ww, r, inc)
    c.lisere()
    return c


def flamme(c, cx, y_bas, h, w, r, graine=0):
    """Flamme stylisée : trois langues superposées, du rouge sombre au cœur clair."""
    rng = np.random.default_rng(abs(int(graine)))
    for k, (ech, b) in enumerate([(1, 1.2), (.72, 2.6), (.45, 4.2)]):
        hh, ww = h * ech, w * ech
        xs = np.linspace(-1, 1, 30)
        bord = [(cx + xx * ww / 2, y_bas - (1 - xx * xx) ** .5 * ww * .35) for xx in xs]
        sommet = (cx + rng.uniform(-.15, .15) * ww, y_bas - hh)
        pts = bord[::-1][:15] + [sommet] + bord[::-1][15:]
        pts = [(cx - ww / 2, y_bas)] + [(cx - ww / 2 * (1 - t) ** .7 + rng.uniform(-2, 2), y_bas - hh * t) for t in np.linspace(.1, .9, 6)] + [sommet] + \
              [(cx + ww / 2 * (1 - t) ** .7 + rng.uniform(-2, 2), y_bas - hh * t) for t in np.linspace(.9, .1, 6)] + [(cx + ww / 2, y_bas)]
        m = polygone_masque(c.w, c.h, pts)
        c.poser(colorer(np.full((c.h, c.w), b), r, .6), m.astype(float))


FEU = None


def brasero(w=120, h=170, metal=None, feu=None):
    metal = metal if metal is not None else rampe('#120a10', '#24141c', '#3a2228', '#5a3630', '#8a5638', '#c08a4a')
    feu = feu if feu is not None else rampe('#6a1408', '#b8340e', '#f0701c', '#ffb43a', '#ffe68a', '#fffbe0')
    c = Calque(w, h)
    cx = w / 2
    for sgn in (-1, 1):
        tronc(c, [(cx + sgn * 30, h - 2), (cx + sgn * 12, h - 70)], [8, 7], bois=metal)
    xx, yy = grille(w, h)
    bol = ((xx - cx) / 46) ** 2 + ((yy - (h - 86)) / 26) ** 2 < 1
    bol &= yy > h - 92
    n = np.dstack([(xx - cx) / 46, (yy - (h - 86)) / 26, np.ones_like(xx) * .6]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    c.poser(colorer(valeur_eclairee(n, 2.6, 2.2), metal, .8), bol.astype(float))
    boite(c, cx - 48, h - 96, 96, 8, metal, base=3.8, face=(0, -1, .5))
    flamme(c, cx, h - 92, 86, 70, feu, graine=3)
    c.lisere()
    return c, (cx, h - 120)


def coffre(w=150, h=120, bois=None, orr=None, ouvert=True):
    bois = bois if bois is not None else rampe('#1e0c10', '#3a1618', '#5e2420', '#86362a', '#ac4e34', '#cc6e44')
    orr = orr if orr is not None else rampe('#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0')
    c = Calque(w, h)
    x0, cw = 10, w - 20
    corps_y = h * .45
    boite(c, x0, corps_y, cw, h - corps_y - 4, bois, base=2.4)
    for xb in (x0, x0 + cw / 2 - 6, x0 + cw - 12):
        boite(c, xb, corps_y, 12, h - corps_y - 4, orr, base=2.6)
    boite(c, x0 - 2, corps_y - 4, cw + 4, 8, orr, base=3.4, face=(0, -1, .5))
    if ouvert:
        # couvercle relevé et trésor qui déborde
        pts = [(x0, corps_y - 4), (x0 + cw, corps_y - 4), (x0 + cw - 6, corps_y - h * .38), (x0 + 6, corps_y - h * .38)]
        remplir(c, polygone_masque(w, h, pts), bois, base=1.4)
        boite(c, x0 + 6, corps_y - h * .38, cw - 12, 7, orr, base=3)
        pieces_tas(c, w / 2, corps_y + 2, cw * .45, 18, orr)
    else:
        xx, yy = grille(w, h)
        couv = ((xx - w / 2) / (cw / 2)) ** 2 + ((yy - corps_y) / (h * .3)) ** 2 < 1
        couv &= yy < corps_y
        n = np.dstack([np.zeros_like(xx), (yy - corps_y) / (h * .3), np.ones_like(xx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        c.poser(colorer(valeur_eclairee(n, 2.6), bois, .8), couv.astype(float))
    boite(c, w / 2 - 8, corps_y + 6, 16, 18, orr, base=3.6)
    c.lisere()
    return c


def pieces_tas(c, cx, y_bas, rx, ry, orr, graine=0, nb=None):
    """Tas de pièces d'or : monticule bombé puis pièces une à une au-dessus."""
    xx, yy = grille(c.w, c.h)
    dx, dy = (xx - cx) / rx, (yy - y_bas) / ry
    m = (dx * dx + dy * dy < 1) & (yy < y_bas)
    n = np.dstack([dx * .8, dy, np.ones_like(xx) * .7]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    v = valeur_eclairee(n, 2.4, 2.0) + (hachage(np.floor(xx / 3), np.floor(yy / 2), graine) - .5) * 1.6
    c.poser(colorer(v, orr, .8), m.astype(float))
    rng = np.random.default_rng(abs(int(graine)))
    for _ in range(nb or int(rx * .9)):
        a = rng.uniform(np.pi, 2 * np.pi); t = np.sqrt(rng.random())
        px, py = cx + np.cos(a) * rx * t * .95, y_bas + np.sin(a) * ry * t * .95
        pr = rng.uniform(3.5, 5.5)
        e = ((xx - px) / pr) ** 2 + ((yy - py) / (pr * .55)) ** 2
        c.poser(orr[2], (e < 1).astype(float))
        c.poser(orr[4], ((e < .45) & (yy < py)).astype(float))
        c.poser(orr[0], ((e < 1) & (e > .7) & (yy > py)).astype(float))


def chaine(c, x, y0, y1, metal):
    y = y0; k = 0
    while y < y1:
        if k % 2 == 0:
            boite(c, x - 5, y, 10, 14, metal, base=2.6)
            boite(c, x - 2, y + 3, 4, 8, metal, base=0.4)
        else:
            boite(c, x - 1.5, y - 2, 3, 16, metal, base=3.2)
        y += 11; k += 1


def lune_astre(c, cx, cy, r, couleurs=('#5a4a8a', '#8a7ab8', '#b8ace0', '#ddd6f6', '#f6f2ff'), halo='#b8a8ff'):
    xx, yy = grille(c.w, c.h)
    d = np.hypot(xx - cx, yy - cy) / r
    t = bayer(c.h, c.w) * .3
    for k, lim in enumerate([1.6, 1.3, 1.12]):
        c.poser(hexa(halo), ((d + t < lim)).astype(float) * (.18 + .12 * k))
    rr = rampe(*couleurs)
    dx, dy = (xx - cx) / r, (yy - cy) / r
    n = np.dstack([dx, dy, np.sqrt(np.clip(1 - dx * dx - dy * dy, 0, 1))])
    v = valeur_eclairee(n, 3.2, 1.2, lumiere=np.array([-.3, -.2, .93]))
    cr = fbm(xx / (r * .25), yy / (r * .25), 3, 4)
    v -= np.where(cr > .58, 1.1, 0) + np.where((cr > .55) & (cr <= .58), -.6, 0)
    c.poser(colorer(v, rr, .8), (d < 1).astype(float))


def cascade(c, x, y0, y1, w, eau=('#3a6aa8', '#5a9ad0', '#8ccaf0', '#c8ecff', '#ffffff')):
    r = rampe(*eau)
    xx, yy = grille(c.w, c.h)
    m = (np.abs(xx - x) < w / 2) & (yy > y0) & (yy < y1)
    v = 2 + np.sin((xx - x) / w * 9) * .8 + (hachage(np.floor(xx / 3), np.floor(yy / 9), 7) - .5) * 1.8 + (yy - y0) / (y1 - y0) * .8
    c.poser(colorer(v, r, .7), m.astype(float))
    ecume = ((xx - x) / (w * .9)) ** 2 + ((yy - y1) / 14) ** 2 < 1
    c.poser(r[-2], ecume.astype(float))


def facade(c, cx, y_bas, larg, haut, mur, toit_r, orr, porte, rive=None, etages=2, emblème=None):
    """Pavillon ou temple de face : soubassement, colonnes, porte lumineuse, toits superposés."""
    rive = rive if rive is not None else rampe('#2a1a30', orr[2] if False else '#d49432', '#f6cf63')
    # soubassement
    boite(c, cx - larg / 2, y_bas - 26, larg, 26, mur, base=2.0)
    boite(c, cx - larg / 2 - 6, y_bas - 30, larg + 12, 6, mur, base=3.8, face=(0, -1, .5))
    corps_h = haut * .42
    yb = y_bas - 30
    boite(c, cx - larg * .42, yb - corps_h, larg * .84, corps_h, mur, base=2.8)
    # porte
    pw, ph = larg * .22, corps_h * .78
    xx, yy = grille(c.w, c.h)
    mp = (np.abs(xx - cx) < pw / 2) & (yy > yb - ph) & (yy < yb)
    arc = np.hypot(xx - cx, yy - (yb - ph)) < pw / 2
    v = 3.6 - np.hypot(xx - cx, (yy - (yb - ph * .4)) * .6) / pw * 2.4
    c.poser(colorer(v, porte, .8), (mp | arc & (yy <= yb - ph)).astype(float))
    for sgn in (-1, 1):
        for k in (1, 2):
            xcol = cx + sgn * (pw / 2 + 10 + (k - 1) * larg * .16)
            cylindre(c, xcol - 7, xcol + 7, yb - corps_h, yb, rampe('#3a0d1e', '#6a1424', '#9c2128', '#c93a2c', '#e8603a') if toit_r is None else orr, base=2.6)
        # fenêtres treillissées lumineuses
        fx = cx + sgn * larg * .31
        mw = (np.abs(xx - fx) < larg * .06) & (np.abs(yy - (yb - corps_h * .55)) < corps_h * .22)
        tr = ((xx.astype(int) % 6) < 2) | ((yy.astype(int) % 6) < 2)
        c.poser(porte[2], (mw & ~tr).astype(float)); c.poser(mur[1], (mw & tr).astype(float))
    y = yb - corps_h
    for e in range(etages):
        lg = larg * (1.18 - e * .3); ht = haut * (.2 - e * .03)
        toit(c, cx - lg / 2, cx + lg / 2, y - ht * .55, ht, tuiles=toit_r, rive=rive, debord=.08)
        if e < etages - 1:
            boite(c, cx - lg * .3, y - ht * .55 - haut * .12, lg * .6, haut * .12, mur, base=2.6)
            y = y - ht * .55 - haut * .12 + 4
    if emblème is not None:
        emblème(c)


def escalier(c, cx, y_haut, y_bas, l_haut, l_bas, r, marches=9):
    for k in range(marches):
        t0, t1 = k / marches, (k + 1) / marches
        y0, y1 = y_haut + (y_bas - y_haut) * t0, y_haut + (y_bas - y_haut) * t1
        l = l_haut + (l_bas - l_haut) * t0
        boite(c, cx - l / 2, y0, l, (y1 - y0) * .45, r, base=3.8, face=(0, -1, .5))
        boite(c, cx - l / 2, y0 + (y1 - y0) * .45, l, (y1 - y0) * .55 + 1, r, base=2.0)
