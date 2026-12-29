"""Refresh placements with python tools/parks.py /path/to/Sofia.osm.pbf [--check].

Requires osmium and Shapely 2. Only the playground boundaries are mapped.
Furniture is a game illustration, independent of contracts or payments.
"""
import argparse
from pathlib import Path
import math
import json
import sys
import osmium
from shapely import Point, Polygon, LineString, STRtree, union_all, box
from shapely.affinity import rotate

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'public-money/tools'))
from mobility import to_xy

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('pbf', type=Path)
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
city = json.loads((root/'district.json').read_text())
with osmium.io.Reader(args.pbf) as reader:
    assert reader.header().get('osmosis_replication_timestamp') == city['timestamp']

# The public map decides eligibility. Keep OSM way IDs, not copied coordinates
# or fallible nearest-neighbour matches between adjacent playgrounds.
mobility = json.loads((root.parent/'public-money/data/mobility.json').read_text())
assert mobility['date'] == city['timestamp'][:10]
points = next(layer['points'] for layer in mobility['layers'] if layer['id']=='playgrounds')
anchors = {int(p['url'].rsplit('/way/',1)[1]):to_xy(p['lat'],p['lon']) for p in points}
assert len(anchors) == len(points) > 0

bounds = box(*city['bounds']).buffer(-3)
obstacles = [Polygon(zip(b[3::2],b[4::2])).buffer(.6) for b in city['blocks']]
obstacles += [LineString(zip(r[3::2],r[4::2])).buffer(r[0]/2+.45) for r in city['roads']]
obstacles += [Point(p).buffer(.82) for p in city['trees']]
obstacles += [LineString(p).buffer(2.6) for p in city['rails'] if len(p)>=2]
index = STRtree(obstacles)

def fit(ground,anchor,tag):
    # Align to the long axis. Leave more space around a swing than a bench.
    corners = list(ground.minimum_rotated_rectangle.exterior.coords)
    a,b = max(zip(corners,corners[1:]),key=lambda line:math.dist(*line))
    theta = math.atan2(b[1]-a[1],b[0]-a[0])
    centre = ground.centroid
    free = rotate(ground,-theta,origin=centre,use_radians=True)
    mid = rotate(anchor,-theta,origin=centre,use_radians=True)
    left,bottom,right,top = free.bounds
    candidates = sorted([(x,z) for x in range(math.ceil(left),math.ceil(right)) for z in range(math.ceil(bottom),math.ceil(top))],
                        key=lambda p:(p[0]-mid.x)**2+(p[1]-mid.y)**2)
    result=[]
    play = [(0,4.55,3.8),(1,5.25,2.4)]
    if tag=='structure':
        play.reverse()
    if tag=='sandpit':
        play=[]
    for kind,length,width in play+[(2,2.65,1.52)]:
        # A compact circular sandbox also fits narrow sites where the only
        # alternative was a bench. Its whole footprint must be inside.
        if kind==2 and not result:
            safe=free.buffer(-.89)
            if safe.is_empty:
                return None
            xy=min([p for p in (getattr(safe,'geoms',None) or [safe])],
                   key=mid.distance).representative_point()
            p=rotate(xy,theta,origin=centre,use_radians=True)
            result.append([3,round(p.x,2),round(p.y,2)])
            free=free.difference(xy.buffer(1.25))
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
for w in osmium.FileProcessor(args.pbf).with_locations().with_filter(osmium.filter.KeyFilter('leisure')):
    if not w.is_way() or w.id not in anchors:
        continue
    assert w.tags.get('leisure')=='playground' and w.is_closed()
    assert w.tags.get('access') not in ('no','private','customers') and w.tags.get('indoor')!='yes'
    coords=[to_xy(n.lat,n.lon) for n in w.nodes]
    shape=Polygon(coords).buffer(0).intersection(bounds)
    anchor=Point(anchors[w.id])
    assert shape.distance(anchor)<.02, w.id
    blocked=union_all([obstacles[j] for j in index.query(shape)])
    ground=shape.difference(blocked).buffer(-.18)
    found=fit(ground,anchor,w.tags.get('playground')) if not ground.is_empty else None
    if not found:
        raise SystemExit(f'No safe play equipment position for OSM way {w.id}')
    sites.append([w.id,*found])

print(len(sites),'outlines',sum(len(row)-2 for row in sites),'sets of furniture')
assert {row[0] for row in sites} == anchors.keys()
module=root/'playparks.js'
s=module.read_text().split('const locations=')[0]
body=s+'const locations=[\n'+',\n'.join(' '+json.dumps(row,separators=(',',':')) for row in sites)+'\n]\n'
if args.check:
    if body!=module.read_text():
        raise SystemExit('Regenerate playparks.js to match the public playground layer')
else:
    module.write_text(body)
