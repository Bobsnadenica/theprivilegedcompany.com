import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {Scene} from '../wreckshift/vendor/three.module.min.js'
import {world} from './world.js'
import {cityData} from './streetscape.js'
import {roofStructure} from './buildings.js'
import {playparks} from './playparks.js'

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const district=load('district'),features=load('features'),greenery=load('greenery')
const model=cityData(district,features,null,load('shops'),load('streetscape'))
model.greenery=greenery

test('Planting and recreational surfaces match the district extract',()=>{
 assert.equal(greenery.timestamp,district.timestamp)
 for(const [index,[kind]] of Object.entries(greenery.surfaces)){
  const [key]=district.ground[index]
  assert.ok([2,3,6].includes(key))
  if(key===6)assert.match(kind,/^(playground|fitness_station)$/)
 }
 for(const [i,[kind]] of district.ground.entries()){
  if([2,3,6].includes(kind))assert.ok(greenery.surfaces[i],String(i))
 }
 const city=world(model)
 for(const [x,z] of greenery.trees){
  assert.ok(!city.blocks(x,z,1.3))
  const road=city.street(x,z)
  assert.ok(road.d>road.w/2+.5,[x,z].join())
 }
})

test('All ten neighbourhoods have varied residential facades and greenery near their map centres',()=>{
 // This is a coverage check by proximity, not a claim about cadastral boundaries.
 const all=features.quarters.map(([x,z])=>({x,z,faces:new Set(),trees:0,beds:0,props:0}))
 const closest=(x,z)=>all.reduce((a,b)=>(a.x-x)**2+(a.z-z)**2<(b.x-x)**2+(b.z-z)**2?a:b)
 for(const [x,z] of greenery.trees)closest(x,z).trees++
 for(const [,x,z] of greenery.beds)closest(x,z).beds++
 for(const [,,[,x,z]] of greenery.equipment)closest(x,z).props++
 for(let i=0;i<district.blocks.length;i++){
  const s=roofStructure(model,i)
  if(s.home)closest(s.points[0].x,s.points[0].y).faces.add(s.core)
 }
 assert.equal(all.length,11)
 for(const [i,a] of all.entries()){
  assert.ok(a.faces.size>=3&&a.trees>0&&a.beds>0&&a.props>0,features.quarters[i][2])
 }
})

test('Scene furniture stays separate from the public playground register',()=>{
 const scene=new Scene(),city=world(model)
 const draw=playparks(scene,city,true)
 assert.equal(city.playgroundViews.length,76)
 for(const [kind,name] of [[4,'Outdoor gyms'],[5,'Climbing frames'],[6,'Seesaws']]){
  const mesh=scene.getObjectByName(name)
  assert.ok(greenery.equipment.some(([,,[k,x,z]])=>{
   if(k!==kind)return false
   draw(x,z)
   return mesh.visible&&mesh.count>0&&mesh.count<=mesh.instanceMatrix.count
  }),name)
 }
})
