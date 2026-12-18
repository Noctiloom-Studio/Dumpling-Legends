"""Sol d'arène en perspective, peint pixel par pixel dans l'espace écran.

Le sol est un vrai plan : chaque pixel retrouve sa position dans le monde (u, v), on y évalue le motif
(dalles en appareil irrégulier, carreaux, médaillon central), puis on éclaire le relief et on réduit à une palette.
"""
import numpy as np
from peindre import (hachage, fbm, lisser, normales, eclairage, bayer, hexa)

# Projection : largeur LS, hauteur HS (pixels d'art). En bas, une unité de monde mesure ECH_BAS pixels de large.
LS, HS = 1800, 1120
K = 1150.0          # plus K est grand, plus la perspective est douce (rapport haut/bas des tailles = K/(HS+K))
ECH_BAS = 175.0
RAP_BAS = .62       # aplatissement vertical d'un carré en bas de l'écran


def projection(w=LS, h=HS):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    k = (y + K) / (h + K)
    eh = ECH_BAS * k                      # pixels par unité, horizontalement
    u = (x - w / 2) / eh
    v = (h + K) ** 2 / (RAP_BAS * ECH_BAS) / (y + K)
    v = v - v[-1, 0]                      # v = 0 au bord bas, croît vers le fond
    return u, v, eh


def vers_ecran(u, v, h=HS, w=LS):
    """Position monde → écran (pour placer pétales, lumières…)."""
    v0 = (h + K) ** 2 / (RAP_BAS * ECH_BAS) / (h + K)
    y = (h + K) ** 2 / (RAP_BAS * ECH_BAS) / (v + v0) - K
    eh = ECH_BAS * (y + K) / (h + K)
    return w / 2 + u * eh, y, eh


def boite_arrondie(px, py, hx, hy, r):
    qx, qy = np.abs(px) - (hx - r), np.abs(py) - (hy - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def dalles(u, v, largeur=1.35, joint=.035, arrondi=.1, graine=1):
    """Appareil de dalles irrégulières, rangées décalées. Renvoie distance signée, identifiant, coordonnées locales."""
    rang = np.floor(v)
    fv = v - rang
    uu = u + hachage(rang, graine) * 7.3
    w = largeur * (.85 + .3 * hachage(rang, graine + 1))
    k = np.floor(uu / w)
    bord = lambda i: i * w + (hachage(rang, i, graine + 2) - .5) * .45 * w
    b0, b1, bm = bord(k), bord(k + 1), bord(k - 1)
    gauche = np.where(uu < b0, bm, np.where(uu >= b1, b1, b0))
    droite = np.where(uu < b0, b0, np.where(uu >= b1, bord(k + 2), b1))
    ident = np.where(uu < b0, k - 1, np.where(uu >= b1, k + 1, k))
    cx, hx = (gauche + droite) / 2, (droite - gauche) / 2
    sd = boite_arrondie(uu - cx, fv - .5, hx - joint, .5 - joint, arrondi)
    return sd, hachage(rang, ident, graine + 3), (uu - cx) / hx, (fv - .5) * 2


def pavage(u, v, taille=1.25, joint=.045, graine=1):
    """Dallage irrégulier (« opus incertum ») : cellules de Voronoï aux bords arrondis."""
    from scipy.spatial import cKDTree
    umin, umax, vmin, vmax = u.min() - 3, u.max() + 3, v.min() - 3, v.max() + 3
    gi, gj = np.meshgrid(np.arange(np.floor(umin / taille), np.ceil(umax / taille) + 1),
                         np.arange(np.floor(vmin / taille), np.ceil(vmax / taille) + 1))
    gi, gj = gi.ravel(), gj.ravel()
    decal = np.where(gj % 2 == 1, .5, 0)
    px = (gi + decal + (hachage(gi, gj, graine) - .5) * .7) * taille
    py = (gj + (hachage(gi, gj, graine + 1) - .5) * .7) * taille * .92
    graines = np.stack([px, py], 1)
    arbre = cKDTree(graines)
    pts = np.stack([u.ravel(), v.ravel()], 1)
    d, i = arbre.query(pts, k=4)
    a = graines[i[:, 0]]
    dist = []
    for j in range(1, 4):
        b = graines[i[:, j]]
        m = (a + b) / 2
        n = b - a
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        dist.append(((m - pts) * n).sum(1))
    dist = np.stack(dist, 1)
    # Minimum adouci : coins arrondis.
    r = .07
    e = np.exp(-dist / r * 1.0)
    bord = -r * np.log(e.sum(1))
    bord = np.maximum(bord, np.min(dist, 1) - .12)
    sd = (joint - bord).reshape(u.shape)
    ident = hachage(i[:, 0], graine + 3).reshape(u.shape)
    lu = ((pts[:, 0] - a[:, 0]) / taille * 1.6).reshape(u.shape)
    lv = ((pts[:, 1] - a[:, 1]) / taille * 1.6).reshape(u.shape)
    return sd, ident, lu, lv


def carreaux(u, v, taille=1., joint=.03, arrondi=.04, graine=1):
    iu, iv = np.floor(u / taille), np.floor(v / taille)
    fu, fv = u / taille - iu - .5, v / taille - iv - .5
    sd = boite_arrondie(fu, fv, .5 - joint, .5 - joint, arrondi) * taille
    return sd, hachage(iu, iv, graine), fu * 2, fv * 2, (iu + iv) % 2


def peindre_sol(p, graine=7):
    """Peint le sol. p : paramètres de l'arène. Renvoie l'image RGB (HS, LS, 3) et des informations de géométrie.

    Méthode pixel art : chaque matière a une rampe de 6 à 9 teintes (ombres violettes, lumières chaudes) ;
    on calcule une « valeur » par pixel (relief éclairé en trois bandes, grain, fissures, flaques de lumière)
    puis on choisit la teinte de la rampe avec un tramage ordonné. Aucune teinte hors des rampes.
    """
    u, v, eh = projection()
    h, w = u.shape
    motif = p.get('motif', 'dalles')
    damier = np.zeros_like(u)
    joint = p.get('joint_largeur', .028)
    if motif == 'carreaux':
        sd, ident, lu, lv, damier = carreaux(u, v, p.get('taille', 1.1), joint=joint, graine=graine)
    elif motif == 'pavage':
        sd, ident, lu, lv = pavage(u, v, p.get('taille', 1.25), joint=joint, graine=graine)
    else:
        sd, ident, lu, lv = dalles(u, v, p.get('largeur', 1.35), joint=joint, graine=graine)

    # Médaillon central, entre les deux camps : couronnes et secteurs rayonnants, anneau incrusté.
    vc = p.get('centre_v') or float(np.interp(p.get('centre_y', 480), np.arange(h), v[:, 0]))
    ru = np.hypot(u, (v - vc))
    med = p.get('medaillon')
    anneau = np.zeros_like(u); dans_med = np.zeros_like(u, bool)
    if med:
        R = med.get('rayon', 2.1)
        dans_med = ru < R + .14
        ang = np.arctan2(v - vc, u)
        secteurs = med.get('secteurs', 12)
        couronnes = np.array([.0, .62, 1.3, R])
        ci = np.clip(np.searchsorted(couronnes, ru) - 1, 0, 2)
        nb = np.array([1, secteurs // 2, secteurs])[ci]
        a01 = (ang / (2 * np.pi) + .5 + ci * .5 / np.maximum(nb, 1)) * nb
        da = np.abs(a01 - np.rint(a01)) / np.maximum(nb, 1) * 2 * np.pi * np.maximum(ru, .3)
        dr = np.minimum(np.abs(ru - couronnes[ci]), np.abs(couronnes[ci + 1] - ru))
        dr = np.where(ci == 0, couronnes[1] - ru, dr)
        da = np.where(ci == 0, 9, da)
        sd = np.where(dans_med, joint - np.minimum(da, dr), sd)
        sd = np.where(np.abs(ru - R - .07) < .07, -1, sd)
        ident = np.where(dans_med, hachage(ci, np.floor(a01), graine + 9), ident)
        anneau = (np.abs(ru - R) < .085) | ((np.abs(ru - .62) < .045) & bool(med.get('anneau_interieur', 1)))

    # Relief : biseau étroit ; l'éclairage est classé en trois bandes (ombre, plein, arête éclairée).
    biseau = lisser(-sd, 0, p.get('biseau', .06))
    n = normales(biseau * eh * .06, 1.0)
    nl = eclairage(n, p.get('lumiere', (-.3, -.75, .6)))
    plat = eclairage(np.dstack([np.zeros_like(u), np.zeros_like(u), np.ones_like(u)]), p.get('lumiere', (-.3, -.75, .6)))
    dl = nl - plat
    bande = np.where(dl > .12, 1.6, np.where(dl > .04, .8, np.where(dl < -.12, -1.7, np.where(dl < -.04, -.8, 0))))

    grain = fbm(u * 2.2, v * 2.2, 3, graine) - .5
    point = hachage(np.floor(u * 26), np.floor(v * 26 / p.get('rap_grain', 1)), graine + 4)
    moucheture = np.where(point > .93, .9, np.where(point < .06, -.9, 0)) * (eh > 70)
    fiss = np.abs(fbm(u * 1.6 + ident * 9, v * 1.6, 3, graine + 7) - .5)
    fissure = (fiss < .012) & (ident < p.get('fissures', .35)) & (sd < -.05)

    V = p.get('valeur', 4.0) + (ident - .5) * p.get('variation', 1.6) + grain * 1.6 + bande + moucheture
    V = np.where(fissure, V - 2.2, V)

    # Lumière d'ambiance : flaques chaudes (lanternes, centre), ombre des bords et du premier plan.
    y, x = np.mgrid[0:h, 0:w].astype(float)
    for L in p.get('lumieres', []):
        d = np.hypot((x - L['x']) / L.get('r', 260), (y - L['y']) / (L.get('r', 260) * .5))
        V += np.clip(1 - d, 0, 1) ** 1.5 * L.get('force', 2.)
    V -= lisser(np.abs(x - w / 2) / (w / 2), .3, 1.0) * p.get('bords', 2.6)
    V -= lisser(y / h, .78, 1.0) * p.get('bas', 1.4)
    profondeur = lisser(1 - y / h, .35, 1.0)
    V = V * (1 - profondeur * .35) + (p.get('valeur', 4.0) + p.get('fond_plus', 1.2)) * profondeur * .35

    tr = bayer(h, w)
    pierre = rampe(*p['pierre'])
    k = len(pierre) - 1
    idx = np.clip(np.rint(V + tr * .9), 0, k).astype(int)
    rgb = pierre[idx]
    if motif == 'carreaux' and 'pierre2' in p:
        p2 = rampe(*p['pierre2'])
        idx2 = np.clip(np.rint(V + p.get('decal2', 0) + tr * .9), 0, len(p2) - 1).astype(int)
        rgb = np.where(damier[..., None] > .5, p2[idx2], rgb)
    if med and 'pierre_med' in med:
        pm = rampe(*med['pierre_med'])
        idxm = np.clip(np.rint(V + tr * .9), 0, len(pm) - 1).astype(int)
        rgb = np.where(dans_med[..., None], pm[idxm], rgb)

    # Joints : fins, sombres, avec mousse ou lave selon le lieu.
    jo = rampe(*p.get('joints', ['#1d0f24', '#2c1833', '#3f2443']))
    dans_joint = sd > 0
    vj = np.clip(np.rint(1 + (V - p.get('valeur', 4.)) * .35 + tr * .8), 0, len(jo) - 1).astype(int)
    rgb = np.where(dans_joint[..., None], jo[vj], rgb)
    if p.get('mousse'):
        mo = fbm(u * 1.4, v * 1.4, 3, graine + 11)
        m = ((sd > -.035) & (mo > p.get('mousse_seuil', .6))) | ((sd > -.09) & (mo > p.get('mousse_seuil', .6) + .1))
        mr = rampe(*p['mousse'])
        vm = np.clip(np.rint(1.5 + (V - p.get('valeur', 4.)) * .5 + (hachage(np.floor(u * 30), np.floor(v * 30), 5) - .5) * 1.6), 0, len(mr) - 1).astype(int)
        rgb = np.where(m[..., None], mr[vm], rgb)
    if p.get('lave'):
        lr = rampe(*p['lave'])
        lv_ = fbm(u * 1.2, v * 1.2, 3, graine + 21)
        chaud = dans_joint & (lv_ > .5)
        vl = np.clip(np.rint((lv_ - .5) * 14 + tr), 0, len(lr) - 1).astype(int)
        rgb = np.where(chaud[..., None], lr[vl], rgb)
    if med:
        orr = rampe(*med.get('or', ['#6b3a1a', '#a8682a', '#dba040', '#f6d572', '#fff4c0']))
        ba = np.where(dl > .05, 1.2, np.where(dl < -.05, -1.2, 0))
        vo = np.clip(np.rint(2.2 + ba + (V - p.get('valeur', 4.)) * .4 + tr * .7), 0, len(orr) - 1).astype(int)
        rgb = np.where(anneau[..., None], orr[vo], rgb)

    # Voile de profondeur : vers le fond, la scène prend la couleur de l'air (pas de flou, trame ordonnée).
    if 'air' in p:
        air = hexa(p['air'])
        f = lisser(1 - y / h, p.get('air_debut', .8), 1.0) * p.get('air_force', .45)
        f = np.floor(f * 4 + tr * .9 + .5) / 4
        rgb = rgb * (1 - f[..., None]) + air * f[..., None]
    return rgb, dict(u=u, v=v, eh=eh, sd=sd, ident=ident, vc=vc)


def rampe(*couleurs):
    return np.stack([hexa(c) for c in couleurs])


def parsemer(rgb, info, p, graine=5):
    """Pétales, feuilles, braises, pièces… posés sur le sol, à l'échelle de la perspective."""
    e = p.get('parsemer')
    if not e:
        return rgb
    rng = np.random.default_rng(graine)
    h, w, _ = rgb.shape
    r = rampe(*e['rampe'])
    for _ in range(e.get('nombre', 900)):
        x = rng.uniform(0, w); y = h * rng.random() ** .8
        if abs(x - w / 2) < w * .16 and rng.random() < e.get('vide_centre', .6):
            continue
        k = (y + K) / (h + K)
        lx = max(2, int(round(e.get('taille', 5) * k * rng.uniform(.7, 1.25))))
        ly = max(1, int(round(lx * .55)))
        xi, yi = int(x), int(y)
        if not (0 <= yi < h - ly - 1 and 0 <= xi < w - lx - 1):
            continue
        a = rng.uniform(-.6, .6)
        yy, xx = np.mgrid[0:ly + 1, 0:lx + 1]
        cx, cy = lx / 2, ly / 2
        dx, dy = (xx - cx), (yy - cy)
        m = (dx / (lx / 2 + .01)) ** 2 + ((dy - dx * a * .5) / (ly / 2 + .3)) ** 2 <= 1
        couleur = np.where((dy - dx * a * .5) < 0, 2, 1)[..., None]
        couleur = np.where(couleur == 1, r[1], r[2])
        zone = rgb[yi:yi + ly + 1, xi:xi + lx + 1]
        zone[m] = couleur[m]
        # Ombre portée d'un pixel sous le pétale, éclat au bord éclairé.
        if yi + ly + 1 < h:
            bas = m[-1]
            rgb[yi + ly + 1, xi:xi + lx + 1][bas] = rgb[yi + ly + 1, xi:xi + lx + 1][bas] * .72
        rgb[yi + max(0, ly // 2 - 1), xi + lx // 2] = r[3]
    return rgb
