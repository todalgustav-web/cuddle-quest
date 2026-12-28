"""Turn the character picture into pixel-art layers.
GRID is the character grid in pixels. Change it here and in src/game.js."""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
GRID = 128
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'build')
os.makedirs(OUT, exist_ok=True)
U = 4                                  # working upscale
SRC_W, FEET = 374, 230                 # picture width, y of the feet
PAL = {1: (181, 167, 154), 2: (78, 38, 3), 3: (99, 90, 82)}   # body, outline, stripes

im = Image.open(os.path.join(ROOT, 'src/character.jpg')).convert('RGB')
im = im.resize((im.width * U, im.height * U), Image.LANCZOS)
a = np.pad(np.asarray(im).astype(np.int16), ((U, U), (U, U), (0, 0)), constant_values=255)
lum = a.mean(2)
lab, _ = nd.label(lum > 160)
outside = (lab == lab[0, 0])
# the picture's paper also shows between the whiskers and in other closed gaps
outside |= nd.binary_opening((a.min(2) > 235), iterations=2)
cols = np.array([PAL[1], PAL[2], PAL[3]])
d = ((a[:, :, None, :] - cols) ** 2).sum(3)
L = d.argmin(2) + 1
gray = nd.binary_opening(L == 3, iterations=6)
gray = nd.binary_dilation(gray, iterations=2) & (L == 3)
two = d[:, :, :2].argmin(2) + 1
L = np.where(gray, 3, two)
near = nd.distance_transform_edt(~outside)
L[(near < 2.0 * U)] = 2
L[outside] = 0
L = L[U:-U, U:-U].astype(np.uint8)
# drop stray dots
for v in (1, 2, 3):
    c, n = nd.label(L == v)
    if n:
        s = nd.sum(L == v, c, range(1, n + 1))
        for i, z in enumerate(s):
            if z < 60 * U: L[c == i + 1] = 1 if v == 3 else (2 if v == 1 else 0)

def box(x0, y0, x1, y1): return (slice(int(y0 * U), int(y1 * U)), slice(int(x0 * U), int(x1 * U)))
for b in ((62, 51, 85, 74), (129, 51, 152, 74), (91, 52, 123, 76)): L[box(*b)] = 1   # the game draws the face

def poly(pts):
    m = Image.new('1', (L.shape[1], L.shape[0])); ImageDraw.Draw(m).polygon([(x * U, y * U) for x, y in pts], fill=1)
    return np.asarray(m)
tail_m = poly([(313, 97), (317.5, 97), (330, 60), (374, 50), (374, 140), (318, 132), (314, 125)])
tail = np.where(tail_m, L, 0).astype(np.uint8)
body = np.where(poly([(318, 97.5), (330, 60), (374, 50), (374, 140), (320, 131)]), 0, L).astype(np.uint8)
body[poly([(313, 97), (318, 97), (319.6, 114), (319.6, 131), (314, 131), (313.8, 114)])] = 2

def grid(lbl, g):
    """Majority vote down to a g x g frame with the feet at the bottom."""
    s = SRC_W * U / g; K = 5
    ys = (FEET * U) - (g - 1 - np.arange(g))[:, None] * s + (np.arange(K) + .5) / K * s - s
    xs = np.arange(g)[:, None] * s + (np.arange(K) + .5) / K * s
    yi, xi = ys.ravel().astype(int), xs.ravel().astype(int)
    ok = (yi >= 0) & (yi < lbl.shape[0]); xi = xi.clip(0, lbl.shape[1] - 1)
    p = np.zeros((g * K, g * K), np.uint8); p[ok] = lbl[yi[ok]][:, xi]
    p = p.reshape(g, K, g, K).transpose(0, 2, 1, 3).reshape(g, g, K * K)
    votes = np.stack([(p == v).sum(2) for v in range(4)], 2).astype(float); votes[:, :, 2] *= 1.25
    return votes.argmax(2)

def rgba(ix):
    o = np.zeros(ix.shape + (4,), np.uint8)
    for v, c in PAL.items(): o[ix == v] = c + (255,)
    # one row of shade along the belly, one of light on the back, for a pixel-art look
    return o

BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16

def noise(g, cell, seed):
    r = np.random.default_rng(seed).random((g // cell[1] + 3, g // cell[0] + 3))
    return nd.zoom(r, (cell[1], cell[0]), order=1)[:g, :g]

def shade(ix, g, full=True):
    """Light the flat drawing as if it were a round, furry body: light comes from the upper left."""
    o = rgba(ix); solid = ix > 0
    d = nd.distance_transform_edt(np.pad(solid, 1))[1:-1, 1:-1]; R = g * (.30 if full else .05)
    h = np.sqrt(np.clip(1 - (1 - np.clip(d / R, 0, 1)) ** 2, 0, 1)) * R
    h = nd.gaussian_filter(h, g * .02)
    gy, gx = np.gradient(h); n = np.sqrt(gx ** 2 + gy ** 2 + 1)
    light = (gx * .42 + gy * .70 + .62) / n                      # normal . light
    fur = noise(g, (max(1, g // 64), max(2, g // 22)), 3) - .5   # short vertical strands
    v = light + fur * .16 + (BAYER[np.mgrid[:g, :g][0] % 4, np.mgrid[:g, :g][1] % 4] - .5) * .13
    tone = np.select([v > .84, v > .40, v > .12], [0, 1, 2], 3)
    for part, cols in ((1, [(206, 193, 181), (181, 167, 154), (160, 145, 134), (139, 124, 116)]),
                       (3, [(122, 112, 103), (99, 90, 82), (84, 75, 69), (72, 62, 58)])):
        for t, c in enumerate(cols): o[(ix == part) & (tone == t)] = c + (255,)
    return o

for g in (GRID, 48):   # portraits, and the cat walking in the world
    Image.fromarray(shade(grid(body, g), g)).save(f'{OUT}/body{g}.png')
    strip = Image.new('RGBA', (g * 5, g))
    for i, ang in enumerate((-16, -8, 0, 8, 16)):
        t = Image.fromarray(tail).rotate(ang, Image.NEAREST, center=(316 * U, 114 * U))
        strip.paste(Image.fromarray(shade(grid(np.asarray(t), g), g, False)), (i * g, 0))
    strip.save(f'{OUT}/tail{g}.png')
