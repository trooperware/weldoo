import datetime as dt
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import tempfile
import unittest
from apply_official_verification import apply
from create_local_drafts import build
ROOT=Path(__file__).resolve().parents[3]
class OfficialTests(unittest.TestCase):
    def test_evidence_apply_idempotence_and_provisional_isolation(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)
            for name in ['editorial-drafts.sqlite3','pending-dates.json','official-verification.json','import-plan.json','events.json','weldoo-snapshot.json']:
                shutil.copyfile(ROOT/'output/planning/eventseye-import-20261201'/name,out/name)
            before=(out/'pending-dates.json').read_bytes()
            result=apply(out,dt.date(2026,12,1))
            self.assertEqual(result['changed'],0)
            self.assertEqual(result['states'],{'draft_verified':28,'pending_official_confirmation':7,'excluded_past':1})
            self.assertEqual(result['usable_registration_links'],5)
            self.assertEqual((out/'pending-dates.json').read_bytes(),before)
            rows=json.loads((out/'local-drafts.json').read_text());emo=next(r for r in rows if r['data']['title']=='EMO MILANO')
            self.assertEqual(emo['data']['end_date_inclusive'],'2027-10-08')
            self.assertEqual(emo['original_source_data']['end_date_inclusive'],'2027-10-09')
            self.assertTrue(all(not r['data']['registration_url'] for r in rows if r['data']['registration_status']!='open'))
            build(out)
            self.assertEqual(next(r for r in json.loads((out/'local-drafts.json').read_text()) if r['data']['title']=='EMO MILANO')['data']['end_date_inclusive'],'2027-10-08')
            evidence=json.loads((out/'official-verification.json').read_text());evidence[0]['original_start_date']='2000-01-01';(out/'official-verification.json').write_text(json.dumps(evidence))
            db_before=hashlib.sha256((out/'editorial-drafts.sqlite3').read_bytes()).hexdigest()
            with self.assertRaisesRegex(ValueError,'Evidence does not match'):apply(out)
            self.assertEqual(hashlib.sha256((out/'editorial-drafts.sqlite3').read_bytes()).hexdigest(),db_before)
if __name__=='__main__':unittest.main()
