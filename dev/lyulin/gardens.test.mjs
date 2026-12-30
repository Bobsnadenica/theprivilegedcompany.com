import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityData} from './streetscape.js'
import {gardenSites} from './gardens.js'
import {grid,project,world} from './world.js'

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
