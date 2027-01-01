import * as T from '../wreckshift/vendor/three.module.min.js'
import {createVehicle} from './vehicles.js?v=civic5'
import {curbPose} from './parking.js'

// Share the shell, tyres and paint of stationary cars. Only a moving or
// dented car needs independent geometry. The shadow batch follows the same
// visibility test as the body; parked cars never take a shadow-map pass.
export function parkedFleet(scene,game,low,shadow,individual){
 const radius=low?86:135,groups=new Map(),moving=new Map()
 const dummy=new T.Object3D(),shade=new T.Object3D()
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(3.45,6.7),shadow,512)
 shadows.frustumCulled=false;shadows.count=0
 scene.add(shadows)
 shade.rotation.x=-Math.PI/2
 function group(car){
  const key=car.batch
  if(!groups.has(key)){
   const template=createVehicle('car',car.color,key,true)
   template.userData.setOccupied(false)
   const {geometry,material}=template.children[0]
   const body=new T.InstancedMesh(geometry,material,64)
   body.receiveShadow=true;body.frustumCulled=false;body.count=0
   scene.add(body)
   groups.set(key,{body,scale:template.scale})
  }
  return groups.get(key)
 }
 function add(mesh,matrix){
  if(mesh.count===mesh.instanceMatrix.count){
   const next=new T.InstancedBufferAttribute(new Float32Array(mesh.count*32),16)
   next.array.set(mesh.instanceMatrix.array)
   mesh.dispose();mesh.instanceMatrix=next
  }
  mesh.setMatrixAt(mesh.count++,matrix)
 }
 function upload(mesh){
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  const buffer=mesh.instanceMatrix
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0,mesh.count*buffer.itemSize)
  buffer.needsUpdate=true
 }
 // The camera moves much more often than the set of visible parked cars.
 // Keep their GPU buffers until a slot, pose or ownership actually changes.
 const parked=[]
 function rebuild(){
  for(const {body} of groups.values())body.count=0
  shadows.count=0
  for(const {car} of parked){
   const {body,scale}=group(car)
   dummy.position.set(car.x,0,car.z);dummy.rotation.set(0,car.yaw,0,'YXZ')
   dummy.scale.copy(scale)
   if(car.curb)curbPose(car,dummy)
   dummy.updateMatrix()
   add(body,dummy.matrix)
   shade.position.set(car.x,.035,car.z);shade.rotation.z=car.yaw;shade.updateMatrix()
   add(shadows,shade.matrix)
  }
  for(const {body} of groups.values())upload(body)
  upload(shadows)
 }
 // Moving cars have to pose before the driver and camera. Defer the
 // stationary batches until this frame's look direction is known.
 const candidates=[]
 function animate(dt,p,brake){
  candidates.length=0
  for(const car of game.nearCars(p,radius)){
   if(!car.batch||(car.x-p.x)**2+(car.z-p.z)**2>radius*radius)continue
   if(game.ride===car||car.damage||car.wipers||car.brokenWindow||game.carAction?.car===car||game.loose.has(car)||moving.has(car)){
    if(!moving.has(car))moving.set(car,individual(car,car.batch-1))
    continue
   }
   candidates.push(car)
  }
  for(const [v,draw] of moving){
   if(game.ride!==v&&!game.loose.has(v)&&(v.x-p.x)**2+(v.z-p.z)**2>radius*radius){
    draw.remove();moving.delete(v)
   }else draw(dt,p,brake)
  }
 }
 function submit(view){
  let count=0,dirty=false
  for(const car of candidates){
   // Includes the complete shadow plane, also for cars propped on kerbs.
   if(!view.includes(car.x,car.z,4.2))continue
   const slot=parked[count]
   if(!slot||slot.car!==car||slot.x!==car.x||slot.z!==car.z||slot.yaw!==car.yaw){
    parked[count]={car,x:car.x,z:car.z,yaw:car.yaw}
    dirty=true
   }
   count++
  }
  if(dirty||count!==parked.length){
   parked.length=count
   rebuild()
  }
 }
 return {animate,submit}
}
