import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world,dist,walk,spawn} from './world.js'
import {Game} from './game.js'

const data=JSON.parse(readFileSync(new URL('./district.json',import.meta.url)))
const city=world(data)
const idle={go:0,steer:0}
const forward={go:1,steer:0,run:true}

test('drive the first delivery straight from spawn, stop, leave and restart',()=>{
 const g=new Game(city)
 assert.equal(g.action.key,'van')
 g.interact()
 assert.equal(g.ride?.type,'van')
 const goal=g.target
 for(let f=0;f<570;f++){
  g.step(1/60,f<452?forward:{...idle,brake:true},g.player.yaw)
  if(f===200){g.interact();assert.equal(g.ride?.type,'van')}
 }
 assert.equal(g.hits,0)
 assert.equal(g.delivered,1)
 assert.ok(dist(g.player,goal)<7)
 g.interact()
 assert.equal(g.ride,null)
 g.restart()
 assert.equal(g.delivered,0)
 assert.equal(g.elapsed,0)
 assert.equal(dist(g.player,spawn),0)
})

test('complete all seven deliveries using the actual route, movement, jumping, braking and traffic',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 assert.equal(g.goals.length,7)
 for(const [index,goal] of g.goals.entries()){
  const path=city.routes(goal)(g.player)
  assert.ok(path.length>2)
  for(const node of path){
   let frames=0
   while(dist(g.player,node)>1&&frames<1200){
    const p=g.player
    if(frames%35===25)g.jump()
    g.step(1/30,forward,Math.atan2(node.x-p.x,node.z-p.z))
    frames++
   }
   assert.ok(frames<1200,'Unreachable route node on leg '+(index+1))
  }
  for(let f=0;f<20;f++)g.step(1/30,idle,0)
  assert.equal(g.delivered,index+1)
 }
 assert.equal(g.done,true)
 assert.equal(g.target,undefined)
 const time=g.elapsed
 g.step(1/30,forward,0)
 assert.equal(g.elapsed,time)
 assert.deepEqual(events,[...Array(6).fill('deliver'),'finish'])
})

test('drive both ways and earn each tram stamp once',()=>{
 const events=[]
 const g=new Game(city,key=>events.push(key))
 g.travel('tram')
 assert.equal(g.ride.type,'tram')
 for(let f=0;f<30*500&&g.stamps.size<9;f++){
  const t=g.tram
  const stop=city.stops.filter(s=>!g.stamps.has(s.name)&&(s.s-t.s)*t.dir>=-9).sort((a,b)=>(a.s-b.s)*t.dir)[0]
  const brake=stop&&(stop.s-t.s)*t.dir<t.speed**2/26+4
  g.step(1/30,{...forward,brake},t.yaw)
 }
 assert.equal(g.stamps.size,9)
 assert.ok(events.includes('turn'))
 assert.equal(events.at(-1),'tramDone')
 assert.equal(g.delivered,0)
})

test('dogs are off the road and petting the same dog counts once',()=>{
 const g=new Game(city)
 assert.equal(g.dogs.length,5)
 for(const [index,dog] of g.dogs.entries()){
  const road=city.street(dog.x,dog.z)
  assert.ok(road.d>=road.w/2)
  assert.ok(!city.blocks(dog.x,dog.z,.5))
  Object.assign(g.person,walk(dog,dog.yaw,1.3))
  assert.equal(g.action.key,'pet')
  g.interact()
  for(let i=0;i<55;i++)g.step(1/30,idle,0)
  g.interact()
  assert.equal(g.dogs.filter(d=>d.met).length,index+1)
  for(let i=0;i<55;i++)g.step(1/30,idle,0)
 }
})

test('map transport uses current position when switching directly from a car',()=>{
 const g=new Game(city)
 const car=g.cars.find(c=>dist(c,city.stops.at(-1))<170)
 assert.ok(car)
 g.enter(car)
 const s=city.track.closest(car.x,car.z).s
 g.travel('tram')
 const nearest=Math.min(...city.stops.map(stop=>Math.abs(stop.s-s)))
 assert.equal(Math.abs(g.player.s-s),nearest)
 g.travel('van')
 assert.equal(g.player.type,'van')
 g.travel('home')
 assert.ok(!g.ride)
 assert.equal(g.action.key,'van')
})
