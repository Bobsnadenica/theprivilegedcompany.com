import {dist,walk,clamp,turn,rand,missions,home,spawn,start} from './world.js'
const palette=[0xff7048,0x296bad,0x8db7a4,0xecc568,0xf7eed4,0x258588,0x884331,0xc1cfce,0x41455a]
const approach=(v,t,step)=>v+clamp(t-v,-step,step)
const fixed=(type,at,yaw=0)=>({...at,type,yaw,speed:0})
export class Game{
 constructor(city,notify=()=>{},sound=()=>{}){
  this.city=city;this.notify=notify;this.sound=sound
  const rng=this.random=rand(344),track=city.track
  this.goals=missions(city)
  this.person=fixed('foot',spawn,start.yaw)
  this.van=fixed('van',home,home.yaw)
  this.van.color=0xffac20
  this.cars=[this.van]
  this.dogs=[]
  const rail=track.closest(start.x,start.z)
  this.tram=fixed('tram',{},0)
  this.placeTram(rail.s-12,1)
  this.traffic=[];this.ride=null
  this.time=0;this.trafficTime=0;this.jumped=0;this.vy=0;this.petTime=0;this.hits=0
  this.elapsed=0;this.delivered=0;this.stamps=new Set()
  this.nav=null;this.lastImpact=-10;this.toot=0
  const dog=(p,yaw)=>this.dogs.push({...city.clear(p,1),yaw,index:this.dogs.length,met:false})
  dog(walk(start,start.yaw,5,5.65),start.yaw+Math.PI)
  for(const [i,side] of [[1,-9],[4,-11.6],[5,-5.7],[7,5]]){
   const t=city.stops[i]
   dog(walk(t,t.yaw,4,side),t.yaw-.85)
  }
  for(const e of [city.street(start.x,start.z),...city.edges.filter(e=>e.len>=18&&rng()<.043)]){
   if(this.cars.length>=88)break
   const ref=e.from||start
   const p=walk(ref,e.yaw,e.from?e.len*.5:-22,e.w*.5-1.08)
   if(!city.inside(p,12)||!this.space(p,e.yaw)||this.cars.some(a=>dist(a,p)<14)||this.goals.some(a=>dist(a,p)<12))continue
   this.cars.push({...fixed('car',p,e.yaw),color:palette[this.cars.length%palette.length]})
  }
  this.cars.forEach((v,i)=>{v.id=i;v.initial={x:v.x,z:v.z,yaw:v.yaw}})
  this.roads=city.edges.filter(e=>e.len>10&&city.inside(e.from))
  for(let i=0;i<22;i++){
   const car=fixed('car',{},0);car.color=palette[(i+2)%palette.length];car.limit=7+rng()*6
   this.traffic.push(car);this.relocate(car,true)
  }
 }
 get player(){return this.ride||this.person}
 get target(){return this.nav||this.goals[this.delivered]}
 get done(){return this.delivered===this.goals.length}
 placeTram(s,dir){
  const rail=this.city.track
  s=clamp(s,0,rail.length)
  const p=rail.sample(s),a=rail.sample(s-4),b=rail.sample(s+4)
  Object.assign(this.tram,{x:p.x,z:p.z,yaw:Math.atan2(b.x-a.x,b.z-a.z)+(dir<0?Math.PI:0),s,dir})
 }
 space(p,yaw){
  for(const d of [0,1.42,-1.42]){
   const t=walk(p,yaw,d)
   if(!this.city.inside(t,1)||this.city.blocks(t.x,t.z,1.04))return false
  }
  return true
 }
 get action(){
  if(this.ride)return {key:'leave',item:this.ride}
  let choice=null,score=Infinity
  const check=(item,key,max)=>{
   const d=dist(this.person,item)
   if(d<max&&d<score){score=d;choice={item,key}}
  }
  for(const c of this.cars)check(c,c.type,4.95)
  check(this.tram,'tram',7.4)
  for(const d of this.dogs)check(d,'pet',2.55)
  for(const stop of this.city.stops)check(stop,'board',6.3)
  return choice
 }
 enter(item){
  this.ride=item;item.speed=item.lean=0;this.petTime=0;this.jumped=this.vy=0
  this.sound(item===this.tram?'bell':'enter')
  if(item===this.tram)this.notify('driveTram')
 }
 leave(){
  if(!this.ride)return
  const v=this.ride
  if(Math.abs(v.speed)>3){this.notify('brake');return}
  v.speed=0
  const p=this.city.clear(walk(v,v.yaw,0,v===this.tram?-2.45:2.1),.6)
  this.ride=null
  Object.assign(this.person,fixed('foot',p,v.yaw))
  this.sound('exit')
 }
 interact(){
  const a=this.action
  if(!a||this.petTime>0)return
  if(a.key==='leave'){this.leave();return}
  if(a.key==='pet'){
   const p=this.person,d=a.item
   p.yaw=Math.atan2(d.x-p.x,d.z-p.z)
   Object.assign(p,this.city.clear(walk(d,p.yaw,-1.13),.35))
   d.yaw=p.yaw+Math.PI;d.met=true;this.petTime=1.6;this.petting=d
   this.sound('pet');this.notify('dog',this.dogs.filter(d=>d.met).length)
   return
  }
  if(a.key==='board'){this.placeTram(a.item.s,a.item.s>this.city.track.length*.75?-1:1);this.enter(this.tram)}
  else this.enter(a.item)
 }
 jump(){
  if(this.ride||this.jumped>0||this.petTime>0)return
  this.vy=7.6;this.sound('jump')
 }
 horn(){
  if(this.ride&&this.toot<=0){this.sound(this.ride===this.tram?'bell':'horn');this.toot=.4}
 }
 travel(where){
  const origin=this.player
  if(this.ride)this.ride.speed=this.ride.lean=0
  this.ride=null;this.nav=null
  this.petTime=this.jumped=this.vy=0
  if(where==='tram'){
   const p=this.city.track.closest(origin.x,origin.z)
   const s=this.city.stops.reduce((a,b)=>Math.abs(p.s-a.s)<Math.abs(p.s-b.s)?a:b).s
   this.placeTram(s,s>this.city.track.length*.7?-1:1);this.enter(this.tram)
  }else if(where==='home'){
   Object.assign(this.van,this.van.initial,{speed:0})
   Object.assign(this.person,fixed('foot',spawn,start.yaw))
  }else if(where==='van'){
   const r=this.city.street(origin.x,origin.z)
   const spot=Number.isFinite(r.d)&&[0,6,-6,12,-12,18,-18].map(d=>walk(r,r.yaw,d)).find(p=>
    this.space(p,r.yaw)&&dist(p,this.tram)>9&&[...this.cars,...this.traffic].every(c=>c===this.van||dist(p,c)>5))
   if(spot){
    Object.assign(this.van,{x:spot.x,z:spot.z,yaw:r.yaw})
   }else Object.assign(this.van,this.van.initial)
   this.enter(this.van)
  }
  if(where!=='tram')this.notify('ready')
 }
 restart(){
  this.elapsed=0;this.delivered=0;this.hits=0;this.nav=null
  this.cars.forEach(c=>Object.assign(c,c.initial,{speed:0}))
  this.travel('home')
 }
 relocate(car,initial=false){
  const p=this.player
  let e
  for(let n=0;n<280;n++){
   e=this.roads[Math.floor(this.random()*this.roads.length)]
   const d=dist(p,e.from)
   if(d<(initial?18:78)||d>175)continue
   if(this.traffic.some(v=>v!==car&&dist(v,e.from)<9))continue
   break
  }
  car.edge=e;car.offset=0;car.yaw=e.yaw
  Object.assign(car,walk(e.from,e.yaw,0,e.one?-1.35:1.55))
  car.speed=car.limit
 }
 flow(dt){
  this.trafficTime+=dt
  for(const t of this.traffic){
   if(dist(t,this.player)>215){this.relocate(t);continue}
   const e=t.edge
   const blocked=q=>{
    const dx=q.x-t.x,dz=q.z-t.z,s=Math.sin(t.yaw),c=Math.cos(t.yaw)
    const forward=dx*s+dz*c
    return forward>0&&forward<5.4+t.speed*.38&&Math.abs(dx*c-dz*s)<1.86
   }
   // Include the pedestrian's immediate crossing path, even when approaching from the side.
   const cross=!this.ride && dist(t,this.player)<4.3+t.speed*.45
   const red=this.city.redAhead(t,this.trafficTime)
   const brake=red||cross||blocked(this.player)||this.traffic.some(o=>o!==t&&blocked(o))||this.cars.some(blocked)||blocked(this.tram)
   t.speed=approach(t.speed,brake?0:t.limit,dt*(brake?14:3))
   t.braking=brake
   t.idle=!red&&t.speed<.5?(t.idle||0)+dt:0
   if(t.idle>8&&dist(t,this.player)>48){this.relocate(t);continue}
   const before=t.offset
   t.offset+=t.speed*dt
   const p=walk(e.from,e.yaw,t.offset,e.one?-1.35:1.55)
   t.yaw+=turn(t.yaw,e.yaw)*Math.min(1,dt*6)
   const limit=dt*(t.speed+3),error=dist(t,p)
   const m=error>limit?limit/error:1
   const next={x:t.x+(p.x-t.x)*m,z:t.z+(p.z-t.z)*m}
   if(dist(next,this.player)<(this.ride?4.6:3.1)&&dist(next,this.player)<dist(t,this.player)){
    t.speed=0;t.offset=before
    continue
   }
   Object.assign(t,next)
   if(t.offset>=e.len){
    const choices=e.to.out.filter(a=>a.to!==e.from&&this.city.inside(a.to))
    if(!choices.length){this.relocate(t);continue}
    const straight=choices.find(a=>Math.abs(turn(e.yaw,a.yaw))<.32)
    t.edge=straight&&this.random()<.7?straight:choices[Math.floor(this.random()*choices.length)]
    t.offset=0
   }
  }
 }
 foot(dt,key,look){
  const p=this.person
  this.jumped+=this.vy*dt;this.vy-=15*dt
  if(this.jumped<=0){this.jumped=0;this.vy=0}
  const move=Math.min(1,Math.hypot(key.go,key.steer))
  p.speed=approach(p.speed,this.petTime>0?0:move*(key.run?8.2:4.65),dt*25)
  if(this.petTime>0)return
  const yaw=move>.01?look+Math.atan2(key.steer,key.go):p.yaw
  p.yaw+=turn(p.yaw,yaw)*Math.min(dt*15,1)
  const next=walk(p,yaw,p.speed*dt)
  const obstacles=[...this.cars,this.tram,...this.traffic]
  const ok=(x,z)=>{
   if(!this.city.inside({x,z},1)||this.city.blocks(x,z,.34))return false
   for(const v of obstacles){
    if(this.jumped>1.3&&v.type==='car')continue
    const dx=x-v.x,dz=z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw)
    const width=v===this.tram?1.55:1.16,length=v===this.tram?6.3:2.33
    if(Math.abs(dx*c-dz*s)>=width||Math.abs(dx*s+dz*c)>=length)continue
    // Allow a way out if a car turned across the player or they landed on one.
    const u=p.x-v.x,w=p.z-v.z
    if(Math.abs(u*c-w*s)>=width||Math.abs(u*s+w*c)>=length||u*u+w*w>=dx*dx+dz*dz)return false
   }
   return true
  }
  if(ok(next.x,p.z))p.x=next.x
  if(ok(p.x,next.z))p.z=next.z
 }
 drive(dt,key){
  const v=this.ride,speed=v.speed,van=v.type==='van'
  const road=this.city.street(v.x,v.z),onRoad=road.d<road.w/2+1
  const max=onRoad?(van?23:32):11
  const brake=key.brake||speed*key.go<0
  v.speed=approach(speed,key.brake?0:key.go*(key.go<0?8:max),dt*(brake?17:!key.go?4:van?7:10))
  const steer=key.steer*clamp(v.speed/4,-1,1)*clamp(1.86-Math.abs(v.speed)*.035,.85,1.86)
  const yaw=v.yaw+dt*steer
  const next=walk(v,yaw,v.speed*dt)
  v.lean=steer*Math.abs(v.speed)*.002
  const hit=o=>{
   if(o===v||dist(next,o)>(o===this.tram?9:5.35))return false
   for(const k of [-1.23,1.23]){
    const p=walk(next,yaw,k),dx=p.x-o.x,dz=p.z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw)
    if(Math.abs(dx*c-dz*s)<1.88&&Math.abs(dx*s+dz*c)<(o===this.tram?6.5:2.65)&&dist(next,o)<dist(v,o))return true
   }
   return false
  }
  if(this.space(next,yaw)&&!this.cars.some(hit)&&!this.traffic.some(hit)&&!hit(this.tram)){
   Object.assign(v,next,{yaw})
  }else{
   if(Math.abs(v.speed)>3&&this.time-this.lastImpact>1){
    this.lastImpact=this.time;this.hits++;this.sound('bump');this.notify('impact')
   }
   v.speed*=-.23
  }
 }
 rail(dt,key){
  const t=this.tram
  t.speed=approach(t.speed,key.brake?0:key.go*19,dt*(key.brake||key.go*t.speed<0?13:key.go?5:3))
  const s=t.s+t.speed*t.dir*dt
  if(s<0||s>this.city.track.length){
   t.speed=0;t.dir*=-1;this.notify('turn')
  }
  this.placeTram(s,t.dir)
  if(Math.abs(t.speed)<.65){
   const stop=this.city.stops.find(p=>Math.abs(t.s-p.s)<10&&!this.stamps.has(p.name))
   if(stop){
    this.stamps.add(stop.name);this.sound('stop')
    this.notify(this.stamps.size===this.city.stops.length?'tramDone':'station',this.stamps.size)
   }
  }
 }
 step(dt,key,look){
  this.time+=dt;this.toot-=dt;this.petTime-=dt
  if(!this.done)this.elapsed+=dt
  if(this.ride===this.tram)this.rail(dt,key)
  else if(this.ride)this.drive(dt,key)
  else this.foot(dt,key,look)
  this.flow(dt)
  const p=this.player
  if(this.nav&&dist(p,this.nav)<10){this.nav=null;this.notify('here')}
  if(!this.done&&dist(p,this.goals[this.delivered])<8.5&&Math.abs(p.speed)<4&&p!==this.tram){
   this.delivered++;this.nav=null
   this.notify(this.done?'finish':'deliver',this.delivered)
   this.sound(this.done?'finish':'deliver')
  }
 }
}
