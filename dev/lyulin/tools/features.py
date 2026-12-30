"""Enrich district.json using the same OSM snapshot. python3 tools/features.py Sofia.osm.pbf"""
from collections import Counter
import json
from pathlib import Path
import re
import sys

import osmium

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT.parent/'public-money/tools'))
from isometric import local, compact, number

data = json.loads((ROOT/'district.json').read_text())
x0,z0,x1,z1 = data['bounds']
footprints = {tuple(b[2:]):i for i,b in enumerate(data['blocks'])}
segments = {tuple(b[3:]):i for i,b in enumerate(data['roads']) if b[0]>=4}
# Pedestrian lines use the simplified geometry from district.py. Keep them
# separate so a crossing path cannot qualify itself as a vehicle lane.
paths = {tuple(b[3:]):i for i,b in enumerate(data['roads']) if b[0]<4}
walkways, kerbs = {}, {}
out = {k:[] for k in ('signals','crossings','lamps','metro','entrances','bus','quarters','places','fences','fixtures')}
facts, limits, names, surfaces = {}, {}, {}, {}
crossings = {}
with osmium.io.Reader(sys.argv[1]) as reader:
    assert reader.header().get('osmosis_replication_timestamp') == data['timestamp'], 'Rebuild district from matching inputs'
for obj in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(
        osmium.filter.KeyFilter('building','highway','railway','amenity','place','barrier','man_made','power')):
    t = obj.tags
    if obj.is_node():
        x,z = [i/2 for i in local(obj.lat,obj.lon)]
        if not (x0-255<x<x1+220 and z0-420<z<z1+160):
            continue
        name = t.get('name','')
        if t.get('place')=='quarter' and 'Люлин' in name:
            out['quarters'].append([x,z,name])
        if not (x0<x<x1 and z0<z<z1):
            continue
        amenity=t.get('amenity')
        fixture=amenity if amenity in ('waste_disposal','recycling','bench','waste_basket','parcel_locker') else None
        if t.get('man_made')=='carpet_hanger':
            fixture='carpet_hanger'
        if t.get('barrier')=='bollard':
            fixture='bollard'
        if fixture and t.get('access') not in ('private','no'):
            material=next((k for k in ('glass','paper','plastic') if t.get('recycling:'+k)=='yes'),'')
            out['fixtures'].append([x,z,fixture,material])
        hw = t.get('highway')
        if hw=='crossing' and t.get('crossing')!='no':
            signal = t.get('crossing')=='traffic_signals' or t.get('crossing:signals')=='yes'
            marking = t.get('crossing:markings', 'no' if t.get('crossing')=='unmarked' else 'unknown')
            crossings[obj.id] = [x,z,signal,marking,False]
        if hw=='traffic_signals':
            out['signals'].append([x,z])
        if hw=='street_lamp':
            out['lamps'].append([x,z])
        if hw=='bus_stop' and name:
            out['bus'].append([x,z,name])
        if t.get('railway')=='station' and name:
            out['metro'].append([x,z,name])
        if t.get('railway')=='subway_entrance':
            out['entrances'].append([x,z,t.get('ref','')])
        if t.get('amenity') in ('townhall','library') and name:
            out['places'].append([x,z,name,t.get('amenity')])
        continue
    if not obj.is_way() or not obj.nodes or not obj.nodes[0].location.valid():
        continue
    if abs(obj.nodes[0].lat-42.718)>.05 or abs(obj.nodes[0].lon-23.254)>.06:
        continue
    points = [(n.lat,n.lon) for n in obj.nodes if n.location.valid()]
    barrier = t.get('barrier')
    if barrier in ('fence','guard_rail','railing','wall') and t.get('layer','0')=='0':
        path = [(x/2,z/2) for x,z in compact(points)]
        if len(path)>1 and any(x0<x<x1 and z0<z<z1 for x,z in path):
            out['fences'].append([barrier,*(v for p in path for v in p)])
    if t.get('building'):
        outline = compact(points)
        if len(outline)<4 or outline[0]!=outline[-1]:
            continue
        key = (obj.id%997, *(i/2 for pair in outline[:-1] for i in pair))
        idx = footprints.get(key)
        if idx is None:
            continue
        kind = t['building']
        f = {'kind':kind}
        if kind=='construction':
            f['way']=obj.id
        for tag,field in [('building:levels','levels'),('height','height')]:
            value = number(t.get(tag))
            if value and value<= (45 if field=='levels' else 150):
                f[field] = value
        for tag,field in [('building:colour','colour'),('roof:shape','roof'),('building:material','material')]:
            if t.get(tag):
                f[field] = t[tag]
        # Only explicitly identified public block labels. No individual address list.
        label = re.fullmatch(r'бл\.?\s*(\d{2,4}[А-ЯA-Z]?)', t.get('addr:housenumber',''),re.IGNORECASE)
        if label and kind in ('apartments','residential','yes'):
            f['ref'] = label[1].upper()
        if f!={'kind':'yes'}:
            facts[idx] = f
    elif t.get('highway'):
        if t['highway'] in ('footway','path','pedestrian','cycleway'):
            idx = paths.get(tuple(i/2 for pair in compact(points) for i in pair))
            if idx is not None:
                details = {key:t[key] for key in ('surface','footway','smoothness','tactile_paving') if t.get(key)}
                width = number(t.get('width'))
                if 0 < width <= 6:
                    details['width'] = width
                if details:
                    walkways[idx] = details
            continue
        geometry = tuple(i/2 for pair in points for i in local(*pair))
        idx = segments.get(geometry)
        if idx is None:
            continue
        # A nearby footpath is not a crossing of this carriageway. Require
        # the very same OSM node to be on a road used by the game.
        if t.get('tunnel')!='yes':
            for n in obj.nodes:
                if n.ref in crossings:
                    crossings[n.ref][4] = True
        if t.get('surface'):
            surfaces[idx]=t['surface']
        sides = {}
        for side,opposite in [('left','right'),('right','left')]:
            surface = t.get('sidewalk:'+side+':surface') or t.get('sidewalk:both:surface')
            if surface:
                sides[side] = surface
            elif t.get('sidewalk') in ('no',opposite):
                sides[side] = 'no'
        if sides:
            kerbs[idx] = sides
        speed = t.get('maxspeed','')
        if speed.isdigit() and 5<=int(speed)<=100:
            limits[idx] = int(speed)
        name = t.get('name','')
        if name in data['streets'] and name and t.get('name:en'):
            names[data['streets'].index(name)] = t['name:en']

out.update(crossings=list(crossings.values()), facts=facts, surfaces=surfaces, limits=limits, names=names,
           timestamp=data['timestamp'], walkways=walkways, kerbs=kerbs)
print({k:len(v) for k,v in out.items()},Counter(k for item in facts.values() for k in item))
assert len(facts)>1000 and len(out['metro'])==3 and len(limits)>100
(ROOT/'features.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
