"""Generates ABKHAS (أبخص) brand SVGs (original geometric construction, no fonts). Run: python design/tools/build_brand.py"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'frontend' / 'assets' / 'brand'
OUT.mkdir(parents=True, exist_ok=True)
T = json.loads((ROOT / 'design' / 'tokens.json').read_text())['color']
G, GOLD, SAND, INK, BURG, SKY = T['green']['value'], T['gold']['value'], T['sand']['value'], T['ink']['value'], T['burgundy']['value'], T['sky']['value']

AR = '''<path d="M292,48 L292,112"/><path d="M300,14 C290,6 278,16 286,26 C290,30 298,28 306,24" stroke-width="8"/>
<path d="M258,92 L258,112 L206,112 C206,94 196,82 176,80 L214,80"/>
<path d="M206,112 L150,112 C150,84 120,74 102,86 C88,96 96,112 116,112 L150,112"/>
<path d="M96,104 C88,146 44,152 30,124 C26,114 28,104 34,98"/>'''
# ب dot (letter colour) + خ dot = the brand's gold diamond
DOT = '<path d="M232,128 l11,11 l-11,11 l-11,-11 z" fill="{ink}"/><path d="M192,34 l13,13 l-13,13 l-13,-13 z" fill="{c}"/>'
# Latin ABKHAS, stroked geometric capitals, cap height 40, starting at x0
def latin(x0, y0, s=1.0):
    L = {'A': 'M0,40 L15,0 L30,40 M6,26 L24,26', 'B': 'M0,0 L0,40 L16,40 C30,40 30,20 16,20 L0,20 M0,0 L14,0 C26,0 26,20 14,20',
         'K': 'M0,0 L0,40 M26,0 L2,22 M9,16 L27,40', 'H': 'M0,0 L0,40 M26,0 L26,40 M0,20 L26,20',
         'S': 'M25,6 C20,-1 2,-1 2,10 C2,21 26,17 26,30 C26,42 5,42 0,34'}
    w = {'A': 30, 'B': 26, 'K': 27, 'H': 26, 'S': 26}
    x, parts = x0, []
    for ch in 'ABKHAS':
        parts.append(f'<path transform="translate({x:.1f},{y0}) scale({s})" d="{L[ch]}"/>')
        x += (w[ch] + 16) * s
    return ''.join(parts), x
def g(stroke, width=17):
    return f'<g fill="none" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round">'
def svg(vb, body, title='أبخص | ABKHAS'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img"><title>{title}</title>{body}</svg>\n'

files = {}
for name, ink, dot in [('wordmark', G, GOLD), ('wordmark-light', SAND, GOLD), ('wordmark-mono', INK, INK), ('wordmark-mono-white', '#FFFFFF', '#FFFFFF')]:
    files[f'{name}.svg'] = svg('0 0 320 175', g(ink, 16) + AR + '</g>' + DOT.format(c=dot, ink=ink))
# lockup: Arabic wordmark + divider + latin
for name, ink, dot, sub in [('lockup', G, GOLD, INK), ('lockup-light', SAND, GOLD, SAND), ('lockup-mono', INK, INK, INK)]:
    lat, end = latin(380, 78, 0.9)
    files[f'{name}.svg'] = svg(f'0 0 {end + 4:.0f} 175', g(ink, 16) + AR + '</g>' + DOT.format(c=dot, ink=ink) +
        f'<path d="M340,52 L340,150" stroke="{dot}" stroke-width="4"/>' + g(sub, 7) + lat + '</g>')
# brand icon: noon bowl + diamond on green tile
NOON = '<path d="M80,44 C66,38 50,38 38,44 M54,42 C34,50 28,70 40,82 C50,92 66,92 80,88"/>'
icon = lambda bg, fg, dot, r=22: (f'<rect width="112" height="112" rx="{r}" fill="{bg}"/>' if bg else '') + \
    f'<g transform="translate(0,6)">{g(fg, 12)}{NOON}</g><path d="M58,10 l10,10 l-10,10 l-10,-10 z" fill="{dot}"/></g>'
files['icon.svg'] = svg('0 0 112 112', icon(G, SAND, GOLD))
files['icon-dark.svg'] = svg('0 0 112 112', icon(INK, SAND, GOLD))
files['icon-mono.svg'] = svg('0 0 112 112', icon(None, INK, INK))
files['favicon.svg'] = svg('0 0 112 112', icon(G, SAND, GOLD, 26))
# loading mark: icon with animated diamond (CSS inside, honours reduced motion)
files['loader.svg'] = svg('0 0 112 112', '<style>@keyframes p{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}'
    '.d{animation:p 1.4s ease-in-out infinite;transform-origin:center}@media (prefers-reduced-motion:reduce){.d{animation:none}}</style>' +
    f'<g transform="translate(0,6)">{g(G, 12)}{NOON}</g></g><path class="d" d="M58,10 l10,10 l-10,10 l-10,-10 z" fill="{GOLD}"/>')
for k, v in files.items():
    (OUT / k).write_text(v, encoding='utf-8')
print('wrote', len(files), 'files to', OUT)
