import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {world,walk,project} from './world.js'
import {Game} from './game.js'
import {streetLife} from './street-life.js'
import {municipalContainer} from './container.js'

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const data=cityData(load('district'),load('features'),null,load('shops'),load('streetscape'))
function populate(city){
 const parts=[]
 streetLife(city,(x,z)=>{
  const add=kind=>add.part.items.push(kind)
  parts.push(add.part={x,z,items:[]})
  return add
 },{shapes:0,poles:1,shade:2,containers:3})
 return parts
}
test('visible street fixtures block walking and every large bin clears all district roads',()=>{
 const city=world(data)
 const parts=populate(city)
 assert.ok(city.bins.length>100)
 for(const {x,z,barrier,items} of parts){
  assert.ok(items.length)
  assert.ok(barrier)
  assert.equal(city.obstacle(x,z,.32)?.segment,barrier)
 }
 const bins=parts.filter(p=>p.barrier.surface==='bin')
 assert.equal(bins.length,city.bins.length)
 const roads=data.roads.filter(r=>r[0]>=4)
 for(const [i,{x,z,bin,yaw}] of city.bins.entries()){
  assert.equal(bins[i].barrier,bin)
  const isSteel=bins[i].items.includes(3)
  assert.equal(city.obstacle(x,z,.32,true)?.segment,bin,'no jumping into a container')
  const radius=isSteel?.92:.57
  // Independently check all road edges, including the ones that don't
  // have the nearest centreline or aren't part of the routing network.
  for(const road of roads){
   const min=road[0]/2+radius
   for(let j=5;j<road.length;j+=2){
    const a=road[j-2],b=road[j-1],c=road[j],d=road[j+1]
    if(x<Math.min(a,c)-min||x>Math.max(a,c)+min||z<Math.min(b,d)-min||z>Math.max(b,d)+min)continue
    assert.ok(project(x,z,a,b,c,d).d>=min)
   }
  }
  for(const side of [-1,1])for(const end of [-1,1]){
   const p=walk({x,z},yaw,end*(isSteel?.64:.38),side*(isSteel?.46:.39))
   assert.ok(city.obstacle(p.x,p.z,.32))
  }
  bin.broken=true
  assert.notEqual(city.obstacle(x,z,.32)?.segment,bin)
  bin.broken=false
  assert.equal(city.obstacle(x,z,.32)?.segment,bin)
 }
})

test('a parallel service road cannot hide a wider road under an object',()=>{
 // A five-metre lane runs next to a 20 m boulevard. Its closest edge
 // looks safe even though the bin would sit on the outer traffic lane.
 const access=[5,0,0,-12,11,12,11],avenue=[20,0,0,-12,0,12,0]
 const joined=world({...data,roads:[access,avenue],blocks:[],shops:[],businesses:[],rails:[]})
 const x=0,z=7
 assert.equal(joined.street(x,z).w,5)
 assert.equal(joined.clearKerb(x,z,.58),false)
 joined.data={...data,fixtures:[[x,z,'waste_disposal'],[x,z,'waste_basket'],[x,z,'recycling']]}
 assert.equal(populate(joined).length,0)
})

test('walk into a real bin from either side, pass through only after destruction',()=>{
 const city=world(data)
 populate(city)
 const q=city.bins.find(p=>[-1,1].every(side=>{
  const a=walk(p,p.yaw,0,side*1.35)
  return city.inside(a,2)&&!city.obstacle(a.x,a.z,.32)&&!city.blocks(a.x,a.z,.32)
 }))
 const g={city,encounter:{actors:[]},traffic:[],tram:{x:1e6,z:0},nearCars:()=>[]}
 for(const side of [-1,1]){
  const p=g.person=walk(q,q.yaw,0,side*1.35)
  const approach=()=>{for(let i=0;i<38;i++)Game.prototype.slideFoot.call(g,p,walk(p,q.yaw,0,-side*.042))}
  q.bin.broken=false
  approach()
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=q.bin.radius+.31)
  q.bin.broken=true
  approach()
  assert.ok(((p.x-q.x)*Math.cos(q.yaw)-(p.z-q.z)*Math.sin(q.yaw))*side>.22)
 }
})

test('instanced steel bin fits its player collision envelope and rests on the pavement',()=>{
 const geometry=municipalContainer()
 geometry.computeBoundingBox()
 assert.ok(Math.abs(geometry.boundingBox.min.y)<.015)
 assert.ok(geometry.boundingBox.max.y>1.24&&geometry.boundingBox.max.y<1.31)
 const p=geometry.attributes.position
 assert.equal(p.count,geometry.attributes.color.count)
 for(let i=0;i<p.count;i++){
  const d=project(p.getX(i),p.getZ(i),0,-.31,0,.31).d
  assert.ok(d<.49+.32)
 }
})
