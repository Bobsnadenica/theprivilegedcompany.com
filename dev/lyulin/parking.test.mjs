import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {cityData} from './streetscape.js'
import {world,dist,walk} from './world.js'
import {Game} from './game.js'
import {advanceCarAction} from './car-actions.js'
import {barriers} from './barriers.js'
import {curbPose,parked} from './parking.js'
import {vehicleContacts} from './physics.js'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const city=world(cityData(read('district'),read('features'),null,read('shops'),read('streetscape')))
const game=new Game(city)
barriers(new Scene(),city,false)
const spots=parked(city,game.cars)
game.park(spots)
const cars=game.cars.filter(v=>v.curb)

test('a few simulated curb spaces share the existing fleet budget and keep pedestrian routes open',()=>{
 assert.equal(spots.length,160)
 assert.equal(cars.length,12)
 for(const car of cars){
  const road=city.street(car.x,car.z)
  assert.ok(road.one||road.w>=9)
  assert.ok(Math.abs(road.d-road.w/2+.687)<.01)
  assert.ok(!city.nearShop(car.x,car.z,5))
  assert.ok(city.track.closest(car.x,car.z).d>=9)
  assert.ok(city.junctions.every(q=>dist(q,car)>=14))
  assert.ok(game.cars.every(q=>q===car||dist(q,car)>=5.5))
  assert.ok(cars.every(q=>q===car||dist(q,car)>=180))
  assert.ok(game.exitPoint(car))
  // Check a walker alongside the vehicle and its full-length collision body.
  for(let d=-3;d<=3;d+=.5){
   const q=walk(car.curb,car.curb.yaw,d,1.65)
   assert.ok(!city.blocks(q.x,q.z,.6)&&!city.obstacle(q.x,q.z,.6))
   const p=walk(car,car.yaw,d)
   assert.ok(!city.blocks(p.x,p.z,.94)&&!city.obstacle(p.x,p.z,.94))
  }
 }
})

test('right tyres rest on the curb and lift settles as the car pulls away',()=>{
 const pose=car=>{
  const model={position:{y:0},rotation:{x:0,z:0}}
  curbPose(car,model)
  return [model.position.y,model.rotation.x,model.rotation.z]
 }
 for(const v of cars){
  const [rise,pitch,roll]=pose(v)
  assert.ok(Math.abs(rise-.05675)<.001&&Math.abs(pitch)<.001)
  assert.ok(Math.abs(rise-.77*roll-.1135)<.001&&Math.abs(rise+.77*roll)<.001)
  const moved={...v,...walk(v,v.curb.yaw,0,-.18)}
  assert.ok(pose(moved)[0]>0&&pose(moved)[0]<rise)
  assert.deepEqual(pose({...v,...walk(v,v.yaw,0,-1)}),[0,0,0])
  assert.deepEqual(pose({...v,...walk(v,v.yaw,10)}),[0,0,0])
 }
})

test('curb cars allow driving, respond to a physical impact and return on restart',()=>{
 const car=cars[0]
 for(const parked of cars){
  const exit=game.exitPoint(parked)
  assert.ok(exit)
  Object.assign(game.person,exit)
  assert.equal(game.nearbyCar,parked)
  game.takeCar()
  advanceCarAction(game,6)
  assert.equal(game.ride,parked)
  game.leave();advanceCarAction(game,2)
  assert.ok(!game.ride)
 }
 Object.assign(game.person,game.exitPoint(car))
 game.interact();advanceCarAction(game,6)
 assert.equal(game.ride,car)
 game.leave();advanceCarAction(game,2)
 assert.ok(!game.ride)
 const van=game.van
 Object.assign(van,walk(car,car.yaw,-4.32),{yaw:car.yaw,speed:9})
 vehicleContacts(game,van)
 assert.ok(game.loose.has(car)&&car.speed>0&&van.speed<9)
 game.restart()
 assert.equal(dist(car,car.initial),0)
 assert.equal(car.speed,0)
})
