import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPerson} from './people.js'
import {decodeHead,loadFaces} from './faces.js?v=human23'
import {parkedTier} from './park-fleet.js'
import {curbPose} from './parking.js'
import {walk} from './world.js'
import {backgroundCar} from './body-finish.js'
import {profiles,variants} from './fleet.js'

const bytes=Uint8Array.from(readFileSync(new URL('./textures/portraits.bin',import.meta.url))).buffer
test('Head bake is complete and bad counts or out-of-range indices cannot reach the renderer',()=>{
 const {indices,points,skin}=decodeHead(bytes)
 assert.equal(points.length,4522*3)
 assert.equal(skin.length,points.length*2)
 assert.equal(indices.length,8980*3)
 assert.ok(skin.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
 assert.throws(()=>decodeHead(bytes.slice(0,-1)),/Invalid portrait/)
 const corrupt=bytes.slice(0)
 new DataView(corrupt).setUint16(corrupt.byteLength-2,65535,true)
 assert.throws(()=>decodeHead(corrupt),/Invalid portrait index/)
})

test('One optional load, reusable articulated faces, complete fallback and reversible distance changes',async t=>{
 const owner=createPerson(3,false,false,'owner')
 const body=owner.children.find(m=>m.isSkinnedMesh)
 const g=body.geometry
 owner.userData.tick(.1)
 assert.equal(owner.getObjectByName('Portrait'),undefined)
 assert.equal(g.drawRange.start,0)
 const fetch=t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url.pathname.endsWith('/textures/portraits.bin'),true)
  return new Response(bytes)
 })
 assert.deepEqual(await Promise.all([loadFaces(),loadFaces()]),[true,true])
 assert.equal(fetch.mock.callCount(),1)
 owner.userData.tick(.2,0,false,true)
 const face=owner.getObjectByName('Portrait'),geo=face.geometry
 assert.ok(face.parent.isBone&&face.visible&&face.morphTargetInfluences[1]>0)
 assert.equal(geo.attributes.position.count,geo.attributes.grain.count)
 assert.equal(geo.attributes.position.count,geo.attributes.complexion.count)
 assert.ok(geo.attributes.complexion.array.every(Number.isFinite))
 for(const morph of geo.morphAttributes.position){
  assert.equal(geo.attributes.position.count,morph.count)
  assert.ok(morph.array.every(Number.isFinite))
 }
 assert.ok(geo.attributes.normal.array.every(Number.isFinite))
 assert.ok(g.drawRange.start>0)
 const start=g.drawRange.start
 owner.userData.detail(false,true)
 assert.ok(!face.visible&&g.drawRange.start===0&&g.drawRange.count<g.index.count)
 owner.userData.detail(false,false)
 assert.equal(g.drawRange.count,g.index.count)
 owner.userData.detail(true)
 owner.userData.tick(.55)
 assert.equal(owner.getObjectByName('Portrait'),face)
 assert.equal(face.morphTargetInfluences[1],0)
 assert.equal(g.drawRange.count+start,g.index.count)
 for(const [seed,role] of [[0,null],[4,'mother'],[5,'granny'],[6,'grandpa'],[1,'owner']]){
  const model=createPerson(seed,false,false,role)
  model.userData.tick(1.44,.65)
  const f=model.getObjectByName('Portrait')
  assert.ok(f.visible)
  if(role==='owner')assert.equal(f.geometry,geo)
  else assert.notEqual(f.geometry,geo)
  if(!seed){
   assert.ok(f.morphTargetInfluences[0]>.8)
   const poses=new Set()
   let scalp
   for(const outfit of [0,1,2,3,4,5,6,7,0]){
    model.userData.dress({outfit,age:35,colours:new Map()})
    model.userData.tick(2.17)
    assert.equal(f.parent,model.getObjectByName('Portrait').parent)
    poses.add(f.geometry)
    assert.ok(f.morphTargetInfluences[0]===0&&Math.abs(f.morphTargetInfluences[2])<1)
    const full=f.geometry
    model.userData.detail(true,false,true)
    assert.equal(full.attributes.position,f.geometry.attributes.position)
    assert.ok(f.geometry.index.count<full.index.count)
    model.userData.detail(true)
    assert.equal(f.geometry,full)
    const {position,complexion,grain}=full.attributes
    assert.equal(complexion.count,position.count)
    assert.equal(grain.count,position.count)
    for(const morph of full.morphAttributes.position)assert.equal(morph.count,position.count)
    if(outfit%3===0){
     scalp??=position.count
     assert.equal(full.index.count,full.userData.streetEnd)
    }else{
     assert.ok(position.count>scalp&&position.count<scalp+7000)
     assert.ok(full.index.count>full.userData.streetEnd)
    }
   }
   assert.ok(poses.size>=5)
  }
 }
})

test('A failed optional asset leaves the stock mesh intact',async t=>{
 const {loadFaces,fitPortrait}=await import('./faces.js?offline')
 t.mock.method(globalThis,'fetch',async()=>new Response('unavailable',{status:404}))
 assert.equal(await loadFaces(),false)
 const geometry={index:{array:new Uint16Array([0,1,2,3,4,5])},setDrawRange(){assert.fail('mesh hidden')}}
 const model={children:[{isSkinnedMesh:true,geometry}],userData:{tick(){}}}
 fitPortrait(model,null,null,[3,6],1)
 model.userData.tick(1)
 assert.equal(geometry.index.array.length,6)
})

test('A parked car keeps its level around each threshold and settles beyond the raised edge',()=>{
 for(const phone of [false,true]){
  const edge=phone?9:13,mid=phone?21:30
  assert.equal(parkedTier((edge-.1)**2,phone),2)
  assert.equal(parkedTier((edge+1)**2,phone,2),2)
  assert.equal(parkedTier((edge+3)**2,phone,2),1)
  assert.equal(parkedTier((mid+1)**2,phone,1),1)
  assert.equal(parkedTier((mid+5)**2,phone,1),0)
 }
 const curb={x:22,z:17,yaw:.61}
 const pose=side=>{
  const model={position:{y:0},rotation:{x:0,z:0}}
  curbPose({...walk(curb,curb.yaw,0,side),row:true,yaw:curb.yaw,curb},model)
  return model.position.y-.77*model.rotation.z
 }
 assert.equal(pose(-1.3),0)
 assert.ok(pose(-.6)>.1)
 assert.ok(pose(.51)<.012)
})

test('All far silhouettes use finite coordinates and retain four wheels and two plates',()=>{
 for(const style of variants){
  const count={shell:0,side:0,end:0,quad:0,plates:0}
  const builder={}
  for(const name of ['shell','side','end','quad'])builder[name]=(...a)=>{
   assert.ok(a.flat(3).every(v=>typeof v==='string'||Number.isFinite(v)),style)
   count[name]++
   if(a.includes('plate'))count.plates++
  }
  backgroundCar(builder,style,profiles[style])
  assert.equal(count.plates,2)
  assert.equal(count.quad,4*10*3)
 }
})
