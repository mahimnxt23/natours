"""Turns the raw downloads into the small files the site loads.

Usage: python tools/assets/worlds.py <raw folder> <output folder>

The raw folder holds valley and ridge maps from terrain.py, firs.png and rock.jpg.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
raw, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

LAKE_LEVEL = 1235  # metres. The real valley is dry; the lake is our invention.


def read_height(name):
    info = json.loads((raw / f"{name}.json").read_text())
    packed = np.asarray(Image.open(raw / f"{name}-height.png")).astype(np.float64)
    metres = info["low"] + (packed[..., 0] * 256 + packed[..., 1]) / 65535 * (info["high"] - info["low"])
    return metres, info


def save_height(name, metres, info, size):
    small = np.asarray(Image.fromarray(metres.astype(np.float32)).resize(size, Image.BICUBIC))
    low, high = float(small.min()), float(small.max())
    # 14 bits are finer than the measurements, and pack much smaller than 16.
    scaled = np.round((small - low) / (high - low) * 16383).astype(np.uint16)
    packed = np.stack([scaled >> 8, scaled & 255, np.zeros_like(scaled)], -1).astype(np.uint8)
    Image.fromarray(packed).save(out / f"{name}-height.webp", lossless=True, quality=100, method=6)
    return {"low": low, "high": high, "width": info["width"], "depth": info["depth"]}


def lift(picture, shadows, warmth):
    """Opens the dark shadows of the aerial photo and warms it a little."""
    a = np.asarray(picture).astype(np.float32) / 255
    a = a ** (1 - shadows * (1 - a.mean(-1, keepdims=True)))
    grey = a.mean(-1, keepdims=True)
    a = grey + (a - grey) * 0.92
    a *= np.array([1 + warmth, 1, 1 - warmth])
    return Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8))


def plant_trees(metres, picture, info, count):
    """Puts trees where the photo is green and the ground is not too steep."""
    rows, columns = metres.shape
    cell = info["width"] / columns
    colour = np.asarray(picture.resize((columns, rows), Image.BOX)).astype(np.float32)
    slope = np.hypot(*np.gradient(metres)) / cell
    green = (colour[..., 1] > colour[..., 0] * 0.98) & (colour.mean(-1) < 95)
    above = metres - LAKE_LEVEL
    good = green & (slope < 0.95) & (above > 2) & (above < 420)
    # Only the shores the camera passes.
    column = np.arange(columns)[None, :] / columns
    weight = good * np.exp(-above / 90) * ((column > 0.1) & (column < 0.72))
    rng = np.random.default_rng(3)
    chosen = rng.choice(rows * columns, size=count, p=(weight / weight.sum()).ravel())
    r, c = np.divmod(chosen, columns)
    r = r + rng.random(count) - 0.5
    c = c + rng.random(count) - 0.5
    size = rng.uniform(0.75, 1.35, count)
    trees = np.stack([c / columns, r / rows, size], -1).clip(0, 65535 / 32768)
    (trees * 32768).round().clip(0, 65535).astype("<u2").tofile(out / "valley-trees.bin")


def water_normals(size=512):
    """A seamless patch of wind waves, built from a wave spectrum."""
    rng = np.random.default_rng(1)
    k = np.fft.fftfreq(size) * size
    kx, ky = np.meshgrid(k, k)
    length = np.hypot(kx, ky)
    length[0, 0] = 1
    wind = np.abs((kx * 0.8 + ky * 0.6) / length) ** 1.5 + 0.15
    spectrum = np.exp(-((5 / length) ** 2)) / length**2.1 * wind * (length > 3)
    noise = rng.normal(size=(size, size)) + 1j * rng.normal(size=(size, size))
    height = np.fft.ifft2(spectrum * noise).real
    dy, dx = np.gradient(np.pad(height, 1, mode="wrap"))
    dx, dy = dx[1:-1, 1:-1], dy[1:-1, 1:-1]
    strength = 0.42 / dx.std()
    n = np.stack([-dx * strength, -dy * strength, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(out / "water-normals.webp", quality=88)


info = {}
metres, source = read_height("valley")
picture = Image.open(raw / "valley-colour.png")
info["valley"] = save_height("valley", metres, source, (1020, 552))
plant_trees(metres, picture, source, 15000)
graded = lift(picture, 0.42, 0.03)
graded.resize((3072, 1665), Image.LANCZOS).save(out / "valley-colour.webp", quality=64, method=6)
graded.resize((2048, 1110), Image.LANCZOS).save(out / "valley-colour-small.webp", quality=74, method=6)

metres, source = read_height("ridge")
info["ridge"] = save_height("ridge", metres, source, (720, 797))

firs = Image.open(raw / "firs.png").crop((0, 0, 2048, 1024))
firs.save(out / "firs.webp", quality=82, method=6)
firs.resize((1024, 512), Image.LANCZOS).save(out / "firs-small.webp", quality=82, method=6)

rock = Image.open(raw / "rock.jpg").convert("L").resize((1024, 1024), Image.LANCZOS)
rock.save(out / "rock-detail.webp", quality=72, method=6)
water_normals()
(out / "terrain.json").write_text(json.dumps(info, indent="\t") + "\n")
