import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dist,world} from './world.js'
import {Game} from './game.js'
import {cityData} from './streetscape.js'
import {transitData,placeTransit} from './transit.js'
import {board,alight,connect,servicesStep} from './service.js'
import {approachPlan,plans,nearbyPlan} from './planning.js'
const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const raw=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const city=world(transitData(raw,read('../public-money/data/mobility')))
placeTransit(city)
const feed=read('../public-money/data/services')
const permits=read('permits')
const sites=plans(city,permits)
connect(city,feed)

test('Dated GTFS codes, directions and playable roads agree',()=>{
 assert.equal(Object.keys(feed.signs).length,138)
 for(const code of ['1048','6452'])assert.ok(!feed.signs[code])
 assert.equal(new Set(city.lines.map(r=>r.id)).size,16)
 assert.equal(city.lines.flatMap(r=>r.stops).length,189)
 for(const number of ['ТБ6','ТБ7','А42','А82','А108','А111','А309','А310']){
  const pair=city.lines.filter(r=>r.label===number)
  assert.equal(pair.length,2,number)
  assert.notEqual(pair[0].terminal,pair[1].terminal)
 }
 for(const r of city.lines){
  let last=-1
  for(const stop of r.stops){
   assert.ok(stop.s>last)
   assert.ok(stop.pole.lines.includes(r.label))
   assert.ok(dist(r.sample(stop.s),stop.pole)<30,stop.code)
   last=stop.s
  }
  assert.equal(last,r.length)
  for(let i=0;i<r.length;i+=4){
   const {x,z}=r.sample(i)
   assert.ok(city.inside({x,z})&&!city.blocks(x,z,1.1),r.id+' at '+i)
  }
 }
})

test('All directions depart, take a stop request and leave the passenger at the next pole',()=>{
 for(let j=0;j<feed.lines.length;j++){
  connect(city,feed)
  const g=new Game(city),r=city.lines[j]
  assert.equal(board(g,r,r.stops.length-1),false)
  assert.ok(board(g,r,0))
  assert.equal(g.action.key,'leave')
  for(let i=0;i<110;i++)g.step(.05,{go:0,steer:0},0)
  assert.equal(g.action.key,'request')
  g.interact()
  assert.equal(g.action.key,'requested')
  for(let i=0;i<6000&&g.ride;i++){
   g.trafficTime+=.05
   servicesStep(g,.05)
  }
  assert.equal(g.ride,null,r.id)
  assert.ok(dist(g.person,r.stops[1].pole)<15,r.id)
 }
})

test('Other buses clear terminals even while the rider approaches the end of the line',()=>{
 for(let j=0;j<feed.lines.length;j++){
  connect(city,feed)
  const g=new Game(city),r=city.lines[j]
  assert.ok(board(g,r,0))
  const bus=g.ride
  for(let i=0;i<20000&&g.ride;i++){
   g.trafficTime+=.05
   servicesStep(g,.05)
  }
  assert.ok(!g.ride,r.id)
  assert.equal(bus.next,r.stops.length)
  assert.ok(dist(g.person,r.stops.at(-1).pole)<15,r.id)
 }
})

test('Each boarding location has a usable exit and a stale feed disables passenger service',()=>{
 connect(city,feed)
 const g=new Game(city)
 for(const r of city.lines)for(let i=0;i<r.stops.length-1;i++){
  assert.ok(board(g,r,i))
  alight(g)
  assert.equal(g.ride,null,r.stops[i].code)
 }
 connect(city,{...feed,map:'1900-01-01'})
 assert.equal(city.lines.length+city.buses.length+city.routesByStop.size,0)
 connect(city,feed)
})

test('Permit evidence stays separate from mapped works and each site is reachable',()=>{
 const records=sites.filter(p=>p.parcel)
 assert.equal(records.length,35)
 const works=records.filter(q=>q.started)
 assert.equal(works.length,1)
 assert.equal(works[0].parcel,'68134.4357.560')
 assert.equal(works[0].uncertain,false)
 assert.match(works[0].register,/trRURZ_5Rjg/)
 assert.equal(sites.find(p=>p.hall).way,1284715044)
 assert.equal(sites.filter(p=>p.way).length,30)
 assert.equal(new Set(sites.map(p=>p.id)).size,sites.length)
 assert.ok(records.find(p=>p.id==='68134.4357.577').uncertain)
 assert.equal(records.filter(p=>!p.uncertain).length,18)
 city.plans=sites
 const q=records.find(p=>!p.uncertain)
 const [x,z]=q.ring[0]
 assert.equal(nearbyPlan(city,{x,z}).id,q.id)
 const g=new Game(city)
 for(const p of sites){
  assert.ok(approachPlan(g,p),p.id)
  assert.ok(!city.blocks(g.person.x,g.person.z,.25),p.id)
  assert.ok(!('amount' in p))
  if(p.parcel){
   assert.match(p.parcel,/^68134\.\d+\.\d+$/)
   assert.equal(new URL(p.register).origin,'https://nag.sofia.bg')
   assert.equal(new URL(p.record).origin,'https://akt16.org')
   assert.deepEqual(p.ring[0],p.ring.at(-1))
  }else assert.ok(!p.register)
 }
})
