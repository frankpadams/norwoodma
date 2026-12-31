#!/usr/bin/env python3
"""Free fallbacks: verified Costco, GasBuddy, GasWiser and GasDip reports."""
import asyncio
import logging
import re
import urllib.request
from html import unescape
from datetime import datetime, timezone
from gas_price_common import (STATIONS,OUT,STATUS,read,write,merge,needs_fallback,
                              address_matches,usable_price,now,iso,stamp,sync_station_inventory)

COSTCO={
    'Costco Gas — Dedham':{'url':'https://www.costco.com/warehouse-locations-319.html','address':'200 legacy blvd'},
    'Costco Gas — Sharon':{'url':'https://www.costco.com/warehouse-locations-1704.html','address':'160 old post road'},
}

GASWISER_CITY = 'https://www.gaswiser.com/city/norwood-ma'
GASWISER_PAGES = {
    'regular': GASWISER_CITY,
    'midgrade': GASWISER_CITY+'/fuel/midgrade',
    'premium': GASWISER_CITY+'/fuel/premium',
    'diesel': GASWISER_CITY+'/fuel/diesel',
}
GASDIP={
    'Norwood Gulf':'https://gasdip.com/station/norwood-gulf-norwood-ma-4a5ee8jk',
    'Gulf — Broadway':'https://gasdip.com/station/gulf-norwood-ma-97y96q8d',
    "Mr. Frank's Food Mart":'https://gasdip.com/station/mr-franks-food-mart-norwood-ma-xht44jp3',
    'Sunoco — Route 1':'https://gasdip.com/station/sunoco-norwood-ma-s295jxg4',
    'Mobil — Route 1':'https://gasdip.com/station/mobil-norwood-ma-jfef9x0t',
    'Irving Oil / Rojo':'https://gasdip.com/station/marathon-norwood-ma-r5t1afm6',
    "BJ's Gas Station":'https://gasdip.com/station/bj-s-gas-station-norwood-ma-fg2v4v44',
    'CITGO':'https://gasdip.com/station/citgo-norwood-ma-k3v2zfyx',
    'Shell — Pleasant Street':'https://gasdip.com/station/shell-norwood-ma-7pemzp0e',
    'Mobil / On the Run — Norwood Center':'https://gasdip.com/station/mobil-norwood-ma-kanc4sc0',
}

def page_text(html):
    text=unescape(re.sub(r'<[^>]+>', '\n', html))
    return re.sub(r'\n+', '\n', re.sub(r'[ \t]+', ' ', text)).strip()

def gaswiser_city_prices(html,fuel,url,at=None):
    """Read only exact address + grade + price + per-row UTC time from the public city list."""
    at=at or now()
    grade={'regular':r'Regular(?:\s+Gas)?','midgrade':r'Mid[- ]?grade(?:\s+Gas)?',
           'premium':r'Premium(?:\s+Gas)?','diesel':r'Diesel'}[fuel]
    # Ignore scripts/styles and flatten markup including the price label's nested spans.
    text=page_text(re.sub(r'<(script|style)\b[^>]*>.*?</\1\s*>',' ',html,flags=re.I|re.S))
    text=re.sub(r'\s+',' ',text)
    out={}
    for spec in STATIONS:
        if spec['city']!='Norwood':continue
        numbers='|'.join(re.escape(n) for n in sorted(spec['numbers'],key=len,reverse=True))
        pattern=(r'(?<![\w.-])((?:'+numbers+r')\s+[A-Za-z][A-Za-z .\x27–-]{0,70}?)'
                 r'\s*,?\s+Norwood,\s*MA\b(?:\s*,?\s*02062)?\s*'+grade+
                 r'\s*\$\s*(\d+\.\d{2,3})(?:\s*/\s*gal)?\s*Last updated:?\s*'
                 r'(\d{1,2}\s+[A-Za-z]{3}\s+\d{4},\s*\d{1,2}:\d{2}\s*UTC)')
        for match in re.finditer(pattern,text,re.I):
            if not address_matches(spec,match[1],'Norwood','MA'):continue
            try: dt=datetime.strptime(match[3].upper(),'%d %b %Y, %H:%M UTC').replace(tzinfo=timezone.utc)
            except ValueError:continue
            price=float(match[2])
            if not usable_price(price,iso(dt),at):continue
            report={'price':price,'updated':iso(dt),'source':'GasWiser public listing','source_url':url}
            if spec['name']=="BJ's Gas Station":report['payment']='membership'
            previous=out.get(spec['name'])
            if not previous or stamp(previous['updated'])<dt:out[spec['name']]=report
    return out


def gasdip_prices(spec,html,url):
    text=page_text(html)
    address=re.search(r'((?:\d+)(?:[-–]\d+)?\s+[^,\n]+),\s*([^,\n]+),\s*MA\b',text,re.I)
    if not address or not address_matches(spec,address.group(1),address.group(2),'MA'):return {}
    fuels={'Unleaded 87':'regular','Midgrade 89':'midgrade','Premium 91+':'premium','Premium 91':'premium','Diesel':'diesel'}
    out={}
    for title,fuel in fuels.items():
        pattern=re.escape(title)+r'\s*[-—]?\s*\$(\d+\.\d{2})\s*(\d+)\s*(minutes?|mins?|m|hours?|hrs?|h|days?|d)\s+ago'
        match=re.search(pattern,text,re.I)
        if not match:continue
        unit=match[3].lower()
        age_unit='minutes' if unit.startswith('minute') or unit in ('m','min','mins') else 'hours' if unit.startswith('hour') or unit in ('h','hr','hrs') else 'days'
        out[fuel]={'price':float(match[1]),'reported_text':f'last seen {match[2]} {age_unit} ago',
                   'source':'GasDip public listing','source_url':url}
    return out

def fetch_html(url):
    request=urllib.request.Request(url,headers={'User-Agent':'Norwood.ma gas-price updater (+https://norwood.ma/about.html)','Accept':'text/html'})
    with urllib.request.urlopen(request,timeout=25) as response:
        return response.read().decode('utf-8','replace')

def costco_prices(spec,html,url,observed_at):
    text=unescape(re.sub('<[^>]+>',' ',html))
    text=re.sub(r'\s+',' ',text).lower()
    # A curated warehouse URL still has to identify the expected warehouse/address.
    warehouse=COSTCO.get(spec['name'],{})
    if spec['city'].lower()+' warehouse' not in text or not re.search(r'\b'+re.escape(warehouse.get('address','INVALID'))+r'\b',text):
        return {}
    out={}
    pattern=r'class=["\']gas-type["\']\s*>\s*(Regular|Premium|Diesel)\s*</span>\s*<br\s*/?>\s*<span[^>]*>\s*\$(\d+\.\d{2})(?:\s*<sup>\s*(\d)\s*</sup>)?'
    for match in re.finditer(pattern,html,re.I):
        price=float(match[2]+(match[3] or ''))
        if usable_price(price,observed_at):
            out[match[1].lower()]={'price':price,'observed_at':observed_at,
                'source':'Costco official warehouse page','source_url':url,'payment':'membership'}
    return out

def community_prices(spec,items):
    out={}
    matches=[]
    for item in items:
        address=item.get('address') or {}
        if not isinstance(address,dict):continue
        if address_matches(spec,address.get('line1',''),address.get('locality',''),address.get('region','')):
            matches.append(item)
    for item in matches:
        # The library price field is credit pump price, not deal/cashback price.
        if item.get('currency')!='USD' or str(item.get('unit_of_measure','')).lower() not in ('gallon','gallons','gal'):
            continue
        for key,fuel in [('regular_gas','regular'),('midgrade_gas','midgrade'),('premium_gas','premium'),('diesel','diesel')]:
            node=item.get(key) or {}
            dt=stamp(node.get('last_updated'))
            price=node.get('price')
            if not usable_price(price,node.get('last_updated')):continue
            if fuel in out and stamp(out[fuel]['updated'])>=dt:continue
            out[fuel]={'price':round(price,3),'updated':iso(dt),'source':'GasBuddy community report',
                       'source_url':'https://www.gasbuddy.com/station/'+str(item['station_id']),'payment':'credit'}
    return out,len(matches)

async def gasbuddy_rows(zips):
    # Third-party debug/error logs can dump anti-bot HTML; retain only our safe outcome.
    logging.getLogger('py_gasbuddy').setLevel(logging.CRITICAL)
    from py_gasbuddy import GasBuddy
    client=GasBuddy(timeout=20000)
    rows=[]
    for zip_code in zips:
        cursor=None
        seen=set()
        for _ in range(3):
            response=await client.price_lookup_service(zipcode=int(zip_code),limit=100,cursor=cursor)
            rows.extend(response.get('results',[]))
            cursor=response.get('next_cursor')
            if not cursor or cursor in seen:break
            seen.add(cursor)
    return rows

def main():
    payload=read(OUT,{'stations':{}})
    rows=sync_station_inventory(payload.setdefault('stations',{}))
    status=read(STATUS,{'stations':{}})
    status['generated_at']=iso(now())
    count=0
    # Four city-level pages cover many stations without per-station requests.
    preferred={}
    gaswiser_outcomes={}
    for fuel,url in GASWISER_PAGES.items():
        try:
            found=gaswiser_city_prices(fetch_html(url),fuel,url)
            gaswiser_outcomes[fuel]={'outcome':'prices_observed' if found else 'no_timestamped_matches','matched_stations':len(found),'source_url':url}
            for label,report in found.items():preferred.setdefault(label,{})[fuel]=report
        except Exception as exc:
            gaswiser_outcomes[fuel]={'outcome':'source_unavailable','error':type(exc).__name__,'source_url':url}
    status['gaswiser_city']=gaswiser_outcomes
    for spec in STATIONS:
        label=spec['name']
        if spec['city']!='Norwood':continue
        incoming=preferred.get(label,{})
        result,accepted=merge(rows.get(label,{}),incoming)
        if accepted:rows[label]=result
        count+=len(accepted)
        status.setdefault('stations',{}).setdefault(label,{})['gaswiser']={
            'outcome':'prices_observed' if incoming else 'no_timestamped_matches',
            'accepted_grades':accepted,'source_url':GASWISER_CITY}
    for spec in STATIONS:
        label=spec['name']
        for provider,registry,parser in (
            ('gasdip',GASDIP,gasdip_prices),
        ):
            if label not in registry:continue
            try:
                url=registry[label]
                incoming=parser(spec,fetch_html(url),url)
                result,accepted=merge(rows.get(label,{}),incoming)
                if accepted:rows[label]=result
                count+=len(accepted)
                diagnostic={'outcome':'prices_observed' if incoming else 'no_recent_prices',
                            'accepted_grades':accepted,'source_url':url}
            except Exception as exc:
                diagnostic={'outcome':'source_unavailable','error':type(exc).__name__}
            status.setdefault('stations',{}).setdefault(label,{})[provider]=diagnostic
            print(label+' '+provider.title()+': '+diagnostic['outcome'])
        if label in COSTCO:
            try:
                url=COSTCO[label]['url']
                incoming=costco_prices(spec,fetch_html(url),url,iso(now()))
                result,accepted=merge(rows.get(label,{}),incoming)
                if accepted:rows[label]=result
                count+=len(accepted)
                diagnostic={'outcome':'prices_observed' if incoming else 'no_verified_prices','accepted_grades':accepted,'source_url':url}
            except Exception as exc:
                diagnostic={'outcome':'source_unavailable','error':type(exc).__name__}
            status.setdefault('stations',{}).setdefault(label,{})['costco']=diagnostic
            print(label+' Costco: '+diagnostic['outcome'])
    targets=STATIONS
    try:
        items=asyncio.run(asyncio.wait_for(gasbuddy_rows(sorted({s['zip'] for s in targets})),timeout=120))
        for spec in targets:
            label=spec['name']
            incoming,matched=community_prices(spec,items)
            result,accepted=merge(rows.get(label,{}),incoming)
            if accepted:rows[label]=result
            count+=len(accepted)
            diagnostic={'outcome':'prices_returned' if incoming else 'no_timestamped_prices' if matched else 'no_address_match',
                        'matched_stations':matched,'accepted_grades':accepted}
            status.setdefault('stations',{}).setdefault(label,{})['gasbuddy']=diagnostic
            print(label+' GasBuddy: '+diagnostic['outcome'])
    except Exception as exc:
        for spec in targets:
            status.setdefault('stations',{}).setdefault(spec['name'],{})['gasbuddy']={'outcome':'source_unavailable','error':type(exc).__name__}
        print('::warning::GasBuddy unavailable ('+type(exc).__name__+'); preserved existing prices and dates.')
    payload['generated_at']=iso(now())
    payload['source']='Station-specific fuel reports; see per-fuel provenance'
    write(OUT,payload)
    status['unresolved_stations']=[s['name'] for s in STATIONS if needs_fallback(rows.get(s['name'],{}))]
    write(STATUS,status)
    if status['unresolved_stations']:
        print('::warning::No recent regular price: '+', '.join(status['unresolved_stations']))
    print(f'Accepted {count} newer fallback fuel reports.')

if __name__=='__main__':main()
