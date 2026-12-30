import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {world} from './world.js'
import {transitData,placeTransit} from './transit.js'
import {metroLine,enterMetro,boardMetro,moveMetro} from './metro.js'
import {wing,startLobby,moveLobby,aisle,backToTrain} from './concourse.js'
import {linkPassages,stairAxes,beginPassage,advancePassage,nearStall} from './passage.js'
import {CarIndex} from './parking.js'
import {Game} from './game.js'
import {crumple} from './bodywork.js'
import {localVoice} from './sound.js'
import {shout,rate} from './shout.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
const line=metroLine(city),axis=stairAxes(city.data.stairways)
for(const d of line.flatMap(s=>s.doors))d.yaw=axis(d.source)
city.passages=linkPassages(line)

test('walk both ends of all platforms through every fork to the correct OSM pavement',()=>{
 const seen=new Set()
 for(const station of line){
  assert.equal(station.ends.length,2)
  assert.deepEqual(station.ends.map(e=>e.wings.map(w=>w.primary.length)),[[2,2],[2,2]])
  for(const end of station.ends)for(const d of end.doors){
   const h=enterMetro(end.doors[0])
   startLobby(h,h.origin)
   const p=h.lobby,b=d.route
   function go(x,z){
    for(let i=0;i<240;i++){
     if(Math.hypot(x-p.x,z-p.z)<.071)return
     const m=Math.hypot(x-p.x,z-p.z)
     const result=moveLobby(p,{go:(z-p.z)/m,steer:(x-p.x)/m,run:true},1/60)
     assert.ok(aisle(end,p.x,p.z))
     if(result)return result
    }
    assert.fail('Blocked on approach to '+d.label)
   }
   go(0,0)
   go(wing*b.area.side,0)
   assert.equal(go(b.x,b.z),d)
   const trip=beginPassage(d,7.2)
   let exit
   for(let j=0;j<82&&!exit;j++)exit=advancePassage(trip,{yaw:d.yaw+Math.PI},d.yaw+Math.PI,.1).exit
   assert.equal(exit,d)
   if(!d.source.model)seen.add(d.source.url)
   else assert.equal(d.station.name,'Сливница')
  }
 }
 assert.equal(seen.size,24)
})
test('concourse walls, return to the same platform and travelling from a lobby',()=>{
 const h=enterMetro(line[1].doors[0])
 startLobby(h,h.origin)
 const p=h.lobby
 for(let j=0;j<45;j++)moveLobby(p,{go:0,steer:1},.1)
 assert.ok(p.x<2&&aisle(p.end,p.x,p.z))
 assert.ok(!aisle(p.end,4,-3))
 assert.equal(moveLobby(p,{go:-1,steer:0,run:true},.2),'train')
 backToTrain(h)
 assert.ok(!h.lobby&&h.z===h.origin.at)
 startLobby(h,h.origin)
 assert.ok(boardMetro(h,line[2],true))
 moveMetro(h,{},.5)
 assert.ok(!h.lobby&&h.station===line[2])
})
test('spatial queries follow mobile vehicles, reset, and removal across cell boundaries',()=>{
 const a={x:1,z:0},b={x:49,z:0},idx=new CarIndex([a,b])
 assert.deepEqual(idx.around(a),[a,b])
 b.x=176;idx.update(b)
 assert.deepEqual(idx.around(a),[a])
 assert.ok(idx.around(a,230).includes(b))
 idx.remove(b)
 assert.deepEqual(idx.around(a,230),[a])
 const g=new Game(city)
 g.carIndex=new CarIndex(g.cars)
 const origin={...g.van}
 g.van.x+=300;g.carIndex.update(g.van)
 assert.ok(!g.nearCars(origin).includes(g.van))
 g.travel('home')
 assert.ok(g.nearCars(origin).includes(g.van))
})
test('progressive front deformation, one bumper per end, reduced power and a clean reset',()=>{
 const g=new Game(city),v=g.van,other=g.cars[1]
 g.enter(v)
 Object.assign(v,{x:10,z:13,yaw:0})
 Object.assign(other,{x:10,z:17.3,yaw:0})
 g.impact('vehicle',19,10,15.2,0,-1,v,other)
 assert.equal(g.shock.bumpers.length,2)
 assert.ok(g.shock.bumpers.every(part=>Math.abs(part.z-15.2)<.3))
 assert.equal(v.damage[0].bumper,1)
 assert.equal(other.damage[0].bumper,-1)
 assert.ok(!crumple(v,10,15.2,.89).broken)
 assert.ok(v.wear>.9&&v.damage.length===1)
 for(let j=0;j<37;j++)crumple(v,10+Math.cos(j),13+Math.sin(j)*2,.41)
 assert.ok(v.damage.length<=6&&v.damage.some(d=>d.bumper===1))
 g.restart()
 assert.ok(!v.wear&&!other.wear&&!v.damage&&!other.damage)
})
test('the owner and grandpa never fall back to Daria and each offline line fits its cue',()=>{
 const female={name:'Daria',lang:'bg-BG',localService:true},male={name:'Borislav',lang:'bg_BG',localService:true}
 assert.equal(localVoice([female,male],'Собственикът'),male)
 assert.equal(localVoice([female,male],'Съседката'),female)
 assert.equal(localVoice([female,{...male,localService:false}],'Дядо Гошо'),undefined)
 for(const [key,limit] of [['НЯМАШ ПРАВО',2.72],['ТОВА Е ПОСЕГАТЕЛСТВО',3.35],['ЩЕ ТЕ ОСЪДЯ',2.73],['Аз съм за',2.24],['Тук си',3.57],['Я дай',2.86]]){
  const voice=shout(key)
  assert.ok(voice.length>rate&&voice.length/rate<limit,key)
  assert.ok(voice.every(x=>Number.isFinite(x)&&Math.abs(x)<.93)&&voice.some(x=>x>.25))
 }
})

test('both directions of every tunnel have two side links, a clear through route and four distinct counters',()=>{
 assert.equal(city.passages.length,13)
 assert.equal(city.data.entrances.length,24)
 assert.equal(city.data.stairways.filter(d=>d[3].model).length,2)
 for(const path of city.passages){
  assert.equal(path.a.route.end,path.b.route.end)
  assert.equal(path.a.route.area.side,-path.b.route.area.side)
  assert.deepEqual(path.stalls.map(s=>s.index).sort(),[0,1,2,3])
  for(const origin of [path.a,path.b]){
   const trip=beginPassage(origin,path.length/2)
   const {yaw}=path.sample(trip.s)
   assert.equal(nearStall(trip),undefined)
   const center=trip.s
   for(const shop of path.stalls){
    trip.s=shop.center;trip.side=shop.side*.75
    assert.equal(nearStall(trip),shop)
    trip.side*=-1
    assert.equal(nearStall(trip),undefined)
    assert.ok(Math.abs(trip.s-center)>shop.width/2+3)
   }
   for(const dir of [-1,1]){
    trip.s=center;trip.side=0
    advancePassage(trip,{yaw},yaw+(trip.forward?0:Math.PI),.14)
    assert.ok(!trip.platform&&!trip.lobby)
    advancePassage(trip,{yaw},yaw+dir*Math.PI/2,1.12)
    assert.equal(trip.platform,dir<0)
    assert.equal(trip.lobby,dir>0)
   }
  }
 }
})
