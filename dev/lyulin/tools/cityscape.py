"""Supplement the street scene with recorded road details and conservative building hints.

Use the same Sofia PBF as tools/streetscape.py and SofiaPlan dataset 397.
Only anonymous building appearance classes and fallback storeys are exported.
No parcel, person, contact, address or household fields go into the game.
"""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from math import hypot, sqrt
from pathlib import Path
import re
import sys

import osmium
from pyproj import Transformer
from shapely import Point, Polygon, STRtree, LineString
from streetscape import district, geoms, index, features, shops, read, ROOT, footprints
from isometric import compact, local

# Pin the municipal snapshot. A replacement needs new overlap checks.
PLAN = 'ab70682d83105ad2cac94b9995ba72b7fa19c629492ce9c4070c46428741735e'
USES = {
    'Жилищна сграда - еднофамилна': 'house',
    'Жилищна сграда - многофамилна': 'apartments',
    'Жилищна сграда със смесено предназначение': 'apartments',
    'Постройка на допълващото застрояване': 'shed',
    'Хангар, депо, гараж': 'garage',
    'Сграда за търговия': 'retail',
    'Сграда за обществено хранене': 'retail',
    'Сграда за битови услуги': 'retail',
    'Сграда за образование': 'school',
    'Административна, делова сграда': 'office',
    'Сграда за енергопроизводство': 'service',
    'Складова база, склад': 'warehouse',
    'Промишлена сграда': 'industrial',
    'Друг вид производствена, складова, инфраструктурна сграда': 'industrial',
}


def wings(g, items, doors, *, staggered=False, shop_front=None):
    """Approximate seams only on narrow, contiguous apartment slabs.

    The municipal points identify sections, not their boundaries. Cut the
    existing OSM perimeter across the long axis halfway between centres.
    Reject ambiguous corners, slivers, irregular towers and area mismatch.
    """
    rect = list(g.minimum_rotated_rectangle.exterior.coords)
    if g.area<330 or g.area<(.68 if staggered else .73)*g.minimum_rotated_rectangle.area:
        return
    dx,dz = max(((u-x,v-z) for (x,z),(u,v) in zip(rect,rect[1:])),key=lambda p:hypot(*p))
    span = hypot(dx,dz)
    dx,dz = dx/span,dz/span
    if span<2.1*g.area/span:
        return
    def pos(p):
        return (p.x-g.centroid.x)*dx+(p.y-g.centroid.y)*dz
    ordered = sorted(items,key=lambda t:pos(t[0]))
    shift = sum(pos(p)*area for p,area,*_ in items)/sum(t[1] for t in items)
    bounds = [-span]
    for (a,*_), (b,*_) in zip(ordered,ordered[1:]):
        if pos(b)-pos(a)<9:
            return
        bounds.append((pos(a)+pos(b))/2-shift)
    bounds.append(span)
    if shop_front:
        # A shop must remain on one section, including the full width of
        # its fascia. Snap only the internal seam, not the exterior wall.
        l,r = sorted(pos(Point(*p)) for p in (shop_front[:2],shop_front[2:]))
        for i,k in enumerate(bounds):
            if l<k<r:
                bounds[i] = l-.05 if k-l<r-k else r+.05
    parts = []
    for a,b,(_,area,n,_) in zip(bounds,bounds[1:],ordered):
        slab = Polygon([(g.centroid.x+x*dx-z*dz,g.centroid.y+x*dz+z*dx)
                        for x,z in [(a,-span),(b,-span),(b,span),(a,span)]])
        part = g.intersection(slab)
        if not isinstance(part,Polygon) or part.interiors or not .63<part.area/area<1.46:
            return
        xy = [round(v,2) for p in list(part.exterior.coords)[:-1] for v in p]
        parts.append(dict(xy=xy,levelHint=n,entrances=[p for p in doors if a<=pos(Point(p))<b]))
    return parts


# The plan points on this stretch have a systematic offset from the newer
# building outlines. Match each reviewed GROUP, never move the street or
# assign a facility, address or payment by proximity. 806 has a stepped
# footprint. 805 also has a shop, whose door was checked against the seam.
GODECH = {
    '803': [(408,-311.5),(422.5,-300),(436,-287),(449.5,-276),(462.5,-265)],
    '805': [(458.5,-127),(470.5,-139.5),(481,-155),(493,-167.5),(504,-182.5)],
    '806': [(530.5,-192.5),(545.5,-180.5),(557.5,-168.5),(570.5,-153.5),(585,-142.5),(598.5,-129.5)],
    '811': [(503,-298),(515,-311.5),(527,-326),(539.5,-340.5)],
}


def plan_hints(path, detail):
    # The published x/y are BGS2005 cadastral coordinates, not network
    # access points (snapx/snapy) and not web Mercator coordinates.
    transform = Transformer.from_crs(7801, 4326, always_xy=True).transform
    candidates = defaultdict(list)
    anchors = {point: None for points in GODECH.values() for point in points}
    raw = Path(path).read_bytes()
    if sha256(raw).hexdigest() != PLAN:
        raise ValueError('Recheck SofiaPlan dataset 397 before changing the pinned source')
    # Flat JSON objects in this version. Bound memory on the 245 MB snapshot.
    for record in re.finditer(rb'\{[^{}]+\}', raw):
        row = json.loads(record[0])
        x, y = row['xc_1'], row['yc_1']
        if not x or not y or abs(x-316058)>3100 or abs(y-4733836)>3100:
            continue
        lon, lat = transform(x, y)
        x, z = local(lat, lon)
        p = Point(x/2, z/2)
        n, area = row['floorcount'], row['buildingar']
        if not area or area<6 or not n or not 1<=n<=30:
            continue
        item = (p, area, int(n), USES.get(row['funkc']))
        if (p.x,p.y) in anchors and item[3]=='apartments':
            anchors[p.x,p.y] = item
        hits = index.query(p, predicate='within')
        if len(hits)==1:
            candidates[int(hits[0])].append(item)

    result, sections = {}, {}
    fronts = {store['block'] for store in shops+detail['businesses'] if 'block' in store}
    for i, items in sorted(candidates.items()):
        g = geoms[i]
        f = {**features['facts'].get(str(i), {}), **detail['extra'].get(str(i), {})}
        if str(i) in detail['sections'] or f.get('kind') in ('construction','bunker','roof','carport'):
            continue
        total = sum(v[1] for v in items)
        if not .78<=total/g.area<=1.26:
            continue
        # A long OSM slab can contain several municipal stair cores. Use
        # only compatible pieces whose combined centroid and area agree.
        x,z = [sum(a*getattr(p,k) for p,a,_,_ in items)/total for k in ('x','y')]
        apartment = f.get('kind') in ('apartments','residential') and all(u=='apartments' for *_,u in items)
        tolerance = min(7, 2.4+sqrt(total)*.17)
        if apartment and .83<total/g.area<1.19:
            tolerance = min(11,5+sqrt(total)*.21)
        if g.centroid.distance(Point(x,z))>tolerance:
            continue
        use = items[0][3]
        if len(items)>1 and (not use or any(u!=use for _,_,_,u in items)):
            continue
        known = f.get('kind','yes')
        if known in ('apartments','residential') and use!='apartments':
            continue
        if known not in ('yes','apartments','residential',use):
            continue
        floors = [n for _,_,n,_ in items]
        if (apartment and not f.get('levels') and not f.get('height') and min(floors)>=3
                and len(set(floors))>1 and i not in fronts):
            parts = wings(g,items,f.get('entrances',[]))
            if parts:
                sections[i] = parts
                continue
        level = max(floors) if max(floors)-min(floors)<=1 else 0
        if level and ((known in ('apartments','residential') and f.get('ref') and level<3)
                      or f.get('levels') or f.get('height')):
            level = 0
        if known!='yes' or i in fronts or f.get('ref'):
            use = None
        if level or use:
            result[i] = [level, use or '']
    for ref, points in GODECH.items():
        ids = [i for i,*_ in detail['views'] if features['facts'].get(str(i),{}).get('ref')==ref]
        assert len(ids)==1, ref
        i, = ids
        g = geoms[i]
        items = [anchors[pt] for pt in points]
        assert all(items) and str(i) not in detail['sections']
        area = sum(a for _,a,*_ in items)
        center = Point(*(sum(getattr(p,k)*a for p,a,*_ in items)/area for k in ('x','y')))
        # 803 has the largest measured centre offset here (13.42 m).
        assert .94<area/g.area<1.06 and g.centroid.distance(center)<14, ref
        shops_here = [s for s in detail['businesses'] if s.get('block')==i and s.get('front')]
        assert len(shops_here)==int(ref=='805')
        parts = wings(g,items,features['facts'][str(i)].get('entrances',[]),staggered=ref=='806',
                      shop_front=shops_here[0]['front'] if shops_here else None)
        assert parts and len(parts)==len(points), ref
        if shops_here:
            for part in parts:
                shape = Polygon(zip(part['xy'][::2],part['xy'][1::2]))
                part['shopFront'] = shape.distance(Point(*shops_here[0]['door']))<.03
            assert sum(p['shopFront'] for p in parts)==1
        sections[i] = parts
    return result, sections


def digits(raw):
    return int(raw) if raw and raw.isdigit() and 0<int(raw)<=8 else 0


def directions(t):
    info = {}
    n = digits(t.get('lanes'))
    if n:
        info['lanes'] = n
        back = digits(t.get('lanes:backward'))
        forward = digits(t.get('lanes:forward'))
        if back and forward and back+forward==n:
            info['back'] = back
    if t.get('lane_markings')=='no':
        info['unmarked'] = True
    # Each lane gets a mask for left / through / right. Direction-specific
    # values are already listed from left to right as seen by that driver.
    for suffix,label in [(':forward','along'),(':backward','against')]:
        way = t.get('turn:lanes'+suffix)
        if t.get('oneway')=='yes' and label=='along':
            way = way or t.get('turn:lanes')
        if way:
            masks = {'left':1,'slight_left':1,'through':2,'right':4,'slight_right':4}
            bits = [sum(masks.get(a,0) for a in set(lane.split(';'))) for lane in way.split('|')]
            if any(bits):
                info[label] = bits
    return info


def survey(source):
    with osmium.io.Reader(source) as reader:
        assert reader.header().get('osmosis_replication_timestamp')==district['timestamp']
    roads = {tuple(r[3:]):i for i,r in enumerate(district['roads']) if r[0]>=4}
    details, links, paths, plots, roofs, pitches = {}, [], [], [], {}, {}
    grounds = {tuple(r[1:]):i for i,r in enumerate(district['ground']) if r[0] in (4,5)}
    x0,z0,x1,z1 = district['bounds']
    for w in osmium.FileProcessor(source).with_locations().with_filter(
            osmium.filter.KeyFilter('highway','landuse','building','leisure')):
        if not w.is_way() or not w.nodes or not w.nodes[0].location.valid():
            continue
        if abs(w.nodes[0].lat-42.718)>.05 or abs(w.nodes[0].lon-23.254)>.06:
            continue
        pts = [(n.lat,n.lon) for n in w.nodes if n.location.valid()]
        xy = [v/2 for pt in pts for v in local(*pt)]
        if len(xy)<4 or not any(x0-180<=x<=x1+180 and z0-180<=z<=z1+180 for x,z in zip(xy[::2],xy[1::2])):
            continue
        t = w.tags
        k = t.get('highway')
        if t.get('building'):
            i = footprints.get((w.id%997,*(v/2 for p in compact(pts)[:-1] for v in p)))
            if i is not None and digits(t.get('roof:levels')):
                roofs[i] = digits(t['roof:levels'])
        elif k and t.get('tunnel')!='yes':
            if k in ('motorway','trunk','trunk_link'):
                lanes = digits(t.get('lanes')) or 1
                width = max(4.5, lanes*3.5)
                j = len(district['roads'])+len(links)
                links.append([width,int(t.get('oneway')=='yes'),t.get('name',''),*xy])
                details[j] = {**directions(t),'expressway':True,'way':w.id}
                if t.get('bridge') in ('yes','viaduct'):
                    details[j]['bridge'] = True
            elif k in ('track','steps') and t.get('indoor')!='yes' and t.get('bridge')!='yes':
                if t.get('access') not in ('no','private') and t.get('covered')!='yes':
                    paths.append([k,*xy])
            elif tuple(xy) in roads:
                info = directions(t)
                if info:
                    details[roads[tuple(xy)]] = info
        elif t.get('leisure')=='pitch' and t.get('sport') in ('basketball','soccer','tennis','volleyball'):
            key = tuple(v/2 for p in compact(pts)[:-1] for v in p)
            if key in grounds:
                pitches[grounds[key]] = t['sport']
        elif t.get('landuse') in ('industrial','residential','commercial','retail') and len(xy)>=8 and pts[0]==pts[-1]:
            plots.append((Polygon(zip(xy[::2],xy[1::2])).buffer(0),t['landuse']))
    zones = STRtree([p for p,k in plots])
    # Context for otherwise untagged buildings only. A land-use polygon
    # cannot prove the function of any individual building.
    land = defaultdict(list)
    for i,g in enumerate(geoms):
        if features['facts'].get(str(i),{}).get('kind','yes')!='yes':
            continue
        hits = zones.query(g.representative_point(),predicate='within')
        if len(hits):
            land[plots[min(hits,key=lambda n:plots[n][0].area)][1]].append(i)
    return dict(roads=details,links=links,paths=paths,zones=land,attics=roofs,pitches=pitches)


def clear_verges(scene, data):
    # Keep original mapped trees. Clear only procedurally generated
    # courtyard trees and decorative beds from the additional road widths.
    avoid = []
    for width,_,_,*xy in scene['links']:
        avoid.append(LineString(zip(xy[::2],xy[1::2])).buffer(width/2+.24))
    for kind,*xy in scene['paths']:
        avoid.append(LineString(zip(xy[::2],xy[1::2])).buffer(1.1 if kind=='steps' else 1.53))
    for i,info in scene['roads'].items():
        if info.get('lanes',0)>5 and not info.get('expressway'):
            xy = district['roads'][i][3:]
            avoid.append(LineString(zip(xy[::2],xy[1::2])).buffer(info['lanes']*1.625+.25))
    obstacles = STRtree(avoid)
    data['courtyards'] = [p for p in data['courtyards'] if not len(
        obstacles.query(Point(p),predicate='dwithin',distance=1.15))]
    data['gardens'] = [r for r in data['gardens'] if not len(
        obstacles.query(LineString([r[1:3],r[3:]]),predicate='intersects'))]


if __name__=='__main__':
    data = read('streetscape')
    assert data['timestamp']==district['timestamp']
    scene = survey(sys.argv[1])
    scene['hints'],scene['wings'] = plan_hints(sys.argv[2],data)
    clear_verges(scene,data)
    scene['source'] = 'https://api.sofiaplan.bg/datasets/397'
    scene['asOf'] = '2019-01-01'
    data['city'] = scene
    text = json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n'
    path = ROOT/'streetscape.json'
    if '--check' in sys.argv:
        assert path.read_text()==text
    else:
        path.write_text(text)
    print('Municipal matches',len(scene['hints']),'fallback levels',sum(bool(n) for n,k in scene['hints'].values()))
    print('Fallback styles',Counter(k for n,k in scene['hints'].values() if k))
    print('Variable slabs',len(scene['wings']),'cores',sum(map(len,scene['wings'].values())))
    print('OSM',len(scene['links']),'extra roads,',len(scene['paths']),'paths,',
          sum('lanes' in i for i in scene['roads'].values()),'lane counts,',
          sum('along' in i or 'against' in i for i in scene['roads'].values()),'turn markings')
