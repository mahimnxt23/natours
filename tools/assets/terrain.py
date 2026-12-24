"""Downloads real elevation and aerial pictures for one place and saves them as
a height map and a colour map.

Usage: python tools/assets/terrain.py <name> <west> <south> <east> <north> <output folder>

Elevation: Terrain Tiles on AWS (USGS 3DEP and others). Pictures: USGS National Map.
Heights are stored as red * 256 + green, scaled between the lowest and highest point.
"""
import io
import json
import math
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

HEIGHT_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
PICTURE_URL = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}"


def to_pixels(lon, lat, zoom):
    size = 256 * 2**zoom
    x = (lon + 180) / 360 * size
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * size
    return x, y


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "asset-fetch/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return Image.open(io.BytesIO(response.read())).convert("RGB")
        except Exception:
            if attempt == 3:
                raise


def mosaic(template, zoom, box):
    west, south, east, north = box
    left, top = to_pixels(west, north, zoom)
    right, bottom = to_pixels(east, south, zoom)
    columns = range(int(left // 256), int(right // 256) + 1)
    rows = range(int(top // 256), int(bottom // 256) + 1)
    sheet = Image.new("RGB", (len(columns) * 256, len(rows) * 256))
    jobs = [(x, y) for x in columns for y in rows]
    with ThreadPoolExecutor(12) as pool:
        tiles = pool.map(lambda job: fetch(template.format(z=zoom, x=job[0], y=job[1])), jobs)
        for (x, y), tile in zip(jobs, tiles):
            sheet.paste(tile, ((x - columns[0]) * 256, (y - rows[0]) * 256))
    ox, oy = columns[0] * 256, rows[0] * 256
    return sheet.crop((round(left - ox), round(top - oy), round(right - ox), round(bottom - oy)))


def main():
    name, *numbers, folder = sys.argv[1:]
    box = [float(n) for n in numbers]
    out = Path(folder)
    out.mkdir(parents=True, exist_ok=True)

    raw = np.asarray(mosaic(HEIGHT_URL, 14, box), dtype=np.float64)
    metres = raw[..., 0] * 256 + raw[..., 1] + raw[..., 2] / 256 - 32768
    low, high = float(metres.min()), float(metres.max())
    scaled = np.round((metres - low) / (high - low) * 65535).astype(np.uint16)
    packed = np.stack([scaled >> 8, scaled & 255, np.zeros_like(scaled)], axis=-1).astype(np.uint8)
    Image.fromarray(packed).save(out / f"{name}-height.png", optimize=True)

    picture = mosaic(PICTURE_URL, 16, box)
    picture.save(out / f"{name}-colour.png")

    per_pixel = 156543.03 * math.cos(math.radians((box[1] + box[3]) / 2)) / 2**14
    info = {"low": low, "high": high, "width": metres.shape[1] * per_pixel, "depth": metres.shape[0] * per_pixel}
    (out / f"{name}.json").write_text(json.dumps(info))
    print(name, metres.shape, picture.size, info)


main()
