import {dist,walk,clamp} from './world.js'

// The bikes are a game activity at the six park viewpoints. These are not
// a map of actual rental stations and have no connection to the registers.
export function bikeStands(city){
 const park=city.data.park
 if(!park)return []
 return park.visits.map(p=>{
  const yaw=Math.atan2(p.door[0]-p.x,p.door[1]-p.z)
  for(const side of [1,-1,1.8,-1.8,0]){
   const at=walk(p,yaw,2.1,side*1.19),heading=yaw-.69
   if([-.65,0,.65].every(d=>{
    const {x,z}=walk(at,heading,d)
    return city.inside({x,z})&&!city.obstacle(x,z,.35)&&!city.blocks(x,z,.35)&&!park.wet(x,z)
   }))return {...at,yaw:heading}
  }
 }).filter(Boolean)
}
export function bikeWithin(game,range){
 const p=game.person
 let best=game.parkedBike
 if(best&&dist(p,best)>=range)best=null
 for(const q of game.stands){
  if(Math.abs(q.x-p.x)>range||Math.abs(q.z-p.z)>range)continue
  if(dist(p,q)<range&&(!best||dist(p,q)<dist(p,best)))best=q
 }
 return best
}
export function nearbyBike(game,range=3.9){
 if(game.bike||game.ride||game.passage||game.vault||game.carAction||game.stories.active||game.nav?.course||
    game.support||game.jumped||game.petTime>0||game.encounter.locked||game.encounter.wanted)return
 return bikeWithin(game,range)
}
export function toggleBike(game){
 const b=game.bike,p=game.person
 if(b){
  b.stopping=true
  if(p.speed<.18&&!game.airborne)parkBike(game)
  return true
 }
 const spot=nearbyBike(game)
 if(!spot)return false
 if(!game.clearPath(p,spot)||!fits(game,p,p.yaw)){
  game.notify('bikeSpace')
  return false
 }
 if(spot===game.parkedBike)game.parkedBike=null
 game.bike={variant:spot.variant||0,kind:'bike',speed:0,turn:0,lean:0,lift:0,manual:0,spoke:0,crank:Math.PI*.5,age:0,stopping:false}
 p.speed=p.run=p.pace=p.pivot=p.bank=p.landing=0
 game.sound('bell')
 return true
}
function parkBike(game){
 const p=game.person
 // Keep the rider on the same side of any wall, stationary car or canal.
 for(const side of [1,-1,0]){
  const q=walk(p,p.yaw,0,side*.78)
  if(fits(game,q,p.yaw)&&game.clearPath(p,q)){
   game.parkedBike={...q,yaw:p.yaw,variant:game.bike.variant}
   break
  }
 }
 game.resetWalk()
}
function fits(game,p,yaw){
 const c=game.city
 const groups=[game.nearCars(p),game.traffic,c.buses||[],[game.tram]]
 for(const d of [0,.62,-.54]){
  const q=d?walk(p,yaw,d):p
  if(!c.inside(q,1)||c.blocks(q.x,q.z,.29)||c.obstacle(q.x,q.z,.29))return false
  for(const group of groups){
   for(const v of group){
    if(Math.abs(q.x-v.x)<8&&Math.abs(q.z-v.z)<8&&game.vehicleGap(v,q)<.29)return false
   }
  }
 }
 return !game.wet(p)
}

export function hop(game){
 const b=game.bike
 if(!b||game.airborne||b.stopping||game.encounter.locked)return
 game.vy=4.2+.13*b.speed
 b.takeoff={x:game.person.x,z:game.person.z}
 game.sound('jump')
}
const chase=(a,b,step)=>a+clamp(b-a,-step,step)
export function pedal(game,dt,key){
 const b=game.bike,p=game.person
 b.age+=dt
 const floor=!game.airborne
 const brake=b.stopping||key.go<-.06
 const gas=brake?0:Math.max(0,key.go)
 const lane=game.city.data.park.lane(p.x,p.z)
 const onTrack=lane.d<lane.w*.5+.35||game.city.street(p.x,p.z).d<6
 const top=([key.run?12.4:9.1,7,23,14][b.variant||0])*(onTrack?1:.69)
 const pace=gas*top
 if(floor)b.speed=chase(b.speed,pace,dt*(brake?10.4:gas&&b.speed<pace?(b.variant===2?7.2:4.7):1.55+(onTrack?0:2)))
 const lift=key.manual&&b.speed>2.6&&!brake&&Math.abs(b.turn)<.66
 b.lift=chase(b.lift,lift?1:0,dt*(lift?2.45:3.85))
 b.turn+=(key.steer-b.turn)*(1-Math.exp(-dt*10))
 const rate=b.turn*(2.4/(1+.095*b.speed))*(1-b.lift*.42)*(floor?1:.24)
 b.lean+=(-clamp(rate*b.speed*.056,-.52,.52)-b.lean)*(1-Math.exp(-dt*8))
 p.landing*=Math.exp(-dt*11)
 const angle=p.yaw+rate*dt
 const next=walk(p,angle,b.speed*dt)
 if(fits(game,next,angle)){
  Object.assign(p,next,{yaw:angle})
  const ds=b.speed*dt
  b.spoke+=ds/.315
  if(gas&&floor)b.crank+=ds*.87
  if(b.lift>.76&&floor)b.manual+=ds
 }else{
  if(b.speed>3)game.sound('bump')
  b.speed=0;b.lift=0;b.manual=0;b.takeoff=null
  if(fits(game,p,angle))p.yaw=angle
 }
 p.speed=b.speed
 if(!floor){
  game.jumped+=game.vy*dt
  game.vy-=16*dt
  if(game.jumped<=0){
   game.jumped=game.vy=0
   p.landing=1
   const length=b.takeoff?dist(b.takeoff,p):0
   if(length>1)game.notify('bikeJump',length)
   b.takeoff=null
   game.sound('tap')
  }
 }
 if(b.lift<.25&&b.manual){
  if(b.manual>=3)game.notify('wheelie',b.manual)
  b.manual=0
 }
 if(b.stopping&&p.speed<.18&&!game.airborne)parkBike(game)
}
