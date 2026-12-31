import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from './game.js'
import {withPark,canSprint,startSprint,gates,segments} from './west-park.js'
import {taxiToggle,taxiStep} from './rides.js'
import {planting} from './woodland.js'
import {toggleBike,nearbyBike} from './bmx.js'
import {bikes} from './bike-model.js'
import {Scene,Group} from '../wreckshift/vendor/three.module.min.js'
import {world,walk,dist,turn} from './world.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit} from './transit.js'
import {curbRows,curbPose} from './parking.js'
import {makeIndex} from './places.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const base=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const park=read('west-park')
const raw=withPark(base,park),layer=read('groves')
raw.park.planting=planting(raw.park,layer)
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
const west=city.data.park
const [entrance,fountains]=west.visits
const from={x:0,z:0}

test('the park preserves district IDs and extends walkable land without opening empty cells',()=>{
 assert.throws(()=>withPark(base,{...park,timestamp:'old'}),/snapshot/)
 assert.throws(()=>withPark(base,{...park,origin:[0,0]}),/snapshot/)
 assert.equal(city.data.blocks[base.blocks.length-1],base.blocks.at(-1))
 assert.equal(city.inside({x:2610,z:2140}),false)
 assert.ok(west.trails.length>400&&west.fountains.length===2)
 const search=makeIndex(city)
 const g=new Game(city)
 assert.equal(west.visits.length,6)
 for(const q of west.visits){
  assert.ok(city.inside(q,2)&&west.contains(q.x,q.z),q.id)
  assert.ok(!west.wet(q.x,q.z)&&!city.blocks(q.x,q.z,.6)&&!city.obstacle(q.x,q.z,.6),q.id)
  assert.ok(west.lane(q.x,q.z).d<.1,q.id)
  assert.ok(search(q.bg.split(' · ')[1]).some(s=>s.shop?.id===q.id),q.id)
  assert.ok(g.teleport(q,0)&&dist(g.person,q)<.1,q.id)
  const path=city.routes(q,from)(from)
  assert.ok(path.length>3,q.id)
  assert.equal(path.at(-1),q)
 }
})

test('pedestrian navigation crosses the gate bridge and does not add vehicle shortcuts',()=>{
 const path=city.routes(fountains,entrance)(entrance)
 const mid={x:1789,z:591.75}
 assert.ok(path.some(p=>dist(p,{x:1797.5,z:599})<.1))
 assert.ok(!west.wet(mid.x,mid.z)&&!city.obstacle(mid.x,mid.z,.32))
 assert.equal(city.onNetwork(mid,9),false)
 assert.ok(city.edges.every(q=>q.w>=6))
 segments(park.shortcut,(x,z,u,v)=>{
  for(let i=0;i<=100;i++){
   const a=x+(u-x)*i/100,b=z+(v-z)*i/100
   assert.ok(west.contains(a,b)&&!west.wet(a,b)&&!city.obstacle(a,b,.33)&&!city.blocks(a,b,.33))
  }
 })
})

test('the park sprint can be completed in order at normal running speed and cancelled',()=>{
 const events=[],g=new Game(city,(...args)=>events.push(args))
 g.visit(entrance)
 assert.ok(canSprint(g))
 startSprint(g)
 for(let i=0;i<gates.length;i++){
  const t=g.nav
  assert.equal(t.index,i)
  for(let step=0;step<600&&g.nav===t;step++){
   const yaw=Math.atan2(t.x-g.person.x,t.z-g.person.z)
   g.step(1/40,{go:1,steer:0,run:true},yaw)
  }
  assert.notEqual(g.nav,t)
 }
 assert.equal(g.nav,null)
 assert.equal(events.at(-1)[0],'finish')
 assert.ok(events.at(-1)[1]>50&&events.at(-1)[1]<70)
 g.visit(entrance)
 startSprint(g)
 g.enter(g.cars[1])
 g.step(.016,{go:0,steer:0},0)
 assert.equal(g.nav,null)
 assert.equal(events.at(-1)[0],'sprintCancel')
})

test('residential parking is clustered, keeps doors and pavement clear and responds to driving',()=>{
 const g=new Game(city)
 const rows=curbRows(city,g.cars.concat(g.traffic))
 assert.ok(rows.length>=4000&&rows.length<=4400)
 let grouped=0
 for(const [i,p] of rows.entries()){
  const near=rows.some(q=>p!==q&&dist(p,q)<8)
  if(near)grouped++
  assert.ok(!rows.slice(i+1).some(q=>dist(p,q)<5.6))
  assert.ok(!city.nearShop(p.x,p.z,5.1)&&city.junctions.every(q=>dist(q,p)>=13))
  assert.ok(city.poles.every(q=>dist(q,p)>=13)&&city.track.closest(p.x,p.z).d>=8)
  const q=walk(p.curb,p.curb.yaw,0,2.06)
  assert.ok(!city.blocks(q.x,q.z,.55)&&!city.obstacle(q.x,q.z,.55))
 }
 assert.ok(grouped>rows.length*.55)
 g.park(rows)
 const v=g.cars.find(q=>q.row)
 const model={position:{y:0},rotation:{x:0,z:0}}
 curbPose(v,model)
 assert.ok(model.rotation.z<0&&model.position.y>0)
 g.visit({...g.exitPoint(v),door:[v.x,v.z]})
 g.interact()
 for(let i=0;i<200&&!g.ride;i++)g.step(1/60,{go:0,steer:0},v.yaw)
 assert.equal(g.ride,v)
 g.step(.045,{go:1,steer:0},v.yaw)
 assert.ok(v.speed>0)
})

test('taxi requires a complete stop at two distinct, connected locations and supports cancellation',()=>{
 const g=new Game(city)
 taxiToggle(g)
 assert.equal(g.nav,null)
 g.enter(g.cars[1])
 taxiToggle(g)
 const start=g.nav
 assert.equal(start.taxi,'pickup')
 assert.ok(city.onNetwork(start,9)&&city.onNetwork(start.drop,9))
 assert.ok(dist(start,start.drop)>220&&start.name!==start.drop.name)
 const drop=start.drop
 for(const q of [start,drop]){
  Object.assign(g.ride,{x:q.x,z:q.z,speed:5})
  const target=g.nav
  taxiStep(g)
  assert.equal(g.nav,target)
  g.ride.speed=0
  taxiStep(g)
  assert.notEqual(g.nav,target)
 }
 assert.equal(g.nav,null)
 assert.equal(g.completed,1)
 taxiToggle(g)
 assert.equal(g.nav.taxi,'pickup')
 taxiToggle(g)
 assert.equal(g.nav,null)
 assert.equal(g.completed,1)
})

test('woodland mask is stable, dense, clear of paths, water and all six viewpoints',()=>{
 assert.equal(planting(west,{...layer,timestamp:'old'}),undefined)
 let trees=0
 west.planting.each(0,0,5000,(x,z)=>{
  trees++
  const lane=west.lane(x,z)
  assert.ok(lane.d>=lane.w/2+1.85)
  assert.ok(!west.wet(x,z)&&!city.blocks(x,z,1.9))
  if(trees%701===0){
   const q=city.obstacle(x,z,.1)
   assert.equal(q.kind,'tree')
   assert.equal(q.d,0)
   assert.equal(west.planting.hit(x,z,.1,s=>s.kind==='tree'),null)
  }
 })
 assert.equal(trees,layer.count)
 assert.ok(trees>park.trees.length*4)
 for(const site of west.visits){
  let count=0
  west.planting.each(site.x,site.z,90,(x,z,i,d2)=>{
   assert.ok(d2>=5.6**2)
   count++
  })
  assert.ok(count>175,site.id)
 }
 assert.ok(west.deckHeight(1789,591.75)>.1)
 const cycleLane=walk({x:1789,z:591.75},Math.atan2(-17,-14.5),0,3.04)
 assert.ok(west.deckHeight(cycleLane.x,cycleLane.z)>.1)
 assert.equal(west.wet(cycleLane.x,cycleLane.z),false)
 assert.equal(west.deckHeight(1775,581),0)
})

test('bikes at each park viewpoint, valid frame geometry, feet and camera stay in the same scene',()=>{
 const g=new Game(city),scene=new Scene(),model=new Group()
 const draw=bikes(scene,g)
 assert.equal(g.stands.length,6)
 for(const q of west.visits){
  g.visit(q)
  assert.ok(nearbyBike(g))
  draw(model)
  assert.ok(scene.children[0].visible)
  assert.ok(toggleBike(g))
  assert.ok(!g.stories.available&&!g.encounter.free&&!g.nearbyCar&&!g.action)
  assert.equal(dist(g.person,q),0)
  assert.equal(nearbyBike(g),undefined)
  draw(model)
  assert.ok(toggleBike(g))
  assert.equal(nearbyBike(g),g.parkedBike)
  assert.equal(g.bike,null)
  assert.ok(toggleBike(g))
 }
 scene.traverse(m=>{
  if(m.geometry){
   assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
   assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite))
  }
 })
 g.visit({x:0,z:0,door:[1,1]})
 assert.equal(g.bike,null)
 assert.equal(toggleBike(g),false)
})

test('all eight checkpoints remain reachable with bike steering, without overwriting the running record',()=>{
 const log=[],g=new Game(city,(...event)=>log.push(event))
 g.visit(entrance)
 toggleBike(g)
 startSprint(g)
 for(let i=0;i<gates.length;i++){
  const t=g.nav
  assert.ok(t.bike&&t.index===i)
  for(let k=0;k<1100&&g.nav===t;k++){
   const p=g.person,delta=turn(p.yaw,Math.atan2(t.x-p.x,t.z-p.z))
   g.step(1/60,{go:1,steer:Math.max(-1,Math.min(1,delta*2))},p.yaw)
  }
  assert.notEqual(g.nav,t,'BMX gate '+(i+1))
 }
 assert.equal(g.nav,null)
 assert.equal(log.at(-1)[0],'bikeFinish')
 assert.ok(log.at(-1)[1]>35&&log.at(-1)[1]<55)
 g.visit(entrance)
 startSprint(g)
 assert.equal(toggleBike(g),false)
 assert.ok(!g.nav.bike)
})

test('jump and wheelie count actual ground distance, dismount brakes and cancels a bike trial',()=>{
 const log=[],g=new Game(city,(...event)=>log.push(event))
 g.visit(entrance)
 toggleBike(g)
 startSprint(g)
 const tick=(n,manual=false)=>{
  for(let step=0;step<n;step++)g.step(1/60,{go:1,steer:0,manual},g.person.yaw)
 }
 tick(70)
 tick(68,true)
 assert.ok(g.bike.manual>3&&g.bike.lift>.9)
 tick(22)
 assert.equal(log.at(-1)[0],'wheelie')
 g.jump()
 tick(10)
 assert.ok(g.airborne)
 const vy=g.vy
 g.jump()
 assert.equal(g.vy,vy)
 tick(42)
 assert.equal(log.at(-1)[0],'bikeJump')
 assert.ok(log.at(-1)[1]>3&&log.at(-1)[1]<8)
 toggleBike(g)
 assert.equal(g.bike.stopping,true)
 tick(65)
 assert.ok(!g.nav&&!g.bike&&g.parkedBike)
 assert.equal(log.at(-1)[0],'sprintCancel')
 assert.ok(toggleBike(g))
 g.restart()
 assert.ok(!g.bike&&!g.parkedBike)
})

test('a tree stops a bike even during a hop',()=>{
 const g=new Game(city)
 g.visit(entrance)
 toggleBike(g)
 const q=walk(g.person,g.person.yaw,6)
 const obstacle=city.addBarrier(q.x,q.z,q.x,q.z,.31,'tree')
 try{
  for(let step=0;step<140;step++){
   if(step===70)g.jump()
   g.step(1/60,{go:1,steer:0},g.person.yaw)
  }
  assert.ok(dist(g.person,entrance)>4&&dist(g.person,entrance)<5)
  assert.equal(g.bike.speed,0)
 }finally{obstacle.broken=true}
})
