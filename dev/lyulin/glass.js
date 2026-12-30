import * as T from '../wreckshift/vendor/three.module.min.js'
import {clamp,rand} from './world.js'

// Tessellate the actual window in world space at contact. One draw call
// covers the brief spiderweb and all fragments, even after the car moves.
export function glassBurst(scene,low,reduced){
 if(reduced)return ()=>{}
 const cols=low?7:10,rows=low?4:5,count=cols*rows*2
 const geo=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(count*9),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(count*9),3)
 geo.setAttribute('position',positions);geo.setAttribute('color',colors)
 const shards=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
  transparent:true,opacity:.83,depthWrite:false}))
 shards.visible=false;shards.frustumCulled=false
 scene.add(shards)
 const parts=[],tint=new T.Color(),r=new T.Euler(),tmp=new T.Vector3()
 let last
 function breakPane(hit,model){
  parts.length=0
  if(!model?.userData.pane)return
  const dice=rand(645)
  const [a,b,c,d]=model.userData.pane.map(p=>model.localToWorld(new T.Vector3(...p)))
  const grid=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const u=(j+(j&&j<cols?dice()*.72-.36:0))/cols
   const v=(i+(i&&i<rows?dice()*.72-.36:0))/rows
   grid.push(a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v))
  }
  function triangle(i,j,k){
   const points=[grid[i],grid[j],grid[k]].map(p=>p.clone())
   const center=new T.Vector3()
   points.forEach(p=>center.add(p))
   center.multiplyScalar(1/3)
   const theta=hit.car.yaw+hit.side*(Math.PI/2+2.86*(dice()-.5)),v=.23+dice()*2.9
   const vy=3.22*dice()-1.44
   const floor=hit.car.curb?.yaw!=null&&hit.side<0?.125:.022
   const land=(vy+Math.sqrt(vy*vy+19.62*(center.y-floor)))/9.81
   tint.setHex([0xdefaff,0x679cb7,0x275474,0x97deff,0xd4e5e9][parts.length%5])
   points.forEach((p,n)=>{
    p.sub(center)
    const k=n===2?1.64:.83
    colors.setXYZ(parts.length*3+n,tint.r*k,tint.g*k,tint.b*k)
   })
   parts.push({points,center,vy,land,floor,vx:v*Math.sin(theta),vz:v*Math.cos(theta),
    delay:.04+dice()*.078,spin:31*dice()-15,scale:.32+dice()*.4})
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const u=i*(cols+1)+j,v=u+cols+1
   if(dice()>.5){triangle(u,u+1,v);triangle(v,u+1,v+1)}
   else{triangle(u,u+1,v+1);triangle(v,u,v+1)}
  }
  colors.needsUpdate=true
 }
 return (hit,time,model)=>{
  const age=time-hit?.time
  if(!hit||age>5){shards.visible=false;return}
  if(hit!==last){last=hit;breakPane(hit,model)}
  shards.visible=!!parts.length
  let i=0
  for(const f of parts){
   const t=Math.max(0,age-f.delay),flight=Math.min(f.land,t)
   const u=(t-f.land)/.21
   const bounce=u>0&&u<1?u*(1-u)*.19:0
   const y=f.center.y+flight*(f.vy-4.905*flight)+bounce
   const offset=.57*(1-Math.exp(-2.2*(flight+.12*clamp(u,0,1))))
   const mix=clamp(t*9,0,1)
   const scale=(.94+(f.scale-.94)*mix)*clamp((5-age)*2,0,1)
   const spin=flight*f.spin,flat=clamp(1+u*1.6,0,1)
   r.set((spin*.52)*(1-flat)+flat*1.57,spin*(1-flat),spin*.31,'ZXY')
   for(const p of f.points){
    tmp.copy(p).applyEuler(r).multiplyScalar(scale)
    positions.setXYZ(i++,f.center.x+f.vx*offset+tmp.x,Math.max(f.floor,y+tmp.y),f.center.z+f.vz*offset+tmp.z)
   }
  }
  positions.needsUpdate=true
 }
}
