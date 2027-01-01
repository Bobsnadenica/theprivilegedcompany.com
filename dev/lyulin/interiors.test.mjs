import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world} from './world.js'
import {cityData} from './streetscape.js'
import {retailDirectory,nearStore,walkingIn,roomFor,blocked,moveInside,nearGate} from './interiors.js'
import {shopTerms,shopMatcher,categoryOf} from './places.js'
import {metroLine,stairRise,platformEnd,blockedPlatform,enterMetro,moveMetro} from './metro.js'

const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const data=cityData(read('district'),read('features'),null,read('shops'),read('streetscape'))
const city=world(data)
const retail=retailDirectory(data)
const forward={go:1,steer:0,run:true}
const backward={go:-1,steer:0,run:true}
function traverse(room,key,steps){
 for(let i=0;i<steps;i++){
  const gate=moveInside(room,key,.1)
  if(gate)return gate
 }
}

test('Mapped shops use their own or a shared entrance. Map pins and fuel canopies stay outdoors',()=>{
 const eligible=[...data.shops,...data.businesses].filter(s=>!s.pinOnly&&!s.canopy)
 assert.equal(retail.places.size,eligible.length)
 for(const site of eligible){
  const place=retail.places.get(site.id)
  assert.equal(place.site,site)
  assert.ok(place.door)
  const room=roomFor(place)
  assert.ok(!blocked(room,room.x,room.z),place.name)
  assert.equal(traverse(room,backward,10)?.type,'exit',place.name)
 }
 for(const d of retail.entrances){
  assert.equal(retail.places.get(d.place.site.id),d.place)
  const p={x:d.x+d.nx,z:d.z+d.nz}
  const near=nearStore(retail,p)
  assert.ok(near,d.place.name)
  const angle=Math.atan2(-d.nx,-d.nz)
  assert.ok(walkingIn(near,forward,angle))
  assert.ok(!walkingIn(near,backward,angle))
  assert.ok(!walkingIn(near,{go:0,steer:0},angle))
  assert.ok(!nearStore({entrances:[d]},p,()=>false))
  assert.ok(!nearStore({entrances:[d]},{x:d.x-d.nx,z:d.z-d.nz}))
 }
})
test('Aurelia sites are searchable, have public doors off the road and leave a walking aisle',()=>{
 const halls=data.businesses.filter(s=>categoryOf(s)==='casino')
 assert.equal(halls.length,6)
 const find=q=>halls.filter(s=>shopMatcher(q)(s,shopTerms(s)))
 for(const q of ['казина','игрална зала','Aurelia','аврелия','casino'])assert.equal(find(q).length,6)
 for(const q of ['казино Годеч','Сезам','Lyulin metro casino'])assert.deepEqual(find(q).map(s=>s.id),['w1149818688'])
 for(const site of halls){
  const front=nearStore(retail,site)
  assert.equal(front?.door.place.site,site)
  assert.ok(city.street(site.x,site.z).d>city.street(site.x,site.z).w/2)
  assert.ok(!city.obstacle(site.x,site.z,.46))
  assert.ok(data.fronts.every(s=>s===site||s.block!==site.block||s.front.join()!==site.front.join()))
  const room=roomFor(front.door.place)
  assert.equal(room.kind,'casino')
  assert.equal(nearGate(room),undefined)
  assert.ok(blocked(room,0,9))
  for(let z=1;z<=14;z+=.5)assert.ok(!blocked(room,3,z)&&!blocked(room,-3,z))
  assert.equal(traverse(room,backward,10)?.type,'exit')
 }
})
test('Each West Mall store opens from its floor and returns to a clear part of the gallery',()=>{
 const mall=retail.places.get('w1025184332')
 assert.equal(retail.entrances.filter(e=>e.place===mall).length,2)
 assert.equal(mall.children.length,80)
 assert.equal(mall.children.find(c=>c.name==='BILLA').floor,-1)
 assert.equal(mall.children.find(c=>c.name==='dm').floor,-1)
 const floors=[...new Set(mall.children.map(c=>c.floor))].sort((a,b)=>a-b)
 assert.deepEqual(floors,[-2,-1,0,1,2,4])
 for(const floor of floors){
  const hall=roomFor(mall,floor)
  assert.equal(traverse(hall,forward,190)?.type,'lift')
  for(const g of hall.gates.filter(g=>g.tenant)){
   assert.equal(g.tenant.floor,floor)
   const r=roomFor(mall,floor,g.tenant)
   assert.ok(!blocked(r,r.x,r.z))
   assert.equal(nearGate(r),undefined)
   assert.equal(traverse(r,backward,8)?.tenant,g.tenant)
  }
 }
})
test('The main aisle stays open and a sprint cannot clip through a display, reception or shelf',()=>{
 for(const place of retail.places.values()){
  const room=roomFor(place)
  for(const f of room.fixtures){
   assert.ok(blocked(room,f.x,f.z))
   if(f.type==='wall'||Math.abs(f.x)<1)continue
   const walker={...room,x:0,z:f.z,look:Math.sign(f.x)*Math.PI/2}
   traverse(walker,forward,23)
   assert.ok(Math.abs(walker.x)<Math.abs(f.x)-f.w/2)
  }
  if(room.kind==='market'){
   traverse(room,forward,98)
   assert.ok(room.z>room.length-2&&room.z<room.length-1)
  }
 }
})
test('Platforms have clear routes across the island and solid furniture and accessible end stairs',()=>{
 for(const station of metroLine(city)){
  assert.equal(station.furniture.some(f=>f.kind==='pillar'),station.name==='Люлин')
  for(const d of station.doors){
   const hall=enterMetro(d)
   assert.ok(stairRise(station,hall.z)>4.7)
   for(let i=0;i<55;i++)moveMetro(hall,forward,.1)
   assert.equal(stairRise(station,hall.z),0)
   hall.look+=Math.PI
   for(let i=0;i<58;i++)moveMetro(hall,forward,.1)
   assert.ok(platformEnd(hall)===d.end&&stairRise(station,hall.z)>1.5)
  }
  for(const f of station.furniture){
   assert.ok(blockedPlatform(station,f.x,f.z))
   const hall={...enterMetro(station.doors[0]),look:Math.PI/2,z:f.z,x:f.x-f.w/2-1.0}
   for(let i=0;i<18;i++)moveMetro(hall,forward,.1)
   assert.ok(hall.x<f.x-f.w/2)
  }
 }
})
