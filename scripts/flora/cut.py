"""Cut single leaves, twigs and blades out of the CC0 photographs listed in
public/NOTICES.txt and lay them out on one specimen sheet for bake.ts.

usage: python3 -I cut.py DOWNLOADS OUT
DOWNLOADS holds LeafSetNNN/ folders from ambientCG and one folder per Poly
Haven model with its 1k textures. Every specimen is turned so it grows up.
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
CELL = 256


def gray(path, size=None):
    im = Image.open(path)
    a = np.asarray(im).astype(np.float32)
    if a.ndim == 3:
        a = a[..., 0]
    a /= 65535 if a.max() > 255 else 255
    return a


def load(kind, name):
    if kind == 'ambient':
        base = src / name / f'{name}_1K-JPG_'
        rgb, nor = (Image.open(f'{base}{k}.jpg').convert('RGB') for k in ('Color', 'NormalGL'))
        alpha = gray(f'{base}Opacity.jpg')
    else:
        folder, stem, mask = name
        rgb = Image.open(src / folder / 'textures' / f'{stem}_diff_1k.jpg').convert('RGB')
        nor = Image.open(src / folder / 'textures' / f'{stem}_nor_gl_1k.jpg').convert('RGB')
        alpha = gray(src / folder / mask)
    c = (np.asarray(rgb).astype(np.float32) / 255) ** 2.2
    n = np.asarray(nor).astype(np.float32) / 127.5 - 1
    return c, n, alpha


def islands(alpha, least):
    """Connected regions of the mask, largest first in reading order."""
    m = alpha > 0.5
    seen = np.zeros_like(m)
    h, w = m.shape
    found = []
    for y in range(0, h, 6):
        for x in range(0, w, 6):
            if not m[y, x] or seen[y, x]:
                continue
            q, pts = deque([(y, x)]), []
            seen[y, x] = True
            while q:
                j, i = q.popleft()
                pts.append((j, i))
                for a, b in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                    if 0 <= a < h and 0 <= b < w and m[a, b] and not seen[a, b]:
                        seen[a, b] = True
                        q.append((a, b))
            if len(pts) > least:
                p = np.array(pts)
                found.append((p[:, 0].min(), p[:, 1].min(), p[:, 0].max() + 1, p[:, 1].max() + 1, p))
    return found


def turned(c, n, a, quarter):
    """Rotate counter-clockwise by quarter turns, vectors included."""
    c, n, a = (np.rot90(v, quarter).copy() for v in (c, n, a))
    for _ in range(quarter % 4):
        x, y = n[..., 0].copy(), n[..., 1].copy()
        n[..., 0], n[..., 1] = -y, x
    return c, n, a


specimens = {}


def add(kind, c, n, a, quarter):
    c, n, a = turned(c, n, a, quarter)
    specimens.setdefault(kind, []).append((c, n, a))


def alone(m):
    """Only the largest region of a crop, with narrow gaps bridged."""
    wide = m.copy()
    for _ in range(2):
        wide = np.maximum.reduce([wide, np.roll(wide, 1, 0), np.roll(wide, -1, 0), np.roll(wide, 1, 1), np.roll(wide, -1, 1)])
    best = max(islands(wide, 60), key=lambda f: len(f[4]))[4]
    keep = np.zeros_like(m)
    keep[best[:, 0], best[:, 1]] = 1
    return m * keep


def cut(kind, source, quarter=0, least=2500, pick=None, boxes=None):
    c, n, a = load(*source)
    if boxes:
        for x0, y0, x1, y1 in boxes:
            m = alone(a[y0:y1, x0:x1] * (a[y0:y1, x0:x1] > 0.3))
            add(kind, c[y0:y1, x0:x1], n[y0:y1, x0:x1], m, quarter)
        return
    found = islands(a, least)
    for k, (y0, x0, y1, x1, p) in enumerate(found):
        if pick and k not in pick:
            continue
        keep = np.zeros_like(a)
        keep[p[:, 0], p[:, 1]] = 1
        # Grow the region by two pixels so that its soft rim survives.
        for _ in range(2):
            keep = np.maximum.reduce(
                [keep, np.roll(keep, 1, 0), np.roll(keep, -1, 0), np.roll(keep, 1, 1), np.roll(keep, -1, 1)]
            )
        y0, x0, y1, x1 = max(0, y0 - 3), max(0, x0 - 3), y1 + 3, x1 + 3
        s = np.s_[y0:y1, x0:x1]
        add(kind, c[s], n[s], (a * keep)[s], quarter)


amb = lambda n: ('ambient', f'LeafSet{n:03d}')
ph = lambda folder, stem=None, mask='Alpha.png': ('ph', (folder, stem or folder, mask))

cut('beech', amb(24), pick={0, 1, 2, 3, 4, 5})
cut('birch', amb(14))
cut('maple', amb(27))
cut('oak', amb(16))
cut('hazel', amb(9))
cut('dogwood', amb(18))
cut('bramble', amb(5), least=6000)
cut('twig', ph('fir_tree_01', 'fir_tree_01_twig', 'twig_alpha.png'), boxes=[
    (190, 45, 435, 320), (670, 45, 965, 380), (315, 405, 655, 795), (650, 455, 985, 850), (530, 95, 610, 235), (505, 265, 645, 410),
])
cut('fern', ph('fern_02'), boxes=[(85, 105, 260, 955), (325, 20, 480, 770), (550, 20, 685, 500), (510, 510, 660, 970), (710, 105, 860, 900)])
cut('turf', ph('grass_medium_01'), boxes=[(200, 748, 510, 902), (590, 760, 830, 860), (28, 872, 206, 984), (232, 890, 500, 988), (578, 868, 790, 1000)])
cut('seed', ph('grass_medium_01'), boxes=[(490, 305, 602, 605), (850, 14, 905, 170), (925, 14, 990, 255), (940, 225, 1015, 575), (686, 290, 716, 575)])
cut('blade', ph('grass_medium_02'), least=1800)
cut('dock', ph('weed_plant_02'), quarter=3, boxes=[(240, 5, 710, 300), (270, 315, 745, 460), (145, 498, 880, 800)])
cut('nettle', ph('nettle_plant'), quarter=3, boxes=[(20, 60, 190, 260), (25, 305, 235, 485), (25, 575, 210, 740)])
cut('nettle', ph('nettle_plant'), boxes=[(385, 640, 605, 880)])
for number, quarter, pick in (
    (8, 3, {2, 3, 5}), (11, 0, {0, 1, 2}), (12, 1, {2, 4, 6}), (21, 0, {3, 5}), (27, 0, {0, 2, 6}), (30, 1, {1, 8}),
):
    cut('fallen', amb(number), quarter=quarter, least=3000, pick=pick)

cells = []
for kind, items in specimens.items():
    for c, n, a in items:
        cells.append((kind, c, n, a))
cols = 12
tall = lambda a: a.shape[0] > 1.7 * a.shape[1]
rows = (len(cells) + cols - 1) // cols
H = CELL * 2
sheet = np.zeros((rows * H, cols * CELL, 4), np.float32)
relief = np.zeros((rows * H, cols * CELL, 3), np.float32)
relief[..., 2] = 1
index = {}
for k, (kind, c, n, a) in enumerate(cells):
    h, w = a.shape
    f = min((CELL - 8) / w, (H - 8) / h)
    W2, H2 = max(4, round(w * f)), max(4, round(h * f))
    solid = a > 0.6
    lum = c @ np.array([0.25, 0.65, 0.1], np.float32)
    mean = lum[solid].mean()
    detail = np.clip(lum / mean * 0.5, 0, 1)
    hue = (c[..., 0] - c[..., 1]) / (c.sum(-1) + 1e-3)
    lo, hi = np.percentile(hue[solid], [4, 96])
    spot = np.clip((hue - lo) / max(hi - lo, 0.04), 0, 1)
    size = lambda v: np.asarray(Image.fromarray(v.astype(np.float32), 'F').resize((W2, H2), Image.LANCZOS))
    x, y = (k % cols) * CELL + (CELL - W2) // 2, (k // cols) * H + (H - H2) // 2
    for ch, v in enumerate((detail, spot, np.zeros_like(detail), a)):
        # Carry the leaf's own colour out past its rim.
        if ch < 2:
            weight = np.maximum(size(a), 1e-3)
            v = np.where(size(a) > 0.05, size(v * a) / weight, 0.5)
        else:
            v = size(v)
        sheet[y:y + H2, x:x + W2, ch] = np.clip(v, 0, 1)
    for ch in range(3):
        relief[y:y + H2, x:x + W2, ch] = size(n[..., ch])
    index.setdefault(kind, []).append([x, y, W2, H2])

out.mkdir(parents=True, exist_ok=True)
Image.fromarray((sheet * 255 + 0.5).astype(np.uint8), 'RGBA').save(out / 'specimens.png')
Image.fromarray(((relief * 0.5 + 0.5).clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(out / 'relief.png')
json.dump({'width': cols * CELL, 'height': rows * H, 'index': index}, open(out / 'specimens.json', 'w'))
print(rows, {k: len(v) for k, v in index.items()})
