import json, pathlib, re, urllib.request, urllib.parse
URL='https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0/query'
def query(**params):
    with urllib.request.urlopen(URL+'?'+urllib.parse.urlencode(params),timeout=60) as r:
        d=json.load(r)
    if 'error' in d: raise RuntimeError(d['error'])
    return d
def municipal(p):
    n=re.sub(r'[^A-Z0-9]+',' ',str(p.get('OWNER1') or '').upper()).strip()
    code=str(p.get('USE_CODE') or '').strip()
    if re.match(r'^(TOWN OF NORWOOD|TOWN NORWOOD|NORWOOD TOWN|NORWOOD MUNICIPAL LIGHT|NORWOOD LIGHT DEPT|NORWOOD LIGHT DEPARTMENT|NORWOOD PUBLIC SCHOOLS|NORWOOD SCHOOL DEPARTMENT|NORWOOD BOARD OF SELECTMEN|NORWOOD SELECT BOARD|NORWOOD CONSERVATION COMMISSION)( |$)',n) or n=='NORWOOD': return True
    return code.startswith('93') and ('NORWOOD' in n or not n) and not re.search(r'COUNTY|COMMONWEALTH|AUTHORITY|TRUST|INC|LLC',n)
ids=[]; offset=0
while True:
    d=query(where='TOWN_ID = 220',outFields='OBJECTID,OWNER1,USE_CODE',returnGeometry='false',f='json',orderByFields='OBJECTID',resultOffset=offset,resultRecordCount=1000)
    rows=d['features']; ids.extend(x['attributes']['OBJECTID'] for x in rows if municipal(x['attributes']))
    offset+=len(rows)
    if not d.get('exceededTransferLimit') and len(rows)<1000: break
    if not rows or offset>30000: raise RuntimeError('Incomplete ownership scan')
if not ids: raise RuntimeError('No municipal ownership matches; refusing to publish empty data')
features=[]
for i in range(0,len(ids),50):
    d=query(objectIds=','.join(map(str,ids[i:i+50])),outFields='OBJECTID,OWNER1,SITE_ADDR,FY,USE_CODE',returnGeometry='true',outSR=4326,f='geojson')
    if d.get('exceededTransferLimit') or d['type']!='FeatureCollection': raise RuntimeError('Incomplete geometry')
    features.extend(f for f in d['features'] if f.get('geometry') and f['geometry']['type'] in ('Polygon','MultiPolygon'))
if len(features)!=len(ids): raise RuntimeError(f'Expected {len(ids)} polygons, got {len(features)}')
features.sort(key=lambda f:f['properties']['OBJECTID'])
pathlib.Path('data/town-owned-land.geojson').write_text(json.dumps(dict(type='FeatureCollection',features=features),separators=(',',':'))+'\n')
print(f'Published {len(features)} municipal parcel records')
