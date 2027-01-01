import {blockedTransit,givePriority,obstructed,separation,yieldToService} from './transit-traffic.js?v=street1'
import {carSurface} from './fleet.js?v=ride40'
import {curbPose} from './parking.js?v=city20'
import {Encounter} from './encounter.js?v=links51'
import {crumple} from './bodywork.js?v=motors21'
import {StreetStories} from './street-stories.js?v=links51'
import {approachCar,advanceCarAction,leaveCar} from './car-actions.js?v=links51'
import {rideHeight,handling} from './ride-dynamics.js?v=city4'
import {taxiStep} from './rides.js'
import {raceStep} from './west-park.js?v=park1'
import {bikeStands,pedal,hop} from './bmx.js?v=city4'
import {vaultAhead,advanceVault,climbAhead,advanceClimb} from './vault.js?v=links51'
import {stride} from './gait.js'
import {advancePassage,stairEntry} from './passage.js?v=links51'
import {planStop,parkingPose} from './kerbside.js?v=city4'
import {planTurn,turnStep} from './turnaround.js?v=street1'
import {dist,walk,clamp,turn,rand,home,spawn,start} from './world.js'
import {moveCar,settle,stop} from './physics.js'
import {servicesStep,connections,alight} from './service.js'
const palette=[0xa92925,0x1d395a,0x9ca5a7,0x393e42,0xf5f2e7,0x49666c,0x71333a,0xc1c5c6,0x252731,0xb6aba1,0x556676]
const approach=(v,t,step)=>v+clamp(t-v,-step,step)
const trafficOffset=(e,right=false)=>e.laneOffset??(e.one?(right?1.35:-1.35):1.55)
const fixed=(type,at,yaw=0)=>({...at,type,yaw,speed:0})
// Signed distance to an oriented vehicle. Rounded corners let the player
// brush past a bumper, and an overlapping vehicle never traps the walker.
function clearance(v,x,z,contact){
 const dx=x-v.x,dz=z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const large=v.type==='tram'||v.type==='bus',van=v.type==='van'
 const u=dx*c-dz*s,w=dx*s+dz*c
 const a=Math.abs(u)-(large?1.18:van?.94:.87)
 const b=Math.abs(w)-(large?6.05:van?2.36:2.01)
 const outside=Math.hypot(Math.max(0,a),Math.max(0,b))
 if(contact){
  const lateral=Math.sign(u)*(outside?Math.max(0,a)/outside:Number(a>=b))
  const along=Math.sign(w)*(outside?Math.max(0,b)/outside:Number(b>a))
  contact.x=lateral*c+along*s
  contact.z=along*c-lateral*s
 }
 return outside+Math.min(0,Math.max(a,b))
}
export class Game{
 constructor(city,notify=()=>{},sound=()=>{}){
  this.city=city;this.notify=notify;this.sound=sound
  const rng=this.random=rand(344),track=city.track
  this.person=fixed('foot',spawn,start.yaw)
  this.encounter=new Encounter(this)
  this.stories=new StreetStories(this)
  this.van=fixed('van',home,home.yaw)
  this.van.color=0xffac20
  this.cars=[this.van]
  this.dogs=[]
  this.stands=bikeStands(city);this.bike=this.parkedBike=null
  const rail=track.closest(start.x,start.z)
  this.tram=fixed('tram',{},0)
  this.placeTram(rail.s-12,1)
  this.water=city.data.ground.filter(r=>r[0]===1)
  this.traffic=[];this.ride=null
  this.localServices=[]
  this.localVehicles=[]
  this.distanceWalked=0;this.time=0;this.trafficTime=0;this.support=null;this.jumped=0;this.vy=0;this.petTime=0;this.hits=0
  this.driverExit=null;this.station=null;this.taken=new Set()
  this.vault=this.climb=null;this.carAction=null;this.glass=null
  this.loose=new Set();this.shock=null
  this.nav=null;this.lastImpact=-10;this.toot=0
  const dog=(p,yaw)=>this.dogs.push({...city.clear(p,1),yaw,index:this.dogs.length,met:false})
  dog(walk(start,start.yaw,5,5.65),start.yaw+Math.PI)
  const shelters=city.stops.filter(t=>!t.opposite)
  for(const [i,side] of [[1,-9],[4,-11.6],[5,-5.7],[7,5]]){
   const t=shelters[i]
   dog(walk(t,t.yaw,4,side),t.yaw-.85)
  }
  for(const e of [city.street(start.x,start.z),...city.edges.filter(e=>e.len>=18&&rng()<.043)]){
   if(this.cars.length>=88)break
   // Dedicated kerb rows already reserve access and a clear traffic lane.
   if(e.hasBays)continue
   const ref=e.from||start
   const p=walk(ref,e.yaw,e.from?e.len*.5:-22,e.w*.5-1.08)
   if(!city.inside(p,12)||city.transitLane?.(p,e.yaw)||!this.space(p,e.yaw)||this.cars.some(a=>dist(a,p)<14)||city.nearShop(p.x,p.z,3.8))continue
   this.cars.push({...fixed('car',p,e.yaw),color:palette[this.cars.length%palette.length]})
  }
  this.cars.forEach((v,i)=>{v.id=i;v.initial={x:v.x,z:v.z,yaw:v.yaw}})
  // Unbatched parked cars keep the render order of the individual
  // models, independently of how many instanced cars precede them.
  this.bodyCount=this.cars.length
  this.roads=new Map()
  for(const e of city.edges)if(e.len>10&&city.inside(e.from,4)){
   const id=Math.floor(e.from.x/100)*10000+Math.floor(e.from.z/100)
   if(!this.roads.has(id))this.roads.set(id,[])
   this.roads.get(id).push(e)
  }
  for(let i=0;i<22;i++){
   const car=fixed('car',{},0);car.bodyNumber=i+1;car.color=palette[(i+2)%palette.length];car.limit=7+rng()*6
   this.traffic.push(car);this.relocate(car,true)
  }
  this.queueAtVan()
 }
 park(poses){
  for(const p of poses){
   if(this.city.transitLane?.(p,p.yaw))continue
   const id=this.cars.length
   const car={...fixed('car',p,p.yaw),id,color:p.color??palette[(p.batch?p.batch+Math.floor(p.batch/palette.length)*3:id)%palette.length],initial:{...p}}
   if(!p.batch)car.bodyNumber=++this.bodyCount
   this.cars.push(car)
   this.carIndex?.update(car)
  }
 }
 get player(){return this.ride||this.person}
 nearCars(p,range){return this.carIndex?.around(p,range)||this.cars}
 get target(){return this.nav}
 placeTram(s,dir){
  const rail=this.city.track
  s=clamp(s,0,rail.length)
  const p=rail.sample(s),a=rail.sample(s-4),b=rail.sample(s+4)
  Object.assign(this.tram,{x:p.x,z:p.z,yaw:Math.atan2(b.x-a.x,b.z-a.z)+(dir<0?Math.PI:0),s,dir})
 }
 space(p,yaw){
  for(const d of [0,1.42,-1.42]){
   const t=walk(p,yaw,d)
   if(!this.city.inside(t,1)||this.city.obstacle(t.x,t.z,1.04)||this.city.blocks(t.x,t.z,1.04))return false
  }
  return true
 }
 // Prefer the closest door over the nose of a different car in a tight row.
 get nearbyCar(){
  if(this.bike||this.ride||this.passage||this.airborne||this.jumped>.05||this.petTime>0||this.encounter.locked)return
  const p=this.person
  let best,score=Infinity
  const check=v=>{
   if(v.type!=='car'||Math.abs(v.x-p.x)>4.4||Math.abs(v.z-p.z)>4.4||
      Math.abs(v.speed)>1.2||this.loose.has(v))return
   const gap=clearance(v,p.x,p.z)
   if(gap>(v.initial?2.25:3.2))return
   const rank=gap+.12*dist(p,v)
   if(rank>=score||!this.clearPath(p,v))return
   best=v;score=rank
  }
  for(const v of this.nearCars(p))check(v)
  for(const v of this.traffic)check(v)
  return best
 }
 get action(){
  if(this.bike||this.passage||this.encounter.over||this.carAction||this.jumped||this.vy||this.vault)return
  if(this.ride?.type==='bus')return {key:this.ride.dwell?'leave':this.ride.exit?'requested':'request',item:this.ride}
  if(this.ride)return {key:'leave',item:this.ride}
  let choice=null,score=Infinity
  const check=(item,key,max)=>{
   const d=dist(this.person,item.platform||item)
   if(d>=max||d>=score)return
   if((key==='van'||key==='pet')&&!this.clearPath(this.person,item))return
   score=d;choice={item,key}
  }
  check(this.van,'van',4.95)
  const car=this.nearbyCar
  if(car)check(car,car.claimed?'car':'steal',4.5)
  check(this.tram,'tram',7.4)
  for(const d of this.dogs)check(d,'pet',2.55)
  for(const stop of this.city.stops)check(stop,'board',6.3)
  if(!choice||score>3.2){
   const current=connections(this.city,this.person,8)
   if(current)return {key:'services',item:current}
  }
  return choice
 }
 releaseDriver(item,exit){
  // Keep the same physical body. The traffic controller must stop moving it.
  this.traffic.splice(this.traffic.indexOf(item),1)
  item.parking=item.manoeuvre=null
  item.service=item.goal=item.hold=item.stopped=null
  item.taken=true;item.braking=false
  this.cars.push(item);this.taken.add(item)
  this.carIndex?.update(item)
  if(exit)this.driverExit={...exit,action:this.carAction,yaw:Math.atan2(item.x-exit.x,item.z-exit.z)}
  item.crashed=null
 }
 enter(item){
  if(this.traffic.includes(item)){
   if(this.nearbyCar===item)this.takeCar()
   return
  }
  this.resetWalk()
  this.ride=item;stop(item);this.loose.delete(item);this.petTime=0;this.jumped=this.vy=0
  this.sound(item===this.tram?'bell':'enter')
  if(item===this.tram)this.notify('driveTram')
 }
 takeCar(car=this.nearbyCar){
  if(!car)return
  if(!approachCar(this,car))this.notify('blockedCar')
 }
 adjustWipers(car=this.stories.wiperTarget){
  if(car&&!approachCar(this,car,true))this.notify('blockedWipers')
 }
 liftWipers(){
  const car=this.stories.liftable
  if(car)this.adjustWipers(car)
 }
 clearPath(from,to){
  const steps=Math.ceil(dist(from,to)/.35)
  for(let i=1;i<steps;i++){
   const x=from.x+(to.x-from.x)*i/steps,z=from.z+(to.z-from.z)*i/steps
   if(this.city.obstacle(x,z,.22))return false
  }
  return true
 }
 exitPoint(v){
  const tram=v===this.tram
  // Step out by this door. In a tight lot a 2 m dismount can put you
  // closer to the next driver's door and silently target the wrong car.
  const sides=tram?[-2.45,2.45]:
   v.type==='car'?[-1.36,1.36,-2.1,2.1].map(n=>n*(v.brokenWindow||-1)):[2.1,-2.1]
  const clear=(q,c)=>{
   if(c===v)return true
   const x=q.x-c.x,z=q.z-c.z,cos=Math.cos(c.yaw),sin=Math.sin(c.yaw)
   return Math.abs(x*cos-z*sin)>(c===this.tram?1.7:1.42)||
     Math.abs(x*sin+z*cos)>(c===this.tram?6.6:2.85)
  }
  for(const offset of tram?[0,3.7,-3.7,1.8,-1.8]:[0,.8,-.8,1.6,-1.6,2.38,-2.38]){
   for(const side of sides){
    const q=walk(v,v.yaw,offset,side)
    if(!this.city.inside(q,1)||this.city.obstacle(q.x,q.z,.43)||this.city.blocks(q.x,q.z,.43))continue
    if(!this.clearPath(walk(v,v.yaw,offset),q))continue
    if(clear(q,this.tram)&&(!this.city.buses||this.city.buses.every(c=>clear(q,c)))&&this.nearCars(q).every(c=>clear(q,c))&&this.traffic.every(c=>clear(q,c)))return q
   }
  }
  return null
 }
 leave(){
  if(!this.ride||this.carAction)return
  const v=this.ride
  if(Math.abs(v.speed)>3){this.notify('brake');return}
  const p=this.exitPoint(v)
  if(!p){this.notify('blockedExit');return}
  stop(v)
  if(v.type==='car')return leaveCar(this,v,p)
  this.ride=null
  Object.assign(this.person,fixed('foot',p,v.yaw))
  this.resetWalk()
  this.sound('exit')
 }
 interact(){
  const a=this.action
  if(!a||this.petTime>0||this.encounter.locked)return
  if(this.ride?.type==='bus'){alight(this);return}
  if(a.key==='services')return
  if(a.key==='leave'){this.leave();return}
  if(a.item.type==='car'){this.takeCar();return}
  if(a.key==='pet'){
   this.resetWalk()
   const p=this.person,d=a.item
   p.yaw=Math.atan2(d.x-p.x,d.z-p.z)
   Object.assign(p,this.city.clear(walk(d,p.yaw,-1.13),.35))
   d.yaw=p.yaw+Math.PI;d.met=true;this.petTime=1.6;this.petting=d
   this.sound('pet');this.notify('dog',this.dogs.filter(d=>d.met).length)
   return
  }
  if(a.key==='board'){this.placeTram(a.item.s,a.item.opposite?-1:1);this.enter(this.tram)}
  else this.enter(a.item)
 }
 jump(){
  if(this.bike)return hop(this)
  if(this.encounter.locked||this.passage||this.ride||this.airborne||this.petTime>0)return
  this.vault=this.support?null:vaultAhead(this,this.person.yaw)
  this.support=null
  this.vy=this.vault?0:3.78;this.sound('jump')
 }
 horn(){
  if(this.bike){this.toot=.52;this.sound('bell');return}
  if(this.ride&&this.toot<=0){this.sound(this.ride===this.tram?'bell':'horn');this.toot=.4}
 }
 wet({x,z}){
  const park=this.city.data.park
  return park?.contains(x,z)?park.wet(x,z):this.water.some(ring=>{
   let inside=false
   for(let i=1,j=ring.length-2;i<ring.length;j=i,i+=2){
    const a=ring[i],b=ring[i+1],c=ring[j],d=ring[j+1]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
   }
   return inside
  })
 }
 // Find a walkable arrival before leaving a moving vehicle. Never return
 // a blocked point as a fallback, even inside a large building footprint.
 landing(point){
  const city=this.city
  if(!city.inside(point))return null
  for(let r=0;r<=120;r+=1.5){
   const count=Math.max(1,Math.ceil(r*3))
   for(let i=0;i<count;i++){
    const q=walk(point,i*Math.PI*2/count,r)
    if(!city.inside(q,2)||city.blocks(q.x,q.z,.65)||city.obstacle(q.x,q.z,.6))continue
    const rd=city.street(q.x,q.z)
    if(rd.d<rd.w/2+.6||city.track.closest(q.x,q.z).d<2||this.wet(q))continue
    if(dist(q,this.tram)<7||this.nearCars(q).some(v=>dist(v,q)<3)||this.traffic.some(v=>dist(v,q)<4))continue
    return q
   }
  }
  return null
 }
 teleport(point,yaw){
  const p=this.landing(point)
  if(!p)return false
  this.visit({...p,door:[point.x,point.z]})
  if(dist(point,p)<.01)this.person.yaw=yaw
  return true
 }
 visit(shop){
  this.encounter.reset()
  this.resetWalk()
  if(this.ride)stop(this.ride)
  this.ride=null;this.nav=null
  this.shock=null;this.petTime=this.jumped=this.vy=0
  let p=this.city.clear({x:shop.x,z:shop.z},.46)
  // Player-moved vehicles can have been left where a later visit starts.
  if(this.nearCars(p).some(c=>clearance(c,p.x,p.z)<.44)){
   for(let i=0;i<16;i++){
    const q=walk(p,i*Math.PI/8,3.8)
    if(this.city.inside(q,1)&&!this.city.obstacle(q.x,q.z,.46)&&!this.city.blocks(q.x,q.z,.46)&&
       this.nearCars(q).every(c=>clearance(c,q.x,q.z)>.55)){p=q;break}
   }
  }
  Object.assign(this.person,fixed('foot',p,Math.atan2(shop.door[0]-p.x,shop.door[1]-p.z)))
  for(const t of this.traffic)if(dist(p,t)<6)this.relocate(t)
 }
 travel(where){
  const task=this.nav?.field&&['van','tram'].includes(where)?this.nav:null
  this.encounter.reset()
  this.resetWalk()
  const origin=this.player
  if(this.ride)stop(this.ride)
  this.ride=null;this.nav=task
  this.petTime=this.jumped=this.vy=0
  if(where==='tram'){
   const p=this.city.track.closest(origin.x,origin.z)
   const s=this.city.stops.reduce((a,b)=>Math.abs(p.s-a.s)<Math.abs(p.s-b.s)?a:b).s
   this.placeTram(s,s>this.city.track.length*.7?-1:1);this.enter(this.tram)
  }else if(where==='home'){
   stop(this.van);this.loose.delete(this.van)
   Object.assign(this.van,this.van.initial)
   Object.assign(this.person,fixed('foot',spawn,start.yaw))
   // A visit across town moves the traffic pool. Restore the waiting car
   // only when the street is clear and a motorist is outside view.
   const far=this.traffic.find(c=>dist(c,start)>215&&!this.loose.has(c))
   if(far)this.queueAtVan(far)
  }else if(where==='van'){
   const r=this.city.street(origin.x,origin.z)
   const spot=Number.isFinite(r.d)&&[0,6,-6,12,-12,18,-18].map(d=>walk(r,r.yaw,d)).find(p=>
    this.space(p,r.yaw)&&dist(p,this.tram)>9&&[...this.cars,...this.traffic].every(c=>c===this.van||dist(p,c)>5))
   if(spot){
    Object.assign(this.van,{x:spot.x,z:spot.z,yaw:r.yaw})
   }else Object.assign(this.van,this.van.initial)
   this.enter(this.van)
  }
  this.carIndex?.update(this.van)
  if(where!=='tram')this.notify('ready')
 }
 restart(){
  this.parkedBike=null
  this.city.damage.reset()
  this.encounter.reset(true)
  for(const a of this.encounter.actors){a.health=100;a.dead=a.hit=null}
  this.hits=0;this.station=null;this.driverExit=null
  this.shock=this.glass=null;this.loose.clear()
  this.dogs.forEach(d=>{d.met=false})
  if(this.district)Object.assign(this.district,{event:null,energy:100,wind:false,slow:0,cockpit:false})
  for(const v of this.cars){
   v.wipe=v.lights=undefined
   v.hood=v.boot=false
   v.flat=v.dirt=v.blink=v.rpm=v.gear=0
   v.springs=null;v.sample=v.bumpRoll=v.bumpPitch=v.lift=0
  }
  for(const c of this.taken)this.returnTraffic(c)
  for(const c of this.cars){stop(c);c.damage=null;c.wear=0;c.crashed=null;c.claimed=c.wipers=false;c.brokenWindow=0;Object.assign(c,c.initial);this.carIndex?.update(c)}
  this.travel('home')
  stop(this.tram)
  this.placeTram(this.city.track.closest(start.x,start.z).s-12,1)
  for(const c of this.traffic)this.relocate(c,true)
  this.queueAtVan()
 }
 queueAtVan(car=this.traffic[0]){
  // A motorist waiting behind the van makes the interaction discoverable
  // on the opening street. They follow their lane once the van pulls out.
  const p=walk(start,start.yaw,-5.2,1.35)
  if(!car||!this.space(p,start.yaw)||this.cars.some(c=>dist(c,p)<4.9)||this.traffic.some(c=>c!==car&&dist(c,p)<5))return
  const edge=this.city.edges.find(e=>e.one&&Math.abs(turn(e.yaw,start.yaw))<.01&&
    dist(start,e.from)+dist(start,e.to)<e.len+.1&&dist(start,e.from)>5.2)
  if(!edge)return
  stop(car)
  Object.assign(car,p,{edge,offset:dist(start,edge.from)-5.2,yaw:edge.yaw,right:true,braking:true,idle:0,retry:0})
 }
 returnTraffic(c){
  this.taken.delete(c)
  this.cars.splice(this.cars.indexOf(c),1)
  this.carIndex?.remove(c)
  c.taken=false
  this.traffic.push(c)
 }
 relocate(car,initial=false){
  car.parking=car.manoeuvre=null
  car.brokenWindow=0;car.wipers=car.claimed=false
  const p=this.player
  const i=Math.floor(p.x/100),j=Math.floor(p.z/100),id=i*10000+j
  if(this.zone!==id){
   this.zone=id;this.localRoads=[]
   for(let x=i-3;x<=i+3;x++)for(let z=j-3;z<=j+3;z++){
    const edges=this.roads.get(x*10000+z)
    if(edges)this.localRoads.push(...edges)
   }
  }
  let e
  const first=Math.floor(this.random()*this.localRoads.length)
  for(let k=0;k<this.localRoads.length;k++){
   const candidate=this.localRoads[(first+k)%this.localRoads.length]
   const d=dist(p,candidate.from)
   if(d<(initial?22:203)||d>(initial?189:270)||this.traffic.some(v=>v!==car&&dist(v,candidate.from)<10))continue
   const yaw=candidate.yaw
   const pose={...walk(candidate.from,yaw,0,trafficOffset(candidate)),type:'car',yaw}
   const overlaps=q=>q!==car&&Math.abs(q.x-pose.x)<11&&Math.abs(q.z-pose.z)<11&&separation(pose,q)<.4
   if(this.city.transitLane?.(pose,yaw)||this.city.track.closest(pose.x,pose.z).d<4.2)continue
   if(overlaps(this.tram)||this.city.buses?.some(overlaps)||this.nearCars(pose).some(overlaps))continue
   e=candidate;break
  }
  if(!e){
   // Sparse outskirts: wait off camera until a road becomes available.
   car.x=car.z=-9999;car.retry=this.trafficTime+.8
   return
  }
  stop(car);car.crashed=null;car.damage=null;car.wear=0;this.loose.delete(car)
  car.idle=car.retry=0;car.right=car.braking=false
  car.edge=e;car.offset=0;car.yaw=e.yaw
  Object.assign(car,walk(e.from,e.yaw,0,trafficOffset(e)))
  car.speed=car.limit
 }
 flow(dt){
  this.trafficTime+=dt
  // Abandoned cars can join traffic again only after leaving the entire
  // render radius. A parked car stays available for local exploration.
  for(const car of this.taken){
   if(dist(car,this.player)<245||this.loose.has(car))continue
   this.returnTraffic(car)
   this.relocate(car)
  }
  let park
  const visit=this.district&&this.time>(this.nextStop||25)&&!this.encounter.wanted&&!this.carAction&&
   !this.stories.active&&this.district.night<.6&&this.taken.size<4
  if(visit)this.nextStop=this.time+2.6
  // The longest priority test reaches 31 m. Keep every service that can
  // affect a car in the 285 m simulation radius, in the original order.
  const services=this.localServices,near=this.localVehicles,viewer=this.player
  services.length=0
  if(this.city.buses)for(const bus of this.city.buses){
   if(Math.abs(bus.x-viewer.x)<=320&&Math.abs(bus.z-viewer.z)<=320)services.push(bus)
  }
  for(const t of this.traffic){
   if(t===this.carAction?.car||this.loose.has(t)||t.retry>this.trafficTime)continue
   if(t.crashed!=null){
    if(dist(t,this.player)>210)this.relocate(t)
    continue
   }
   if(this.district?.night>.72&&t.bodyNumber>16&&dist(t,this.player)>145&&!t.service)continue
   if(dist(t,this.player)>285){this.relocate(t);continue}
   if(t.manoeuvre){turnStep(this,t,dt);continue}
   if(yieldToService(this,t,this.tram,dt)||services.some(bus=>yieldToService(this,t,bus,dt)))continue
   const e=t.edge
   const end=!t.parking&&e.to&&!e.to.out.some(a=>a.to!==e.from&&this.city.inside(a.to))
   if(!end&&visit&&this.nextStop-this.time<3&&!t.parking&&!t.service&&dist(t,this.player)<84){
    const plan=planStop(this,t,trafficOffset(e,t.right))
    if(plan){t.parking=plan;this.nextStop=this.time+22}
   }
   const s=Math.sin(t.yaw),c=Math.cos(t.yaw)
   const blocked=q=>{
    const dx=q.x-t.x,dz=q.z-t.z
    const long=q.type==='bus'||q.type==='tram'
    if(long&&givePriority(t,q))return true
    if(Math.abs(dx)>18||Math.abs(dz)>18)return false
    const forward=dx*s+dz*c
    const gap=long?10.7:q.edge&&q.braking?6.45:5.4
    return forward>0&&forward<gap+t.speed*t.speed/26&&Math.abs(dx*c-dz*s)<(long?2.45:1.91)
   }
   // Include the pedestrian's immediate crossing path, even when approaching from the side.
   const cross=!this.ride&&!this.passage&& dist(t,this.player)<4.3+t.speed*.45
   const red=this.city.redAhead(t,this.trafficTime)
   // Share the short list between braking and overlap checks. Rebuild per
   // car so the second driver sees the first driver's move in this step.
   near.length=0
   for(const v of this.traffic)if(v!==t&&Math.abs(t.x-v.x)<=20&&Math.abs(t.z-v.z)<=20)near.push(v)
   for(const v of this.nearCars(t))if(Math.abs(t.x-v.x)<=20&&Math.abs(t.z-v.z)<=20)near.push(v)
   const brake=red||cross||this.crossingPriority?.(t)||!this.passage&&blocked(viewer)||near.some(blocked)||blocked(this.tram)||services.some(blocked)
   const stop=brake||t.hold>this.time
   let demand=t.parking?Math.min(4.75,.7+(t.parking.end-t.offset)*.81):t.limit*(this.district?.weather===3?.79:1)
   const stopLine=end?Math.max(.05,e.len-(e.one||e.len<7.2?2.45:6.45)):Infinity
   if(end)demand=Math.min(demand,Math.sqrt(Math.max(0,8*(stopLine-t.offset))))
   t.braking=stop||demand<t.speed-.01
   t.speed=approach(t.speed,stop?0:demand,dt*(stop?14:end?6:t.parking?7:3))
   t.idle=!red&&t.speed<.5?(t.idle||0)+dt:0
   if(t.idle>8&&dist(t,this.player)>210){this.relocate(t);continue}
   if(end&&t.offset>=stopLine-.01){
    t.speed=0;t.braking=true
    if(!stop&&!e.one&&e.len>=7.2)t.manoeuvre=planTurn(e,trafficOffset(e,t.right))
    continue
   }
   if(!t.speed)continue
   const before=t.offset
   t.offset=Math.min(t.offset+t.speed*dt,stopLine)
   if(t.parking)t.offset=Math.min(t.parking.end,t.offset)
   const p=t.parking?parkingPose(e,t.offset,t.parking):walk(e.from,e.yaw,t.offset,trafficOffset(e,t.right))
   const yaw=t.yaw+turn(t.yaw,p.yaw??e.yaw)*Math.min(1,dt*6)
   const limit=dt*(t.speed+3),error=dist(t,p)
   const m=error>limit?limit/error:1
   const next={type:'car',yaw,x:t.x+(p.x-t.x)*m,z:t.z+(p.z-t.z)*m}
   const conflict=v=>obstructed(t,next,v)
   if(t.parking&&!this.space(next,yaw)||conflict(this.tram)||services.some(conflict)||near.some(conflict)||
      !this.passage&&dist(next,this.player)<(this.ride?4.6:3.1)&&dist(next,this.player)<dist(t,this.player)){
    t.speed=0;t.offset=before;t.braking=true
    continue
   }
   Object.assign(t,next)
   if(t.parking&&t.offset>=t.parking.end&&dist(p,t)<.05&&!this.carAction&&!this.stories.active){
    const exit=walk(t,t.yaw,0,1.66)
    if(this.clearPath(t,exit)&&!this.city.blocks(exit.x,exit.z,.38)&&dist(exit,this.player)>2.7&&
       this.nearCars(exit).every(c=>this.vehicleGap(c,exit)>.52)){
     const destination=t.parking.destination
     park={car:t,exit:{...exit,destination,parked:true}}
    }
    t.speed=0
   }
   if(t.offset>=e.len){
    const choices=e.to.out.filter(a=>a.to!==e.from&&this.city.inside(a.to))
    if(!choices.length){t.speed=0;t.braking=true;continue}
    const straight=choices.find(a=>Math.abs(turn(e.yaw,a.yaw))<.32)
    t.edge=straight&&this.random()<.7?straight:choices[Math.floor(this.random()*choices.length)]
    t.offset=0
   }
  }
  if(park)this.releaseDriver(park.car,park.exit)
 }
 resetWalk(){
  if(this.district)Object.assign(this.district,{low:false,roll:0,rest:0,block:0,push:0,seat:null,pose:null,jumpHeight:0,swim:false,gaze:0})
  this.bike=null
  this.support=this.vault=this.climb=null;this.jumped=this.vy=0
  this.carAction=null
  this.stories.reset()
  this.passage=null;this.crossed=null;this.cameraTurn=0
  this.person.speed=this.person.pace=this.person.bank=0
  this.person.gait=this.person.landing=this.person.run=this.person.pivot=this.person.back=0
  this.person.strideYaw=this.person.yaw
 }
 get airborne(){return !this.support&&(this.jumped>0||this.vy!==0)}
 surface(v,x,z){
  let y=carSurface(v,x,z)
  if(v.curb){
   const pose={position:{y:0},rotation:{x:0,z:0}}
   curbPose(v,pose)
   const dx=x-v.x,dz=z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw)
   y+=pose.position.y+pose.rotation.z*(dx*c-dz*s)-pose.rotation.x*(dx*s+dz*c)
  }
  return y
 }
 // Check the swept vertical interval after horizontal motion. A supported
 // player can walk down a windscreen or jump again from the roof.
 land(previous){
  const p=this.person
  let height=0,support=null
  const check=v=>{
   if(v.type!=='car'||Math.abs(v.x-p.x)>3||Math.abs(v.z-p.z)>3||clearance(v,p.x,p.z)>.08)return
   const y=this.surface(v,p.x,p.z)
   if(y<=height||this.support?.car!==v&&previous+.075<y)return
   height=y;support={car:v,x:v.x,z:v.z,yaw:v.yaw}
  }
  if(!this.passage&&this.vy<=0){
   for(const v of this.nearCars(p))check(v)
   for(const v of this.traffic)check(v)
  }
  if(this.jumped<=height||support&&this.support?.car===support.car){
   if(this.vy< -3)p.landing=clamp(-this.vy/7,0,1)
   this.jumped=height;this.vy=0
   this.support=support
  }else this.support=null
 }
 foot(dt,key,look){
  if(this.climb)return advanceClimb(this,dt)
  const p=this.person,previous=this.jumped
  p.landing=(p.landing||0)*Math.exp(-dt*12)
  if(this.support){
   const {car,x,z,yaw}=this.support
   if(Math.hypot(car.x-x,car.z-z)<2){
    const c=Math.cos(car.yaw-yaw),s=Math.sin(car.yaw-yaw),u=p.x-x,w=p.z-z
    p.x=car.x+c*u+s*w;p.z=car.z+c*w-s*u
   }else this.support=null
  }
  if(!this.support&&this.airborne){
   // Integrate a 56 cm jump independently of the display frame rate.
   const gravity=12.8
   this.jumped+=dt*(this.vy-.5*gravity*dt);this.vy-=gravity*dt
  }
  const busy=this.petTime>0||this.encounter.locked
  const move=busy?0:Math.min(1,Math.hypot(key.go,key.steer))
  const direction=move>.01?look+Math.atan2(key.steer,key.go):p.yaw
  // One short retreat per exchange. Keep facing the opponent during
  // the dodge. Holding the same input then turns into an ordinary run.
  const h=this.encounter.hero
  const away=Math.abs(turn(p.yaw,direction))>2.2
  if(away&&h.engaged&&this.encounter.guardTime>0&&this.encounter.free&&!p.pace){
   h.dodge=.32;h.engaged=false
  }
  const back=away&&h.dodge>0
  p.back=(p.back||0)+(Number(back)-(p.back||0))*(1-Math.exp(-dt*20))
  const diff=back?0:turn(p.yaw,direction),angle=Math.abs(diff)
  const pivot=clamp(diff,-dt*11,dt*11)
  p.yaw+=pivot
  p.pivot=(p.pivot||0)+(pivot/dt/11-(p.pivot||0))*(1-Math.exp(-dt*16))
  const pace=p.pace||0
  p.bank=(p.bank||0)+(clamp(p.pivot*pace*.31,-1,1)-(p.bank||0))*(1-Math.exp(-dt*11))
  // Brake into a reversal before pushing off on the new heading. Keep
  // momentum along the old heading while the shoulders turn to lead.
  const last=pace>.05?p.strideYaw??p.yaw:p.yaw
  const yaw=p.strideYaw=back?direction:move&&angle<1.6?last+turn(last,direction)*(1-Math.exp(-dt*21)):last
  const traction=clamp((1.85-angle)/.95,0,1)
  const d=this.district
  const speed=d?.swim?1.34:d?.roll?4.3:d?.low?1.14:d?.limp?1.67:back?3.4:key.run?(this.passage?4.8:6.5):1.88
  const target=move*speed*(d?.roll?1:traction)
  p.pace=busy?0:approach(pace,target,dt*(target<pace?(angle>1.6?34:24):back?26:key.run?13:9))
  const beforeX=p.x,beforeZ=p.z
  const step=p.pace*dt
  if(this.jumped>0&&this.vy>0&&step>.001&&!this.passage){
   this.vault=vaultAhead(this,yaw)
   if(this.vault){this.vy=0;return}
   if(this.jumped<.56&&move>.15&&angle<.81){
    this.climb=climbAhead(this,yaw)
    if(this.climb)return advanceClimb(this,dt)
   }
  }
  if(this.passage){
   const {delta,exit}=advancePassage(this.passage,p,yaw,step)
   this.cameraTurn=delta;p.strideYaw+=delta
   if(exit){this.crossed=exit;this.passage=null}
  }else if(step>0){
   const next=walk(p,yaw,step)
   const trip=!this.jumped&&stairEntry(this.city.passages||[],p,next)
   if(trip){
    this.passage=trip
    this.jumped=this.vy=0
    Object.assign(p,{x:next.x,z:next.z})
   }else this.slideFoot(p,next)
  }
  if(previous||this.airborne)this.land(previous)
  const moved=Math.hypot(p.x-beforeX,p.z-beforeZ)
  p.speed=moved/dt
  if(p.speed<.05&&step>.001)p.pace=0
  const v=clamp((p.speed-1.92)/2.95,0,1)
  p.run=(p.run||0)+(v*v*(3-2*v)-(p.run||0))*(1-Math.exp(-dt*12))
  if(!this.airborne){
   const trip=this.passage
   const grade=trip?Math.min(1,Math.abs(trip.path.sample(trip.s+.5).y-trip.path.sample(trip.s).y)*4):0
   p.stride=stride(p.run,grade)
   p.gait=(p.gait||0)+Math.min(2.42*dt,moved/p.stride)
  }
  this.distanceWalked+=moved
 }
 vehicleGap(v,p){return clearance(v,p.x,p.z)}
 slideFoot(p,next){
  const city=this.city,obstacles=[this.tram,...this.traffic,...(city.buses||[])]
  for(const v of this.nearCars(next))if(Math.abs(next.x-v.x)<8&&Math.abs(next.z-v.z)<8)obstacles.push(v)
  const jump=p===this.person?this.jumped:0
  const ignore=p===this.person&&this.district&&!jump?b=>b.kind==='bank':null
  let vehicle
  const ok=(x,z)=>{
   if(!city.inside({x,z},1)||city.blocks(x,z,.32)||city.obstacle(x,z,.32,jump>1.16,ignore))return false
   if(p===this.person){
    for(const a of this.encounter.actors){
     if(!a.fight||a.hit)continue
     const gap=(x-a.x)**2+(z-a.z)**2
     if(gap<.61**2&&gap<(p.x-a.x)**2+(p.z-a.z)**2)return false
    }
   }
   for(const v of obstacles){
    if(Math.abs(x-v.x)>7||Math.abs(z-v.z)>7)continue
    const d=clearance(v,x,z)
    if(d>=.32||d>clearance(v,p.x,p.z)+1e-8)continue
    if(v.type==='car'&&jump>0&&(this.support?.car===v||jump+.06>=this.surface(v,x,z)))continue
    vehicle=v;return false
   }
   return true
  }
  if(ok(next.x,next.z)){p.x=next.x;p.z=next.z;return}
  if(vehicle){
   const normal={}
   const depth=.3201-clearance(vehicle,next.x,next.z,normal)
   const x=next.x+normal.x*depth,z=next.z+normal.z*depth
   // Project along the contacted panel, even when parked diagonally.
   if(depth<.14&&ok(x,z)){p.x=x;p.z=z;return}
  }
  const wall=city.obstacle(next.x,next.z,.32,jump>1.16,ignore)
  if(wall?.d>.0001){
   const x=next.x+(next.x-wall.x)*(wall.depth+.0001)/wall.d
   const z=next.z+(next.z-wall.z)*(wall.depth+.0001)/wall.d
   if(ok(x,z)){p.x=x;p.z=z;return}
  }
  if(ok(next.x,p.z))p.x=next.x
  if(ok(p.x,next.z))p.z=next.z
 }
 drive(dt,key){
  const v=this.ride,speed=v.speed,van=v.type==='van'
  const road=this.city.street(v.x,v.z),onRoad=road.d<road.w/2+.5
  const loss=clamp(((v.wear||0)-.14)/.86,0,1)
  const spec=this.district&&handling(v)
  if(spec)rideHeight(v,this.city,dt)
  const limit=(onRoad?(spec?spec.top:van?23:33):12)*(1-.66*loss)*(v.flat?.74:1)
  const handbrake=!!key.brake,fast=Math.abs(speed)
  const grip=(onRoad?1:.69)*(this.district?.weather===3?.62:this.rainy?.88:1)*(spec?.grip??1)*(v.flat?.76:1)
  const target=key.go*(key.go<0?(van?6.6:8):limit)
  // Use only the part of the frame needed to stop. Tiny residual roll
  // after a bump must not consume the next reverse command.
  const braking=(van?15:18)*Math.sqrt(grip)
  const delay=key.go*speed<0?fast/braking:0
  const rolling=(onRoad?1.85:5.35)+fast*fast*.006
  const torque=(key.go<0?8.3:van?9.3:12.2)*(1-.49*loss)*Math.sqrt(grip)
  const throttle=torque*(spec?.torque??1)/(1+1.55*(fast/limit)**2)
  // A requested stop keeps tyre grip and steering, unlike the handbrake.
  if(key.stop&&!handbrake)v.speed=approach(speed,0,dt*Math.min(11,braking*.82))
  else if(handbrake||!key.go)v.speed=approach(speed,0,dt*(handbrake?16:rolling))
  else if(delay>=dt)v.speed=approach(speed,0,braking*dt)
  else v.speed=approach(delay?0:speed,target,throttle*(dt-delay))
  const base=van?2.92:2.62
  const feedback=1-Math.exp(-dt*(key.steer?(van?6.2:8.6):13))
  v.steering=(v.steering||0)+(key.steer-(v.steering||0))*feedback
  // Wheelbase sets the parking circle. Blend towards a tyre grip limit
  // at speed, then let the body follow the wheels with a short yaw lag.
  const lock=Math.atan(base*(van?10.4:12.8)*grip/(fast*fast+5))
  v.wheelAngle=v.steering*Math.min(van?.56:.62,lock)
  const rearLoose=handbrake?clamp((fast-3)/5,0,1):0
  const steer=Math.tan(v.wheelAngle)/base*(spec?.steer??1)*(1+rearLoose*.5)-(v.flat||0)*.003
  const prior=v.curvature||0
  const response=1-Math.exp(-dt*(van?9:12)*grip)
  v.curvature=prior+(steer-prior)*response
  const yawRate=v.curvature*v.speed
  const corner=yawRate*v.speed
  // Preserve a small part of lateral inertia on turn-in and a larger
  // part while sliding. moveCar dissipates this velocity as grip returns.
  v.slide=(v.slide||0)-corner*dt*(.09+(1-grip)*.45+rearLoose*.86*(spec?.slip??1))
  v.lean=(v.lean||0)+(-clamp(corner*.006,-.085,.085)-(v.lean||0))*(1-Math.exp(-dt*7))
  v.pitch=(v.pitch||0)+((speed-v.speed)/dt*.003-(v.pitch||0))*(1-Math.exp(-dt*9))
  moveCar(this,v,dt,yawRate,handbrake)
 }
 impact(kind,speed,x,z,nx,nz,v,other){
  if(v!==this.player&&other!==this.player&&dist(this.player,{x,z})>18)return
  if(this.time-this.lastImpact<.24&&speed<=(this.shock?.speed||0))return
  const force=clamp(speed/17,.08,1)*(kind==='post'?.28:kind==='railing'?.65:1)
  if(this.district&&v===this.player&&speed>=11&&kind!=='post'&&kind!=='person'){
   this.district.slow=.72
   if(speed>16)this.district.rescue={x,z,at:this.time}
  }
  this.shock={time:this.time,kind,speed,x,z,nx,nz,force}
  if(speed>3&&this.time-this.lastImpact>.55){
   this.hits++
   if(this.ride&&speed>7&&!this.encounter.wanted&&kind!=='post'&&kind!=='railing')this.notify(kind==='person'?'pedestrian':'impact')
  }
  this.lastImpact=this.time
  if(kind==='post'||kind==='railing')this.sound('snap')
  else if(kind==='masonry'||kind==='wall'&&speed>=5)this.sound('rubble')
  else this.sound(kind==='tree'?'wood':kind==='metal'?'scrape':kind==='person'?'thud':speed>7?'crash':'bump')
  if(kind==='person'||speed<4)return
  for(const car of [v,other]){
   if(!car||car.type==='tram'||car.type==='bus')continue
   const {broken,hit}=crumple(car,x,z,force)
   if(broken){
    const yaw=car.yaw+(hit.bumper<0?Math.PI:0)
    const point=walk(car,yaw,car.type==='van'?2.44:2.16)
    this.shock.bumpers??=[]
    this.shock.bumpers.push({...point,yaw,color:car.color,side:Math.sign(hit.x)||1})
   }
  }
  if(force>.58)this.sound('shatter')
 }
 pedestrianContact(speed){
  const v=this.ride
  if(!v||speed<1)return
  const d=(v.type==='tram'?6:v.type==='van'?2.45:2.1)*Math.sign(v.speed)
  const p=walk(v,v.yaw,d)
  v.speed*=v.type==='tram'?.98:.89
  this.impact('person',speed,p.x,p.z,-Math.sin(v.yaw),-Math.cos(v.yaw),v,null)
 }
 rail(dt,key){
  const t=this.tram
  t.speed=approach(t.speed,key.brake?0:key.go*19,dt*(key.brake||key.go*t.speed<0?13:key.go?5:3))
  const s=t.s+t.speed*t.dir*dt
  if(s<0||s>this.city.track.length){
   t.speed=0;t.dir*=-1;this.notify('turn')
  }
  const end=clamp(s,0,this.city.track.length)
  const increment=Math.sign(end-t.s)*.32
  while(t.s!==end){
   const previous={x:t.x,z:t.z,yaw:t.yaw,s:t.s,type:'tram'}
   this.placeTram(Math.abs(end-t.s)<=.32?end:t.s+increment,t.dir)
   if(blockedTransit(this,previous,t)){
    Object.assign(t,previous);t.speed=0
    break
   }
  }
  const candidate=this.city.stops.reduce((a,b)=>Math.abs(t.s-a.s)<Math.abs(t.s-b.s)?a:b)
  if(this.station&&(candidate!==this.station||Math.abs(t.s-this.station.s)>13))this.station=null
  if(!this.station&&Math.abs(t.speed)<.65){
   this.station=Math.abs(t.s-candidate.s)<10?candidate:null
   if(this.station){this.sound('stop');this.notify('station')}
  }
 }
 step(dt,key,look){
  this.time+=dt;this.toot-=dt;this.petTime-=dt
  if(this.encounter.over){
   this.encounter.step(dt)
   return
  }
  if(this.vault)advanceVault(this,dt)
  else if(this.carAction)advanceCarAction(this,dt)
  else if(this.ride===this.tram)this.rail(dt,key)
  else if(this.bike)pedal(this,dt,key)
  else if(!this.ride)this.foot(dt,key,look)
  else if(this.ride.type!=='bus')this.drive(dt,key)
  servicesStep(this,dt)
  settle(this,dt)
  this.flow(dt)
  this.encounter.step(dt,key.punchHeld)
  if((this.bike||this.carAction||this.climb)&&this.encounter.over)this.resetWalk()
  this.stories.step(dt)
  if(this.nav?.taxi)taxiStep(this)
  else if(this.nav?.course)raceStep(this)
  else if(!this.passage&&this.nav&&!this.nav.field&&dist(this.player,this.nav)<10){this.nav=null;this.notify('here')}
 }
}
