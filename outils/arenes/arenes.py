"""Fabrique les arènes de combat : python3 outils/arenes/arenes.py [identifiant…]

Sorties : assets/arenes/<id>/*.webp (calques) et jeu/arenes-donnees.js (placement et lumières, lu par jeu/arene.js).

Repère : cadre portrait de référence 720 × 1560 pixels d'art, sol à partir de Y_SOL. Les calques larges
(fond, sol) font 1800 px de large pour couvrir le paysage ; les accessoires latéraux sont ancrés au bord
gauche ou droit de la zone de bataille par le jeu.
"""
import json, os, sys, hashlib
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from peindre import Calque, hexa, rampe, bayer, fbm, hachage, lisser
import objets as O
import sol as S

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SORTIE = os.path.join(RACINE, 'assets', 'arenes')
LARGE, Y_SOL, CADRE = 1800, 440, (720, 1560)
FOND_Y = -80                      # le calque de fond commence 80 px au-dessus du cadre
FOND_H = Y_SOL - FOND_Y + 60      # et déborde de 60 px sur le sol (base des balustrades)


class Arene:
    def __init__(self, ident):
        self.id = ident
        self.calques = []          # (nom, Calque, x, y, ancre, plan)
        self.lumieres = []

    def ajouter(self, nom, c, x, y, ancre='centre', plan='decor', miroir=False):
        self.calques.append(dict(nom=nom, c=c, x=x, y=y, ancre=ancre, plan=plan, miroir=miroir))

    def lumiere(self, x, y, couleur, rayon=60, ancre='centre', sorte='flamme', force=1.):
        self.lumieres.append(dict(x=round(float(x), 1), y=round(float(y), 1), couleur=couleur, rayon=rayon, ancre=ancre, sorte=sorte, force=force))

    def ecrire(self, meta):
        dossier = os.path.join(SORTIE, self.id)
        os.makedirs(dossier, exist_ok=True)
        for f in os.listdir(dossier):
            if f.endswith('.png') or f.endswith('.webp'):
                os.remove(os.path.join(dossier, f))
        sortie = []
        for k in self.calques:
            im = k['c'].image()
            boite = im.getbbox()
            if boite is None:
                continue
            x0, y0 = k['x'], k['y']
            if k['nom'] not in ('fond', 'sol'):
                im = im.crop(boite); x0 += boite[0]; y0 += boite[1]
            nom = f"{k['nom']}.webp"
            im.save(os.path.join(dossier, nom), 'WEBP', lossless=True, quality=100, method=6)
            sortie.append(dict(nom=k['nom'], src=f'assets/arenes/{self.id}/{nom}', x=x0, y=y0, l=im.width, h=im.height,
                               ancre=k['ancre'], plan=k['plan']))
        meta.update(calques=sortie, lumieres=self.lumieres)
        return meta


def fond_commun(a, ciel_arrets, soleil=None, nuages=(), montagnes=()):
    c = Calque(LARGE, FOND_H)
    c.calque_sur(O.ciel(LARGE, Y_SOL - FOND_Y, ciel_arrets, nb=14))
    if soleil:
        O.soleil(c, *soleil)
    for m in montagnes:
        O.montagnes(c, **m)
    for n in nuages:
        O.nuages(c, **n)
    return c


def balustrade(c, y, couleur_bois, pas=118, hauteur=46, poteaux=True, decal=0, de=0, a=None):
    """Garde-corps de bois laqué sur une marche de pierre, au fond de l'esplanade."""
    a = a if a is not None else c.w
    O.boite(c, de, y, a - de, 8, couleur_bois, base=3.4, face=(0, -1, .5))
    O.boite(c, de, y + 8, a - de, 7, couleur_bois, base=2.0)
    O.boite(c, de, y + hauteur - 10, a - de, 10, couleur_bois, base=2.4)
    for x in np.arange(de + decal, a, pas / 3):
        O.boite(c, x, y + 15, 5, hauteur - 25, couleur_bois, base=1.8)
    if poteaux:
        for x in np.arange(de + decal, a, pas):
            O.cylindre(c, x - 8, x + 8, y - 14, y + hauteur + 4, couleur_bois, base=2.6)
            O.amas(c, [(x, y - 16, 9)], couleur_bois, base=3.2, contraste=2)


# =================================================================== Esplanade des lanternes

FEUILLES = rampe('#0a1418', '#11261f', '#1a3a28', '#275232', '#386c3a', '#4e8a44', '#6ca650', '#94c462')

def lanternes():
    a = Arene('lanternes')
    rouge = rampe('#2a0a1a', '#561226', '#861c2a', '#b22e2e', '#d64c34', '#f27a44', '#ffae6a')
    pierre_arch = rampe('#1e1028', '#342042', '#4e3458', '#6c4c70', '#8e6a88', '#b18ea2', '#d4b6be')
    fleurs = rampe('#34102e', '#5e1a48', '#8e2a66', '#c04882', '#e8729e', '#ff9ebe', '#ffc8dc', '#fff0f6')
    cs = 1800 / 2
    c = fond_commun(a, [(0, '#2a1650'), (.3, '#5a2a78'), (.55, '#a8467e'), (.75, '#ee7c6c'), (.9, '#ffb36a'), (1, '#ffd88a')],
                    soleil=(cs, 400, 34),
                    montagnes=[dict(base=470, amplitude=150, couleurs=['#3a1e52', '#4e2a66', '#6a3a7a', '#8a4e88', '#ae6a96'], echelle=300, graine=5,
                                    pics=[(cs - 420, 230, 260), (cs + 380, 190, 220)]),
                               dict(base=520, amplitude=90, couleurs=['#2a1440', '#3a1e52', '#4e2a62', '#6a3a72', '#8a4e80'], echelle=180, graine=8)],
                    nuages=[dict(y0=120, y1=250, couleurs=['#4a2462', '#7a3a7c', '#b85a88', '#f08a7e', '#ffc27e', '#ffe3a8'], densite=.55, soleil_xy=(cs, 420), graine=3),
                            dict(y0=250, y1=360, couleurs=['#5a2a6e', '#8a4480', '#c8668a', '#f8987e', '#ffd08e'], densite=.58, echelle=(260, 26), soleil_xy=(cs, 420), graine=9)])
    # Pagode lointaine sur un éperon rocheux, à gauche du soleil.
    px, py = cs - 300, 330
    for k, (lg, ht) in enumerate([(86, 30), (70, 28), (56, 26), (42, 24)]):
        y = py - k * 34
        O.toit(c, px - lg / 2, px + lg / 2, y, ht * .7, tuiles=rampe('#24123a', '#2e1846', '#3a2052', '#4a2a60'), rive=rampe('#24123a', '#c47a5a', '#ffb070'))
        O.boite(c, px - lg * .32, y + ht * .7, lg * .64, 12, rampe('#24123a', '#2e1846', '#3a2052'), base=1.5)
        for f in range(3):
            O.boite(c, px - lg * .2 + f * lg * .2, y + ht * .7 + 3, 4, 6, rampe('#ffb050', '#ffe08a'), base=1)
    # Arbres en fleurs derrière le garde-corps.
    for (x, y, rx, ry, g) in [(cs - 560, 400, 170, 90, 2), (cs - 330, 430, 120, 70, 5), (cs + 360, 420, 140, 80, 7), (cs + 600, 395, 180, 95, 9),
                              (cs - 760, 380, 150, 100, 11), (cs + 790, 380, 150, 100, 13)]:
        O.tronc(c, [(x, y + ry + 40), (x - 6, y + 20)], [18, 10])
        O.cerisier_houppier(c, x, y, rx, ry, fleurs=fleurs, nb=int(rx * .5), graine=g, base=2.6)
    # Toits des pavillons de part et d'autre.
    for (x0, x1, y) in [(cs - 900, cs - 600, 360), (cs + 600, cs + 900, 360)]:
        O.boite(c, x0 + 30, y + 60, x1 - x0 - 60, 120, pierre_arch, base=2.2)
        for f in range(4):
            O.boite(c, x0 + 50 + f * (x1 - x0 - 100) / 4, y + 90, 36, 50, rampe('#6a2a1a', '#d4763a', '#ffc06a', '#ffe7a6'), base=2.2)
        O.toit(c, x0, x1, y, 70)
    c.a[Y_SOL - FOND_Y:] = 0
    # Marche et garde-corps rouge au fond de l'esplanade.
    yb = Y_SOL - FOND_Y - 52
    O.boite(c, 0, yb + 44, LARGE, 14, pierre_arch, base=4.2, face=(0, -1, .5))
    O.boite(c, 0, yb + 58, LARGE, 12, pierre_arch, base=2.2)
    balustrade(c, yb, rouge, pas=120, decal=40)
    c.lisere()
    a.ajouter('fond', c, 0, FOND_Y, plan='fond')
    a.lumiere(cs, 400 + FOND_Y, '#ffd27a', 220, sorte='soleil', force=.6)

    # Torii au centre, posé sur la marche.
    t = O.torii(540, 420)
    a.ajouter('torii', t, cs - 270, Y_SOL + 18 - 420, plan='fond')

    # Sol : dallage irrégulier, médaillon, pétales.
    p = dict(motif='pavage', taille=1.3, valeur=4.7,
             pierre=['#2a1430', '#43203f', '#5f2f4c', '#7d4258', '#9c5966', '#b87474', '#d09282', '#e4b296', '#f2cfae', '#fde8c8'],
             joints=['#1c0d22', '#2c1631', '#40213f'], joint_largeur=.022,
             medaillon=dict(rayon=2.1, secteurs=16, pierre_med=['#24132e', '#3d2346', '#5a3458', '#77486a', '#94607b', '#b07a8a', '#c9979a', '#e0b6ab', '#f0d2bd', '#fbead2']),
             lumieres=[dict(x=cs, y=0, r=900, force=2.4), dict(x=cs, y=470, r=560, force=1.0), dict(x=cs - 330, y=60, r=240, force=1.6), dict(x=cs + 330, y=60, r=240, force=1.6)],
             mousse=['#1f3a2e', '#2f5537', '#477340', '#68924a', '#8fb25a'], mousse_seuil=.66, air='#f0a0a8', air_force=.5,
             parsemer=dict(rampe=['#7a2c52', '#e06f9e', '#ffb3d0', '#fff0f6'], nombre=1900, taille=10))
    rgb, info = S.peindre_sol(p)
    rgb = S.parsemer(rgb, info, p)
    sc = Calque(S.LS, S.HS); sc.poser(rgb, np.ones((S.HS, S.LS)))
    a.ajouter('sol', sc, 0, Y_SOL, plan='sol')

    # Côtés : tōrō de pierre au fond, mât à lanterne rouge, cerisier dont le houppier encadre le haut.
    lp, (lx, ly) = O.lanterne_pierre(1.0, pierre=pierre_arch)
    a.ajouter('toro-g', lp, 14, Y_SOL + 40 - lp.h, ancre='gauche')
    a.lumiere(14 + lx, Y_SOL + 40 - lp.h + ly, '#ffb050', 70, ancre='gauche')
    lp2, _ = O.lanterne_pierre(1.0, pierre=pierre_arch)
    a.ajouter('toro-d', lp2, -14 - lp2.w, Y_SOL + 40 - lp2.h, ancre='droite')
    a.lumiere(-14 - lp2.w + lx, Y_SOL + 40 - lp2.h + ly, '#ffb050', 70, ancre='droite')

    arbre = Calque(380, 1240)
    O.tronc(arbre, [(30, 1240), (36, 900), (24, 600), (48, 360), (120, 250), (220, 200)], [46, 40, 34, 26, 16, 8])
    O.tronc(arbre, [(46, 420), (10, 300), (-20, 260)], [20, 12, 8])
    O.cerisier_houppier(arbre, 130, 200, 230, 150, fleurs=fleurs, nb=150, graine=21, base=3.0)
    O.cerisier_houppier(arbre, 10, 330, 110, 80, fleurs=fleurs, nb=50, graine=22, base=2.6)
    arbre.lisere()
    a.ajouter('cerisier', arbre, -150, 0, ancre='gauche')

    pot, (plx, ply) = O.poteau_lanterne(380)
    m = Calque(pot.w, pot.h); m.rgb = pot.rgb[:, ::-1].copy(); m.a = pot.a[:, ::-1].copy()
    a.ajouter('mat-d', m, -pot.w + 4, 690 - pot.h, ancre='droite')
    a.lumiere(-pot.w + 4 + (pot.w - plx), 690 - pot.h + ply, '#ff7a3a', 90, ancre='droite')

    # Premier plan : buissons en fleurs aux coins bas, branche qui pend en haut à droite.
    for (nom, ancre, x0, g) in [('buisson-g', 'gauche', -60, 31), ('buisson-d', 'droite', -300, 33)]:
        b = Calque(360, 260)
        O.feuillage(b, [(60 + i * 48, 190 - (i % 3) * 26, 56 - i * 3) for i in range(6)], FEUILLES, graine=g, base=2.4, eclats=FEUILLES[-1], densite_eclats=.01)
        O.cerisier_houppier(b, 150, 120, 120, 55, fleurs=fleurs, nb=40, graine=g + 1, base=3.2)
        b.lisere()
        a.ajouter(nom, b, x0, CADRE[1] - 210, ancre=ancre, plan='avant')
    br = Calque(420, 260)
    O.tronc(br, [(430, 30), (300, 60), (160, 110), (60, 130)], [26, 18, 12, 6])
    O.cerisier_houppier(br, 230, 120, 190, 70, fleurs=fleurs, nb=70, graine=41, base=3.4)
    br.lisere()
    a.ajouter('branche', br, -420 + 30, 40, ancre='droite', plan='avant')

    return a, dict(titre='Esplanade des lanternes', ambiance='petales', teinte='#ffb070', fond='#2a1650')


def cotes_symetriques(a, nom, c, x, y, plan='decor', lumiere=None):
    """Place un accessoire à gauche et son reflet à droite (lumière comprise)."""
    a.ajouter(nom + '-g', c, x, y, ancre='gauche', plan=plan)
    m = O.miroir(c)
    a.ajouter(nom + '-d', m, -x - c.w, y, ancre='droite', plan=plan)
    if lumiere:
        lx, ly, col, ray = lumiere
        a.lumiere(x + lx, y + ly, col, ray, ancre='gauche')
        a.lumiere(-x - c.w + (c.w - lx), y + ly, col, ray, ancre='droite')


def toro(a, pierre, mousse=None, flamme='#ffb050', x=14):
    lp, (lx, ly) = O.lanterne_pierre(1.0, pierre=pierre, mousse=mousse)
    cotes_symetriques(a, 'toro', lp, x, Y_SOL + 40 - lp.h, lumiere=(lx, ly, flamme, 70))


def sol_calque(a, p, graine=7):
    rgb, info = S.peindre_sol(p, graine)
    rgb = S.parsemer(rgb, info, p)
    sc = Calque(S.LS, S.HS); sc.poser(rgb, np.ones((S.HS, S.LS)))
    a.ajouter('sol', sc, 0, Y_SOL, plan='sol')


def finir_fond(a, c):
    c.lisere()
    a.ajouter('fond', c, 0, FOND_Y, plan='fond')


YB = Y_SOL - FOND_Y          # ligne du sol dans le calque de fond


# =================================================================== Forêt de bambous brumeuse

def brume():
    a = Arene('brume')
    cs = LARGE / 2
    tige = rampe('#0c2018', '#163a26', '#245432', '#367040', '#4e8c4a', '#72a85a', '#a2c878')
    tige_loin = [rampe('#7fb8a8', '#8cc4b2', '#9ad0bc', '#a8dac6', '#b8e4d0'), rampe('#5a9a86', '#68a892', '#78b69e', '#8ac4ac', '#9cd2ba'), rampe('#3a7a62', '#46886c', '#549878', '#64a886', '#78b894')]
    feuilles = rampe('#0a1e16', '#12321f', '#1c4a2a', '#2a6436', '#3e8044', '#5a9c50', '#80b864')
    pierre = rampe('#1a2226', '#2c3a3a', '#405250', '#586c66', '#748a7e', '#94a896', '#b8c8b0')
    c = fond_commun(a, [(0, '#3c7a8a'), (.45, '#7ab8b0'), (.8, '#b8e0cc'), (1, '#e0f4e0')])
    # Trois rideaux de bambous qui se perdent dans la brume.
    rng = np.random.default_rng(4)
    for k, r in enumerate(tige_loin):
        for x in np.arange(-20, LARGE + 40, 48 - k * 6):
            if abs(x - cs) < 120 - k * 20 and k < 2:
                continue
            e = 6 + k * 3 + rng.uniform(-1, 2)
            O.bambou(c, x + rng.uniform(-14, 14), YB + 10, -10, e, r, None, graine=int(x) + k)
        O.lueur(c, cs, YB - 120, 900, 220, '#d8f4e4', .35 - k * .08, 4)
    # Petit torii lointain et cascade au centre.
    t = O.torii(200, 160, rouge=rampe('#5a5a5a', '#7a6a66', '#a07a6e', '#c08a76', '#d8a88e'), noir=rampe('#4a5a58', '#5a6a66', '#6a7a74'))
    c.calque_sur(t, int(cs - 100), int(YB - 200))
    O.cascade(c, cs + 210, YB - 190, YB - 30, 46, eau=('#6a9ab0', '#8abcd0', '#acd8e8', '#d4f0f8', '#ffffff'))
    O.lueur(c, cs, YB - 60, 700, 120, '#eafff0', .5, 5)
    c.a[YB:] = 0
    # Lisière : rochers moussus et fougères au fond de la clairière.
    for x in np.arange(-30, LARGE + 60, 70):
        O.amas(c, [(x + rng.uniform(-10, 10), YB + 6, rng.uniform(22, 34))], pierre, base=2.8, contraste=2.2)
        O.feuillage(c, [(x + 30, YB - 4, rng.uniform(18, 26))], feuilles, graine=int(x), base=2.6, bouffees=.3)
    finir_fond(a, c)

    p = dict(motif='dalles', largeur=1.5, valeur=4.2, rap_grain=1,
             pierre=['#141c1c', '#202c2a', '#2e3e38', '#3e5046', '#526454', '#687a62', '#829474', '#a0ae8a', '#bec8a2', '#dce2c0'],
             joints=['#0c1610', '#142418', '#1e3420'], joint_largeur=.03,
             medaillon=dict(rayon=2.0, secteurs=12, anneau_interieur=1, **{'or': ['#3a3018', '#6a5a2a', '#9a8a42', '#c8b866', '#ece09a']},
                            pierre_med=['#18201e', '#24302c', '#34443c', '#46584c', '#5a6c5c', '#72846c', '#8e9e80', '#acb898', '#cad2b2', '#e6eacc']),
             lumieres=[dict(x=cs, y=0, r=900, force=2.0), dict(x=cs, y=500, r=600, force=.8), dict(x=cs - 330, y=60, r=240, force=1.3), dict(x=cs + 330, y=60, r=240, force=1.3)],
             mousse=['#10281a', '#1c4224', '#2c5e2e', '#42783a', '#5e9446', '#80b058'], mousse_seuil=.48,
             air='#b8e0cc', air_force=.5, bords=2.2,
             parsemer=dict(rampe=['#1c3a1e', '#4a7a34', '#86b04e', '#c8e488'], nombre=900, taille=9))
    sol_calque(a, p, graine=11)
    toro(a, pierre, mousse=feuilles)
    for (nom, ancre, x0, g, sens) in [('bambous-g', 'gauche', -90, 3, 1), ('bambous-d', 'droite', -230, 5, -1)]:
        b = bosquet_bambous = O.bosquet_bambous(320, 1180, tige, feuilles, nb=5, graine=g, sens=sens)
        a.ajouter(nom, b, x0, -60, ancre=ancre)
    hortensia = rampe('#1e1440', '#2e2066', '#40308c', '#5a48b0', '#7a6ccc', '#a096e2', '#c8c4f4')
    for (nom, ancre, x0, g) in [('fougeres-g', 'gauche', -50, 41), ('fougeres-d', 'droite', -290, 43)]:
        f = Calque(340, 240)
        O.feuillage(f, [(60 + i * 48, 180 - (i % 3) * 22, 50 - i * 2) for i in range(6)], feuilles, graine=g, base=2.4)
        O.feuillage(f, [(90 + i * 60, 120 + (i % 2) * 20, 34) for i in range(3)], hortensia, graine=g + 1, base=3.0, eclats=hortensia[-1], densite_eclats=.03)
        f.lisere()
        a.ajouter(nom, f, x0, CADRE[1] - 200, ancre=ancre, plan='avant')
    a.lumiere(cs, YB + FOND_Y - 80, '#eafff0', 260, sorte='soleil', force=.45)
    return a, dict(titre='Forêt des brumes', ambiance='lucioles', teinte='#d8ffd0', fond='#3c7a8a')


# =================================================================== Temple céleste

def celeste():
    a = Arene('celeste')
    cs = LARGE / 2
    marbre = rampe('#2a2a4a', '#44466a', '#62668a', '#8488ac', '#a8acca', '#cccfe4', '#eceef8', '#ffffff')
    orr = rampe('#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0')
    toit_or = rampe('#3a2a10', '#6a4a1a', '#9a6e22', '#c8962e', '#eec254', '#fff0a0')
    porte = rampe('#2a1050', '#4a20a0', '#7a48e0', '#a888ff', '#dcd0ff', '#ffffff')
    nuage = rampe('#5a6aa8', '#7a8ac4', '#9eaedc', '#c4d0ee', '#e4ecfa', '#ffffff')
    c = fond_commun(a, [(0, '#2a3a8a'), (.4, '#4a6ac4'), (.75, '#8ab0ec'), (1, '#cfe4ff')])
    O.lune_astre(c, cs + 420, 160, 90, couleurs=('#8a8ab8', '#aeb0d8', '#cfd0ee', '#eceefc', '#ffffff'), halo='#dfe6ff')
    # Gros nuages ronds de part et d'autre, îlots flottants.
    for (x, y, rx, ry, g) in [(cs - 600, 380, 260, 90, 1), (cs + 620, 390, 260, 90, 2), (cs - 260, 430, 200, 60, 3), (cs + 280, 440, 200, 60, 4), (cs, 470, 500, 50, 5)]:
        O.feuillage(c, O.lobes_houppier(x, y, rx, ry, int(rx / 22), g, .35, .55), nuage, graine=g, base=3.4, contraste=2.0, bouffees=.35)
    for (x, y, k) in [(cs - 480, 220, 1), (cs + 520, 250, .8)]:
        pts = [(x - 90 * k, y), (x + 90 * k, y), (x + 40 * k, y + 70 * k), (x, y + 110 * k), (x - 50 * k, y + 60 * k)]
        O.remplir(c, O.polygone_masque(c.w, c.h, pts), rampe('#3a3a6a', '#5a5a8a', '#7a7aa8', '#9a9ac4'), base=1.8, bruit=1.4)
        O.feuillage(c, O.lobes_houppier(x, y - 14 * k, 80 * k, 22 * k, 6, int(x), .3, .5), rampe('#1e4a3a', '#2e6a48', '#4a8a58', '#6aaa6a', '#94c884'), graine=int(x), base=2.8)
        O.facade(c, x, y - 10 * k, 70 * k, 90 * k, marbre, toit_or, orr, porte, etages=2)
    # Temple et grand escalier.
    O.escalier(c, cs, YB - 110, YB + 10, 140, 250, marbre, marches=9)
    O.facade(c, cs, YB - 110, 400, 290, marbre, toit_or, orr, porte, etages=2)
    O.lueur(c, cs, YB - 150, 110, 80, '#c8b4ff', .55, 4)
    c.a[YB + 12:] = 0
    yb = YB - 52
    O.boite(c, 0, yb + 44, LARGE, 14, marbre, base=5.2, face=(0, -1, .5))
    O.boite(c, 0, yb + 58, LARGE, 12, marbre, base=3.2)
    for (de, aa) in [(0, cs - 135), (cs + 135, LARGE)]:
        balustrade(c, yb, marbre, pas=110, decal=30, de=de, a=aa)
    finir_fond(a, c)

    p = dict(motif='carreaux', taille=1.15, valeur=5.2, poli=True,
             pierre=['#2a2c4c', '#3e4268', '#565c84', '#7076a0', '#8c92ba', '#aab0d2', '#c6cae4', '#e0e2f2', '#f2f2fa', '#ffffff'],
             pierre2=['#26284a', '#383c62', '#4e547e', '#666c98', '#8086b2', '#9ca2ca', '#b8bce0', '#d4d6ee', '#eaeaf8', '#ffffff'], decal2=-.6,
             joints=['#5a3a1a', '#a87a2a', '#e0b04a'], joint_largeur=.018, fissures=0,
             medaillon=dict(rayon=2.2, secteurs=16, **{'or': ['#6b3a1a', '#a8682a', '#dba040', '#f6d572', '#fff4c0']},
                            pierre_med=['#2a2050', '#40307a', '#5a46a0', '#7660c0', '#9480d8', '#b4a4ea', '#d2c8f6', '#ece6fc', '#f8f6ff', '#ffffff']),
             lumieres=[dict(x=cs, y=0, r=800, force=2.0), dict(x=cs, y=480, r=520, force=1.2)],
             air='#cfe0ff', air_force=.55, bords=2.4,
             parsemer=dict(rampe=['#8a6aa8', '#e8b0d8', '#fff0f8', '#ffffff'], nombre=500, taille=9))
    sol_calque(a, p, graine=13)
    toro(a, marbre, flamme='#ffe08a')
    col = Calque(150, 1000)
    O.pilier(col, 60, 1000, 960, 26, marbre, orr)
    O.banniere(col, 88, 120, 56, 240, rampe('#1a1650', '#2a2480', '#3c36a8', '#5450c8', '#7470e0'), orr, 'lotus')
    col.lisere()
    cotes_symetriques(a, 'pilier', col, -40, -120)
    magnolia = rampe('#4a2a5a', '#7a4a86', '#a874ae', '#d4a4d0', '#f0d0ec', '#fff0fa', '#ffffff')
    for (nom, ancre, x0, g) in [('fleurs-g', 'gauche', -60, 51), ('fleurs-d', 'droite', -290, 53)]:
        f = Calque(350, 240)
        O.feuillage(f, [(60 + i * 46, 190 - (i % 3) * 20, 48) for i in range(6)], FEUILLES, graine=g, base=2.4)
        O.feuillage(f, [(80 + i * 64, 130 + (i % 2) * 24, 36) for i in range(4)], magnolia, graine=g + 1, base=3.6, eclats=magnolia[-1])
        f.lisere()
        a.ajouter(nom, f, x0, CADRE[1] - 200, ancre=ancre, plan='avant')
    a.lumiere(cs, YB + FOND_Y - 150, '#c8b4ff', 160, sorte='soleil', force=.6)
    return a, dict(titre='Temple céleste', ambiance='etoiles', teinte='#d8e4ff', fond='#2a3a8a')


# =================================================================== Forge des dragons

def forge():
    a = Arene('forge')
    cs = LARGE / 2
    roche = rampe('#0c0608', '#1a0e10', '#2a1616', '#3c2020', '#522c26', '#6c3c2e', '#8a5038')
    metal = rampe('#0e0a10', '#1c1620', '#2e2630', '#463a42', '#665458', '#8c7470')
    feu = rampe('#5a1006', '#a82a0a', '#e85a14', '#ff9a2a', '#ffd25a', '#fff4c0')
    lave = rampe('#6a1006', '#c0300a', '#f06a14', '#ffae2e', '#ffe680')
    tissu = rampe('#3a0a10', '#6a1018', '#9a1a20', '#c8302a', '#e85a3a')
    orr = rampe('#4a2410', '#8a4a18', '#c8822a', '#f0b84a', '#ffe08a')
    c = fond_commun(a, [(0, '#120608'), (.5, '#2a0e0c'), (.85, '#5a1a0e'), (1, '#8a2a10')])
    # Voûte de la caverne : stalactites.
    xx, yy = O.grille(c.w, c.h)
    crete = 120 + (fbm(xx[0] / 60, 0 * xx[0], 4, 3) - .5) * 160 + np.abs(np.sin(xx[0] / 37)) * 60
    O.remplir(c, yy < crete[None, :], roche, base=1.4, bruit=1.6, graine=2)
    # Coulées de lave sur les parois, à gauche et à droite.
    for x in (cs - 560, cs - 470, cs + 520, cs + 610):
        O.cascade(c, x, 170, YB - 40, 34, eau=('#7a1606', '#c8380c', '#f07a1c', '#ffc040', '#fff0a0'))
        O.lueur(c, x, YB - 40, 120, 40, '#ff7a2a', .5, 4)
    # Parois rocheuses latérales.
    for (x0, x1) in [(0, cs - 380), (cs + 380, LARGE)]:
        pts = [(x0, 80), (x1, 80), (x1, YB + 20), (x0, YB + 20)]
        m = O.polygone_masque(c.w, c.h, pts) & (fbm(xx / 50, yy / 50, 3, 9) > .38)
        O.remplir(c, m, roche, base=2.0, bruit=2.2, graine=5)
    # Grande fournaise au centre : corps de pierre, gueule incandescente, chaînes, bannières.
    fw, fh = 520, 330
    fx0, fy0 = cs - fw / 2, YB - fh
    O.boite(c, fx0, fy0 + 40, fw, fh - 40, roche, base=2.6)
    for k in range(5):
        O.boite(c, fx0 - 10, fy0 + 40 + k * 58, fw + 20, 6, metal, base=3.4)
    O.toit(c, fx0 - 20, fx0 + fw + 20, fy0 - 10, 60, tuiles=metal, rive=rampe('#2a1a30', '#c8822a', '#f0b84a'))
    gx, gy, gr = cs, YB - 40, 130
    gueule = (np.hypot(xx - gx, (yy - gy) * 1.25) < gr) & (yy < YB - 8)
    v = 4.6 - np.hypot(xx - gx, (yy - gy) * 1.4) / gr * 3.2 + (hachage(np.floor(xx / 3), np.floor(yy / 3), 1) - .5)
    c.poser(O.colorer(v, feu, .8), gueule.astype(float))
    contour = (np.hypot(xx - gx, (yy - gy) * 1.25) < gr + 14) & ~gueule & (yy < YB - 8)
    c.poser(O.colorer(np.full_like(xx, 3.), metal, .8), contour.astype(float))
    O.amas(c, [(cs, fy0 + 90, 46)], orr, base=2.6, contraste=2.2)
    O.amas(c, [(cs, fy0 + 90, 26)], metal, base=1.6, contraste=1.6)
    for x in (cs - 330, cs + 330):
        O.chaine(c, x, 60, fy0 + 140, metal)
    for x in (fx0 + 30, fx0 + fw - 110):
        O.banniere(c, x, fy0 + 110, 80, 150, tissu, orr, 'cercle')
    c.a[YB + 4:] = 0
    finir_fond(a, c)
    a.lumiere(cs, YB + FOND_Y - 40, '#ff8a2a', 220, sorte='soleil', force=.9)

    p = dict(motif='dalles', largeur=1.45, valeur=3.6,
             pierre=['#0c0608', '#160c0e', '#221214', '#30191a', '#40221f', '#522d26', '#673a2e', '#7e4a38', '#985e44', '#b47452'],
             joints=['#2a0806', '#4a1008', '#6a1a0a'], joint_largeur=.03,
             lave=['#7a1606', '#c8380c', '#f07a1c', '#ffc040', '#fff0a0'],
             medaillon=dict(rayon=2.0, secteurs=8, **{'or': ['#6a1606', '#b83a0c', '#f07a1c', '#ffbe3a', '#fff0a0']}),
             lumieres=[dict(x=cs, y=0, r=700, force=3.0, couleur='#ff8a2a'), dict(x=cs, y=480, r=520, force=1.2), dict(x=cs - 340, y=60, r=260, force=2.0), dict(x=cs + 340, y=60, r=260, force=2.0)],
             air='#5a1a0e', air_force=.45, bords=2.6, fissures=.5,
             parsemer=dict(rampe=['#3a0a04', '#c8380c', '#ff9a2a', '#ffe680'], nombre=500, taille=6))
    sol_calque(a, p, graine=17)
    br, (bx, by) = O.brasero()
    cotes_symetriques(a, 'brasero', br, 10, Y_SOL + 70 - br.h, lumiere=(bx, by, '#ff8a2a', 110))
    enclume = Calque(200, 140)
    pts = [(10, 40), (150, 40), (190, 30), (160, 62), (120, 66), (110, 100), (140, 112), (140, 132), (40, 132), (40, 112), (70, 100), (62, 66), (20, 60)]
    O.remplir(enclume, O.polygone_masque(200, 140, pts), metal, base=2.4, normale=(-.2, -.4, 1))
    O.boite(enclume, 10, 40, 180, 6, metal, base=4.4, face=(0, -1, .5))
    enclume.lisere()
    a.ajouter('enclume-g', enclume, -40, CADRE[1] - 150, ancre='gauche', plan='avant')
    crist = O.amas_cristaux(220, 220, rampe('#4a1006', '#8a2a0a', '#d0601a', '#ff9a3a', '#ffd27a', '#fff6d0'), nb=6, graine=5)
    a.ajouter('cristaux-d', crist, -200, CADRE[1] - 210, ancre='droite', plan='avant')
    a.lumiere(-90, CADRE[1] - 90, '#ff8a2a', 90, ancre='droite', sorte='lueur')
    lustre = Calque(200, 420)
    O.chaine(lustre, 100, 0, 300, metal)
    b2, _ = O.brasero(120, 140)
    lustre.calque_sur(b2, 40, 290)
    a.ajouter('lustre-d', lustre, -230, -60, ancre='droite', plan='avant')
    a.lumiere(-230 + 100, -60 + 290 + 40, '#ffa040', 100, ancre='droite')
    return a, dict(titre='Forge des dragons', ambiance='braises', teinte='#ff9a4a', fond='#120608')


# =================================================================== Citadelle de jade

def jade():
    a = Arene('jade')
    cs = LARGE / 2
    pierre = rampe('#1a2024', '#2c3638', '#424e4e', '#5c6a66', '#7a8a80', '#9cac9c', '#c2cebc', '#e4ecd8')
    jade_r = rampe('#062018', '#0c3a28', '#14583a', '#1e7a4c', '#30a062', '#56c47e', '#94e4a6')
    toit_j = rampe('#06201a', '#0c3428', '#145038', '#1e6c48', '#2e8a5a', '#48aa70')
    orr = rampe('#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0')
    porte = rampe('#04281a', '#0a4a2e', '#18784a', '#36b06c', '#8af0b0', '#e4fff0')
    c = fond_commun(a, [(0, '#1a4a6a'), (.45, '#3a84a0'), (.8, '#8ac8c4'), (1, '#d4f0e0')])
    O.montagnes(c, base=YB - 40, amplitude=200, couleurs=['#3a6a7a', '#4a7c88', '#5c8e96', '#70a0a4', '#88b4b4'], echelle=220, graine=12, pics=[(cs - 500, 260, 200), (cs + 480, 240, 180)])
    for x in (cs - 470, cs + 500):
        O.cascade(c, x, YB - 230, YB - 60, 26, eau=('#4a8aa8', '#6aaac4', '#9acce0', '#d0eef8', '#ffffff'))
    # Remparts et pavillons latéraux.
    O.boite(c, 0, YB - 120, LARGE, 110, pierre, base=2.6)
    for x in np.arange(0, LARGE, 40):
        O.boite(c, x, YB - 136, 26, 16, pierre, base=3.4)
    for x in (cs - 600, cs + 600):
        O.facade(c, x, YB - 60, 260, 220, pierre, toit_j, orr, porte, etages=2)
    # Porte de jade centrale : pavillon, disque de jade.
    O.escalier(c, cs, YB - 90, YB + 10, 200, 300, pierre, marches=7)
    O.facade(c, cs, YB - 90, 520, 360, pierre, toit_j, orr, porte, etages=2)
    xx, yy = O.grille(c.w, c.h)
    dx, dy = (xx - cs) / 70, (yy - (YB - 190)) / 70
    disque = dx * dx + dy * dy < 1
    n = np.dstack([dx, dy, np.sqrt(np.clip(1 - dx * dx - dy * dy, 0, 1))])
    c.poser(O.colorer(O.valeur_eclairee(n, 3.4, 2.2), jade_r, .8), disque.astype(float))
    c.poser(orr[3], ((np.abs(np.hypot(dx, dy) - .62) < .06) | (np.abs(np.hypot(dx, dy) - .98) < .04)).astype(float))
    c.a[YB + 12:] = 0
    yb = YB - 52
    O.boite(c, 0, yb + 44, LARGE, 14, pierre, base=5.0, face=(0, -1, .5))
    O.boite(c, 0, yb + 58, LARGE, 12, pierre, base=3.0)
    for (de, aa) in [(0, cs - 160), (cs + 160, LARGE)]:
        balustrade(c, yb, pierre, pas=120, decal=40, de=de, a=aa)
    finir_fond(a, c)

    p = dict(motif='carreaux', taille=1.25, valeur=4.8,
             pierre=['#141a1c', '#20292a', '#2e3a38', '#3e4c48', '#52625a', '#6a7a6e', '#869684', '#a6b49e', '#c6d2ba', '#e4eed6'],
             pierre2=['#121a18', '#1c2a24', '#283c32', '#365040', '#466650', '#5a7e62', '#729878', '#90b292', '#b0ccac', '#d0e6c8'], decal2=-.3,
             joints=['#6a4a1a', '#a87a2a', '#d8a84a'], joint_largeur=.02,
             medaillon=dict(rayon=2.1, secteurs=12, **{'or': ['#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0']},
                            pierre_med=['#062018', '#0a2e22', '#10402e', '#18543c', '#226a4c', '#30825e', '#469c72', '#64b88a', '#8ad2a6', '#b8ecc8']),
             lumieres=[dict(x=cs, y=0, r=800, force=2.0), dict(x=cs, y=480, r=520, force=1.0), dict(x=cs - 330, y=60, r=240, force=1.4), dict(x=cs + 330, y=60, r=240, force=1.4)],
             air='#a8d8cc', air_force=.5, bords=2.4,
             parsemer=dict(rampe=['#3a2a10', '#c89a3a', '#f6d572', '#fff4c0'], nombre=200, taille=7))
    sol_calque(a, p, graine=19)
    toro(a, pierre)
    pin = Calque(400, 900)
    O.tronc(pin, [(40, 900), (50, 640), (30, 420), (70, 220), (160, 120)], [44, 38, 30, 22, 12])
    aiguilles = rampe('#061612', '#0c2a1e', '#14402a', '#1e5a36', '#2c7644', '#409256', '#5cae6a')
    for (x, y, rx, ry, g) in [(170, 110, 170, 50, 1), (80, 260, 140, 46, 2), (200, 330, 120, 40, 3)]:
        O.feuillage(pin, O.lobes_houppier(x, y, rx, ry, 9, g, .25, .4), aiguilles, graine=g, base=2.6)
    pin.lisere()
    a.ajouter('pin-g', pin, -170, -60, ancre='gauche')
    crist = O.amas_cristaux(220, 230, jade_r, nb=7, graine=3)
    a.ajouter('cristaux-d', crist, -200, Y_SOL + 120 - 230, ancre='droite')
    a.lumiere(-90, Y_SOL + 120 - 100, '#6affb0', 100, ancre='droite', sorte='lueur')
    c2 = O.amas_cristaux(200, 180, jade_r, nb=5, graine=8)
    a.ajouter('cristaux-g', c2, -40, CADRE[1] - 180, ancre='gauche', plan='avant')
    for (nom, ancre, x0, g) in [('buisson-d', 'droite', -300, 61)]:
        f = Calque(340, 240)
        O.feuillage(f, [(60 + i * 48, 180 - (i % 3) * 22, 50 - i * 2) for i in range(6)], FEUILLES, graine=g, base=2.4)
        f.lisere()
        a.ajouter(nom, f, x0, CADRE[1] - 200, ancre=ancre, plan='avant')
    return a, dict(titre='Citadelle de jade', ambiance='lucioles', teinte='#a8ffcc', fond='#1a4a6a')


# =================================================================== Sanctuaire de la lune

def lune():
    a = Arene('lune')
    cs = LARGE / 2
    pierre = rampe('#140c26', '#22163c', '#342454', '#48346c', '#604a86', '#7c66a2', '#9e8cc0', '#c4b8de')
    rouge = rampe('#1e0620', '#3a0a2a', '#5e1432', '#88223a', '#b03a44', '#d6604e')
    toit_v = rampe('#0c0820', '#161036', '#221a4c', '#302664', '#42367e', '#5a4c9c')
    orr = rampe('#5a2e12', '#9a5a1e', '#d49432', '#f6cf63', '#fff0b0')
    porte = rampe('#2a1050', '#4a20a0', '#7a48e0', '#a888ff', '#dcd0ff', '#ffffff')
    fleurs = rampe('#240a36', '#3e1458', '#5e2280', '#8438a6', '#aa5ec4', '#cc8ade', '#e8baf0', '#fae6fc')
    c = fond_commun(a, [(0, '#0c0a2a'), (.4, '#1e1650'), (.75, '#3e2a7a'), (1, '#6a4aa0')])
    rng = np.random.default_rng(3)
    for _ in range(260):
        x, y = rng.integers(0, LARGE), rng.integers(0, YB - 120)
        c.rgb[y, x] = hexa('#ffffff') if rng.random() < .3 else hexa('#bfb4ff')
    O.lune_astre(c, cs + 250, 250, 120)
    O.facade(c, cs, YB - 70, 440, 280, pierre, toit_v, orr, porte, etages=2)
    xx, yy = O.grille(c.w, c.h)
    d1 = np.hypot(xx - cs, yy - (YB - 215)) < 34
    d2 = np.hypot(xx - cs - 15, yy - (YB - 221)) < 29
    c.poser(O.colorer(np.full_like(xx, 3.4), orr, .8), (d1 & ~d2).astype(float))
    O.escalier(c, cs, YB - 70, YB + 10, 170, 280, pierre, marches=7)
    for (x, y, rx, ry, g) in [(cs - 560, YB - 120, 220, 110, 1), (cs + 560, YB - 120, 220, 110, 2), (cs - 330, YB - 70, 120, 60, 3), (cs + 330, YB - 70, 120, 60, 4)]:
        O.tronc(c, [(x, y + ry + 60), (x + 6, y + 20)], [22, 12])
        O.cerisier_houppier(c, x, y, rx, ry, fleurs=fleurs, nb=int(rx * .5), graine=g, base=2.6)
    c.a[YB + 12:] = 0
    yb = YB - 52
    O.boite(c, 0, yb + 44, LARGE, 14, pierre, base=5.0, face=(0, -1, .5))
    O.boite(c, 0, yb + 58, LARGE, 12, pierre, base=3.0)
    for (de, aa) in [(0, cs - 145), (cs + 145, LARGE)]:
        balustrade(c, yb, rouge, pas=120, decal=40, de=de, a=aa)
    finir_fond(a, c)
    a.lumiere(cs + 250, 250 + FOND_Y, '#c8b8ff', 260, sorte='soleil', force=.7)

    p = dict(motif='carreaux', taille=1.2, valeur=4.4, poli=True, reflets='#b8a8ff',
             pierre=['#0e0a20', '#181232', '#241c46', '#32285a', '#423670', '#564888', '#6c5ea2', '#8a7cbc', '#ac9fd6', '#d0c6ee'],
             pierre2=['#0c0a1c', '#16102c', '#20183e', '#2c2252', '#3a2e66', '#4c3e7c', '#605294', '#786cae', '#968ac8', '#b8aee2'], decal2=-.2,
             joints=['#4a2a6a', '#8a62c0', '#c8a8ff'], joint_largeur=.018, fissures=.15,
             medaillon=dict(rayon=2.2, secteurs=16, **{'or': ['#3a2a6a', '#6a58b0', '#a896e8', '#d8ccff', '#ffffff']}),
             lumieres=[dict(x=cs, y=0, r=800, force=2.4, couleur='#c8b8ff'), dict(x=cs, y=480, r=520, force=1.2), dict(x=cs - 330, y=60, r=240, force=1.5), dict(x=cs + 330, y=60, r=240, force=1.5)],
             air='#5a4a9a', air_force=.45, bords=2.4,
             parsemer=dict(rampe=['#3e1458', '#aa5ec4', '#e8baf0', '#ffffff'], nombre=1300, taille=9))
    sol_calque(a, p, graine=23)
    toro(a, pierre, flamme='#c8a8ff')
    col = Calque(150, 1000)
    O.pilier(col, 60, 1000, 960, 24, rouge, orr)
    O.banniere(col, 88, 120, 56, 240, rampe('#1a0c40', '#2a166a', '#3c2490', '#5434b0', '#7050cc'), orr, 'croissant')
    col.lisere()
    cotes_symetriques(a, 'pilier', col, -40, -120)
    for (nom, ancre, x0, g) in [('fleurs-g', 'gauche', -60, 71), ('fleurs-d', 'droite', -300, 73)]:
        f = Calque(360, 240)
        O.cerisier_houppier(f, 170, 140, 160, 70, fleurs=fleurs, nb=60, graine=g, base=3.0)
        f.lisere()
        a.ajouter(nom, f, x0, CADRE[1] - 200, ancre=ancre, plan='avant')
    return a, dict(titre='Sanctuaire de la lune', ambiance='etoiles', teinte='#c8b8ff', fond='#0c0a2a')


# =================================================================== Grotte au trésor

def tresor():
    a = Arene('tresor')
    cs = LARGE / 2
    roche = rampe('#0a0816', '#141026', '#201a38', '#2e264c', '#3e3462', '#52467a', '#6a5e94')
    cr_v = rampe('#1e0a3a', '#3a1460', '#5e248e', '#8a40c0', '#b876e6', '#e2b4ff', '#fff0ff')
    cr_b = rampe('#06203a', '#0a3a60', '#12608e', '#2090c0', '#50c0e6', '#a6ecff', '#f0ffff')
    orr = rampe('#4a2410', '#8a4a18', '#c8822a', '#f0b84a', '#ffe08a', '#fffbe0')
    c = fond_commun(a, [(0, '#06040e'), (.5, '#120c26'), (.85, '#1e2a4a'), (1, '#2a4a6a')])
    xx, yy = O.grille(c.w, c.h)
    crete = 110 + (fbm(xx[0] / 50, 0 * xx[0], 4, 5) - .5) * 160 + np.abs(np.sin(xx[0] / 29)) * 70
    O.remplir(c, yy < crete[None, :], roche, base=1.4, bruit=1.6, graine=4)
    O.lueur(c, cs, YB - 140, 260, 220, '#5ad0ff', .55, 5)
    O.cascade(c, cs, 200, YB - 60, 120, eau=('#1a4a8a', '#2a78b8', '#58b4e6', '#a8e4ff', '#ffffff'))
    O.lueur(c, cs, YB - 60, 260, 60, '#a8ecff', .6, 4)
    for (x0, x1) in [(0, cs - 200), (cs + 200, LARGE)]:
        pts = [(x0, 60), (x1, 60), (x1, YB + 20), (x0, YB + 20)]
        m = O.polygone_masque(c.w, c.h, pts) & (fbm(xx / 46, yy / 46, 3, 11) > .4 - np.abs(xx - cs) / LARGE * .5)
        O.remplir(c, m, roche, base=2.0, bruit=2.0, graine=6)
    for (x, y, r, k, g) in [(cs - 330, YB - 10, cr_v, 1.0, 1), (cs + 330, YB - 10, cr_b, 1.0, 2), (cs - 650, YB - 60, cr_b, 1.4, 3), (cs + 660, YB - 60, cr_v, 1.4, 4)]:
        cc = O.amas_cristaux(int(200 * k), int(230 * k), r, nb=7, graine=g)
        c.calque_sur(cc, int(x - cc.w / 2), int(y - cc.h))
        O.lueur(c, x, y - 80 * k, 140 * k, 90 * k, '#c890ff' if r is cr_v else '#7ad8ff', .35, 4)
    for (x, w) in [(cs - 470, 150), (cs + 470, 150)]:
        O.pieces_tas(c, x, YB + 8, 120, 60, orr, graine=int(x))
        ch = O.coffre(w, 120)
        c.calque_sur(ch, int(x - w / 2), int(YB - 108))
    c.a[YB + 8:] = 0
    finir_fond(a, c)
    a.lumiere(cs, YB + FOND_Y - 120, '#6ad8ff', 240, sorte='soleil', force=.8)

    p = dict(motif='pavage', taille=1.35, valeur=4.0,
             pierre=['#0c0a18', '#16122a', '#221c3c', '#2e2850', '#3c3464', '#4c447a', '#5e5690', '#7468a8', '#8c80c0', '#a89ad6'],
             joints=['#06040e', '#0e0a1c', '#18122c'], joint_largeur=.026,
             medaillon=dict(rayon=2.1, secteurs=12, **{'or': ['#4a2410', '#8a4a18', '#c8822a', '#f0b84a', '#ffe08a']}),
             lumieres=[dict(x=cs, y=0, r=700, force=2.6, couleur='#8ad8ff'), dict(x=cs, y=480, r=520, force=1.2), dict(x=cs - 340, y=60, r=260, force=2.0, couleur='#c890ff'), dict(x=cs + 340, y=60, r=260, force=2.0)],
             air='#1e2a4a', air_force=.4, bords=2.6,
             parsemer=dict(rampe=['#4a2410', '#c8822a', '#f0b84a', '#fffbe0'], nombre=700, taille=8))
    sol_calque(a, p, graine=29)
    ch = O.coffre(150, 120)
    a.ajouter('coffre-g', ch, 0, Y_SOL + 150 - 120, ancre='gauche')
    a.lumiere(75, Y_SOL + 150 - 80, '#ffd27a', 80, ancre='gauche', sorte='lueur')
    for (nom, ancre, x0, r, g) in [('cristaux-g', 'gauche', -50, cr_v, 81), ('cristaux-d', 'droite', -200, cr_b, 83)]:
        cc = O.amas_cristaux(240, 260, r, nb=8, graine=g)
        a.ajouter(nom, cc, x0, CADRE[1] - 250, ancre=ancre, plan='avant')
        a.lumiere(x0 + 120, CADRE[1] - 120, '#c890ff' if r is cr_v else '#7ad8ff', 110, ancre=ancre, sorte='lueur')
    tas = Calque(260, 100)
    O.pieces_tas(tas, 130, 96, 120, 60, orr, graine=5)
    tas.lisere()
    a.ajouter('pieces-d', tas, -250, Y_SOL + 260 - 100, ancre='droite')
    return a, dict(titre='Grotte au trésor', ambiance='etincelles', teinte='#ffd27a', fond='#06040e')


ARENES = {'lanternes': lanternes, 'brume': brume, 'celeste': celeste, 'forge': forge, 'jade': jade, 'lune': lune, 'tresor': tresor}



def coller(toile, im, x, y):
    gx, gy = max(0, -x), max(0, -y)
    if gx >= im.width or gy >= im.height:
        return
    im = im.crop((gx, gy, im.width, im.height))
    toile.alpha_composite(im, (x + gx, y + gy))


def apercu(meta, w=720, h=1560, chemin=None, heros=True):
    """Compose l'arène comme le jeu (cadre portrait) pour vérifier l'ensemble."""
    toile = Image.new('RGBA', (w, h), (0, 0, 0, 255))
    centre = LARGE / 2
    gauche_cadre = centre - w / 2
    ordre = {'fond': 0, 'sol': -1, 'decor': 1, 'avant': 3}
    for k in sorted(meta['calques'], key=lambda k: ordre[k['plan']]):
        im = Image.open(os.path.join(RACINE, k['src'])).convert('RGBA')
        if k['ancre'] == 'gauche':
            x = k['x']
        elif k['ancre'] == 'droite':
            x = w + k['x']
        else:
            x = k['x'] - gauche_cadre
        coller(toile, im, int(x), int(k['y']))
    if heros:
        for (xs, y, hh) in [((.18, .5, .82), .79, .255), ((.3, .7), .665, .27), ((.5,), .515, .225), ((.3, .7), .425, .2)]:
            for i, x in enumerate(xs):
                n = ['bao', 'akari', 'haku', 'raijin', 'kumo'][i % 5]
                hi = Image.open(os.path.join(RACINE, f'assets/heroes/{n}.webp')).convert('RGBA'); s = int(hh * 720 * 1.25); hi = hi.resize((s, s))
                coller(toile, hi, int(x * w - s / 2), int(y * h - s * .92))
    if chemin:
        toile.convert('RGB').save(chemin)
    return toile


if __name__ == '__main__':
    voulues = sys.argv[1:] or list(ARENES)
    chemin_json = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arenes.json')
    chemin_js = os.path.join(RACINE, 'jeu', 'arenes-donnees.js')
    tout = json.load(open(chemin_json)) if os.path.exists(chemin_json) else {}
    tout.update(cadre=dict(l=CADRE[0], h=CADRE[1], large=LARGE, ysol=Y_SOL))
    for ident in voulues:
        a, meta = ARENES[ident]()
        tout[ident] = a.ecrire(meta)
        print(ident, 'ok', len(tout[ident]['calques']), 'calques')
        if os.environ.get('APERCU'):
            apercu(tout[ident], chemin=os.path.join(os.environ['APERCU'], ident + '.png'))
    json.dump(tout, open(chemin_json, 'w'), ensure_ascii=False, indent=1)
    with open(chemin_js, 'w') as f:
        f.write('// Fichier produit par outils/arenes/arenes.py : ne pas modifier à la main.\n')
        f.write('export default ' + json.dumps(tout, ensure_ascii=False, separators=(',', ':')) + ';\n')
