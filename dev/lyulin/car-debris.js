import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,walk,rand} from './world.js'

// One bounded pool per district. Chips, glass and the bumper land on the
// street independently of the car. Only the nearest damaged engines smoke.
export function debris(scene,game,low,reduced){
 const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.48,metalness:.27}),low?44:90)
 parts.count=0;parts.frustumCulled=false
 scene.add(parts)
 const piece=new T.Object3D(),color=new T.Color(),pool=[]
 const fog=document.createElement('canvas')
 fog.width=fog.height=64
 const c=fog.getContext('2d'),cloud=c.createRadialGradient(32,32,1,32,32,32)
 for(const [pos,alpha] of [[0,.89],[.28,.75],[.69,.22],[1,0]])cloud.addColorStop(pos,'rgba(255,255,255,'+alpha+')')
 c.fillStyle=cloud;c.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(fog),steam=[]
 let last,gen=0
 function emit(hit){
  const random=rand(39+Math.floor(hit.time*100))
  for(const p of hit.bumpers||[]){
   const ang=p.yaw+p.side*1.21
   pool.push({...p,at:hit.time,long:true,vx:Math.sin(ang)*3.3,vz:Math.cos(ang)*3.3,vy:1.75,
    spin:p.side*3.1,h:.46,w:1.62,thick:.14,back:.18})
  }
  if(!reduced)for(let i=0;i<Math.round(hit.force*(low?12:24));i++){
   const a=random()*Math.PI*2,v=1+random()*5,glass=i%3!==0
   pool.push({x:hit.x,z:hit.z,at:hit.time,vx:v*Math.sin(a),vz:v*Math.cos(a),vy:1+random()*4,
    yaw:a,h:glass?1.13:.64,spin:random()*16-8,w:glass?.077:.19,thick:.02,back:glass?.044:.108,
    color:glass?0xb5dde1:i%2?0x121921:0x5c6366})
  }
  if(pool.length>parts.instanceMatrix.count)pool.splice(0,pool.length-parts.instanceMatrix.count)
 }
 function smoke(car,k,t,index){
  if(!steam[index]){
   const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,opacity:.18,depthWrite:false}))
   scene.add(sprite);steam.push(sprite)
  }
  const life=(t*.68+k*.2)%1,p=walk(car,car.yaw,(car.type==='van'?2.43:1.47)-life*car.speed*.095,.33*Math.sin(life*2+t))
  const s=steam[index]
  s.visible=true;s.material.color.setHex(car.wear>.8?0x393e41:0xc2bdb2)
  s.material.opacity=Math.sin(life*Math.PI)*.44*car.wear
  s.position.set(p.x+.44*life,life*1.83+.94,p.z+.16*life)
  s.scale.setScalar(.36+life*1.55)
 }
 return (p,time)=>{
  if(gen!==game.city.damage.generation){gen=game.city.damage.generation;pool.length=0}
  const hit=game.shock
  if(hit!==last&&hit&&hit.force>.58&&hit.kind!=='person')emit(hit)
  last=hit
  parts.count=0
  for(let i=pool.length-1;i>=0;i--){
   const f=pool[i],t=time-f.at
   if(t>10){pool.splice(i,1);continue}
   const land=(f.vy+Math.sqrt(f.vy*f.vy+19.62*f.h))/9.81
   const bounce=(t-land)/(.34*land)
   const distance=reduced?.42:(1-Math.exp(-2*t))*.64
   const y=reduced?0:t<land?f.h+f.vy*t-4.905*t*t:bounce<1?.09*4*bounce*(1-bounce):0
   const spin=reduced?0:Math.min(t,land)
   piece.position.set(f.x+f.vx*distance,f.thick*.5+.012+y,f.z+f.vz*distance)
   piece.rotation.set(f.long?Math.PI*2*spin/land:f.spin*y,f.yaw+f.spin*spin,y*f.spin*.37,'YXZ')
   piece.scale.set(f.w,f.thick,f.back).multiplyScalar(clamp(10-t,0,1))
   piece.updateMatrix()
   parts.setMatrixAt(parts.count,piece.matrix)
   parts.setColorAt(parts.count++,color.setHex(f.color||0x222428))
  }
  parts.visible=!!parts.count
  if(parts.visible)parts.instanceMatrix.needsUpdate=parts.instanceColor.needsUpdate=true
  let used=0
  if(!reduced){
   const queue=v=>{
    if(used>=(low?5:15)||!(v.wear>.43)||(v.x-p.x)**2+(v.z-p.z)**2>35**2||!v.damage.some(m=>m.z>1.3))return
    for(let i=0;i<5;i++)smoke(v,i,time,used++)
   }
   game.nearCars(p,35).forEach(queue);game.traffic.forEach(queue)
  }
  for(let i=used;i<steam.length;i++)steam[i].visible=false
 }
}
