import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../wreckshift/vendor/three.module.min.js'
import {createPerson} from './people.js'
import {stride} from './gait.js'
import {sample,stridePose} from './locomotion.js'

test('recorded strides wrap and the other leg follows half a cycle later',()=>{
 const a=stridePose([{k:-1},{k:1}]),b=Float32Array.from(a)
 for(const run of [0,.5,1])for(const u of [0,.003,.138,.513,.99998]){
  assert.equal(sample(a,u,run),a)
  sample(b,u+1,run)
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<1e-6)
  sample(b,u+.5,run)
  assert.ok(Math.abs(a[0]+b[0])<1e-6)
  assert.ok(Math.abs(a[1]-b[1])<1e-6)
  for(let i=7;i<=12;i++)assert.ok(Math.abs(a[i]-b[i+13])<1e-6)
 }
})

test('shoes grip the road through stance without overextending a knee',()=>{
 const model=createPerson(),[right,left]=model.userData.soles
 const hips=left.parent.parent.parent
 const toe=new Vector3(),heel=new Vector3(),ankle=new Vector3()
 let t=0
 for(const run of [0,.25,.5,.75,1]){
  const cycle=stride(run,0),body={gait:0,stride:cycle,run}
  const tick=()=>model.userData.tick(t+=1/60,1.88+4.62*run,false,false,0,0,body)
  for(let i=0;i<60;i++)tick()
  let reach=0,flight=0,prevY,prevKnee,lo=Infinity,hi=-Infinity
  for(let i=0;i<=200;i++){
   const u=body.gait=i/200
   model.position.z=u*cycle
   tick()
   const knee=left.parent.rotation.x
   if(i){
    assert.ok(Math.abs(hips.position.y-prevY)<.008,'pelvis travels smoothly')
    assert.ok(Math.abs(knee-prevKnee)<.11,'knee bends continuously')
   }
   prevY=hips.position.y
   prevKnee=knee
   let airborne=true
   for(const foot of [left,right]){
    foot.localToWorld(toe.set(0,-.091,.186))
    foot.localToWorld(heel.set(0,-.091,-.098))
    const y=Math.min(toe.y,heel.y)
    assert.ok(y>-.004,'neither end of a shoe sinks through level ground')
    if(y<.012)airborne=false
    if(foot===left){
     reach=Math.max(reach,y)
     if(u>.04&&u<.51/cycle){
      assert.ok(Math.abs(y)<.004)
      foot.getWorldPosition(ankle)
      lo=Math.min(lo,ankle.z)
      hi=Math.max(hi,ankle.z)
     }
    }
   }
   if(airborne)flight++
  }
  assert.ok(hi>=lo&&hi-lo<.052,'only heel and toe roll while planted')
  if(run===0)assert.equal(flight,0)
  if(run===1)assert.ok(flight>24&&reach>.17,'a runner has a flight phase')
 }
})

test('cuff and wrist vertices remain attached through sprint, steps and recovery',()=>{
 const hero=createPerson()
 const skin=hero.children.find(o=>o.isSkinnedMesh)
 const g=skin.geometry,weights=g.getAttribute('skinWeight')
 for(let i=0;i<weights.count;i++){
  assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6)
 }
 const point=new Vector3()
 const check=()=>{
  hero.updateMatrixWorld(true)
  skin.skeleton.update()
  let maxEdge=0
  // Caps and stripes shared across a joint must not stretch away from
  // a cuff. A long triangle may be invisible in a standing pose.
  const k=g.index.array,attr=g.getAttribute('position'),pts=[]
  for(let i=0;i<attr.count;i++){
   skin.applyBoneTransform(i,point.fromBufferAttribute(attr,i))
   assert.ok(Number.isFinite(point.lengthSq()))
   pts.push(point.clone())
  }
  for(let i=0;i<k.length;i+=3){
   for(let j=0;j<3;j++){
    const a=pts[k[i+j]],b=pts[k[i+(j+1)%3]]
    maxEdge=Math.max(maxEdge,a.distanceTo(b))
   }
  }
  assert.ok(maxEdge<.28,`stretched edge of ${maxEdge} metres`)
 }
 for(const slope of [0,.18,-.18]){
  for(let i=1;i<=30;i++){
   hero.userData.tick(i/30+2*(slope===0?0:slope>0?1:2),5.5,false,false,.35,slope,{run:1,gait:i/30,stride:stride(1,Math.abs(slope)*4)})
   if(i%5===0)check()
  }
 }
 hero.userData.tick(6,0)
 check()
})
