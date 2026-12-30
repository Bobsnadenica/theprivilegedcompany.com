import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,rand} from './world.js'

// Contact points are in body space. Accumulate nearby blows without folding
// the same bumper through the front axle. The mark list is per vehicle.
export function crumple(car,x,z,force){
 const c=Math.cos(car.yaw),s=Math.sin(car.yaw),dx=x-car.x,dz=z-car.z
 const hit={x:dx*c-dz*s,z:dx*s+dz*c,force}
 const old=car.damage||[]
 const same=old.find(m=>Math.hypot(m.x-hit.x,m.z-hit.z)<.84)
 if(same)hit.force=Math.min(1.15,Math.max(force,same.force)+.33*Math.min(same.force,force))
 const end=Math.abs(hit.z)>1.42?Math.sign(hit.z):0
 const broken=!!end&&hit.force>.76&&!old.some(m=>m.bumper===end)
 hit.bumper=broken?end:same?.bumper||0
 const kept=old.filter(m=>m!==same)
 if(kept.length>=6)kept.splice(kept.findIndex(m=>!m.bumper),1)
 car.damage=[...kept,hit]
 const oldWear=car.wear||0
 car.wear=clamp(oldWear+force**2*(end===1?.59:.42),0,1)
 return {broken,hit}
}

function fractures(points,vertices,index,seed){
 const random=rand(seed+1)
 const [a,b,c,d]=[0,1,2,3].map(i=>new T.Vector3().fromBufferAttribute(vertices,index+i))
 const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(.012)
 function onGlass(u,v){
  // Match the exact diagonal of the two triangles, including after a dent.
  const blend=u>v?b:d
  return a.clone().multiplyScalar(1-Math.max(u,v)).addScaledVector(blend,Math.abs(u-v)).addScaledVector(c,Math.min(u,v)).add(n)
 }
 const u=.33+random()*.35,v=.36+random()*.31
 const at=(angle,r)=>onGlass(clamp(u+Math.cos(angle)*r*.55,.014,.986),clamp(v+Math.sin(angle)*r,.014,.986))
 let prev
 for(let j=0;j<=12;j++){
  const angle=(j+random()*.36)*Math.PI/6
  const p=at(angle,.09+random()*.08),q=at(angle+.18,.23+random()*.13),end=at(angle,.37+random()*.4)
  points.push(onGlass(u,v),p,p,q,q,end)
  if(prev)points.push(prev,p)
  if(j%2)points.push(q,at(angle-.28,.48))
  prev=p
 }
}

export function damagedBody(source,base,marks,type){
 const g=source.clone(),vertices=g.attributes.position,rgb=g.attributes.color
 const van=type==='van',length=van?2.36:2.1,cracks=[]
 const clampEnd=marks.filter(m=>m.bumper).map(m=>m.bumper)
 for(let i=0;i<vertices.count;i++){
  const ox=vertices.getX(i),oz=vertices.getZ(i),oy=vertices.getY(i)
  let x=ox,z=oz,y=oy,scuff=0
  for(const hit of marks){
   const end=Math.abs(hit.z)>1.42
   const gap=end?Math.hypot((ox-hit.x)*.69,oz-hit.z):Math.hypot(ox-hit.x,(oz-hit.z)*.74)
   const weight=clamp((oy-.21)*4,0,1)*clamp(((van?2.1:1.55)-oy)*1.6,0,1)
   const d=clamp(1-gap/(end?1.52:1.25),0,1)*weight*hit.force
   if(!d)continue
   scuff=Math.max(scuff,d)
   x-=Math.sign(hit.x)*d*(end?.09:.47)
   z-=Math.sign(hit.z)*d*(end?.76:.09)
   y+=d*(.148*Math.sin(ox*8+oz*3)+(oy>.72?.29:-.12))
  }
  const corner=clamp(Math.abs(oz)-(length-.78),0,.76)
  if(corner)z=oz+clamp(z-oz,-corner,corner)
  vertices.setXYZ(i,x,y,z)
  if(oy<.68&&Math.abs(oz)>length-.42&&clampEnd.includes(Math.sign(oz))){
   rgb.setXYZ(i,.045,.054,.061)
  }else if(scuff>.16){
   const dark=clamp(1-scuff*1.04,.15,1)
   rgb.setXYZ(i,rgb.getX(i)*dark,rgb.getY(i)*dark,rgb.getZ(i)*dark)
  }
 }
 // Drop the detached lower valance from the shell; the world-space fragment
 // keeps its own momentum even when the car reverses.
 if(clampEnd.length){
  const keep=[]
  for(let i=0;i<vertices.count;i+=4){
   let remove=false
   for(const s of clampEnd){
    remove=true
    for(let k=i;k<i+4;k++)if(source.attributes.position.getZ(k)*s<length-.29||
      source.attributes.position.getY(k)>.67){remove=false;break}
    if(remove)break
   }
   if(!remove)keep.push(i,i+1,i+2,i+2,i+3,i)
  }
  g.setIndex(keep)
 }
 for(const {i,glass} of base.panels){
  const mid=new T.Vector3()
  for(let k=i;k<i+4;k++)mid.add(new T.Vector3().fromBufferAttribute(source.attributes.position,k))
  mid.multiplyScalar(.25)
  const broken=marks.some(m=>m.force>(glass?.58:.34)&&Math.hypot(m.x-mid.x,m.z-mid.z)<(glass?1.49:1.12))
  if(!broken)continue
  if(glass)fractures(cracks,vertices,i,i+12)
  else for(let j=i;j<i+4;j++){
   // Broken lamps must no longer sample the emissive part of the atlas.
   rgb.setXYZ(j,.024,.032,.036)
   g.attributes.uv.setXY(j,.923,.111)
  }
 }
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return {g,cracks}
}

const fracturePaint=new T.LineBasicMaterial({color:0xcadfe6,transparent:true,opacity:.84})
export function collisionShell(frame,base,type){
 let body,fracture
 return (source,marks)=>{
  if(fracture){
   frame.remove(fracture);fracture.geometry.dispose();fracture=null
  }
  body?.dispose();body=null
  if(!marks?.length){frame.geometry=source;return}
  const {g,cracks}=damagedBody(source,base,marks,type)
  frame.geometry=body=g
  if(cracks.length){
   fracture=new T.LineSegments(new T.BufferGeometry().setFromPoints(cracks),fracturePaint)
   frame.add(fracture)
  }
 }
}
