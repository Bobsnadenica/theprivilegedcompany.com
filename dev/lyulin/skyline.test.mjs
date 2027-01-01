import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ShapeUtils} from '../wreckshift/vendor/three.module.min.js'
import {cityData,architecture} from './streetscape.js'
import {roofStructure} from './buildings.js'
import {roofFrame,pitchFaces} from './roofing.js'
import {carriageway,turnPaint} from './lanes.js'
import {projection} from './birdseye.js'
import {mappedCourts} from './pasteur.js'

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const raw=load('district'),features=load('features'),detail=load('streetscape')
const data=cityData(raw,features,null,load('shops'),detail)
const [blocks,facts]=architecture(data)
const model={blocks,facts}
const structures=blocks.map((_,i)=>roofStructure(model,i))

test('The city overlay preserves the source and only supplements missing heights and uses',()=>{
 assert.equal(raw.blocks.length,6381)
 assert.equal(detail.city.asOf,'2019-01-01')
 assert.equal(Object.keys(detail.city.hints).length,960)
 assert.equal(Object.values(detail.city.hints).filter(([level])=>level).length,936)
 for(const [id,[level,kind]] of Object.entries(detail.city.hints)){
  const original={...features.facts[id],...detail.extra[id]}
  if(level)assert.ok(!original.levels&&!original.height&&level<=30&&level>0)
  if(kind)assert.equal(original.kind||'yes','yes')
  assert.equal(data.facts[id].levelHint,level)
  assert.equal(data.facts[id].model,kind)
  assert.equal(features.facts[id]?.levelHint,undefined)
 }
 const stepped=structures.filter(s=>s.fact.footprint===2754)
 assert.deepEqual(stepped.map(s=>s.floors),[6,7,7,8,8])
 assert.ok(stepped.every(s=>s.fact.ref==='815'))
 for(const [id,wings] of Object.entries(detail.city.wings)){
  assert.ok(!detail.sections[id])
  const base=roofStructure(data,id)
  const parts=structures.filter(s=>s.fact.footprint===Number(id))
  assert.equal(parts.length,wings.length)
  assert.ok(Math.abs(parts.reduce((v,s)=>v+s.area,0)-base.area)<1)
  assert.equal(parts.reduce((v,s)=>v+(s.fact.entrances?.length||0),0),base.fact.entrances?.length||0)
 }
})

test('Godech sections retain individual rooflines and the shop at 805 has a single entrance',()=>{
 assert.equal(Object.values(data.facts).filter(f=>f.godech).length,12)
 assert.deepEqual(data.godech.map(view=>view.id),['godech-metro','godech-805','godech-812','godech-883'])
 const row=[2277,3043,2275].map(id=>structures.find(s=>s.fact.footprint===id))
 assert.deepEqual(row.map(s=>s.floors),[5,7,5])
 assert.ok(row.every(s=>s.home&&!s.panel))
 assert.ok(architecture(data)[2].some(s=>s.id==='n6248836503'))
 for(const [ref,floors] of Object.entries({
  '803':[8,8,7,7,6],'805':[7,8,8,9,9],'806':[7,8,8,7,8,8],
  '811':[8,7,6,6],'812':[6,7,7,8,9,9],'812П':[8]
 })){
  const parts=structures.filter(s=>s.fact.ref===ref)
  assert.deepEqual(parts.map(s=>s.floors),floors,ref)
  assert.ok(parts.every(s=>s.fact.colour&&s.fact.roofColour&&s.fact.gallery))
  if(parts.length>1)assert.ok(new Set(parts.map(s=>s.fact.gallery)).size>1,ref)
  if(parts.length>1)assert.ok(new Set(parts.map(s=>s.fact.look.trim)).size>1,ref)
 }
 const shops=architecture(data)[2].filter(s=>s.id==='n4512834989')
 assert.equal(shops.length,1)
 assert.ok(facts[shops[0].block].shopFront)
})

function checkPitch(s){
 const frame=roofFrame(s.points,s.sides[s.main])
 let area=0
 pitchFaces(frame,ShapeUtils.triangulateShape(s.points,[]),s.pitch,s.rise,(poly,n,end)=>{
  assert.ok(n.every(Number.isFinite))
  for(const [x,z,y] of poly)assert.ok(Number.isFinite(x+z+y)&&y>=0&&y<=s.rise+.0001)
  if(end)return
  let sum=0
  for(const [i,[u,v]] of poly.entries()){
   const [x,z]=poly[(i+1)%poly.length]
   sum+=u*z-v*x
  }
  area+=Math.abs(sum)*.5
 })
 assert.ok(Math.abs(s.area-area)<.001,'roof projection '+s.fact.footprint+' '+s.pitch+' '+s.area+' vs '+area)
}
test('Roof planes cover the footprint once, including pitched L-shapes and barrel roofs',()=>{
 let pitches=0
 for(const s of structures){
  assert.ok(s.top>0&&Number.isFinite(s.top)&&s.floors>=1&&s.area>0)
  if(s.rise){checkPitch(s);pitches++}
 }
 assert.ok(pitches>400)
 for(const roof of ['gabled','hipped','round','pyramidal']){
  checkPitch(roofStructure({blocks:[[0,2,54,1,1,14,1,14,5,7,5,7,15,1,15]],facts:[{roof}]},0))
 }
})

test('Street direction, paint, extra paths and school courts reuse the original map indices',()=>{
 const {city}=detail
 assert.equal(city.links.length,47)
 assert.equal(city.paths.length,198)
 assert.equal(data.roads.length,raw.roads.length+245)
 assert.deepEqual(data.quarters,features.quarters)
 assert.equal(data.quarters.length,11)
 const [count,arrows]=['lanes','turns'].map(tag=>Array.from(data.roadInfo.values())
  .filter(q=>tag==='lanes'?q.lanes:q.along||q.against).length)
 assert.equal(count,797);assert.equal(arrows,152)
 let paths=0
 for(const [row,info] of data.roadInfo){
  const lanes=carriageway(data,row)
  if(info.lanes&&!data.metroLanes.has(row))assert.equal(lanes.count,info.lanes)
  if(info.back&&!row[1]&&!data.metroLanes.has(row))assert.equal(lanes.split,info.back)
  turnPaint(row,lanes,points=>{assert.ok(points.every(Number.isFinite));paths++})
 }
 assert.ok(paths>300)
 const straight=[10.5,0,0,0,0,0,40]
 const layout=carriageway({roadInfo:new Map([[straight,{lanes:3,back:2,along:[2],against:[2,2]}]])},straight)
 assert.equal(layout.boundary(2),1.75)
 const stems=[]
 turnPaint(straight,layout,points=>{if(points.length===4)stems.push(points.map(n=>Math.round(n*100)/100+0))})
 assert.deepEqual(stems.map(([x,z,,to])=>[x,Math.sign(to-z)]),[[-3.5,1],[0,-1],[3.5,-1]])
 assert.ok(mappedCourts(data).length>45)
})
test('Panning, rotation and ground taps round-trip at all ten neighbourhoods and the centre',()=>{
 for(const [x,z] of data.quarters){
  for(let i=0;i<4;i++){
   const {project,ground}=projection({x,z},.49+i*Math.PI/2)
   for(const p of [{x:72,z:136},{x:x+23,z:z-67}]){
    const q=ground(...project(p.x,p.z))
    assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<1e-8)
   }
  }
 }
})
