"""Build local editorial drafts only. No network or production credentials."""
import argparse
import datetime as dt
import hashlib
import html
import json
from pathlib import Path
import sqlite3
import uuid


def build(folder):
    folder=Path(folder)
    plan=json.loads((folder/'import-plan.json').read_text())
    for name,digest in plan['sha256'].items():
        if hashlib.sha256((folder/name).read_bytes()).hexdigest()!=digest:
            raise ValueError(f'Input changed since comparison: {name}')
    entries=plan['entries']
    keys=[e['source_key'] for e in entries]
    if len(set(keys))!=len(keys):raise ValueError('Duplicate source keys')
    db=sqlite3.connect(folder/'editorial-drafts.sqlite3')
    db.execute("create table if not exists local_drafts (source_key text primary key, id text unique not null, queue text not null check(queue in ('draft','pending_date','pending_review')), source_json text not null, editorial_json text not null default '{}', updated_at text not null)")
    stats={'created':0,'updated':0,'unchanged':0}
    now=dt.datetime.now(dt.timezone.utc).isoformat()
    with db:
        for entry in entries:
            s=entry['source'];queue='pending_review'
            if entry['decision']=='new_candidate':
                queue='pending_date'
                if s['date_precision']=='day' and s['start_date'] and s['end_date']:
                    start=dt.date.fromisoformat(s['start_date']);end=dt.date.fromisoformat(s['end_date'])
                    if end<start:raise ValueError('Invalid date order')
                    queue='draft'
            record=dict(source_key=s['source_key'],source_url=s['source_url'],title=s['title'],type='sector_event',status='draft',start_date=s['start_date'],end_date_inclusive=s['end_date'],date_text=s['date_text'],date_verification='exact_in_eventseye_not_verified_with_organizer' if queue=='draft' else 'provisional',city=s['city'] if s['city']!='?' else None,country_code=s['country_code'],venue=s['venue'],description=None,editorial_owner=None,registration_url=None,timezone=None,language=None,images=[],published_at=None,review_reasons=s['review_reasons'],publication_enabled=False)
            payload=json.dumps(record,ensure_ascii=False,sort_keys=True)
            old=db.execute('select queue,source_json from local_drafts where source_key=?',(s['source_key'],)).fetchone()
            if old==(queue,payload):stats['unchanged']+=1;continue
            db.execute('insert into local_drafts(source_key,id,queue,source_json,updated_at) values(?,?,?,?,?) on conflict(source_key) do update set queue=excluded.queue,source_json=excluded.source_json,updated_at=excluded.updated_at',(s['source_key'],str(uuid.uuid5(uuid.NAMESPACE_URL,s['source_key'])),queue,payload,now))
            stats['updated' if old else 'created']+=1
    # Export only entries in this reviewed plan; previously retained rows stay in SQLite.
    rows=[dict(id=r[0],queue=r[1],data=json.loads(r[2]),editorial_overrides=json.loads(r[3])) for key in keys for r in db.execute('select id,queue,source_json,editorial_json from local_drafts where source_key=?',(key,))]
    db.close()
    summary={**stats,**{q:sum(r['queue']==q for r in rows) for q in ['draft','pending_date','pending_review']},'production_writes':0}
    for q,name in [('draft','local-drafts.json'),('pending_date','pending-dates.json'),('pending_review','pending-review.json')]:
        (folder/name).write_text(json.dumps([r for r in rows if r['queue']==q],ensure_ascii=False,indent=2)+'\n')
    (folder/'draft-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
    esc=lambda x:html.escape(str(x or '—'))
    sections=[]
    for q,title in [('draft','Esborranys locals amb dates exactes'),('pending_date','Pendents de confirmar dates'),('pending_review','Pendents de revisar duplicats')]:
        cards=[]
        for r in rows:
            if r['queue']!=q:continue
            d=r['data'];cards.append(f'<article><h3>{esc(d["title"])}</h3><p>{esc(d["city"])} · {esc(d["country_code"])} · {esc(d["venue"])}</p><p>{esc(d["date_text"])}</p><p>Inici: {esc(d["start_date"])} · Últim dia: {esc(d["end_date_inclusive"])}</p><a href="{esc(d["source_url"])}">Fitxa d’origen</a></article>')
        sections.append(f'<section><h2>{title} ({len(cards)})</h2>'+''.join(cards)+'</section>')
    (folder/'esborranys.html').write_text('<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EventsEye — esborranys locals</title><style>body{font:16px system-ui;max-width:1000px;margin:32px auto;padding:16px;color:#242148;background:#f5f5fb}article{background:white;border:1px solid #ddd;border-radius:12px;padding:20px;margin:16px 0}h3{margin-top:0}a{color:#443ab9}</style><h1>EventsEye — esborranys locals</h1><p>Sense publicació ni modificacions a PRO. Les dates exactes consten a EventsEye; no s’han contrastat amb els organitzadors. El final és inclusiu i calculat amb la durada indicada. No s’han inventat hores ni fusos horaris.</p><p>Abans de publicar: confirmar reutilització, assignar responsable editorial, completar descripció pròpia i inscripció oficial, revisar dates i repetir el control de duplicats.</p>'+''.join(sections)+'</html>')
    if (folder/'official-verification.json').exists():
        from apply_official_verification import apply
        summary['official_review'] = apply(folder)
    return summary

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('folder');a=p.parse_args();print(json.dumps(build(a.folder),indent=2))
