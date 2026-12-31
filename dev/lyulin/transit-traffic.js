import {grid} from './world.js'

// Half-extents of the painted bodies in metres, without mirrors.
// Test both sets of local axes, including the swinging tail on a bend.
const shapes={car:[.93,2.17],van:[1,2.4],bus:[1.275,6.04],tram:[1.24,6.14]}
export function separation(a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const [w,h]=shapes[a.type],[u,v]=shapes[b.type]
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw),f=Math.sin(b.yaw),g=Math.cos(b.yaw)
 const cos=Math.abs(s*f+c*g),sin=Math.abs(s*g-c*f)
 return Math.max(Math.abs(dx*c-dz*s)-w-u*cos-v*sin,Math.abs(dx*s+dz*c)-h-v*cos-u*sin,
                 Math.abs(dx*g-dz*f)-u-w*cos-h*sin,Math.abs(dx*f+dz*g)-v-h*cos-w*sin)
}
export function obstructed(current,next,other){
 if(other===current||Math.abs(other.x-next.x)>13||Math.abs(other.z-next.z)>13)return false
 const gap=separation(next,other)
 // A vehicle pushed into the safety margin can still back away.
 return gap<.13&&gap<separation(current,other)-1e-6
}

export function blockedTransit(game,body,next){
 const hit=v=>obstructed(body,next,v)
 return game.traffic.some(hit)||game.nearCars(next).some(hit)||
  (game.ride?.type==='car'||game.ride?.type==='van')&&hit(game.ride)
}

// Reserve the swept route before populating curb spaces. The centre of a
// 12 m vehicle alone misses parked cars alongside the outside of a turn.
export function reserveCorridors(city){
 const lanes=grid(15)
 const mark=(x,z,yaw,type)=>{
  lanes.add(x,z,x,z,10,{x,z,yaw,type})
 }
 for(const r of city.lines){
  for(let d=0;d<r.length+2;d+=2){
   const p=r.sample(d),a=r.sample(d-5),b=r.sample(d+5)
   mark(p.x,p.z,Math.atan2(b.x-a.x,b.z-a.z),'bus')
  }
 }
 const rail=city.track
 for(let d=0;d<rail.length+2;d+=2){
  const p=rail.sample(d),a=rail.sample(d-4),b=rail.sample(d+4)
  mark(p.x,p.z,Math.atan2(b.x-a.x,b.z-a.z),'tram')
 }
 return (point,yaw)=>{
  const v={x:point.x,z:point.z,yaw,type:'car'}
  return lanes.at(v.x,v.z).some(q=>Math.abs(q.x-v.x)<10&&Math.abs(q.z-v.z)<10&&separation(q,v)<.43)
 }
}

// Brake before crossing the swept path of a nearby service. A vehicle
// already inside the crossing must keep moving until its tail is clear.
export function givePriority(t,body){
 const dx=t.x-body.x,dz=t.z-body.z
 if(dx*dx+dz*dz>31*31)return false
 const dir=body.speed<0?-1:1,s=Math.sin(body.yaw)*dir,c=Math.cos(body.yaw)*dir
 const along=dx*s+dz*c,side=dx*c-dz*s
 if(along< -10||along>10+Math.abs(body.speed)*1.6)return false
 const approach=Math.sin(t.yaw)*c-Math.cos(t.yaw)*s
 if(approach*side>=0||Math.abs(side)<3.7)return false
 return Math.abs(side)<4.5+Math.abs(approach)*(.55+t.speed*t.speed/26)
}

// Ease out of a head-on conflict or make space for the swinging rear.
// Parked and player-driven cars always retain their physical positions.
export function yieldToService(game,t,body,dt){
 const dx=t.x-body.x,dz=t.z-body.z
 if(dx*dx+dz*dz>21*21)return false
 const dir=body.speed<0?-1:1,s=Math.sin(body.yaw)*dir,c=Math.cos(body.yaw)*dir
 const along=dx*s+dz*c,side=dx*c-dz*s
 if(along< -11||Math.abs(side)>4)return false
 const gap=separation(t,body)
 if(gap>13)return false
 const facing=Math.sin(t.yaw)*s+Math.cos(t.yaw)*c
 const tail=along< -3
 if(tail&&gap>1.3)return false
 if(facing>.15&&t.speed>1)return false
 if(!tail&&facing>.15&&t.idle<1.6&&gap>.2)return false
 const d=Math.min(13,Math.max(0,along))
 const future={type:body.type,yaw:body.yaw,x:body.x+s*d,z:body.z+c*d}
 if(!tail&&separation(t,future)>.42&&gap>.2)return false
 const chosen=t.yieldFor===body&&t.yieldUntil>game.trafficTime
 const direction=chosen?t.yieldDirection:Math.abs(side)>.1?Math.sign(side):1
 const step=Math.min(.14,dt*1.95)
 const next={type:'car',yaw:t.yaw}
 const conflict=q=>q!==t&&Math.abs(q.x-t.x)<14&&Math.abs(q.z-t.z)<14&&obstructed(t,next,q)
 const shifts=tail?[[-1,.1],[-.65,.7],[-.4,1]]:[[1,.65],[.45,1],[-.58,1],[0,1],[1,0]]
 // A crosswise car can be boxed in by a queue behind it and the
 // bus nose ahead. Allow a shallow slide past the corner of the bus.
 if(!tail&&t.idle>2&&Math.abs(facing)<.6)shifts.push([-1,.25])
 // In a parallel queue there may be room only to reverse along the
 // flank of the bus. Keep testing every short step against all bodies.
 if(!tail&&t.idle>2&&gap<.4&&facing>.6)shifts.push([-.9,.53],[-1,.24])
 // An occupied shoulder can otherwise leave two vehicles waiting for
 // each other. Commit to the alternative side until the manoeuvre ends.
 const options=!tail&&!chosen&&t.idle>2?[direction,-direction]:[direction]
 for(const sign of options)for(const [forward,out] of shifts){
  next.x=t.x+step*(sign*c*out+forward*s)
  next.z=t.z+step*(-sign*s*out+forward*c)
  if(conflict(body)||!game.space(next,t.yaw)||game.nearCars(t).some(conflict)||
     game.traffic.some(conflict)||game.city.buses?.some(conflict)||conflict(game.tram))continue
  if(sign!==direction){
   t.yieldFor=body;t.yieldUntil=game.trafficTime+3;t.yieldDirection=sign
  }
  t.x=next.x;t.z=next.z
  t.speed=0;t.braking=true;t.idle=(t.idle||0)+dt
  return true
 }
 return false
}

// Give traffic on the intersecting road time to stop before the crossing,
// including vehicles which approach from behind a curve. Check a short
// strip of the actual route, not a ray along the current heading.
export function priorityCorridor(bus){
 const samples=[]
 const {route}=bus
 for(let d=0;d<=38;d+=4){
  const pos=route.sample(bus.s+d),a=route.sample(bus.s+d-5),b=route.sample(bus.s+d+5)
  samples.push({...pos,type:'bus',yaw:Math.atan2(b.x-a.x,b.z-a.z)})
 }
 return vehicle=>{
  if(vehicle===bus||Math.abs(vehicle.x-bus.x)>48||Math.abs(vehicle.z-bus.z)>48)return false
  let before=Infinity,after=Infinity
  const stop=1.25+vehicle.speed**2/(vehicle.type==='car'?22:14)
  const next={type:vehicle.type,yaw:vehicle.yaw,x:vehicle.x+stop*Math.sin(vehicle.yaw),z:vehicle.z+stop*Math.cos(vehicle.yaw)}
  for(const sample of samples){
   before=Math.min(before,separation(vehicle,sample))
   if(before<.36)return false
   after=Math.min(after,separation(next,sample))
  }
  return after<.35
 }
}
