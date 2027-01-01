import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../wreckshift/vendor/three.module.min.js'
import {anchor,extent,nearby,lightField,shadowAnchor,reach} from './district-light.js'
import {lampPowers,nightDrive} from './night-drive.js'
import {gridSpec,gridCells,tileCorner} from './verge.js'

const building={points:[[0,0],[0,20],[12,20],[12,0]].map(([x,y])=>new T.Vector2(x,y)),top:18,fact:{}}
const structures=new Map([['block',[building,{...building,canopy:true},{...building,fact:{underground:true}}]]])

test('the neighbourhood window snaps to the same ground texels on both budgets',()=>{
 for(const size of [400,640])for(const x of [-4371,-34,-16,0,19,32,2712]){
  const meters=anchor(x)
  assert.ok(Math.abs(meters-x)<=16)
  assert.ok(Number.isInteger(meters*size/extent))
 }
})
test('building shadows extend away from sunlight and the near grid keeps stable texels',()=>{
 const sun=new T.Vector3(.73,.41,.69).normalize()
 const [x,z]=reach(sun)
 assert.ok(x<0&&z<0)
 assert.ok(Math.abs(x*sun.y+sun.x)<1e-6)
 const u=new T.Vector3(sun.z,0,-sun.x).normalize(),v=new T.Vector3().crossVectors(sun,u)
 for(const step of [58/2048,58/1024,38/640]){
  const origin=shadowAnchor(new T.Vector3(),-978.61,88.78,sun,step)
  for(const axis of [u,v]){
   const texel=origin.dot(axis)/step
   assert.ok(Math.abs(texel-Math.round(texel))<1e-7)
  }
  assert.ok(origin.distanceTo(new T.Vector3(-978.61,0,88.78))<step)
 }
})
test('only above-ground footprints, active fixtures and nearby trees enter the map',()=>{
 const lamp={x:22,z:5,radius:8,power:1,barrier:{broken:false}}
 const sample=nearby(structures,[lamp],[30,-31,3,1111,98,2])
 const kinds=[]
 sample(0,0,v=>kinds.push(v.item))
 assert.deepEqual(new Set(kinds),new Set([building,lamp,null]))
 lamp.barrier.broken=true
 kinds.length=0
 sample(0,0,v=>kinds.push(v.item))
 assert.deepEqual(new Set(kinds),new Set([building,null]))
 const shadow=[]
 sample(210,20,v=>shadow.push(v.item))
 assert.deepEqual(shadow,[building])
})

test('the map is cached across near steps and redrawn after damage and jumps',()=>{
 const sun=new T.Vector3(1,.52,-.4).normalize(),scene=new T.Scene()
 const field=lightField(scene,true,sun)
 const city={shells:structures,crowns:[],damage:{revision:1}}
 const previous={},pos={x:-10,z:-10}
 let target=previous,draws=0
 const renderer={
  shadowMap:{needsUpdate:true},getRenderTarget:()=>target,getClearAlpha:()=>1,
  getClearColor:()=>{},setClearColor:()=>{},setRenderTarget:t=>{target=t},
  render:mesh=>{
   draws++
   assert.equal(target.width,400)
   assert.equal(mesh.geometry.drawRange.count,6+12*4)
   renderer.shadowMap.needsUpdate=false
  }
 }
 field.update(renderer,city,pos,0)
 pos.x+=4
 scene.userData.streetLight=.73
 field.update(renderer,city,pos,1)
 assert.equal(draws,1)
 assert.equal(field.uniforms.districtNight.value,.73)
 assert.equal(field.uniforms.districtWet.value,1)
 city.damage.revision++
 field.update(renderer,city,pos,1)
 pos.x=82
 field.update(renderer,city,pos,1)
 assert.equal(draws,3)
 assert.equal(target,previous)
 assert.equal(renderer.shadowMap.needsUpdate,true)
})

test('grass only needs the four adjacent terrain masks, including at a negative tile seam',()=>{
 for(const low of [true,false]){
  const {side,radius,spacing}=gridSpec(low)
  assert.ok(side**2<=(low?3200:8200))
  assert.ok(radius<(side/2-1)*spacing)
  for(const x of [-2385,-178.001,-178,-.02,0,9,10,178,2117]){
   const corner=tileCorner(x,radius,178)
   assert.ok(x-radius>=corner&&x+radius<corner+356)
  }
 }
})

test('smaller grass budgets draw only whole, consecutive rings around the camera',()=>{
 const cells=gridCells(90),visited=new Set()
 for(let n=0;n<90*90;n++){
  const x=cells[2*n],z=cells[2*n+1]
  assert.equal(Math.max(Math.abs(x+.5),Math.abs(z+.5))+.5,Math.floor(Math.sqrt(n)/2)+1)
  visited.add(x+','+z)
 }
 assert.equal(visited.size,90*90)
})

test('headlights respect manual override, damage, braking and the driver budget',()=>{
 const van={x:6,z:0,type:'van',yaw:0,lights:false,damage:[{x:-.67,z:2,force:.6}]}
 assert.deepEqual(lampPowers(van,true,true,new T.Vector4()).toArray(),[0,0,1,1])
 van.lights=true
 assert.deepEqual(lampPowers(van,false,false,new T.Vector4()).toArray(),[0,1,.26,.26])
 const game={ride:van,traffic:[101,21,-4,8,7].map(x=>({x,z:0,yaw:0,taken:x===7}))}
 for(const small of [true,false]){
  const lights=nightDrive(small)
  assert.equal(lights.pick(game,van,false,1,false),small?2:3)
  assert.equal(lights.pose[0].x,6)
  assert.equal(lights.pose[1].x,8)
  if(!small)assert.equal(lights.pose[2].x,-4)
  assert.equal(lights.pick(game,van,false,1,true),0)
 }
})
