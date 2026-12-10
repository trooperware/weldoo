import json
from pathlib import Path
import shutil
import sqlite3
import tempfile
import unittest
from create_local_drafts import build

ROOT=Path(__file__).resolve().parents[3]
class DraftTests(unittest.TestCase):
    def test_partition_repeat_editorial_and_stale_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)
            for name in ['import-plan.json','events.json','weldoo-snapshot.json']:
                shutil.copyfile(ROOT/'output/planning/eventseye-import-20261201'/name,out/name)
            first=build(out)
            self.assertEqual((first['draft'],first['pending_date']),(36,13))
            drafts=json.loads((out/'local-drafts.json').read_text());pending=json.loads((out/'pending-dates.json').read_text())
            self.assertTrue(all(r['data']['status']=='draft' and r['data']['published_at'] is None for r in drafts))
            self.assertTrue(all(r['data']['start_date'] is None for r in pending))
            db=sqlite3.connect(out/'editorial-drafts.sqlite3');db.execute('update local_drafts set editorial_json=? where source_key=?',('{"title":"Editorial review"}',drafts[0]['data']['source_key']));db.commit();db.close()
            self.assertEqual(build(out)['unchanged'],49)
            updated=json.loads((out/'local-drafts.json').read_text())
            self.assertEqual(updated[0]['id'],drafts[0]['id']);self.assertEqual(updated[0]['editorial_overrides']['title'],'Editorial review')
            with (out/'events.json').open('a') as f:f.write(' ')
            with self.assertRaisesRegex(ValueError,'Input changed'):build(out)

if __name__=='__main__':unittest.main()
