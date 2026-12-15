#!/usr/bin/env python3
"""Render native scene backgrounds from the real TV stylesheet and site art."""
import concurrent.futures
import io
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile
import urllib.request

from PIL import Image, ImageDraw

ROKU = Path(__file__).resolve().parent
SITE = ROKU.parent
IMAGES = ROKU / "images"
ASSETS = SITE / "assets"
CSS = (SITE / "tv/tv.css").read_text()
PHOTO = ASSETS / "3720BF82-0A69-4E0B-B5AB-0EAC6DB31F8A.JPG"
WHEEL_COLORS = ("#f3be37", "#16578d") * 4

def build_templates(work):
    kinds = {
        "news": ("board", "LOCAL NEWS", "Norwood headlines"),
        "events": ("board events-board", "AROUND TOWN", "Upcoming events"),
        "giving": ("board fundraiser-board", "SUPPORT OUR COMMUNITY", "Current &amp; upcoming fundraisers"),
        "weather": ("", "FIVE-DAY FORECAST • 02062", "Norwood Weather"),
        "transit": ("tv-transit", "LIVE TRAFFIC &amp; TRANSIT", ""),
        "trivia": ("tv-trivia", "NORWOOD TRIVIA", ""),
        "photo": ("photo-slide", "", ""),
        "dinner": ("dinner", "DINNER SPINNER", "Can’t decide<br>what to eat?"),
        "station": ("station", "OUR TOWN. ONLINE.", ""),
    }
    for kind, (classes, eyebrow, title) in kinds.items():
        photo = "background-image:linear-gradient(90deg,rgba(5,25,45,.91),rgba(5,25,45,.76)),url('" + PHOTO.as_uri() + "');"
        if kind in ("transit", "photo", "station"):
            photo = ""
        footer = "event-footer" if kind in ("events", "giving") else ""
        static = ""
        if kind == "station":
            static = f'''<img class="promo" src="{(ASSETS/'norwood-social-preview.png').as_uri()}">
            <div class="promo-panel"><img class="promo-qr" src="{(SITE/'tv/qr.svg').as_uri()}"><p>Scan to explore Norwood.ma</p></div>'''
        if kind == "dinner":
            static = "<p>Try the Dinner Spinner<br>at www.Norwood.ma</p>"
        # The current weather and time slots stay empty for native labels.
        html = work / (kind + ".html")
        html.write_text(f'''<!doctype html><meta charset="utf-8"><style>{CSS}
        #screen{{width:1920px;height:1080px}} #progress{{background:#081d32}}
        header{{grid-template-columns:1fr 1.35fr 1fr}}
        #stage:not(.station){{justify-content:flex-start}}
        #stage:not(.station) .eyebrow{{min-height:0}}
        #stage.dinner{{grid-template-columns:1fr 1fr;padding-top:54px}}
        #stage.dinner h1{{align-self:start;margin-top:90px}}
        #stage.dinner p{{margin-bottom:49px}}
        #screen footer .footer-qr,#screen footer.event-footer .footer-qr{{right:75px;width:76px;height:76px}}
        </style><main id="screen"><header><img src="{(ASSETS/'logo-dark-approved.png').as_uri()}"><div></div><time></time></header>
        <section id="stage" class="{classes}" style="{photo}"><div class="eyebrow">{eyebrow}</div>{f'<h1>{title}</h1>' if title else ''}{static}</section>
        <footer class="{footer}"><strong>www.Norwood.ma</strong><img class="footer-qr" src="{(SITE/'tv/qr.svg').as_uri()}"></footer><div id="progress"></div></main>''')
        capture = work / (kind + ".png")
        subprocess.run([os.environ.get("CHROMIUM", "chromium"), "--headless", "--no-sandbox",
                        "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        "--window-size=1920,1080", f"--screenshot={capture}", html.as_uri()],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        Image.open(capture).convert("RGB").save(IMAGES / f"{kind}.jpg", quality=92, optimize=True)

def web_mercator(lon, lat):
    scale = 256 * 2**13
    return (lon + 180) * scale / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * scale / 2

def build_map():
    # Share this pixel origin and scale with the native tiles and markers.
    atlas = Image.new("RGB", (768, 768), "#dbe5ed")
    coords = [(x, y) for x in range(3) for y in range(3) if x != 0 or y != 2]
    def tile(coord):
        x, y = coord
        url = f"https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/13/{3034+y}/{2474+x}"
        with urllib.request.urlopen(url, timeout=20) as response:
            return coord, Image.open(io.BytesIO(response.read())).convert("RGB")
    with concurrent.futures.ThreadPoolExecutor() as pool:
        for (x, y), image in pool.map(tile, coords):
            atlas.paste(image, (x * 256, y * 256))
    boundary = json.loads((SITE / "data/trails/norwood-boundary.geojson").read_text())
    draw = ImageDraw.Draw(atlas)
    for feature in boundary.get("features", [boundary]):
        geo = feature.get("geometry", feature)
        polygons = geo["coordinates"] if geo["type"] == "MultiPolygon" else [geo["coordinates"]]
        for polygon in polygons:
            for ring in polygon:
                points = [(x - 2474*256, y - 3034*256) for x, y in (web_mercator(*p[:2]) for p in ring)]
                draw.line(points, fill="#103456", width=2)
    atlas.crop((112, 70, 768, 466)).resize((1060, 640), Image.Resampling.LANCZOS).save(IMAGES/"map.jpg", quality=89)

def build_wheel():
    size = 1200
    wheel = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(wheel)
    for index, color in enumerate(WHEEL_COLORS):
        draw.pieslice((12,12,size-13,size-13), index*45-112.5, (index+1)*45-112.5, fill=color)
    draw.ellipse((12,12,size-13,size-13), outline="white", width=22)
    wheel.resize((600,600), Image.Resampling.LANCZOS).save(IMAGES/"wheel.png", optimize=True)

def build_icons():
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
    def hub(draw):
        draw.ellipse((4,4,140,140), fill=navy, outline=white, width=5)
        # A small mustang silhouette, kept upright as the disk spins.
        draw.polygon([(26,109),(43,80),(42,50),(56,32),(64,40),(80,34),(98,17),
                      (100,43),(113,61),(126,81),(123,94),(111,98),(91,87),(72,90),
                      (63,109),(72,124),(44,123)], fill=gold)
        draw.ellipse((98,59,104,65), fill=navy)
        draw.line((54,54,50,84,39,103), fill=navy, width=4)
    icon("sun", sun)
    icon("cloud", cloud)
    icon("rain", lambda d: cloud(d,"rain"))
    icon("snow", lambda d: cloud(d,"snow"))
    icon("pointer", lambda d: d.polygon([(24,19),(120,19),(72,135)], fill=gold, outline=navy, width=7))
    icon("hub", hub)
    icon("bus", lambda d: d.ellipse((4,4,140,140), fill=pink, outline=white, width=9))
    icon("bus-arrow", lambda d: d.polygon([(42,53),(72,0),(102,53)], fill=pink, outline=navy, width=5))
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
    with tempfile.TemporaryDirectory() as path, concurrent.futures.ThreadPoolExecutor() as pool:
        futures = [pool.submit(build_templates, Path(path)), pool.submit(build_map), pool.submit(build_wheel), pool.submit(build_fallback), pool.submit(build_icons)]
        for future in futures:
            future.result()
