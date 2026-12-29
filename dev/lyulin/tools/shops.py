"""Attach reviewed public shop locations to buildings in the matching OSM extract.
Run after district.py with the same Sofia.osm.pbf. All coordinates are local metres.
The last two columns select a facade near a mapped or estimated entrance. They
are not survey data. Never copy store artwork, telephone numbers or opening hours.
"""
import json
from math import hypot
from pathlib import Path
import sys
import osmium

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT.parent/'public-money/tools'))
from isometric import local, compact

LIDL = 'https://www.lidl.bg/s/bg-BG/magazini/sofiya/'
BILLA = 'https://www.billa.bg/magazini'
TM = 'https://tmarket.bg/page/magazin-'
K = 'https://www.kaufland.bg/moyat-kaufland/uslugi/filiali'
# OSM feature, trading name, address/area (bg, en), directory, facade hint.
rows = [
 ('w17266272','Fantastico','Джавахарлал Неру 26','26 Jawaharlal Nehru','https://www.fantastico.bg/shops/f16',46,365),
 ('w26649680','Fantastico','Тома Георгиев 1','1 Toma Georgiev','https://www.fantastico.bg/shops/f15',-28.5,-1304.5),
 ('w1238947584','Lidl','Райко Даскалов 2','2 Rayko Daskalov',LIDL,-483,501),
 ('n6024573750','Lidl','Царица Йоанна 84','84 Tsaritsa Yoanna',LIDL,-80,-380),
 ('w903105624','Lidl','Царица Йоанна 20','20 Tsaritsa Yoanna',LIDL,925,332),
 ('w193537821','Lidl','Д-р Петър Дертлиев 111','111 Dr Petar Dertliev',LIDL,-1152,655),
 ('w1283561088','Lidl','Добринова скала 4','4 Dobrinova Skala',LIDL,-488,-1582),
 ('w88525244','BILLA','Царица Йоанна 72','72 Tsaritsa Yoanna',BILLA,203,-175),
 ('w339184765','BILLA','Д-р Петър Дертлиев 104','104 Dr Petar Dertliev',BILLA,-1177.5,532),
 ('n1674801924','BILLA','Панчо Владигеров 15','15 Pancho Vladigerov',BILLA,-462,625),
 ('n8173094961','BILLA','West Mall · Царица Йоанна 15','West Mall · 15 Tsaritsa Yoanna',BILLA,1358,812),
 ('w1126950975','BILLA','Сливница 284','284 Slivnitsa',BILLA,1978,-76),
 ('n14471107919','Kaufland','Д-р Петър Дертлиев 56','56 Dr Petar Dertliev',K+'.storeName%3DBG3700.html',336.5,812),
 ('n14471094024','Kaufland','Царица Йоанна 97','97 Tsaritsa Yoanna',K+'/sofija-ljulin-tsaritsa-yoanna-1040.html',-999,-802),
 ('n7252292078','T MARKET','Панчо Владигеров 44','44 Pancho Vladigerov',TM+'pancho-vladigerov',-150,34.5),
 ('n13470786501','T MARKET','Райко Даскалов 15','15 Rayko Daskalov',TM+'lulin-5',-1055,77),
 ('n12612795535','T MARKET','Ген. Асен Николов 19','19 Gen. Asen Nikolov',TM+'lyulin-9',792,-128),
 ('n7166914225','T MARKET','Люлин 2 · бл. 227','Lyulin 2 · Block 227',TM+'liulin2',-570.5,-714),
 ('w26672720','Technopolis','Царица Йоанна 70','70 Tsaritsa Yoanna','https://www.technopolis.bg/stores',255,-138),
 ('w88690590','Praktiker','Панчо Владигеров','Pancho Vladigerov','https://praktiker.bg/stores/1610',1046.5,-1301.5),
 ('w88690612','HIT Max','Обелско шосе 20','20 Obelsko Shose','https://www.hit-max.bg/',1098,-1372),
 ('w248421300','KFC','Метростанция Люлин','Lyulin station','https://kfc.bg/restaurants',173.5,-224),
 ('w26524835','KFC','Джавахарлал Неру 19','19 Jawaharlal Nehru','https://kfc.bg/restaurants',494.5,370),
 ('n3080013027','T MARKET','Люлин 10 · Гоце Делчев','Lyulin 10 · Gotse Delchev',TM+'lyulin-10',1329,536),
 ('n14242314901','SPORT DEPOT','Царица Йоанна 65','65 Tsaritsa Yoanna','https://www.sportdepot.bg/shops/sport_depot_lyulin-12.html',267,20),
 ('n7832351131','Technomarket','Европа 171','171 Evropa','https://www.technomarket.bg/magazini/sofiq/tehnomarket-sofiq-lyulin',-526,-1735),
 ('n2651679055',"Domino's",'Панчо Владигеров 21','21 Pancho Vladigerov','https://www.dominos.bg/stores/sofia-lulin.php',-425,551),
 ('w1317567358','Papa Johns','Джавахарлал Неру 27','27 Jawaharlal Nehru','https://www.papajohns.bg/stores',205,425)
]
labels = {'Fantastico':'ФАНТАСТИКО','Technopolis':'ТЕХНОПОЛИС','Technomarket':'ТЕХНОМАРКЕТ'}
data = json.loads((ROOT/'district.json').read_text())
blocks = data['blocks']
outlines = {tuple(b[2:]):i for i,b in enumerate(blocks)}
ids = {r[0] for r in rows}
matches = {}

def contains(poly,x,z):
    return sum((b>z)!=(d>z) and x < a+(c-a)*(z-b)/(d-b)
               for (a,b),(c,d) in zip(poly,poly[1:]+poly[:1]))%2

def points(block):
    return list(zip(block[3::2],block[4::2]))

with osmium.io.Reader(sys.argv[1]) as reader:
    assert reader.header().get('osmosis_replication_timestamp') == data['timestamp']
for obj in osmium.FileProcessor(sys.argv[1]).with_locations():
    key = obj.type_str()+str(obj.id)
    if key not in ids:
        continue
    assert obj.tags.get('shop') or obj.tags.get('amenity'), key
    if obj.is_node():
        x,z = local(obj.lat,obj.lon)
        matches[key] = next(i for i,b in enumerate(blocks) if contains(points(b),x/2,z/2))
    else:
        edge = compact([(n.lat,n.lon) for n in obj.nodes if n.location.valid()])
        matches[key] = outlines[(obj.id%997,*(v/2 for pt in edge[:-1] for v in pt))]

# Curated sightlines. Keep the player on open ground off the carriageway.
# (distance from facade, lateral offset). game.test.mjs checks every position.
views = {
    'w1238947584':(8,-3), 'w17266272':(16,4), 'w26649680':(19,4), 'n6024573750':(12.5,0),
    'w193537821':(12.5,0), 'w1283561088':(15,0), 'w88525244':(16,4),
    'w339184765':(12,3), 'n1674801924':(16,0), 'n14471107919':(11,-4),
    'n7252292078':(9.5,0), 'w26672720':(13.5,-3), 'w88690590':(11.5,0),
    'w88690612':(11,3), 'w26524835':(9,0), 'n14242314901':(9,0)
}
shops = []
for key,brand,bg,en,source,x,z in rows:
    idx = matches[key]
    poly = points(blocks[idx])
    candidates = []
    for (a,b),(c,d) in zip(poly,poly[1:]+poly[:1]):
        length = hypot(c-a,d-b)
        if length < 7:
            continue
        tx,tz = (c-a)/length,(d-b)/length
        u = max(3,min(length-3,(x-a)*tx+(z-b)*tz))
        dx,dz = a+tx*u,b+tz*u
        nx,nz = tz,-tx
        if contains(poly,dx+.1*nx,dz+.1*nz):
            nx,nz = -nx,-nz
        candidates.append((hypot(dx-x,dz-z),[a,b,c,d],dx,dz,nx,nz,length))
    error,front,dx,dz,nx,nz,length = min(candidates)
    assert error < 9, (key,error)
    name = labels.get(brand,brand)
    depth,side = views.get(key,(11,0))
    shop = dict(id=key,block=idx,brand=brand,name=name,bg=name+' · '+bg,en=brand+' · '+en,
                front=front,door=[round(dx,2),round(dz,2)],outside=[round(nx,6),round(nz,6)],
                width=round(min(length-.2,26),1),x=round(dx+nx*depth+nz*side,2),z=round(dz+nz*depth-nx*side,2))
    if source:
        shop['source'] = source
    if 'West Mall' in en:
        shop['mall'] = True
    shops.append(shop)
assert len({s['block'] for s in shops}) == len(rows)
(ROOT/'shops.json').write_text(json.dumps(shops,ensure_ascii=False,indent=2)+'\n')
print(len(shops),'shopfronts')
