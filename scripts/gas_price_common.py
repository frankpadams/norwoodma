"""Station identity and conservative fuel-report merging shared by both updaters."""
import json
import math
import re
from datetime import datetime, timezone, timedelta
from pathlib import Path

OUT = Path('data/gas-prices.json')
STATUS = Path('data/gas-price-status.json')
FUELS = ('regular', 'midgrade', 'premium', 'diesel')

def station(name, number, street, city='Norwood', zip_code='02062', numbers=None):
    return dict(name=name,numbers=numbers or [str(number)],street=street,city=city,zip=zip_code)

STATIONS = [
    station('Norwood Gulf',707,'Neponset St'),
    station('Gulf — Broadway',145,'Broadway'),
    station("Mr. Frank's Food Mart",917,'Washington St'),
    station('Sunoco — Route 1',515,'Providence Hwy'),
    station('Route 1 Auto Services',305,'Providence Hwy'),
    station('Mobil — Route 1',971,'Providence Hwy'),
    station('Irving Oil / Rojo',69,'Providence Hwy'),
    station("BJ's Gas Station",1412,'Providence Hwy',numbers=['1412','1420','1412-1420']),
    station('CITGO',960,'Providence Hwy'),
    station('Shell — Walpole Street',491,'Walpole St'),
    station('Mobil / On the Run — Norwood Center',499,'Washington St'),
    station('Shell — Pleasant Street',238,'Pleasant St'),
    station('Costco Gas — Dedham',200,'Legacy Blvd','Dedham','02026'),
    station('Costco Gas — Sharon',162,'Old Post Rd','Sharon','02067',numbers=['162','160']),
]

INVENTORY = {
  "Norwood Gulf": {
    "display_name": "Norwood Gulf",
    "address": "707 Neponset St",
    "phone": "781-255-7368",
    "map_address": "707 Neponset Street, Norwood, MA 02062",
    "map_details": "Gas station · fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Norwood+Gulf+707+Neponset+St+Norwood+MA"
  },
  "Gulf — Broadway": {
    "display_name": "Gulf — Broadway",
    "address": "145 Broadway",
    "phone": "781-762-6038",
    "map_address": "145 Broadway, Norwood, MA 02062",
    "map_details": "Gas station · fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Gulf+%E2%80%94+Broadway+145+Broadway+Norwood+MA"
  },
  "Mr. Frank's Food Mart": {
    "display_name": "Mr. Frank's Food Mart",
    "address": "917 Washington St",
    "map_address": "917 Washington Street, Norwood, MA 02062",
    "map_details": "Gas station · convenience",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Mr.+Frank's+Food+Mart+917+Washington+St+Norwood+MA"
  },
  "Sunoco — Route 1": {
    "display_name": "Sunoco — Route 1",
    "address": "515 Providence Hwy",
    "phone": "781-762-7380",
    "map_address": "515 Providence Highway, Norwood, MA 02062",
    "map_details": "Gas station · fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Sunoco+%E2%80%94+Route+1+515+Providence+Hwy+Norwood+MA"
  },
  "Route 1 Auto Services": {
    "display_name": "Route 1 Auto Services",
    "address": "305 Boston-Providence Turnpike",
    "map_address": "305 Boston-Providence Turnpike, Norwood, MA 02062",
    "map_details": "Gas station · auto services",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Route+1+Auto+Services+305+Boston-Providence+Turnpike+Norwood+MA"
  },
  "Mobil — Route 1": {
    "display_name": "Mobil — Route 1",
    "address": "971 Providence Hwy",
    "phone": "781-769-8945",
    "map_address": "971 Providence Highway, Norwood, MA 02062",
    "map_details": "Gas station · convenience",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Mobil+%E2%80%94+Route+1+971+Providence+Hwy+Norwood+MA"
  },
  "Irving Oil / Rojo": {
    "display_name": "Marathon / Rojo",
    "address": "69 Providence Hwy",
    "phone": "781-762-8280",
    "map_address": "69 Providence Highway, Norwood, MA 02062",
    "map_details": "Gas station · fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Marathon+%2F+Rojo+69+Providence+Hwy+Norwood+MA"
  },
  "BJ's Gas Station": {
    "display_name": "BJ's Gas Station",
    "address": "1412–1420 Boston-Providence Turnpike",
    "phone": "781-619-1250",
    "map_address": "1412–1420 Boston-Providence Turnpike, Norwood, MA 02062",
    "map_details": "Gas station · membership fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=BJ's+Gas+Station+1412%E2%80%931420+Boston-Providence+Turnpike+Norwood+MA"
  },
  "CITGO": {
    "display_name": "CITGO",
    "address": "960 Boston Providence Hwy",
    "phone": "781-769-8449",
    "map_address": "960 Boston Providence Highway, Norwood, MA 02062",
    "map_details": "Gas station · fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=CITGO+960+Boston+Providence+Hwy+Norwood+MA"
  },
  "Shell — Walpole Street": {
    "display_name": "Shell — Walpole Street",
    "address": "491 Walpole St",
    "phone": "781-551-9184",
    "map_address": "491 Walpole Street, Norwood, MA 02062",
    "map_details": "Gas station · convenience",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Shell+%E2%80%94+Walpole+Street+491+Walpole+St+Norwood+MA"
  },
  "Mobil / On the Run — Norwood Center": {
    "display_name": "Mobil / On the Run — Norwood Center",
    "address": "499 Washington St",
    "phone": "781-769-6092",
    "map_address": "499 Washington Street, Norwood, MA 02062",
    "map_details": "Gas station · convenience",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Mobil+%2F+On+the+Run+%E2%80%94+Norwood+Center+499+Washington+St+Norwood+MA"
  },
  "Shell — Pleasant Street": {
    "display_name": "Shell — Pleasant Street",
    "address": "238 Pleasant St",
    "phone": "781-762-1952",
    "map_address": "238 Pleasant Street, Norwood, MA 02062",
    "map_details": "Gas station · convenience",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Shell+%E2%80%94+Pleasant+Street+238+Pleasant+St+Norwood+MA"
  },
  "Costco Gas — Dedham": {
    "display_name": "Costco Gas — Dedham",
    "address": "200 Legacy Blvd, Dedham",
    "phone": "781-251-9975",
    "nearby": True,
    "map_address": "200 Legacy Blvd, Dedham, Dedham, MA 02026",
    "map_details": "Gas station · membership fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Costco+Gas+%E2%80%94+Dedham+200+Legacy+Blvd%2C+Dedham+Dedham+MA"
  },
  "Costco Gas — Sharon": {
    "display_name": "Costco Gas — Sharon",
    "address": "160 Old Post Rd, Sharon",
    "phone": "781-253-7640",
    "nearby": True,
    "map_address": "160 Old Post Road, Sharon, Sharon, MA 02067",
    "map_details": "Gas station · membership fuel",
    "map_url": "https://www.google.com/maps/search/?api=1&query=Costco+Gas+%E2%80%94+Sharon+160+Old+Post+Rd%2C+Sharon+Sharon+MA"
  }
}

for _station in STATIONS:
    _station.update(INVENTORY[_station['name']])

def sync_station_inventory(rows):
    """Keep page and map on one canonical station inventory."""
    for spec in STATIONS:
        row=rows.setdefault(spec['name'],{})
        for key,value in spec.items():
            if key not in ('numbers','street','zip'):
                row[key]=value
        row['city']=spec['city']
    return rows

def reported_age_days(text):
    match=re.search(r'\b(?:last\s+)?seen\s+(\d+)\s+(minutes?|hours?|days?)\s+ago\b',str(text or ''),re.I)
    if not match:return None
    amount=int(match[1]);unit=match[2].lower()
    return amount/1440 if unit.startswith('minute') else amount/24 if unit.startswith('hour') else float(amount)

def report_age_hours(meta):
    dt=stamp(meta.get('observed_at') or meta.get('updated') or meta.get('estimated_reported_at'))
    return (now()-dt).total_seconds()/3600 if dt else None

def now():
    return datetime.now(timezone.utc)

def stamp(value):
    try:
        if isinstance(value,(int,float)) and not isinstance(value,bool):
            return datetime.fromtimestamp(value/1000 if value>1e11 else value,timezone.utc)
        dt=datetime.fromisoformat(str(value).replace('Z','+00:00'))
        return dt.astimezone(timezone.utc) if dt.tzinfo else None
    except (TypeError,ValueError,OverflowError,OSError):
        return None

def iso(dt):
    return dt.isoformat().replace('+00:00','Z')

def norm(value):
    return re.sub(r'[^a-z0-9]+',' ',str(value).lower()).strip()

def street_key(value):
    value=norm(value)
    value=re.sub(r'\b(street|road|boulevard|highway|turnpike)\b',lambda m:{'street':'st','road':'rd','boulevard':'blvd','highway':'hwy','turnpike':'tpke'}[m[0]],value)
    return 'route1' if re.fullmatch(r'(?:boston )?providence (?:hwy|tpke)',value) else value

def address_matches(spec,line,city,region):
    match=re.fullmatch(r'\s*(\d+(?:[-–]\d+)?)\s+(.+?)\s*',str(line))
    return bool(match and match[1].replace('–','-') in spec['numbers']
                and street_key(match[2])==street_key(spec['street'])
                and norm(city)==norm(spec['city']) and norm(region) in ('ma','massachusetts'))

def google_address(place):
    parts={}
    for c in place.get('addressComponents',[]):
        for typ in c.get('types',[]):
            parts[typ]=c.get('shortText') or c.get('longText','')
    return (parts.get('street_number','')+' '+parts.get('route',''),
            parts.get('locality') or parts.get('postal_town',''),parts.get('administrative_area_level_1',''))

def usable_price(value,reported,at=None):
    at=at or now()
    dt=stamp(reported)
    return (isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value)
            and 1<=value<=15 and dt is not None and timedelta(minutes=-5)<=at-dt<=timedelta(days=30))

def read(path,default):
    return json.loads(path.read_text()) if path.exists() else default

def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temporary=path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data,indent=2,ensure_ascii=False,sort_keys=True)+'\n')
    temporary.replace(path)

def fuel_meta(row,fuel):
    meta=row.get('fuel_reports',{}).get(fuel)
    if meta:
        return dict(meta)
    if fuel not in row:
        return {}
    return {'updated':row.get('updated') or row.get('reported_at') or row.get('checked'),
            'source':row.get('source','Legacy cached report')}

def merge(row,incoming):
    """Accept newer dated or clearly age-labeled reports per grade."""
    result=dict(row)
    reports={f:fuel_meta(row,f) for f in FUELS if f in row}
    changed=[]
    for fuel,report in incoming.items():
        if fuel not in FUELS:continue
        report=dict(report)
        date=report.get('observed_at') or report.get('updated')
        price=report.get('price')
        old=reports.get(fuel,{})
        # A repeated relative label is not proof of a newly reported price.
        # Preserve even unanchored legacy reports until a distinct observation.
        if not date and old.get('source')==report.get('source') and old.get('reported_text')==report.get('reported_text') and row.get(fuel)==price:
            continue
        if date:
            if not usable_price(price,date):continue
            candidate_time=stamp(date)
        else:
            age=reported_age_days(report.get('reported_text'))
            if not isinstance(price,(int,float)) or isinstance(price,bool) or not math.isfinite(price) or not 1<=price<=15 or age is None or age>30:continue
            candidate_time=now()-timedelta(days=age)
            # This estimate is anchored to retrieval, never the output file's
            # generation time. It is not an exact provider timestamp.
            report['estimated_reported_at']=iso(candidate_time)
        old_time=stamp(old.get('observed_at') or old.get('updated') or old.get('estimated_reported_at'))
        # GasDip reports only a relative age, not a verifiable report timestamp.
        # Prefer an independently dated report from the last 72 hours rather
        # than treating an approximate GasDip age as a newer exact observation.
        incoming_dip=report.get('source')=='GasDip public listing'
        old_dip=old.get('source')=='GasDip public listing'
        if incoming_dip and not old_dip and old_time and now()-old_time<=timedelta(hours=72 if old.get('source')=='GasWiser public listing' else 48):
            continue
        prefer_gaswiser=(report.get('source')=='GasWiser public listing' and old_dip
                         and date and now()-candidate_time<=timedelta(hours=72))
        if old_time and candidate_time<=old_time and not prefer_gaswiser:continue
        result[fuel]=price
        reports[fuel]={k:v for k,v in report.items() if k!='price'}
        changed.append(fuel)
    if changed:
        result['fuel_reports']=reports
        regular=reports.get('regular',{})
        result['source']=regular.get('source','Mixed sources')
        for key in ('updated','observed_at'):
            if regular.get(key):result[key]=regular[key]
            else:result.pop(key,None)
        result.pop('reported_text',None)
        if regular.get('reported_text'):result['reported_text']=regular['reported_text']
        result['checked']=iso(now())
    return result,changed

def needs_fallback(row):
    age=report_age_hours(fuel_meta(row,'regular'))
    return age is None or age>48
