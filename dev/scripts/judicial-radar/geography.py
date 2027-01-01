"""Rebuild the public court directory and Natural Earth vector map from a saved EPEP directory."""
import html
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'dev/judicial-radar'
geography = json.loads((ROOT / 'portal/src/data/bulgaria-geography.json').read_text())
cities = {f['properties']['name']: f['geometry']['coordinates'] for f in geography['cities']['features']}
labels = ('Ловеч Монтана Разград Сливен Пловдив Перник Враца Шумен Хасково Стара_Загора '
          'Плевен Велико_Търново Кюстендил Добрич Варна Русе Бургас София').replace('_', '·').split()
points = {l.replace('·',' '): cities[n.replace('·',' ')] for l,n in zip(labels, (
    'Lovech Montana Razgrad Sliven Plovdiv Pernik Vratsa Shumen Haskovo Stara·Zagora Pleven Veliko·Tarnovo '
    'Kyustendil Dobrich Varna Ruse Burgas Sofia').split())}
# Rounded city centres for seats missing from the Natural Earth populated places layer.
points.update({'Благоевград':(23.10,42.01),'Видин':(22.87,43.99),'Габрово':(25.32,42.87),
               'Кърджали':(25.37,41.64),'Пазарджик':(24.33,42.19),'Силистра':(27.27,44.12),
               'Смолян':(24.71,41.58),'Търговище':(26.57,43.25),'Ямбол':(26.50,42.48)})
def project(lon,lat):
    return [round(10+98*(lon-22.30),1),round(7+123*(44.27-lat),1)]

courts = []
for url,name in re.findall(r'<a href="(https://[^"]+)"[^>]*>([^<]+)</a>',html.unescape(Path(sys.argv[1]).read_text())):
    if name in ('Софийски окръжен съд','Софийски градски съд'):
        city = 'София'
    elif name.startswith(('Апелативен съд - ','Окръжен съд - ')) and 'закрит' not in name:
        city = name.split(' - ')[1]
    else:
        continue
    courts.append(dict(id=url.split('/')[2].split('.')[0],name=('Софийски апелативен съд' if name=='Апелативен съд - София' else name.replace(' - ',' – ')),
                       url=url.rstrip('/')+'/',city=city,point=project(*points[city])))
assert len(courts)==33 and len({c['city'] for c in courts})==27
(OUT/'courts.json').write_text(json.dumps(courts,ensure_ascii=False,indent=2)+'\n')
paths=[]
for region in geography['regions']['features']:
    pts = [project(*p) for p in region['geometry']['coordinates'][0]]
    paths.append('M'+' '.join(f'{x},{y}' for x,y in pts)+'Z')
print('map bounds',*[ (min(a),max(a)) for a in zip(*(project(*p) for f in geography['regions']['features'] for p in f['geometry']['coordinates'][0]))])
(OUT/'map.svg').write_text('''<svg viewBox="0 0 640 390" xmlns="http://www.w3.org/2000/svg">
<title>България · административни области</title>
<defs><linearGradient id="t" x2="0.35" y2="1">
 <stop stop-color="#dfefec"/><stop offset="1" stop-color="#bfded9"/>
</linearGradient></defs>
<path fill="url(#t)" stroke="#82b3ad" stroke-linejoin="round" stroke-width="1.25" d="'''+' '.join(paths)+'"/>\n</svg>\n')
