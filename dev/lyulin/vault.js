import {walk,turn,dist,clamp,project} from './world.js'
import {ease} from './street-stories.js?v=links51'

const heights={fence:1.55,school:2.01,railing:1.09,guard_rail:.83}

function occupied(g,q){
 const blocked=v=>Math.abs(v.x-q.x)<9&&Math.abs(v.z-q.z)<9&&g.vehicleGap(v,q)<.36
 return blocked(g.tram)||g.traffic.some(blocked)||g.city.buses?.some(blocked)||
  g.nearCars(q).some(blocked)||g.encounter.actors.some(a=>a.model.visible&&!a.hit&&!a.dead&&dist(a,q)<.57)
}

// Catch only the fence the walker is facing. Never disable a second panel
// at a corner, the facade behind it or the lip of the canal.
export function vaultAhead(g,yaw){
 const p=g.person,c=g.city
 for(let d=.16;d<1.46;d+=.14){
  const q=walk(p,yaw,d)
  const hit=c.obstacle(q.x,q.z,.23)
  if(!hit)continue
  const s=hit.segment,h=heights[s?.surface]
  if(!h)return
  const at=project(p.x,p.z,s.a,s.b,s.c,s.d)
  const dir=Math.atan2(at.x-p.x,at.z-p.z)
  if(at.d<.19||Math.abs(turn(yaw,dir))>.94)return
  const across=seg=>seg.surface===s.surface&&
   Math.abs((seg.a-at.x)*Math.sin(dir)+(seg.b-at.z)*Math.cos(dir))<.08&&
   Math.abs((seg.c-at.x)*Math.sin(dir)+(seg.d-at.z)*Math.cos(dir))<.08
  const end=walk(at,dir,.94)
  for(let n=1;n<=12;n++){
   const k=n/12,x=p.x+(end.x-p.x)*k,z=p.z+(end.z-p.z)*k
   if(!c.inside({x,z},1)||c.blocks(x,z,.33)||c.obstacle(x,z,.33,false,across))return
  }
  if(c.obstacle(end.x,end.z,.36)||g.wet(end)||occupied(g,end))return
  return {kind:'vault',age:0,t:0,dir,h,from:{x:p.x,z:p.z},at,end,
   launch:g.jumped,duration:.64+h*.225-.13*clamp((p.pace||0)/6,0,1)}
 }
}

export function advanceVault(g,dt){
 const b=g.vault,p=g.person
 const t=b.t=clamp((b.age+=dt)/b.duration,0,1)
 // Recheck the far pavement before the weight transfer. A passing vehicle
 // can close the gap between take-off and planting the leading foot.
 if(t<.5&&occupied(g,b.end))b.retreat=true
 const k=ease(t),dest=b.retreat?b.from:b.end
 const start=t<.5?b.from:b.at,finish=t<.5?b.at:dest
 const u=t<.5?2*k:2*k-1
 const x=start.x+(finish.x-start.x)*u,z=start.z+(finish.z-start.z)*u
 g.distanceWalked+=Math.hypot(p.x-x,p.z-z)
 p.x=x;p.z=z;p.yaw+=turn(p.yaw,b.dir)*Math.min(1,dt*22)
 p.strideYaw=p.yaw;p.speed=p.bank=p.pivot=p.landing=p.pace=p.run=0
 g.jumped=(b.h-.18)*Math.sin(Math.PI*t)+b.launch*(1-ease(t*2))
 if(t===1){
  g.vault=null;g.jumped=0;p.landing=.85
 }
}

// A normal jump cannot clear a roof. Grab a stationary car only while
// pushing towards it on the way up. Do not cross a wall or a second car.
export function climbAhead(g,yaw){
 const p=g.person,reach=walk(p,yaw,.84)
 let car,gap=.68
 for(const v of [...g.nearCars(p),...g.traffic]){
  if(v.type!=='car'||Math.abs(v.speed)>.45||dist(p,v)>3)continue
  const d=g.vehicleGap(v,p)
  if(d<0||d>=gap||g.vehicleGap(v,reach)>-.07)continue
  car=v;gap=d
 }
 if(!car)return
 const dir=Math.atan2(car.x-p.x,car.z-p.z)
 if(Math.abs(turn(yaw,dir))>1.17)return
 // Stay on the near half of the vehicle. Step up onto the bonnet
 // instead of sliding across the entire length to the roof.
 const c=Math.cos(car.yaw),s=Math.sin(car.yaw)
 const along=(p.x-car.x)*s+(p.z-car.z)*c
 const end=walk(car,car.yaw,clamp(along,-1.62,1.58))
 const h=g.surface(car,end.x,end.z)
 if(!(h>.45))return
 const others=[g.tram,...g.traffic,...g.nearCars(p),...(g.city.buses||[])].filter(v=>v!==car&&dist(v,p)<10)
 for(let i=1;i<=8;i++){
  const x=p.x+(end.x-p.x)*i/8,z=p.z+(end.z-p.z)*i/8
  if(!g.city.inside({x,z},1)||g.city.blocks(x,z,.29)||g.city.obstacle(x,z,.29)||
     others.some(v=>g.vehicleGap(v,{x,z})<.29))return
 }
 return {kind:'climb',t:0,car,x:car.x,z:car.z,yaw:car.yaw,end,from:{x:p.x,z:p.z},
  dir:Math.atan2(end.x-p.x,end.z-p.z),launch:g.jumped,h,duration:.56+.21*h}
}

export function advanceClimb(g,dt){
 const a=g.climb,v=a.car,p=g.person
 if(Math.abs(v.speed)>.65||dist(a,v)>.18||Math.abs(turn(a.yaw,v.yaw))>.12||g.encounter.locked){
  g.climb=null;g.vy=0
  return
 }
 const t=a.t=Math.min(1,a.t+dt/a.duration)
 const pull=ease((t-.35)/.65)
 const x=a.from.x+(a.end.x-a.from.x)*pull,z=a.from.z+(a.end.z-a.from.z)*pull
 g.distanceWalked+=Math.hypot(p.x-x,p.z-z)
 p.x=x;p.z=z;p.yaw+=turn(p.yaw,a.dir)*Math.min(1,dt*17)
 p.strideYaw=p.yaw;p.speed=p.bank=p.landing=p.pivot=p.pace=p.run=0
 g.jumped=a.launch+(a.h-a.launch)*ease(t/.64)+.07*Math.sin(Math.PI*t)
 g.vy=0
 if(t===1){
  g.climb=null
  g.jumped=g.surface(v,x,z)
  g.land(g.jumped+.04)
  p.landing=.28
 }
}
