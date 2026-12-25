"""Bakes sunlight and sky light into a small map per landscape, so cliffs shade each other
without any cost in the browser. Red: how much sun arrives. Green: how open the sky is.

    python tools/assets/light.py <worlds folder>
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# Direction to the sun on the map (east, south) and its height above the horizon in degrees.
# Must match the sun in src/world/stages. Valley: x is south, -z is east. Ridge: x is east, z is south.
SUNS = {"valley": ((np.cos(2.05), np.sin(2.05)), 30), "ridge": ((0.97, -0.24), 24)}


def march(height, step_x, step_y, direction, steps):
    """Steepest slope seen from every point when walking in one direction."""
    rows, columns = height.shape
    r, c = np.mgrid[0:rows, 0:columns].astype(np.float32)
    steepest = np.full_like(height, -1.0)
    distance = min(step_x, step_y)
    for _ in range(steps):
        cc = np.clip(c + direction[0] * distance / step_x, 0, columns - 1).astype(np.int32)
        rr = np.clip(r + direction[1] * distance / step_y, 0, rows - 1).astype(np.int32)
        steepest = np.maximum(steepest, (height[rr, cc] - height) / distance)
        distance *= 1.13
    return steepest


def main():
    folder = Path(sys.argv[1])
    info = json.loads((folder / "terrain.json").read_text())
    for name, (sun, elevation) in SUNS.items():
        px = np.asarray(Image.open(folder / f"{name}-height.webp").convert("RGB")).astype(np.float32)
        t = info[name]
        height = t["low"] + (px[..., 0] * 256 + px[..., 1]) / 16383 * (t["high"] - t["low"])
        rows, columns = height.shape
        sx, sy = t["width"] / columns, t["depth"] / rows
        sun = np.array(sun) / np.hypot(*sun)
        horizon = np.degrees(np.arctan(march(height, sx, sy, sun, 46)))
        sunny = np.clip((elevation + 1.5 - horizon) / 5, 0, 1)
        sky = np.zeros_like(height)
        for a in np.linspace(0, 2 * np.pi, 16, endpoint=False):
            up = np.maximum(march(height, sx, sy, (np.cos(a), np.sin(a)), 34), 0)
            sky += 1 - up / np.sqrt(1 + up * up)
        sky /= 16
        out = np.dstack([sunny, sky, np.zeros_like(sky)])
        image = Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
        image.save(folder / f"{name}-light.webp", quality=92, method=6)
        print(name, image.size, "sunny", round(float(sunny.mean()), 2), "sky", round(float(sky.mean()), 2))


main()
