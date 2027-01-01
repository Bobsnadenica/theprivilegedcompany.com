import * as T from '../wreckshift/vendor/three.module.min.js'
import {parkedBody,vehicleSkin} from './vehicles.js?v=life52'
import {curbPose} from './parking.js?v=city20'

// Share the shell, tyres and paint of stationary cars. Only a moving or
// dented car needs independent geometry. The shadow batch follows the same
// visibility test as the body; parked cars never take a shadow-map pass.
// The player can interact with the full simulation at any distance.
// Use hysteresis so standing on a radius never swaps the mesh every frame.
export function parkedTier(d2,portable,last){
 const near=(portable?9:13)+(last===2?2:0),mid=(portable?21:30)+(last===1?4:0)
 return d2<near*near?2:d2<mid*mid?1:0
}

export function parkedFleet(scene,game,low,shadow,individual){
 const radius=low?86:135,groups=new Map(),moving=new Map()
 const dummy=new T.Object3D(),shade=new T.Object3D()
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(3.45,6.7),shadow,512)
 shadows.frustumCulled=false;shadows.count=0
 scene.add(shadows)
 shade.rotation.x=-Math.PI/2
 const levels=new WeakMap()
 function group(car,tier,skin){
  const key=car.batch*3+tier
  const previous=groups.get(key)
  if(previous&&previous.skin!==skin){
   scene.remove(previous.body)
   previous.body.geometry.dispose()
   previous.body.dispose()
   groups.delete(key)
  }
  if(!groups.has(key)){
   const {geometry,material,scale}=parkedBody(car.batch,car.color,tier)
   const body=new T.InstancedMesh(geometry,material,64)
   body.receiveShadow=true;body.frustumCulled=false;body.count=0
   scene.add(body)
   groups.set(key,{body,scale,skin})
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
  for(const {car,tier,skin} of parked){
   const {body,scale}=group(car,tier,skin)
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
 let passing=false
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
 function submit(view,p,lean=false,high=false){
  let count=0,dirty=false,warm
  passing=!high&&!!game.ride&&Math.abs(p.speed)>(passing?8:11)
  const ahead=passing?Math.sign(p.speed):0,dx=Math.sin(p.yaw)*ahead,dz=Math.cos(p.yaw)*ahead
  for(const car of candidates){
   // Includes the complete shadow plane, also for cars propped on kerbs.
   if(!view.includes(car.x,car.z,4.2))continue
   const d2=(car.x-p.x)**2+(car.z-p.z)**2
   const last=levels.get(car)
   // Reserve full interiors and alloys for the cars you can walk up to.
   // Keep the longer sight line when High is selected.
   const near=(low||lean?4.8:6)+(last===2?1.1:0)
   const tier=high?parkedTier(d2,low,last):!passing&&d2<near*near?2:Math.min(1,parkedTier(d2,low||lean,last))
   // Warm one approaching model at a time. Avoid constructing a detailed
   // interior in the few frames that a parked car passes the side mirror.
   if(passing&&!warm&&!tier&&d2<48*48&&(car.x-p.x)*dx+(car.z-p.z)*dz>0&&
      !groups.has(car.batch*3+1)&&vehicleSkin('car',car.batch))warm=car
   levels.set(car,tier)
   const slot=parked[count],skin=tier&&vehicleSkin('car',car.batch)
   if(!slot||slot.skin!==skin||slot.tier!==tier||slot.car!==car||slot.x!==car.x||slot.z!==car.z||slot.yaw!==car.yaw){
    parked[count]={car,tier,skin,x:car.x,z:car.z,yaw:car.yaw}
    dirty=true
   }
   count++
  }
  if(dirty||count!==parked.length){
   parked.length=count
   rebuild()
  }else if(warm){
   group(warm,1,vehicleSkin('car',warm.batch)).body.visible=false
  }
 }
 return {animate,submit}
}
