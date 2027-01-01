import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {gardenSites,frontWalk,plantBesideWalk} from './gardens.js'
import {frontDoor} from './residence.js'
import {grid,project,world,walk} from './world.js'

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const district=load('district'),detail=load('streetscape')
const data=cityData(district,load('features'),null,load('shops'),detail)
const city=world(data)
const paths=grid(24)
for(const [id,[w,,, ...xy]] of data.roads.entries()){
 const width=w<4?(data.walkways[id]?.width||w):w
 for(let i=2;i<xy.length;i+=2){
  const line=xy.slice(i-2,i+2)
  paths.add(...line,width/2+3,{line,half:width/2})
 }
}

test('Courtyard vegetation stays separate from surveyed trees and leaves clear approaches',()=>{
 assert.equal(data.trees,district.trees)
 assert.ok(data.courtyards.length>1000)
 const trunks=new Set(data.trees.map(xy=>xy.join()))
 for(const [x,z] of data.courtyards){
  assert.ok(Number.isFinite(x+z)&&city.inside({x,z},0))
  assert.ok(!trunks.has([x,z].join()))
  trunks.add([x,z].join())
  assert.ok(!city.blocks(x,z,3.55))
  for(const [a,b] of data.entrances)assert.ok(Math.hypot(x-a,z-b)>10.9)
  for(const {line,half} of paths.at(x,z))assert.ok(project(x,z,...line).d>half+1.1)
 }
})

test('All garden runs have short finite spans, stay off paths and use the same positions on phones',()=>{
 const full=[],mobile=[]
 gardenSites(data.gardens,false,full)
 gardenSites(data.gardens,true,mobile)
 assert.ok(full.length>1000)
 assert.equal(full.length,data.gardens.length)
 const kinds=new Set(data.gardens.map(r=>r[0]))
 for(const kind of [0,1,3,4])assert.ok(kinds.has(kind))
 for(const [i,p] of full.entries()){
  const {bed,x,z}=p
  assert.ok(Number.isFinite(x+z+bed.yaw)&&bed.length<=17.15)
  assert.deepEqual(bed,mobile[i].bed)
  assert.ok(mobile[i].r<=p.r)
  const [,a,b,u,v]=data.gardens[i]
  for(const [cx,cz] of [[a,b],[x,z],[u,v]]){
   for(const {line,half} of paths.at(cx,cz)){
    assert.ok(project(cx,cz,...line).d>half,'Garden over path at '+cx+','+cz)
   }
  }
 }
})

test('block 637 keeps a paved route through both halves of the hedge up to the street',()=>{
 const door=frontDoor(data.blockViews.find(s=>s.id==='block-637'))
 const route=frontWalk(door,city)
 assert.ok(route.length>7.8&&route.length<8.5)
 const end=walk(door,door.yaw,-route.length),road=city.street(end.x,end.z)
 assert.ok(road.d>=road.w/2&&road.d-road.w/2<.5)
 for(const low of [false,true]){
  const parts=[]
  gardenSites(data.gardens,low,parts)
  const hedge=parts.find(p=>p.bed.kind===0&&Math.hypot(p.x+619.25,p.z-956.5)<.1)
  assert.ok(hedge)
  const before=structuredClone(hedge),ends=[]
  plantBesideWalk(hedge,true,route,(part,near)=>{assert.ok(near);ends.push(part)})
  assert.deepEqual(hedge,before)
  assert.equal(ends.length,2)
  assert.ok(ends.every(p=>p.bed.seed===hedge.bed.seed&&p.bed.length<hedge.bed.length))
  const other=frontWalk(frontDoor(data.blockViews.find(s=>s.id==='block-625')),city)
  const restored=[]
  plantBesideWalk(hedge,true,other,p=>restored.push(p))
  assert.deepEqual(restored,[hedge])
 }
})

test('all home approaches clear planting and kerbs, including diagonal and parallel runs',()=>{
 const strips=[],index=grid(30)
 gardenSites([...data.gardens,...load('greenery').beds,...data.school.beds],false,strips)
 for(const part of strips)index.add(part.x,part.z,part.x,part.z,part.bed.length/2+19,part)
 let clipped=0
 for(const block of data.blockViews){
  const path=frontWalk(frontDoor(block),city)
  assert.ok(path.length>=0&&path.length<=14)
  for(const part of index.at(path.x,path.z)){
   let original=false
   plantBesideWalk(part,false,path,(p,near)=>{
    assert.equal(near,false)
    if(part===p)original=true
    const n=Math.ceil(p.bed.length/.15)
    for(let i=0;i<=n;i++){
     const {x,z}=walk(p,p.bed.yaw,p.bed.length*(i/n-.5))
     // Measure to the rectangular slab, including both square ends.
     const dx=x-path.x,dz=z-path.z
     const side=Math.abs(dx*path.nz-dz*path.nx),depth=dx*path.nx+dz*path.nz
     const gap=Math.hypot(Math.max(0,side-path.half),Math.max(0,-depth,depth-path.clear))
     assert.ok(gap>=(p.bed.kind===1?1.64:1.29),block.id+' planted inside door access')
    }
   })
   if(!original)clipped++
  }
 }
 assert.ok(clipped>0)
})
