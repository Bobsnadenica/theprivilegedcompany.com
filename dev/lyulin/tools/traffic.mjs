// End-to-end traffic simulation. Run separately from the fast unit suite.
// Run every playable GTFS direction with normal car spawning, lights,
// junctions, parking and requests for all intermediate stops.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../../wreckshift/vendor/three.module.min.js'
import {world,walk} from '../world.js'
import {advanceCarAction} from '../car-actions.js'
import {Game} from '../game.js'
import {barriers} from '../barriers.js'
import {planting} from '../woodland.js'
import {cityData} from '../streetscape.js'
import {withPark} from '../west-park.js'
import {transitData,placeTransit} from '../transit.js'
import {board,connect} from '../service.js'
import {separation} from '../transit-traffic.js'
import {stationCars} from '../yoanna.js'
import {schoolParking} from '../school-parking.js'
import {parked,curbRows,slivnitsaParking,CarIndex} from '../parking.js'
const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const data=cityData(read('district'),read('features'),read('relief'),read('shops'),read('streetscape'))
const raw=withPark(data,read('west-park'))
raw.park.planting=planting(raw.park,read('groves'))
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
const feed=read('../public-money/data/services')
connect(city,feed)
const fleet=new Game(city)
barriers(new Scene(),city,false)
const initial=fleet.cars.length
const bays=schoolParking(city,fleet.cars.concat(fleet.traffic))
console.log('School and Tarnovo bays',bays.length)
for(const [u,v,r,min] of [[-49,126,40,21],[-32,-31,17,5],[-55,-101,45,20]]){
 const [x,z]=city.data.school.pt(u,v)
 assert.ok(bays.filter(p=>Math.hypot(p.x-x,p.z-z)<r).length>=min,`Missing parking at ${u}, ${v}`)
}
for(const p of bays){
 assert.ok(!city.transitLane(p,p.yaw))
 assert.ok(city.data.school.gates.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>4))
}
fleet.park(bays)
fleet.park(parked(city,fleet.cars,1120).map((v,i)=>({...v,batch:i%22+1})))
fleet.park(stationCars(city,fleet.cars.concat(fleet.traffic)))
fleet.park(curbRows(city,fleet.cars.concat(fleet.traffic)))
fleet.park(slivnitsaParking(city,fleet.cars.concat(fleet.traffic)))
const spots=fleet.cars.slice(initial).map(c=>c.initial)
// Exercise the real proximity selector, walk-up path and both animations
// at each parking pose. Owner dialogue has separate behavioural tests.
fleet.carIndex=new CarIndex(fleet.cars)
fleet.stories.nextCar=Infinity
const cars=fleet.cars.filter(c=>c.type==='car')
assert.ok(cars.length>5700)
for(const car of cars){
 const vehicles=fleet.nearCars(car).concat(fleet.traffic,city.buses||[],fleet.tram)
 approach:for(const d of [1.32,1.52,1.19,1.95,2.1])for(const x of [-d,d])for(const z of [1.18,.88,1.6,.2]){
  const p=walk(car,car.yaw,z,x)
  if(!city.inside(p,.3)||city.obstacle(p.x,p.z,.28)||city.blocks(p.x,p.z,.28)||
     vehicles.some(v=>fleet.vehicleGap(v,p)<.27))continue
  Object.assign(fleet.person,p,{yaw:Math.atan2(car.x-p.x,car.z-p.z)})
  if(fleet.stories.wiperTarget!==car)continue
  fleet.adjustWipers()
  if(fleet.carAction)break approach
 }
 for(const raised of [true,false]){
  if(!raised)fleet.adjustWipers()
  assert.ok(fleet.carAction?.car===car,'Could not reach wipers at '+car.x+', '+car.z)
  for(let i=0;i<130&&fleet.carAction;i++)advanceCarAction(fleet,1/30)
  assert.ok(!fleet.carAction&&car.wipers===raised&&!car.claimed&&!fleet.ride)
 }
}
console.log(cars.length,'parked cars · raised and lowered both wipers')
assert.equal(city.lines.length,16)
let parkedDrivers=0
for(let i=0;i<city.lines.length;i++){
 connect(city,feed)
 const g=new Game(city),route=city.lines[i]
 g.district={night:0,energy:100,weather:0}
 const release=g.releaseDriver.bind(g)
 g.releaseDriver=(t,exit)=>{if(exit?.parked)parkedDrivers++;return release(t,exit)}
 g.park(spots)
 g.carIndex=new CarIndex(g.cars)
 assert.ok(board(g,route,0))
 const bus=g.ride
 let waited=0,minGap=Infinity
 for(let step=0;g.ride&&step<24000;step++){
  g.step(.05,{go:0,steer:0},0)
  waited=bus.speed<.1&&!bus.dwell?waited+1:0
  assert.ok(waited<=900,route.id+' blocked at '+bus.s)
  for(const group of [g.traffic,g.nearCars(bus)])for(const v of group){
   if(Math.abs(bus.x-v.x)<12&&Math.abs(bus.z-v.z)<12)minGap=Math.min(minGap,separation(bus,v))
  }
  assert.ok(minGap>0,route.id+' overlap at '+bus.s)
 }
 assert.ok(!g.ride&&bus.next===route.stops.length,route.id+' did not reach its terminus')
 console.log(route.id,'stops',bus.next,'minimum car clearance (m)',minGap.toFixed(2))
}
console.log('Completed parking manoeuvres',parkedDrivers)
