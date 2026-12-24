"""Pack the surface swatches of the cast into one greyscale sheet.

Each row is a 512 px layer and holds three tiles: normal X, normal Y (GL) and
relative brightness (0.5 is the mean). Greyscale keeps lossy WebP away from
the chroma planes. Cloth and leather are CC0 scans from ambientCG, unpacked
into DIR/dl-<Asset>/. Pores, creases and hair strands are generated here.

  python3 -I scripts/people/swatches.py DIR src/models/people/surface/swatches.webp
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

N = 512
source, target = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(1989)


def scan(name, bump=1.0, contrast=1.0, crop=1024, colour=None):
    """Read one scan. `crop` keeps every thread wider than a texel."""
    def load(asset, suffix, mode):
        path = source / f"dl-{asset}" / f"{asset}_1K-JPG_{suffix}.jpg"
        image = np.asarray(Image.open(path).convert(mode), np.float32) / 255
        if crop < 1024:
            image = seamless(image, crop)
        planes = np.atleast_3d(image).transpose(2, 0, 1)
        planes = [np.asarray(Image.fromarray(p).resize((N, N), Image.LANCZOS)) for p in planes]
        return np.squeeze(np.stack(planes, -1))

    normal = load(name, "NormalGL", "RGB")
    light = load(colour or name, "Color", "L")
    nx, ny = (normal[..., 0] * 2 - 1) * bump, (normal[..., 1] * 2 - 1) * bump
    nx, ny = nx - nx.mean(), ny - ny.mean()
    return nx, ny, 0.5 + (light / light.mean() - 1) * 0.5 * contrast


def seamless(image, crop, seam=72):
    """Cut a square out of a scan and fade its far edges into the pixels that
    precede the near ones, so the smaller piece still tiles."""
    out = image[seam : seam + crop, seam : seam + crop].copy()
    ramp = np.linspace(0, 1, seam) ** 2 * (3 - 2 * np.linspace(0, 1, seam))
    ramp = ramp.reshape(-1, *[1] * (image.ndim - 1))
    out[crop - seam :] = out[crop - seam :] * (1 - ramp) + image[:seam, seam : seam + crop] * ramp
    left = image[seam : seam + crop, :seam].copy()
    left[crop - seam :] = left[crop - seam :] * (1 - ramp) + image[:seam, :seam] * ramp
    across = ramp.reshape(1, -1, *[1] * (image.ndim - 2))
    out[:, crop - seam :] = out[:, crop - seam :] * (1 - across) + left * across
    return out


def slopes(height, scale):
    """Normals of a tileable height field given in texels."""
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5 * scale
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5 * scale
    inv = 1 / np.sqrt(1 + gx * gx + gy * gy)
    return -gx * inv, gy * inv


def blur(a, sx, sy=None):
    """Tileable Gaussian blur by FFT."""
    sy = sx if sy is None else sy
    fx, fy = np.fft.fftfreq(N)[None, :], np.fft.fftfreq(N)[:, None]
    kernel = np.exp(-2 * np.pi**2 * ((fx * sx) ** 2 + (fy * sy) ** 2))
    return np.fft.ifft2(np.fft.fft2(a) * kernel).real.astype(np.float32)


def unit(a):
    return (a - a.mean()) / (a.std() + 1e-9)


def cells(count):
    """Distance to the nearest and second nearest point of a jittered grid."""
    points = rng.random((count, count, 2))
    y, x = np.mgrid[0:N, 0:N] * (count / N)
    cx, cy = np.floor(x).astype(int), np.floor(y).astype(int)
    first, second = np.full((N, N), 9.0), np.full((N, N), 9.0)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            p = points[(cy + j) % count, (cx + i) % count]
            d = np.hypot(cx + i + p[..., 0] - x, cy + j + p[..., 1] - y)
            second = np.where(d < first, first, np.minimum(second, d))
            first = np.minimum(first, d)
    return first, second


def pores():
    near, far = cells(56)
    furrow = np.exp(-(((far - near) / 0.16) ** 2))
    pit = np.exp(-((near / 0.2) ** 2)) * (blur(rng.random((N, N)), 9) > 0.5)
    coarse, wide = cells(17)
    fold = np.exp(-(((wide - coarse) / 0.1) ** 2))
    soft = unit(blur(rng.standard_normal((N, N)), 7))
    height = -0.9 * furrow - 1.5 * pit - 0.5 * fold + 0.22 * soft
    height = blur(height, 0.8)
    nx, ny = slopes(height, 0.42)
    return nx, ny, 0.5 + 0.055 * soft - 0.05 * furrow - 0.1 * pit


def creases():
    """Broken folds that branch and die out, as in cloth worn all day."""
    warp = [unit(blur(rng.standard_normal((N, N)), 46)) * 26 for _ in range(2)]
    y, x = np.mgrid[0:N, 0:N]
    total = np.zeros((N, N), np.float32)
    for sx, sy, weight in ((44, 9, 1), (13, 34, 0.7), (20, 6, 0.42)):
        field = unit(blur(rng.standard_normal((N, N)), sx, sy))
        u, v = (x + warp[0]) % N, (y + warp[1]) % N
        a, b = np.floor(u).astype(int), np.floor(v).astype(int)
        s, t = u - a, v - b
        at = lambda i, j: field[(b + j) % N, (a + i) % N]
        value = (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t
        total += weight * (1 - np.abs(np.tanh(value * 0.9))) ** 1.6
    height = blur(total, 3) * 11
    nx, ny = slopes(height, 1)
    return nx, ny, 0.5 + 0.16 * np.clip(unit(blur(total, 5)), -2, 2) * 0.5


def strands():
    """Hair runs along V. Brightness separates the locks and the fibres."""
    fibre = unit(blur(rng.standard_normal((N, N)), 0.9, 120))
    lock = unit(blur(rng.standard_normal((N, N)), 6, 150))
    height = 0.8 * fibre + 1.6 * lock
    nx, ny = slopes(height, 0.75)
    return nx, ny, 0.5 + 0.12 * fibre + 0.1 * lock


layers = [
    scan("Fabric044", 1.0, 1.25, 640),  # 0 tweed
    scan("Fabric034", 1.2, 1.1),  # 1 felt
    scan("Fabric036", 1.5, 1.0, 512),  # 2 cotton
    scan("Fabric069", 1.7, 1.0, 640),  # 3 denim
    scan("Fabric068", 1.1, 1.0, 640),  # 4 knit
    scan("Fabric070", 0.9, 1.0, 640),  # 5 jersey
    scan("Leather021", 2.4, 0.75, 1024, "Leather033A"),  # 6 leather
    scan("Fabric084", 1.0, 1.0, 1024),  # 7 fleece
    pores(),  # 8
    creases(),  # 9
    strands(),  # 10
]
sheet = np.concatenate([np.concatenate([nx * 0.5 + 0.5, ny * 0.5 + 0.5, lum], 1) for nx, ny, lum in layers], 0)
image = Image.fromarray(np.uint8(np.clip(sheet, 0, 1) * 255 + 0.5), "L").convert("RGB")
image.save(target, quality=46, method=4)
print(image.size, target.stat().st_size, [round(float(np.std(l[0])), 3) for l in layers])
