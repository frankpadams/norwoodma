"""Norwood.ma-owned, read-only astronomy and community-notice refresh."""
from datetime import datetime, timedelta, timezone, time, date
from pathlib import Path
from zoneinfo import ZoneInfo
import json
import urllib.request
import math
import sys

ROOT = Path(__file__).resolve().parents[1]
ET = ZoneInfo("America/New_York")
UTC = timezone.utc
NOW = datetime.now(UTC)
TODAY = NOW.astimezone(ET).date()
LAT, LON = 42.1945, -71.1995
PATH = ROOT / "data/tv-community.json"
HOLIDAYS = ROOT / "data/tv-holidays.json"
CURATED_NOTICES = ROOT / "data/tv-notices.json"
def iso(t): return t.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
def local(day, hour=0): return datetime.combine(day, time(hour), ET)
def compact(t):
    return f"{t.hour % 12 or 12}" + (f":{t.minute:02}" if t.minute else "") + (" AM" if t.hour < 12 else " PM")
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent":"Norwood.ma community information (https://norwood.ma/contact.html)","Accept":"application/json,text/plain,*/*"})
    with urllib.request.urlopen(req, timeout=25) as r: return r.read().decode()
def curated_notices():
    if not CURATED_NOTICES.exists(): return []
    return [n for n in json.loads(CURATED_NOTICES.read_text())["notices"]
            if NOW < datetime.fromisoformat(n["expires"].replace("Z", "+00:00"))]

def holiday_notices():
    notices = []
    for h in json.loads(HOLIDAYS.read_text())["holidays"]:
        day = date.fromisoformat(h["date"])
        monday = day - timedelta(days=day.weekday())
        expiry = datetime.fromisoformat(h["expires"].replace("Z","+00:00"))
        if NOW >= expiry or TODAY < monday: continue
        notices.append(dict(id=h["id"], title=h["name"]+" trash & recycling delay",
                            detail=h["detail"], starts=iso(local(monday)), expires=h["expires"], url=h["url"], kind="holiday"))
    return notices
def astronomy_and_passes():
    from skyfield.api import load, load_file, EarthSatellite, wgs84
    from skyfield import almanac
    from skyfield_data import get_skyfield_data_path
    import numpy as np
    ts = load.timescale(builtin=True)
    eph = load_file(str(Path(get_skyfield_data_path()) / "de421.bsp"))
    site = wgs84.latlon(LAT,LON)
    earth_site = eph["earth"] + site
    days = []
    phase_names = ["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent"]
    for offset in range(4):
        day = TODAY + timedelta(days=offset)
        t0 = ts.from_datetime(local(day)); t1 = ts.from_datetime(local(day+timedelta(days=1)))
        times, events = almanac.find_discrete(t0,t1,almanac.sunrise_sunset(eph,site))
        sunrise = next((x.utc_datetime() for x,y in zip(times,events) if y),None)
        sunset = next((x.utc_datetime() for x,y in zip(times,events) if not y),None)
        if not sunrise or not sunset: continue
        phase = float(almanac.moon_phase(eph,ts.from_datetime(local(day,12))).degrees)
        days.append(dict(date=day.isoformat(),sunrise=iso(sunrise),sunset=iso(sunset),moon_phase=phase_names[int((phase+22.5)%360//45)],illumination=round((1-math.cos(math.radians(phase)))*50)))
    try:
        txt = fetch("https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE")
        tle = txt.splitlines()
        l1 = next(l for l in tle if l.startswith("1 25544"))
        l2 = next(l for l in tle if l.startswith("2 25544"))
        sat = EarthSatellite(l1,l2,"ISS",ts)
        if abs((sat.epoch.utc_datetime()-NOW).total_seconds()) > 7*86400: raise ValueError("Stale ISS orbital elements")
        # Sample every 10 seconds across four days; require dark sky, a sunlit ISS,
        # an elevation of at least 15° throughout, and a maximum of at least 30°.
        start = local(TODAY).astimezone(UTC); end = local(TODAY+timedelta(days=4)).astimezone(UTC)
        stamps = np.arange(start.timestamp(),end.timestamp(),10)
        t = ts.from_datetimes([datetime.fromtimestamp(float(x),UTC) for x in stamps])
        alt,az,_ = (sat-site).at(t).altaz()
        sunalt = earth_site.at(t).observe(eph["sun"]).apparent().altaz()[0].degrees
        good = (alt.degrees >= 15) & (sunalt <= -6) & sat.at(t).is_sunlit(eph)
        # Cloud forecast, when available; suppress fully overcast passes.
        cloud = {}
        try:
            points = json.loads(fetch(f"https://api.weather.gov/points/{LAT},{LON}"))
            grid = json.loads(fetch(points["properties"]["forecastGridData"]))
            for entry in grid["properties"]["skyCover"]["values"]:
                stamp,duration = entry["validTime"].split("/")
                h = int(datetime.fromisoformat(stamp).timestamp()//3600)
                import re
                match = re.fullmatch(r"PT(\d+)H",duration)
                if match and entry["value"] is not None:
                    for i in range(int(match[1])): cloud[h+i]=float(entry["value"])
        except Exception as e: print("Cloud forecast unavailable:",e,file=sys.stderr)
        passes = []
        edges = np.flatnonzero(np.diff(np.r_[False,good,False]))
        dirs = ["N","NE","E","SE","S","SW","W","NW"]
        def direction(a): return dirs[int((float(a)+22.5)%360//45)]
        for a,b in zip(edges[::2],edges[1::2]):
            if b-a < 7: continue
            peak = a+int(np.argmax(alt.degrees[a:b]))
            if alt.degrees[peak]<30: continue
            begin = datetime.fromtimestamp(float(stamps[a]),UTC); endpass=datetime.fromtimestamp(float(stamps[b-1]+10),UTC)
            lt=begin.astimezone(ET)
            if endpass<=NOW or lt.hour<5 or lt.hour>=23: continue
            cover = cloud.get(int(stamps[peak]//3600))
            if cover is not None and cover>=80: continue
            passes.append(dict(start=iso(begin),end=iso(endpass),date=lt.date().isoformat(),period="morning" if lt.hour<12 else "night",time=compact(lt),minutes=round((endpass-begin).total_seconds()/60),max_elevation=round(float(alt.degrees[peak])),direction=direction(az.degrees[a])+" → "+direction(az.degrees[b-1]),cloud_cover=cover))
        return days,passes,"ok"
    except Exception as e:
        print("ISS lookup failed:",e,file=sys.stderr)
        return days,[],"unavailable"

def main():
    previous = json.loads(PATH.read_text()) if PATH.exists() else {}
    try: days,passes,status = astronomy_and_passes()
    except Exception as e:
        print("Astronomy refresh failed:",e,file=sys.stderr)
        days=[x for x in previous.get("astronomy",[]) if x["date"]>=TODAY.isoformat()]
        passes=[];status="unavailable"
    payload=dict(generated_at=iso(NOW),astronomy=days,iss_passes=passes,iss_status=status,notices=curated_notices()+holiday_notices())
    PATH.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n")
if __name__=="__main__": main()
