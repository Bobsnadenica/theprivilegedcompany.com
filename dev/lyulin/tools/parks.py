"""Refresh placements with python tools/parks.py /path/to/Sofia.osm.pbf.

Requires osmium and Shapely 2. Only the playground boundaries are mapped.
Furniture is a game illustration, independent of contracts or payments.
"""
from pathlib import Path
import math
import json
import sys
import osmium
from shapely import Point, Polygon, LineString, STRtree, union_all, box
from shapely.affinity import rotate

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'public-money/tools'))
from isometric import local

city = json.loads((root/'district.json').read_text())
with osmium.io.Reader(sys.argv[1]) as reader:
    assert reader.header().get('osmosis_replication_timestamp') == city['timestamp']

bounds = box(*city['bounds']).buffer(-3)
obstacles = [Polygon(zip(b[3::2],b[4::2])).buffer(.6) for b in city['blocks']]
obstacles += [LineString(zip(r[3::2],r[4::2])).buffer(r[0]/2+.45) for r in city['roads']]
obstacles += [Point(p).buffer(.82) for p in city['trees']]
obstacles += [LineString(p).buffer(2.6) for p in city['rails'] if len(p)>=2]
index = STRtree(obstacles)

def fit(ground):
    # Align to the long axis. Leave more space around a swing than a bench.
    corners = list(ground.minimum_rotated_rectangle.exterior.coords)
    a,b = max(zip(corners,corners[1:]),key=lambda line:math.dist(*line))
    theta = math.atan2(b[1]-a[1],b[0]-a[0])
    centre = ground.centroid
    free = rotate(ground,-theta,origin=centre,use_radians=True)
    mid = free.representative_point()
    left,bottom,right,top = free.bounds
    candidates = sorted([(x,z) for x in range(math.ceil(left),math.ceil(right)) for z in range(math.ceil(bottom),math.ceil(top))],
                        key=lambda p:(p[0]-mid.x)**2+(p[1]-mid.y)**2)
    result=[]
    for kind,length,width in [(0,4.55,3.8),(1,5.25,2.4),(2,2.65,1.52)]:
        for x,z in candidates:
            rect=box(x-length/2,z-width/2,x+length/2,z+width/2)
            if not free.covers(rect):
                continue
            p=rotate(Point(x,z),theta,origin=centre,use_radians=True)
            result.append([kind,round(p.x,2),round(p.y,2)])
            free=free.difference(rect.buffer(.35))
            break
    return [round(theta,5),*result] if result else None

sites=[]
for w in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter('leisure')):
    if not w.is_way() or w.tags.get('leisure')!='playground' or not w.is_closed():
        continue
    if w.tags.get('access') in ('no','private') or w.tags.get('indoor')=='yes':
        continue
    coords=[(x/2,z/2) for x,z in (local(n.lat,n.lon) for n in w.nodes if n.location.valid())]
    if len(coords)<4 or not bounds.contains(Point(coords[0])):
        continue
    shape=Polygon(coords).buffer(0).intersection(bounds)
    if shape.area<12 or shape.area>6500:
        continue
    blocked=union_all([obstacles[j] for j in index.query(shape)])
    ground=shape.difference(blocked).buffer(-.18)
    if ground.area<6:
        continue
    found=fit(ground)
    if found:
        sites.append([w.id,*found])

print(len(sites),'outlines',sum(len(row)-2 for row in sites),'sets of furniture')
assert len(sites)>30
module=root/'playparks.js'
s=module.read_text().split('const locations=')[0]
module.write_text(s+'const locations=[\n'+',\n'.join(' '+json.dumps(row,separators=(',',':')) for row in sites)+'\n]\n')
