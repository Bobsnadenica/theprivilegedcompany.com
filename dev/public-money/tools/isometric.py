"""Build the Lyulin isometric basemap from an OpenStreetMap PBF.

Install osmium (tested with 4.4.0), then run from dev/public-money:
    python3 tools/isometric.py /path/to/Sofia.osm.pbf

Source: https://download.bbbike.org/osm/bbbike/Sofia/Sofia.osm.pbf
Map data © OpenStreetMap contributors, ODbL 1.0.
Only geographic outlines and generic descriptive attributes are exported.
No names, addresses, contact data or external map tiles are embedded.

Each feature ends in flat [east, south, ...] half-metre offsets. Ground
features start with a palette index, roads with a width (-2 rail, -4 water),
and buildings with a type, mapped or estimated floors and a paint seed.
Only tagged trees are stored. Extra foliage and cars are drawn at runtime.
"""
import json
import math
from pathlib import Path
import re
import sys

import osmium

OUT = Path(__file__).resolve().parents[1] / 'data' / 'iso-lyulin.json'
LAT, LON = 42.718, 23.254
SCALE = 6378137 * math.cos(math.radians(LAT))
LIMITS = (42.693, 23.197, 42.749, 23.300)
STREETS = {'motorway': 14, 'trunk': 13, 'primary': 11, 'secondary': 9,
           'tertiary': 8, 'residential': 6, 'unclassified': 6, 'service': 4,
           'living_street': 5, 'pedestrian': 3, 'footway': 2, 'path': 1,
           'track': 3, 'steps': 1, 'cycleway': 2}
COLLECT = ['highway', 'natural', 'building', 'amenity', 'leisure',
           'waterway', 'landuse', 'railway']


def merc(lat):
    return math.asinh(math.tan(math.radians(lat)))


def local(lat, lon):
    # Half-metre east/south offsets from the same origin as the browser.
    return (round(2 * SCALE * math.radians(lon - LON)),
            round(2 * SCALE * (merc(LAT) - merc(lat))))


def compact(nodes):
    # Drop repeated and nearly collinear vertices at sub-metre tolerance.
    pts = []
    for lat, lon in nodes:
        x, y = local(lat, lon)
        if pts and pts[-1] == (x, y):
            continue
        if len(pts) > 1:
            (a, b), (u, v) = pts[-2:]
            if (abs((u-a)*(y-b) - (v-b)*(x-a)) < math.hypot(x-a, y-b)
                    and (x-u)*(u-a) + (y-v)*(v-b) > 0):
                pts.pop()
        pts.append((x, y))
    return pts


def number(val):
    m = re.match(r'\d+(?:\.\d+)?', val or '')
    return float(m[0]) if m else 0


def geometry(path):
    # Land, roads, buildings and tree points use distinct, compact records.
    ground, roads, blocks, trees = [], [], [], []
    for obj in osmium.FileProcessor(path).with_locations().with_filter(osmium.filter.KeyFilter(*COLLECT)):
        if obj.is_node() and obj.tags.get('natural') == 'tree':
            if LIMITS[0] < obj.lat < LIMITS[2] and LIMITS[1] < obj.lon < LIMITS[3]:
                trees.extend(local(obj.lat, obj.lon))
            continue
        if not obj.is_way() or not obj.nodes:
            continue
        loc = obj.nodes[0].location
        if not loc.valid() or not (42.677 < loc.lat < 42.769 and 23.176 < loc.lon < 23.326):
            continue
        points = [(n.lat, n.lon) for n in obj.nodes if n.location.valid()]
        if not any(LIMITS[0] < a < LIMITS[2] and LIMITS[1] < b < LIMITS[3] for a, b in points):
            continue
        t = dict(obj.tags)
        pts = compact(points)
        if len(pts) < 2:
            continue
        closed = pts[-1] == pts[0]
        if closed:
            pts.pop()
        coords = [n for p in pts for n in p]
        natural, usage = t.get('natural'), t.get('landuse')
        sport, area = t.get('sport'), t.get('leisure')
        b = t.get('building')
        if b and b not in ('no', 'ruins') and closed and len(pts) > 2:
            sqm = abs(sum(x*v-u*y for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))) / 8
            if sqm < 6:
                continue
            floors = round(number(t.get('building:levels')) or number(t.get('height')) / 3)
            # Missing heights, trees and facades are illustrative, never indicators of cost.
            if b in ('apartments','residential'):
                kind, default = 1, 8 if sqm > 300 else 5
            elif b in ('school','kindergarten','university','college','hospital','public','church'):
                kind, default = 2, 2 if b=='kindergarten' else 3
            elif b in ('garage','garages','service','roof','kiosk','shed') or sqm < 50:
                kind, default = 3, 1
            elif b in ('retail','commercial','industrial','warehouse','supermarket','office') or sqm > 1250:
                kind, default = 4, 2
            else:
                kind, default = 0, 2 if sqm < 300 else 3
            blocks.append([kind, min(30, floors or default), obj.id % 997, *coords])
        elif t.get('highway') and t.get('tunnel')!='yes':
            street = t['highway']
            width = STREETS.get(street, 6 if street.endswith('_link') else 0)
            if width:
                if closed:
                    coords.extend(pts[0])
                roads.append([max(width,min(18,int(number(t.get('lanes'))*3))), *coords])
        elif t.get('railway') in ('tram','rail','light_rail') and not t.get('tunnel'):
            roads.append([-2, *coords])
        elif 'waterway' in t and not t.get('tunnel'):
            roads.append([-4, *coords])
        elif closed and len(pts)>2:
            if natural=='water' or area=='swimming_pool': kind=1
            elif usage in ('grass','meadow','recreation_ground') or natural in ('grass','grassland','scrub'): kind=2
            elif usage=='forest' or natural=='wood' or area in ('park','garden'): kind=3
            elif area=='pitch': kind=4 if sport in ('basketball','tennis') else 5
            elif area in ('playground','fitness_station'): kind=6
            elif t.get('amenity')=='parking': kind=7
            elif t.get('amenity') in ('school','kindergarten','college','hospital'): kind=8
            elif usage in ('industrial','commercial','retail'): kind=9
            elif usage=='residential': kind=10
            else: continue
            ground.append([kind,*coords])
    with osmium.io.Reader(str(path)) as reader:
        timestamp = reader.header().get('osmosis_replication_timestamp')
    return dict(license='© OpenStreetMap contributors · ODbL 1.0',
                source='https://download.bbbike.org/osm/bbbike/Sofia/Sofia.osm.pbf',
                timestamp=timestamp,
                origin=[LAT,LON], bounds=LIMITS, ground=ground, roads=roads, blocks=blocks, trees=trees)


if __name__ == '__main__':
    data=geometry(sys.argv[1])
    print('Buildings',len(data['blocks']),'trees',len(data['trees'])//2,
          'roads',len(data['roads']),'areas',len(data['ground']))
    assert len(data['blocks'])>10000 and len(data['roads'])>4000
    OUT.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
