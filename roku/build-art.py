#!/usr/bin/env python3
"""Render native scene backgrounds from the real TV stylesheet and site art."""
import concurrent.futures
import io
import json
import math
from pathlib import Path
import subprocess
import urllib.request

from cairosvg import svg2png
from PIL import Image, ImageDraw, ImageOps

ROKU = Path(__file__).resolve().parent
SITE = ROKU.parent
IMAGES = ROKU / "images"
ASSETS = SITE / "assets"
PHOTO = ASSETS / "3720BF82-0A69-4E0B-B5AB-0EAC6DB31F8A.JPG"
WHEEL_COLORS = ("#f3be37", "#16578d") * 4

BACKGROUNDS = (
    ("F356F960-E970-40F6-A02E-AEBB6589B984.JPG", 0.50),  # Concerts on the Common
    ("2D7ADE2E-A672-49EE-AE38-ABAF72D03D52.JPG", 0.72),  # Northern lights
    ("03B0E103-D618-46AE-BA64-A59F3C5B746A.JPG", 0.48),  # Colonial Boys
    ("3720BF82-0A69-4E0B-B5AB-0EAC6DB31F8A.JPG", 0.72),  # Downtown rainbow
    ("A14D9380-15D7-4F60-84E5-1647EDC8CB61.JPG", 0.50),  # Memorial Hall
    ("IMG_8316.jpg", 0.50),  # Norwood High School
    ("CommonGazeeboSeptember.png", 0.82),  # Town Common gazebo
)

def build_backgrounds():
    size = (1920, 846)
    gradient = Image.linear_gradient("L").rotate(90, expand=True).resize(size)
    opacity = gradient.point(lambda value: round(232 + (194 - 232) * value / 255))
    overlay = Image.new("RGB", size, "#05192d")
    for index, (name, vertical) in enumerate(BACKGROUNDS):
        with Image.open(ASSETS / name) as source:
            photo = ImageOps.fit(ImageOps.exif_transpose(source).convert("RGB"), size,
                                 centering=(0.5, vertical))
        background = Image.new("RGB", (1920, 1080), "#081d32")
        background.paste(Image.composite(overlay, photo, opacity), (0, 130))
        background.save(IMAGES / f"background-{index}.jpg", quality=89, optimize=True)

def build_posters():
    logo = Image.open(IMAGES / "logo.png").convert("RGBA")
    with Image.open(PHOTO) as source:
        photo = ImageOps.exif_transpose(source).convert("RGB")
    for resolution, size in (("fhd", (540, 405)), ("hd", (290, 218)), ("sd", (246, 140))):
        width, height = size
        backdrop = ImageOps.fit(photo, size, centering=(0.56, 0.60))
        navy = Image.new("RGB", size, "#081d32")
        poster = Image.blend(backdrop, navy, 0.67).convert("RGBA")
        brand = ImageOps.contain(logo, (round(width * 0.79), round(height * 0.35)),
                                 Image.Resampling.LANCZOS)
        poster.alpha_composite(brand, ((width - brand.width) // 2, (height - brand.height) // 2))
        poster.convert("RGB").save(IMAGES / f"screensaver-poster-{resolution}.png", optimize=True)

def web_mercator(lon, lat):
    scale = 256 * 2**13
    return (lon + 180) * scale / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * scale / 2

def build_map():
    boundary = json.loads((SITE / "data/trails/norwood-boundary.geojson").read_text())
    rings = []
    for feature in boundary.get("features", [boundary]):
        geo = feature.get("geometry", feature)
        polygons = geo["coordinates"] if geo["type"] == "MultiPolygon" else [geo["coordinates"]]
        for polygon in polygons:
            rings.extend([web_mercator(*point[:2]) for point in ring] for ring in polygon)
    xs, ys = zip(*(point for ring in rings for point in ring))
    # Zoom about 21% into Norwood; permit the extreme town edges to crop.
    fit_unit = math.ceil(max((max(xs) - min(xs) + 32) / 53, (max(ys) - min(ys) + 32) / 32))
    unit = max(1, round(fit_unit * 0.82))
    width, height = 53 * unit, 32 * unit
    left = round((min(xs) + max(xs) - width) / 2)
    top = round((min(ys) + max(ys) - height) / 2)
    tile_left, tile_top = left // 256, top // 256
    tile_right, tile_bottom = (left + width - 1) // 256, (top + height - 1) // 256
    atlas = Image.new("RGB", ((tile_right - tile_left + 1) * 256,
                              (tile_bottom - tile_top + 1) * 256), "#dbe5ed")

    def tile(coord):
        x, y = coord
        url = f"https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/13/{y}/{x}"
        with urllib.request.urlopen(url, timeout=20) as response:
            return coord, Image.open(io.BytesIO(response.read())).convert("RGB")

    coords = [(x, y) for y in range(tile_top, tile_bottom + 1)
              for x in range(tile_left, tile_right + 1)]
    with concurrent.futures.ThreadPoolExecutor() as pool:
        for (x, y), image in pool.map(tile, coords):
            atlas.paste(image, ((x - tile_left) * 256, (y - tile_top) * 256))
    origin_x, origin_y = tile_left * 256, tile_top * 256
    crop_x, crop_y = left - origin_x, top - origin_y
    map_size = (1060, 640)
    basemap = atlas.crop((crop_x, crop_y, crop_x + width, crop_y + height)).resize(
        map_size, Image.Resampling.LANCZOS)
    # Draw the town outline at its final display size, supersampled for smooth edges.
    # Six dark-navy pixels remain recognizable at normal television viewing distance.
    oversample = 4
    mask = Image.new("L", tuple(value * oversample for value in map_size))
    draw = ImageDraw.Draw(mask)
    for ring in rings:
        points = [((x - left) * map_size[0] / width * oversample,
                   (y - top) * map_size[1] / height * oversample) for x, y in ring]
        draw.line(points, fill=255, width=6 * oversample, joint="curve")
        for x, y in (points[0], points[-1]):
            radius = 3 * oversample
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=255)
    mask = mask.resize(map_size, Image.Resampling.LANCZOS)
    Image.composite(Image.new("RGB", map_size, "#081d32"), basemap, mask).save(
        IMAGES / "map.jpg", quality=94, subsampling=0)
    frame = {"left": left, "top": top, "width": width, "height": height}
    (ROKU / "data/map-frame.json").write_text(json.dumps(frame, indent=2) + "\n")
    build_transit_routes(frame)

def build_transit_routes(frame):
    # Bundled official MBTA shape coordinates, so rendering is reproducible offline.
    routes = json.loads((ROKU / "data/transit-routes.json").read_text())["routes"]
    factor = 4
    size = (1060, 640)
    overlay = Image.new("RGBA", (size[0] * factor, size[1] * factor))
    draw = ImageDraw.Draw(overlay)
    for route in routes:
        points = []
        for lon, lat in route["coordinates"]:
            x, y = web_mercator(lon, lat)
            points.append(((x-frame["left"])*size[0]/frame["width"]*factor,
                           (y-frame["top"])*size[1]/frame["height"]*factor))
        if route["route"] == "CR-Franklin":
            # White casing and dark purple rail line remain legible on the street map.
            draw.line(points, fill="#ffffff", width=8*factor, joint="curve")
            draw.line(points, fill="#785a91", width=5*factor, joint="curve")
        else:
            # Dashed bus route exposes the underlying traffic layer.
            distance = 0.0
            period = 18 * factor
            dash = 9 * factor
            for a, b in zip(points, points[1:]):
                dx, dy = b[0]-a[0], b[1]-a[1]
                length = math.hypot(dx, dy)
                if not length:
                    continue
                position = 0.0
                while position < length:
                    phase = (distance + position) % period
                    step = min(length-position, (dash-phase) if phase < dash else (period-phase))
                    if step < 0.00001:
                        step = min(length-position, 0.00001)
                    if phase < dash:
                        p = (a[0]+dx*position/length, a[1]+dy*position/length)
                        q = (a[0]+dx*(position+step)/length, a[1]+dy*(position+step)/length)
                        draw.line([p,q], fill="#ffffff", width=5*factor)
                        draw.line([p,q], fill="#ed008c", width=3*factor)
                    position += step
                distance += length
    overlay.resize(size, Image.Resampling.LANCZOS).save(IMAGES / "transit-routes.png", optimize=True)


def build_wheel():
    size = 1200
    wheel = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(wheel)
    for index, color in enumerate(WHEEL_COLORS):
        draw.pieslice((12,12,size-13,size-13), index*45-112.5, (index+1)*45-112.5, fill=color)
    draw.ellipse((12,12,size-13,size-13), outline="white", width=22)
    wheel.resize((600,600), Image.Resampling.LANCZOS).save(IMAGES/"wheel.png", optimize=True)

def build_mustang_hub():
    size = 544
    hub = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(hub)
    draw.ellipse((16, 16, 528, 528), fill="#081d32", outline="white", width=16)
    with Image.open(ROKU / "mustang-silhouette.png") as source:
        silhouette = ImageOps.contain(source, (376, 216), Image.Resampling.LANCZOS)
    hub.alpha_composite(silhouette, ((size - silhouette.width) // 2,
                                    (size - silhouette.height) // 2))
    hub.resize((272, 272), Image.Resampling.LANCZOS).save(IMAGES / "hub.png", optimize=True)

def build_icons():
    # Keep every QR module sharp, including the four-module quiet zone.
    svg2png(url=str(SITE / "tv/qr.svg"), write_to=str(IMAGES / "qr.png"),
            output_width=444, output_height=444)
    white = "#ffffff"
    navy = "#081d32"
    gold = "#f3be37"
    pink = "#ed008c"
    def icon(name, painter):
        art = Image.new("RGBA", (144,144))
        painter(ImageDraw.Draw(art))
        art.resize((120,120), Image.Resampling.LANCZOS).save(IMAGES/f"{name}.png", optimize=True)
    def cloud(draw, precipitation=None):
        for bounds in [(16,55,77,105),(40,26,106,105),(78,50,133,105)]:
            draw.ellipse(bounds, fill=white)
        draw.rectangle((44,74,107,105), fill=white)
        for x in (45,73,101):
            if precipitation == "rain":
                draw.line((x,113,x-8,132), fill="#85d7ff", width=7)
            elif precipitation == "snow":
                draw.ellipse((x-5,119,x+5,129), fill="#bbebff")
    def sun(draw):
        draw.ellipse((40,40,104,104), fill=gold)
        for step in range(8):
            a = math.pi * step / 4
            draw.line(tuple(72 + r * offset for r in (46,63) for offset in (math.cos(a),math.sin(a))), fill=gold, width=7)
    icon("sun", sun)
    icon("cloud", cloud)
    icon("rain", lambda d: cloud(d,"rain"))
    icon("snow", lambda d: cloud(d,"snow"))
    icon("pointer", lambda d: d.polygon([(24,19),(120,19),(72,135)], fill=gold, outline=navy, width=7))
    build_mustang_hub()
    icon("bus", lambda d: d.ellipse((4,4,140,140), fill=pink, outline=white, width=9))
    icon("bus-arrow", lambda d: d.polygon([(42,53),(72,0),(102,53)], fill=pink, outline=navy, width=5))
    icon("train-arrow", lambda d: d.polygon([(42,53),(72,0),(102,53)], fill="#785a91", outline=navy, width=5))
    icon("train", lambda d: d.ellipse((4,4,140,140), fill="#785a91", outline=white, width=9))
    icon("stop", lambda d: d.ellipse((4,4,140,140), fill=white, outline="#785a91", width=23))

def build_fallback():
    script = """global.window={}; require(process.argv[1]); process.stdout.write(JSON.stringify(window.NORWOOD_TRIVIA_QUESTIONS.map(({q,a,c,fact})=>({q,a,c,fact}))));"""
    output = subprocess.check_output(["node","-e",script,str(SITE/"data/trivia-questions.js")])
    (ROKU / "data/trivia.json").write_bytes(output)
    data = json.loads((SITE/"data/restaurants.json").read_text())
    restaurants = [{k:r[k] for k in ("name","cuisine","address","hours") if k in r} for r in data
                   if (r.get("municipality") or r.get("city") or r.get("coverage") or "Norwood").lower() == "norwood"
                   and r.get("dinner_spinner") is not False and r.get("food_menu") is not False]
    (ROKU / "data/restaurants.json").write_text(json.dumps(restaurants, ensure_ascii=False, separators=(",",":")))
    photo = Image.open(PHOTO).convert("RGB")
    photo.thumbnail((1600, 900))
    photo.save(IMAGES/"fallback-photo.jpg", quality=87)
    fallback = [{"id":"rainbow","url":"pkg:/images/fallback-photo.jpg","title":"Rainbow over downtown Norwood","creator":"Frank Adams"}]
    (ROKU / "data/photos.json").write_text(json.dumps(fallback))

if __name__ == "__main__":
    IMAGES.mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor() as pool:
        futures = [pool.submit(build_backgrounds), pool.submit(build_posters), pool.submit(build_map), pool.submit(build_wheel), pool.submit(build_fallback), pool.submit(build_icons)]
        for future in futures:
            future.result()

