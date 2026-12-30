import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from './game.js'
import {withPark,canSprint,startSprint,gates,segments} from './west-park.js'
import {taxiToggle,taxiStep} from './rides.js'
import {world,walk,dist} from './world.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit} from './transit.js'
import {curbRows,curbPose} from './parking.js'
import {makeIndex} from './places.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const base=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const park=read('west-park')
const city=world(transitData(withPark(base,park),read('../public-money/data/mobility')))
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
