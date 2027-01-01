import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dist,world} from './world.js'
import {Game} from './game.js'

const district=JSON.parse(readFileSync(new URL('./district.json',import.meta.url)))
const idle={go:0,steer:0}
const forward={...idle,go:1}
function street(){
 const city=world({...district,blocks:[],roads:[[9,0,0,0,-80,0,80]],rails:[]})
 const events=[]
 const g=new Game(city,e=>events.push(e),s=>events.push(s))
 Object.assign(g.person,{x:0,z:0,yaw:0})
 Object.assign(g.tram,{x:150,z:150})
 g.traffic=[];g.cars=[]
 const f=g.encounter
 const add=(x,z,officer=false)=>{
  const a={x,z,officer,model:{visible:true,rotation:{y:Math.PI}}}
  f.actors.push(a)
  return a
 }
 const advance=(t,key=idle,yaw=0)=>{
  for(let i=0;i<Math.round(t*60);i++)g.step(1/60,key,yaw)
 }
 return {g,f,add,advance,events,p:g.person}
}
test('stride follows ground distance, slows before reversing and stops at walls',()=>{
 const {p,advance,g}=street()
 advance(1,forward)
 assert.ok(p.gait>1&&p.gait<1.4)
 assert.ok(Math.abs(g.distanceWalked-p.gait*1.46)<.001)
 const at=p.z
 advance(.07,forward,Math.PI)
 assert.ok(p.z>=at&&p.pace<.1)
 advance(.65,forward,Math.PI)
 assert.ok(p.z<at-.35)
 g.city.addBarrier(-5,-1,5,-1,.1,'metal')
 advance(2,forward,Math.PI)
 const locked=p.gait
 advance(.5,forward,Math.PI)
 assert.equal(p.gait,locked)
 assert.ok(p.z> -1)
})
test('running, landing and stopping have their own blends',()=>{
 const {p,advance,g}=street()
 advance(.68,{...forward,run:true})
 assert.ok(p.speed>6&&p.run>.9)
 g.jump()
 advance(.25,forward)
 assert.ok(g.jumped>0&&!g.encounter.punch())
 advance(1.3)
 assert.equal(g.jumped,0)
 assert.ok(p.run<.01&&p.landing<.05)
 assert.equal(p.speed,0)
})
test('a swing lands once at contact, can be dodged, and alternates hands',()=>{
 const {f,add,advance,events}=street()
 const a=add(0,1.52)
 assert.equal(f.target(),a)
 assert.ok(f.punch())
 assert.equal(f.punch(),false)
 advance(.13)
 assert.ok(!a.fight)
 advance(.09)
 assert.equal(a.fight.hits,1)
 assert.equal(f.wanted,false)
 advance(.28)
 const hand=f.hero.hand
 assert.ok(f.punch())
 assert.equal(f.hero.hand,-hand)
 a.x=2
 advance(.5)
 assert.equal(events.filter(s=>s==='thud').length,1)
})
test('no alert on empty swings, behind the player, through walls, or from out of range',()=>{
 const {f,g,add,advance}=street()
 const a=add(0,-1),officer=add(-10,1,true)
 assert.equal(f.target(),null)
 f.punch()
 advance(.6)
 assert.equal(f.wanted,false)
 a.z=1
 g.city.addBarrier(-2,.75,2,.75,0,'metal')
 assert.equal(f.target(),null)
 a.z=.45;a.x=.85
 g.city.addBarrier(-5,-8,-5,8,0,'wall')
 add(0,35,true)
 assert.equal(f.target(),a)
 f.punch()
 advance(.25)
 assert.equal(a.fight.hits,1)
 assert.ok(!officer.fight&&!f.wanted)
})
test('a bystander can counter. Moving away avoids the counter and ends the encounter',()=>{
 const {f,add,advance,p}=street()
 const a=add(0,1.1)
 f.punch()
 advance(1.16)
 const before=p.z
 advance(.22)
 assert.ok(f.hero.recoil>0&&p.z<before-.12)
 advance(1.6,{...forward,run:true},Math.PI)
 assert.ok(!a.fight&&!f.wanted)
})
test('a repeated attack makes a resident retreat and then rejoin the street',()=>{
 const {f,add,advance}=street()
 const a=add(0,1.1)
 for(let i=0;i<3;i++){assert.ok(f.punch());advance(.5)}
 assert.ok(a.fight.hits===3)
 advance(1.6)
 assert.ok(a.z>4&&!a.fight&&a.rejoining)
})
test('police must witness a landed blow, pursue on foot, stop movement and release',()=>{
 const {g,f,p,add,advance,events}=street()
 const a=add(0,1.35),officer=add(12,0,true)
 f.punch()
 advance(.1)
 assert.ok(!f.wanted)
 advance(.28)
 assert.ok(f.wanted&&a.fight.hits===1)
 assert.equal(events.filter(e=>e==='whistle').length,1)
 advance(1.1)
 assert.ok(officer.x<10&&officer.x>1&&!f.arrest)
 advance(2)
 assert.ok(f.pin>0&&!f.arrest&&!f.locked)
 advance(2.6)
 assert.ok(f.arrest&&dist(p,officer)<1.25)
 const point={...p}
 g.jump();assert.ok(!f.punch())
 advance(.6,forward)
 assert.equal(g.jumped,0)
 assert.equal(dist(p,point),0)
 assert.ok(f.hero.surrender>.8)
 advance(3)
 assert.ok(!f.wanted&&f.returning&&!a.fight&&!officer.fight)
})
test('patrol searches at last sighting. A solid wall prevents an arrest',()=>{
 const {g,f,add,advance,events}=street()
 add(0,1.1)
 const officer=add(8,0,true)
 f.punch()
 advance(.32)
 g.city.addBarrier(2,-40,2,40,.1,'wall')
 advance(2)
 assert.ok(f.wanted&&f.lost>1&&f.remaining<=5)
 assert.ok(officer.x>2&&!f.arrest)
 advance(5)
 assert.ok(!f.wanted&&events.includes('escaped')&&!f.returning)
})
test('being in the tunnel breaks sight, leaving it before the countdown brings the patrol back',()=>{
 const {g,f,add,advance}=street()
 add(0,1)
 add(21,0,true)
 f.punch()
 advance(.25)
 g.passage={}
 for(let i=0;i<160;i++)f.step(1/60)
 assert.ok(f.wanted&&f.lost>2&&!f.punch())
 g.passage=null
 advance(.24)
 assert.ok(f.wanted&&f.lost<.1)
})
test('entering a car does not clear a pursuit, and an officer cannot arrest a moving driver',()=>{
 const {g,f,add,advance}=street()
 add(0,1.1)
 add(8,0,true)
 f.punch()
 advance(.29)
 Object.assign(g.van,{x:0,z:0,yaw:0})
 g.cars.push(g.van)
 g.enter(g.van)
 assert.ok(!f.punch()&&f.wanted)
 g.van.speed=7
 for(let i=0;i<150;i++)f.step(1/60)
 assert.ok(!f.arrest)
 g.van.speed=0
 for(let i=0;i<179;i++)f.step(1/60)
 assert.ok(f.pin>2.9&&!f.arrest)
 g.van.speed=.7
 f.step(1/60)
 assert.equal(f.pin,0)
 g.van.speed=0
 for(let i=0;i<180;i++)f.step(1/60)
 assert.ok(f.arrest)
 g.restart()
 assert.ok(!f.wanted&&!f.arrest&&!f.returning)
})
test('only a witnessed theft starts pursuit, never a later re-entry',()=>{
 for(const witness of ['seen','absent','far','down','hidden']){
  const {g,f,add,events,advance}=street()
  g.park([{x:1.75,z:0,yaw:0}])
  const car=g.cars[0]
  if(witness!=='absent'){
   const cop=add(0,witness==='far'?42:10,true)
   if(witness==='down')f.involve(cop).down={age:.01,rise:3.2}
   if(witness==='hidden')cop.model.visible=false
  }
  g.takeCar()
  assert.ok(!car.brokenWindow&&!g.ride&&!f.stars)
  advance(.8)
  assert.ok(car.brokenWindow&&!g.ride)
  advance(1.6)
  assert.equal(g.ride,car)
  assert.equal(f.stars,witness==='seen'?1:0)
  assert.ok(events.includes(witness==='seen'?'spotted':'keys'))
  g.leave()
  advance(1.45)
  assert.equal(g.ride,null)
  f.reset()
  add(0,5,true)
  g.takeCar()
  advance(2)
  assert.equal(g.ride,car)
  assert.equal(f.stars,0)
  assert.equal(events.filter(x=>x==='alarm').length,1)
  assert.equal(events.filter(x=>x==='shatter').length,1)
 }
})

test('approach around a bumper, break only the facing pane, sit and close before driving',()=>{
 for(const side of [-1,1]){
  const {g,f,p,advance,events}=street()
  g.park([{x:0,z:0,yaw:0}])
  const car=g.cars[0]
  Object.assign(p,{x:side*.5,z:-2.61})
  g.takeCar()
  assert.equal(g.carAction.side,side)
  let open=false,seated=false
  for(let i=0;i<300&&!g.ride;i++){
   g.interact();g.takeCar();g.jump()
   assert.ok(!f.punch())
   advance(1/60,forward)
   assert.equal(car.speed,0)
   assert.ok(g.vehicleGap(car,p)>.24)
   if(g.carAction?.door>.93){
    assert.equal(car.brokenWindow,side)
    open=true
   }
   if(g.carAction?.seat>.8)seated=true
  }
  assert.ok(open&&seated)
  assert.equal(g.ride,car)
  assert.deepEqual(events.filter(x=>['shatter','alarm','latch','enter'].includes(x)),['shatter','alarm','latch','enter'])
  assert.ok(!f.wanted&&!car.wear&&!g.hits)
  advance(.2,forward)
  assert.ok(car.speed>0)
 }
})

test('a narrow parking gap limits the angle without blocking the seat',()=>{
 const {g,p,advance}=street()
 g.park([{x:0,z:0,yaw:0},{x:2.72,z:0,yaw:0}])
 Object.assign(p,{x:1.28,z:.1})
 g.takeCar()
 assert.ok(g.carAction.angle>0&&g.carAction.angle<1.12)
 advance(3)
 assert.equal(g.ride,g.cars[0])
 assert.ok(!g.cars[1].brokenWindow)
})

test('travelling away before impact and interrupting an open door both cancel the action',()=>{
 const {g,p,advance,events,f}=street()
 g.park([{x:1.75,z:0,yaw:0}])
 const car=g.cars[0]
 g.takeCar()
 advance(.22)
 g.visit({x:4,z:0,door:[0,0]})
 advance(3)
 assert.ok(!g.ride&&!g.carAction&&!car.brokenWindow&&!events.includes('shatter'))
 Object.assign(p,{x:0,z:0})
 g.takeCar()
 advance(1.34)
 assert.ok(car.brokenWindow&&g.carAction.door>.8)
 f.hero.recoil=.4
 advance(1)
 assert.ok(!g.ride&&!g.carAction&&!car.claimed)
 g.takeCar()
 advance(3)
 assert.equal(g.ride,car)
 assert.equal(events.filter(x=>x==='shatter').length,1)
})

test('a pursuing officer turns and takes a clear path around parked cars',()=>{
 for(const yaw of [0,.7,Math.PI/2]){
  const {f,g,add,advance}=street()
  add(0,1.1)
  const cop=add(13,0,true),car={type:'car',x:5,z:0,yaw,speed:0}
  g.cars.push(car)
  f.punch()
  for(let i=0;i<480&&!f.arrest;i++){
   advance(1/60)
   assert.ok(g.vehicleGap(car,cop)>.319)
   if(i===90)assert.ok(Math.sin(cop.yaw)<-.9)
  }
  assert.ok(f.arrest)
 }
})
test('running out of sight clears a pursuit without moving the player back to the metro',()=>{
 const {p,f,add,advance,events}=street()
 add(0,1.1);add(30,0,true)
 f.punch()
 advance(.48)
 assert.ok(f.wanted)
 advance(22,{...forward,run:true},-Math.PI/2)
 assert.ok(p.x< -100)
 assert.ok(!f.wanted&&!f.arrest&&!f.returning)
 assert.ok(events.includes('escaped'))
})
test('stepping back avoids an oncoming counter. No punches while petting or riding',()=>{
 const {g,f,add,advance}=street()
 const a=add(0,1.1)
 g.petTime=1
 assert.equal(f.punch(),false)
 g.petTime=0
 f.punch()
 advance(1)
 assert.ok(a.fight.swing)
 advance(.38,{go:-1,steer:0,run:true})
 assert.equal(f.hero.recoil,0)
 g.enter(g.van)
 assert.equal(f.punch(),false)
})
test('the same officer needs three uninterrupted seconds and the player can move at the last frame',()=>{
 const {p,f,add,advance}=street()
 const officer=add(0,1.1,true)
 f.punch()
 advance(.65)
 const before={...p}
 advance(173/60)
 assert.ok(f.pin>2.98&&f.pin<3&&!f.arrest&&!f.locked)
 advance(1/60,{steer:1,go:0})
 assert.ok(dist(p,before)>0)
 assert.equal(f.pin,0)
 advance(179/60)
 assert.ok(f.pin>2.95&&!f.arrest)
 advance(1/60)
 assert.ok(f.arrest&&f.captor===officer)
})
test('grips cannot add together or transfer between officers, and a barrier breaks custody',()=>{
 const {g,f,add,advance}=street()
 const a=add(0,1.1,true),b=add(-1.06,0,true)
 f.punch()
 advance(2.83)
 assert.ok(a.fight.grip>2&&b.fight.grip>2&&!f.arrest)
 a.model.visible=false
 b.z=6
 advance(.1)
 assert.equal(f.pin,0)
 b.x=0;b.z=1.27
 advance(1.7)
 assert.ok(f.pin>1.5&&f.pin<2)
 g.city.addBarrier(-10,.73,10,.73,.02,'metal')
 advance(.1)
 assert.ok(!f.arrest&&!f.pin)
})
test('a grabbed player can turn and counter an officer behind them before the deadline',()=>{
 const {p,f,add,advance,events}=street()
 const a=add(0,1.2),cop=add(0,-2,true)
 f.punch()
 advance(2.5)
 assert.ok(f.pin>0&&!f.locked&&a!==f.target())
 p.yaw=0
 assert.equal(f.target(),cop)
 assert.ok(f.punch())
 advance(.24)
 assert.ok(!f.pin&&!f.arrest&&cop.fight.hits===1)
 assert.equal(f.level,1)
 assert.equal(f.remaining,10)
 assert.equal(events.filter(e=>e==='backup').length,1)
})
test('three landed hits knock an officer down, call more help and extend pursuit only once per level',()=>{
 const {f,add,advance,p,events}=street()
 const cop=add(0,1.2,true),calls=[]
 f.dispatch=(pos,count)=>calls.push(count)
 for(let i=0;i<3;i++){
  assert.ok(f.punch())
  advance(.5)
  assert.ok(!f.arrest&&!f.pin)
 }
 assert.deepEqual(calls,[2,3])
 assert.equal(events.filter(e=>e==='radio').length,2)
 assert.equal(f.level,2)
 assert.ok(cop.fight.down)
 assert.equal(f.target(),null)
 advance(3)
 assert.ok(cop.fight.down&&!f.pin&&!f.arrest)
 advance(1.4)
 assert.ok(!cop.fight.down&&f.wanted&&f.pin>0)
 p.x=100
 advance(7)
 assert.ok(f.wanted&&f.remaining<=6)
 advance(5.5)
 assert.ok(!f.wanted&&!f.arrest&&!f.pin&&f.level===0)
})
test('an attempted punch that misses an officer does not call for help',()=>{
 const {f,add,advance,events}=street()
 const a=add(0,1.4,true)
 f.punch()
 a.z=5
 advance(1)
 assert.ok(!f.level&&!f.wanted&&!events.includes('radio'))
})
test('a fatal hit ends targeting and persists through pursuit cleanup until the city restarts',()=>{
 const {g,f,add,advance,events}=street()
 const resident=add(0,1.1)
 for(const hp of [75,50,25,0]){
  assert.ok(f.punch())
  advance(.5)
  assert.equal(resident.health,hp)
 }
 assert.ok(resident.dead&&!resident.fight&&!f.wanted)
 assert.equal(f.target(),null)
 f.punch()
 advance(1)
 assert.equal(events.filter(e=>e==='residentLost').length,1)
 f.reset()
 assert.ok(resident.dead&&!f.target())
 g.restart()
 assert.ok(!resident.dead&&resident.health===100)
})
test('a witnessed death dispatches reserves once and an officer can die after getting up',()=>{
 const {f,add,advance,events}=street()
 const calls=[]
 f.dispatch=(_,count)=>calls.push(count)
 const resident=add(0,1.1),cop=add(0,18,true)
 for(let i=0;i<4;i++){assert.ok(f.punch());advance(.5)}
 assert.ok(resident.dead&&f.wanted&&f.level===2)
 assert.deepEqual(calls,[3])
 advance(1.7)
 for(let i=0;i<3;i++){assert.ok(f.punch());advance(.5)}
 assert.ok(!cop.dead&&cop.fight.down&&cop.health===40)
 assert.equal(f.target(),null)
 advance(4.2)
 for(let i=0;i<2;i++){assert.ok(f.punch());advance(.5)}
 assert.ok(cop.dead&&!cop.fight&&cop.health===0)
 assert.equal(f.pursuers,0)
 assert.equal(f.stars,4)
 advance(13)
 assert.equal(f.stars,4)
 advance(3.1)
 assert.ok(!f.wanted&&cop.dead&&resident.dead)
 assert.equal(f.stars,0)
 assert.deepEqual(calls,[3,4])
 assert.equal(events.filter(e=>e==='officerLost').length,1)
})
test('a fatal traffic collision starts a radio chase without witnesses, escalates and never demotes',()=>{
 const {f,add,advance}=street(),calls=[]
 const collide=(officer,speed)=>{
  const a=add(1,1,officer)
  a.hit={age:0,yaw:0,rise:2}
  f.vehicleHit(a,speed)
  return a
 }
 f.dispatch=(p,n)=>calls.push(n)
 assert.ok(!collide(false,2).dead&&!f.wanted)
 assert.ok(collide(true,15).dead)
 assert.equal(f.stars,4)
 assert.ok(collide(true,15).dead)
 assert.equal(f.stars,5)
 assert.ok(collide(false,16).dead)
 assert.ok(!collide(true,6).dead)
 assert.equal(f.stars,5)
 assert.deepEqual(calls,[4,5])
 advance(19.5)
 assert.equal(f.stars,5)
 advance(.6)
 assert.equal(f.stars,0)
})
test('breaking a hold gives the officer a wind-up. A retreat or a wall stops contact',()=>{
 for(const avoid of ['stand','retreat','wall']){
  const {f,g,add,advance,p}=street()
  const officer=add(0,1.1,true)
  f.punch()
  advance(1)
  assert.ok(f.pin>0)
  assert.ok(f.punch())
  advance(1.3)
  assert.ok(officer.fight.swing&&!officer.fight.swing.done)
  assert.equal(f.health,100)
  if(avoid==='retreat')p.z-=3
  if(avoid==='wall')g.clearPath=()=>false
  advance(.35)
  assert.equal(f.health,avoid==='stand'?80:100)
  assert.ok(!f.arrest&&!f.pin)
 }
})
test('police can defeat a moving player. Actions stop during the fall and health resets once',()=>{
 const {g,f,add,advance,p}=street()
 const cop=add(0,1.1,true)
 f.punch()
 advance(.5)
 const hits=[]
 for(let i=0;i<60*15&&!f.over;i++){
  const before=f.health
  advance(1/60,{go:-.48,steer:0})
  if(f.health!==before)hits.push(f.health)
 }
 assert.deepEqual(hits,[80,60,40,20,0])
 assert.ok(f.death&&!f.arrest&&!f.pin&&f.hero.down)
 assert.equal(f.punch(),false)
 const at={...p}
 g.jump()
 advance(2,forward)
 assert.ok(f.hero.down.age>=1.9&&!g.jumped&&dist(p,at)===0)
 assert.ok(!cop.fight.swing)
 advance(1.25)
 assert.equal(f.returning,'death')
 assert.ok(!f.wanted&&!f.over&&!f.locked&&!f.hero.down&&f.health===100)
})
test('wounds survive travel and recover only after time out of combat',()=>{
 const {f,add,advance}=street()
 add(0,1.1)
 f.punch()
 advance(1.5)
 assert.equal(f.health,88)
 f.reset()
 advance(9.8)
 assert.equal(f.health,88)
 advance(1)
 assert.ok(f.health>88&&f.health<100)
 advance(2)
 assert.equal(f.health,100)
})
test('a held attack stops when the target falls, moves away or is replaced',()=>{
 const held={...idle,punchHeld:true}
 for(const stop of ['fall','miss','new target','officer down']){
  const {f,add,advance}=street()
  const a=add(0,1.1,stop==='officer down')
  assert.ok(f.punch())
  if(stop==='miss')a.z=4
  advance(.25,held)
  const b=add(0,stop==='new target' ? .68 : 2.45)
  advance(2.2,held)
  assert.equal(b.health??100,100)
  assert.equal(a.health??100,{'fall':0,'officer down':40,'miss':100,'new target':75}[stop])
  assert.ok(!f.hero.swing)
 }
})

test('exit opens the accessible door, steps down, latches and only then releases control',()=>{
 for(const blocked of [false,true]){
  const {g,p,advance,events}=street()
  g.park([{x:0,z:0,yaw:0}])
  const v=g.cars[0]
  v.brokenWindow=1;v.claimed=true
  g.enter(v)
  if(blocked)g.city.addBarrier(1.18,-4,1.18,4,.09,'wall')
  g.leave()
  const a=g.carAction
  assert.equal(a.side,blocked?-1:1)
  assert.ok(a.door===0&&a.slide===1&&a.kind==='exit')
  g.interact();g.leave();g.takeCar();g.jump()
  advance(.45,forward)
  assert.equal(g.carAction,a)
  assert.ok(a.door>.95&&a.slide>0&&a.slide<1&&!g.jumped&&g.ride===v&&v.speed===0)
  advance(.67)
  assert.ok(a.door>.6&&a.slide===0&&g.ride===v)
  advance(.32)
  assert.ok(!g.carAction&&!g.ride&&a.door===0&&a.side*p.x>1.2&&v.brokenWindow===1)
  assert.deepEqual(events.slice(-2),['latch','exit'])
  g.takeCar()
  assert.equal(g.carAction.kind,'enter')
  assert.equal(g.carAction.side,a.side)
  advance(2)
  assert.ok(g.ride===v&&!events.includes('alarm'))
 }
})

test('only the fence in front can be vaulted, including a running approach and a two metre school fence',()=>{
 for(const kind of ['fence','school','railing','guard_rail']){
  for(const moving of [false,true]){
   const {g,p,advance}=street(),z=moving?3.2:.81
   g.city.addBarrier(-4,z,4,z,.12,kind==='school'||kind==='fence'?'wall':'metal',kind)
   if(moving)advance(.28,{...forward,run:true})
   g.jump()
   advance(.37,{...forward,run:true})
   assert.equal(g.vault?.kind,'vault')
   assert.ok(g.jumped>.31&&!g.encounter.punch())
   g.jump()
   advance(1.27)
   assert.ok(!g.vault&&!g.jumped&&p.z>=z+.68&&!g.city.obstacle(p.x,p.z,.32))
   p.yaw=Math.PI
   g.jump()
   advance(1.2)
   assert.ok(p.z<z-.65)
  }
 }
})
test('vault cannot cross walls, closed landings or water',()=>{
 for(const kind of ['facade','wall','bank','parked','wet','corner','blocked']){
  const {g,p,advance}=street()
  g.city.addBarrier(-5,.82,5,.82,.09,'wall',['facade','wall','bank'].includes(kind)?kind:'fence')
  if(kind==='parked')g.park([{x:0,z:2.5,yaw:0}])
  if(kind==='wet')g.wet=()=>true
  if(kind==='corner')g.city.addBarrier(.14,.78,.14,3,.07,'wall','fence')
  if(kind==='blocked')g.city.addBarrier(-4,1.72,4,1.72,.09,'wall','fence')
  g.jump()
  advance(1.25,forward)
  assert.ok(!g.vault&&!g.jumped&&p.z<.82,kind)
 }
})
test('if the landing closes after takeoff the player drops back onto the near side',()=>{
 const {g,p,advance}=street()
 g.city.addBarrier(-5,.85,5,.85,.1,'wall','fence')
 g.jump();advance(.22)
 assert.ok(g.vault)
 g.park([{x:0,z:3.47,yaw:0}])
 advance(1.1)
 assert.ok(!g.vault&&!g.jumped&&p.z<.3)
})

test('a shopper can defend themselves, startle a visible witness and resume errands',()=>{
 const {f,add,advance,g}=street()
 const shopper=add(0,1.05),witness=add(2,1.7),distant=add(14,1.7)
 shopper.shopping=true
 assert.ok(f.punch())
 advance(.24)
 assert.ok(witness.startled>g.time)
 assert.ok(!witness.fight&&!distant.startled)
 advance(1.15)
 assert.equal(f.health,88)
 assert.ok(shopper.fight)
 advance(6)
 assert.ok(!shopper.fight&&shopper.rejoining)
 assert.ok(witness.startled<g.time)
})
test('a wall prevents a witness reaction and ends a civilian pursuit',()=>{
 const {f,add,advance,g}=street()
 const a=add(0,1.2),behind=add(2,1.2)
 g.city.addBarrier(1,-4,1,6,.12,'wall')
 f.punch()
 advance(.28)
 assert.ok(a.fight&&!behind.startled)
 g.city.addBarrier(-2,.55,2,.55,.12,'wall')
 advance(1.8)
 assert.equal(f.health,100)
 assert.ok(!a.fight&&a.rejoining)
})
