#!/usr/bin/env python3
"""Guarded packaging for Norwood.ma Roku. Run from the canonical repo checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parent
LOCK = ROOT / "release-baseline.json"
ROOTS = ("source", "components", "images", "data")

def digest(data):
    return hashlib.sha256(data).hexdigest()

def source_files():
    paths = [ROOT / "manifest"]
    for folder in ROOTS:
        paths.extend(p for p in (ROOT / folder).rglob("*") if p.is_file())
    return {p.relative_to(ROOT).as_posix(): p.read_bytes() for p in paths}

def functions(files):
    result = {}
    for path, data in files.items():
        if not path.endswith(".brs"):
            continue
        src = data.decode("utf-8")
        pattern = r"(?ims)^[ \t]*(?:sub|function)\s+(\w+)\s*\(.*?^[ \t]*end\s+(?:sub|function)\b[^\n]*"
        for match in re.finditer(pattern, src):
            key = path + ":" + match[1].lower()
            if key in result:
                raise ValueError("Duplicate routine " + key)
            result[key] = digest(match[0].encode())
    return result

def version(files):
    fields = dict(line.strip().split("=", 1) for line in files["manifest"].decode().splitlines() if "=" in line)
    return tuple(int(fields[k]) for k in ("major_version", "minor_version", "build_version"))

def differences(old, new):
    return {k for k in old.keys() | new.keys() if old.get(k) != new.get(k)}

def inspect_zip(path, files):
    with zipfile.ZipFile(path) as archive:
        names = [i.filename for i in archive.infolist() if not i.is_dir()]
        if len(names) != len(set(names)) or archive.testzip() is not None:
            raise ValueError("ZIP has duplicate entries or failed CRC")
        if set(names) != set(files):
            raise ValueError("ZIP file set differs: " + ", ".join(sorted(set(names) ^ set(files))))
        if any(archive.read(name) != files[name] for name in names):
            raise ValueError("ZIP contents do not match canonical source")

def validate(files, lock, allow_files=(), allow_routines=(), next_release=False):
    changed = differences(lock["files"], {k: digest(v) for k,v in files.items()})
    routines = differences(lock["routines"], functions(files))
    if next_release:
        if version(files) <= tuple(lock["version"]):
            raise ValueError("Build version must exceed the recorded candidate")
        expected = set(allow_files) | {"manifest"}
        expected_routines = set(allow_routines)
    else:
        if version(files) != tuple(lock["version"]):
            raise ValueError("Manifest differs from recorded candidate")
        expected = set()
        expected_routines = set()
    if changed != expected or routines != expected_routines:
        raise ValueError("Unapproved or missing changes.\n Changed files: " + repr(sorted(changed)) +
                         "\n Expected files: " + repr(sorted(expected)) +
                         "\n Changed routines: " + repr(sorted(routines)) +
                         "\n Expected routines: " + repr(sorted(expected_routines)))
    # Permanent safety checks independent of the approved delta.
    manifest = files["manifest"].decode()
    if "hidden=1" not in manifest.splitlines():
        raise ValueError("Standalone screensaver must retain hidden=1")
    slides = files["components/Slides.brs"].decode()
    if "leftBody.vx = rightBody.vx" not in slides or "topBody.vy = bottomBody.vy" not in slides or "a.vx = -a.vx" in slides:
        raise ValueError("Bounce contact must exchange normal velocity, not retrace both axes")
    # Owner's explicit weather-layout decision: astronomy and river share
    # one horizontal panel with a vertical dividing line, not stacked rows.
    weather = re.search(r"(?ms)^sub renderWeather\(.*?^end sub", slides)
    if not weather:
        raise ValueError("Missing weather renderer")
    body = weather.group(0)
    solar = re.search(r'label\(m\.body,\s*"SUN & MOON",\s*(\d+),\s*(\d+)', body)
    river = re.search(r'label\(m\.body,\s*"NEPONSET RIVER[^"]*",\s*(\d+),\s*(\d+)', body)
    if not solar or not river or solar[2] != river[2] or int(solar[1]) >= int(river[1]):
        raise ValueError("Weather requires same-row astronomy and river headings")
    if not any(int(solar[1]) < int(x) < int(river[1]) and int(h) > int(w)
               for x, y, w, h in re.findall(r"block\(m\.body,\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*m\.colors\.line", body)):
        raise ValueError("Weather requires a vertical divider between sections")
    for icon in ("sunrise", "sunset"):
        if "pkg:/images/" + icon + ".png" not in body:
            raise ValueError("Weather missing " + icon + " icon")
    cfg = json.loads(files["data/roku-settings.json"])
    if not (cfg["eventDays"] == 7 and cfg["eventMaxRows"] == 16 and cfg["heyMaxRows"] >= 1):
        raise ValueError("Calendar/Hey pagination defaults changed; review contract")
    for name in ("images/sunrise.png", "images/sunset.png", "images/qr.png", "images/bounce-qr.png", "images/transit-routes.png"):
        if name not in files:
            raise ValueError("Missing required asset: " + name)
    if not (40 <= cfg["alertCrawlPixelsPerSecond"] <= 160):
        raise ValueError("Invalid crawl speed")

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check-zip", type=Path, help="Check an existing ZIP against source and lock")
    p.add_argument("--next", action="store_true", help="Validate an intentional new version against the previous candidate")
    p.add_argument("--allow-file", action="append", default=[], help="Exact intended changed path (manifest is automatic)")
    p.add_argument("--allow-routine", action="append", default=[], help="Exact intended changed BrightScript routine, path:lowercasename")
    p.add_argument("--output", type=Path, help="Write new ZIP only after validation")
    a = p.parse_args()
    try:
        lock = json.loads(LOCK.read_text())
        files = source_files()
        validate(files, lock, a.allow_file, a.allow_routine, a.next)
        if a.check_zip:
            inspect_zip(a.check_zip, files)
        if a.output:
            if not a.next:
                raise ValueError("A new ZIP requires --next; use existing archived candidate for the recorded version")
            with zipfile.ZipFile(a.output, "x", compression=zipfile.ZIP_DEFLATED) as z:
                for name,data in sorted(files.items()):
                    z.writestr(name,data)
            inspect_zip(a.output, files)
            print("ZIP SHA256:", digest(a.output.read_bytes()))
        print("PASS:", ".".join(map(str, version(files))), len(files), "files; approved changes only")
    except (ValueError, OSError, KeyError, zipfile.BadZipFile) as err:
        sys.exit("RELEASE BLOCKED: " + str(err))

if __name__ == "__main__":
    main()

