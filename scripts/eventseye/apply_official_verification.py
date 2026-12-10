"""Apply reviewed official evidence to local editorial metadata; never connects remotely."""
import collections
import datetime as dt
import hashlib
import html
import json
from pathlib import Path
import sqlite3
from urllib.parse import urlparse


def apply(folder, today=None):
    folder=Path(folder);today=today or dt.date.today()
    evidence=json.loads((folder/'official-verification.json').read_text())
    if len({v['source_key'] for v in evidence})!=len(evidence):raise ValueError('Duplicate verification keys')
    pending_hash=hashlib.sha256((folder/'pending-dates.json').read_bytes()).hexdigest()
    db=sqlite3.connect(folder/'editorial-drafts.sqlite3')
    provisional_before=db.execute("select * from local_drafts where queue='pending_date' order by source_key").fetchall()
    prepared=[]
    for v in evidence:
        row=db.execute('select id,source_json,editorial_json,queue from local_drafts where source_key=?',(v['source_key'],)).fetchone()
        if not row or row[3]=='pending_date':raise ValueError('Cannot verify missing/provisional entry')
        data=json.loads(row[1]);editorial=json.loads(row[2])
        if (data['start_date'],data['end_date_inclusive'],data['title'])!=(v['original_start_date'],v['original_end_date'],v['title']):raise ValueError('Evidence does not match current source')
        if v['registration_status']=='open' and not v['registration_url']:raise ValueError('Missing registration URL')
        if v['registration_status']!='open' and v['registration_url']:raise ValueError('Unverified registration cannot be enabled')
        for key in ['date_source_url','registration_url','registration_reference_url']:
            if v.get(key) and (urlparse(v[key]).scheme not in ['http','https'] or not urlparse(v[key]).hostname):raise ValueError('Invalid source URL')
        effective=dict(data)
        verified=v['date_status'] in ['confirmed','corrected']
        if v['official_start_date'] and v['official_end_date']:
            start=dt.date.fromisoformat(v['official_start_date']);end=dt.date.fromisoformat(v['official_end_date'])
            if end<start:raise ValueError('Invalid official date range')
            effective.update(start_date=start.isoformat(),end_date_inclusive=end.isoformat())
        past=bool(verified and effective['end_date_inclusive']<today.isoformat())
        state='excluded_past' if past else 'draft_verified' if verified else 'pending_official_confirmation'
        effective.update(date_verification=v['date_status'],registration_url=v['registration_url'] if verified and not past else None,registration_status=v['registration_status'],date_source_url=v['date_source_url'],review_state=state,published_at=None,publication_enabled=False)
        editorial['official_verification']=v
        prepared.append((v,row,data,editorial,effective,state))
    changed=0
    with db:
        for v,row,data,editorial,effective,state in prepared:
            queue='draft' if state=='draft_verified' else 'pending_review'
            payload=json.dumps(editorial,ensure_ascii=False,sort_keys=True)
            if row[2]!=payload or row[3]!=queue:
                db.execute('update local_drafts set editorial_json=?,queue=?,updated_at=? where source_key=?',(payload,queue,dt.datetime.now(dt.timezone.utc).isoformat(),v['source_key']));changed+=1
        if provisional_before!=db.execute("select * from local_drafts where queue='pending_date' order by source_key").fetchall():raise ValueError('Provisional records changed')
    exported=[dict(id=row[0],queue='draft' if state=='draft_verified' else 'pending_review',data=effective,original_source_data=data,editorial_overrides=editorial) for v,row,data,editorial,effective,state in prepared]
    db.close()
    summary=dict(reviewed=len(exported),changed=changed,states=dict(collections.Counter(r['data']['review_state'] for r in exported)),date_results=dict(collections.Counter(v['date_status'] for v in evidence)),registration_results=dict(collections.Counter(v['registration_status'] for v in evidence)),usable_registration_links=sum(bool(r['data']['registration_url']) for r in exported),provisional_unchanged=len(provisional_before),production_writes=0)
    (folder/'local-drafts.json').write_text(json.dumps(exported,ensure_ascii=False,indent=2)+'\n')
    (folder/'verification-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
    esc=lambda x:html.escape(str(x or '—'))
    link=lambda u,label:f'<a href="{esc(u)}">{label}</a>' if u else '—'
    cards=[]
    for r in exported:
        d=r['data'];v=r['editorial_overrides']['official_verification']
        cards.append(f'<article><h2>{esc(d["title"])}</h2><p><strong>{esc(d["review_state"])}</strong> · {esc(v["date_status"])}</p><p>Dates revisades: {esc(d["start_date"])} → {esc(d["end_date_inclusive"])}</p><p>Dates originals: {esc(v["original_start_date"])} → {esc(v["original_end_date"])}</p><p>{esc(v["notes"])}</p><p>{link(v["date_source_url"],"Font oficial de dates")}</p><p>Inscripció: <strong>{esc(v["registration_status"])}</strong> · {link(d["registration_url"],"Formulari disponible")}</p><p>{link(v["registration_reference_url"],"Pàgina consultada (pot estar tancada o ser d’una edició antiga)")}</p></article>')
    page='<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EventsEye — contrast oficial</title><style>body{font:16px system-ui;max-width:1000px;margin:32px auto;padding:16px;background:#f5f5fb;color:#242148}article{background:white;border:1px solid #ddd;border-radius:12px;padding:20px;margin:16px 0}h2{font-size:20px}a{color:#443ab9}pre{white-space:pre-wrap}</style><h1>Contrast oficial — 36 fires</h1><p>Verificació del 01/12/2026. Tot continua local i sense publicar. Cap formulari enviat. Una pàgina d’inscripció accessible no garanteix l’emissió final d’un tiquet; no s’han completat registres ni pagaments.</p><p>Les 13 fires provisionals es conserven pendents i sense canvis. Les confirmacions del saló principal no equivalen a confirmar la identitat d’una subfira. Les dates sense confirmació oficial es conserven només com a referència de la font original.</p><p>Abans de publicar: resoldre els pendents, compte editorial, reutilització, contingut i una nova comprovació de duplicats.</p><pre>'+esc(json.dumps(summary,ensure_ascii=False,indent=2))+'</pre>'+''.join(cards)+'</html>'
    if (folder / 'editorial-copy.json').is_file():
        from prepare_weldoo_package import prepare
        prepare(folder)
        page = page.replace('</h1>', '</h1><p><a href="fires-per-importar.html">Veure les descripcions i el lot d’importació</a></p>', 1)
    (folder/'contrast-oficial.html').write_text(page)
    (folder/'esborranys.html').write_text(page)
    assert hashlib.sha256((folder/'pending-dates.json').read_bytes()).hexdigest()==pending_hash
    return summary

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('folder');p.add_argument('--today');a=p.parse_args();print(json.dumps(apply(a.folder,dt.date.fromisoformat(a.today) if a.today else None),indent=2))
