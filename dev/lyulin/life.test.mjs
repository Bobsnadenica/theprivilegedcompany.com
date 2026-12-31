import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {world,rand,walk} from './world.js'
import {placeTransit,transitData} from './transit.js'
import {Game} from './game.js'
import {advanceCarAction} from './car-actions.js'
import {castLife,nextLife} from './life.js'
import {walkingHome} from './residence.js'
import {createPerson} from './people.js'
import {stationCars} from './yoanna.js'
import {parked,curbRows,CarIndex} from './parking.js'
import {barriers} from './barriers.js'
import {Scene} from '../wreckshift/vendor/three.module.min.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
barriers(new Scene(),city,false)

test('each new neighbour has an adult age, a different name, message, outfit and visitable block',()=>{
 const rng=rand(830)
 let old={}
 const ages=new Set(),homes=new Set()
 for(let n=0;n<160;n++){
  const life=nextLife(city,old,rng)
  assert.match(life.name,/^[А-Я][а-я]+$/)
  assert.ok(life.age>=25&&life.age<=45&&Number.isInteger(life.age))
  assert.equal(life.home.category,'block')
  assert.ok(life.address.includes(life.home.brand))
  assert.ok(life.address.includes('„'))
  assert.ok(city.inside(life.home,9))
  assert.ok(life.message.length>15)
  for(const key of ['name','age','block','outfit','note'])assert.notEqual(life[key],old[key])
  ages.add(life.age);homes.add(life.block);old=life
 }
 assert.equal(ages.size,21)
 assert.ok(homes.size>95)
})

test('a new life starts on foot at its own mapped block, facing its facade',()=>{
 const game=new Game(city),rng=rand(903)
 game.park(parked(city,game.cars,460))
 game.park(stationCars(city,game.cars.concat(game.traffic)))
 game.park(curbRows(city,game.cars.concat(game.traffic)))
 game.carIndex=new CarIndex(game.cars)
 for(let i=1;i<=24;i++){
  if(i===2)game.restart()
  const previous=game.life
  game.nav={x:0,z:0,field:{}}
  const life=castLife(game,rng),{home}=life
  assert.notEqual(life.block,previous?.block)
  assert.equal(life.number,i)
  assert.equal(game.player,game.person)
  assert.equal(game.nav,null)
  assert.equal(game.person.life,life)
  assert.deepEqual([game.player.x,game.player.z],[home.x,home.z])
  assert.equal(game.player.yaw,Math.atan2(home.door[0]-home.x,home.door[1]-home.z))
  assert.equal(city.data.facts[home.block].ref,home.brand)
  const keys={go:1,steer:0,run:true},look=game.person.yaw
  for(let n=0;n<850&&!walkingHome(game.person,home,keys,look);n++)game.foot(1/60,keys,look)
  assert.ok(walkingHome(game.person,home,keys,look),'Cannot reach '+home.brand+' from spawn')
 }
})

test('metro and store avatars use the same material changes as the street without replacing a hand or rig',()=>{
 const g=new Game(city),model=createPerson(),grip=model.userData.grip
 const first=castLife(g)
 model.userData.dress(first)
 const mesh=model.children.find(m=>m.isSkinnedMesh)
 const colours=mesh.geometry.attributes.color
 const before=colours.array.slice()
 g.travel('home')
 assert.equal(g.life,first)
 assert.equal(g.person.life,first)
 assert.equal(g.life.number,1)
 const second=castLife(g)
 assert.equal(second.number,2)
 model.userData.dress(g.person.life)
 assert.notDeepEqual(before,colours.array)
 assert.equal(grip,model.userData.grip)
 model.userData.dress(first)
 assert.deepEqual(before,colours.array)
})

test('caps and glasses stay on the head in all eight outfits, even after changing lives',()=>{
 const model=createPerson(),mesh=model.children.find(m=>m.isSkinnedMesh)
 const life=nextLife(city,{},rand(638))
 model.position.set(-437,0,825)
 for(const outfit of [2,3,7,0,1,4,5,6,2]){
  model.userData.dress({...life,outfit})
  model.userData.tick(1,.8)
  model.updateMatrixWorld(true)
  mesh.computeBoundingBox()
  const {min,max}=mesh.boundingBox
  assert.ok(min.y>-.2&&max.y<2.1&&max.y>1.5, 'height of outfit '+outfit)
  for(const axis of ['x','z'])assert.ok(min[axis]>-.9&&max[axis]<.9,'width of outfit '+outfit)
 }
})

test('every parked body has an accessible door, including batched cars, and can be taken then left',()=>{
 const g=new Game(city)
 g.park(parked(city,g.cars,460).map((v,i)=>({...v,batch:i%22+1})))
 g.park(stationCars(city,g.cars.concat(g.traffic)))
 g.park(curbRows(city,g.cars.concat(g.traffic)))
 g.carIndex=new CarIndex(g.cars)
 let count=0
 const failed=[]
 for(const v of g.cars.slice(1)){
  const door=g.exitPoint(v)
  if(!door){failed.push([v.id,'no door']);continue}
  Object.assign(g.person,door)
  if(g.nearbyCar!==v){failed.push([v.id,'overlap',g.nearbyCar?.id]);continue}
  g.takeCar()
  if(!g.carAction){failed.push([v.id,'no approach']);continue}
  advanceCarAction(g,6)
  assert.equal(g.ride,v)
  assert.ok(v.claimed&&v.brokenWindow)
  g.leave()
  assert.equal(g.carAction.kind,'exit')
  advanceCarAction(g,2)
  assert.equal(g.ride,null)
  count++
 }
 assert.deepEqual(failed,[])
 assert.equal(count,g.cars.length-1)
 assert.ok(count>=4500)
 g.restart()
 assert.ok(g.cars.every(c=>!c.claimed&&!c.brokenWindow&&!c.wipers))
})

test('every driver can step out once the car stops, with no second alarm on re-entry',()=>{
 const events=[]
 const g=new Game(city,()=>{},sound=>events.push(sound))
 const origin=g.traffic[0],at={x:origin.x,z:origin.z,yaw:origin.yaw}
 const cars=g.traffic.slice()
 for(const car of cars){
  Object.assign(car,at,{speed:0})
  Object.assign(g.person,walk(car,car.yaw,0,1.9))
  assert.equal(g.nearbyCar,car)
  g.takeCar()
  advanceCarAction(g,6)
  assert.equal(g.ride,car)
  assert.ok(g.driverExit)
  assert.ok(g.taken.has(car)&&!g.traffic.includes(car))
  g.leave();advanceCarAction(g,2)
  g.takeCar();advanceCarAction(g,6)
  assert.equal(g.ride,car)
  g.leave();advanceCarAction(g,2)
  g.returnTraffic(car)
  g.relocate(car)
 }
 assert.equal(events.filter(x=>x==='alarm').length,cars.length)
 assert.equal(g.traffic.length,cars.length)
})
