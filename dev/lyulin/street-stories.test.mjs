import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Vector3} from '../wreckshift/vendor/three.module.min.js'
import {createPerson} from './people.js'
import {world,walk,dist} from './world.js'
import {cityData} from './streetscape.js'
import {barriers} from './barriers.js'
import {Game} from './game.js'
import {stationCars} from './yoanna.js'
import {curbPose,curbRows} from './parking.js'
import {createCrowd} from './crowd.js'
import {flight} from './handset.js'
import {impactAt} from './street-stories.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const city=world(cityData(read('district'),read('features'),null,read('shops'),read('streetscape')))
barriers(new Scene(),city,false)
const start={x:247.465,z:-23.757,yaw:.92918}
const idle={go:0,steer:0}
function setup(random=()=>.99){
 const sounds=[],g=new Game(city,()=>{},event=>sounds.push(event))
 g.park(stationCars(city,g.cars))
 g.stories.random=random
 Object.assign(g.person,start)
 const car=g.cars.find(c=>c.row)
 assert.ok(car&&!car.claimed)
 const lines=new Set()
 function advance(seconds,key=idle,yaw=start.yaw){
  for(let i=0;i<Math.round(seconds*60);i++){
   g.step(1/60,key,yaw)
   if(g.stories.line)lines.add(g.stories.line[2])
  }
 }
 return {g,s:g.stories,car,advance,sounds,lines}
}

test('crooked parking at metro keeps the direct path to the stairs and a passable strip behind raised cars',()=>{
 const {g,car}=setup()
 for(let n=0;n<8;n+=.2)assert.ok(g.vehicleGap(car,walk(start,start.yaw,n))>1)
 const model={position:{y:0},rotation:{x:0,z:0}}
 curbPose(car,model)
 assert.ok(model.rotation.z<0&&model.position.y>0)
 const rows=curbRows(city,g.cars)
 const raised=rows.filter(v=>dist(v.curb,v)>.98)
 assert.ok(raised.length>60)
 for(const v of raised){
  const q=walk(v.curb,v.curb.yaw,0,2.92)
  assert.ok(!city.obstacle(q.x,q.z,.77)&&!city.blocks(q.x,q.z,.77))
 }
})

test('brushing a car leaves its wipers, owner, dialogue and cooldown untouched',()=>{
 const {g,car,s,advance,sounds,lines}=setup()
 const yaw=Math.atan2(car.x-start.x,car.z-start.z)
 advance(3,{go:1,steer:0},yaw)
 assert.ok(g.vehicleGap(car,g.person)<.34)
 assert.ok(!s.active&&!car.wipers&&!s.last.has(car)&&!s.nextCar)
 assert.ok(!sounds.includes('alarm')&&!lines.size)
 assert.equal(s.liftable,car)
 g.liftWipers()
 advance(15)
 assert.ok(car.wipers&&!s.active&&!g.ride&&!g.encounter.wanted)
 assert.match([...lines].join(' '),/НЯМАШ ПРАВО.*КОЛАТА УЕ.*ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ.*ЩЕ ТЕ ОСЪДЯ.*ИСКАШ ЛИ ДА ВИДИШ.*Знам си правата.*Тротоарът/)
 assert.equal(s.liftable,undefined)
 assert.deepEqual(sounds.filter(x=>x==='alarm'),['alarm'])
})

test('lifting the actual wipers is separate from theft and survives the owner scene',()=>{
 const {g,car,s,advance,sounds}=setup()
 Object.assign(g.person,walk(car,car.yaw,.08,1.56))
 assert.equal(s.liftable,car)
 g.liftWipers()
 assert.equal(g.carAction.kind,'wipers')
 assert.ok(!car.wipers)
 g.takeCar()
 advance(.99)
 assert.equal(car.wipers,true)
 assert.equal(g.ride,null)
 assert.equal(g.encounter.stars,0)
 assert.ok(!car.claimed&&!car.brokenWindow)
 advance(1)
 assert.equal(s.active?.car,car)
 assert.equal(s.active.cast.length,1)
 assert.ok(s.active.lines.every(row=>row[1]==='Собственикът'))
 const {owner}=s.active
 advance(1.6)
 assert.ok(owner.film>.9)
 const toward=Math.atan2(g.person.x-owner.x,g.person.z-owner.z)
 assert.ok(Math.cos(owner.yaw-toward)>.98&&Math.cos(g.person.yaw-toward)<-.95)
 assert.ok(dist(g.person,owner)>1&&dist(g.person,owner)<2.6)
 assert.match(s.line[2],/КОЛАТА/)
 assert.equal(sounds.filter(x=>x==='wiper').length,1)
 assert.ok(!sounds.includes('shatter'))
 assert.ok(!g.cars.some(c=>c!==car&&c.wipers))
 g.takeCar()
 assert.equal(s.active,null)
 advance(3)
 assert.equal(g.ride,car)
 assert.ok(car.wipers&&car.brokenWindow)
 assert.equal(sounds.filter(x=>x==='shatter').length,1)
 g.restart()
 assert.ok(!car.wipers&&!car.brokenWindow&&!g.carAction)
})

test('a commuter can park, walk away, and leave working wipers on the car',()=>{
 const {g,s,car,advance,sounds}=setup()
 const driver=g.traffic[0]
 Object.assign(driver,{x:car.x,y:0,z:car.z,yaw:car.yaw,speed:0})
 g.cars.splice(g.cars.indexOf(car),1)
 Object.assign(g.person,walk(car,car.yaw,.2,2.4))
 // A motorist waiting at the lights is not a parked car.
 assert.notEqual(s.wiperTarget,driver)
 g.releaseDriver(driver)
 assert.equal(driver.initial,undefined)
 assert.equal(s.liftable,driver)
 g.liftWipers()
 advance(3)
 assert.ok(driver.wipers&&s.active?.owner)
 advance(13)
 assert.equal(s.wiperTarget,driver)
 g.adjustWipers()
 advance(2)
 assert.ok(!driver.wipers&&!s.active&&!driver.claimed&&!g.ride)
 assert.deepEqual(sounds.filter(x=>x==='wiper'),['wiper','wiper'])
 assert.equal(sounds.filter(x=>x==='alarm').length,1)
})

test('raised or rolling cars do not block another parked pair, even after driving',()=>{
 const {g,s,car,advance,sounds}=setup()
 Object.assign(g.person,walk(car,car.yaw,.1,1.42))
 const neighbour={...car,...walk(car,car.yaw,0,2.77),wipers:true}
 g.cars.unshift(neighbour)
 g.person.yaw=Math.atan2(car.x-g.person.x,car.z-g.person.z)
 assert.equal(s.liftable,car)
 g.loose.add(neighbour)
 assert.equal(s.liftable,car)
 g.cars.shift();g.loose.delete(neighbour)
 car.claimed=true;car.brokenWindow=1
 g.liftWipers()
 advance(3)
 assert.ok(car.wipers&&!s.active&&!sounds.includes('alarm'))
 assert.equal(car.brokenWindow,1)
})

test('a PEDAL photo keeps the selected car without lifting the blades or summoning its owner',()=>{
 const {g,s,advance,car,sounds}=setup()
 assert.equal(s.parkingTarget,s.wiperTarget)
 Object.assign(g.person,{x:car.x+1000,z:car.z+1000})
 assert.equal(s.parkingTarget,undefined)
 Object.assign(g.person,start)
 const yaw=Math.atan2(car.x-start.x,car.z-start.z)
 advance(3,{go:1,steer:0},yaw)
 assert.equal(s.parkingTarget,car)
 g.nav={field:{id:'tour'}}
 assert.equal(s.parkingTarget,undefined)
 g.nav=null
 s.picture(yaw,s.parkingTarget)
 assert.equal(s.parkingTarget,undefined)
 advance(.74)
 assert.equal(s.active.pedal,car)
 assert.ok(s.active.capture&&!s.active.kicker)
 assert.ok(!car.wipers&&!car.claimed&&!s.last.has(car)&&!s.nextCar)
 assert.ok(sounds.includes('shutter')&&!sounds.includes('alarm'))
 advance(1)
 assert.equal(s.parkingTarget,car)
})

test('a parked car can still attract Grandpa, with the same kick delay and cooldown',()=>{
 const {g,s,advance,car,sounds}=setup(()=>0)
 const yaw=Math.atan2(car.x-start.x,car.z-start.z)
 advance(3,{go:1,steer:0},yaw)
 s.picture(yaw,s.parkingTarget)
 assert.ok(s.active.kicker)
 advance(.74)
 assert.ok(s.active.capture&&!s.active.kicked)
 assert.equal(g.person.yaw,s.active.origin.yaw)
 const approach=s.active.origin.yaw+s.active.turnToSpeaker
 assert.ok(Math.abs(s.active.turnToSpeaker)>.1)
 advance(1)
 assert.ok(Math.abs(g.person.yaw-approach)<.001)
 advance(impactAt-1.7)
 assert.ok(s.active.kicked)
 assert.ok(sounds.indexOf('shutter')<sounds.indexOf('punt'))
 advance(3)
 assert.equal(s.parkingTarget,car)
 s.picture(yaw,s.parkingTarget)
 assert.ok(s.active.pedal&&!s.active.kicker)
})

test('photograph precedes kick, subtitle, rebound and recovery. No loss of health or money',()=>{
 const {g,s,advance,sounds,lines}=setup()
 const crowd=createCrowd(new Scene(),city,true,g.encounter)
 s.picture(start.yaw)
 assert.ok(s.active.kicker)
 assert.equal(s.active.cast.length,1)
 assert.ok(s.active.lines.every(row=>row[1]==='Дядо Гошо'))
 advance(.75)
 crowd(.01,g.time,g.person,g.traffic)
 assert.ok(s.active.capture)
 assert.ok(s.active.kicker.actor.model.visible)
 advance(impactAt-.8)
 assert.ok(!s.active.kicked)
 advance(.1)
 crowd(.01,g.time,g.person,g.traffic)
 assert.equal(s.active.kicked,true)
 assert.equal(g.encounter.health,100)
 assert.ok(!g.encounter.wanted&&g.hits===0)
 advance(1.7)
 assert.ok(s.active.scoop>.8)
 advance(3)
 assert.deepEqual(sounds,['shutter','punt','clack'])
 assert.ok([...lines].some(v=>v.includes('Кво снимаш бе, папарак')))
 assert.equal(s.active,null)
 assert.equal(s.line,null)
 s.picture(start.yaw)
 advance(2)
 assert.equal(s.active,null)
 assert.equal(sounds.at(-1),'shutter')
 assert.equal(sounds.filter(x=>x==='punt').length,1)
})

test('a step away avoids contact. A mission, transit, visit or pursuit takes priority',()=>{
 const {g,s,car,advance,sounds}=setup()
 s.picture(start.yaw);advance(1.5)
 advance(1,{go:-1,steer:0})
 advance(4)
 assert.deepEqual(sounds,['shutter'])
 for(const state of [{nav:{field:{}}},{nav:{course:true}},{ride:g.van},{passage:{}},{jumped:.1}]){
  Object.assign(g,state)
  s.picture(start.yaw)
  assert.equal(s.active,null)
  g.nav=g.passage=g.ride=null;g.jumped=0
 }
 g.encounter.wanted=true
 assert.equal(s.available,false)
 g.encounter.wanted=false
 s.picture(start.yaw)
 assert.ok(s.active)
 g.visit({...start,door:[car.x,car.z]})
 assert.equal(s.active,null)
 assert.equal(s.line,null)
})

test('a resident who is already down cannot kick the phone from off screen',()=>{
 const {g,s}=setup()
 g.encounter.actors.push({resident:'grandpa',model:{visible:true},hit:{}})
 s.picture(start.yaw)
 assert.ok(s.active)
 assert.ok(!s.active.kicker)
 assert.ok(s.active.lines.every(row=>row[1]!=='Дядо Гошо'))
})

test('the kicking shoe reaches the handset and the planted ankle stays fixed across frame rates',()=>{
 const hero=createPerson()
 hero.userData.tick(4,0,false,false,0,0,null,null,{kind:'photo',hold:1})
 const phone=hero.userData.grip.localToWorld(new Vector3(-.018,-.073,.049))
 for(const fps of [15,30,60,120]){
  const model=createPerson(31,false,false,'grandpa')
  const [,kick,stance]=model.children.find(o=>o.isBone).children
  const ankle=leg=>leg.children[0].children[0]
  for(const offset of [0,.14,-.14]){
   model.position.set(.08-offset,0,1.44)
   model.rotation.y=Math.atan2(-model.position.x,-model.position.z)
   let planted
   for(let i=-fps;i<=fps;i++){
    const time=i/fps
    model.userData.tick(time+4,0,false,true,0,null,null,{kick:time,offset})
    for(const hip of [kick,stance]){
     assert.ok(Math.abs(hip.rotation.z)<.2)
     assert.ok(hip.children[0].rotation.x>=0)
    }
    if(time>=-.28&&time<=.35){
     const support=ankle(stance).getWorldPosition(new Vector3())
     planted??=support
     assert.ok(support.distanceTo(planted)<.001)
    }
    if(i===0){
     const toe=ankle(kick).localToWorld(new Vector3(0,-.026,.17))
     assert.ok(toe.distanceTo(phone)<.08,'the foot meets the bottom edge of the phone')
    }
   }
   assert.equal(kick.rotation.z,0)
   assert.equal(stance.rotation.z,0)
   model.userData.tick(5.1,1.5)
   assert.equal(ankle(stance).rotation.z,0)
  }
 }
})

test('a late dodge lowers both the leg and the phone without an impact',()=>{
 const {s,g,advance,sounds}=setup()
 s.picture(start.yaw)
 advance(impactAt-.1)
 const actor=s.active.kicker
 const before=actor.kick
 g.person.x+=.38
 advance(.05)
 assert.ok(s.active.hold>.9&&actor.kick<before)
 advance(.65)
 assert.ok(actor.kick<-.65)
 assert.equal(s.active.hold,0)
 advance(.3)
 assert.equal(s.active,null)
 assert.deepEqual(sounds,['shutter'])
})

test('the phone clears the hand, makes a smaller bounce and comes to rest',()=>{
 assert.equal(flight(0,1.44),1.44)
 assert.ok(flight(.28,1.44)>1.78)
 assert.ok(flight(1.12,1.44)>.1&&flight(1.12,1.44)<.3)
 assert.equal(flight(1.6,1.44),0)
 for(let t=0;t<1.6;t+=.01)assert.ok(flight(t,1.44)>=0)
})

test('even a first wiper lift can be unseen or receive a calm, unfilmed reply',()=>{
 for(const roll of [.1,.6,.98]){
  const {g,car,s,advance,sounds,lines}=setup(()=>roll)
  Object.assign(g.person,walk(car,car.yaw,.08,1.56))
  g.liftWipers()
  advance(3)
  assert.ok(car.wipers)
  assert.equal(sounds.includes('alarm'),roll>.67)
  if(roll<.34){assert.ok(!s.active&&!lines.size);continue}
  assert.equal(s.active.reaction,roll>.67?'angry':'calm')
  assert.equal(s.active.owner.film>0,roll>.67)
  assert.ok(lines.size)
 }
})
