"""Assemble the local Weldoo draft package from verified fairs and reviewed copy."""
import argparse
import datetime as dt
import html
import json
from pathlib import Path
import sqlite3


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def save(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(path)


def review_page(events, held):
    esc = html.escape
    cards = []
    for event in sorted(events, key=lambda e: (e['start_date'], e['title'])):
        signup = ''
        if event['external_registration_url']:
            signup = f' · <a href="{esc(event["external_registration_url"])}">Inscripció oficial</a>'
        cards.append(f'<article><h2>{esc(event["title"])}</h2><p>{event["start_date"]} – {event["end_date_inclusive"]} · {esc(event["location"])}</p>'
                     f'<p lang="en">{esc(event["description"])}</p><a href="{esc(event["description_source_url"])}">Font de la descripció</a> · '
                     f'<a href="{esc(event["date_source_url"])}">Dates oficials</a>{signup}</article>')
    groups = []
    for label, rows in held.items():
        titles = ''.join(f'<li>{esc(row["title"])}</li>' for row in rows)
        groups.append(f'<details><summary>{esc(label)} ({len(rows)})</summary><ul>{titles}</ul></details>')
    return ('<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>Fires per importar a Weldoo</title><style>body{font:16px/1.5 system-ui;color:#22213a;background:#f8f8fc;max-width:52rem;margin:auto;padding:1.5rem}'
            'article,details{padding:1rem 1.4rem;margin:1rem 0;background:white;border:1px solid #dddde9;border-radius:12px}h2{font-size:1.15rem}a{color:#3942a8}summary{cursor:pointer}</style>'
            f'<h1>Fires per importar a Weldoo</h1><p>{len(events)} esborranys · <a href="weldoo-drafts.json">Descarrega el lot JSON</a></p>'
            + ''.join(cards) + '<h2>Fora del lot</h2>' + ''.join(groups) + '</html>')


def prepare(folder):
    folder = Path(folder)
    drafts = load(folder / 'local-drafts.json')
    copy = load(folder / 'editorial-copy.json')
    provisional = load(folder / 'pending-dates.json')
    held = {'Dates provisionals': [row['data'] for row in provisional], 'Edició pendent de confirmar': [], 'Ja celebrada': []}
    events = []
    with sqlite3.connect(folder / 'editorial-drafts.sqlite3') as db:
        for row in drafts:
            data = row['data']
            state = data['review_state']
            if state != 'draft_verified':
                group = {'pending_official_confirmation':'Edició pendent de confirmar','excluded_past':'Ja celebrada'}[state]
                held[group].append(data)
                continue
            key = data['source_key']
            stored = db.execute('select id, queue, editorial_json from local_drafts where source_key=?', (key,)).fetchone()
            if not stored or (row['id'], 'draft') != stored[:2]:
                raise ValueError(f'Local queue changed for {key}')
            editorial = json.loads(stored[2])
            proof = editorial['official_verification']
            if (data['start_date'], data['end_date_inclusive'], data['registration_url']) != (proof['official_start_date'], proof['official_end_date'], proof['registration_url']):
                raise ValueError(f'Official dates or registration changed for {key}')
            writing = copy[key]
            # Keep independent editorial changes on subsequent imports.
            description = editorial.get('description', writing['description'])
            citation = editorial.get('description_source_url', writing['source_url'])
            if not 20 <= len(description.strip()) <= 10000:
                raise ValueError(f'Invalid description for {key}')
            venue = writing.get('venue', data['venue'])
            city = writing.get('city', data['city'])
            data.update(description=description, description_source_url=citation, venue=venue, city=city)
            if 'location_source_url' in writing:
                data['location_source_url'] = writing['location_source_url']
            editorial.update(description=description, description_source_url=citation)
            if 'location_source_url' in writing:
                editorial.update(venue=venue, city=city, location_source_url=writing['location_source_url'])
            if editorial != json.loads(stored[2]):
                db.execute('update local_drafts set editorial_json=?, updated_at=? where source_key=?',
                           (json.dumps(editorial, sort_keys=True, ensure_ascii=False), dt.datetime.now(dt.timezone.utc).isoformat(), key))
            row['editorial_overrides'] = editorial
            events.append(dict(id=row['id'], source_key=key, source_url=data['source_url'], type='sector_event', status='draft',
                               title=data['title'], description=description, description_source_url=citation,
                               event_country=data['country_code'], event_city=city, location=', '.join(filter(None,[venue,city])),
                               date_precision='day', start_date=data['start_date'], end_date_inclusive=data['end_date_inclusive'],
                               date_source_url=proof['date_source_url'], external_registration_url=data['registration_url']))
        keys = {event['source_key'] for event in events}
        if keys.intersection(row['source_key'] for group in held.values() for row in group) or len(keys) != len(events):
            raise ValueError('Duplicate or held event in import package')
    save(folder / 'local-drafts.json', drafts)
    save(folder / 'weldoo-drafts.json', {'version': 1, 'events': events})
    (folder / 'fires-per-importar.html').write_text(review_page(events, held), encoding='utf-8')
    return {'events': len(events), 'descriptions': len({e['description'] for e in events}),
            'registration_links': sum(bool(e['external_registration_url']) for e in events),
            'held': {label: len(items) for label,items in held.items()}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    print(json.dumps(prepare(parser.parse_args().folder), ensure_ascii=False))
