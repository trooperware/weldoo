import unittest
from prepare_import import match
class MatchTests(unittest.TestCase):
    def setUp(self):
        self.s=dict(source_key='eventseye:123:2027',title='WÉLDING FAIR',edition_year=2027,city='Madrid',start_date='2027-03-01')
        self.t=dict(title='Welding Fair 2027',starts_at='2027-03-01T10:00:00Z',event_city='Madrid')
    def test_exact(self):self.assertEqual(match(self.s,self.t)[0],'duplicate')
    def test_other_edition(self):self.t['starts_at']='2026-03-01';self.assertEqual(match(self.s,self.t)[0],'other_edition')
    def test_unknown_date(self):self.t['starts_at']=None;self.assertEqual(match(self.s,self.t)[0],'review')
    def test_changed_date(self):self.t['starts_at']='2027-04-01';self.assertEqual(match(self.s,self.t)[0],'review')
    def test_source_link(self):self.t.update(title='Renamed exhibition',external_registration_url='https://www.eventseye.com/fairs/f-fair-123-1.html');self.assertEqual(match(self.s,self.t)[0],'duplicate')
    def test_similar(self):self.t['title']='Welding Fair Europe';self.assertEqual(match(self.s,self.t)[0],'review')
    def test_unrelated(self):self.t['title']='Advanced TIG community meetup';self.assertEqual(match(self.s,self.t)[0],'none')
if __name__=='__main__':unittest.main()
