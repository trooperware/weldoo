"""Compare saved snapshots and prepare a local, non-executable import manifest."""
import argparse
from difflib import SequenceMatcher
import hashlib
import html
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlparse


def norm(value):
    value=unicodedata.normalize('NFKD',value or '').encode('ascii','ignore').decode().lower()
    return ' '.join(re.sub(r'[^a-z0-9 ]',' ',re.sub(r'\b20\d{2}\b','',value)).split())

def match(source,target):
    a,b=norm(source['title']),norm(target['title'])
    score=SequenceMatcher(None,a,b).ratio()
    year=str(source['edition_year']); target_year=(target.get('starts_at') or '')[:4]
    same_edition=not target_year or year==target_year
    source_id=source['source_key'].split(':')[1]
    parsed_url=urlparse(target.get('external_registration_url') or '')
    url_id=re.search(r'-(\d+)-\d+\.html$',parsed_url.path) if parsed_url.hostname in ('eventseye.com','www.eventseye.com') else None
    city=norm(source.get('city'));other_city=norm(target.get('event_city'))
    same_city=bool(city and other_city and city==other_city)
    same_date=bool(source.get('start_date') and source['start_date']==(target.get('starts_at') or '')[:10])
    tokens_a,tokens_b=set(a.split()),set(b.split())
    contained=bool(min(len(tokens_a),len(tokens_b))>=2 and (tokens_a<=tokens_b or tokens_b<=tokens_a))
    if same_edition and url_id and url_id[1]==source_id:return ('duplicate' if target_year else 'review'),'same_source_and_edition',score
    if same_edition and a==b and a:
        return ('duplicate' if same_date and same_city else 'review'),'same_title',score
    if same_edition and (score>=.78 or contained or (same_date and same_city and score>=.5)):
        return 'review','similar_title_or_location_date',score
    if not same_edition and a==b and a:return 'other_edition','same_title_different_year',score
    return 'none','no_match',score

def prepare(folder):
    folder=Path(folder);source_path=folder/'events.json';snapshot_path=folder/'weldoo-snapshot.json'
    sources=[r for r in json.loads(source_path.read_text()) if r['status']=='draft_review']
    snapshot=json.loads(snapshot_path.read_text());targets=snapshot['rows']
    if len(targets)!=snapshot['total']:raise ValueError('Incomplete target snapshot')
    if len({r['source_key'] for r in sources})!=len(sources):raise ValueError('Duplicate source keys')
    entries=[]
    for row in sources:
        comparisons=[]
        for target in targets:
            verdict,reason,score=match(row,target)
            comparisons.append(dict(weldoo_id=target['id'],title=target['title'],type=target['type'],status=target['status'],verdict=verdict,reason=reason,similarity=round(score,4)))
        matches=[x for x in comparisons if x['verdict'] in ('duplicate','review')]
        decision='exclude_duplicate' if any(x['verdict']=='duplicate' for x in matches) else 'hold_possible_duplicate' if matches else 'new_candidate'
        entries.append(dict(source_key=row['source_key'],decision=decision,matches=matches,closest_existing=max(comparisons,key=lambda x:x['similarity']) if comparisons else None,review_reasons=row['review_reasons'],source=row,proposed=dict(type='sector_event',status='draft',title=row['title'],event_country=row['country_code'],event_city=row['city'] if row['city']!='?' else None,location=row['venue'] or row['city'],published_at=None),date_only=dict(start=row['start_date'],end_inclusive=row['end_date']),ready_to_write=False))
    result=dict(source_count=len(sources),compared_records=len(targets),compared_sector_events=sum(r['type']=='sector_event' for r in targets),snapshot_at=snapshot['captured_at'],decisions={k:sum(r['decision']==k for r in entries) for k in ['new_candidate','exclude_duplicate','hold_possible_duplicate']},publication_enabled=False,write_enabled=False,global_blockers=['Confirm EventsEye reuse terms','Assign authorized Weldoo editorial owner without claiming organizer identity','Resolve date-only representation/timezone before generating timestamps','Prepare original editorial descriptions and verify official registration URLs','Re-read Weldoo and re-run matching immediately before any write; enforce unique source + edition atomically'],sha256={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [source_path,snapshot_path]},entries=entries)
    (folder/'import-plan.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    esc=lambda s:html.escape(str(s))
    rows=''.join('<tr><td>'+esc(r['source']['title'])+'</td><td>'+esc(r['decision'])+'</td><td>'+esc(', '.join(r['review_reasons']) or '—')+'</td></tr>' for r in entries)
    (folder/'comparacio.html').write_text('<!doctype html><meta charset="utf-8"><title>EventsEye — comparació Weldoo</title><style>body{font:16px system-ui;max-width:1100px;margin:40px auto;color:#242148}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}</style><h1>EventsEye — preparació local</h1><p>Comparació de 49 fires amb tots els registres de Weldoo, inclosos arxivats i tipus Academy. Consulta de PRO exclusivament en lectura. Cap esdeveniment creat ni publicat.</p><pre>'+esc(json.dumps({k:v for k,v in result.items() if k not in ['entries','sha256']},ensure_ascii=False,indent=2))+'</pre><p>Les coincidències aproximades es retenen per revisió. El pla no es pot executar com a inserció: falta resoldre els punts indicats. Les dates provisionals continuen sense hora ni data inventada.</p><table><tr><th>Fira</th><th>Resultat</th><th>Revisió de dades</th></tr>'+rows+'</table>')
    return {k:v for k,v in result.items() if k not in ['entries','sha256','global_blockers']}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('folder');a=p.parse_args();print(json.dumps(prepare(a.folder),indent=2))
