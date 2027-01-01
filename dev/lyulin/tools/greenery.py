"""Build the district's park detail from the same OSM snapshot as district.py.

python tools/greenery.py Sofia.osm.pbf [--check]
Requires Python 3, osmium and Shapely 2. Keep inferred vegetation separate
from surveyed trees, and never link decorative equipment to a payment.
"""
import json
import math
import sys
from collections import Counter, defaultdict
from random import Random

import osmium
from shapely import Point, Polygon, LineString, STRtree, box
from streetscape import ROOT, compact, district, features, geoms, local, read, shops

detail = read('streetscape')
street = detail['city']
bounds = box(*district['bounds']).buffer(-3)
west = [Polygon(zip(r[::2], r[1::2])).buffer(0) for r in read('west-park')['rings']]
grounds = [Polygon(zip(r[1::2], r[2::2])).buffer(0) for r in district['ground']]
keys = {tuple(r[1:]): i for i,r in enumerate(district['ground'])}
old = json.loads((ROOT/'playparks.js').read_text().split('const locations=')[1])
existing = {w for w,*_ in old}
toys = {'climbingframe':5, 'structure':5, 'slide':1, 'swing':0, 'sandpit':3, 'seesaw':6}
surfaces = {}
markers = []
with osmium.io.Reader(sys.argv[1]) as reader:
    assert reader.header().get('osmosis_replication_timestamp') == district['timestamp']
for obj in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(
        osmium.filter.KeyFilter('leisure','playground','natural','landuse')):
    if obj.is_relation():
        continue
    loc = obj if obj.is_node() else (obj.nodes[0] if obj.nodes else None)
    if loc is None or not loc.location.valid() or abs(loc.lat-42.718)>.05 or abs(loc.lon-23.254)>.06:
        continue
    tags = obj.tags
    kind = tags.get('leisure')
    feature = kind or tags.get('natural') or tags.get('landuse')
    x,z = local(loc.lat,loc.lon)
    p = Point(x/2,z/2)
    if obj.is_way():
        if not obj.is_closed():
            continue
        coords = compact([(n.lat,n.lon) for n in obj.nodes if n.location.valid()])
        i = keys.get(tuple(v/2 for pt in coords[:-1] for v in pt))
        if i is None or district['ground'][i][0] not in (2,3,6):
            continue
        surfaces[i] = [feature,tags.get('surface','')]
        # Playgrounds in the public map keep their existing IDs and views.
        if obj.id in existing or kind not in ('playground','fitness_station'):
            continue
        p = grounds[i].representative_point()
    if tags.get('access') in ('no','private','customers') or tags.get('indoor')=='yes':
        continue
    if not bounds.covers(p) or any(g.covers(p) for g in west):
        continue
    if kind=='fitness_station' or tags.get('playground') in toys or kind=='playground':
        model = 4 if kind=='fitness_station' else toys.get(tags.get('playground'),5)
        markers.append((model,obj.id,p,i if obj.is_way() else None))

# Clip before export so mobile browsers do not have to run polygon queries.
def line(xy):
    return LineString(zip(xy[::2],xy[1::2]))

avoid = [g.buffer(1.7) for g in geoms] + west
for i,(w,_,_,*xy) in enumerate(district['roads']+street['links']):
    lanes = street['roads'].get(str(i),{}).get('lanes',0)
    if lanes>5:
        w=lanes*3.25
    width = features['walkways'].get(str(i),{}).get('width',w)
    avoid.append(line(xy).buffer(width/2+(3.5 if w>6 else 1.8 if w>=4 else .8),quad_segs=3))
for _,*xy in street['paths']:
    avoid.append(line(xy).buffer(2.2))
avoid += [LineString(r).buffer(3.5) for r in district['rails'] if len(r)>1]
avoid += [line(xy).buffer(.6) for _,*xy in features['fences'] if len(xy)>=4]
avoid += [Point(x,z).buffer(11) for x,z,*_ in features['entrances']]
avoid += [Point(x,z).buffer(1.2) for x,z,*_ in features['fixtures']+features['lamps']]
avoid += [LineString([(x,z),(u,v)]).buffer(3.6) for _,_,x,z,u,v,_ in detail['views']]
avoid += [LineString([s['door'],(s['x'],s['z'])]).buffer(max(2.1,s.get('width',0)/2))
          for s in shops+detail['businesses'] if s.get('front') or s.get('width')]
avoid += [g.buffer(1) for g,row in zip(grounds,district['ground']) if row[0] in (1,4,5,7,9)]
hard = STRtree(avoid)
mapped = STRtree([Point(x,z) for x,z in district['trees']+detail['courtyards']])
used = [Point(x,z).buffer(2.35) for _,_,*items in old for _,x,z in items]
# Node locations are authoritative for equipment type. For areas with
# no individual pins the terrain and alignment guide an illustrative set.
equipment = []
for k,ref,p,i in sorted(markers,key=lambda m:m[3] is not None):
    radius = [2.95,2.95,1.3,.97,2.18,1.82,1.8][k]
    if i is not None:
        room=grounds[i].buffer(-radius)
        if room.is_empty or any(g.intersects(grounds[i]) for g in used):
            continue
        p=room.representative_point()
    if (len(hard.query(p,predicate='dwithin',distance=radius+.08))
            or len(mapped.query(p,predicate='dwithin',distance=radius+.45))
            or any(g.distance(p)<radius+.25 for g in used)):
        continue
    nearest = grounds[i] if i is not None else hard.geometries[hard.nearest(p)]
    edges=list(nearest.minimum_rotated_rectangle.exterior.coords)
    a,b=max(zip(edges,edges[1:]),key=lambda e:math.dist(*e))
    angle=math.atan2(b[1]-a[1],b[0]-a[0])
    equipment.append([ref,round(angle,4),[k,round(p.x,2),round(p.y,2)]])
    used.append(p.buffer(radius))

green = STRtree(avoid+used+[g.buffer(1) for g,row in zip(grounds,district['ground']) if row[0] in (6,8)])
edges = STRtree([LineString([(x,z),(u,v)]) for _,x,z,u,v in detail['gardens']])
cells = defaultdict(list)
trees,beds=[],[]
for i,(kind,*_) in enumerate(district['ground']):
    if kind not in (2,3):
        continue
    name=surfaces.get(i,[''])[0]
    patch = grounds[i].intersection(bounds).buffer(-1.6)
    if patch.is_empty:
        continue
    # Preserve open meadow centres. Denser edges and groves belong in woods.
    forest = name in ('wood','forest')
    garden = name in ('garden','park','recreation_ground')
    pitch=10.4 if forest else 10.8 if garden else 17 if name=='scrub' else 14.8
    rng=Random(170003+i)
    left,bottom,right,top=patch.bounds
    for u in range(math.floor(left/pitch),math.ceil(right/pitch)):
        for v in range(math.floor(bottom/pitch),math.ceil(top/pitch)):
            x=round((u+rng.random())*pitch,1)
            z=round((v+rng.random())*pitch,1)
            p=Point(x,z)
            if not patch.covers(p):
                continue
            tree=rng.random()<(0.72 if forest else .57 if garden else .17 if name=='scrub' else .42)
            radius=6 if tree else 4
            if (not forest and patch.boundary.distance(p)>13 and rng.random()<.78
                    or len(green.query(p,predicate='dwithin',distance=1.6))
                    or len(mapped.query(p,predicate='dwithin',distance=radius))
                    or len(edges.query(p,predicate='dwithin',distance=2.3))):
                continue
            a,b=int(x//8),int(z//8)
            if any((x-q)**2+(z-w)**2<radius**2 for m in range(a-1,a+2) for n in range(b-1,b+2)
                   for q,w in cells[m,n]):
                continue
            if tree:
                trees.append([x,z])
            else:
                theta=rng.random()*math.pi
                dx,dz=math.cos(theta)*1.25,math.sin(theta)*1.25
                beds.append([4 if forest or name=='scrub' else 3 if garden else 1 if rng.random()<.55 else 4,
                             round(x-dx,1),round(z-dz,1),round(x+dx,1),round(z+dz,1)])
            cells[a,b].append((x,z))

data=dict(timestamp=district['timestamp'],surfaces=surfaces,trees=trees,beds=beds,equipment=equipment)
result=json.dumps(data,sort_keys=True,separators=(',',':'))+'\n'
dest=ROOT/'greenery.json'
if '--check' in sys.argv:
    assert dest.read_text()==result, 'Regenerate greenery.json'
else:
    dest.write_text(result)
print('Mapped surfaces',Counter(v[0] for v in surfaces.values()))
print('Extra equipment',Counter(e[2][0] for e in equipment),'trees',len(trees),'beds',len(beds))
