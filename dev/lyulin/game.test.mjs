import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world,dist,walk,spawn,signalAt} from './world.js'
import {walkLight,readyToCross,footRoute} from './crosswalk.js'
import {barriers} from './barriers.js'
import {createCrowd} from './crowd.js'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {Game} from './game.js'
import {cityData,architecture,approach} from './streetscape.js'
import {additionalBuildings,arcade96,roofSections} from '../public-money/landmarks.js'
import {makeIndex,satellite,streetView,locationAt} from './places.js'
import {moveCar} from './physics.js'
import {wreckage,fragments,pose} from './wreckage.js'
import {Object3D} from '../wreckshift/vendor/three.module.min.js'

const data=JSON.parse(readFileSync(new URL('./district.json',import.meta.url)))
const features=JSON.parse(readFileSync(new URL('./features.json',import.meta.url)))
const shops=JSON.parse(readFileSync(new URL('./shops.json',import.meta.url)))
const detail=JSON.parse(readFileSync(new URL('./streetscape.json',import.meta.url)))
const city=world(cityData(data,features,null,shops,detail))
barriers(new Scene(),city,false)
const idle={go:0,steer:0}
const forward={go:1,steer:0,run:true}

test('drive freely, stop, leave and restart with no active waypoint',()=>{
 const g=new Game(city)
 assert.equal(g.action.key,'van')
 g.interact()
 assert.equal(g.ride?.type,'van')
 assert.equal(g.target,null)
 const origin={...g.player}
 for(let f=0;f<570;f++){
  g.step(1/60,f<452?forward:{...idle,brake:true},g.player.yaw)
  if(f===200){g.interact();assert.equal(g.ride?.type,'van')}
 }
 assert.equal(g.hits,0)
 assert.ok(dist(g.player,origin)>145)
 assert.equal(g.target,null)
 g.interact()
 assert.equal(g.ride,null)
 g.restart()
 assert.equal(g.target,null)
 assert.equal(dist(g.player,spawn),0)
})

test('follow selected points on foot without automatically assigning new waypoints',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 const places=[[-478,549],[-690,842],[-1224,569],[-379,34],[265,-39],[939,495],[1173,632]]
 for(const [index,[x,z]] of places.entries()){
  const street=city.street(x,z,true)
  const goal=g.nav=city.clear({x:street.x,z:street.z},2)
  assert.equal(g.target,goal)
  const path=city.routes(goal)(g.player)
  assert.ok(path.length>2)
  for(const node of path){
   let frames=0
   while(dist(g.player,node)>1&&frames<1200){
    const p=g.player
    if(frames%35===25)g.jump()
    g.step(1/30,forward,Math.atan2(node.x-p.x,node.z-p.z))
    frames++
   }
   assert.ok(frames<1200,'Unreachable route node on leg '+(index+1))
  }
  for(let f=0;f<20;f++)g.step(1/30,idle,0)
  assert.equal(g.target,null)
 }
 assert.deepEqual(events,places.map(()=>'here'))
})

test('tram stops announce arrival once and the tram reverses at the line ends',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 g.travel('tram')
 assert.equal(g.ride.type,'tram')
 const visited=new Set()
 for(let f=0;f<30*500&&visited.size<city.stops.length;f++){
  const t=g.tram
  const stop=city.stops.filter(s=>!visited.has(s)&&(s.s-t.s)*t.dir>=-9).sort((a,b)=>(a.s-b.s)*t.dir)[0]
  const brake=stop&&(stop.s-t.s)*t.dir<t.speed**2/26+4
  g.step(1/30,{...forward,brake},t.yaw)
  if(g.station)visited.add(g.station)
 }
 assert.equal(visited.size,city.stops.length)
 assert.ok(events.includes('turn'))
 const announcements=events.filter(k=>k==='station').length
 for(let f=0;f<60;f++)g.step(1/30,idle,g.tram.yaw)
 assert.equal(events.filter(k=>k==='station').length,announcements)
 for(const stop of city.stops){
  g.placeTram(stop.s,1);g.enter(g.tram);g.interact()
  assert.equal(g.ride,null,stop.name)
  assert.ok(!city.obstacle(g.person.x,g.person.z,.34),stop.name)
 }
})

test('dogs are off the road and petting the same dog counts once',()=>{
 const g=new Game(city)
 assert.equal(g.dogs.length,5)
 for(const [index,dog] of g.dogs.entries()){
  const road=city.street(dog.x,dog.z)
  assert.ok(road.d>=road.w/2)
  assert.ok(!city.blocks(dog.x,dog.z,.5))
  Object.assign(g.person,walk(dog,dog.yaw,1.3))
  assert.equal(g.action.key,'pet')
  g.interact()
  for(let i=0;i<55;i++)g.step(1/30,idle,0)
  g.interact()
  assert.equal(g.dogs.filter(d=>d.met).length,index+1)
  for(let i=0;i<55;i++)g.step(1/30,idle,0)
 }
})

test('switches of transport preserve the reporting destination until the player goes home',()=>{
 const g=new Game(city)
 const end=city.stops.at(-1)
 const car=g.cars.filter(c=>c.type==='car').sort((a,b)=>dist(a,end)-dist(b,end))[0]
 assert.ok(car)
 const story={x:1043,z:-9,field:{id:104261}}
 g.nav=story
 g.enter(car)
 const s=city.track.closest(car.x,car.z).s
 g.travel('tram')
 const nearest=Math.min(...city.stops.map(stop=>Math.abs(stop.s-s)))
 assert.equal(Math.abs(g.player.s-s),nearest)
 assert.equal(g.nav,story)
 g.travel('van')
 assert.equal(g.player.type,'van')
 assert.equal(g.nav,story)
 g.travel('home')
 assert.ok(!g.ride)
 assert.equal(g.nav,null)
 assert.equal(g.action.key,'van')
})
test('georeferencing and map links use in-game coordinates and compass headings',()=>{
 assert.equal(features.timestamp,data.timestamp)
 const pos={x:0,z:0}
 for(const [yaw,expected] of [[0,180],[Math.PI,0],[Math.PI/2,90],[-Math.PI/2,270]]){
  const pt=locationAt(data.origin,pos,yaw)
  assert.ok(Math.abs(pt.lat-42.718)<1e-8)
  assert.equal(pt.lon,23.254)
  assert.equal(pt.heading,expected)
 }
 const van=new Game(city).van
 const pano=new URL(streetView(data.origin,van,van.yaw))
 assert.equal(pano.searchParams.get('viewpoint'),'42.714189,23.249239')
 assert.equal(pano.searchParams.get('heading'),'216.2')
 const aerial=new URL(satellite(data.origin,van))
 assert.equal(aerial.searchParams.get('basemap'),'satellite')
 assert.equal(aerial.searchParams.get('center'),pano.searchParams.get('viewpoint'))
})

test('photographic references preserve covered passage, collisions and roof extents',()=>{
 const extra=additionalBuildings(data)
 assert.equal(extra.length,8)
 assert.equal(new Set(extra.map(b=>b.look.id)).size,5)
 assert.equal(additionalBuildings({...data,timestamp:'changed'}).length,0)
 assert.equal(city.data.blocks.length,data.blocks.length+8+2)
 assert.equal(city.data.blocks[data.blocks.length-1],data.blocks.at(-1))
 for(const u of arcade96.columns)for(const v of arcade96.depths){
  assert.equal(city.obstacle(...arcade96.point(u,v),.15)?.kind,'wall')
 }
 for(let v=-15;v<=40;v+=.25){
  const p=arcade96.point(-3,v)
  assert.equal(city.blocks(...p,.5),false)
  assert.ok(!city.obstacle(...p,.5))
 }
 const [blocks,facts]=architecture(city.data)
 const area=ring=>Math.abs(ring.reduce((n,[x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length]
  return n+x*v-u*z
 },0))/2
 let roofs=0
 for(const [i,b] of blocks.entries()){
  const bands=facts[i].look?.bands
  if(!bands)continue
  const pts=[]
  for(let k=3;k<b.length;k+=2)pts.push([b[k],b[k+1]])
  const split=roofSections(pts,bands)
  assert.ok(Math.abs(area(pts)-split.reduce((n,s)=>n+area(s.ring),0))<.001)
  roofs++
 }
 assert.ok(roofs>=43)
})

test('landmark data, block search and terrain agree with the playable district',()=>{
 const relief=JSON.parse(readFileSync(new URL('./relief.json',import.meta.url)))
 assert.deepEqual(relief.origin,data.origin)
 assert.equal(relief.heights.length,relief.steps*relief.rings.length)
 assert.ok(relief.base>480&&relief.base<700)
 assert.ok(Math.max(...relief.heights)>2100)
 assert.equal(features.entrances.length,24)
 assert.ok(features.crossings.length>250)
 const find=makeIndex(city)
 const result=find('блок 610')[0]
 assert.equal(result.en,'Block 610')
 assert.ok(!city.blocks(result.point.x,result.point.z,1))
 assert.deepEqual(find('Pancho')[0],find('Панчо')[0])
 assert.equal(find('metro').length,3)
 assert.equal(find('Slivnitsa metro')[0].en,'Slivnitsa metro')
 for(const name of ['56-то училище','56. СУ','Иречек','56 school']){
  assert.equal(find(name)[0].shop?.id,'school-56')
 }
 assert.equal(city.street(-387.7,425.5).limit,50)
 assert.ok(find('zzzzzz').length===0)
})

test('both directions have a clearance interval and pedestrians wait for late traffic',()=>{
 const mapped=city.junctions.filter(j=>j.cross&&j.signal&&j.w>=4.2)
 assert.equal(mapped.length,117)
 for(const phase of [0,1]){
  for(let t=0;t<48;t+=.25)if(walkLight(t,phase)){
   assert.equal(signalAt(t-1,phase),0)
   assert.equal(signalAt(t+3,phase),0)
  }
 }
 const j=mapped[0],green=(1-j.phase)*12
 const late={...walk(j,j.yaw,-5),speed:4,yaw:j.yaw}
 assert.ok(!readyToCross(j,green,8,[late]))
 assert.ok(!readyToCross(j,green,8,[{...late,speed:0,type:'bus'}]))
 assert.ok(readyToCross(j,green,8,[{...late,speed:0}]))
 assert.ok(!readyToCross(j,green+8,8,[]))
 assert.equal(footRoute({...j,signal:false},()=>true,()=>true),undefined)
 assert.equal(footRoute(j,()=>true,()=>false),undefined)
})

test('a resident waits at the kerb, crosses a mapped street on green, then clears the carriageway',()=>{
 const j=city.junctions.find(q=>q.x===-477.5&&q.z===580)
 const g=new Game(city)
 const route=footRoute(j,()=>true,()=>true)
 Object.assign(g.person,walk(j,j.yaw,-14,6))
 const step=createCrowd(new Scene(),city,true,g.encounter)
 let person
 for(let i=0;i<630;i++){
  g.time=g.trafficTime=i/30
  step(1/30,g.time,g.person,[])
  if(i===0)person=g.encounter.actors.find(a=>dist(a,route)<.1)
  if(i<360)assert.ok(dist(person,route)<.1)
  if(i===450)assert.ok(dist(person,j)<1)
 }
 assert.ok(dist(person,route)>route.len)
 const car={...walk(j,j.yaw,-6),yaw:j.yaw,speed:10}
 assert.ok(!city.redAhead(car,24))
 j.waitForWalker=24.4
 assert.ok(city.redAhead(car,24))
 assert.ok(!city.redAhead(car,24.5))
 delete j.waitForWalker
})

test('approaching traffic reacts to the same phase as the signal lenses',()=>{
 const signal=city.junctions.find(j=>j.signal)
 const car={...walk(signal,signal.yaw,-5),yaw:signal.yaw,speed:9}
 const green=signal.phase*12
 assert.equal(city.redAhead(car,green),false)
 assert.equal(city.redAhead(car,green+12),true)
})

test('shops are bilingual, grounded on a real facade, reachable and off the carriageway',()=>{
 const find=makeIndex(city)
 assert.deepEqual(find('лидл').map(p=>p.en),find('Lidl').map(p=>p.en))
 for(const [name,count] of [['Фантастико',2],['Lidl',5],['Била',5],['Kaufland',2],['T MARKET',5]]){
  assert.equal(find(name).length,count,name)
 }
 assert.equal(new Set(shops.map(s=>s.id)).size,28)
 assert.equal(features.quarters.filter(q=>/\d/.test(q[2])).length,10)
 for(const s of shops){
  const [x,z]=s.door,[nx,nz]=s.outside
  assert.ok(city.inside(s,7)&&city.blocks(x-nx*.15,z-nz*.15),s.en)
  assert.ok(!city.blocks(s.x,s.z,1)&&!city.obstacle(s.x,s.z,.5),s.en)
  const r=city.street(s.x,s.z)
  assert.ok(r.d>r.w/2+.9,s.en)
  assert.ok(city.routes(s)(spawn).length>2,s.en)
  assert.equal(new URL(s.source).protocol,'https:')
 }
})

test('mapped buildings retain their IDs while the renderer uses surveyed sections',()=>{
 const [blocks,facts]=architecture(city.data)
 const views=city.data.blockViews
 assert.equal(new Set(views.map(v=>v.id)).size,551)
 for(const p of views){
  assert.ok(city.inside(p,2)&&!city.blocks(p.x,p.z,.46),p.id)
  assert.ok(p.tilt<0&&Number.isFinite(p.tilt)&&p.source.includes('/way/'),p.id)
  assert.equal(p.id,'block-'+city.data.facts[p.block].ref)
 }
 const sections=Object.values(detail.sections).flat()
 assert.equal(Object.keys(detail.sections).length,169)
 assert.equal(sections.length,579)
 const underground=Object.values(city.data.facts).filter(f=>f.underground)
 assert.equal(underground.length,1)
 const extraCores=Object.values(detail.city.wings).reduce((n,parts)=>n+parts.length-1,0)
 assert.equal(blocks.length,data.blocks.length+additionalBuildings(data).length+2-169+579+extraCores-city.data.canopies.size-underground.length)
 assert.equal(Object.keys(facts).length,blocks.length)
 assert.equal(Object.values(detail.extra).reduce((n,f)=>n+(f.entrances?.length||0),0),1242)
 assert.throws(()=>cityData(data,features,null,shops,{...detail,timestamp:0}),/Mismatched/)
})

test('Vladigerov 51 has a clear overview and keeps each real storefront at its own door',()=>{
 const {visit,block}=city.data.corner,find=makeIndex(city)
 assert.equal(city.data.facts[block].style,'vladigerov-51')
 assert.equal(city.data.facts[block].levels,10)
 assert.ok(!features.facts[block]?.style)
 const [,surfaces]=architecture(city.data)
 for(const name of ['vladigerov-51','filipovsko-40']){
  assert.equal(Object.values(surfaces).filter(f=>f.style===name).length,1)
 }
 assert.ok(find('Панчо Владигеров 51').some(p=>p.shop===visit))
 const office=find('Еконт Щастие')[0].shop
 assert.equal(office.id,'n11964287569')
 assert.equal(office.block,block)
 assert.deepEqual(office.door,detail.businesses.find(s=>s.id===office.id).door)
 const row=city.data.businesses.filter(s=>s.block===block&&s.front)
 assert.equal(row.filter(s=>!s.generic).length,3)
 assert.equal(row.filter(s=>s.generic).length,2)
 assert.equal(new Set(row.map(s=>s.door.join())).size,row.length)
 const road=city.street(visit.x,visit.z)
 assert.ok(road.d>road.w/2+.9&&!city.blocks(visit.x,visit.z,1)&&!city.obstacle(visit.x,visit.z,.8))
 const g=new Game(city)
 g.visit(visit)
 assert.ok(dist(g.player,visit)<.1&&dist(g.player,office)>25)
 g.visit(office)
 assert.ok(dist(g.player,office)<.1)
})

test('Louis Pasteur school has four wings, accessible gates and a mapped sports yard',()=>{
 const yard=city.data.pasteur
 const find=makeIndex(city)
 assert.equal(find('40. СУ')[0].shop.id,yard.visit.id)
 assert.ok(find('Луи Пастьор').some(p=>p.shop?.id===yard.visit.id))
 assert.equal(Object.values(city.data.facts).filter(f=>f.campus===40).length,4)
 assert.equal(yard.courts.length,9)
 assert.equal(yard.gates.length,6)
 for(const gate of yard.gates){
  for(let i=-1;i<=1;i+=.25){
   const q=walk(gate,gate.yaw,i)
   assert.ok(!city.blocks(q.x,q.z,.42)&&!city.obstacle(q.x,q.z,.42),JSON.stringify(gate))
  }
 }
})

test('the two apartment buildings opposite the metro retain their individual profiles',()=>{
 const {facts,yoanna}=city.data
 assert.ok(yoanna)
 assert.equal(facts[6198].levels,7)
 assert.equal(facts[3090].levels,14)
})

test('school fence matches the map, with three usable entrances and a clear surface above the bunker',()=>{
 const school=city.data.school
 assert.equal(school.gates.length,3)
 assert.equal(school.gates.filter(g=>g.main).length,1)
 assert.equal(school.segments.length,13)
 assert.equal(school.visit.id,'school-56')
 assert.equal(city.data.facts[2623].underground,true)
 assert.equal(features.facts[2623].underground,undefined)
 const [,facts]=architecture(city.data)
 assert.ok(!Object.values(facts).some(f=>f.footprint===2623))
 assert.equal(Object.values(facts).filter(f=>f.campus===56&&f.kind==='school').length,3)
 const [x,z]=school.pt(104.5,85.5)
 assert.ok(!city.blocks(x,z,1)&&!city.obstacle(x,z,.5))
 const g=new Game(city)
 g.visit(school.visit)
 const main=school.gates.find(g=>g.main)
 for(let i=0;i<110;i++)g.step(1/60,forward,school.visit.heading)
 const depth=(g.person.x-main.x)*Math.sin(main.yaw)+(g.person.z-main.z)*Math.cos(main.yaw)
 assert.ok(depth>3)
 for(const gate of school.gates){
  for(let i=-1.5;i<=5;i+=.25){
   const q=walk(gate,gate.yaw,i)
   assert.ok(!city.blocks(q.x,q.z,.6)&&!city.obstacle(q.x,q.z,.6))
  }
  const outside=walk(gate,gate.yaw,-1.5)
  g.visit({...outside,door:[gate.x,gate.z]})
  for(let i=0;i<80;i++)g.step(1/60,forward,gate.yaw)
  assert.ok(dist(g.person,walk(gate,gate.yaw,5))<3)
  g.visit({...walk(gate,gate.yaw,4),door:[gate.x,gate.z]})
  for(let i=0;i<70;i++)g.step(1/60,forward,gate.yaw+Math.PI)
  assert.ok(dist(g.person,outside)<2)
 }
 for(const [a,b,c,d] of school.segments){
  for(let i=0;i<=30;i++){
   const hit=city.obstacle(a+(c-a)*i/30,b+(d-b)*i/30,.05,true)
   assert.equal(hit?.kind,'wall')
  }
 }
})

test('school steps are confined to the front entrance and join the yard smoothly',()=>{
 const {porch:p,stairHeight}=city.data.school
 const at=(d,u=0)=>stairHeight(walk(p,p.yaw,d,u))
 assert.equal(at(.5),p.steps*p.rise)
 assert.equal(at(.5,p.halfWidth+.2),0)
 assert.equal(at(3),0)
 for(let i=1;i<=29;i++){
  const delta=at(i/10)-at((i+1)/10)
  assert.ok(delta>=0&&delta<.05)
 }
})

test('street visits, shared entrances and pins use distinct sourced records',()=>{
 const all=[...shops,...city.data.businesses]
 assert.equal(all.filter(s=>!s.generic&&!s.shelters).length,671)
 const market=all.find(s=>s.id==='market-4')
 assert.equal(market.shelters.length,6)
 assert.match(market.source,/pazari-zapad.bg\/images\/shema_liulin_4.pdf/)
 assert.equal(all.filter(s=>s.directory).length,3)
 assert.equal(new Set(all.map(s=>s.id)).size,all.length)
 assert.ok(detail.local.length>=230&&detail.local.filter(s=>s.front).length>=210)
 for(const s of all.filter(s=>s.generic)){
  assert.match(s.source,/^https:\/\/www\.openstreetmap\.org\/(node|way)\/\d+$/)
  assert.ok(s.mapped.length===2&&s.name!==s.brand&&s.en.startsWith(s.brand))
  assert.ok(s.front||s.pinOnly)
  assert.ok(!['vacant','closed','construction'].includes(s.category))
 }
 assert.equal(detail.businesses.filter(s=>s.front).length,442)
 assert.equal(detail.businesses.filter(s=>s.pinOnly).length,60)
 assert.equal(city.data.canopies.size,17)
 const tenants=all.filter(s=>s.category==='tenant')
 const mall=all.find(s=>s.brand==='West Mall')
 assert.equal(tenants.length,79)
 for(const s of tenants){
  assert.ok(s.indoor&&!s.front&&s.block===mall.block)
  assert.deepEqual(s.door,mall.door)
  assert.match(s.bg,/Етаж -?\d/)
  assert.match(s.source,/^https:\/\/www\.westmall\.bg\//)
 }
 for(const s of all){
  assert.ok(s.en&&s.bg&&s.source.startsWith('https://'),s.id)
  const p=approach(s,shops)
  assert.ok(city.inside(p,1)&&!city.blocks(p.x,p.z,.46),s.id)
  if(p!==s){
   const road=city.street(p.x,p.z)
   assert.ok(road.d>road.w/2+.5&&!city.obstacle(p.x,p.z,.46),s.id)
  }
  if(!s.front)continue
  const [nx,nz]=s.outside,[x,z]=s.door
  assert.ok(Math.abs(Math.hypot(nx,nz)-1)<1e-4,s.id)
  assert.ok((s.x-x)*nx+(s.z-z)*nz>0,s.id)
  assert.ok(s.width>0&&city.blocks(x-nx*.15,z-nz*.15),s.id)
 }
})

test('walking tour faces the selected shop and cancels previous navigation',()=>{
 const g=new Game(city)
 g.interact()
 g.step(.016,idle,0)
 g.nav=shops[1]
 for(const s of shops){
  g.visit(s)
  assert.ok(!g.ride&&!g.target&&dist(g.player,s)<.02)
  const face=Math.atan2(s.door[0]-s.x,s.door[1]-s.z)
  assert.ok(Math.abs(g.player.yaw-face)<.01)
 }
 g.step(.016,idle,0)
 g.travel('home')
 assert.equal(g.target,null)
 assert.ok(dist(g.person,spawn)<.01)
})

// Deterministic straight stretch, away from other traffic.
function testLane(rails=[]){
 const local=world({...data,blocks:[],roads:[[9,0,0,0,-80,0,80]],rails})
 const game=new Game(local)
 game.traffic=[];game.cars=[game.van]
 Object.assign(game.tram,{x:125,z:125})
 Object.assign(game.van,{x:0,z:-8,yaw:0})
 game.enter(game.van);game.van.speed=16
 return game
}
test('permanent obstacles stop a van and leave damage localized to the vehicle',()=>{
 for(const kind of ['tree','metal','wall']){
  const g=testLane(),v=g.van
  const w=kind==='tree'?0:5
  g.city.addBarrier(-w,0,w,0,.18,kind)
  for(let f=0;f<35;f++)g.step(1/60,idle,0)
  assert.equal(g.hits,1)
  assert.equal(g.shock.kind,kind)
  assert.ok(v.z< -2.45&&v.speed<0)
  assert.ok(v.damage[0].z>2)
  g.restart()
  assert.equal(v.damage,null)
 }
})
test('street furniture resists a nudge, breaks once under a bumper and resets with its collider',()=>{
 for(const surface of ['bench','lamp']){
  const g=testLane(),v=g.van,city=g.city,half=surface==='bench'?.85:0
  const part=city.addBarrier(-half,0,half,0,.19,'metal',surface)
  Object.assign(v,{type:'car',z:-2.48,speed:1.75})
  moveCar(g,v,.15)
  assert.ok(!part.broken&&v.speed<.01&&city.obstacle(0,0,.32))
  Object.assign(v,{z:-3.1,speed:21})
  moveCar(g,v,.15)
  assert.ok(part.broken&&v.z>-.6&&v.speed>17)
  assert.equal(city.obstacle(0,0,.32),null)
  assert.equal(city.damage.events.length,1)
  const body=new Object3D(),bits=fragments(city.damage.events[0],true)
  assert.equal(bits.filter(b=>b.solid).length,half?12:2)
  for(const bit of bits)for(const t of [0,.5,1.3,3]){
   pose(bit,t,body)
   assert.ok(body.matrix.elements.every(Number.isFinite))
   if(bit.pole&&bit.head){
    if(!t)assert.ok(body.position.y>7.5)
    if(t===3)assert.ok(body.position.y<.2&&body.position.z>7)
   }
  }
  g.restart()
  assert.equal(city.obstacle(0,0,.32).segment,part)
  assert.ok(!part.broken)
 }
})
test('a curb post yields to a fast car, clears the walking path and resets with the city',()=>{
 const g=testLane(),v=g.van,city=g.city,scene=new Scene()
 v.type='car'
 const post=city.addBarrier(0,0,0,0,.056,'metal','post')
 const fx=wreckage(scene,city.damage,true,false)
 fx.update(v,0)
 const rendered=scene.children.find(m=>m.name==='Street posts')
 assert.equal(rendered.count,1)
 Object.assign(v,{z:-2.3,speed:1.75})
 moveCar(g,v,.15)
 assert.ok(!post.broken&&v.speed<.01&&city.obstacle(0,0,.32))
 Object.assign(v,{z:-3.1,speed:29})
 moveCar(g,v,.1)
 assert.ok(post.broken&&v.z>-.3&&v.speed>27&&v.speed<29)
 assert.equal(city.obstacle(0,0,.32),null)
 assert.equal(city.damage.events.length,1)
 fx.update(v,.2)
 assert.equal(rendered.count,2) // the foot and the airborne shaft
 for(const mesh of scene.children)if(mesh.isInstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
 fx.update({x:170,z:30},11);fx.update(v,12)
 assert.equal(rendered.count,2)
 g.restart()
 fx.update({x:0,z:0},13)
 assert.equal(rendered.count,1)
 assert.equal(city.obstacle(0,0,.32).segment,post)
 assert.ok(!post.broken&&!city.damage.events.length)
})
test('only the struck panel leaves both the rendered run and the obstacle grid',()=>{
 for(const type of ['railing','guard_rail','fence','wall']){
  const g=testLane(),v=g.van,city=g.city,scene=new Scene()
  city.data.fences=[[type,20,0,32.5,0]]
  const render=barriers(scene,city,true)
  const at=x=>city.obstacle(x,0,.05)
  const panel=at(26.25).segment
  assert.equal(panel.surface,type)
  render(26,0)
  const total=()=>scene.children.reduce((sum,m)=>sum+m.count,0)
  const before=total()
  Object.assign(v,{x:26.25,z:-5,speed:19})
  for(let i=0;i<32;i++)moveCar(g,v,1/60)
  render(26,0)
  assert.ok(v.z>2.5&&v.speed>0&&v.speed<19)
  assert.ok(panel.broken&&!at(26.25)&&at(23.75)&&at(28.75))
  assert.equal(total(),before-1)
  assert.equal(city.damage.broken.size,1)
  g.restart();render(26,0)
  assert.equal(total(),before)
  assert.equal(at(26.25).segment,panel)
 }
})
test('harder facade hits enlarge a local cavity but never allow driving inside',()=>{
 const g=testLane(),v=g.van,city=g.city,scene=new Scene()
 city.addBarrier(-9,0,9,0,0,'wall','facade')
 const draw=wreckage(scene,city.damage,false,true)
 const crash=speed=>{
  Object.assign(v,{z:-2.52,speed})
  moveCar(g,v,.08)
  assert.ok(v.z< -2.45&&v.speed<=0)
 }
 crash(2)
 assert.equal(city.damage.scars.length,0)
 crash(6)
 const small=city.damage.scars[0].r
 crash(18)
 assert.equal(city.damage.scars.length,1)
 assert.ok(city.damage.scars[0].r>small&&city.obstacle(0,0,.32))
 draw.update(v,0)
 const patch=scene.getObjectByName('Broken plaster and masonry')
 assert.ok(patch.visible&&patch.geometry.attributes.position.array.every(Number.isFinite))
 assert.ok(!scene.getObjectByName('Impact dust').visible)
 g.restart();draw.update({x:0,z:0},0)
 assert.ok(!patch.visible&&!city.damage.scars.length)
})
test('glancing car contact transfers momentum and spin to the other car',()=>{
 const g=testLane()
 const other={type:'car',x:1.04,z:0,speed:0,yaw:0}
 g.cars.push(other)
 for(let f=0;f<31;f++)g.step(1/60,idle,0)
 assert.equal(g.shock.kind,'vehicle')
 assert.ok(other.z>.5&&other.x>1.1&&Math.abs(other.spin)>.1)
 assert.ok(other.damage&&g.van.damage&&g.van.speed<14)
})
test('embedded rails jolt each axle without blocking a crossing',()=>{
 const g=testLane([[[-25,0],[25,0]]])
 const sounds=[]
 g.sound=key=>sounds.push(key)
 for(let f=0;f<60;f++)g.step(1/60,idle,0)
 assert.ok(g.van.z>3&&sounds.includes('rail'))
 assert.equal(g.hits,0)
})
test('a pedestrian impact slows the vehicle and records the collision',()=>{
 const g=testLane()
 g.pedestrianContact(16)
 assert.ok(g.van.speed>0&&g.van.speed<16)
 assert.equal(g.shock.kind,'person')
 assert.equal(g.hits,1)
})

test('steal a waiting traffic car, drive, exit and re-enter the same physical vehicle',()=>{
 const events=[],sounds=[]
 const g=new Game(city,key=>events.push(key),key=>sounds.push(key))
 assert.equal(g.action.key,'van')
 const yaw=g.player.yaw
 for(let i=0;i<90;i++)g.step(1/60,{go:-1,steer:0},yaw)
 assert.equal(g.action.key,'steal')
 const car=g.action.item,origin={...car},count=g.cars.length+g.traffic.length
 assert.ok(g.traffic.includes(car))
 g.nav=shops[1]
 g.interact()
 assert.equal(g.carAction?.car,car)
 for(let i=0;i<360&&!g.ride;i++)g.step(1/60,idle,yaw)
 assert.equal(g.player,car)
 assert.equal(g.target,shops[1])
 assert.equal(car.speed,0)
 assert.ok(car.taken&&g.cars.includes(car)&&!g.traffic.includes(car))
 assert.ok(events.includes('driverChase')&&!sounds.includes('horn'))
 assert.ok(dist(car,g.driverExit)>1.4&&!city.obstacle(g.driverExit.x,g.driverExit.z,.36))
 g.drive(1/60,{go:-1,steer:0})
 for(let i=0;i<65;i++)g.step(1/60,{go:-1,steer:0},car.yaw)
 assert.ok(dist(car,origin)>4)
 g.interact()
 assert.equal(g.player,car)
 assert.equal(events.at(-1),'brake')
 for(let i=0;i<45;i++)g.step(1/60,{...idle,brake:true},car.yaw)
 g.interact()
 assert.equal(g.carAction.kind,'exit')
 for(let i=0;i<90&&g.ride;i++)g.step(1/60,idle,car.yaw)
 assert.equal(g.ride,null)
 assert.equal(g.action.key,'car')
 assert.equal(g.action.item,car)
 const parked={...car}
 for(let i=0;i<360;i++)g.step(1/60,idle,g.player.yaw)
 assert.ok(dist(car,parked)<.01)
 g.interact()
 assert.equal(g.carAction.kind,'enter')
 for(let i=0;i<180&&!g.ride;i++)g.step(1/60,idle,car.yaw)
 assert.equal(g.player,car)
 assert.equal(events.filter(k=>k==='driverChase').length,1)
 g.restart()
 assert.equal(g.taken.size,0)
 assert.equal(g.driverExit,null)
 assert.equal(g.ride,null)
 assert.ok(!car.taken&&g.traffic.includes(car)&&!g.cars.includes(car))
 assert.equal(new Set([...g.cars,...g.traffic]).size,count)
})

test('fast and obstructed cars are out of reach, a stolen car rejoins traffic off-screen',()=>{
 const g=new Game(city)
 const car=g.traffic[0],count=g.traffic.length
 Object.assign(g.person,walk(car,car.yaw,0,1.9))
 car.speed=9
 assert.notEqual(g.action?.key,'steal')
 g.enter(car)
 assert.equal(g.ride,null)
 car.speed=0
 assert.equal(g.nearbyCar,car)
 const obstacle=city.obstacle
 g.city={...city,obstacle:(x,z,r)=>dist({x,z},car)<1.3?{kind:'metal'}:obstacle(x,z,r)}
 assert.notEqual(g.action?.key,'steal')
 g.city=city
 assert.equal(g.action.key,'steal')
 g.interact()
 for(let i=0;i<300&&!g.ride;i++)g.step(1/60,idle,car.yaw)
 assert.equal(g.ride,car)
 g.visit(shops.find(s=>dist(s,car)>400))
 g.step(1/60,idle,0)
 assert.equal(g.traffic.length,count)
 assert.ok(g.traffic.includes(car)&&!g.cars.includes(car))
 assert.ok(!car.taken&&!g.taken.has(car))
 assert.ok(!car.claimed&&!car.brokenWindow)
})

test('the previous driver appears at the door, reacts, then walks to the pavement',()=>{
 const g=new Game(city),scene=new Scene(),crowd=createCrowd(scene,city,true)
 const car=g.traffic[0]
 Object.assign(g.person,walk(car,car.yaw,0,1.9))
 g.interact()
 for(let i=0;i<300&&!g.ride;i++)g.step(1/60,idle,car.yaw)
 const frame=t=>crowd(1/30,t,g.player,g.traffic,g.driverExit)
 const n=scene.children.length
 frame(0)
 assert.equal(scene.children.length,n+1)
 const driver=scene.children.at(-1)
 assert.ok(driver.visible)
 assert.ok(dist(driver.position,g.driverExit)<.2)
 for(let i=1;i<200;i++)frame(i/30)
 assert.ok(dist(driver.position,g.driverExit)>1)
 assert.equal(scene.children.length,n+1)
 assert.ok(!city.obstacle(driver.position.x,driver.position.z,.35))
 g.restart()
 frame(7)
 assert.ok(!driver.visible)
})

test('a blocked vehicle door uses the opposite side or keeps the player inside',()=>{
 const g=testLane(),events=[]
 g.van.speed=0
 g.notify=k=>events.push(k)
 g.city.addBarrier(-1.5,-11,-1.5,-5,.1,'metal')
 g.leave()
 assert.ok(!g.ride&&g.player.x>1)
 g.enter(g.van)
 g.city.addBarrier(1.5,-11,1.5,-5,.1,'metal')
 g.leave()
 assert.equal(g.ride,g.van)
 assert.equal(events.at(-1),'blockedExit')
})

test('teleport parks the occupied vehicle, clears a route and lands on foot off the road and track',()=>{
 const g=new Game(city)
 g.travel('tram')
 g.tram.speed=8
 g.nav={x:22,z:3}
 const before={...g.tram}
 assert.equal(g.teleport({x:Infinity,z:9},0),false)
 assert.equal(g.player,g.tram)
 assert.equal(g.tram.speed,8)
 assert.equal(g.teleport(before,0),true)
 assert.equal(g.player,g.person)
 assert.equal(g.tram.speed,0)
 assert.equal(g.nav,null)
 assert.equal(g.person.speed,0)
 assert.ok(dist(g.person,g.tram)>=7)
 const [west,north,east,south]=city.data.bounds
 for(let x=west+23;x<east;x+=161)for(let z=north+44;z<south;z+=201){
  assert.ok(g.teleport({x,z},.5),[x,z])
  const p=g.person,rd=city.street(p.x,p.z)
  assert.ok(dist({x,z},p)<=120.001&&city.inside(p,2))
  assert.ok(!city.blocks(p.x,p.z,.6)&&!city.obstacle(p.x,p.z,.55))
  assert.ok(city.track.closest(p.x,p.z).d>=2&&rd.d>rd.w/2)
  assert.ok(g.cars.every(c=>dist(c,p)>=3))
 }
})


test('A fast car cannot tunnel through a rail during a long browser frame',()=>{
 const g=testLane(),v=g.van
 g.city.addBarrier(-10,0,10,0,.03,'metal')
 Object.assign(v,{z:-3.1,speed:32})
 moveCar(g,v,.1)
 assert.ok(v.z< -2.46)
 assert.ok(v.speed<=0)
 assert.equal(g.shock.kind,'metal')
})

test('Steering builds up, recentres, reverses direction and gives the rear tyres slip on the handbrake',()=>{
 const g=testLane(),v=g.van
 v.speed=8
 const left={go:1,steer:1}
 g.drive(1/60,left)
 const first=v.steering
 assert.ok(first>0&&first<.3&&v.yaw>0)
 for(let i=0;i<15;i++)g.drive(1/60,left)
 assert.ok(v.steering>first&&v.wheelAngle>0)
 const fast=v.speed
 g.drive(1/60,{...left,brake:true})
 assert.ok(v.speed<fast&&v.slide<0)
 for(let i=0;i<30;i++)g.drive(1/60,idle)
 assert.ok(Math.abs(v.wheelAngle)<.005)
 v.speed=-3
 const before=v.yaw
 g.drive(1/60,{go:-1,steer:1})
 assert.ok(v.yaw<before)
})

test('A walker can slide along an angled parked car but cannot walk through it or enter through a wall',()=>{
 const g=testLane(),v=g.van
 g.ride=null
 v.yaw=Math.PI/4;v.speed=0
 const p=g.person
 Object.assign(p,walk(v,v.yaw,0,2.1),{yaw:v.yaw+Math.PI/2})
 g.resetWalk()
 for(let i=0;i<45;i++)g.foot(1/60,forward,v.yaw+Math.PI/2)
 const offset=()=>Math.abs((p.x-v.x)*Math.cos(v.yaw)-(p.z-v.z)*Math.sin(v.yaw))
 assert.ok(offset()>1.24&&offset()<1.38)
 const before={...p}
 for(let i=0;i<10;i++)g.foot(1/60,forward,v.yaw+.4)
 assert.ok(offset()>1.24&&dist(before,p)>.14)
 const a=walk(v,v.yaw,-3,.62),b=walk(v,v.yaw,3,.62)
 g.city.addBarrier(a.x,a.z,b.x,b.z,.06,'wall')
 assert.notEqual(g.action?.item,v)
})

test('backup uses free pavement or courtyard space and reuses a bounded pool',()=>{
 const g=new Game(city),scene=new Scene(),f=g.encounter
 const crowd=createCrowd(scene,city,true,f)
 const base=scene.children.length
 const onDuty=()=>f.actors.filter(a=>a.reserve&&a.model.visible)
 let t=0
 // Last two samples have few or no nearby mapped pavement segments.
 for(const site of [{x:247.46,z:-23.76},{x:1037.2,z:-1308.3},{x:721.8,z:-371.9}]){
  Object.assign(g.person,site)
  crowd(1/60,++t,g.person,g.traffic)
  assert.equal(onDuty().length,0)
  f.dispatch(g.person,2)
  assert.equal(onDuty().length,2)
  const pair=onDuty().map(a=>[a.x,a.z])
  f.dispatch(g.person,3)
  assert.equal(onDuty().length,3)
  assert.deepEqual(onDuty().slice(0,2).map(a=>[a.x,a.z]),pair)
  for(const cop of onDuty()){
   assert.ok(dist(g.person,cop)>=16&&dist(g.person,cop)<=52)
   assert.ok(!city.obstacle(cop.x,cop.z,.32)&&!city.blocks(cop.x,cop.z))
   assert.ok(onDuty().every(a=>a===cop||dist(a,cop)>=8))
  }
  assert.equal(scene.children.length,base+3)
 }
})
test('a vehicle sweeping across an officer calls backup once and the fallen officer stays down',()=>{
 const g=new Game(city),scene=new Scene(),f=g.encounter
 const crowd=createCrowd(scene,city,true,f)
 Object.assign(g.person,{x:247.46,z:-23.76})
 const dt=1/60
 crowd(dt,0,g.person,g.traffic)
 const officer=f.actors.find(a=>a.officer&&a.model.visible)
 assert.ok(officer)
 const yaw=city.street(officer.x,officer.z).yaw
 const car=g.van
 g.enter(car)
 Object.assign(car,walk(officer,yaw,-2.79),{speed:24,yaw})
 crowd(dt,dt,car,g.traffic)
 Object.assign(car,walk(car,yaw,.4))
 assert.ok(crowd(dt,2*dt,car,g.traffic)>20)
 assert.equal(f.stars,4)
 assert.ok(officer.dead&&officer.hit&&!officer.fight)
 assert.ok(f.actors.some(a=>a.reserve&&a.fight))
 car.speed=0
 for(let i=3;i<210;i++)crowd(dt,i*dt,car,g.traffic)
 assert.ok(officer.dead&&!officer.hit&&!officer.health)
 assert.equal(f.stars,4)
 officer.model.updateMatrixWorld(true)
 officer.model.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 g.restart()
 assert.equal(f.stars,0)
 assert.ok(!officer.dead&&officer.health===100)
})
test('a fallen resident stays prone near the player and the rig is reusable in another district',()=>{
 const g=new Game(city),scene=new Scene(),f=g.encounter
 const crowd=createCrowd(scene,city,true,f)
 Object.assign(g.person,{x:247.46,z:-23.76})
 const frame=t=>crowd(1/30,t,g.person,g.traffic)
 frame(0)
 const a=f.actors.find(a=>!a.officer&&a.model.visible)
 assert.ok(a)
 const here={x:a.x,z:a.z}
 for(let i=0;i<4;i++)f.strike(a)
 f.reset()
 for(let i=1;i<=180;i++)frame(i/30)
 assert.ok(a.model.visible&&a.dead&&a.health===0&&!a.fight)
 assert.equal(dist(a,here),0)
 const pelvis=a.model.children.find(child=>child.isBone)
 assert.ok(pelvis.position.y<.45)
 a.model.updateMatrixWorld(true)
 a.model.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
 Object.assign(g.person,{x:1037.2,z:-1308.3})
 frame(7)
 assert.ok(!a.dead&&a.health===100)
 if(a.model.visible)assert.ok(pelvis.position.y>.65)
})

test('the motorist comes out of the seat, pursues, can recover a stopped car and trades blows on foot',()=>{
 for(const escape of [true,false]){
  const g=new Game(city),scene=new Scene(),f=g.encounter
  const crowd=createCrowd(scene,city,true,f)
  const v=g.traffic[0],events=[]
  g.notify=s=>events.push(s)
  Object.assign(g.person,walk(v,v.yaw,0,1.9))
  const step=(seconds,key=idle)=>{
   for(let i=0;i<Math.round(seconds*60);i++){
    g.step(1/60,key,v.yaw)
    crowd(1/60,g.time,g.player,g.traffic,g.driverExit)
    // Keep the experiment about this civilian independent of police patrols.
    for(const a of f.actors)if(a.officer)a.model.visible=false
   }
  }
  g.takeCar()
  const b=g.carAction
  step(1.36)
  const driver=f.actors.find(a=>a.fight?.driver===v)
  assert.ok(driver&&driver.fight.extraction===b&&dist(driver,v)<.7)
  step(.61)
  assert.ok(b.drag>.18&&b.drag<.91&&b.tug>.6&&b.door===1&&b.slide===0)
  step(.67)
  assert.ok(!driver.fight.extraction&&dist(driver,b.exit)<.05)
  step(1.32)
  assert.ok(g.ride===v&&driver.fight&&f.health===100)
  if(escape){
   const before={x:driver.x,z:driver.z}
   step(1.05,{go:-1,steer:0})
   assert.ok(dist(before,driver)>.25&&g.ride===v)
   // Leaving the neighbourhood ends the chase.
   v.x+=35
   step(.05)
   assert.ok(!driver.fight&&g.ride===v&&f.health===100)
  }else{
   step(3.1)
   assert.ok(g.ride===v&&g.carAction?.kind==='exit'&&events.includes('driverPull'))
   assert.equal(f.health,100)
   for(let i=0;i<165&&f.health===100;i++)step(1/60)
   assert.ok(!g.ride&&f.health===88&&driver.fight)
   g.person.yaw=Math.atan2(driver.x-g.person.x,driver.z-g.person.z)
   for(let i=0;i<45&&f.locked;i++)step(1/60)
   assert.ok(f.punch())
   step(.23)
   assert.ok(driver.health<100)
  }
  g.restart()
  assert.ok(!driver.fight&&!g.carAction&&!g.driverExit)
 }
})

test('the installed school fences on both campuses can be crossed from either side with a safe landing',()=>{
 const g=new Game(city)
 for(const fence of [city.data.school,city.data.pasteur]){
  for(const dir of [-1,1]){
   let jumped=0
   for(const [a,b,c,d] of fence.segments){
    const yaw=Math.atan2(c-a,d-b)+dir*Math.PI/2
    const at={x:(a+c)/2,z:(b+d)/2}
    g.resetWalk()
    Object.assign(g.person,walk(at,yaw,-.9),{yaw})
    g.jumped=g.vy=0
    g.jump()
    if(!g.vault)continue
    for(let i=0;i<80;i++)g.step(1/60,idle,yaw)
    const p=g.person
    assert.ok(dist(p,walk(at,yaw,.94))<.08&&!g.jumped&&!g.vault)
    assert.ok(!city.obstacle(p.x,p.z,.32))
    jumped++
   }
   assert.ok(jumped>=10)
  }
 }
})

test('shops attract pedestrians on both budgets, with a bounded, moving local population',()=>{
 for(const low of [true,false]){
  const game=new Game(city),scene=new Scene(),f=game.encounter
  game.visit(city.data.businesses.find(s=>s.id==='n7252242817'))
  const crowd=createCrowd(scene,city,low,f)
  const frame=i=>crowd(1/30,i/30,game.person,game.traffic)
  frame(0)
  const residents=f.actors.filter(a=>!a.officer&&a.model.visible)
  assert.ok(residents.length>=(low?20:37)&&residents.length<=(low?24:44))
  const positions=residents.map(({x,z})=>({x,z}))
  for(let i=1;i<=88;i++)frame(i)
  assert.ok(residents.filter((a,i)=>dist(a,positions[i])>1).length>residents.length*.4)
  assert.ok(residents.filter(a=>a.shopping&&city.data.businesses.some(s=>
   s.front&&Math.hypot(s.door[0]-a.x,s.door[1]-a.z)<9)).length>=2)
  assert.ok(residents.every(a=>a.model.visible&&Number.isFinite(a.x+a.z)))
 }
})
test('continuous metal protection on Vladigerov keeps crossing points and centre lines open',()=>{
 const local=world(city.data),add=local.addBarrier,runs=[]
 local.addBarrier=(...args)=>{
  const segment=add(...args)
  if(segment.surface==='guard_rail')runs.push(segment)
  return segment
 }
 barriers(new Scene(),local,true)
 let length=0
 for(const {a,b,c,d} of runs){
  const x=(a+c)*.5,z=(b+d)*.5,road=local.street(x,z)
  if(road.name!=='бул. Панчо Владигеров')continue
  length+=Math.hypot(a-c,b-d)
  assert.ok(road.d>3.1)
  assert.equal(local.obstacle(x,z,.15).kind,'metal')
  assert.ok(city.data.crossings.every(([u,v])=>(x-u)**2+(z-v)**2>4.65**2))
 }
 assert.ok(length>2400&&length<3400)
})
