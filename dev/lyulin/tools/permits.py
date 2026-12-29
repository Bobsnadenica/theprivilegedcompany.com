"""Match a reviewed list of 2026 permits to three public data exports.
Inputs in a directory outside the site: https://bgpermit.info/permits.geojson
and https://akt16.org/downloads/{permits,act16}.csv. Retain no personal fields.
"""
import csv, json, math, sys
from pathlib import Path
from urllib.parse import quote

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
district = json.loads((root/'district.json').read_text())
lat0,lon0 = district['origin']
west,north,east,south = district['bounds']
scale = math.cos(math.radians(lat0))*6378137
merc = lambda a: math.asinh(math.tan(math.radians(a)))
reviewed = {
    '37/14.08.2026': '68134.4357.131',
    '109/28.07.2026': '68134.4357.577',
    '28/08.07.2026': '68134.4360.205',
    '101/02.07.2026': '68134.4360.948',
    '97/25.06.2026': '68134.4359.296',
    '95/19.06.2026': '68134.4359.480',
    '22/12.06.2026': '68134.4354.636',
    '32/13.02.2026': '68134.4354.827',
    '4/11.02.2026': '68134.4362.1512',
    '5/09.01.2026': '68134.4357.580',
}
def rows(name):
    with open(src/(name+'.csv'),encoding='utf-8-sig') as file:
        yield from csv.DictReader(file)

current = {r['Номер']+'/'+r['Дата']:r for r in rows('permits') if r['Район']=='Люлин'}
completed = {x for r in rows('act16') for x in r['Идентификатор КККР'].split()}
result = []
for feature in json.loads((src/'permits.geojson').read_text())['features']:
    p = feature['properties']
    key = p['Number']
    if key not in reviewed or p['Region']!='Люлин':
        continue
    ref = reviewed[key]
    rec = current[key]
    assert p['hash']==p['geometryHashUsed'] and ref in p['Имот/Обхват']
    assert ref==rec['Идентификатор КККР'] and p['Status']==rec['Статус']=='Влязъл в сила'
    assert not any(i==ref or i.startswith(ref+'.') for i in completed)
    geom = feature['geometry']
    assert geom['type']=='Polygon' and len(geom['coordinates'])==1
    ring = [[round(math.radians(x-lon0)*scale,1),round((merc(lat0)-merc(y))*scale,1)] for x,y in geom['coordinates'][0]]
    assert ring[0]==ring[-1]
    if not all(west<x<east and north<z<south for x,z in ring):
        print('Outside map',key)
        continue
    title=' '.join(p['Object'].split()).replace(' ,', ',')
    if title.isupper():
        title=title.capitalize()
    if key=='22/12.06.2026':
        title='Обществено обслужване, складове и офиси · първи етап'
    assert rec['Линк'].startswith('https://akt16.org/register/permits/')
    result.append(dict(number=key,parcel=ref,title=title,effective=p['EffectiveDate'][:10],
                       register='https://nag.sofia.bg/RegisterInfo/Info?url='+quote(p['hash'],safe=''),
                       record=rec['Линк'],ring=ring))
print(len(result),'matched permits')
assert len(result)==len(set(i['parcel'] for i in result))>0
text = json.dumps(dict(geometryDate='2026-09-14',checked='2026-12-29',items=result),
                  ensure_ascii=False,indent=1)+'\n'
target = root/'permits.json'
if '--check' in sys.argv:
    assert target.read_text()==text
else:
    target.write_text(text)
