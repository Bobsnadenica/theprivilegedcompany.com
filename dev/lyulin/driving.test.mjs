import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {Game} from './game.js'
import {variant,variants} from './fleet.js'
import {Pedals} from './pedals.js'
import {world,walk,dist,turn,line as track} from './world.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit} from './transit.js'
import {connect,position,servicesStep} from './service.js'
import {separation,yieldToService} from './transit-traffic.js'
import {laneVisits} from './metro-parking.js'
import {parked,curbRows,slivnitsaParking,CarIndex} from './parking.js'
import {barriers} from './barriers.js'
import {createCrowd} from './crowd.js'
import {stationCars} from './yoanna.js'
import {advanceCarAction} from './car-actions.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const data=read('district'),idle={go:0,steer:0},forward={go:1,steer:0}
function road(){
 const city=world({...data,blocks:[],trees:[],roads:[[9,0,0,0,-80,0,80]],rails:[]})
 const g=new Game(city)
 g.traffic=[];g.cars=[]
 city.track=track([[0,-90],[0,90]])
 Object.assign(g.tram,{x:115,z:125})
 Object.assign(g.person,{x:30,z:30,yaw:0})
 g.park([{x:0,z:0,yaw:0}])
 return g
}

test('a car brakes and turns around a dead end in three arcs at different frame rates',()=>{
 for(const fps of [20,30,60,120]){
  const g=road(),t=g.cars.pop()
  const edge=g.city.edges.find(e=>e.to.z===80)
  Object.assign(t,walk(edge.from,edge.yaw,0,1.55),{yaw:edge.yaw,edge,speed:9,limit:9,offset:0})
  g.traffic=[t]
  g.relocate=()=>assert.fail('visible car was recycled')
  let back=false,returned=false
  for(let f=0;f<fps*23;f++){
   const before={...t}
   g.flow(1/fps)
   assert.ok(dist(before,t)<(9.1/fps)&&Math.abs(turn(before.yaw,t.yaw))<1.6/fps)
   assert.ok(Math.abs(t.x)<3&&t.z<79)
   if(t.speed<0)back=true
   if(t.edge!==edge&&t.z<68){returned=true;break}
  }
  assert.ok(back&&returned&&t.x>1.5)
 }
})

test('a blocked or one-way street leaves the car in sight, then a clear two-way lane lets it reverse',()=>{
 for(const one of [0,1]){
  const g=road(),t=g.cars.pop(),edge=g.city.edges.find(e=>e.to.z===80)
  edge.one=one
  Object.assign(t,walk(edge.from,edge.yaw,0,1.55),{yaw:edge.yaw,edge,speed:8,limit:8,offset:0})
  g.traffic=[t]
  const clear=g.space.bind(g)
  g.space=()=>false
  g.relocate=()=>assert.fail('recycled while in view')
  for(let f=0;f<400;f++)g.flow(.05)
  assert.ok(t.z>73&&t.z<79&&t.speed===0&&t.braking)
  g.space=clear
  for(let f=0;f<350;f++)g.flow(.05)
  assert.ok(one?t.speed===0&&t.edge===edge:t.edge!==edge)
 }
})

test('a short reverse tap survives a missed frame and cancels on brake, pause or a new direction',()=>{
 const g=road(),pedals=new Pedals()
 g.enter(g.cars[0])
 const tap=cancel=>{pedals.press(1,'KeyS',g);pedals.release(1,cancel)}
 tap(true);assert.equal(pedals.read(g),0)
 tap();assert.equal(pedals.read(g,true),0)
 tap();pedals.clear();assert.equal(pedals.read(g),0)
 tap()
 for(let i=0;i<90;i++)g.step(1/60,{go:pedals.read(g),steer:0},0)
 assert.ok(g.ride.z<-.5&&g.ride.z> -1.6&&!g.ride.speed)
 pedals.press(4,'KeyW',g)
 pedals.press('ArrowDown','ArrowDown',g)
 assert.equal(pedals.read(g),-1)
 pedals.release('ArrowDown')
 assert.equal(pedals.read(g),1)
 pedals.release(4)
 pedals.press(1,'KeyS',g);pedals.press(2,'KeyW',g)
 assert.equal(pedals.read(g),1)
 pedals.release(1);pedals.release(2)
 assert.equal(pedals.read(g),0)
})

test('one continuous command crosses zero without stalling, even when wet or damaged',()=>{
 for(const wet of [true,false])for(const fps of [30,60,120]){
  const g=road(),v=g.cars[0]
  g.enter(v);g.rainy=wet;v.wear=.62;v.speed=9
  for(let i=0;i<fps*1.6;i++)g.drive(1/fps,{go:-1,steer:0})
  assert.ok(v.speed< -3&&v.speed>=-8&&v.z<2)
  for(let i=0;i<fps;i++)g.drive(1/fps,{...forward,brake:true})
  assert.equal(v.speed,0)
  v.speed=.035
  g.drive(1/fps,{go:-1,steer:1})
  assert.ok(v.speed<0)
 }
})

test('tight turns at parking speed, wider at speed and reduced grip in the rain',()=>{
 const run=(speed,rainy)=>{
  const g=road(),v=g.cars[0]
  g.enter(v);v.speed=speed;g.rainy=rainy
  for(let i=0;i<12;i++)g.drive(1/60,{go:0,steer:1})
  return v
 }
 const slow=run(4,false),fast=run(22,false),wet=run(22,true)
 assert.ok(slow.wheelAngle>fast.wheelAngle*4)
 assert.ok(fast.yaw>wet.yaw&&Math.abs(wet.slide)>Math.abs(fast.slide))
 assert.ok(Math.abs(fast.curvature*fast.speed**2)<14)
})

test('a walker can land, walk and jump again on each car body, then step off or teleport',()=>{
 const samples=new Map()
 for(let n=1;n<=22;n++)samples.set(variant(n),n)
 assert.equal(samples.size,variants.length)
 for(const batch of samples.values()){
  const g=road(),v=g.cars[0],p=g.person
  v.batch=batch;v.yaw=.59
  const side=v.yaw+Math.PI/2
  Object.assign(p,walk(v,v.yaw,0,1.42),{yaw:side})
  g.jump()
  for(let j=0;j<90;j++)g.foot(1/60,j<46?forward:idle,side)
  assert.ok(g.support?.car===v&&!g.airborne,'standing on body '+batch)
  assert.ok(g.jumped>1.36&&g.jumped<1.8&&!g.vy)
  assert.ok(!g.stories.active&&!g.stories.liftable&&!g.nearbyCar)
  const height=g.jumped,at={...p}
  v.x+=.21;v.z-=.19
  g.foot(1/60,idle,side)
  assert.ok(Math.abs(p.x-at.x-.21)<.001&&Math.abs(p.z-at.z+.19)<.001)
  g.jump();g.foot(1/60,idle,side)
  assert.ok(g.airborne&&g.jumped>height)
  for(let j=0;j<90;j++)g.foot(1/60,idle,side)
  assert.ok(g.support?.car===v&&Math.abs(g.jumped-height)<.01)
  let bonnet=false,falling=false
  for(let j=0;j<135;j++){
   g.foot(1/60,forward,v.yaw)
   if(g.support&&g.jumped<1.15)bonnet=true
   if(!g.support&&g.vy<0)falling=true
   if(g.vehicleGap(v,p)<0)assert.ok(g.jumped>=g.surface(v,p.x,p.z)-.02)
  }
  assert.ok(bonnet&&falling&&!g.jumped&&!g.support&&!g.vy)
  Object.assign(p,{x:v.x,z:v.z,yaw:v.yaw})
  g.jumped=height;g.vy=-1;g.foot(1/60,idle,side)
  assert.equal(g.support?.car,v)
  g.visit({x:12,z:25,door:[12,26]})
  assert.ok(!g.support&&!g.airborne&&!g.jumped)
 }
})

function line(g,mode='А'){
 const route={mode,sample:s=>({x:0,z:s-40}),stops:[{s:0},{s:120}]}
 const bus={type:'bus',route,next:1,speed:11,dwell:0}
 g.city.buses=[bus]
 position(bus,12)
 return bus
}
test('bus and trolley stop for a broadside vehicle and continue only after it moves',()=>{
 for(const mode of ['А','ТБ'])for(const kind of ['parked','moving','player']){
  const g=road(),car=g.cars[0],bus=line(g,mode)
  car.yaw=1.1;car.x=1.6
  if(kind==='player')g.enter(car)
  if(kind==='moving'){g.cars=[];g.traffic=[car]}
  for(let i=0;i<90;i++){
   servicesStep(g,.1)
   assert.ok(separation(bus,car)>.12)
  }
  assert.ok(bus.z< -6&&bus.z> -12&&bus.speed===0)
  car.x=23
  for(let i=0;i<60;i++)servicesStep(g,.1)
  assert.ok(bus.z>8&&bus.speed>4)
 }
})

test('tram and cross traffic cannot advance through each other in either direction',()=>{
 for(const dir of [-1,1]){
  const g=road(),car=g.cars[0]
  g.placeTram(90-15*dir,1)
  g.enter(g.tram);g.tram.speed=dir*19
  for(let i=0;i<50;i++)g.rail(.1,{go:dir})
  assert.ok(g.tram.speed===0&&separation(g.tram,car)>.12)
  car.x=12
  for(let i=0;i<65;i++)g.rail(.05,{go:dir})
  assert.ok(g.tram.z*dir>9)
 }
 const g=road(),bus=line(g),t=g.cars.pop()
 position(bus,40)
 Object.assign(t,{x:-10,z:0,yaw:Math.PI/2,speed:17,limit:17,offset:0,
  edge:{from:{x:-10,z:-1.55},yaw:Math.PI/2,len:100}})
 g.traffic=[t]
 for(let j=0;j<36;j++){g.flow(.05);assert.ok(separation(bus,t)>.12)}
})

test('a queued car can clear the nose of a crossing service without hitting the car behind it',()=>{
 // Traffic at the A2387 crossing on the TB1083 trip, translated to the test road.
 const g=road(),t=g.cars.pop()
 const bus={type:'bus',x:4.159,z:4.264,yaw:2.797,speed:0}
 const rear={type:'car',x:-1.74,z:-3.87,yaw:.927,speed:0}
 Object.assign(t,{x:2.385,z:-1.905,yaw:.9273,idle:3})
 g.traffic=[t,rear]
 const gap=separation(t,bus)
 assert.ok(gap<.15)
 assert.ok(yieldToService(g,t,bus,.05))
 assert.ok(separation(t,bus)>gap&&separation(t,rear)>.12)
})

test('all three metro stations have dense accessible car rows, clear exits and through lanes',()=>{
 const city=world(transitData(cityData(data,read('features'),null,read('shops'),read('streetscape')),read('../public-money/data/mobility')))
 placeTransit(city);connect(city,read('../public-money/data/services'))
 const g=new Game(city)
 barriers(new Scene(),city,false)
 g.park(parked(city,g.cars,460).map((v,i)=>({...v,batch:i%22+1})))
 g.park(stationCars(city,g.cars.concat(g.traffic)))
 g.park(curbRows(city,g.cars.concat(g.traffic)))
 const before=g.cars.length
 g.park(slivnitsaParking(city,g.cars.concat(g.traffic)))
 g.carIndex=new CarIndex(g.cars)
 const extra=g.cars.slice(before)
 assert.ok(extra.filter(c=>dist(c,{x:642,z:-979.5})<100).length>=25)
 assert.ok(g.cars.every(c=>!city.transitLane(c,c.yaw)))
 const station=g.cars.filter(v=>v.station)
 for(const [name,parallel,cross] of [['Люлин',24,54],['Западен парк',63,14],['Сливница',5,24]]){
  const at=station.filter(v=>v.station===name)
  assert.ok(at.filter(v=>!v.across).length>=parallel,name+' parallel')
  assert.ok(at.filter(v=>v.across).length>=cross,name+' across')
  assert.ok(at.every(v=>v.batch&&variant(v.batch)!=='taxi'))
 }
 assert.equal(laneVisits.length,4)
 // Split the cars by the centre line of the boulevard. Each carriageway
 // should have both types of parking, even after excluding doorways.
 for(const north of [true,false]){
  const side=station.filter(c=>c.station==='Люлин'&&(c.z<.716*(c.x-334))===north)
  assert.ok(side.filter(c=>c.across).length>=60)
  assert.ok(side.filter(c=>!c.across).length>=24)
 }
 const local=g.cars.filter(c=>c.parkingStreet==='Годеч')
 assert.ok(local.length>=160)
 for(const view of laneVisits){
  g.visit(view)
  assert.ok(dist(g.person,view)<.1,view.id)
  assert.ok(station.some(v=>dist(v,view)<14))
 }
 for(const [road,{name,sections,offset}] of city.data.metroLanes){
  if(road[0]<6)continue
  for(const {start,yaw,len} of sections.values()){
   for(const shift of offset==null?[-1.55,1.55]:[offset])for(let n=0;n<len;n+=.8){
    const pose={...walk(start,yaw,n,shift),type:'car',yaw}
    assert.ok(g.nearCars(pose).every(v=>separation(pose,v)>.35),name+' through lane')
   }
  }
 }
 for(const v of [...extra,...station,...local]){
  assert.ok(city.data.stairways.every(([x,z])=>dist(v,{x,z})>(v.station?3.59:10)))
  assert.ok(!g.nearCars(v).some(b=>b!==v&&separation(v,b)<.44))
  const door=g.exitPoint(v)
  assert.ok(door)
  Object.assign(g.person,door)
  assert.equal(g.nearbyCar,v)
  g.takeCar()
  assert.ok(g.carAction)
  advanceCarAction(g,6);assert.equal(g.ride,v)
  g.leave();advanceCarAction(g,2);assert.ok(!g.ride)
 }
})

test('a nearby pedestrian notices the horn once and turns without snapping',()=>{
 const city=world(cityData(data,read('features'),null,read('shops'),read('streetscape')))
 const g=new Game(city),scene=new Scene(),crowd=createCrowd(scene,city,true,g.encounter)
 crowd(1/60,0,g.player,g.traffic)
 const a=g.encounter.actors.find(a=>a.model.visible&&!a.officer&&dist(a,g.player)<10)
 assert.ok(a)
 Object.assign(g.van,walk(a,a.model.rotation.y,5,3))
 g.enter(g.van);g.horn()
 let prev=a.model.rotation.y
 for(let i=1;i<=30;i++){
  crowd(1/60,i/60,g.player,g.traffic)
  assert.ok(Math.abs(turn(prev,a.model.rotation.y))<=.092)
  prev=a.model.rotation.y
 }
 assert.ok(a.notice>.7&&a.heardUntil>2&&a.heardUntil<2.8)
})

test('a standing jump peaks below 60 cm and lasts the same time at different refresh rates',()=>{
 for(const fps of [20,30,60,120]){
  const g=road()
  let high=0,ticks=0
  g.jump()
  while(g.airborne&&ticks<fps){
   g.foot(1/fps,idle,0)
   high=Math.max(high,g.jumped);ticks++
   if(g.airborne)g.jump() // A second press must not reset vertical speed.
  }
  assert.ok(high>.55&&high<.56,high)
  assert.ok(Math.abs(ticks/fps-.591)<1/fps)
  assert.equal(g.jumped,0)
 }
})

test('climbing needs direction and a parked car, and cancels if the car leaves or the player resets',()=>{
 const g=road(),v=g.cars[0],p=g.person,side=Math.PI/2
 const jump=(key,speed=0)=>{
  g.resetWalk()
  Object.assign(p,{x:-1.42,z:0,yaw:side})
  v.speed=speed
  g.jump()
  for(let i=0;i<8;i++)g.foot(1/60,key,side)
 }
 jump(idle)
 assert.ok(!g.climb&&g.jumped<.56)
 jump(forward,6)
 assert.ok(!g.climb&&g.jumped<.56)
 jump(forward)
 assert.equal(g.climb?.car,v)
 v.speed=3
 g.foot(1/60,forward,side)
 assert.equal(g.climb,null)
 jump(forward)
 g.resetWalk()
 assert.ok(!g.jumped&&!g.climb&&!g.support)
})
