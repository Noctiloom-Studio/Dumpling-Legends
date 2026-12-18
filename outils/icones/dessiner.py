"""Dessins des icônes de l'interface (formes de base, repère 64 × 64), transformés en pixel art HD par pixeliser.py.

Langage des héros : silhouette franche cernée de prune, matières éclairées par le haut, laque rouge et or,
ornements du jeu (nuages porte-bonheur, nœuds chinois, houppes). Lancer : python3 outils/icones/pixeliser.py
"""
import os

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SORTIE = os.path.join(RACINE, 'assets', 'ui', 'icones')
TRAIT = '#1d1026'

MATIERES = {
    'or': ['#fff6c4', '#f8d66a', '#dc9a34', '#9a5a1e'],
    'acier': ['#ffffff', '#dfe3f2', '#9ea4c4', '#565a82'],
    'rouge': ['#ffb08a', '#f0583e', '#b42430', '#6e1024'],
    'bleu': ['#c8f0ff', '#56bef4', '#2270c8', '#143e86'],
    'vert': ['#e0ffa8', '#7cd450', '#30903c', '#175228'],
    'violet': ['#f4dcff', '#b878f4', '#6c36c4', '#3a1a7a'],
    'bois': ['#f6c28a', '#c07a40', '#7e4424', '#4a2216'],
    'parchemin': ['#fff8e2', '#f4dcaa', '#d6aa6a', '#a06a3a'],
    'rose': ['#ffe0ec', '#ff92ba', '#d44c86', '#8a1e52'],
    'glace': ['#ffffff', '#cff6ff', '#72d2f2', '#2c86c0'],
    'ombre': ['#d8b8ff', '#8452cc', '#3e1c70', '#1a0a30'],
    'terre': ['#f6d29a', '#c0844a', '#7e4c24', '#4a2a14'],
    'vent': ['#effff8', '#a4f2cc', '#40b88e', '#1a6a52'],
    'lune': ['#fffdf0', '#f8e8ae', '#d6b464', '#8a6a30'],
    'feu': ['#fff4b0', '#ffb43a', '#f05a1e', '#a8200e'],
    'foudre': ['#fffbe0', '#ffe45a', '#f0a81e', '#a8600e'],
    'prune': ['#8a6ab0', '#5a3a86', '#34205a', '#1d1026'],
    'blanc': ['#ffffff', '#f4eefc', '#cfc6e6', '#8e84b0'],
}


class Icone:
    def __init__(self, nom):
        self.nom = nom; self.defs = []; self.corps = []; self.n = 0

    def degrade(self, matiere, x1=0, y1=0, x2=0, y2=1, arrets=(0, .35, .75, 1)):
        self.n += 1
        ident = f'{self.nom}-{self.n}'
        c = MATIERES[matiere]
        st = ''.join(f'<stop offset="{o}" stop-color="{col}"/>' for o, col in zip(arrets, c))
        self.defs.append(f'<linearGradient id="{ident}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f'url(#{ident})'

    def radial(self, matiere, cx=.38, cy=.32, r=.75):
        self.n += 1
        ident = f'{self.nom}-{self.n}'
        c = MATIERES[matiere]
        st = ''.join(f'<stop offset="{o}" stop-color="{col}"/>' for o, col in zip((0, .3, .75, 1), c))
        self.defs.append(f'<radialGradient id="{ident}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f'url(#{ident})'

    def forme(self, balise, matiere=None, trait=3, remplissage=None, extra='', radial=False):
        f = remplissage or (self.radial(matiere) if radial else self.degrade(matiere))
        t = f' stroke="{TRAIT}" stroke-width="{trait}" stroke-linejoin="round" stroke-linecap="round"' if trait else ''
        self.corps.append(balise.replace('/>', f' fill="{f}"{t}{extra}/>', 1))

    def reflet(self, balise, opacite=.55):
        self.corps.append(balise.replace('/>', f' fill="#fff" opacity="{opacite}"/>', 1))

    def brut(self, s):
        self.corps.append(s)

    def svg(self):
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.corps)}</svg>')


def p(d):
    return f'<path d="{d}"/>'


# ------------------------------------------------------------------ dessins

def aventure(i):
    # Carte roulée, chemin pointillé et croix rouge.
    i.forme(p('M10 14 L26 9 L40 14 L54 9 L54 50 L40 55 L26 50 L10 55 Z'), 'parchemin')
    i.forme(p('M26 9 L26 50 M40 14 L40 55'), remplissage='none', trait=2)
    i.brut(f'<path d="M15 44 C22 40 20 30 30 30 S38 22 45 20" fill="none" stroke="#b42430" stroke-width="3" stroke-dasharray="3.5 3.5" stroke-linecap="round"/>')
    i.brut(f'<path d="M42 14 l8 8 M50 14 l-8 8" stroke="{TRAIT}" stroke-width="6" stroke-linecap="round"/>')
    i.brut('<path d="M42 14 l8 8 M50 14 l-8 8" stroke="#f0583e" stroke-width="3" stroke-linecap="round"/>')
    i.reflet(p('M13 17 L24 13.5 L24 22 L13 25 Z'), .35)


def pompon(i, x, y, longueur=12, cordon='#b42430'):
    """Cordon rouge, perle dorée et houppe : l'ornement des héros."""
    i.brut(f'<path d="M{x} {y} V{y+longueur*.45}" stroke="{TRAIT}" stroke-width="3.4" stroke-linecap="round"/><path d="M{x} {y} V{y+longueur*.45}" stroke="{cordon}" stroke-width="1.6" stroke-linecap="round"/>')
    i.forme(f'<circle cx="{x}" cy="{y+longueur*.5}" r="{longueur*.17+1}"/>', 'or', radial=True, trait=1.6)
    i.forme(f'<path d="M{x-longueur*.18} {y+longueur*.62} L{x+longueur*.18} {y+longueur*.62} L{x+longueur*.3} {y+longueur} L{x-longueur*.3} {y+longueur} Z"/>', 'rouge', trait=1.6)


def nuage_dore(i, x, y, s=1., couleur='#f8d66a'):
    """Nuage porte-bonheur (xiangyun) : deux volutes dorées."""
    d = f'M{x-7*s} {y+2*s} C{x-9*s} {y-3*s} {x-3*s} {y-5*s} {x-1*s} {y-1*s} C{x} {y-6*s} {x+7*s} {y-6*s} {x+7*s} {y-1*s} C{x+7*s} {y+2*s} {x+3*s} {y+3*s} {x+2*s} {y} M{x-7*s} {y+2*s} H{x+9*s}'
    i.brut(f'<path d="{d}" fill="none" stroke="{TRAIT}" stroke-width="{2.6*s+1.2}" stroke-linecap="round" stroke-linejoin="round"/>')
    i.brut(f'<path d="{d}" fill="none" stroke="{couleur}" stroke-width="{1.4*s+.4}" stroke-linecap="round" stroke-linejoin="round"/>')


def noeud_chinois(i, x, y, r=7):
    """Nœud chinois rouge : losange tressé et deux boucles."""
    i.forme(f'<path d="M{x} {y-r} L{x+r} {y} L{x} {y+r} L{x-r} {y} Z"/>', 'rouge', trait=2)
    i.brut(f'<path d="M{x-r*.5} {y-r*.5} L{x+r*.5} {y+r*.5} M{x+r*.5} {y-r*.5} L{x-r*.5} {y+r*.5}" stroke="#ffb08a" stroke-width="1.2"/>')
    for sg in (-1, 1):
        i.forme(f'<circle cx="{x+sg*r*1.25}" cy="{y-r*.3}" r="{r*.45}"/>', 'rouge', trait=1.8)


def cadeau(i):
    # Boîte laquée rouge, bande dorée, nœud chinois et houppes.
    i.forme('<rect x="10" y="26" width="44" height="30" rx="3"/>', 'rouge')
    i.forme('<rect x="7" y="19" width="50" height="11" rx="3"/>', 'rouge')
    i.forme('<rect x="28" y="19" width="8" height="37"/>', 'or', trait=2.2)
    i.forme('<rect x="7" y="27" width="50" height="3"/>', 'or', trait=0)
    nuage_dore(i, 19, 42, .8)
    nuage_dore(i, 45, 42, .8)
    noeud_chinois(i, 32, 15, 7)
    pompon(i, 26, 19, 12)
    pompon(i, 38, 19, 12)
    i.reflet('<rect x="10" y="21" width="12" height="2.4" rx="1.2"/>', .3)


def coffre(i):
    # Coffre laqué entrouvert : ferrures dorées, nuages porte-bonheur, lueur du butin.
    i.brut('<ellipse cx="32" cy="24" rx="22" ry="8" fill="#ffe68a" opacity=".5"/>')
    i.forme(p('M10 30 L54 30 L54 56 Q32 60 10 56 Z'), 'bois')
    i.forme(p('M8 30 C8 14 20 10 32 10 C44 10 56 14 56 30 Z'), 'rouge')
    nuage_dore(i, 32, 20, .9)
    i.forme('<rect x="6" y="27" width="52" height="7" rx="3"/>', 'or', trait=2.2)
    for x in (12, 52):
        i.forme(f'<path d="M{x-5} 34 H{x+5} V40 L{x} 44 L{x-5} 40 Z"/>' if x < 30 else f'<path d="M{x-5} 34 H{x+5} V40 L{x} 44 L{x-5} 40 Z"/>', 'or', trait=1.8)
    i.forme(p('M27 34 H37 V44 Q32 48 27 44 Z'), 'or', trait=2.2)
    i.brut('<circle cx="32" cy="39" r="2" fill="#5a2e12"/>')
    pompon(i, 32, 46, 11)
    i.forme('<circle cx="22" cy="24" r="3.4"/>', 'or', radial=True, trait=1.4)
    i.forme('<circle cx="43" cy="23" r="3"/>', 'or', radial=True, trait=1.4)
    i.forme(p('M52 6 l2 4.5 l4.5 2 l-4.5 2 l-2 4.5 l-2 -4.5 l-4.5 -2 l4.5 -2 Z'), 'or', trait=1.2)


def cristal(i):
    i.forme(p('M32 6 L52 22 L32 58 L12 22 Z'), 'violet')
    i.forme(p('M12 22 L52 22 L32 58 Z'), 'violet', trait=0, extra=' opacity=".55"')
    i.brut(f'<path d="M12 22 L52 22 M22 22 L32 6 L42 22 M22 22 L32 58 L42 22" fill="none" stroke="{TRAIT}" stroke-width="1.6" stroke-linejoin="round" opacity=".7"/>')
    i.reflet(p('M32 9 L40 21 L24 21 Z'), .6)
    i.reflet(p('M15 24 L22 24 L29 46 Z'), .35)
    i.reflet('<circle cx="47" cy="12" r="2.4"/>', .9)


def donjon(i):
    i.forme(p('M8 56 L8 22 Q8 8 32 8 Q56 8 56 22 L56 56 Z'), 'acier')
    i.forme(p('M18 56 L18 30 Q18 20 32 20 Q46 20 46 30 L46 56 Z'), remplissage='#120a1e')
    i.brut(f'<path d="M24 22 V56 M32 20 V56 M40 22 V56 M18 34 H46 M18 45 H46" stroke="#c0844a" stroke-width="2.4"/>')
    i.brut(f'<path d="M8 56 H56" stroke="{TRAIT}" stroke-width="3"/>')
    for x, y in ((12, 16), (26, 11), (40, 11), (52, 18)):
        i.brut(f'<path d="M{x-4} {y} h8" stroke="{TRAIT}" stroke-width="1.5" opacity=".45"/>')
    i.forme(p('M32 30 C26 36 28 42 32 44 C36 42 38 36 32 30 Z'), 'feu', trait=1.8)
    i.reflet(p('M12 22 Q12 12 28 11 L28 14 Q15 15 15 23 Z'), .5)


def el_eau(i):
    i.forme(p('M32 5 C22 20 12 30 12 40 A20 20 0 0 0 52 40 C52 30 42 20 32 5 Z'), 'bleu')
    i.reflet(p('M22 36 C22 30 26 24 29 20 C27 28 26 34 28 42 C25 42 22 40 22 36 Z'), .6)
    i.reflet('<circle cx="42" cy="44" r="3"/>', .4)


def el_feu(i):
    i.forme(p('M32 4 C36 16 50 22 50 38 A18 18 0 0 1 14 38 C14 28 20 24 22 16 C26 22 28 24 30 22 C32 16 30 10 32 4 Z'), 'feu')
    i.forme(p('M32 30 C36 36 42 40 42 46 A10 10 0 0 1 22 46 C22 40 28 36 32 30 Z'), 'foudre', trait=2)
    i.reflet(p('M20 34 C20 28 24 25 25 20 C26 27 23 31 24 38 Z'), .45)


def el_foudre(i):
    i.forme(p('M38 4 L14 36 L29 36 L22 60 L50 24 L34 24 L42 4 Z'), 'foudre')
    i.reflet(p('M36 8 L19 32 L25 32 L38 10 Z'), .6)


def el_glace(i):
    i.forme(p('M32 4 L40 22 L58 28 L40 36 L32 60 L24 36 L6 28 L24 22 Z'), 'glace')
    i.brut(f'<path d="M32 4 V60 M6 28 H58 M24 22 L40 36 M40 22 L24 36" stroke="#2c86c0" stroke-width="1.6" opacity=".7"/>')
    i.reflet(p('M32 9 L37 22 L32 27 L27 22 Z'), .7)
    i.reflet('<circle cx="49" cy="12" r="2.2"/>', .9)
    i.reflet('<circle cx="14" cy="48" r="1.6"/>', .8)


def el_lune(i):
    i.forme(p('M40 6 A26 26 0 1 0 58 42 A20 20 0 1 1 40 6 Z'), 'lune')
    i.reflet(p('M30 12 A20 20 0 0 0 14 28 A22 22 0 0 1 26 14 Z'), .6)
    i.forme(p('M48 12 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z'), 'or', trait=1.4)


def el_nature(i):
    i.forme(p('M10 54 C8 30 24 10 56 8 C56 36 40 56 10 54 Z'), 'vert')
    i.brut(f'<path d="M12 52 C24 40 34 30 48 16 M26 40 L26 28 M34 32 L44 32 M20 46 L14 38" fill="none" stroke="{TRAIT}" stroke-width="2.4" stroke-linecap="round"/>')
    i.brut('<path d="M12 52 C24 40 34 30 48 16" fill="none" stroke="#e0ffa8" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>')
    i.reflet(p('M16 40 C16 28 26 16 44 12 C34 18 24 26 19 40 Z'), .45)


def el_ombre(i):
    i.forme('<circle cx="32" cy="32" r="25"/>', 'ombre', radial=True)
    i.brut(f'<path d="M32 12 C46 12 52 26 44 34 C38 40 28 36 30 30 C31 26 36 26 37 29" fill="none" stroke="#d8b8ff" stroke-width="4" stroke-linecap="round"/>')
    i.brut(f'<path d="M32 52 C18 52 12 38 20 30 C26 24 36 28 34 34 C33 38 28 38 27 35" fill="none" stroke="#8452cc" stroke-width="4" stroke-linecap="round"/>')
    i.reflet(p('M16 22 A18 18 0 0 1 30 10 A22 22 0 0 0 19 26 Z'), .4)


def el_terre(i):
    i.forme(p('M4 54 L22 18 L30 30 L40 12 L60 54 Z'), 'terre')
    i.forme(p('M40 12 L46 24 L42 23 L38 28 L35 22 Z'), 'blanc', trait=2)
    i.forme(p('M22 18 L26 26 L22 25 L19 24 Z'), 'blanc', trait=2)
    i.brut(f'<path d="M30 30 L26 54 M40 12 L44 54" stroke="{TRAIT}" stroke-width="2" opacity=".5"/>')
    i.reflet(p('M8 52 L22 22 L24 26 L13 52 Z'), .35)


def el_vent(i):
    for d, m, e in (('M6 22 H40 A8 8 0 1 0 32 14', 'vent', 6), ('M6 34 H50 A8 8 0 1 1 42 42', 'vent', 6), ('M10 46 H28 A6 6 0 1 1 24 52', 'vent', 5)):
        i.brut(f'<path d="{d}" fill="none" stroke="{TRAIT}" stroke-width="{e + 4}" stroke-linecap="round"/>')
        i.brut(f'<path d="{d}" fill="none" stroke="#40b88e" stroke-width="{e}" stroke-linecap="round"/>')
        i.brut(f'<path d="{d}" fill="none" stroke="#a4f2cc" stroke-width="{e * .45}" stroke-linecap="round" transform="translate(0 -1.2)"/>')


def epee(i):
    i.forme(p('M44 6 L58 6 L58 20 L28 46 L18 36 Z'), 'acier')
    i.brut(f'<path d="M56 8 L24 40" stroke="#fff" stroke-width="2" opacity=".75"/>')
    i.forme(p('M12 30 L34 52 L30 56 L8 34 Z'), 'or')
    i.forme(p('M17 41 L23 47 L12 58 L6 52 Z'), 'bois')
    i.forme('<circle cx="8" cy="56" r="5"/>', 'or', radial=True)


def tete(i, cx, cy, r, bandeau='rouge', joues=True):
    """Tête de dumpling : chignon plissé, joues roses, yeux ronds."""
    k = r / 16
    i.forme(f'<path d="M{cx-16*k} {cy+10*k} C{cx-18*k} {cy-6*k} {cx-9*k} {cy-15*k} {cx} {cy-15*k} C{cx+9*k} {cy-15*k} {cx+18*k} {cy-6*k} {cx+16*k} {cy+10*k} Q{cx} {cy+16*k} {cx-16*k} {cy+10*k} Z"/>', 'blanc', trait=2.6)
    i.brut(f'<path d="M{cx-5*k} {cy-14*k} Q{cx} {cy-22*k} {cx+5*k} {cy-14*k} M{cx-2*k} {cy-15*k} Q{cx} {cy-19*k} {cx+2*k} {cy-15*k}" fill="none" stroke="{TRAIT}" stroke-width="{1.8}" stroke-linecap="round"/>')
    if bandeau:
        i.forme(f'<path d="M{cx-16.5*k} {cy-3*k} Q{cx} {cy-9*k} {cx+16.5*k} {cy-3*k} L{cx+16.5*k} {cy+1*k} Q{cx} {cy-5*k} {cx-16.5*k} {cy+1*k} Z"/>', bandeau, trait=1.8)
    i.brut(f'<ellipse cx="{cx-5*k}" cy="{cy+4*k}" rx="{1.9*k}" ry="{2.3*k}" fill="{TRAIT}"/><ellipse cx="{cx+5*k}" cy="{cy+4*k}" rx="{1.9*k}" ry="{2.3*k}" fill="{TRAIT}"/>')
    if joues:
        i.brut(f'<ellipse cx="{cx-10*k}" cy="{cy+8*k}" rx="{2.6*k}" ry="{1.5*k}" fill="#ff92ba"/><ellipse cx="{cx+10*k}" cy="{cy+8*k}" rx="{2.6*k}" ry="{1.5*k}" fill="#ff92ba"/>')
    i.reflet(f'<ellipse cx="{cx-8*k}" cy="{cy-8*k}" rx="{4*k}" ry="{2*k}" transform="rotate(-25 {cx-8*k} {cy-8*k})"/>', .85)


def equipe(i):
    # Trois têtes de dumpling : le symbole de l'équipe.
    tete(i, 14, 30, 11, bandeau='bleu', joues=False)
    tete(i, 50, 30, 11, bandeau='vert', joues=False)
    tete(i, 32, 42, 15, bandeau='rouge')


def etoile(i):
    i.forme(p('M32 4 L40 22 L60 24 L45 37 L49 57 L32 47 L15 57 L19 37 L4 24 L24 22 Z'), 'or')
    i.reflet(p('M32 10 L37 23 L32 30 L22 26 L27 22 Z'), .6)


def fleche(i):
    i.forme(p('M20 8 L46 32 L20 56 L14 50 L34 32 L14 14 Z'), 'or')
    i.reflet(p('M20 12 L40 31 L36 31 L18 14 Z'), .5)


def heros(i):
    # Visage de dumpling au bandeau rouge.
    i.forme(p('M8 52 C6 30 18 12 32 12 C46 12 58 30 56 52 Q32 58 8 52 Z'), 'blanc')
    i.brut(f'<path d="M24 14 Q32 4 40 14 M28 13 Q32 8 36 13" fill="none" stroke="{TRAIT}" stroke-width="2.2" stroke-linecap="round"/>')
    i.forme('<path d="M9 30 Q32 22 55 30 L55 37 Q32 29 9 37 Z"/>', 'rouge', trait=2.4)
    i.forme('<circle cx="32" cy="30" r="5"/>', 'or', trait=2)
    i.brut(f'<path d="M20 42 l7 -3 M44 42 l-7 -3" stroke="{TRAIT}" stroke-width="2.6" stroke-linecap="round"/>')
    i.brut(f'<ellipse cx="23" cy="45" rx="2.6" ry="3" fill="{TRAIT}"/><ellipse cx="41" cy="45" rx="2.6" ry="3" fill="{TRAIT}"/>')
    i.brut('<ellipse cx="16" cy="49" rx="3.4" ry="2" fill="#ff92ba"/><ellipse cx="48" cy="49" rx="3.4" ry="2" fill="#ff92ba"/>')
    i.brut(f'<path d="M29 50 Q32 53 35 50" fill="none" stroke="{TRAIT}" stroke-width="2" stroke-linecap="round"/>')
    i.reflet('<ellipse cx="20" cy="21" rx="5" ry="2.6" transform="rotate(-25 20 21)"/>', .85)


def invocation(i):
    # Orbe d'invocation sur un socle doré, tourbillon intérieur.
    for (x, r) in ((20, -.5), (44, .5), (32, 0)):
        i.forme(f'<path d="M32 58 C{x-10} 54 {x-8} 44 {x} 42 C{x+8} 44 {x+10} 54 32 58 Z"/>', 'rose', trait=2.2)
    i.forme('<rect x="16" y="54" width="32" height="6" rx="3"/>', 'or', trait=2.2)
    i.forme('<circle cx="32" cy="28" r="19"/>', 'violet', radial=True)
    i.brut('<path d="M32 14 C42 14 46 24 40 30 C35 35 27 31 30 26" fill="none" stroke="#f4dcff" stroke-width="3.2" stroke-linecap="round"/>')
    i.brut('<path d="M32 42 C22 42 18 32 24 26 C29 21 37 25 34 30" fill="none" stroke="#b878f4" stroke-width="3.2" stroke-linecap="round"/>')
    i.reflet('<ellipse cx="24" cy="19" rx="6" ry="3.4" transform="rotate(-30 24 19)"/>', .8)
    i.forme(p('M54 6 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z'), 'or', trait=1.4)


def menu(i):
    for y in (14, 29, 44):
        i.forme(f'<rect x="10" y="{y}" width="44" height="8" rx="4"/>', 'or', trait=2.6)
        i.reflet(f'<rect x="14" y="{y+1.5}" width="20" height="2" rx="1"/>', .6)


def missions(i):
    # Rouleau de parchemin, baguettes laquées, sceau rouge validé.
    i.forme('<rect x="12" y="8" width="38" height="48" rx="3"/>', 'parchemin')
    i.forme('<rect x="8" y="5" width="46" height="7" rx="3.5"/>', 'rouge', trait=2.2)
    i.forme('<rect x="8" y="52" width="46" height="7" rx="3.5"/>', 'rouge', trait=2.2)
    for x in (6, 56):
        i.forme(f'<circle cx="{x}" cy="8.5" r="3.4"/>', 'or', radial=True, trait=1.6)
        i.forme(f'<circle cx="{x}" cy="55.5" r="3.4"/>', 'or', radial=True, trait=1.6)
    for y in (19, 27, 35):
        i.brut(f'<path d="M18 {y} H42" stroke="#8a5a30" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>')
    i.forme('<rect x="34" y="34" width="20" height="20" rx="3" transform="rotate(-8 44 44)"/>', 'rouge', trait=2.4)
    i.brut('<rect x="37" y="37" width="14" height="14" rx="2" transform="rotate(-8 44 44)" fill="none" stroke="#ffb08a" stroke-width="1.2"/>')
    i.brut('<path d="M38 44 L42 48 L50 38" fill="none" stroke="#fff6c4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')


def pause(i):
    for x in (14, 36):
        i.forme(f'<rect x="{x}" y="10" width="14" height="44" rx="5"/>', 'or')
        i.reflet(f'<rect x="{x+3}" y="14" width="3.4" height="18" rx="1.7"/>', .6)


def piece(i):
    # Pièce d'or ronde à trou carré, enfilée sur un cordon rouge noué.
    i.brut(f'<path d="M32 32 C40 40 46 46 52 50" fill="none" stroke="{TRAIT}" stroke-width="4.2" stroke-linecap="round"/><path d="M32 32 C40 40 46 46 52 50" fill="none" stroke="#b42430" stroke-width="2.2" stroke-linecap="round"/>')
    i.forme('<circle cx="29" cy="29" r="23"/>', 'or', radial=True)
    i.brut('<circle cx="29" cy="29" r="17.5" fill="none" stroke="#9a5a1e" stroke-width="2"/>')
    i.forme('<rect x="23" y="23" width="12" height="12" rx="1.2"/>', remplissage='#5a2e12', trait=2.2)
    for (x, y) in ((29, 15.5), (29, 42.5), (15.5, 29), (42.5, 29)):
        i.brut(f'<path d="M{x-2.4} {y} h4.8 M{x} {y-2.4} v4.8" stroke="#9a5a1e" stroke-width="1.6"/>')
    noeud_chinois(i, 50, 48, 4.5)
    pompon(i, 50, 52, 10)
    i.reflet(p('M12 24 A17 17 0 0 1 24 12 A20 20 0 0 0 16 26 Z'), .4)


def raid(i):
    # Masque d'oni : cornes dorées, visage rouge, crocs.
    i.forme(p('M14 22 C8 14 8 6 12 2 C14 10 18 14 22 16 Z'), 'or', trait=2.6)
    i.forme(p('M50 22 C56 14 56 6 52 2 C50 10 46 14 42 16 Z'), 'or', trait=2.6)
    i.forme(p('M10 28 C10 14 22 10 32 10 C42 10 54 14 54 28 C54 44 46 58 32 58 C18 58 10 44 10 28 Z'), 'rouge')
    i.brut(f'<path d="M16 26 L28 31 M48 26 L36 31" stroke="{TRAIT}" stroke-width="4" stroke-linecap="round"/>')
    i.forme(p('M18 31 L28 34 L24 38 Z'), 'foudre', trait=1.6)
    i.forme(p('M46 31 L36 34 L40 38 Z'), 'foudre', trait=1.6)
    i.forme(p('M20 44 Q32 52 44 44 Q32 48 20 44 Z'), remplissage='#2a0a14', trait=2.4)
    i.forme(p('M23 45 L26 52 L28 46 Z'), 'blanc', trait=1.4)
    i.forme(p('M41 45 L38 52 L36 46 Z'), 'blanc', trait=1.4)
    i.reflet(p('M16 22 C18 16 24 13 30 13 C24 16 20 19 18 25 Z'), .45)


def reglages(i):
    dents = []
    import math
    for k in range(16):
        a = k * math.pi / 8
        r = 27 if k % 2 == 0 else 21
        for da in (-.13, .13):
            dents.append((32 + r * math.cos(a + da), 32 + r * math.sin(a + da)))
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in dents) + ' Z'
    i.forme(p(d), 'acier')
    i.forme('<circle cx="32" cy="32" r="9"/>', remplissage='#2a1a3e', trait=3)
    i.brut(f'<circle cx="32" cy="32" r="15" fill="none" stroke="#9ea4c4" stroke-width="2"/>')
    i.reflet(p('M14 24 A20 20 0 0 1 26 13 L27 17 A16 16 0 0 0 18 26 Z'), .7)


def retour(i):
    i.forme(p('M26 8 L4 28 L26 48 L26 36 C40 36 50 40 58 54 C58 34 46 20 26 20 Z'), 'or')
    i.reflet(p('M24 13 L10 27 L14 27 L24 18 Z'), .55)


def role_archer(i):
    i.brut(f'<path d="M16 6 Q52 32 16 58" fill="none" stroke="{TRAIT}" stroke-width="9" stroke-linecap="round"/>')
    i.brut('<path d="M16 6 Q52 32 16 58" fill="none" stroke="#c07a40" stroke-width="5" stroke-linecap="round"/>')
    i.brut('<path d="M16 6 Q52 32 16 58" fill="none" stroke="#f6c28a" stroke-width="1.6" stroke-linecap="round" transform="translate(-1 0)"/>')
    i.brut(f'<path d="M16 6 L16 58" stroke="#e8e0f4" stroke-width="1.6"/>')
    i.brut(f'<path d="M8 32 H50" stroke="{TRAIT}" stroke-width="6" stroke-linecap="round"/><path d="M8 32 H50" stroke="#dfe3f2" stroke-width="2.6" stroke-linecap="round"/>')
    i.forme(p('M60 32 L48 25 L50 32 L48 39 Z'), 'acier', trait=2.4)
    i.forme(p('M10 32 L4 26 L8 26 L14 32 L8 38 L4 38 Z'), 'rouge', trait=2)


def role_assassin(i):
    for s in (1, -1):
        tr = '' if s == 1 else ' transform="matrix(-1 0 0 1 64 0)"'
        i.brut(f'<g{tr}>')
        i.forme(p('M50 4 L56 10 L26 40 L20 34 Z'), 'acier', trait=2.6)
        i.forme(p('M16 32 L28 44 L25 47 L13 35 Z'), 'prune', trait=2.4)
        i.forme(p('M20 41 L23 44 L12 56 L8 52 Z'), 'ombre', trait=2.4)
        i.brut('</g>')


def role_boss(i):
    i.forme(p('M6 48 L10 16 L22 30 L32 8 L42 30 L54 16 L58 48 Z'), 'or')
    i.forme('<rect x="6" y="46" width="52" height="10" rx="3"/>', 'or')
    i.forme('<circle cx="32" cy="38" r="5"/>', 'rouge', radial=True, trait=2)
    i.forme('<circle cx="17" cy="40" r="3.2"/>', 'bleu', radial=True, trait=1.8)
    i.forme('<circle cx="47" cy="40" r="3.2"/>', 'vert', radial=True, trait=1.8)
    i.reflet(p('M12 22 L20 32 L12 44 Z'), .4)


def role_combattant(i):
    # Poing serré bandé de rouge.
    i.forme(p('M14 28 C14 20 20 18 24 20 C24 14 30 12 34 16 C36 12 42 12 44 17 C48 15 54 18 52 26 L52 40 C52 52 44 58 32 58 C20 58 14 50 14 40 Z'), 'terre')
    i.brut(f'<path d="M24 20 L24 32 M34 16 L34 32 M44 17 L44 32" stroke="{TRAIT}" stroke-width="2.4" stroke-linecap="round"/>')
    i.forme(p('M14 40 C20 36 44 36 52 40 L52 48 C44 44 20 44 14 48 Z'), 'rouge', trait=2.4)
    i.reflet(p('M18 26 C18 22 21 21 23 22 L23 30 L18 32 Z'), .5)


def role_gardien(i):
    i.forme(p('M32 4 L56 12 C56 36 48 50 32 60 C16 50 8 36 8 12 Z'), 'bleu')
    i.forme(p('M32 12 L48 17 C48 34 42 44 32 51 C22 44 16 34 16 17 Z'), 'acier', trait=2.4)
    i.forme(p('M32 20 L36 28 L44 29 L38 35 L40 43 L32 39 L24 43 L26 35 L20 29 L28 28 Z'), 'or', trait=2)
    i.reflet(p('M12 14 L30 8 L30 12 L15 17 C15 28 17 36 20 42 C14 36 12 26 12 14 Z'), .45)


def role_mage(i):
    i.brut(f'<path d="M20 60 L38 24" stroke="{TRAIT}" stroke-width="8" stroke-linecap="round"/>')
    i.brut('<path d="M20 60 L38 24" stroke="#c07a40" stroke-width="4" stroke-linecap="round"/>')
    i.forme(p('M30 26 C28 14 36 6 44 8 C52 10 56 18 52 26 L46 22 C48 18 46 14 42 14 C38 14 36 20 38 26 Z'), 'or', trait=2.4)
    i.forme('<circle cx="44" cy="22" r="8"/>', 'violet', radial=True, trait=2.6)
    i.reflet('<circle cx="41.5" cy="19.5" r="2.4"/>', .85)
    for (x, y, r) in ((14, 18, 4), (56, 42, 3.4), (22, 36, 2.6)):
        i.forme(f'<path d="M{x} {y-r*1.6} L{x+r*.5} {y-r*.5} L{x+r*1.6} {y} L{x+r*.5} {y+r*.5} L{x} {y+r*1.6} L{x-r*.5} {y+r*.5} L{x-r*1.6} {y} L{x-r*.5} {y-r*.5} Z"/>', 'foudre', trait=1.4)


def role_soigneur(i):
    i.forme(p('M32 58 C10 42 4 30 6 20 C8 8 24 6 32 18 C40 6 56 8 58 20 C60 30 54 42 32 58 Z'), 'rose')
    i.forme('<path d="M27 22 H37 V30 H45 V40 H37 V48 H27 V40 H19 V30 H27 Z"/>', 'blanc', trait=2.4)
    i.reflet(p('M12 18 C14 12 22 12 26 18 C20 16 15 18 13 24 Z'), .7)


def sac(i):
    # Bourse de soie brodée de nuages dorés, cordon serré et houppes.
    i.forme(p('M14 32 C9 46 14 58 32 58 C50 58 55 46 50 32 C46 24 18 24 14 32 Z'), 'violet')
    i.forme(p('M21 26 C17 18 22 10 27 14 C29 8 35 8 37 14 C42 10 47 18 43 26 Z'), 'violet', trait=2.4)
    i.forme('<rect x="18" y="23" width="28" height="6" rx="3"/>', 'or', trait=2.2)
    nuage_dore(i, 32, 43, 1.0)
    pompon(i, 21, 27, 13)
    pompon(i, 43, 27, 13)
    i.reflet(p('M18 36 C17 42 18 47 21 51 C19 45 19 40 21 35 Z'), .3)


def son(i):
    i.forme(p('M8 24 L20 24 L34 10 L34 54 L20 40 L8 40 Z'), 'or')
    for r, e in ((12, 5), (22, 5)):
        d = f'M{40} {32 - r * .7} A{r} {r} 0 0 1 {40} {32 + r * .7}'
        i.brut(f'<path d="{d}" fill="none" stroke="{TRAIT}" stroke-width="{e + 4}" stroke-linecap="round"/>')
        i.brut(f'<path d="{d}" fill="none" stroke="#f8d66a" stroke-width="{e}" stroke-linecap="round"/>')
    i.reflet(p('M11 27 L19 27 L31 15 L31 20 L20 30 L11 30 Z'), .5)


DESSINS = {
    'aventure': aventure, 'cadeau': cadeau, 'coffre': coffre, 'cristal': cristal, 'donjon': donjon,
    'el-eau': el_eau, 'el-feu': el_feu, 'el-foudre': el_foudre, 'el-glace': el_glace, 'el-lune': el_lune,
    'el-nature': el_nature, 'el-ombre': el_ombre, 'el-terre': el_terre, 'el-vent': el_vent,
    'epee': epee, 'equipe': equipe, 'etoile': etoile, 'fleche': fleche, 'heros': heros, 'invocation': invocation,
    'menu': menu, 'missions': missions, 'pause': pause, 'piece': piece, 'raid': raid, 'reglages': reglages, 'retour': retour,
    'role-archer': role_archer, 'role-assassin': role_assassin, 'role-boss': role_boss, 'role-combattant': role_combattant,
    'role-gardien': role_gardien, 'role-mage': role_mage, 'role-soigneur': role_soigneur, 'sac': sac, 'son': son,
}

if __name__ == '__main__':
    # Les icônes du jeu sont produites en pixel art par pixeliser.py à partir de ces dessins.
    import runpy
    runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pixeliser.py'), run_name='__main__')
