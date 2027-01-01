"""Build street-level data from the same OSM extract as district.py.

Requires osmium and Shapely 2. The browser never queries a POI provider.
Only public trading names and geographic data are exported. No customer data,
private addresses, contact fields, opening hours or operator records.
"""
from collections import Counter, defaultdict
from math import hypot, ceil
from random import Random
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
plantings = []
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

# A mapped trade is useful even without a business name. Do not invent a
# brand, attach an empty unit to another tenant, or infer a shop from a building.
generic = {}
labels = {
    'greengrocer': ('Плодове и зеленчуци','Fruit and veg'), 'convenience': ('Хранителни стоки','Groceries'),
    'yes': ('Магазин','Shop'), 'car_repair': ('Автосервиз','Garage'), 'kiosk': ('Павилион','Kiosk'),
    'clothes': ('Дрехи','Clothing'), 'car_parts': ('Авточасти','Auto parts'),
    'hairdresser': ('Фризьорски салон','Hair salon'), 'florist': ('Цветя','Florist'),
    'books': ('Книжарница','Bookshop'), 'bakery': ('Пекарна','Bakery'), 'tyres': ('Гуми','Tyres'),
    'beverages': ('Напитки','Drinks'), 'hardware': ('Железария','Hardware'),
    'mobile_phone': ('Телефони','Mobile phones'), 'variety_store': ('Домашни потреби','Household goods'),
    'houseware': ('Домашни потреби','Homeware'), 'optician': ('Оптика','Optician'),
    'beauty': ('Салон за красота','Beauty salon'), 'furniture': ('Мебели','Furniture'),
    'pharmacy': ('Аптека','Pharmacy'), 'cafe': ('Кафене','Café'), 'fast_food': ('Закуски','Snacks'),
    'restaurant': ('Ресторант','Restaurant'), 'car_wash': ('Автомивка','Car wash'),
    'supermarket': ('Супермаркет','Supermarket'), 'locksmith': ('Ключар','Locksmith'),
    'butcher': ('Месарница','Butcher'), 'pastry': ('Сладкарница','Pastry shop'),
    'shoemaker': ('Обущар','Shoe repair'), 'pet': ('Зоомагазин','Pet shop'),
    'sports': ('Спортни стоки','Sports shop'), 'electronics': ('Електроника','Electronics'),
    'shoes': ('Обувки','Shoes'), 'stationery': ('Канцеларски материали','Stationery'),
    'electronics_repair': ('Сервиз','Repairs'), 'dry_cleaning': ('Химическо чистене','Dry cleaner'),
}

def load(source):
    with osmium.io.Reader(source) as reader:
        assert reader.header().get('osmosis_replication_timestamp') == district['timestamp']
    tags = ('shop','amenity','office','craft','tourism','building','building:part','leisure','entrance',
            'barrier','natural','landuse')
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
            if t.get('barrier')=='hedge' and len(xy)>1:
                plantings.append((2,LineString(xy)))
            if len(xy)<4 or xy[0]!=xy[-1]:
                continue
            poly = Polygon(xy).buffer(0)
            if poly.is_empty:
                continue
            pos = poly.representative_point()
            if t.get('landuse')=='flowerbed' or t.get('natural')=='scrub':
                plantings.append((3 if t.get('landuse')=='flowerbed' else 4,poly))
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
        if category in labels and (not name or name.lower() in ('магазин','кафе','ресторант','фризьорски салон','магазин за хранителни стоки','супермаркет')):
            if (t.get('level','0') in ('0','0.0','ground') and not t.get('indoor')
                    and not any(t.get(flag) for flag in ('abandoned','construction','vacant','demolished','end_date'))):
                if host is None:
                    j = int(index.nearest(pos))
                    if geoms[j].distance(pos)<2.5:
                        host = j
                if host not in existing:
                    generic[key]=(key,category,*labels[category],pos,host,'0','')
            continue
        if not category or not name or re.search(r'затворен|closed|преместен|д-р |@|\+359|https?://|\d{7,}',name,re.I):
            continue
        if len(name)>65 or name.lower() in ('магазин','кафе','ресторант','фризьорски салон','магазин за хранителни стоки','супермаркет'):
            continue
        if host is None:
            i = int(index.nearest(pos))
            if geoms[i].distance(pos)<2.5:
                host = i
        pois.append((key,category,name,t.get('name:en',''),pos,host,t.get('level','0'),t.get('indoor','')))

def garden_runs(businesses,views):
    """Clip planting in metres offline, keeping the browser off the full OSM extract.

    0 and 1 are scenic suggestions at flats and path edges. 2–4 sample
    hedges, beds and scrub from actual tagged OSM features.
    """
    avoid = [g.buffer(.85) for g in geoms]
    lanes, trails = [], []
    for i,(w,_,_,*xy) in enumerate(district['roads']):
        line = LineString(zip(xy[::2],xy[1::2]))
        if w<4:
            tag = features['walkways'].get(str(i),{})
            width = tag.get('width',w)
            if tag.get('footway')!='crossing' and line.length>7:
                trails.append((line,width))
            pad = width/2+.54
        else:
            lanes.append(line)
            pad = w/2+(3.52 if w>6 else 1.68)
        avoid.append(line.buffer(pad,quad_segs=3))
    for xy in district['rails']:
        if len(xy)>1:
            avoid.append(LineString(xy).buffer(2.4))
    lawns = []
    for k,*xy in district['ground']:
        if k in (1,4,5,6,7,8,9):
            avoid.append(Polygon(zip(xy[::2],xy[1::2])).buffer(.8))
        if k in (2,3,10):
            lawns.append(Polygon(zip(xy[::2],xy[1::2])).buffer(0))
    for x,z,*_ in features['entrances']:
        avoid.append(Point(x,z).buffer(7.5))
    for x,z,*_ in features['fixtures']:
        avoid.append(Point(x,z).buffer(.81))
    for s in shops+businesses:
        if s.get('front') or s.get('width'):
            avoid.append(LineString([s['door'],(s['x'],s['z'])]).buffer(max(2,s.get('width',0)*.5)))
    lane_index = STRtree(lanes)
    flats = []
    for i,(kind,levels,*_) in enumerate(blocks):
        data = facts.get(i,{})
        if (kind!=1 and data.get('kind')!='apartments') or levels<3:
            continue
        flats.append(geoms[i])
        for pt in data.get('entrances',[]):
            door = Point(pt)
            avoid.append(door.buffer(3.35))
            street = lanes[lane_index.nearest(door)]
            if street.distance(door)<24:
                avoid.append(LineString([door,street.interpolate(street.project(door))]).buffer(1.58))
    nearby = STRtree(flats)
    blocked = STRtree(avoid)
    runs = []
    def clip(kind,line):
        for j in sorted(blocked.query(line,predicate='intersects')):
            line = line.difference(avoid[j])
            if line.is_empty:
                return
        for part in get_parts(line):
            if not isinstance(part,LineString):
                continue
            coords = list(part.coords)
            for a,b in zip(coords,coords[1:]):
                size = hypot(b[0]-a[0],b[1]-a[1])
                if size<(2.35 if kind<2 else .83):
                    continue
                n = ceil(size/17)
                for j in range(n):
                    coords4 = [round(u+(v-u)*t/n,1) for t in (j,j+1) for u,v in zip(a,b)]
                    if all(x0<x<x1 and z0<z<z1 for x,z in zip(coords4[::2],coords4[1::2])):
                        runs.append([kind,*coords4])
    for k,g in plantings:
        if k==2:
            clip(k,g)
        else:
            for p in get_parts(g.simplify(.87).buffer(-.37,quad_segs=2)):
                clip(k,p.exterior)
    # Beds along exposed window bays. Short runs with a gap at both ends.
    for flat in flats:
        for a,b,c,d,length,nx,nz in segments(flat.simplify(1.6)):
            if length<6.2:
                continue
            clip(0,LineString([(a+1.85*nx-1.42*nz,b+1.85*nz+1.42*nx),
                               (c+1.85*nx+1.42*nz,d+1.85*nz-1.42*nx)]))
    for i,(path,width) in enumerate(trails):
        if not len(nearby.query(path,predicate='dwithin',distance=37)):
            continue
        clip(1,path.offset_curve((width/2+.91)*(-1 if i%2 else 1),join_style='mitre',mitre_limit=1.5))

    # Courtyards vary greatly in mapped tree coverage. Only fill open
    # patches inside green/residential land, apart from real point trees
    # and access routes. Keep this illustrative layer out of district.trees.
    avoid_trees = STRtree(
        [LineString([(x,z),(u,v)]).buffer(3.9) for _,_,x,z,u,v,_ in views]
        + [Point(x,z).buffer(11) for x,z,*_ in features['entrances']]
    )
    green = STRtree(lawns)
    mature = STRtree([Point(x,z) for x,z in district['trees']])
    species = Random(82913)
    by_cell = defaultdict(list)
    fill = []
    for k,x,z,u,v in runs:
        if k>1 or species.random()<.54:
            continue
        line = LineString([(x,z),(u,v)])
        # Try the open side of a front bed or either side of a grass margin.
        d = species.uniform(2.4,6.1)*(-1 if k==0 or species.random()<.5 else 1)
        loc = line.parallel_offset(abs(d),'left' if d>0 else 'right').interpolate(species.random(),normalized=True)
        p = Point(round(loc.x,1),round(loc.y,1))
        if not (x0<p.x<x1 and z0<p.y<z1):
            continue
        if (not len(green.query(p,predicate='within')) or len(avoid_trees.query(p,predicate='intersects'))
                or len(mature.query(p,predicate='dwithin',distance=6.7))
                or len(index.query(p,predicate='dwithin',distance=3.7))
                or len(blocked.query(p,predicate='dwithin',distance=.91))):
            continue
        i,j = int(p.x//8),int(p.y//8)
        if any(hypot(p.x-a,p.y-b)<7.5 for l in range(i-1,i+2) for m in range(j-1,j+2)
               for a,b in by_cell.get((l,m),[])):
            continue
        by_cell[i,j].append((p.x,p.y))
        fill.append((p.x,p.y))
    return runs,fill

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
    # Allocate named frontages first, then fit local shops into remaining space.
    for key,k,name,en,pos,i,level,inside in [*pois,*generic.values()]:
        if key in generic and any(r['category']==k and Point(r['door']).distance(pos)<4 for r in results):
            continue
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
        if key in generic:
            record.update(generic=True,mapped=[round(pos.x,2),round(pos.y,2)])
        record.update(placement)
        if key=='w26649943' and record.get('front'):
            # The supplemental house on Tarnovo was added after the base extract.
            record['x'],record['z']=[round(p+4*n,2) for p,n in zip(record['door'],record['outside'])]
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
    local_shops = [s for s in businesses if s.get('generic')]
    businesses = [s for s in businesses if not s.get('generic')]
    print('Local businesses',len(local_shops),'fronts',sum('front' in b for b in local_shops))
    if '--local-only' in sys.argv:
        out=read('streetscape')
        assert out['timestamp']==district['timestamp']
        assert {s['id'] for s in businesses}=={s['id'] for s in out['businesses']}
        out['local']=local_shops
        (ROOT/'streetscape.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
        sys.exit(0)
    print('Block views',len(blocks_tour))
    print('Split buildings',len(split),'parts',sum(map(len,split.values())))
    print('Additional business records',len(businesses),Counter('canopy' if s.get('canopy') else 'pin' if s.get('pinOnly') else 'indoor' if s.get('indoor') else 'facade' if s.get('front') else 'centre' for s in businesses))
    print('Residential entrance points',sum(len(f.get('entrances',[])) for f in facts.values()))
    assert len({s['id'] for s in businesses})==len(businesses)
    gardens,courtyards = garden_runs(businesses,blocks_tour)
    print('Planting runs',Counter(row[0] for row in gardens),'courtyard trees',len(courtyards))
    out=dict(timestamp=district['timestamp'],sections=split,extra=facts,businesses=businesses,views=blocks_tour,
             gardens=gardens,courtyards=courtyards,local=local_shops)
    (ROOT/'streetscape.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
