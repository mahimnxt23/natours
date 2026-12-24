"""Prepares the photos that open as worlds: enlarges small ones and cleans their depth maps.

    python tools/assets/photos.py <photos folder> <depth folder> <worlds folder>

Depth maps come from Depth Anything V2 Small: white is near, black is far, same size as the photo.
"""
import sys
from pathlib import Path

from PIL import Image, ImageFilter

NAMES = {1: "river", 2: "road", 3: "mountain-path", 6: "forest"}
photos, depths, out = map(Path, sys.argv[1:4])

for number, name in NAMES.items():
    photo = Image.open(photos / f"nat-{number}.jpg").convert("RGB")
    if photo.width < 1500:
        size = (1600, round(1600 * photo.height / photo.width))
        photo = photo.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    photo.save(out / f"photo-{name}.webp", quality=82, method=6)

    depth = Image.open(depths / f"nat-{number}-depth.png").convert("L")
    depth = depth.resize((800, round(800 * depth.height / depth.width)), Image.LANCZOS)
    # Near things grow a little, so their outlines never tear.
    depth = depth.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    depth.save(out / f"photo-{name}-depth.webp", quality=90, method=6)
