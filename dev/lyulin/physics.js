import {clamp,walk,dist} from './world.js'

// Metres, seconds and tonnes. Rounded vehicle footprints use overlapping discs
// along the wheelbase so that a corner can glance off a post without snagging.
const fixed=v=>v?.type==='tram'||v?.type==='bus'
const bodies={
 bus:{r:1.27,axles:[-4.8,-3.2,-1.6,0,1.6,3.2,4.8],mass:Infinity,inertia:Infinity},
 car:{r:.94,axles:[-1.18,0,1.18],mass:1.35,inertia:2.55},
 van:{r:1.02,axles:[-1.44,-.48,.48,1.44],mass:2.35,inertia:5.7},
 tram:{r:1.24,axles:[-4.9,-3.3,-1.65,0,1.65,3.3,4.9],mass:28,inertia:Infinity}
}
export function stop(v){
 v.speed=v.curvature=v.slide=v.spin=v.lean=v.rattle=v.steering=v.wheelAngle=v.pitch=0
}
function velocity(v){
 const sin=Math.sin(v.yaw),cos=Math.cos(v.yaw),side=v.slide||0
 return {x:v.speed*sin+side*cos,z:v.speed*cos-side*sin}
}
function apply(v,x,z,torque){
 if(v.type==='bus')return
 const {mass,inertia}=bodies[v.type],sin=Math.sin(v.yaw),cos=Math.cos(v.yaw)
 v.speed+=(x*sin+z*cos)/mass
 if(v.type==='tram')return
 v.slide=clamp((v.slide||0)+(x*cos-z*sin)/mass,-16,16)
 v.spin=clamp((v.spin||0)+torque/inertia,-2.9,2.9)
}
function lever(v,x,z,nx,nz){
 return (z-v.z)*nx-(x-v.x)*nz
}
function solve(game,v,contact,other){
 const {x,z,nx,nz,kind,depth}=contact
 const a=bodies[v.type],b=other&&bodies[other.type]
 const av=velocity(v),bv=other?velocity(other):{x:0,z:0}
 const arm=lever(v,x,z,nx,nz),armB=other?lever(other,x,z,nx,nz):0
 const closing=(bv.x-av.x)*nx+(bv.z-av.z)*nz+armB*(other?.spin||0)-arm*(v.spin||0)
 const ma=1/a.mass,mb=b?1/b.mass:0
 if(!other&&contact.segment?.surface&&closing>0&&!fixed(v)){
  const loss=game.city.damage.contact(game.time,contact,closing,a.mass)
  if(loss){
   // Remove the section before penetration correction, otherwise the
   // bumper gets pushed back out of the hole it just made.
   const j=loss/(ma+arm*arm/a.inertia)
   apply(v,nx*j,nz*j,arm*j)
   const surface=contact.segment.surface
   game.impact(surface==='wall'?'masonry':surface==='post'?'post':'railing',closing,x,z,nx,nz,v,null)
   return
  }
 }
 const split=v.type==='tram'?0:fixed(other)?1:ma/(ma+mb)
 const push=(depth+.002)*split
 v.x+=nx*push;v.z+=nz*push
 if(other&&!fixed(other)){
  const share=(depth+.002)*(1-split)
  other.x-=nx*share;other.z-=nz*share
  if(game.carIndex?.cell.has(other))game.carIndex.update(other)
 }
 if(closing<=.01)return
 const restitution=other?.type==='tram'?.04:other?.type==='car'?.16:kind==='metal'?.22:.1
 const j=(1+restitution)*closing/(ma+mb+arm*arm/a.inertia+(b?armB*armB/b.inertia:0))
 // Coulomb friction dissipates energy tangentially while preserving a glancing slide.
 const tangent=(av.x-bv.x)*nz-(av.z-bv.z)*nx
 const friction=clamp(-tangent/(ma+mb),-j*.26,j*.26)
 const fx=j*nx+friction*nz,fz=j*nz-friction*nx
 apply(v,fx,fz,arm*j)
 if(other){
  apply(other,-fx,-fz,-armB*j)
  if(!fixed(other)&&closing>.4){
   game.loose.add(other)
   other.crashed=game.time
  }
 }
 if(closing>2.2){
  game.impact(contact.glass?'glass':kind,closing,x,z,nx,nz,v,other)
 }else if(Math.abs(tangent)>4&&kind==='metal')game.sound('scrape')
}
function wall(game,v){
 const body=bodies[v.type]
 let contact
 for(const offset of body.axles){
  const pt=walk(v,v.yaw,offset),hit=game.city.obstacle(pt.x,pt.z,body.r)
  if(!hit||hit.depth<=(contact?.depth||0))continue
  if(hit.d<.00001){
   const angle=Math.sin(v.yaw-hit.yaw)>0?hit.yaw-Math.PI/2:hit.yaw+Math.PI/2
   contact={...hit,nx:Math.sin(angle),nz:Math.cos(angle)}
  }else contact={...hit,nx:(pt.x-hit.x)/hit.d,nz:(pt.z-hit.z)/hit.d}
 }
 if(contact)solve(game,v,contact,null)
}
function pair(game,v,o){
 if(o===v||dist(v,o)>(fixed(o)||fixed(v)?12:5.4))return
 const a=bodies[v.type],b=bodies[o.type]
 let contact
 for(const u of a.axles){
  const p=walk(v,v.yaw,u)
  for(const w of b.axles){
   const q=walk(o,o.yaw,w),d=dist(p,q),depth=a.r+b.r-d
   if(depth<=(contact?.depth||0))continue
   const nx=d>.00001?(p.x-q.x)/d:Math.cos(v.yaw),nz=d>.00001?(p.z-q.z)/d:-Math.sin(v.yaw)
   contact={x:p.x-nx*a.r,z:p.z-nz*a.r,nx,nz,depth,kind:'vehicle'}
  }
 }
 if(contact)solve(game,v,contact,o)
}
export function vehicleContacts(game,v){
 for(const other of game.nearCars(v))if(Math.abs(v.x-other.x)<=12&&Math.abs(v.z-other.z)<=12)pair(game,v,other)
 for(const other of game.traffic)pair(game,v,other)
 for(const bus of game.city.buses||[])pair(game,v,bus)
 if(v!==game.tram)pair(game,v,game.tram)
}
export function moveCar(game,v,dt,steer=0,handbrake=false){
 // Resolve intermediate poses as well as the end pose. This protects thin
 // rails and posts at speed, even when a browser frame takes 100 ms.
 const steps=Math.max(1,Math.ceil(dt*(Math.hypot(v.speed,v.slide||0)+2.5*Math.abs(steer+(v.spin||0)))/.32))
 for(let i=0;i<steps;i++)integrate(game,v,dt/steps,steer,handbrake)
 if(game.carIndex?.cell.has(v))game.carIndex.update(v)
}
function integrate(game,v,dt,steer,handbrake){
 const previous={x:v.x,z:v.z,yaw:v.yaw}
 const slip=Math.abs(v.slide||0)
 v.slide=(v.slide||0)*Math.exp(-dt*(handbrake?1.55:slip>3?3.6:8.7))
 v.spin=(v.spin||0)*Math.exp(-dt*3.4)
 // Steering turns the tyres, but impact yaw alone cannot rotate linear
 // momentum. Preserve the pre-spin velocity, then let tyre friction act.
 const angle=v.spin*dt,c=Math.cos(angle),s=Math.sin(angle)
 const forward=v.speed*c+v.slide*s
 v.slide=v.slide*c-v.speed*s
 v.speed=forward
 v.yaw+=steer*dt+angle
 const velocityNow=velocity(v)
 v.x+=velocityNow.x*dt;v.z+=velocityNow.z*dt
 if(!game.city.inside(v,2.6)){
  Object.assign(v,previous)
  stop(v)
  return
 }
 vehicleContacts(game,v)
 // A second pass resolves the opposite corner when turning into a wall.
 wall(game,v);wall(game,v);wall(game,v)
 if(game.city.blocks(v.x,v.z)){
  Object.assign(v,previous)
  stop(v)
 }
 v.rattle=(v.rattle||0)*Math.exp(-dt*9)
 if(v!==game.player||Math.abs(v.speed)<1.9)return
 const axle=v.type==='van'?1.46:1.31
 let contact=0
 for(const offset of [axle,-axle]){
  const wheel=walk(v,v.yaw,offset)
  const rail=game.city.railContact(wheel.x,wheel.z)
  if(rail)contact=Math.max(contact,Math.abs(Math.sin(v.yaw-rail.yaw)))
 }
 if(contact>.2&&!v.onRail){
  v.rattle=Math.min(1,Math.abs(v.speed*contact)/11)
  v.speed*=1-.015*contact
  game.sound('rail')
 }
 v.onRail=contact>.2
}
export function settle(game,dt){
 for(const v of game.loose){
  if(v===game.ride){game.loose.delete(v);continue}
  v.speed-=clamp(v.speed,-dt*5.2,dt*5.2)
  moveCar(game,v,dt)
  if(Math.abs(v.speed)+Math.abs(v.slide)+Math.abs(v.spin)<.09){
   stop(v)
   game.loose.delete(v)
  }
 }
}
