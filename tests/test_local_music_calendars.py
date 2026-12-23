import unittest
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import patch
from scripts import refresh_content as rc

class LocalMusicCalendarsTest(unittest.TestCase):
    def test_washington_utc_dates_winter_and_dst(self):
        fixture="""Upcoming Events
12.27 / 12:30 AM
Live Music: The Acoustic Muse
04.30 / 11:30 PM
Live Music: Scott & Heather
Explore Our Offerings"""
        src={'id':'washington-no7-events','url':'https://washingtonno7.com/'}
        rows=rc.parse_washington_no7_cards(fixture,src,datetime(2026,12,22,22,tzinfo=rc.TZ))
        self.assertEqual([(x['start']['date'],x['start']['time']) for x in rows],
                         [('2026-12-26','19:30'),('2027-04-30','19:30')])

    def test_secondary_must_be_recent_and_attributed(self):
        fixture="""Upcoming Events
Live Music: The Acoustic Muse
Sat, Dec 26, 2026 7:30 PM Share
Source: washingtonno7.com · Last verified Dec 21, 2026
Live Music: Old listing
Fri, Jan 1, 2027 7:30 PM Share
Source: washingtonno7.com · Last verified Nov 24, 2026
Recent Past Events"""
        src={'id':'washington-no7-events','url':'https://washingtonno7.com/','ingestion':{'secondary_calendar_url':'https://www.orionsmap.com/venues/ma/norwood/washington-no7'}}
        rows=rc.parse_washington_secondary_cards(fixture,src,datetime(2026,12,22,22,tzinfo=rc.TZ))
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['start']['time'],'19:30')

    @unittest.skipUnless(rc.BeautifulSoup,'HTML parser unavailable')
    def test_ticket_calendar_venue_and_local_time(self):
        fixture="""<article><h2><a href="/event/index/880123/WEDNESDAVE-BLUES-5">WEDNESDAVE BLUES 5</a></h2>
<a href="/event/index/880123/WEDNESDAVE-BLUES-5">The Fallout Shelter 61 Endicott Street, Norwood, MA, 02062</a>
<p>Jan 27, 2027, 7:00 PM</p><a href="/event/index/880123/WEDNESDAVE-BLUES-5">More Info</a></article>"""
        with patch.object(rc,'request',return_value=SimpleNamespace(text=fixture)),patch.object(rc,'now_local',return_value=datetime(2026,12,22,22,tzinfo=rc.TZ)):
            rows=rc.events_from_fallout_ticket_calendar({'id':'fallout-shelter','ingestion':{}})
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['start'],{'date':'2027-01-27','time':'19:00'})
        self.assertEqual(rows[0]['venue'],'The Fallout Shelter')

if __name__=='__main__':
    unittest.main()
