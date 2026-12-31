import {walk,clamp} from './world.js'
// Four small damped springs on the player's car only. Drive styles use
// relative values (fictional handling presets, no measured vehicle specs).
const drives=[
 {torque:.97,steer:1,slip:.81,grip:.99,top:31},
 {torque:1.16,steer:1.03,slip:1.44,grip:.96,top:36},
 {torque:1.06,steer:.96,slip:.73,grip:1.08,top:33},
 {torque:.93,steer:.94,slip:.9,grip:.97,top:23}
]
export const chassis=v=>v.type==='van'?3:Math.abs(v.batch??v.bodyNumber??v.id??0)%3
export const handling=v=>drives[chassis(v)]
export function rideHeight(v,city,dt){
 if(!v.springs)v.sample=0
 const springs=v.springs??=Array.from({length:4},()=>({height:0,dv:0}))
 // Sample the contact patches at 30 Hz, keeping the integration at 60+.
 const half=v.type==='van'?1.46:1.31
 v.sample=(v.sample||0)-dt
 if(v.sample<=0){
  v.sample+=1/30
  for(let i=0;i<4;i++){
   const xy=walk(v,v.yaw,i<2?half:-half,i%2?-.78:.78),road=city.street(xy.x,xy.z)
   const u=xy.x*.38+xy.z*.24
   const rough=Math.sin(6*u)*Math.cos(1.43*xy.x-xy.z)
   const curb=Number.isFinite(road.d)?road.d-road.w*.5:4
   const shoulder=curb>0&&curb<1.8
   const pothole=curb<0&&Math.sin(u*1.7)*Math.sin(xy.z*.81)>.9
   const distance=Number.isFinite(road.d)?Math.hypot(road.a-xy.x,road.b-xy.z):0
   const bump=curb<0&&road.w<9&&road.len>45?Math.max(0,1-Math.abs(distance-11)*1.6):0
   springs[i].road=.008*rough+(shoulder?.086:curb>0?.037*rough:pothole?-.065:.054*bump)-(v.flat&&(i===0&&v.flat<0||i===1&&v.flat>0)?.079:0)
  }
 }
 for(const s of springs){
  s.dv+=dt*((s.road-s.height)*218-s.dv*17)
  s.height=clamp(s.height+s.dv*dt,-.14,.14)
 }
 const [a,b,c,d]=springs.map(s=>s.height)
 v.lift=(a+b+c+d)*.25
 v.bumpPitch=(c+d-a-b)/(4*half)
 v.bumpRoll=(b+d-a-c)/3.12
}
