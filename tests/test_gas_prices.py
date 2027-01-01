import importlib.util
import sys
import unittest
from unittest.mock import patch
from pathlib import Path
from datetime import timedelta

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from gas_price_common import STATIONS,address_matches,merge,iso,now,needs_fallback,report_age_hours

def load(name,filename):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).resolve().parents[1]/'scripts'/filename)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

google=load('google_gas','update-gas-prices.py')
fallback=load('free_gas','update-free-gas-prices.py')

class GasPriceTests(unittest.TestCase):
    def test_route_alias_keeps_number_and_town(self):
        spec=STATIONS[3]
        self.assertTrue(address_matches(spec,'515 Boston-Providence Turnpike','NORWOOD','MA'))
        self.assertFalse(address_matches(spec,'5150 Providence Hwy','Norwood','MA'))
        self.assertFalse(address_matches(spec,'515 Providence Hwy','Walpole','MA'))
        self.assertFalse(address_matches(spec,'515 Providence Hwy','Norwood','OH'))

    def test_wrong_google_top_result_is_not_used(self):
        def candidate(pid,number):
            return {'id':pid,'types':['gas_station'],'displayName':{'text':'Shell'},'addressComponents':[
                {'types':['street_number'],'shortText':number},
                {'types':['route'],'shortText':'Walpole St'},
                {'types':['locality'],'shortText':'Norwood'},
                {'types':['administrative_area_level_1'],'shortText':'MA'}]}
        details=[]
        def fetch(url,body=None,fields=None):
            if body:return {'places':[candidate('wrong','49'),candidate('correct','491')]}
            details.append(url)
            return {'id':'correct','fuelOptions':{'fuelPrices':[{'type':'REGULAR_UNLEADED','updateTime':iso(now()),'price':{'currencyCode':'USD','units':'4','nanos':99000000}}]}}
        prices,status=google.lookup(STATIONS[9],fetch)
        self.assertEqual(details,['https://places.googleapis.com/v1/places/correct'])
        self.assertEqual(prices['regular']['price'],4.099)
        self.assertFalse(status['candidates'][0]['address_verified'])

    def test_empty_google_result_retries_address_query(self):
        calls=[]
        def fetch(url,body=None,fields=None):
            calls.append(body['textQuery'])
            return {'places':[]}
        prices,status=google.lookup(STATIONS[0],fetch)
        self.assertEqual(len(calls),2)
        self.assertEqual(status['outcome'],'no_verified_station')

    def test_known_station_name_can_use_exact_address_without_google_type(self):
        candidate={'id':'gulf','types':['car_repair'],'displayName':{'text':'Gulf'},'addressComponents':[
            {'types':['street_number'],'shortText':'145'},
            {'types':['route'],'shortText':'Broadway'},
            {'types':['locality'],'shortText':'Norwood'},
            {'types':['administrative_area_level_1'],'shortText':'MA'}]}
        def fetch(url,body=None,fields=None):
            return {'places':[candidate]} if body else {'id':'gulf','fuelOptions':{}}
        prices,status=google.lookup(STATIONS[1],fetch)
        self.assertEqual(status['outcome'],'no_usable_fuel_prices')
        self.assertTrue(status['candidates'][0]['address_verified'])
        self.assertTrue(status['candidates'][0]['station_verified'])

    def test_sharon_gas_forecourt_address_is_distinct_from_warehouse(self):
        self.assertTrue(address_matches(STATIONS[13],'162 Old Post Road','Sharon','MA'))
        self.assertFalse(address_matches(STATIONS[13],'164 Old Post Road','Sharon','MA'))

    def test_failed_lookup_keeps_prices_and_dates_identical(self):
        old={'regular':4.259,'checked':'2026-10-07T03:42:00Z'}
        result,changed=merge(old,{})
        self.assertEqual(result,old)
        self.assertEqual(changed,[])

    def test_new_regular_does_not_refresh_older_premium(self):
        old_date=iso(now()-timedelta(days=5))
        old={'regular':4.1,'premium':4.8,'updated':old_date,'source':'Original'}
        result,changed=merge(old,{'regular':{'price':4.0,'updated':iso(now()),'source':'Backup'}})
        self.assertEqual(changed,['regular'])
        self.assertEqual(result['fuel_reports']['premium']['updated'],old_date)
        self.assertEqual(result['premium'],4.8)

    def test_older_backup_cannot_replace_newer_price(self):
        old={'regular':4.1,'updated':iso(now()-timedelta(hours=1))}
        result,changed=merge(old,{'regular':{'price':3.1,'updated':iso(now()-timedelta(hours=2))}})
        self.assertEqual(result,old)

    def test_future_or_missing_timestamp_is_rejected(self):
        for date in [None,'not-a-date',iso(now()+timedelta(days=1))]:
            result,changed=merge({}, {'regular':{'price':4.0,'updated':date}})
            self.assertEqual(result,{})

    def test_gasbuddy_uses_credit_price_and_report_timestamp(self):
        row={'station_id':'123','currency':'USD','unit_of_measure':'gallons',
             'address':{'line1':'491 Walpole St','locality':'Norwood','region':'MA'},
             'regular_gas':{'price':4.039,'cash_price':3.939,'deal_price':3.5,'last_updated':iso(now())}}
        prices,count=fallback.community_prices(STATIONS[9],[row])
        self.assertEqual(count,1)
        self.assertEqual(prices['regular']['price'],4.039)
        self.assertEqual(prices['regular']['payment'],'credit')
        row['address']['locality']='Walpole'
        self.assertEqual(fallback.community_prices(STATIONS[9],[row]),({},0))

    def test_gasbuddy_undated_cash_only_prices_are_not_used(self):
        row={'station_id':'123','currency':'USD','unit_of_measure':'gallons',
             'address':{'line1':'491 Walpole St','locality':'Norwood','region':'MA'},
             'regular_gas':{'price':None,'cash_price':3.939,'last_updated':iso(now())}}
        self.assertEqual(fallback.community_prices(STATIONS[9],[row])[0],{})

    def test_costco_observation_is_not_a_report_date(self):
        html='Dedham Warehouse 200 LEGACY BLVD <span class="gas-type">Regular</span><br><span class="h3-style-guide">$3.83<sup>9</sup></span>'
        prices=fallback.costco_prices(STATIONS[12],html,'https://www.costco.com/warehouse-locations-319.html',iso(now()))
        self.assertEqual(prices['regular']['price'],3.839)
        self.assertNotIn('updated',prices['regular'])
        result,_=merge({'regular':4.0,'updated':iso(now()-timedelta(days=5))},prices)
        self.assertNotIn('updated',result)
        self.assertIn('observed_at',result)
        self.assertFalse(needs_fallback(result))
        self.assertEqual(fallback.costco_prices(STATIONS[12],html.replace('200 LEGACY','201 LEGACY'),'url',iso(now())),{})

    def test_gaswiser_city_requires_per_row_exact_timestamp_and_address(self):
        recent=now()-timedelta(hours=3)
        ts=recent.strftime('%d %b %Y, %H:%M UTC')
        html=f'''<ul>
          <li>Norwood BJ's Club #0904<div>1412-1420 Boston Providence Turnpike</div><div>Norwood, MA</div><span>Regular</span><b>$2.99</b><span>Last updated {ts}</span></li>
          <li>Gulf<div>145 Broadway</div>Norwood, MA <span>Regular</span><b>$3.25</b></li>
          <li>Shell<div>491 Walpole St</div>Norwood, MA <span>Regular</span><b>$3.25</b><span>Last updated {ts}</span></li>
          <li>Mr Franks Food Mart Walnut Avenue Norwood, MA Regular$3.25 Last updated {ts}</li>
          <li>Mobil 499 Washington St Walpole, MA Regular$3.25 Last updated {ts}</li>
          <li>Irving 69 Providence Hwy Norwood, MA Premium$4.19 Last updated {ts}</li>
        </ul>'''
        rows=fallback.gaswiser_city_prices(html,'regular','url')
        self.assertEqual(set(rows),{"BJ's Gas Station",'Shell — Walpole Street'})
        self.assertEqual(rows["BJ's Gas Station"]['payment'],'membership')
        self.assertEqual(rows['Shell — Walpole Street']['updated'],iso(recent.replace(second=0,microsecond=0)))
        self.assertEqual(fallback.gaswiser_city_prices(html,'premium','url')['Irving Oil / Rojo']['price'],4.19)

    def test_dated_gaswiser_takes_priority_over_relative_gasdip(self):
        old={'regular':4.32,'fuel_reports':{'regular':{'source':'GasDip public listing','reported_text':'last seen 5 hours ago'}}}
        incoming={'regular':{'price':3.25,'source':'GasWiser public listing','updated':iso(now()-timedelta(hours=24))}}
        row,changed=merge(old,incoming)
        self.assertEqual(changed,['regular'])
        self.assertEqual(row['regular'],3.25)
        back,changed=merge(row,{'regular':{'price':4.32,'source':'GasDip public listing','reported_text':'last seen 1 hour ago'}})
        self.assertEqual(changed,[])
        self.assertEqual(back,row)

    def test_relative_age_is_anchored_and_never_refreshed_by_identical_report(self):
        at=now()
        incoming={'regular':{'price':3.45,'source':'GasDip public listing','reported_text':'last seen 6 hours ago'}}
        with patch('gas_price_common.now',return_value=at):
            row,changed=merge({},incoming)
            self.assertEqual(changed,['regular'])
            self.assertEqual(row['fuel_reports']['regular']['estimated_reported_at'],iso(at-timedelta(hours=6)))
        with patch('gas_price_common.now',return_value=at+timedelta(hours=43)):
            self.assertEqual(merge(row,incoming),(row,[]))
            self.assertEqual(merge(row,{}),(row,[]))
            self.assertEqual(report_age_hours(row['fuel_reports']['regular']),49)
            self.assertTrue(needs_fallback(row))
            new,changed=merge(row,{'regular':{**incoming['regular'],'price':3.40}})
            self.assertEqual(changed,['regular'])
            self.assertEqual(report_age_hours(new['fuel_reports']['regular']),6)

    def test_unanchored_legacy_relative_report_is_not_fresh(self):
        incoming={'regular':{'price':3.45,'source':'GasDip public listing','reported_text':'last seen 6 hours ago'}}
        old={'regular':3.45,'fuel_reports':{'regular':{k:v for k,v in incoming['regular'].items() if k!='price'}}}
        self.assertTrue(needs_fallback(old))
        self.assertEqual(merge(old,incoming),(old,[]))

if __name__=='__main__':unittest.main()
