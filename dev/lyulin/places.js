import {dist,walk} from './world.js'

// Inverse of the local, latitude-scaled Mercator projection in isometric.py.
// Both the position and heading belong to the game. No device location is used.
export function locationAt([lat,lon],point,yaw){
 const rad=Math.PI/180,scale=6378137*Math.cos(lat*rad)
 return {
  lat:Math.atan(Math.sinh(Math.asinh(Math.tan(lat*rad))-point.z/scale))/rad,
  lon:lon+point.x/(scale*rad),
  heading:((180-yaw/rad)%360+360)%360
 }
}
export function streetView(origin,point,yaw){
 const p=locationAt(origin,point,yaw)
 const url=new URL('https://www.google.com/maps/@')
 url.search=new URLSearchParams({api:'1',map_action:'pano',viewpoint:p.lat.toFixed(6)+','+p.lon.toFixed(6),heading:p.heading.toFixed(1),pitch:'0',fov:'82'})
 return url.href
}

const normalize=s=>s.toLocaleLowerCase().replace(/[\s.„“'"-]+/g,' ').trim()
// Rank only constructed metro entrances, with room to approach the sign
// on foot and an unobstructed view from a safe position beside the street.
export function metroViews(city){
 const views=new Map()
 for(const entry of city.metroViews||[]){
  if(entry.model)continue
  for(const d of [8,7,9,6,5,4])for(const offset of [0,2,-2,4,-4]){
   const p=walk(entry,entry.yaw,-d,offset)
   const road=city.street(p.x,p.z)
   if(road.d<road.w/2+.73||city.obstacle(p.x,p.z,1)||city.blocks(p.x,p.z,1))continue
   const score=entry.length-.26*Math.abs(offset)-.28*Math.abs(d-8)
   if((views.get(entry.name)?.score??-Infinity)>=score)continue
   const yaw=Math.atan2(p.x-entry.x,p.z-entry.z)
   let clear=true
   for(let j=.6;j<dist(entry,p);j+=.4){
    const t=walk(entry,yaw,j)
    if(city.obstacle(t.x,t.z,.32)){clear=false;break}
   }
   if(!clear)continue
   const {lat,lon}=locationAt(city.data.origin,entry,0)
   views.set(entry.name,{...p,score,door:[entry.x,entry.z],brand:'Metro',id:'metro-'+entry.en.replaceAll(' ','-'),
    en:'Metro · '+entry.en+(entry.ref?' · Exit '+entry.ref:''),
    bg:'Метро · '+entry.name+(entry.ref?' · Изход '+entry.ref:''),
    source:`https://www.openstreetmap.org/#map=19/${lat.toFixed(6)}/${lon.toFixed(6)}`})
  }
 }
 return [...views.values()]
}

const aliases={
 Aurelia:['аурелия','аврелия'],
 Lidl:['лидл'],BILLA:['била','билла'],Kaufland:['кауфланд'],'T MARKET':['т маркет','тмаркет'],
 KFC:['кфс','кей еф си'],Praktiker:['практикер'],'HIT Max':['хит макс'],"Domino's":['доминос','dominos'],
 'Papa Johns':['папа джонс'],'SPORT DEPOT':['спорт депо'],Fantastico:['фантастико'],dm:['дм'],
 Technopolis:['технополис'],Technomarket:['техномаркет']
}
const chainNames=new Map()
for(const [brand,names] of Object.entries(aliases)){
 for(const name of [brand,...names])chainNames.set(normalize(name),normalize(brand))
}
export const categories={
 park:['Park','Западен парк'],
 block:['Apartment blocks','Жилищни блокове'],
 school:['Schools','Училища'],
 architecture:['Architecture','Архитектура'],
 groceries:['Groceries','Хранителни магазини'],
 dining:['Food & drink','Заведения'],
 care:['Health & beauty','Здраве и красота'],
 banking:['Banks & services','Банки и услуги'],
 motor:['Cars & fuel','Автомобили и горива'],
 casino:['Casinos','Казина'],
 retail:['Other shops','Други магазини'],
 mall:['West Mall','West Mall'],
 metro:['Metro','Метро']
}
const words={
 school:'училище су соу',block:'блок бл',pharmacy:'аптека аптеки',bank:'банка банки',fuel:'бензиностанция бензиностанции гориво',
 cafe:'кафе кафене',restaurant:'ресторант ресторанти',bakery:'пекарна хляб',fast_food:'бързо хранене',
 hairdresser:'фризьор фризьорски салон',clothes:'дрехи мода',car_repair:'автосервиз',
 post_office:'поща куриер',supermarket:'супермаркет',florist:'цветя',insurance:'застраховки',
 car_wash:'автомивка',beauty:'козметика',butcher:'месарница',fitness_centre:'фитнес',
 casino:'казино игрална зала игрални зали демо casino arcade',
 veterinary:'ветеринар',tenant:'мол',chemist:'дрогерия',shoes:'обувки'
}
export function categoryOf(s){
 if(s.category==='casino')return 'casino'
 if(s.category==='architecture')return 'architecture'
 if(s.category==='school')return 'school'
 if(s.category==='park')return 'park'
 if(s.category==='block')return 'block'
 if(s.mall||s.category==='tenant'||s.brand==='West Mall')return 'mall'
 if(s.brand==='Metro')return 'metro'
 if(s.brand==='Godech')return 'block'
 if(['Fantastico','Lidl','BILLA','Kaufland','T MARKET','HIT Max'].includes(s.brand)||
   ['supermarket','dairy','butcher','convenience','deli','alcohol','marketplace','greengrocer','seafood','nuts','farm'].includes(s.category))return 'groceries'
 if(['KFC',"Domino's",'Papa Johns'].includes(s.brand)||
   ['bar','pub','bakery','restaurant','cafe','fast_food','pastry','coffee','confectionery'].includes(s.category))return 'dining'
 if(['bank','payment_centre','insurance','telecommunication','post_office','estate_agent','money_lender','copyshop','accountant','pawnshop'].includes(s.category))return 'banking'
 if(['clinic','veterinary','fitness_centre','health_food','beauty','pharmacy','chemist','hairdresser','optician','massage','cosmetics','nutrition_supplements'].includes(s.category))return 'care'
 if(['tyres','fuel','truck_repair','motorcycle','motorcycle_parts','car','car_repair','car_parts','car_wash','car_rental'].includes(s.category))return 'motor'
 return 'retail'
}
const letters='а б в г д е ж з и й к л м н о п р с т у ф х ц ч ш щ ъ ь ю я'.split(' ')
const latin='a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sht a y yu ya'.split(' ')
export function shopTerms(s){
 const category=categoryOf(s)
 const n=category==='school'?parseInt(s.bg):0
 const key=normalize([s.brand,s.bg,s.en,s.category||'',s.searchTerms||'',n?n+'-то '+n+'то':'',aliases[s.brand]?.join(' ')||'',words[s.category]||'',...categories[category]].join(' '))
 return key+' '+key.replace(/[а-я]/g,c=>latin[letters.indexOf(c)]||c)
}
export function shopMatcher(query){
 const raw=normalize(query)
 const words=raw.split(' ').filter(Boolean)
 // An exact chain name must not match other tenants sharing the building.
 const brand=chainNames.get(raw)
 return (s,terms)=>{
  if(brand)return normalize(s.brand||'')===brand
  if(['metro','метро'].includes(raw))return s.brand==='Metro'
  return words.every(w=>w.length===1&&!/\d/.test(w)?terms.split(' ').includes(w):terms.includes(w))
 }
}
export function makeIndex(city){
 const data=city.data
 const entries=[]
 function add(point,en,bg,extra=''){
  if(!city.inside(point,3))return
  entries.push({point,en,bg,terms:normalize([en,bg,extra].join(' '))})
 }
 const streets=new Map()
 for(const [w,,, ...xy] of data.roads){
  if(w<4.5)continue
  for(let i=2;i<xy.length;i+=2){
   const x=(xy[i-2]+xy[i])/2,z=(xy[i-1]+xy[i+1])/2
   if(!city.inside({x,z},8))continue
   const len=Math.hypot(xy[i]-xy[i-2],xy[i+1]-xy[i-1])
   const road=city.street(x,z)
   if(!road.name||road.d>1||len<=(streets.get(road.name)?.len||0))continue
   streets.set(road.name,{x,z,len,en:road.en})
  }
 }
 for(const [name,r] of streets)add({x:r.x,z:r.z},r.en||name,name)
 const views=new Map((data.blockViews||[]).map(s=>[s.brand,s]))
 const seen=new Set()
 for(const [i,f] of Object.entries(data.facts)){
  if(!f.ref||seen.has(f.ref))continue
  const block=data.blocks[i]
  const at={x:block[3],z:block[4]}
  if(!city.inside(at,5))continue
  seen.add(f.ref)
  const view=views.get(f.ref)
  if(view){
   add({x:view.x,z:view.z},view.en,view.bg,'блок '+f.ref)
   continue
  }
  // Place the destination outside the building, beside its closest mapped access road.
  const sides=[]
  for(let j=3;j<block.length;j+=2){
   const r=city.street(block[j],block[j+1])
   if(r.d<35&&city.inside(r,5))sides.push(r)
  }
  sides.sort((a,b)=>a.d-b.d)
  const r=sides[0]
  add(r?{x:r.x,z:r.z}:city.clear(at,2),'Block '+f.ref,'Бл. '+f.ref,'блок '+f.ref)
 }
 for(const [x,z,name] of data.metro){
  const at={x,z}
  const entrances=data.entrances.map(([x,z])=>({x,z})).sort((a,b)=>dist(a,at)-dist(b,at))
  add(entrances[0],(name==='Люлин'?'Lyulin':name==='Сливница'?'Slivnitsa':'Zapaden Park')+' metro','Метростанция „'+name+'“')
 }
 for(const [x,z,name,type] of data.places)add({x,z},type==='townhall'?'Lyulin district hall':'Lyulin library',name,type==='townhall'?'община':'библиотека')
 if(city.transit?.size){
  for(const place of city.transit.values()){
   const p=place.source
   if(p.mode==='metro')continue
   const terms=normalize([place.bg,p.info,p.mode==='entrance'?'метро вход':'спирка код',p.ref].join(' '))
   entries.push({...place,en:place.bg,terms})
  }
 }else for(const t of city.stops)add(t.platform,'Tram 8 · '+t.name,'Трамвай 8 · '+t.name)
 const places=[...(data.shops||[]),...(data.businesses||[]),...(data.park?.visits||[])]
 if(data.school)places.push(data.school.visit)
 if(data.pasteur)places.push(data.pasteur.visit)
 if(data.corner)places.push(data.corner.visit)
 for(const s of places)entries.push({point:{x:s.x,z:s.z},en:s.en,bg:s.bg,terms:shopTerms(s),shop:s})
 return query=>{
  const words=normalize(query).split(' ').filter(Boolean)
  if(!words.length)return []
  const matches=shopMatcher(query)
  const score=e=>Number(!!e.source?.ref&&words.includes(e.source.ref))*10+words.reduce((sum,w)=>sum+Number(e.terms.split(' ').includes(w)),0)
  return entries.filter(e=>matches(e.shop||{},e.terms)||!e.shop&&['metro','метро'].includes(normalize(query))&&e.en.endsWith(' metro')).sort((a,b)=>score(b)-score(a))
 }
}
export function satellite(origin,point){
 const p=locationAt(origin,point,0)
 const url=new URL('https://www.google.com/maps/@')
 url.search=new URLSearchParams({api:'1',map_action:'map',center:p.lat.toFixed(6)+','+p.lon.toFixed(6),zoom:'19',basemap:'satellite'})
 return url.href
}
