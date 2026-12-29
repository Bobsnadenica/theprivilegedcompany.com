"""Freeze the municipal public service history. Never infer pipe alignments.
python tools/heating.py /private/path/with/downloads
Requires https://toplo.sofia.bg/data/{outage-history,districts}.json
"""
import json
from pathlib import Path
import sys
from datetime import datetime

base = 'https://toplo.sofia.bg/data/'
folder = Path(sys.argv[1])
def read(name):
    return json.loads((folder / (name + '.json')).read_text(encoding='utf-8'))

districts = read('districts')
d, = [d for d in districts['districts'] if d['district'] == 'Люлин']
history = read('outage-history')['items']
def day(x):
    return datetime.fromisoformat(x).strftime('%d.%m.%Y')

points = []
for k in ('items', 'listed'):
    for r in history[k]:
        if r['district'] != 'Люлин':
            continue
        if k == 'items':
            assert r['kind'] == 'outage'
            info = f"{day(r['start'])} · {r['cause']} · засегнати абонатни станции по справката — {r['stations']}."
            if r['restored']:
                info += ' Възстановено на ' + day(r['restored']) + '.'
            elif r['restoredBy']:
                info += ' Възстановено до ' + day(r['restoredBy']) + '. Точният час не е известен.'
        else:
            info = r['source'] + '. Няма данни за броя засегнати станции.'
        # Reported service addresses, rounded to neighbourhood scale (~100 m).
        name = r.get('location') or r['address']
        name = name.replace('ж.к.Люлин', 'ж.к. Люлин').replace('Люлин -6', 'Люлин-6').replace('-2,90', '-2, 90')
        name = name.split(', вх.')[0].split(' вх.')[0].replace('бл.531', 'бл. 531').replace('Ганди/', 'Ганди /')
        points.append(dict(lat=round(r['lat'],3), lon=round(r['lng'],3), name=name,
                           info=info, date=(r.get('start') or r.get('from'))[:10], url=base+'outage-history.json'))
assert len(points) == d['historyOutages']
assert history['asOf'][:10] == districts['updatedAt'][:10]
item = dict(id='heat',name='Топлоснабдяване', points=sorted(points, key=lambda a:a['date'], reverse=True),
            hint=f"Архив на прекъсванията от {day(history['from'])} до {day(history['asOf'])} г. Точките са ориентири по съобщенията на общината, с точност до квартал. Трасетата са в отделната планова схема.",
            plan='https://sofiaplan.bg/Images/web_maps19112009/41.pdf', service='https://toplo.sofia.bg/bez-parno/',
            method='https://toplo.sofia.bg/za-proekta/', overview=base+'districts.json',
            asOf=history['asOf'], reported=d['historyOutages'])
target = Path(__file__).resolve().parents[1] / 'data/heating.json'
target.write_text(json.dumps(item, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
