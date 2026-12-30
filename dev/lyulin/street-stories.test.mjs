import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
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

test('bumping a private car and using the explicit action both trigger the owner without taking it',()=>{
 for(const manual of [true,false]){
  const {g,car,s,advance,sounds,lines}=setup()
  const yaw=Math.atan2(car.x-start.x,car.z-start.z)
  for(let n=0;n<150&&!s.active;n++){
   advance(1/60,{go:1,steer:0},yaw)
   if(manual&&s.liftable)s.touch(s.liftable,true)
  }
  assert.equal(s.active?.car,car)
  assert.ok(s.active.cast.some(a=>a.role==='owner'))
  assert.equal(g.ride,null)
  assert.equal(g.encounter.wanted,false)
  advance(13)
  assert.match([...lines].join(' '),/НЯМАШ ПРАВО.*КОЛАТА УЕ.*ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ.*ЩЕ ТЕ ОСЪДЯ.*ИСКАШ ЛИ ДА ВИДИШ.*лизинг/)
  assert.equal(s.active,null)
  assert.equal(s.liftable,car)
  s.touch(car,true)
  assert.equal(s.active,null,'the complaint still has a cooldown')
  assert.deepEqual(sounds.filter(x=>x==='alarm'),['alarm'])
  advance(19)
  s.touch(car,true)
  assert.equal(s.active.lines.length,0,'a repeat can just tap the door')
 }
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

test('photograph precedes kick, subtitle, rebound and recovery. No loss of health or money',()=>{
 const {g,s,advance,sounds,lines}=setup()
 const crowd=createCrowd(new Scene(),city,true,g.encounter)
 s.picture(start.yaw)
 assert.ok(s.active.kicker)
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

test('the phone clears the hand, makes a smaller bounce and comes to rest',()=>{
 assert.equal(flight(0,1.44),1.44)
 assert.ok(flight(.28,1.44)>1.78)
 assert.ok(flight(1.12,1.44)>.1&&flight(1.12,1.44)<.3)
 assert.equal(flight(1.6,1.44),0)
 for(let t=0;t<1.6;t+=.01)assert.ok(flight(t,1.44)>=0)
})
