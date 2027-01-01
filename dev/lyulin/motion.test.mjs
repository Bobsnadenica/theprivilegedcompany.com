import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector2} from '../wreckshift/vendor/three.module.min.js'
import {temporal} from './temporal.js'
import {followRoad,chaseArm} from './chase.js'
import {terrainWindow} from './streets.js'
import {buildingWindow} from './buildings.js'

test('forward and reverse travel paint ahead, and braking on a seam never repaints the same road',()=>{
 const tiles=Array.from({length:9},()=>({}))
 const visited=[]
 const page=terrainWindow(tiles,178,(tile,x,z)=>{
  Object.assign(tile,{x,z});visited.push([x,z])
 },true)
 const car={speed:0,yaw:Math.PI/2}
 page(130,20,true,car)
 assert.equal(visited.length,9)
 visited.length=0
 car.speed=30
 for(let i=0;i<3;i++){
  page(145+i,20,false,car)
  assert.equal(visited.length,i+1)
 }
 assert.deepEqual(visited[0],[356,0])
 car.speed=0
 for(const x of [180,176,179,174,181])page(x,20,false,car)
 assert.equal(visited.length,3)
 car.speed=-27
 page(202,20,false,car)
 assert.deepEqual(visited[3],[-178,0])
 page(-800,-851,true,car)
 assert.equal(visited.length,13)
 assert.equal(new Set(tiles.map(tile=>tile.x+','+tile.z)).size,9)
})

test('stopping a car never flushes the entire facade queue',()=>{
 const cells=Array.from({length:4},(_,i)=>({body:{},x0:147+i,x1:160+i,z0:-4,z1:4,blocks:Array(22).fill(1)}))
 let added=0
 const draw=buildingWindow(cells,()=>[],()=>added++,()=>({}),()=>{})
 const van={yaw:Math.PI/2,speed:30}
 draw(0,0,false,van)
 van.speed=0;added=0
 draw(24,0,false,van)
 assert.ok(added>0&&added<=4)
 draw(24,0,false,van,true)
 assert.ok(cells.every(c=>c.fine?.visible))
})

test('turns across north track at the same angle at 24, 60 and 120 Hz',()=>{
 function corner(fps){
  let angle=3
  const heading=t=>Math.atan2(Math.sin(3+t),Math.cos(3+t))
  for(let i=0;i<fps;i++)angle=followRoad(angle,heading(i/fps),heading((i+1)/fps),22,1/fps)
  return angle
 }
 assert.ok(corner(60)>3.8&&corner(60)<4)
 for(const hz of [24,30,120])assert.ok(Math.abs(corner(hz)-corner(60))<1e-8)
})

test('chase camera honours walls instantly, eases out and resets on cuts',()=>{
 const van={speed:22,wheelAngle:.14}
 function follow(fps){
  const chase=chaseArm()
  chase(van,0,9,9,1/fps)
  const hit=chase(van,0,9,2,1/fps)
  assert.equal(hit.length,2)
  assert.ok(hit.bank>0&&hit.bank<.014)
  let d=hit.length
  for(let i=0;i<fps/2;i++){
   const next=chase(van,0,9,9,1/fps).length
   assert.ok(next>d&&next<9)
   d=next
  }
  assert.equal(chase(van,0,9,9,1/fps,true).length,9)
  chase(van,0,9,3,1/fps)
  assert.equal(chase(van,Math.PI,9,9,1/fps).length,9)
  chase(van,0,9,2,1/fps)
  assert.equal(chase(null,0,0,0,1/fps),null)
  assert.equal(chase(van,0,9,9,1/fps).length,9)
  return d
 }
 assert.ok(Math.abs(follow(30)-follow(60))<1e-7)
})

test('street history stays in separate textures and never jitters HUD, photos or a cut',()=>{
 const camera=new PerspectiveCamera(65,1,.1,850),pixel=new Vector2(1/600,1/940)
 const original=camera.projectionMatrix.clone(),inverse=camera.projectionMatrixInverse.clone()
 const targets=[]
 const fx=temporal(()=>({uniforms:{resolved:{}},draw:t=>targets.push(t)}),camera,pixel)
 const uniforms=Object.fromEntries(Object.entries(fx.uniforms).map(([k,value])=>[k,{value}]))
 const finish={uniforms,draw:t=>{
  assert.ok(!t||t.texture!==uniforms.history.value)
  targets.push(t)
 }}
 let time=0
 const player={}
 function frame(reuse,enabled=true,jitter=reuse){
  targets.length=0
  camera.updateMatrixWorld()
  fx.render(()=>{
   assert.equal(camera.projectionMatrix.equals(original),!jitter)
   assert.equal(uniforms.retention.value>0,reuse)
  },finish,time+=.016,player,enabled)
  assert.ok(camera.projectionMatrix.equals(original))
  assert.ok(camera.projectionMatrixInverse.equals(inverse))
  assert.equal(targets.length,enabled?2:1)
  assert.equal(targets.at(-1),null)
 }
 fx.resize(600,940)
 frame(false)
 for(let i=0;i<16;i++){camera.position.x+=.45;frame(true)}
 camera.position.z=30;frame(false)
 camera.rotation.y=.9;frame(false)
 frame(true,true,false);frame(false,false);frame(false)
 fx.resize(500,800);frame(false)
 time+=2;frame(false)
 assert.throws(()=>fx.render(()=>{throw Error('interrupted')},finish,time+.016,player,true),/interrupted/)
 assert.ok(camera.projectionMatrix.equals(original))
 assert.ok(camera.projectionMatrixInverse.equals(inverse))
})
