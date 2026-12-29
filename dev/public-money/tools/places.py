"""Build the local ODbL layer from a Sofia OpenStreetMap PBF. No geocoding service."""
import json,re,sys,math,osmium
from pathlib import Path
from PIL import Image,ImageDraw
dest=Path(__file__).resolve().parents[1]/'data'
bounds=[[42.696,23.202],[42.746,23.295]]
def mercator(lat):return math.asinh(math.tan(math.radians(lat)))
def xy(lat,lon):
 (a,b),(c,d)=bounds
 return round((lon-b)*w/(d-b)),round((mercator(c)-mercator(lat))*h/(mercator(c)-mercator(a)))
w,h=4400,3220
im=Image.new('RGB',(w,h),'#eff2ee')
draw=ImageDraw.Draw(im)
blocks={};sites={};zones=[];ways=[];streets={}
schools={'27С':17262376,'139Д':310698711,'152Д':30736856,'Величков':26671481,'128Я':772786440,'57Д':310704774,'32Д':317454959,'101Д':317660254,'95Д':501073353,'64Д':16781147,'79С':16781455,'47Д':17262498,'68Д':17263683,'86Д':17339808,'40С':17340273,'56С':17340575,'73Д':17340735,'97С':19057701,'96С':23736182,'33О':23740166,'90С':30668140,'22Д':30726814,'31Д':30727059,'35Д':30736834,'137С':92029085,'37С':240031918,'55Д':383868447,'200Д':501071827,'150Д':778188567,'197Д':871648517,'103О':871649024,'77О':1082690684}
chosen={'w'+str(v):k for k,v in schools.items()}
chosen.update({'n13351150647':'Пламък','n7264857502':'Район','n7179870249':'ДКЦ','n7232194087':'Култура','n401623964':'Метро','w19603583':'Стефана','w23739931':'310-та','w17145368':'Дражев','w674542396':'Ганди','w23740218':'Матей'})
for f in osmium.FileProcessor(sys.argv[1]).with_locations():
 if f.is_way():
  if not len(f.nodes) or not f.nodes[0].location.valid():continue
  a,b=f.nodes[0].lat,f.nodes[0].lon
 elif f.is_node():
  if not f.tags:continue
  a,b=f.lat,f.lon
 else:continue
 if not (42.68<a<42.76 and 23.18<b<23.31):continue
 key=f'{f.type_str()}{f.id}'
 t=dict(f.tags)
 title=t.get('name','')
 if f.is_way():
  nodes=[(n.lat,n.lon) for n in f.nodes if n.location.valid()]
  if len(nodes)<2:continue
  points=[xy(*v) for v in nodes]
  if t.get('leisure') in ('park','garden','pitch','playground') or t.get('landuse') in ('grass','forest','recreation_ground','meadow') or t.get('natural') in ('wood','scrub'):
   if len(nodes)>2:draw.polygon(points,fill='#c7e2cc')
  elif t.get('natural')=='water':draw.polygon(points,fill='#a8d7eb')
  elif 'building' in t and len(nodes)>2:draw.polygon(points,fill='#d5dcd9')
  elif 'waterway' in t:draw.line(points,'#9ccdde',6)
  elif 'highway' in t:
   width={'motorway':22,'trunk':19,'primary':18,'secondary':15,'tertiary':12,'residential':9,'service':5,'unclassified':7}.get(t['highway'],2)
   ways.append((width,points))
   if title and width>=7 and 42.706<a<42.735 and 23.217<b<23.281 and len(nodes)>1:
    streets.setdefault(title,[]).append([round(nodes[len(nodes)//2][0],6),round(nodes[len(nodes)//2][1],6),key])
  if len(nodes)>2 and nodes[0]==nodes[-1]:nodes.pop()
  a,b=[sum(l)/len(l) for l in zip(*nodes)]
 if not (42.696<a<42.746 and 23.202<b<23.295):continue
 entry=[round(a,6),round(b,6),key]
 if key=='w584687262' and t.get('addr:housenumber')=='бл. 464':
  blocks.setdefault('464',[]).append(entry+['4']);continue
 if key in chosen:
  sites[chosen[key]]=entry+[title,' '.join([t.get('addr:street',''),t.get('addr:housenumber','')]).strip()]
 if t.get('place')=='quarter' and re.search(r'Люлин \d+$',title):zones.append(entry+[title.split()[-1]])
 if not f.is_way() or not t.get('building'):continue
 m=re.search(r'Люлин (\d+)$',t.get('addr:place',''))
 n=re.fullmatch(r'бл\.?\s*0*(\d+[А-Яа-яA-Za-z]?)',t.get('addr:housenumber',''))
 if n and m:blocks.setdefault(n[1].upper(),[]).append(entry+[m[1]])
for width,points in sorted(ways):
 if width>=8:draw.line(points,'#c7d0cd',width+3,joint='curve')
 draw.line(points,'#ffffff' if width<13 else '#fff8de',width,joint='curve')
im.save(dest/'lyulin.webp',lossless=True)
layer=dict(bounds=bounds,sites=sites,blocks=blocks,zones=zones,streets=streets,license='© OpenStreetMap contributors · ODbL 1.0',source='https://download.bbbike.org/osm/bbbike/Sofia/Sofia.osm.pbf',timestamp=osmium.io.Reader(sys.argv[1]).header().get('osmosis_replication_timestamp'))
(dest/'places.json').write_text(json.dumps(layer,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(blocks),len(sites),len(zones),len(streets))
