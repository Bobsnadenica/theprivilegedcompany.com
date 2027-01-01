import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from '../wreckshift/vendor/three.module.min.js'
import {buildingWindow} from './buildings.js'
import {streetView,ridgeWindow} from './sight.js'
import {setHidden} from './hud.js'
import {simulationSteps} from './quality.js'

test('One traffic simulation per normal refresh, with bounded steps after a stall',()=>{
 for(const ms of [8.33,16.6,16.7,17,33.3,33.4,50,66.7,100]){
  const n=simulationSteps(ms/1000)
  assert.equal(n,Math.max(1,Math.round(ms*.06)))
  assert.ok(ms/n<17.2)
 }
})

test('Street view includes a kerb, shadow and every lens corner on a turn',()=>{
 const camera=new PerspectiveCamera(65,1.6,.06,850)
 camera.updateMatrixWorld()
 const front=streetView(camera)
 assert.ok(front.includes(0,-20,4))
 assert.ok(!front.includes(0,20,4))
 assert.ok(front.includes(0,3.8,4))
 assert.ok(!front.includes(90,-10,4))
 for(const aspect of [.46,1.7])for(const offset of [false,true])for(const pitch of [-1.25,-.6,.2]){
  camera.aspect=aspect
  if(offset)camera.setViewOffset(1000*aspect,1000,-220*aspect,236,1000*aspect,1000)
  else camera.clearViewOffset()
  camera.position.set(1321,6,-832)
  camera.rotation.set(pitch,2.1,.07,'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const view=streetView(camera)
  for(const x of [-1,0,1])for(const y of [-1,0,1]){
   const ray=new Vector3(x,y,.999).unproject(camera)
   assert.ok(view.includes(ray.x,ray.z,.001),[aspect,offset,pitch,x,y].join())
  }
 }
})

test('Ridge sectors include all visible samples near the north seam and the park',()=>{
 const n=360,r=3800,cam=new PerspectiveCamera(64,1.65,.06,850)
 for(const [x,z] of [[0,0],[1600,2400],[-1000,-1500],[1200,-28]]){
  cam.position.set(x,7,z)
  for(const yaw of [-3.14,-2.4,-.01,0,1.8,3.14]){
   cam.rotation.set(-.22,yaw,0,'YXZ')
   cam.updateMatrixWorld()
   const view=streetView(cam)
   const [start,count]=ridgeWindow(view,n,r)
   assert.ok(start>=0&&start<n&&count>0&&count<=n)
   if(!x&&!z)assert.ok(count<n*.5)
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n
    for(const d of [r,36100])if(view.includes(d*Math.sin(a),d*Math.cos(a),0)){
     assert.ok((j-start+n)%n<count,[x,z,yaw,j,start,count].join())
    }
   }
  }
 }
 assert.deepEqual(ridgeWindow({offset:4000},n,r),[0,n])
})

test('Facade jobs yield between blocks, finish on teleport and release distant meshes',()=>{
 const cell=(x,...blocks)=>({x0:x,x1:x+10,z0:0,z1:10,body:{},blocks})
 const a=cell(150,1,2,3),b=cell(166,4,5),c=cell(900,6)
 const released=[]
 const update=buildingWindow([a,b,c],()=>[],(v,i)=>v.push(i),
  v=>({ids:v,visible:false}),v=>released.push(v.ids))
 update(0,0)
 assert.deepEqual(a.buffer,[1])
 assert.equal(b.buffer,undefined)
 update(0,0)
 assert.deepEqual(a.buffer,[1,2])
 assert.equal(a.fine,undefined)
 update(50,0)
 assert.deepEqual(a.fine.ids,[1,2,3])
 assert.deepEqual(b.fine.ids,[4,5])
 assert.ok(a.fine.visible&&b.fine.visible)
 update(50,0,true)
 assert.ok(a.body.visible&&!a.fine.visible)
 update(900,0)
 assert.ok(!a.body.visible&&c.fine.visible)
 assert.deepEqual(released,[[1,2,3],[4,5]])
 update(156,0)
 assert.ok(a.fine.visible)
 assert.deepEqual(a.fine.ids,[1,2,3])
})

test('Unchanged controls do not trigger repeated hidden attribute writes',()=>{
 let writes=0,state=true
 const element={get hidden(){return state},set hidden(v){writes++;state=v}}
 for(let i=0;i<100;i++)setHidden(element,true)
 setHidden(element,null)
 setHidden(element,false)
 assert.equal(writes,1)
 assert.equal(state,false)
})

test('travel preloads the next facades in both directions without building the whole row on one frame',()=>{
 const cell=x=>({x0:x,x1:x+5,z0:-1,z1:1,body:{},blocks:Array.from({length:13},(_,i)=>i)})
 const a=cell(202),b=cell(-215)
 const update=buildingWindow([a,b],()=>[],(v,i)=>v.push(i),ids=>({ids,visible:false}),()=>{})
 const vehicle={speed:28,yaw:Math.PI/2}
 update(0,0,false,vehicle)
 assert.ok(a.buffer.length>0&&a.buffer.length<=4)
 assert.ok(!b.buffer)
 for(let i=0;i<16;i++)update(i,0,false,vehicle)
 assert.ok(a.fine&&!a.fine.visible)
 update(70,0,false,vehicle)
 assert.equal(a.fine.visible,true)
 vehicle.speed=-24
 for(let i=0;i<16;i++)update(-i,0,false,vehicle)
 assert.equal(b.fine.ids.length,13)
 assert.equal(b.fine.visible,false)
})
