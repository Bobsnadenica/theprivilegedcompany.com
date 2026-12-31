import * as T from '../wreckshift/vendor/three.module.min.js'
import {dist,walk,rand,clamp} from './world.js'
import {gates} from './west-park.js'

// A small flock on each approach. One draw call for every body, head,
// beak and pair of moving wings, with no simulation outside the park.
export function flock(scene,game,low,reduced){
 const park=game.city.data.park
 if(!park)return ()=>{}
 const rng=rand(7712),count=low?5:8
 const spots=park.visits.map(({x,z,door})=>({x,z,yaw:Math.atan2(door[0]-x,door[1]-z)}))
 for(const i of [1,3,5]){
  const [x,z]=gates[i],[u,v]=gates[i+1]
  spots.push({x,z,yaw:Math.atan2(u-x,v-z)})
 }
 for(const s of spots){
  s.birds=[]
  for(let i=0;i<count;i++){
   const p=walk(s,s.yaw,4.7+rng()*3.8,(i%2?1:-1)*(.36+rng()*1.16))
   if(game.city.obstacle(p.x,p.z,.14)||park.wet(p.x,p.z))continue
   s.birds.push({...p,angle:rng()*6.28,delay:rng()*.28,wing:5+rng()*1.5,side:i%2?1:-1})
  }
 }
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,low?6:8,low?4:6),new T.MeshLambertMaterial(),count*8)
 mesh.frustumCulled=mesh.visible=false
 scene.add(mesh)
 const part=new T.Object3D(),color=new T.Color()
 return (p,time)=>{
  mesh.visible=false
  if(game.passage||p.z<60)return
  const s=spots.find(q=>dist(p,q)<30)
  if(!s)return
  const d=dist(p,walk(s,s.yaw,6.6))
  if(!reduced&&s.start==null&&d<(game.toot>0?13:game.bike?5.7:3.85))s.start=time
  if(s.start!=null&&time-s.start>5&&d>8)s.start=null
  mesh.count=0
  for(const bird of s.birds){
   const {angle,delay,side}=bird
   const age=s.start==null?0:time-s.start-delay
   const t=clamp(age/5,0,1)
   const flight=Math.sin(t*Math.PI)
   const beat=reduced?0:Math.sin(time*bird.wing+angle)
   const flap=clamp(flight*12,0,1)
   const yaw=t>0&&t<1?s.yaw+side*(.35+Math.PI*t):angle
   const y=park.deckHeight(bird.x,bird.z)+.125+flight*(3.25+delay*9)
   const x=bird.x+flight*(Math.sin(s.yaw)*6+side*Math.cos(s.yaw)*10*t)
   const z=bird.z+flight*(Math.cos(s.yaw)*6-side*Math.sin(s.yaw)*10*t)
   const sn=Math.sin(yaw),cs=Math.cos(yaw)
   function body(c,u,h,v,w,a,l,roll=0,pitch=0){
    part.position.set(x+cs*u+sn*v,y+h,z+cs*v-sn*u)
    part.rotation.set(pitch,yaw,roll,'YXZ')
    part.scale.set(w,a,l);part.updateMatrix()
    mesh.setMatrixAt(mesh.count,part.matrix);mesh.setColorAt(mesh.count++,color.set(c))
   }
   const peck=Math.max(0,beat)**4*(1-flap)
   body(0x9a6d57,0,-.071,.029,.053,.065,.016)
   body(0x8992a4,0,0,0,.088,.087,.162)
   body(0x2b4056,0,.024,-.158,.065,.028,.115,0,.18)
   body(0x306266,0,.064-.058*peck,.092,.057,.089,.061)
   body(0x435268,0,.13-.141*peck,.125+.033*peck,.062,.062,.062)
   body(0xe4aa67,0,.114-.16*peck,.191+.033*peck,.023,.02,.034)
   const tilt=Math.sin(age*31+angle)*.98
   for(const k of [-1,1])body(side>0?0x566479:0xb8bfca,k*(.074+.128*flap*Math.cos(tilt)),
    .016+.145*flap*Math.sin(tilt),-.022,.022+.162*flap,.045-.025*flap,.134-.064*flap,k*tilt*flap)
  }
  mesh.visible=mesh.count>0
  if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
}
