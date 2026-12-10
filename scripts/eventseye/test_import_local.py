import datetime as dt
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from import_local import run, parse_page


def fixture(rows, count=None):
    body=''.join(f'<tr><td><a href="f-fair-{ident}-1.html"><b>{title}</b><i>Do not copy this description</i></a></td><td>annual</td><td><a class="city">Madrid (Spain)</a></td><td>{date}<br><i>2 days</i></td></tr>' for ident,title,date in rows)
    return f'<table class="tradeshows"><caption>{len(rows) if count is None else count} Trade Shows</caption>{body}</table>'

class ImportTests(unittest.TestCase):
    def test_idempotence_update_manual_and_editions(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'input.html';out=Path(tmp)/'out';today=dt.date(2026,12,1)
            rows=[('123','TEST FAIR','12/03/2026'),('123','TEST FAIR','12/03/2027')]
            p.write_text(fixture(rows));self.assertEqual(run([p],out,today)['created'],2)
            self.assertEqual(run([p],out,today)['unchanged'],2)
            db=sqlite3.connect(out/'review.sqlite3');db.execute('update drafts set manual_json=?',('{"title":"Editorial"}',));db.commit();db.close()
            rows[0]=('123','TEST FAIR','12/05/2026');p.write_text(fixture(rows))
            self.assertEqual(run([p],out,today)['updated'],1)
            db=sqlite3.connect(out/'review.sqlite3');self.assertEqual(db.execute('select count(*) from drafts where manual_json=?',('{"title":"Editorial"}',)).fetchone()[0],2);db.close()
            self.assertNotIn('Do not copy', (out/'events.json').read_text())
    def test_duplicates_conflicts_and_incomplete(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'input.html';out=Path(tmp)/'out';today=dt.date(2026,12,1)
            row=('123','TEST FAIR','12/03/2026')
            p.write_text(fixture([row,row]));result=run([p],out,today);self.assertEqual(result['stored'],1);self.assertEqual(result['duplicate_rows'],1)
            p.write_text(fixture([('456','TEST FAIR','12/03/2026')]))
            self.assertEqual(run([p],out,today)['conflicts'],1)
            p.write_text(fixture([row],count=2))
            with self.assertRaises(ValueError):run([p],out,today)
    def test_date_precision_and_past(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'input.html';p.write_text(fixture([('1','PAST','11/01/2026'),('2','ONGOING','11/30/2026'),('3','UNCERTAIN','March 2027 (?)')]))
            _,rows=parse_page(p,dt.date(2026,12,1))
            self.assertEqual(rows[0]['status'],'excluded_past');self.assertEqual(rows[1]['status'],'draft_review');self.assertIsNone(rows[2]['start_date']);self.assertIn('provisional_date',rows[2]['review_reasons'])

if __name__=='__main__':unittest.main()
