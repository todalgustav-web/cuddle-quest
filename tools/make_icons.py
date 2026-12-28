"""App icons for the website, from the cat sprite."""
import os
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); G = 128; s = G / 374
c = Image.open(f'{R}/build/tail{G}.png').crop((2 * G, 0, 3 * G, G)); c.alpha_composite(Image.open(f'{R}/build/body{G}.png'))
d = ImageDraw.Draw(c); ink = (78, 38, 3, 255); y = lambda v: round(G - 230 * s + v * s)
for x in (73.5, 140.5):
    x0, y0 = round(x * s - 2.5), y(62.5) - 2
    d.rectangle([x0 + 1, y0, x0 + 3, y0 + 4], fill=ink); d.rectangle([x0, y0 + 1, x0 + 4, y0 + 3], fill=ink)
x0, y0 = round(107 * s - 3.5), y(61)
for j, r in enumerate(('...#...', '#..#..#', '.##.##.')):
    for i, k in enumerate(r):
        if k == '#': d.point((x0 + i, y0 + j), fill=ink)
# a round friendship heart above the cat, on meadow green
b = Image.new('RGBA', (170, 170), (134, 200, 112, 255)); e = ImageDraw.Draw(b)
for i, k in enumerate(('.oo.oo.', 'o-ooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...')):
    for j, q in enumerate(k):
        if q != '.': e.rectangle([64 + j * 6, 16 + i * 6, 69 + j * 6, 21 + i * 6], fill=(255, 217, 224) if q == '-' else (255, 95, 128))
e.ellipse([30, 134, 140, 150], fill=(96, 152, 92)); b.alpha_composite(c.crop((0, 48, 128, 128)), (22, 66))
os.makedirs(f'{R}/site', exist_ok=True)
for z in (180, 192, 512): b.resize((z, z), Image.NEAREST).convert('RGB').save(f'{R}/site/icon-{z}.png')
