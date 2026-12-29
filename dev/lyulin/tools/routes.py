"""Compact an official Sofia GTFS snapshot for playback. No live tracking."""
from pathlib import Path
from zipfile import ZipFile
from io import TextIOWrapper
from collections import Counter, defaultdict
from datetime import datetime
import csv, json, math, sys

ROOT = Path(__file__).resolve().parents[1]
file = ZipFile(sys.argv[1])
def read(name):
    with file.open(name+'.txt') as f:
        yield from csv.DictReader(TextIOWrapper(f, encoding='utf-8-sig'))

district = json.loads((ROOT/'district.json').read_text())
mob = json.loads((ROOT.parent/'public-money/data/mobility.json').read_text())
poles = {p['ref']:p for layer in mob['layers'] if layer['id']=='stops' for p in layer['points'] if p.get('ref')}
lat0, lon0 = district['origin']
west, north, east, south = district['bounds']
scale = 6378137 * math.cos(math.radians(lat0))
merc = lambda a: math.asinh(math.tan(math.radians(a)))
def project(lat, lon):
    return [round(math.radians(float(lon)-lon0)*scale,1), round((merc(lat0)-merc(float(lat)))*scale,1)]

day = next(read('feed_info'))['feed_start_date']
services = {a['service_id'] for a in read('calendar_dates') if a['date']==day and a['exception_type']=='1'}
routes = {a['route_id']:a for a in read('routes') if a['route_type'] in ('0','3','11')}
trips = {a['trip_id']:a for a in read('trips') if a['service_id'] in services and a['route_id'] in routes}
stops = {}
for row in read('stops'):
    code = row['stop_code']
    if code not in poles:
        continue
    p = poles[code]
    xy = project(row['stop_lat'],row['stop_lon'])
    # GTFS may mark the lane instead of the shelter, but never trust a distant code.
    if math.dist(xy,project(p['lat'],p['lon']))<40:
        stops[row['stop_id']] = code
by_trip = defaultdict(list)
for row in read('stop_times'):
    trip, stop = row['trip_id'], row['stop_id']
    if trip in trips and stop in stops:
        by_trip[trip].append((int(row['stop_sequence']),stops[stop]))
patterns = Counter()
for trip, seq in by_trip.items():
    service = trips[trip]
    patterns[service['route_id'],service['shape_id'],service['trip_headsign'],tuple(sorted(seq))]+=1
signs = defaultdict(set)
selected = {}
for (route,shape,terminal,seq),count in patterns.most_common():
    r = routes[route]
    mode = {'0':'ТМ','11':'ТБ','3':'А'}[r['route_type']]
    number = r['route_short_name']
    for _, code in seq:
        signs[code].add(mode+number)
    # Use a single main-day pattern per direction for each of the playable corridors.
    if mode=='ТМ' or number not in ('6','7','42','82','108','111','309','310') or len(seq)<6:
        continue
    if (number,seq[0][1]) in selected:
        continue
    selected[number,seq[0][1]] = dict(id=shape,number=number,mode=mode,terminal=terminal,seq=seq)
shapes = {item['id']:[] for item in selected.values()}
for r in read('shapes'):
    if r['shape_id'] in shapes:
        shapes[r['shape_id']].append((int(r['shape_pt_sequence']),project(r['shape_pt_lat'],r['shape_pt_lon'])))
lines=[]
for item in selected.values():
    seq=item.pop('seq')
    pts=[p for _,p in sorted(shapes[item['id']])]
    # Split at the map edge, never link disconnected pieces with a shortcut.
    runs=[[]]
    for x,z in pts:
        if west+5<x<east-5 and north+5<z<south-5:
            if not runs[-1] or runs[-1][-1]!=[x,z]:
                runs[-1].append([x,z])
        elif runs[-1]:
            runs.append([])
    best=[]
    for run in runs:
        if len(run)<3:
            continue
        indices=[]
        for order,code in seq:
            p=poles[code]
            target=project(p['lat'],p['lon'])
            d,i=min((math.dist(target,v),k) for k,v in enumerate(run))
            if d<33 and (not indices or i>indices[-1][0]):
                indices.append([i,code,order])
        # Do not simulate a ride over missing intermediate stops.
        groups=[]
        for i,code,order in indices:
            if not groups or order!=groups[-1][-1][2]+1:
                groups.append([])
            groups[-1].append((i,code,order))
        for group in groups:
            if len(group)>len(best):
                path,best=run,group
    if len(best)<3:
        continue
    a,b=best[0][0],best[-1][0]
    item['path']=path[a:b+1]
    item['stops']=[[code,i-a] for i,code,_ in best]
    if not any(r['number']==item['number'] and r['stops'][0][0]==item['stops'][0][0] for r in lines):
        lines.append(item)
    print(item['id'],item['number'],len(best),' '.join(s[0] for s in item['stops']))
from lanes import Streets
network=Streets(district['roads'])
for item in lines:
    network.fit(item)
out=dict(date=datetime.strptime(day,'%Y%m%d').date().isoformat(),map=mob['date'],source='https://www.sofiatraffic.bg/bg/info-center/danni',
         signs={k:sorted(v) for k,v in sorted(signs.items())},lines=lines)
target=ROOT.parent/'public-money/data/services.json'
text=json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n'
print(len(signs),len(lines),len(text))
if '--check' in sys.argv:
    assert target.read_text()==text
else:
    target.write_text(text)
