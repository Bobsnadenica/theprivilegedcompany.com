import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {mapping} from './coordinates.js'
import {dist,world,walk,turn} from './world.js'
import {Game} from './game.js'
import {metroLine,nearEntrance,exitPoint,enterMetro,boardMetro,moveMetro,closestDoor,metroZone,axis,gate,blockedPlatform,stairRise,trainFrame} from './metro.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit,arrive} from './transit.js'
import {makeIndex} from './places.js'
import {playparks} from './playparks.js'
import {pointQuery} from '../public-money/district.js'
import {linkPassages,beginPassage,stairAxes,depth,flight,advancePassage} from './passage.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const mobility=read('../public-money/data/mobility')
const city=world(transitData(raw,mobility))
placeTransit(city)
const project=p=>mapping([p.lat,p.lon],raw.origin)
const points=key=>mobility.layers.find(l=>l.id===key).points

test('The register and game address one physical stop per OSM node, including unnamed stops',()=>{
 assert.equal(city.transit.size,169)
 assert.equal(city.poles.length,124)
 assert.equal(city.stops.length,18)
 const codes=new Set()
 const search=makeIndex(city)
 for(const p of [...points('stops'),...points('metro')]){
  const t=city.transit.get(p.url)
  assert.ok(t,p.url)
  if(p.mode==='metro'){
   assert.ok(city.data.entrances.some(([x,z,,entry])=>entry.station===p.station&&dist({x,z},t.point)<.01))
  }else if(p.mode==='entrance')assert.ok(dist(project(p),t.point)<.01)
  else{
   if(p.ref){
    codes.add(p.ref)
    assert.equal(search(p.ref)[0].source.url,p.url)
    assert.equal(pointQuery('stops',p),'stop='+p.ref)
   }
   assert.ok(dist(project(p),t.point)<4,p.url)
  }
 }
 assert.equal(codes.size,140)
 const pair=['1717','1718'].map(code=>search(code)[0])
 assert.ok(dist(...pair.map(t=>t.point))>130)
 assert.ok(pair.every(t=>t.bg.includes('Община Люлин')))
 assert.equal(transitData(raw,{date:'2000-01-01'}),raw)
})
test('Every tram stop can be reached and boarded independently on the playable line',()=>{
 const game=new Game(city)
 for(const t of city.transit.values()){
  assert.ok(arrive(game,t),t.bg)
  assert.ok(dist(game.person,t.point)<12,t.bg)
  if(!t.stop)continue
  assert.ok(['tram','board'].includes(game.action?.key),t.bg)
  game.interact()
  assert.equal(game.ride,game.tram)
  assert.ok(Math.abs(game.tram.s-t.stop.s)<10,t.bg)
 }
})
test('The game renders play equipment inside all 76 mapped public playgrounds',()=>{
 playparks(new Scene(),city,true)
 const set=new Map(city.playgroundViews.map(p=>[p.id,p]))
 assert.equal(set.size,76)
 for(const p of points('playgrounds')){
  const id=Number(p.url.split('/').at(-1))
  assert.ok(set.has(id),p.url)
  assert.ok(dist(project(p),set.get(id))<6,p.url)
  assert.equal(pointQuery('playgrounds',p),'point=playgrounds-'+id)
 }
})

test('All mapped metro entrances keep a distinct address, approach and walkable exit',()=>{
 const line=metroLine(city),game=new Game(city)
 assert.deepEqual(line.map(s=>s.name),['Сливница','Люлин','Западен парк'])
 const mapped=points('metro').filter(t=>t.mode==='entrance')
 const doors=line.flatMap(s=>s.doors).filter(d=>!d.source.model)
 assert.equal(line.flatMap(s=>s.doors).filter(d=>d.source.model).length,2)
 assert.equal(doors.length,24)
 assert.deepEqual(new Set(doors.map(d=>d.source.url)),new Set(mapped.map(p=>p.url)))
 for(const s of line){
  assert.equal(new Set(s.doors.map(d=>d.label)).size,s.doors.length)
  for(const d of s.doors){
   assert.equal(d.source.station,s.name)
   assert.equal(d.ref,d.source.ref)
   assert.equal(nearEntrance(line,d),d)
   const q=exitPoint(game,d)
   assert.ok(q&&dist(q,d)<11,d.source.url)
   assert.ok(!city.obstacle(q.x,q.z,.6)&&!city.blocks(q.x,q.z,.6))
   const street=city.street(q.x,q.z)
   assert.ok(street.d>=street.w/2+.6)
   assert.equal(nearEntrance(line,q),d)
  }
 }
 assert.equal(nearEntrance(line,{x:0,z:0}),undefined)
})
test('Walk through a hall, climb its stairs and take the metro in both directions',()=>{
 const line=metroLine(city)
 for(const s of line){
  const first=s.doors[0],hall=enterMetro(first)
  const move=(go,steer,time)=>{
   for(let i=0;i<Math.round(time*60);i++)moveMetro(hall,{go,steer,run:false},1/60)
  }
  assert.equal(metroZone(hall),'tickets')
  assert.equal(hall.ticket,'outside')
  move(1,0,1.7)
  assert.equal(hall.ticket,'issued')
  move(1,0,1.4)
  assert.equal(metroZone(hall),'barrier')
  assert.equal(hall.ticket,'inside')
  const stairs={...hall,x:axis+3}
  assert.ok(blockedPlatform(s,axis+.75,s.edge+gate))
  move(1,0,1.7)
  assert.equal(metroZone(hall),'escalator')
  const high=stairRise(s,hall.z)
  move(0,0,2)
  assert.ok(stairRise(s,hall.z)<high)
  move(0,0,6)
  assert.equal(metroZone(hall),'platform')
  for(let i=0;i<17;i++)moveMetro(stairs,{go:1,steer:0},.1)
  assert.equal(metroZone(stairs),'stairs')
  const standing=stairs.z
  moveMetro(stairs,{go:0,steer:0},.5)
  assert.equal(stairs.z,standing)
  for(let i=0;i<40;i++)moveMetro(stairs,{go:1,steer:0},.1)
  assert.equal(metroZone(stairs),'platform')
  move(1,0,3)
  assert.ok(s.bays.includes(closestDoor(hall)))
  assert.equal(boardMetro(hall,s),false)
  for(const dest of line.filter(d=>d!==s)){
   assert.equal(boardMetro(hall,dest),true)
   assert.equal(boardMetro(hall,s),false)
   const before=hall.x
   move(0,1,.4)
   assert.equal(before,hall.x)
   assert.equal(hall.station,s)
   move(0,0,hall.ride.duration)
   assert.equal(hall.station,dest)
   assert.equal(hall.ride,null)
   assert.equal(closestDoor(hall).station,dest)
   assert.ok(boardMetro(hall,s,true))
   move(0,0,.4)
   assert.equal(hall.station,s)
  }
 }
})


test('all six trips use a validated ticket, stop in order and open only at a platform',()=>{
 const line=metroLine(city)
 assert.deepEqual(line.map(s=>s.name),['Сливница','Люлин','Западен парк'])
 for(const from of line)for(const to of line){
  if(from===to)continue
  for(const z of [-58,0,58]){
   const hall={...enterMetro(from.doors[0]),z}
   assert.equal(boardMetro(hall,to),false)
   hall.ticket='inside'
   assert.ok(boardMetro(hall,to))
   const {ride}=hall
   assert.equal(ride.door,closestDoor(hall).at)
   const stops=[],stages=[]
   for(let t=0;t<ride.duration;t+=.025){
    const f=trainFrame({...ride,elapsed:t})
    assert.ok(f.open>=0&&f.open<=1&&Number.isFinite(f.z))
    if(f.open>0)assert.equal(f.z,0)
    if(f.stage==='travel')assert.equal(f.open,0)
    if(stages.at(-1)!==f.stage)stages.push(f.stage)
    if(['stop','exit'].includes(f.stage)&&!stops.includes(f.station))stops.push(f.station)
   }
   const via=Math.abs(from.index-to.index)===2
   assert.deepEqual(stages,via?['board','travel','stop','travel','exit']:['board','travel','exit'])
   assert.deepEqual(stops,via?[line[1],to]:[to])
   assert.equal(moveMetro(hall,{},ride.duration),true)
   assert.equal(hall.station,to)
   assert.equal(hall.z,ride.door)
   assert.equal(blockedPlatform(to,hall.x,hall.z),false)
   assert.equal(boardMetro(hall,from,true),true)
   assert.equal(trainFrame(hall.ride).dim,0)
   assert.equal(moveMetro(hall,{},.4),true)
  }
 }
})

function passageWorld(){
 const axis=stairAxes(city.data.stairways)
 const line=metroLine(city)
 for(const d of line.flatMap(s=>s.doors))d.yaw=axis(d.source)
 const links=linkPassages(line)
 assert.equal(links.length,13)
 assert.equal(new Set(links.flatMap(route=>[route.a,route.b])).size,26)
 return links
}

test('Walking straight crosses all mapped underpasses both ways without an action key',()=>{
 const links=passageWorld()
 const g=new Game({...city,passages:links})
 g.cars=g.traffic=[]
 for(const path of links){
  assert.equal(path.a.station,path.b.station)
  assert.ok(path.length>flight*2+10)
  assert.ok(dist(path.sample(0),path.a)<.001)
  assert.ok(dist(path.sample(path.length),path.b)<.001)
  assert.ok(Math.abs(turn(path.sample(path.length).yaw,path.b.yaw+Math.PI))<.001)
  assert.equal(path.sample(path.length/2).y,-depth)
  for(const d of [path.a,path.b]){
   const to=d===path.a?path.b:path.a
   g.resetWalk()
   const p=g.person
   const start=walk(d,d.yaw,-.035)
   Object.assign(p,start,{yaw:d.yaw,strideYaw:d.yaw})
   let look=d.yaw,lowest=0
   for(let i=0;i<2400&&!g.crossed;i++){
    const prev={x:p.x,z:p.z}
    g.foot(1/60,{go:1,steer:0,run:true},look)
    look+=g.cameraTurn
    assert.ok(dist(prev,p)<.12,'No change of scene or jump in position')
    assert.ok(!g.passage?.platform)
    if(g.passage)lowest=Math.min(lowest,path.sample(g.passage.s).y)
   }
   assert.equal(lowest,-depth)
   assert.ok(g.crossed===to,d.source.url)
   assert.ok(dist(p,to)<.1)
   assert.ok(Math.abs(turn(look,to.yaw+Math.PI))<.0001)
  }
 }
})

test('Corridor walls, deliberate platform turns and walking back to the same exit',()=>{
 const path=passageWorld()[0],p={yaw:0}
 const trip=beginPassage(path.a,flight+1)
 advancePassage(trip,p,path.sample(trip.s).yaw-Math.PI/2,1.3)
 assert.ok(trip.side<1.04&&!trip.platform)
 trip.s=path.length/2
 advancePassage(trip,p,path.sample(trip.s).yaw,.05)
 assert.ok(!trip.platform)
 advancePassage(trip,p,path.sample(trip.s).yaw-Math.PI/2,.045)
 assert.ok(trip.platform)
 const back=beginPassage(path.b,.02)
 assert.ok(advancePassage(back,p,path.b.yaw+Math.PI,.05).exit===path.b)
})

test('a late or early turn finds the ticket hall without snapping across the wall',()=>{
 const path=passageWorld().find(({inward})=>!inward)
 for(const offset of [-2,1.94]){
  const p={yaw:0},trip=beginPassage(path.a,path.length/2+offset)
  for(let i=0;i<60&&!trip.platform;i++){
   const before=trip.s
   advancePassage(trip,p,path.sample(trip.s).yaw-Math.PI/2,.055)
   assert.ok(Math.abs(trip.s-before)<.056)
   if(Math.abs(trip.s-path.length/2)>1.04)assert.ok(!trip.platform)
  }
  assert.ok(trip.platform)
 }
})
