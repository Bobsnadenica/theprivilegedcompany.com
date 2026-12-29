"""Public infrastructure references for the Lyulin game rectangle, not financial evidence.

Use Python 3.10+, osmium. Run with the same snapshot as the game:
    python3 tools/mobility.py /path/to/Sofia.osm.pbf [--check]
No geocoder, external tiles or network access at runtime.
"""
import argparse
from collections import Counter, defaultdict
import json
import math
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/mobility.json'
GAME = json.loads((ROOT.parent / 'lyulin/district.json').read_text(encoding='utf-8'))
WEST, NORTH, EAST, SOUTH = GAME['bounds']
LAT, LON = map(math.radians, GAME['origin'])
SCALE = 6378137 * math.cos(LAT)
ORIGIN = math.asinh(math.tan(LAT))
STREETS = {'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street'}
MAJOR = {'trunk', 'primary', 'secondary', 'tertiary'}
# Same drivable classes as lyulin/tools/district.py. Crossing paint requires
# a shared OSM node on one of these carriageways, not simply a nearby road.
DRIVABLE = {'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary',
            'tertiary_link', 'residential', 'unclassified', 'service', 'living_street'}
MARKINGS = {'zebra': 'Маркировка „зебра“', 'dashes': 'Прекъснати линии',
            'no': 'Без маркировка според картата', 'yes': 'Има маркировка, видът е неизвестен',
            'unknown': 'Няма данни за маркировката'}
SIGNAL_M = 35
MERGE_M = 55
MODE_NAMES = {'bus': 'Автобус', 'trolley': 'Тролейбус', 'both': 'Автобус и тролейбус',
              'tram': 'Трамвай'}


def to_xy(lat, lon):
    return ((math.radians(lon) - LON) * SCALE,
            (ORIGIN - math.asinh(math.tan(math.radians(lat)))) * SCALE)


def to_latlon(x, y):
    return [round(math.degrees(math.atan(math.sinh(ORIGIN - y / SCALE))), 7),
            round(math.degrees(LON + x / SCALE), 7)]


def inside(p):
    # Game features use half-metre coordinates and a strict boundary.
    # Preserve the original point in published geography, round only for inclusion.
    x, z = (round(2 * v) / 2 for v in p)
    return WEST < x < EAST and NORTH < z < SOUTH


def point(pos, ident, name, info, kind='node', **details):
    lat, lon = to_latlon(*pos)
    return dict(lat=lat, lon=lon, name=name, info=info,
                url=f'https://www.openstreetmap.org/{kind}/{ident}', **details)


def layer(key, label, hint, points):
    return dict(id=key, name=label, hint=hint,
                points=sorted(points, key=lambda p: (p['name'], p['lat'], p['lon'], p['url'])))


def label(tags):
    return ' '.join((tags.get('name:bg') or tags.get('name') or '').split())


def interior(coords):
    # Horizontal scan through the middle of the playground. Pick the longest
    # interior interval, so even a concave outline has an in-bounds marker.
    heights = [p[1] for p in coords]
    y = (min(heights) + max(heights)) / 2
    cuts = sorted(x + (y-z) * (a-x) / (b-z)
                  for (x,z), (a,b) in zip(coords, coords[1:])
                  if (z <= y < b or b <= y < z))
    if len(cuts) < 2 or len(cuts) % 2:
        return None
    size, mid = max((b-a, (a+b)/2) for a, b in zip(cuts[::2], cuts[1::2]))
    return (mid, y) if size > 0 else None


class Streets:
    """Local labels for nearby crossings and playgrounds. Never assign an address."""
    radius = 65

    def __init__(self):
        self.by_cell = defaultdict(list)

    def cells(self, a, b):
        return range(math.floor(min(a,b)/self.radius), math.floor(max(a,b)/self.radius)+1)

    def add(self, name, coords):
        for (x,z), (a,b) in zip(coords, coords[1:]):
            dx, dz = a-x, b-z
            size = dx*dx + dz*dz
            if size > 0:
                segment = x, z, dx, dz, size, name
                for i in self.cells(x, a):
                    for j in self.cells(z, b):
                        self.by_cell[i,j].append(segment)

    def near(self, pos):
        x, z = pos
        best = self.radius ** 2, ''
        for i in self.cells(x-self.radius, x+self.radius):
            for j in self.cells(z-self.radius, z+self.radius):
                for a, b, dx, dz, size, name in self.by_cell.get((i,j), ()):
                    along = min(1, max(0, ((x-a)*dx+(z-b)*dz) / size))
                    distance = (x-a-along*dx)**2 + (z-b-along*dz)**2
                    best = min(best, (distance, name))
        return 'до ' + best[1] if best[1] else ''


def merge_junctions(nodes):
    # Numerical coincidence / geometric crossing is insufficient: require an
    # actual shared graph node. Do not join overpasses or nearby parallel roads.
    clusters = []
    for ident, (pos, names, legs) in sorted(nodes.items()):
        if len(legs) < 3 or len(names) < 2 or not (set(names.values()) & MAJOR):
            continue
        for group, members in clusters:
            if len(group.intersection(names)) >= 2 and all(
                    math.dist(pos, other) <= MERGE_M for other in members.values()):
                group.update(names)
                members[ident] = pos
                break
        else:
            clusters.append((set(names), {ident: pos}))
    return clusters


def build(path):
    with osmium.io.Reader(str(path)) as reader:
        date = reader.header().get('osmosis_replication_timestamp')
        if date != GAME['timestamp']:
            raise ValueError(f'Use matching snapshot {GAME["timestamp"]}, got {date}')
    nodes, signals, roads, platforms = {}, [], Streets(), []
    rail, crossings, parks = [], [], []
    lamps = 0
    road_nodes, foot_nodes = set(), set()
    keys = osmium.filter.KeyFilter('highway', 'railway', 'leisure')
    for feature in osmium.FileProcessor(str(path)).with_locations().with_filter(keys):
        t = feature.tags
        h, r = t.get('highway'), t.get('railway')
        ident = feature.id
        if feature.is_node():
            pos = to_xy(feature.lat, feature.lon)
            if not inside(pos):
                continue
            if h == 'traffic_signals':
                signals.append((pos, ident))
            if h == 'street_lamp':
                lamps += 1
            if h == 'crossing' and t.get('crossing') != 'no':
                light = t.get('crossing') == 'traffic_signals' or t.get('crossing:signals') == 'yes'
                unsignalled = t.get('crossing:signals') == 'no' or t.get('crossing') == 'uncontrolled'
                marking = t.get('crossing:markings') or ('no' if t.get('crossing') == 'unmarked' else 'unknown')
                if marking not in MARKINGS:
                    raise ValueError(f'Check new marking type on node {ident}')
                crossings.append((pos, ident, light, t.get('tactile_paving') == 'yes', marking, unsignalled))
            if (r == 'station' and t.get('station') == 'subway') or r == 'subway_entrance':
                rail.append((pos, ident, label(t), t.get('ref'), r == 'station'))
            if h == 'bus_stop' or r == 'tram_stop':
                mode = 'tram' if r == 'tram_stop' else ('both'
                    if t.get('bus') == t.get('trolleybus') == 'yes' else 'trolley'
                    if t.get('trolleybus') == 'yes' else 'bus')
                # A false flag means no affirmative shelter tag on this node.
                # It says nothing about adjacent ways or an untagged shelter.
                platforms.append((pos, ident, mode, label(t), t.get('ref'), t.get('shelter') == 'yes'))
            continue
        if not feature.is_way() or not feature.nodes:
            continue
        playground = t.get('leisure') == 'playground' and feature.is_closed()
        # The input covers greater Sofia. Limit the expensive projections.
        first = feature.nodes[0]
        if not first.location.valid() or abs(first.lat - GAME['origin'][0]) > .08 or abs(first.lon - GAME['origin'][1]) > .10:
            continue
        if h in DRIVABLE and t.get('tunnel') != 'yes':
            road_nodes.update(n.ref for n in feature.nodes)
        elif h == 'footway':
            foot_nodes.update(n.ref for n in feature.nodes)
        if not playground and (h not in STREETS or not label(t)):
            continue
        if t.get('access') in ('no', 'private', 'customers') or t.get('indoor') == 'yes':
            continue
        coords = [(n.ref, to_xy(n.lat, n.lon)) for n in feature.nodes if n.location.valid()]
        if len(coords) != len(feature.nodes) or not any(inside(p) for _, p in coords):
            continue
        path_points = [p for _, p in coords]
        if playground and len(coords) >= 4:
            pos = interior(path_points)
            if pos and inside(pos):
                parks.append((pos, ident, t.get('access') == 'yes'))
        if h not in STREETS or t.get('motor_vehicle') in ('no', 'private') or not label(t) or len(coords) < 2:
            continue
        name = label(t)
        roads.add(name, path_points)
        for i, (node, pos) in enumerate(coords):
            if inside(pos):
                _, names, legs = nodes.setdefault(node, (pos, {}, set()))
                if name not in names or h in MAJOR:
                    names[name] = h
                # A continuous street changing name is not an intersection.
                if i > 0:
                    legs.add(coords[i-1][0])
                if i+1 < len(coords):
                    legs.add(coords[i+1][0])

    stations = [(p, name) for p, _, name, _, station in rail if station]
    metro = []
    for pos, ident, name, ref, station in rail:
        if station:
            metro.append(point(pos, ident, 'Метростанция „'+name+'“', 'Станция на метрото',
                               mode='metro', station=name, ref=ref or ''))
        else:
            closest = min(stations, key=lambda s: math.dist(s[0], pos))
            guide = 'Най-близка станция „'+closest[1]+'“'
            title = 'Вход на метрото' + (f' № {ref}' if ref else '')
            metro.append(point(pos, ident, title, ' · '.join(filter(None, [name, guide])),
                               mode='entrance', station=closest[1], ref=ref or ''))
    stops = []
    for pos, ident, mode, name, ref, covered in platforms:
        info = [MODE_NAMES[mode], 'код '+ref if ref else '', 'навес' if covered else '']
        stops.append(point(pos, ident, name or ('Спирка ' + roads.near(pos)).strip(),
                           ' · '.join(filter(None, info)), mode=mode, ref=ref or '', covered=covered))

    junctions = []
    with_signal = 0
    for names, group in merge_junctions(nodes):
        center = tuple(sum(a) / len(group) for a in zip(*group.values()))
        nearest_node = min(group, key=lambda ident: math.dist(group[ident], center))
        signal = any(math.dist(q, pos) <= SIGNAL_M for q in group.values() for pos, _ in signals)
        with_signal += signal
        info = 'Светофар до 35 м' if signal else 'Няма отбелязан светофар до 35 м'
        if len(group) > 1:
            info += ' · обединени възли '+str(len(group))
        junctions.append(point(center, nearest_node, ' × '.join(sorted(names)), info))
    crossing_points = []
    for pos, ident, light, tactile, marking, unsignalled in crossings:
        on_road = ident in road_nodes
        info = [MARKINGS[marking], 'Означен светофар' if light else
                'Без светофар според картата' if unsignalled else 'Без данни за светофар']
        if tactile:
            info.append('Тактилна настилка')
        if not on_road:
            info.append('Възел на пешеходна алея' if ident in foot_nodes else 'Извън пътната мрежа на играта')
        street = roads.near(pos)
        name = 'Пресичане ' + street if street else 'Място за пресичане'
        crossing_points.append(point(pos, ident, name, ' · '.join(info),
                                     markings=marking, signal=light, onRoad=on_road))
    marks = Counter(p['markings'] for p in crossing_points)
    crossing_hint = (f"Зебра · {marks['zebra']}. Прекъснати линии · {marks['dashes']}. "
                     f"Маркировка с неизвестен вид · {marks['yes']}. Без маркировка · {marks['no']}. "
                     f"Без данни за маркировка · {marks['unknown']}. Според картографските данни.")
    play = []
    for pos, ident, public in parks:
        street = roads.near(pos)
        title = 'Детска площадка' + (' '+street if street else '')
        play.append(point(pos, ident, title, 'Общодостъпна според картата' if public
                          else 'Без данни за достъпа', 'way'))
    stats = [('Кръстовища', len(junctions)), ('От тях със светофар до 35 м', with_signal),
             ('Светофарни възли', len(signals)), ('Места за пресичане', len(crossings)),
             ('От тях с отбелязан светофар', sum(c[2] for c in crossings)),
             ('Метростанции', len(stations)), ('Входове на метрото', len(rail)-len(stations)),
             ('Автобусни и тролейбусни спирки', sum(s[2] != 'tram' for s in platforms)),
             ('Трамвайни спирки', sum(s[2] == 'tram' for s in platforms)),
             ('Контури на детски площадки', len(parks)), ('Улични лампи', lamps)]
    layers = [
        layer('intersections', 'Кръстовища', 'Общ възел на улици с различни имена и поне три клона, единият от главната мрежа. Близки възли на същите улици до 55 м са обединени. Светофар до 35 м е ориентир.', junctions),
        layer('metro', 'Метро', 'Станции и отделни входове. Най-близката станция е ориентир по права линия. Не се предполага връзка с конкретен подлез.', metro),
        layer('stops', 'Спирки', 'По посоки. За автобус и тролейбус са показани местата за изчакване, а за трамвай — точките на спиране.', stops),
        layer('crossings', 'Пресичания', crossing_hint, crossing_points),
        layer('playgrounds', 'Детски площадки', 'Площадки с картографиран контур, без частните и тези само за клиенти. Местоположението не доказва извършен ремонт.', play)]
    return dict(source=GAME['source'], date=date[:10], license=GAME['license'],
                bounds=[to_latlon(WEST, SOUTH), to_latlon(EAST, NORTH)],
                stats=[dict(name=k, value=v) for k,v in stats], layers=layers)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('pbf', type=Path)
    args.add_argument('--check', action='store_true')
    params = args.parse_args()
    result = build(params.pbf)
    body = json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n'
    if params.check:
        if OUT.read_text(encoding='utf-8') != body:
            raise SystemExit('Regenerate mobility.json after checking the data')
    else:
        OUT.write_text(body, encoding='utf-8')
    print(result['date'], {s['name']: s['value'] for s in result['stats']})
