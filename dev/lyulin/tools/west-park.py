"""Generate the park overlay using the same OSM snapshot as district.json.
Run python3 tools/west-park.py Sofia.osm.pbf with osmium and shapely 2.
No photographs or place descriptions are embedded.
"""
import json
import math
import random
import sys
from pathlib import Path
import osmium
from shapely import contains_xy, prepare
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union, substring

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT.parent/'public-money/tools'))
from isometric import local

src=sys.argv[1]
data=json.loads((ROOT/'district.json').read_text())
header=osmium.io.Reader(src).header()
stamp=header.get('osmosis_replication_timestamp')
if stamp and stamp!=data['timestamp']:
    raise ValueError('Use the district OSM snapshot: '+data['timestamp'])
out={k:data[k] for k in ('timestamp','source','license','origin')}
def xy(n):
    x,z=local(n.lat,n.lon)
    return (x/2,z/2)
def points(w):
    return [xy(n) for n in w.nodes if n.location.valid()]
def flat(line):
    return [int(v) if int(v)==v else round(v,1) for p in line.coords for v in p]
def parts(geom):
    if geom.is_empty:return
    if hasattr(geom,'geoms'):
        for sub in geom.geoms:yield from parts(sub)
    else:yield geom
def records(*keys):
    return osmium.FileProcessor(src).with_locations().with_filter(osmium.filter.KeyFilter(*keys))

parks={}
for w in records('leisure'):
    if w.is_way() and w.id in (179145803,1041686274):
        parks[w.id]=Polygon(points(w))
        if len(parks)==2:break
park=unary_union(list(parks.values())).buffer(3).simplify(.9)
out['rings']=[flat(poly.exterior) for poly in parts(park)]
out['ways']=list(parks)
# A little scenery beyond the walking boundary prevents a visible seam.
zone=park.buffer(38)
prepare(zone)
old=box(*data['bounds']).buffer(175)
trails=[];woods=[];wet=[];decks=[];benches=[];lamps=[];beds=[]
mapped=[];extras=[];fountains=[];hard=[];tables=[]
for w in records('highway','natural','amenity','leisure','waterway','landuse','building','railway'):
    t=w.tags
    if w.is_node():
        p=xy(w)
        if not contains_xy(zone,*p):continue
        if t.get('amenity')=='bench':benches.append(p)
        if t.get('amenity')=='picnic_table' or t.get('leisure')=='picnic_table':tables.append(p)
        if t.get('highway')=='street_lamp':lamps.append(p)
        if t.get('natural')=='tree':mapped.append(p)
        continue
    if not w.is_way() or not w.nodes or not w.nodes[0].location.valid():continue
    a,b=xy(w.nodes[0])
    if not (-2350<a<3350 and -400<b<3020):continue
    pts=points(w)
    if len(pts)<2 or not zone.intersects(LineString(pts)):continue
    line=LineString(pts)
    closed=len(pts)>3 and pts[0]==pts[-1]
    poly=Polygon(pts).buffer(0).intersection(zone) if closed else None
    h=t.get('highway')
    if h in ('path','footway','pedestrian','steps','track','cycleway','bridleway') and not t.get('tunnel'):
        kind={'footway':1,'pedestrian':1,'cycleway':2,'steps':1}.get(h,0)
        if t.get('surface') in ('asphalt','sett','paving_stones'):kind=kind or 1
        width=t.get('width','')
        width=float(width) if width.replace('.','',1).isdigit() else (2.4 if kind else 1.65)
        width=min(6,max(1.48,width))
        if w.id==1034568232:width=4.2
        if t.get('bridge')=='yes':
            width=max(2.5,width)
            # The gate has a parallel cycle lane and an outline tagged as a bridge.
            if w.id!=1191390633:
                for span in parts(line.intersection(zone)):
                    if span.length>1:decks.append([w.id,width,*flat(span)])
        if closed and (t.get('area')=='yes' or h=='pedestrian'):
            hard.append(poly)
            continue
        for seg in parts(line.intersection(zone)):
            if seg.length<.5:continue
            trails.append([w.id,kind,width,*flat(seg)])
    elif t.get('railway')=='rail':
        hard.append(line.buffer(4))
    elif t.get('waterway') in ('stream','river','canal') and not (t.get('tunnel') or t.get('covered')=='yes'):
        wet.append(line.intersection(zone).buffer(1.15 if t.get('waterway')=='stream' else 2.45,quad_segs=3))
    if not closed:continue
    if t.get('natural')=='water':wet.append(poly)
    if t.get('amenity')=='fountain':
        fountains.append([w.id,*flat(line)])
        hard.append(poly)
    if t.get('landuse')=='flowerbed':beds.append(poly)
    if t.get('natural') in ('wood','scrub') or t.get('landuse')=='forest':woods.append(poly)
    if t.get('building') and not old.intersects(poly) and poly.area>10:
        extras.append([3,1,w.id%251,*flat(line.simplify(.4))])
    if t.get('amenity')=='parking' or t.get('leisure') in ('pitch','playground'):hard.append(poly)

def polygons(geom):
    return [flat(g.exterior) for g in parts(geom.simplify(.4)) if g.geom_type=='Polygon' and g.area>2]
water=unary_union(wet).intersection(zone)
forest=unary_union(woods)
out.update(trails=trails,bridges=decks,water=polygons(water),woods=polygons(forest),
           benches=benches,lamps=lamps,tables=tables,fountains=fountains,beds=polygons(unary_union(beds)),blocks=extras)
# Seed inferred woodland only in mapped land cover, outside every route.
def pairs(arr):return list(zip(arr[::2],arr[1::2]))
# A path can cross a stream without a bridge tag. Model a short footboard
# there for playability, separate from the bridge inventory in OSM.
boards=[]
for way,k,width,*coords in trails:
    if any(bridge[0]==way for bridge in decks):continue
    line=LineString(pairs(coords))
    for section in parts(line.intersection(water)):
        if section.length<1 or section.length>18 or not park.contains(section):continue
        start=line.project(Point(section.coords[0]))
        end=line.project(Point(section.coords[-1]))
        deck=substring(line,max(0,start-1.6),min(line.length,end+1.6))
        if deck.length>1:boards.append([way,max(width,2.4),*flat(deck)])
out['footboards']=boards
clear=[water.buffer(1),*hard,*beds]
crossings=[LineString(pairs(row[2:])).buffer(row[1]*.5+(2.2 if row[0]==1034568232 else 1)) for row in decks+boards]
for row in trails:clear.append(LineString(pairs(row[3:])).buffer(row[2]/2+1.6,quad_segs=2))
for row in data['roads']:
    geo=LineString(pairs(row[3:]))
    if zone.intersects(geo):
        clear.append(geo.buffer(row[0]*.5+2.7,quad_segs=2))
        if row[0]>=4:crossings.append(geo.buffer(row[0]*.5+1))
banks=water.boundary.difference(unary_union(crossings))
out['banks']=[flat(s.simplify(.35)) for s in parts(banks) if s.length>.45]
for row in data['blocks']+extras:
    geo=Polygon(pairs(row[3:]))
    if zone.intersects(geo):clear.append(geo.buffer(2))
for p in benches+lamps+tables:clear.append(Point(p).buffer(1.45,quad_segs=3))
free=zone.difference(unary_union(clear))
prepare(free);prepare(forest)
rng=random.Random(3107)
trees=[list(p) for p in mapped if contains_xy(free,*p)]
for i in range(-1970,2830,9):
    for j in range(80,2580,9):
        x,z=i+rng.randrange(9),j+rng.randrange(9)
        if contains_xy(free,x,z) and rng.random() < (.63 if contains_xy(forest,x,z) else .096):
            trees.append([x,z])
# Fill bare stretches beside paved walks with spaced shade trees.
occupied={(round(x/4),round(z/4)) for x,z in trees}
for _,kind,width,*coords in trails:
    if kind!=1:continue
    for (a,b),(c,d) in zip(pairs(coords),pairs(coords)[1:]):
        length=math.hypot(c-a,d-b)
        if length<14:continue
        ux,uz=(c-a)/length,(d-b)/length
        for sign in (-1,1):
            for i in range(6,int(length-2),11):
                step=i+rng.uniform(-1,1)
                side=sign*(width/2+rng.uniform(2.5,4.7))
                x,z=round(a+ux*step-uz*side),round(b+uz*step+ux*side)
                k,l=round(x/4),round(z/4)
                if (k,l) in occupied or not contains_xy(free,x,z):continue
                occupied.add((k,l))
                trees.append([x,z])
out['trees']=trees
# Optional grass shortcut between disconnected paths. Never display this
# as a surveyed trail, and fail generation if new features obstruct it.
shortcut=LineString([(-373.5,2106),(-326,2093),(-272,2009)])
assert park.contains(shortcut.buffer(.6)) and not water.intersects(shortcut.buffer(.7))
assert all(Point(p).distance(shortcut)>.85 for p in trees)
out['shortcut']=flat(shortcut)
out['plazas']=polygons(unary_union([Polygon(points(w)).buffer(0) for w in records('highway') if w.is_way() and w.id in (375201973,1128057719,1191390633,1322936227,1323242585)]))
print({k:len(v) for k,v in out.items()})
(ROOT/'west-park.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
