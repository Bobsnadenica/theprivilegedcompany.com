import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {world} from './world.js'
import {sidewalkPlan,stampWalks,tileIndex,pathFinish,surface,crossingEdges,stairApron} from './sidewalks.js'

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const district=load('district'),features=load('features')
const city=world({...district,...features})
const plan=sidewalkPlan(city,()=>{})
const packed=(p,id)=>p.frames[4*id+3]
const material=(p,id)=>Math.floor(packed(p,id)/8)%8

test('pedestrian finishes and kerb tags are tied to the correct OSM road class and snapshot',()=>{
 assert.equal(features.timestamp,district.timestamp)
 let known=0
 for(const [i,t] of Object.entries(features.walkways)){
  const r=district.roads[i]
  assert.ok(r[0]<4&&!features.surfaces[i])
  const {kind,width}=pathFinish(r,t)
  assert.ok(width>0&&width<8)
  if(t.surface)known++
  if(t.surface==='asphalt')assert.equal(kind,surface.asphalt)
  if(t.surface==='paving_stones')assert.equal(kind,surface.block)
  if(['dirt','ground','unpaved','mud','grass','gravel'].includes(t.surface))assert.equal(kind,surface.earth)
  if(t.width)assert.equal(width,t.width)
 }
 assert.equal(known,1192)
 for(const i in features.kerbs)assert.ok(district.roads[i][0]>=4)
 assert.equal(pathFinish([1.8]).kind,surface.slab)
})
test('all street frames are finite, perpendicular and fit their two-byte lookup',()=>{
 const {frames,bands}=plan
 assert.ok(bands.length>20000&&bands.length<65536)
 assert.equal(frames.length%2048,0)
 assert.ok(frames.every(Number.isFinite))
 for(const b of bands){
  const k=b.id*4,second=k+frames.length/2
  const x=frames[k],z=frames[k+1]
  assert.ok(Math.abs(Math.hypot(x,z)-1)<1e-6)
  assert.ok(Math.abs(b.x*x+b.z*z-frames[k+2])<.001)
  assert.ok(Math.abs(b.u*x+b.v*z-frames[k+2])<.001)
  assert.ok(Math.abs(frames[second+1]-frames[second]-Math.hypot(b.x-b.u,b.z-b.v))<.001)
  assert.ok(Math.abs(packed(plan,b.id)%8-b.width)<.001)
 }
})
test('a pavement tagged on one side never mirrors onto the other or onto a crossing',()=>{
 const data={roads:[[7,0,0,0,0,0,80],[1.8,0,0,-6,9,6,9]],streets:[''],
  kerbs:{0:{left:'no',right:'asphalt'}},walkways:{1:{footway:'crossing'}}}
 const p=sidewalkPlan({data},()=>{})
 assert.equal(p.bands.length,1)
 assert.equal(material(p,1),surface.asphalt)
 assert.ok(p.bands[0].x<0)
})
test('the metro starts on the paved apron on both rendering budgets and recycled tiles keep no old IDs',()=>{
 for(const n of [384,512]){
  const buffer=new Uint8Array(n*n*4)
  stampWalks(plan.bands,buffer,n,178,178,-178)
  const k=4*(Math.floor((247.46-178)*n/178)+n*Math.floor((178-23.76)*n/178))
  const id=buffer[k]+256*buffer[k+1]
  assert.ok(id>255)
  assert.equal(material(plan,id),surface.guide)
  assert.ok(buffer[k+2]||buffer[k+3])
  stampWalks(plan.bands,buffer,n,178,1e5,1e5)
  assert.ok(!buffer.some(Boolean))
 }
 assert.equal(stairApron({w:4.5,d:4}),null)
})
test('diagonal routes stay aligned across adjacent terrain tiles, including negative coordinates',()=>{
 const p=sidewalkPlan({data:{roads:[[1.8,0,0,-90,-110,90,-70]],streets:[],walkways:{0:{surface:'asphalt'}}}},()=>{})
 const n=384,buf=new Uint8Array(n*n*4)
 for(const x of [-178,0]){
  stampWalks(p.bands,buf,n,178,x,-178)
  for(let i=1;i<90;i++){
   const u=x===0?i:-i,v=-90+u*2/9
   const k=4*(Math.floor((u-x)*n/178)+n*Math.floor((v+178)*n/178))
   assert.equal(material(p,buf[k]+256*buf[k+1]),surface.asphalt)
  }
 }
})
test('each kerb drops at the crossing and explicit missing tactile paving is respected',()=>{
 const edges=crossingEdges({junctions:[{cross:true,x:0,z:0,w:8,yaw:0}],
  data:{walkways:{0:{tactile_paving:'no'}},roads:[[1.8,0,0,-5,0,-3,0]]}})
 for(const x of [-4.08,4.08]){
  assert.equal(edges.height({x,z:0}),0)
  assert.equal(edges.height({x,z:3}),1)
  assert.equal(edges.tactile({x,z:0}),x>0)
 }
 assert.equal(edges.height({x:12,z:0}),1)
})

test('indexed pavement masks match the complete painter on seams and negative tiles',()=>{
 const shapes=[{l:0,r:178,t:-178,b:0},{l:-2,r:0,t:-2,b:1}]
 for(const n of [384,512]){
  const index=tileIndex(shapes,plan.bands,178,n)
  const a=new Uint16Array(n*n*4),b=new Uint16Array(a.length)
  for(const [x,z] of [[0,0],[178,-178],[-178,-178],[-356,-356],[356,178],[1068,-178],[-534,712]]){
   const tile=index(x,z)
   assert.deepEqual(tile.features,shapes.filter(f=>x<=f.r&&x+178>=f.l&&z<=f.b&&z+178>=f.t))
   assert.ok(tile.bands.length<plan.bands.length/10)
   stampWalks(plan.bands,a,n,178,x,z)
   stampWalks(tile.bands,b,n,178,x,z)
   assert.equal(Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer)),0)
  }
 }
})
