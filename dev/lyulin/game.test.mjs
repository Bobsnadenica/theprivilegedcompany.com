import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world,dist,walk,spawn} from './world.js'
import {barriers} from './barriers.js'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {Game} from './game.js'
import {cityData,architecture,approach} from './streetscape.js'
import {makeIndex,satellite,streetView,locationAt} from './places.js'

const data=JSON.parse(readFileSync(new URL('./district.json',import.meta.url)))
const features=JSON.parse(readFileSync(new URL('./features.json',import.meta.url)))
const shops=JSON.parse(readFileSync(new URL('./shops.json',import.meta.url)))
const detail=JSON.parse(readFileSync(new URL('./streetscape.json',import.meta.url)))
const city=world(cityData(data,features,null,shops,detail))
barriers(new Scene(),city,false)
const idle={go:0,steer:0}
const forward={go:1,steer:0,run:true}

test('drive the first delivery straight from spawn, stop, leave and restart',()=>{
 const g=new Game(city)
 assert.equal(g.action.key,'van')
 g.interact()
 assert.equal(g.ride?.type,'van')
 const goal=g.target
 for(let f=0;f<570;f++){
  g.step(1/60,f<452?forward:{...idle,brake:true},g.player.yaw)
  if(f===200){g.interact();assert.equal(g.ride?.type,'van')}
 }
 assert.equal(g.hits,0)
 assert.equal(g.delivered,1)
 assert.ok(dist(g.player,goal)<7)
 g.interact()
 assert.equal(g.ride,null)
 g.restart()
 assert.equal(g.delivered,0)
 assert.equal(g.elapsed,0)
 assert.equal(dist(g.player,spawn),0)
})

test('complete all seven deliveries using the actual route, movement, jumping, braking and traffic',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 assert.equal(g.goals.length,7)
 for(const [index,goal] of g.goals.entries()){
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
  assert.equal(g.delivered,index+1)
 }
 assert.equal(g.done,true)
 assert.equal(g.target,undefined)
 const time=g.elapsed
 g.step(1/30,forward,0)
 assert.equal(g.elapsed,time)
 assert.deepEqual(events,[...Array(6).fill('deliver'),'finish'])
})

test('drive both ways and earn each tram stamp once',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 g.travel('tram')
 assert.equal(g.ride.type,'tram')
 for(let f=0;f<30*500&&g.stamps.size<9;f++){
  const t=g.tram
  const stop=city.stops.filter(s=>!g.stamps.has(s.name)&&(s.s-t.s)*t.dir>=-9).sort((a,b)=>(a.s-b.s)*t.dir)[0]
  const brake=stop&&(stop.s-t.s)*t.dir<t.speed**2/26+4
  g.step(1/30,{...forward,brake},t.yaw)
 }
 assert.equal(g.stamps.size,9)
 assert.ok(events.includes('turn'))
 assert.equal(events.at(-1),'tramDone')
 assert.equal(g.delivered,0)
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

test('map transport uses current position when switching directly from a car',()=>{
 const g=new Game(city)
 const car=g.cars.find(c=>dist(c,city.stops.at(-1))<170)
 assert.ok(car)
 g.enter(car)
 const s=city.track.closest(car.x,car.z).s
 g.travel('tram')
 const nearest=Math.min(...city.stops.map(stop=>Math.abs(stop.s-s)))
 assert.equal(Math.abs(g.player.s-s),nearest)
 g.travel('van')
 assert.equal(g.player.type,'van')
 g.travel('home')
 assert.ok(!g.ride)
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
 assert.equal(city.street(-387.7,425.5).limit,50)
 assert.ok(find('zzzzzz').length===0)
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
 assert.equal(blocks.length,data.blocks.length-169+579-city.data.canopies.size)
 assert.equal(Object.keys(facts).length,blocks.length)
 assert.equal(Object.values(detail.extra).reduce((n,f)=>n+(f.entrances?.length||0),0),1242)
 assert.throws(()=>cityData(data,features,null,shops,{...detail,timestamp:0}),/Mismatched/)
})

test('street visits, shared entrances and pins use distinct sourced records',()=>{
 const all=[...shops,...city.data.businesses]
 assert.equal(new Set(all.map(s=>s.id)).size,665)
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

test('walking tour faces the selected shop, pausing time and deliveries until return',()=>{
 const g=new Game(city)
 g.interact()
 g.step(.016,idle,0)
 const time=g.elapsed
 for(const s of shops){
  g.visit(s)
  assert.ok(!g.ride&&!g.target&&dist(g.player,s)<.02)
  const face=Math.atan2(s.door[0]-s.x,s.door[1]-s.z)
  assert.ok(Math.abs(g.player.yaw-face)<.01)
 }
 Object.assign(g.person,g.goals[0])
 g.step(.016,idle,0)
 assert.equal(g.elapsed,time)
 assert.equal(g.delivered,0)
 g.travel('home')
 assert.equal(g.target,g.goals[0])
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
test('trees, guardrails and walls stop a van and leave damage localized to the vehicle',()=>{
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
test('a pedestrian impact slows the vehicle without rewarding delivery progress',()=>{
 const g=testLane()
 g.pedestrianContact(16)
 assert.ok(g.van.speed>0&&g.van.speed<16)
 assert.equal(g.shock.kind,'person')
 assert.equal(g.hits,1)
 assert.equal(g.delivered,0)
})
