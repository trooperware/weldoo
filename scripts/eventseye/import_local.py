"""Offline EventsEye trial. Reads saved HTML; writes only a local SQLite review queue.
No network client, Supabase credentials, publication or production write capability.
"""
import argparse
import datetime as dt
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sqlite3
import unicodedata
from urllib.parse import urljoin

BASE = 'https://www.eventseye.com/fairs/'
COUNTRIES = {'Croatia':'HR','India':'IN','Poland':'PL','Turkey':'TR','Netherlands':'NL','Russia':'RU','Czech Republic':'CZ','Belarus':'BY','Germany':'DE','USA':'US','Italy':'IT','Spain':'ES','UK - United Kingdom':'GB','Thailand':'TH','Vietnam':'VN','Belgium':'BE','China':'CN','Korea South':'KR','France':'FR','Slovakia':'SK','Romania':'RO','Hungary':'HU','Malaysia':'MY','Indonesia':'ID','Kazakhstan':'KZ','Brazil':'BR','Finland':'FI','Sweden':'SE','Japan':'JP','Canada':'CA','Mexico':'MX','United Arab Emirates':'AE','Austria':'AT','Portugal':'PT','Taiwan':'TW','Switzerland':'CH','Australia':'AU'}

class Node:
    def __init__(self, tag='', attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []
    def text(self):
        return ' '.join(' '.join(c.text() if isinstance(c,Node) else c for c in self.children).split())
    def find(self, tag):
        return [c for c in self.children if isinstance(c,Node) for c in ([c] if c.tag==tag else []) + c.find(tag)]

class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root=Node(); self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        n=Node(tag,attrs);self.stack[-1].children.append(n)
        if tag not in {'br','img','meta','link','input','hr','source','area','wbr','embed','param','col','base'}:self.stack.append(n)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i].tag==tag:self.stack=self.stack[:i];break
    def handle_data(self,data):self.stack[-1].children.append(data)

def fingerprint(title,city,year):
    s=unicodedata.normalize('NFKD',f'{title}|{city}|{year}').encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9|]','',s)

def parse_page(path,today):
    parser=Parser();parser.feed(Path(path).read_bytes().decode('iso-8859-1'))
    tables=[t for t in parser.root.find('table') if 'tradeshows' in t.attrs.get('class','').split()]
    if len(tables)!=1:raise ValueError('Expected exactly one EventsEye table')
    table=tables[0]; expected=int(re.match(r'\d+',table.find('caption')[0].text())[0]); rows=[]
    for tr in table.find('tr'):
        cells=tr.find('td')
        if not cells:continue
        if len(cells)!=4:raise ValueError('Unexpected event columns')
        link=cells[0].find('a')[0];title=link.find('b')[0].text()
        source=urljoin(BASE,link.attrs['href']); match=re.search(r'-(\d+)-\d+\.html$',source)
        if not match or not source.startswith(BASE+'f-'):raise ValueError('Invalid event URL')
        rawdate=cells[3].text(); year=re.search(r'\b(20\d{2})\b',rawdate)
        if not year:raise ValueError('Missing edition year')
        year=year[0]; exact=re.match(r'^(\d{2}/\d{2}/\d{4})(?:\s|$)',rawdate)
        days=re.search(r'\b(\d+) days?\b',rawdate)
        start=dt.datetime.strptime(exact[1],'%m/%d/%Y').date() if exact else None
        end=start+dt.timedelta(days=int(days[1])-1) if start and days else None
        citylinks=[a for a in cells[2].find('a') if a.attrs.get('class')=='city']
        location=citylinks[0].text() if citylinks else cells[2].text()
        place=[a.text() for a in cells[2].find('a') if a.attrs.get('class')=='place']
        loc=re.match(r'^(.*?)\s*\(([^()]*)\)$',location)
        city,country=(loc[1],loc[2]) if loc else ('',location)
        reasons=[]
        if not exact:reasons.append('provisional_date')
        if start and not end:reasons.append('unknown_duration')
        if country not in COUNTRIES:reasons.append('unknown_country')
        if not city or city=='?':reasons.append('unknown_city')
        past=bool(end and end<today)
        rows.append(dict(source_key=f'eventseye:{match[1]}:{year}',source_url=source,title=title,edition_year=int(year),city=city,country=country,country_code=COUNTRIES.get(country),venue=place[0] if place else None,date_text=rawdate,start_date=start.isoformat() if start else None,end_date=end.isoformat() if end else None,date_precision='day' if exact else 'unconfirmed',timezone=None,event_language=None,review_reasons=reasons,status='excluded_past' if past else 'draft_review',fingerprint=fingerprint(title,city,year)))
    return expected,rows

def run(paths,out,today):
    parsed=[parse_page(p,today) for p in paths];expected={n for n,_ in parsed};rows=[r for _,rs in parsed for r in rs]
    if len(expected)!=1 or len(rows)!=next(iter(expected)):raise ValueError(f'Incomplete source: {len(rows)} rows; advertised {expected}')
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(out/'review.sqlite3')
    db.execute('create table if not exists drafts (source_key text primary key, fingerprint text not null, source_json text not null, manual_json text not null default \'{}\', updated_at text not null)')
    counts=dict(created=0,unchanged=0,updated=0,duplicate_rows=0,conflicts=0)
    conflicts=[];seen={};now=dt.datetime.now(dt.timezone.utc).isoformat()
    with db:
        for row in rows:
            key=row['source_key'];payload=json.dumps(row,ensure_ascii=False,sort_keys=True)
            if key in seen:
                if seen[key]!=payload:raise ValueError(f'Conflicting editions: {key}')
                counts['duplicate_rows']+=1;continue
            seen[key]=payload
            other=db.execute('select source_key from drafts where fingerprint=? and source_key!=?',(row['fingerprint'],key)).fetchone()
            if other:
                counts['conflicts']+=1;conflicts.append(dict(incoming=row,existing_key=other[0]));continue
            old=db.execute('select source_json from drafts where source_key=?',(key,)).fetchone()
            if old and old[0]==payload:counts['unchanged']+=1;continue
            db.execute('insert into drafts(source_key,fingerprint,source_json,updated_at) values(?,?,?,?) on conflict(source_key) do update set fingerprint=excluded.fingerprint,source_json=excluded.source_json,updated_at=excluded.updated_at',(key,row['fingerprint'],payload,now))
            counts['updated' if old else 'created']+=1
    saved=[json.loads(r[0]) for r in db.execute('select source_json from drafts order by source_key')];db.close()
    report=dict(as_of=today.isoformat(),source_rows=len(rows),stored=len(saved),**counts,past=sum(r['status']=='excluded_past' for r in saved),drafts=sum(r['status']=='draft_review' for r in saved),provisional=sum(r['date_precision']=='unconfirmed' for r in saved),input_sha256={Path(p).name:hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in paths},publication_enabled=False,access_license='Not established; local review only')
    (out/'conflicts.json').write_text(json.dumps(conflicts,ensure_ascii=False,indent=2)+'\n')
    (out/'events.json').write_text(json.dumps(saved,ensure_ascii=False,indent=2)+'\n')
    (out/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    esc=lambda x:html.escape(str(x or '—'))
    body=''.join('<tr>'+''.join(f'<td>{esc(r[k])}</td>' for k in ['title','city','country_code','date_text','status'])+f'<td><a href="{esc(r["source_url"])}">Origen</a></td></tr>' for r in saved)
    (out/'informe.html').write_text('<!doctype html><meta charset="utf-8"><title>EventsEye — prova local</title><style>body{font:15px system-ui;margin:32px;color:#242148}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}table{border-collapse:collapse}</style><h1>EventsEye — prova local</h1><p>Sense publicació ni connexió a PRO. Dades factuals, sense descripcions ni imatges. Drets de reutilització pendents de confirmar. Dates sense hora ni fus horari inventats. Esborranys en una base local de revisió, encara no són esdeveniments de Weldoo.</p><pre>'+esc(json.dumps(report,ensure_ascii=False,indent=2))+'</pre><table><tr><th>Fira</th><th>Ciutat</th><th>País</th><th>Data original</th><th>Estat</th><th>Font</th></tr>'+body+'</table>')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--html',nargs='+',required=True);p.add_argument('--out',required=True);p.add_argument('--today',default=dt.date.today().isoformat());a=p.parse_args()
    print(json.dumps(run(a.html,a.out,dt.date.fromisoformat(a.today)),indent=2))
