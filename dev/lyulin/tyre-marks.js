import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk} from './world.js'

// Join the previous rear contact patches to this frame's pair. A bounded
// ring buffer prevents a long drive from accumulating meshes.
export function tyreMarks(scene,game,low){
 const capacity=low?100:210
 const ink=new T.MeshBasicMaterial({color:0x171b1f,transparent:true,opacity:.59,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const strips=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),ink,capacity)
 strips.count=0;strips.frustumCulled=false;scene.add(strips)
 const obj=new T.Object3D()
 let previous=null,car=null,index=0
 return braking=>{
  const v=game.ride
  if(!v||!['car','van'].includes(v.type)||!(braking&&Math.abs(v.speed)>5||Math.abs(v.slide)>2)){
   previous=null;return
  }
  const van=v.type==='van'
  const tyres=[-1,1].map(s=>walk(v,v.yaw,van?-1.49:-1.31,s*(van?.9:.77)))
  if(previous&&car===v){
   if(dist(tyres[0],previous[0])<.13)return
   for(const [i,b] of tyres.entries()){
    const a=previous[i],len=dist(a,b)
    if(len>5||len<.025)continue
    obj.position.set((a.x+b.x)*.5,.018,(a.z+b.z)*.5)
    obj.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
    obj.scale.set(van?.265:.198,1,len+.03);obj.updateMatrix()
    strips.setMatrixAt(index,obj.matrix)
    index=(index+1)%capacity
    strips.count=Math.min(strips.count+1,capacity)
    strips.instanceMatrix.needsUpdate=true
   }
  }
  car=v;previous=tyres
 }
}
