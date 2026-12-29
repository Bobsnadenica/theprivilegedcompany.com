"""Build street-level data from the same OSM extract as district.py.

Requires osmium and Shapely 2. The browser never queries a POI provider.
Only public trading names and geographic data are exported. No customer data,
private addresses, contact fields, opening hours or operator records.
"""
from collections import Counter, defaultdict
from math import hypot
from pathlib import Path
import json
import re
import sys

import osmium
from shapely import STRtree, Point, Polygon, LineString, union_all, get_parts
from shapely.geometry.polygon import orient

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT.parent/'public-money/tools'))
from isometric import local, compact, number

def read(name):
    return json.loads((ROOT/(name+'.json')).read_text())

district, features, shops = map(read, ['district','features','shops'])
x0,z0,x1,z1 = district['bounds']
blocks = district['blocks']
geoms = [Polygon(zip(b[3::2],b[4::2])).buffer(0) for b in blocks]
index = STRtree(geoms)
footprints = {tuple(b[2:]):i for i,b in enumerate(blocks)}
main_ids = {s['id'] for s in shops}
way_ids = {}
existing = {s['block']:s for s in shops}
facts, pieces, pois, entries = defaultdict(dict), defaultdict(list), [], {}
swatches = {'white':'#e6e5dd','brown':'#806148','gray':'#8c8c89','grey':'#8c8c89',
            'navy':'#34455b','black':'#383836','blue':'#475e93','red':'#a85843'}
def colour(raw):
    return raw if raw and re.fullmatch('#[0-9a-fA-F]{6}',raw) else swatches.get(raw)

def attrs(tags):
    result = {}
    for key,prop in [('building:colour','colour'),('roof:colour','roofColour')]:
        c = colour(tags.get(key))
        if c:
            result[prop] = c
    return result

def point(lat,lon):
    x,z = local(lat,lon)
    return Point(x/2,z/2)

def business(t):
    if t.get('access') in ('private','no') or t.get('disused')=='yes':
        return
    k = t.get('shop')
    if k and k not in ('vacant','no','closed','construction','lottery','bookmaker','gambling','weapons','gun'):
        return k
    k = t.get('amenity')
    if k in ('fast_food','cafe','bar','pub','restaurant','bank','pharmacy','veterinary','clinic',
             'post_office','fuel','car_wash','payment_centre','car_rental','marketplace','driving_school'):
        return k
    k = t.get('office')
    if k in ('insurance','estate_agent','telecommunication','employment_agency'):
        return k
    if t.get('leisure') in ('sports_centre','fitness_centre','bowling_alley'):
        return t['leisure']
    if t.get('tourism')=='hotel':
        return 'hotel'
    if t.get('craft') in ('hvac','shoemaker','locksmith','key_cutter','cleaning','electronics_repair'):
        return t['craft']

def load(source):
    with osmium.io.Reader(source) as reader:
        assert reader.header().get('osmosis_replication_timestamp') == district['timestamp']
    tags = ('shop','amenity','office','craft','tourism','building','building:part','leisure','entrance')
    for o in osmium.FileProcessor(source).with_locations().with_filter(osmium.filter.KeyFilter(*tags)):
        if o.is_way() and len(o.nodes)>1 and o.nodes[0].location.valid():
            first = o.nodes[0].location
            pos = point(first.lat,first.lon)
        elif o.is_node():
            pos = point(o.lat,o.lon)
        else:
            continue
        if not (x0-200<pos.x<x1+200 and z0-200<pos.y<z1+200):
            continue
        t = o.tags
        key = o.type_str()+str(o.id)
        host = None
        if o.is_node() and t.get('entrance'):
            entries[o.id] = (pos,t['entrance'])
        if o.is_way():
            xy = [(x/2,z/2) for x,z in compact([(n.lat,n.lon) for n in o.nodes if n.location.valid()])]
            if len(xy)<4 or xy[0]!=xy[-1]:
                continue
            poly = Polygon(xy).buffer(0)
            if poly.is_empty:
                continue
            pos = poly.representative_point()
            if t.get('building'):
                host = footprints.get((o.id%997,*(v for p in xy[:-1] for v in p)))
            if host is not None:
                way_ids[host] = o.id
                extra = attrs(t)
                doors = sorted(set((entries[n.ref][0].x,entries[n.ref][0].y) for n in o.nodes
                                   if n.ref in entries and entries[n.ref][1]=='staircase'))
                if doors:
                    extra['entrances'] = doors
                if t.get('building')=='yes' and doors and ('бл.' in t.get('addr:housenumber','') or len(doors)>1):
                    extra['kind']='apartments'
                if extra:
                    facts[host].update(extra)
            if t.get('building:part') and host is None and not number(t.get('min_height')) and not number(t.get('building:min_level')):
                floors = number(t.get('building:levels'))
                height = number(t.get('height'))
                if (floors or height) and floors<=40 and height<=150 and poly.area>=14 and t.get('building:part')!='roof':
                    owners = [(poly.intersection(geoms[j]).area,int(j)) for j in index.query(poly)]
                    if owners:
                        area,i = max(owners)
                        if area>=poly.area*.89 and i not in existing:
                            pieces[i].append((poly, int(floors),height,attrs(t)))
        if key in main_ids or not (x0+5<pos.x<x1-5 and z0+5<pos.y<z1-5):
            continue
        category = business(t)
        name = (t.get('name') or t.get('brand') or '').strip()
        if not category or not name or re.search(r'затворен|closed|преместен|д-р |@|\+359|https?://|\d{7,}',name,re.I):
            continue
        if len(name)>65 or name.lower() in ('магазин','кафе','ресторант','фризьорски салон','магазин за хранителни стоки','супермаркет'):
            continue
        if host is None:
            i = int(index.nearest(pos))
            if geoms[i].distance(pos)<2.5:
                host = i
        pois.append((key,category,name,t.get('name:en',''),pos,host,t.get('level','0'),t.get('indoor','')))

def sections():
    # Keep the original footprint for collision and map search. Split only
    # polygons with well-covered, surveyed storey counts. Never stack a tower
    # over an unrelated outline just because their centroids happen to be close.
    result = {}
    for i,candidates in pieces.items():
        parent = geoms[i]
        if parent.area<80 or not isinstance(parent,Polygon):
            continue
        groups = defaultdict(list)
        for geom,floors,height,paint in candidates:
            groups[floors,height,tuple(paint.items())].append(geom)
        coverage = union_all([g[0] for g in candidates]).intersection(parent).area
        if coverage<parent.area*.79:
            continue
        if len(groups)==1:
            n,h,paint=next(iter(groups))
            facts[i].update(dict(paint))
            if n and not features['facts'].get(str(i),{}).get('levels'):
                facts[i]['levels']=n
            if h and not features['facts'].get(str(i),{}).get('height'):
                facts[i]['height']=h
            continue
        remaining = parent
        parts = []
        def add(volume,n,h,paint):
            for shape in get_parts(volume):
                if not isinstance(shape,Polygon) or shape.area<12:
                    continue
                outline = shape.simplify(.24)
                if outline.area<12 or outline.length>outline.area*1.35:
                    continue
                part = dict(paint)
                if n:
                    part['levels']=n
                if h:
                    part['height']=h
                part['xy']=[round(v,2) for p in list(outline.exterior.coords)[:-1] for v in p]
                if facts.get(i,{}).get('entrances'):
                    part['entrances'] = [p for p in facts[i]['entrances'] if outline.exterior.distance(Point(p))<.8]
                parts.append(part)
        for (n,h,paint),members in sorted(groups.items(),key=lambda g:g[0][1] or g[0][0]*2.85,reverse=True):
            part = union_all(members).intersection(remaining)
            add(part,n,h,paint)
            remaining = remaining.difference(part)
        add(remaining,0,0,{})
        total = sum(Polygon(zip(p['xy'][::2],p['xy'][1::2])).area for p in parts)
        if len(parts)>1 and .96*parent.area<total<1.04*parent.area:
            result[i]=parts
    return result

# The walking point must be in open space. Rank facades by proximity to
# the shop's mapped position, real entrance nodes, footways and streets.
def segments(polygon):
    if not isinstance(polygon,Polygon):
        return
    pts = list(orient(polygon).exterior.coords)
    for (a,b),(c,d) in zip(pts,pts[1:]):
        length = hypot(c-a,d-b)
        if length>3.1:
            yield a,b,c,d,length,(d-b)/length,(a-c)/length

def points_of_sale():
    roads, widths, paths, streets, names = [], [], [], [], []
    for w,_,label,*xy in district['roads']:
        line = LineString(zip(xy[::2],xy[1::2]))
        if w<4:
            paths.append(line)
        else:
            roads.append(line)
            widths.append(w)
            if label:
                streets.append(line)
                names.append(label)
    road_index, paths_index, street_index = map(STRtree,[roads,paths,streets])
    mapped = [p for p,t in entries.values() if t in ('shop','main')]
    doors = STRtree(mapped)
    used = defaultdict(list)
    for s in shops:
        used[s['block']].append((Point(s['door']),s['width']/2))
    def approach(door,nx,nz,reach=8):
        for d in (reach,reach*.78,reach*1.35,reach*.54,reach*1.9,3.2):
            p = Point(round(door.x+d*nx,2),round(door.y+d*nz,2))
            if not (x0+4<p.x<x1-4 and z0+4<p.y<z1-4):
                continue
            if len(index.query(p,predicate='dwithin',distance=.91)):
                continue
            if any(roads[j].distance(p)<widths[j]/2+.45 for j in road_index.query(p,predicate='dwithin',distance=9)):
                continue
            if len(index.query(LineString([(door.x+nx*.65,door.y+nz*.65),p.coords[0]]),predicate='intersects')):
                continue
            return p
    def frontage(host,pos,desired):
        if host is None:
            return
        polygon = geoms[host]
        candidates = []
        for a,b,c,d,length,nx,nz in segments(polygon):
            t = (pos.y-b)*nx-(pos.x-a)*nz
            # A tenant may occupy only a few metres of a shared wall.
            spans = [min(desired,length-.3),min(4.5,length-.3),2.8]
            for w in dict.fromkeys(spans):
                half = w*.5+.15
                u = max(half,min(t,length-half))
                for along in dict.fromkeys([u,half,length-half]):
                    anchor = Point(a-along*nz,b+along*nx)
                    if anchor.distance(pos)>max(15,polygon.area**.5*.8):
                        continue
                    if any(anchor.distance(p)<half+r for p,r in used[host]):
                        continue
                    outside = LineString([(anchor.x+nz*side+nx*.65,anchor.y-nx*side+nz*.65) for side in (-w/2,w/2)])
                    if len(index.query(outside,predicate='intersects')):
                        continue
                    foot = Point(anchor.x+nx*1.5,anchor.y+nz*1.5)
                    r = road_index.nearest(foot)
                    gap = roads[r].distance(foot)-widths[r]/2
                    if gap<-.8:
                        continue
                    walk = paths[paths_index.nearest(foot)].distance(foot)
                    entry = mapped[doors.nearest(anchor)].distance(anchor)
                    score = (anchor.distance(pos)+max(0,desired-w)*.55+min(18,gap)*.17+
                             min(walk,8)*.31+min(6,entry)*.85)
                    candidates.append((score,anchor,nx,nz,w,[a,b,c,d]))
        for _,anchor,nx,nz,w,front in sorted(candidates,key=lambda c:c[0]):
            p = approach(anchor,nx,nz, min(10,6+w*.37))
            if p is None:
                continue
            used[host].append((anchor,w/2))
            return dict(x=p.x,z=p.y,door=[round(anchor.x,2),round(anchor.y,2)],
                        front=front,outside=[round(nx,6),round(nz,6)],width=round(w,2))

    def marker(pos):
        # No reliable street frontage. Use an approach only, never attach
        # the name to an arbitrary neighbouring building.
        for ring in (0,7,16,30):
            nearby = road_index.query(pos,predicate='dwithin',distance=ring+15)
            for i in sorted(nearby,key=lambda i:roads[i].distance(pos)):
                road=roads[i]
                t=road.project(pos)
                for delta in (0,5,-5,10,-10):
                    center=road.interpolate(max(0,t+delta))
                    a,b=road.interpolate(max(0,t+delta-.5)),road.interpolate(max(.2,t+delta+.5))
                    m=a.distance(b)
                    if m<.01:
                        continue
                    for side in (1,-1):
                        r=(widths[i]*.5+1.25)*side
                        p=Point(round(center.x+(b.y-a.y)*r/m,2),round(center.y-(b.x-a.x)*r/m,2))
                        if not (x0+4<p.x<x1-4 and z0+4<p.y<z1-4) or pos.distance(p)>60:
                            continue
                        if len(index.query(p,predicate='dwithin',distance=1.05)):
                            continue
                        if any(roads[j].distance(p)<widths[j]/2+.48 for j in road_index.query(p,predicate='dwithin',distance=9)):
                            continue
                        return dict(x=p.x,z=p.y,door=[round(pos.x,2),round(pos.y,2)],pinOnly=True)

    def canopy(pos):
        nearby = [int(i) for i in index.query(pos,predicate='dwithin',distance=20)
                  if features['facts'].get(str(i),{}).get('kind')=='roof' and geoms[i].area>40]
        if not nearby:
            return
        i = min(nearby,key=lambda i:geoms[i].distance(pos))
        roof=geoms[i]
        rect = roof.minimum_rotated_rectangle
        a,b,c,d,length,nx,nz = max(segments(rect),key=lambda seg:seg[4])
        # Preserve the non-rectangular roof. Pump islands are illustrative
        # and stay inside its boundary, clear of mapped vehicle lanes.
        pumps=[]
        for fraction in (.5,.25,.75,.125,.875):
            for depth in (.5,.3,.7,.15,.85):
                center = Point(a-nz*length*fraction-nx*depth*rect.area/length,
                               b+nx*length*fraction-nz*depth*rect.area/length)
                if not roof.contains(center) or roof.exterior.distance(center)<1.9:
                    continue
                if any(center.distance(p)<5.4 for p in pumps):
                    continue
                if any(roads[j].distance(center)<widths[j]/2+.8 for j in road_index.query(center,predicate='dwithin',distance=9)):
                    continue
                pumps.append(center)
                break
        if len(pumps)<2:
            for x,z in list(roof.exterior.coords)[:-1]:
                p = Point(.85*x+.15*roof.centroid.x,.85*z+.15*roof.centroid.y)
                if (roof.contains(p) and all(p.distance(q)>4 for q in pumps)
                        and all(roads[j].distance(p)>widths[j]/2+.45 for j in road_index.query(p,predicate='dwithin',distance=9))):
                    pumps.append(p)
                if len(pumps)>=2:
                    break
        if not pumps:
            return
        return dict(block=i,canopy=True,pumps=[[round(p.x,2),round(p.y,2)] for p in pumps],
                    outside=[round(nx,6),round(nz,6)],width=round(length,2),depth=round(rect.area/length,2))

    mall = next(s for s in shops if s.get('mall'))
    results=[]
    for key,k,name,en,pos,i,level,inside in pois:
        if i==mall['block'] and k!='mall':
            continue  # prefer reviewed tenant list from the shopping centre
        if any(s['name'].casefold()==name.casefold() and Point(s['door']).distance(pos)<7 for s in results):
            continue
        placement = None
        if i in existing:
            base = existing[i]
            placement = dict(x=base['x'],z=base['z'],door=base['door'],indoor=k!='mall')
        if placement is None and k=='fuel':
            placement = marker(pos)
            roof = canopy(pos)
            if placement and roof:
                placement.update(roof)
                del placement['pinOnly']
                placement['door']=[round(v,2) for v in geoms[roof['block']].representative_point().coords[0]]
        if placement is None and level in ('0','0.0','ground') and inside not in ('yes','room','area'):
            size = 12 if k in ('mall','supermarket','hotel','car','furniture') else 8 if k in ('bank','restaurant','electronics','pharmacy') else 5.6
            placement = frontage(i,pos,size)
        if placement is None:
            placement=marker(pos)
        if not placement:
            continue
        idx=street_index.nearest(pos)
        label=names[idx]
        street=district['streets'][label]
        title=features['names'].get(str(label),street)
        ref=features['facts'].get(str(i),{}).get('ref')
        bg = 'бл. '+ref if ref else 'до '+street
        english = 'Block '+ref if ref else 'near '+title
        if placement.get('indoor') and k!='mall':
            bg='при '+existing[i]['name']+' · '+bg
            english='by '+existing[i]['brand']+' · '+english
        record=dict(id=key,category=k,brand=en or name,name=name,bg=name+' · '+bg,en=(en or name)+' · '+english)
        if i is not None:
            record['block']=i
        record.update(placement)
        results.append(record)
    # A tenant is a directory entry at the mall entrance, never a fictitious
    # street-level facade. BILLA is already listed in the main store dataset.
    for slug,name,level in read('tools/west-mall'):
        results.append(dict(id='wm-'+slug,category='tenant',brand=name,name=name,
                            bg=f'{name} · West Mall · Етаж {level}',en=f'{name} · West Mall · Floor {level}',
                            indoor=True,block=mall['block'],door=mall['door'],x=mall['x'],z=mall['z']))
    # View a numbered block from its public side. Prefer a long elevation
    # with a staircase and a clear line of sight from a path or pavement.
    trees = STRtree([Point(x,z) for x,z in district['trees']])
    viewpoints = {}
    for key,base in features['facts'].items():
        i = int(key)
        ref = base.get('ref')
        if not ref or i not in way_ids:
            continue
        shape = geoms[i]
        height = base.get('height') or (base.get('levels') or blocks[i][1])*2.85
        reach = min(48,max(23,height*1.35))
        stairs = [Point(p) for p in facts[i].get('entrances',[])]
        for a,b,c,d,length,nx,nz in sorted(segments(shape),key=lambda e:-e[4])[:7]:
            wall = LineString([(a,b),(c,d)])
            front = any(wall.distance(p)<.7 for p in stairs)
            anchor = wall.interpolate(.5, normalized=True)
            quality = min(1,length/26)*3 + (3 if front else 0)
            for fraction in (.36,-.36,0):
                p = approach(anchor,nx+fraction*nz,nz-fraction*nx,reach)
                if p is None:
                    continue
                distance = anchor.distance(p)
                score = quality - abs(distance-reach)*.16 - min(8,paths[paths_index.nearest(p)].distance(p))*.26
                if score<=viewpoints.get(ref,(-100,))[0]:
                    continue
                screen = LineString([anchor,p])
                score -= min(4,len(trees.query(screen,predicate='dwithin',distance=2.4)))*2
                if score>viewpoints.get(ref,(-100,))[0]:
                    viewpoints[ref]=(score,[i,way_ids[i],p.x,p.y,round(anchor.x,2),round(anchor.y,2),round(height,1)])
    return results,[v for _,v in viewpoints.values()]

if __name__=='__main__':
    load(sys.argv[1])
    split=sections()
    businesses,blocks_tour=points_of_sale()
    print('Block views',len(blocks_tour))
    print('Split buildings',len(split),'parts',sum(map(len,split.values())))
    print('Additional business records',len(businesses),Counter('canopy' if s.get('canopy') else 'pin' if s.get('pinOnly') else 'indoor' if s.get('indoor') else 'facade' if s.get('front') else 'centre' for s in businesses))
    print('Residential entrance points',sum(len(f.get('entrances',[])) for f in facts.values()))
    assert len({s['id'] for s in businesses})==len(businesses)
    out=dict(timestamp=district['timestamp'],sections=split,extra=facts,businesses=businesses,views=blocks_tour)
    (ROOT/'streetscape.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
