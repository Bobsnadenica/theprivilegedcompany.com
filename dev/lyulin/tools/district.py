"""Build the small ODbL game map. Run python3 tools/district.py /path/to/Sofia.osm.pbf
Use the same BBBike extract as public-money/tools/isometric.py. Python osmium required.
Only geographic features are used, never contact records or names of private people.
"""
import json
from pathlib import Path
import sys
import osmium
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT.parent/'public-money/tools'))
from isometric import local,compact

geo=json.loads((ROOT.parent/'public-money/data/iso-lyulin.json').read_text())
out={k:geo[k] for k in ['source','license','timestamp','origin']}
out['bounds']=[-1780,-1910,2160,1220]
def inside(x,z,pad=180):
    a,b,c,d=out['bounds']
    return a-pad<=x<=c+pad and b-pad<=z<=d+pad
def polygon(raw,n):
    result=[]
    for row in raw:
        coords=[i/2 for i in row[n:]]
        if any(inside(x,z) for x,z in zip(coords[::2],coords[1::2])):
            result.append(row[:n]+coords)
    return result
out['blocks']=polygon(geo['blocks'],3)
out['ground']=polygon(geo['ground'],1)
out['trees']=[[x/2,z/2] for x,z in zip(geo['trees'][::2],geo['trees'][1::2]) if inside(x/2,z/2)]
roads=[];trams={};stops=[];streets=['']
widths=dict(primary=10,primary_link=6,secondary=9,secondary_link=6,tertiary=8,tertiary_link=5,
            residential=6.5,unclassified=6,service=4.5,living_street=5,footway=1.8,pedestrian=3.0,path=1.4,cycleway=2)
for w in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter('highway','railway','public_transport')):
    t=w.tags
    if w.is_node() and (t.get('tram')=='yes' or t.get('railway')=='tram_stop'):
        x,z=local(w.lat,w.lon)
        if -1420<=x/2<=1390 and -850<=z/2<=1060:stops.append([t.get('name',''),x/2,z/2])
    if not w.is_way() or not w.nodes or not w.nodes[0].location.valid() or t.get('tunnel')=='yes':continue
    rail=t.get('railway')=='tram'
    key=t.get('highway','')
    if not rail and key not in widths:continue
    if abs(w.nodes[0].lat-42.718)>.05 or abs(w.nodes[0].lon-23.254)>.06:continue
    path=[(n.lat,n.lon) for n in w.nodes if n.location.valid()]
    xy=[(a/2,b/2) for a,b in (compact(path) if rail or widths[key]<4 else [local(*pt) for pt in path])]
    if not any(inside(x,z) for x,z in xy) or len(xy)<2:continue
    if rail:
        trams[w.id]=[[x,z] for x,z in xy if inside(x,z,45)]
        continue
    one=t.get('oneway')=='yes'
    name=t.get('name','') if widths[key]>4.5 else ''
    if name not in streets: streets.append(name)
    lanes=t.get('lanes','')
    width=max(widths[key],min(int(lanes),5)*3.25 if lanes.isdigit() else 0)
    if one and lanes in ('1','2'):width=min(width,7.5)
    roads.append([width,int(one),streets.index(name),*[v for pt in xy for v in pt]])
# Keep the original nine-stop playable tram service as the road map grows.
out.update(roads=roads,streets=streets,rails=list(trams.values()),stops=stops,track=[p for p in reversed(trams[100066385]) if p[0]<=1435 and p[1]<=1105])
assert len(out['track'])>30 and len(out['blocks'])>1000
print({k:len(v) for k,v in out.items()},stops)
(ROOT/'district.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
