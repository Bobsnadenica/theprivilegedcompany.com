import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {world,dist} from './world.js'
import {transitData,placeTransit} from './transit.js'
import {metroLine,enterMetro,boardMetro,moveMetro,platformEnd,platformGuide} from './metro.js'
import {linkPassages,stairAxes,beginPassage,advancePassage,nearStall,fromPlatform,passageGuide} from './passage.js'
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

// Drive the same movement functions as the game, including each seam.
// A transition must not skip the space between neighbouring pavements.
function through(trip,angle,until){
 const person=trip.path.sample(trip.s,trip.side)
 for(let i=0;i<2600;i++){
  const before={...person}
  const {exit,delta}=advancePassage(trip,person,angle,.08)
  angle+=delta
  assert.ok(dist(before,person)<.14,'jump at '+trip.path.end.toward+' '+trip.s)
  if(exit||until())return exit
 }
 assert.fail('blocked near '+trip.path.end.toward+' '+trip.s)
}
test('walk from each platform end to every street and back through all seven physical links',()=>{
 const seen=new Set(),links=new Set()
 for(const station of line){
  assert.equal(station.ends.length,2)
  for(const end of station.ends)for(const d of end.doors){
   const {trip,yaw}=fromPlatform(end)
   assert.equal(trip.path,end.paths[0])
   while(trip.path!==d.passage){
    const link=trip.path.outward
    assert.ok(link)
    links.add(link)
    const angle=trip.path.sample(trip.s).yaw+Math.PI/2
    through(trip,angle,()=>trip.path===link)
    const guide=passageGuide(trip,angle)
    assert.equal(guide.station,station)
    assert.ok(guide.hint.includes(link.outer.label))
    through(trip,angle,()=>trip.path===link.outer)
   }
   const out=trip.path.sample(trip.s).yaw+(d===trip.path.a?Math.PI:0)
   assert.ok(through(trip,out,()=>false)===d,d.label)
   const back=beginPassage(d,.2)
   through(back,d.yaw,()=>Math.abs(back.s-back.path.length/2)<.05)
   while(back.path.inward){
    const link=back.path.inward
    const angle=back.path.sample(back.s).yaw-Math.PI/2
    through(back,angle,()=>back.path===link)
    through(back,angle,()=>back.path===link.inner)
   }
   through(back,yaw+Math.PI,()=>back.platform)
   assert.ok(back.path.end===end)
   seen.add(d.source.model||d.source.url)
  }
 }
 assert.equal(links.size,7)
 assert.equal(seen.size,26)
})
test('walk the island from either end and board a train from a clear aisle',()=>{
 for(const station of line){
  for(const start of station.ends){
   const h=enterMetro(start.doors[0])
   const finish=station.ends.find(e=>e!==start)
   const dest=line.find(s=>s!==station)
   assert.equal(boardMetro(h,dest,true),false)
   const forward={go:1,steer:0,run:true}
   for(let j=0;j<142;j++)moveMetro(h,forward,.1)
   assert.ok(platformGuide(h).includes(finish.toward))
   const rider={...h}
   assert.ok(boardMetro(rider,dest,true))
   assert.ok(moveMetro(rider,{},.5))
   assert.ok(!rider.ride&&rider.station===dest&&rider.z===0)
   for(let j=0;j<158;j++)moveMetro(h,forward,.1)
   assert.ok(Math.abs(h.z)>station.end-.61&&platformEnd(h)===finish)
   assert.equal(h.ticket,'out')
   assert.equal(boardMetro(h,dest,true),false)
  }
 }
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
 assert.equal(localVoice([female,male],'Съседката'),undefined)
 assert.equal(localVoice([female,{...male,localService:false}],'Дядо Гошо'),undefined)
 for(const [key,limit] of [['Кво снимаш',1.72],['Снимам те',3.1],['Знам си',3.85],['НЯМАШ ПРАВО',2.72],['ТОВА Е ПОСЕГАТЕЛСТВО',3.35],['ЩЕ ТЕ ОСЪДЯ',2.73],['Аз съм за',2.24],['Тук си',3.57],['Я дай',2.86]]){
  const voice=shout(key)
  assert.ok(voice.length>rate&&voice.length/rate<limit,key)
  assert.ok(voice.every(x=>Number.isFinite(x)&&Math.abs(x)<.93)&&voice.some(x=>x>.25))
 }
})

test('each crossing has four distinct counters, a clear through route and no phantom exits',()=>{
 assert.equal(city.passages.length,13)
 assert.equal(city.data.entrances.length,24)
 assert.equal(city.data.stairways.filter(d=>d[3].model).length,2)
 for(const path of city.passages){
  assert.ok(path.a.end===path.b.end&&path.a.end===path.end)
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
    const turn=beginPassage(origin,center)
    advancePassage(turn,{yaw},yaw+(turn.forward?0:Math.PI),.14)
    assert.ok(!turn.platform&&turn.path===path)
    advancePassage(turn,{yaw},yaw+dir*Math.PI/2,1.12)
    const link=dir<0?path.inward:path.outward
    assert.ok(turn.path===(link||path))
    assert.equal(!!turn.platform,!link&&dir<0)
   }
  }
 }
})

test('twin station walks and paired exits join in both directions without touching the ticket gate',()=>{
 let count=0
 for(const station of line){
  assert.equal(station.walkways.filter(w=>w.through).length,2)
  for(const link of station.walkways){
   count++
   for(const start of [true,false]){
    const path=start?link.inner:link.outer,dest=start?link.outer:link.inner
    const at=start?link.from:link.to,k=start?link.entry:1
    assert.ok(path.stalls.every(w=>w.side!==k||Math.abs(at-w.center)>w.width/2+1.6))
    const trip=beginPassage(path.a,at+.46)
    const yaw=path.sample(at).yaw-k*Math.PI/2
    through(trip,yaw,()=>trip.path===link)
    const view=passageGuide(trip,yaw)
    assert.equal(view.station,station)
    assert.ok(view.hint.includes(dest.label))
    const tangent=link.sample(trip.s).yaw+(start?0:Math.PI)
    through(trip,tangent,()=>trip.path===dest)
    assert.ok(!trip.platform)
    assert.ok(Math.abs(trip.s-(start?link.to:link.from))<1)
   }
  }
 }
 assert.equal(count,20)
})
