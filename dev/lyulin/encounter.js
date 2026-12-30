import {dist,walk,clamp,turn} from './world.js'

// Times are simulation seconds. A swing has a wind-up, one contact frame
// and a recovery. Both the rig and the hit test read this same clock.
const contact=.18, duration=.46, reach=1.16, sight=32, searchTime=6
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const visible=a=>a.model.visible&&!a.hit
const face=(a,b,dt)=>a.yaw+=clamp(turn(a.yaw,bearing(a,b)),-14*dt,14*dt)
const point=a=>({x:a.x,z:a.z})
const fresh=()=>({swing:null,guard:0,recoil:0,hand:1})
function tickPose(state,dt,guard){
 state.guard=clamp(state.guard+dt*(guard?8:-4),0,1)
 state.recoil=Math.max(0,state.recoil-dt)
 if(state.swing){
  state.swing.age+=dt
  if(state.swing.age>=duration)state.swing=null
 }
}
function release(a){
 a.fight=null
 a.rejoining=true
}

// The renderer owns the existing neighbourhood pool. Only actors taking
// part in an encounter temporarily yield their route to the fixed-step sim.
export class Encounter{
 constructor(game){
  this.game=game
  this.actors=[]
  this.reset()
 }
 reset(){
  for(const a of this.actors)if(a.fight)release(a)
  this.hero=fresh()
  this.guardTime=this.arrest=this.lost=this.range=0
  this.wanted=false
  this.returning=false;this.captor=null
 }
 get free(){
  const g=this.game
  return !g.ride&&!g.passage&&!g.jumped&&!g.vy&&g.petTime<=0&&!this.arrest
 }
 get locked(){return !!(this.arrest||this.hero.swing||this.hero.recoil>.19)}
 target(){
  if(!this.free)return null
  const p=this.game.person
  let best=null,score=Infinity
  for(const a of this.actors){
   if(!visible(a))continue
   const d=dist(p,a)
   if(d>1.68)continue
   const angle=Math.abs(turn(p.yaw,bearing(p,a)))
   const rank=d+.62*angle
   if(angle>1.35||rank>=score||!this.game.clearPath(p,a))continue
   best=a;score=rank
  }
  return best
 }
 punch(){
  if(!this.free||this.locked)return false
  const h=this.hero
  h.hand=this.guardTime>0?-h.hand:1
  const target=this.target()
  h.swing={age:0,target,contact}
  h.engaged=!!target
  h.dodge=0
  this.guardTime=1.75
  this.game.sound('swing')
  return true
 }
 involve(a){
  if(!a.fight){
   a.yaw=a.model.rotation.y
   a.fight={...fresh(),speed:0,hits:0,timer:0}
  }
  return a.fight
 }
 strike(a){
  const g=this.game,p=g.person
  g.sound('thud')
  const s=this.involve(a)
  s.hits++;s.recoil=.39;s.swing=null;s.timer=.78
  for(const cop of this.actors){
   if(!cop.officer||!visible(cop))continue
   if(cop!==a&&(dist(cop,p)>sight||!this.sees(cop,p)))continue
   const f=this.involve(cop)
   // A whistle and a turn give the player time to react to a witness.
   // Another punch must not keep restarting this delay.
   if(!f.last)f.reaction=cop===a?0:.65
   f.last=point(p);f.scan=0;f.stuck=0;f.seen=true
   if(!this.wanted)g.sound('whistle')
   this.wanted=true;this.lost=0
  }
 }
 sees(a,p){
  // Fences can stop a fist without hiding a pedestrian from view.
  const g=this.game
  if(g.passage)return false
  const n=Math.ceil(dist(a,p)/.4)
  for(let i=1;i<n;i++){
   const x=a.x+(p.x-a.x)*i/n,z=a.z+(p.z-a.z)*i/n
   if(g.city.blocks(x,z,0,1.55)||g.city.obstacle(x,z,.21,true)?.kind==='wall')return false
  }
  return true
 }
 swing(dt){
  const g=this.game,p=g.person,h=this.hero
  this.guardTime=Math.max(0,this.guardTime-dt)
  if(h.dodge>0)h.dodge=Math.max(0,h.dodge-dt)
  if(!this.free){this.guardTime=0;h.swing=null}
  tickPose(h,dt,this.guardTime>0&&(p.speed<3||h.dodge>0))
  const hit=h.swing,a=hit?.target
  if(!a||!visible(a)||hit.done)return
  face(p,a,dt)
  const step=Math.min(3.9*dt,dist(p,a)-.85)
  if(step>0)g.slideFoot(p,walk(p,bearing(p,a),step))
  if(hit.age<contact)return
  hit.done=true
  if(dist(p,a)<=reach&&Math.abs(turn(p.yaw,bearing(p,a)))<.65&&g.clearPath(p,a))this.strike(a)
 }
 move(a,yaw,speed,dt){
  const g=this.game,f=a.fight,step=speed*dt
  // Probe the same wall and vehicle collision solver as a walker. A tiny
  // slide into a bumper is not progress. Commit to one side of it until
  // the direct route is open, including when the player is moving.
  const side=f.side||1
  let best=null,score=-Infinity
  for(const angle of [0,side*.85,side*1.52,-side*.85,-side*1.52]){
   const to=point(a)
   g.slideFoot(to,walk(a,yaw+angle,step))
   const d=dist(a,to)
   if(d<.0001)continue
   const heading=bearing(a,to),diff=turn(yaw,heading)
   const keep=f.side&&Math.sign(diff)===f.side ? .7 : 0
   const rank=d*(1+.58*Math.cos(diff)+keep)
   if(rank>score){
    best={to,d,heading,diff};score=rank
   }
   if(!angle&&d>.9*step&&Math.abs(diff)<.36){f.side=0;break}
  }
  if(best){
   if(Math.abs(best.diff)>.5)f.side=Math.sign(best.diff)
   if(speed>2)face(a,best.to,dt)
   Object.assign(a,best.to)
   f.speed=best.d/dt
  }
 }
 respond(a,dt){
  const g=this.game,p=g.person,f=a.fight,d=dist(p,a)
  if(g.ride||g.passage||g.petTime>0||d>4.5||f.timer< -1.35){release(a);return}
  f.timer-=dt
  const flee=f.hits>=3||a.shopping
  tickPose(f,dt,!flee)
  if(f.recoil>.19){
   face(a,p,dt)
   this.move(a,bearing(p,a),1.25,dt)
  }else if(flee){
   this.move(a,bearing(p,a),3.7,dt)
  }else{
   face(a,p,dt)
   if(f.timer>0&&!f.swing&&d>1.03)this.move(a,a.yaw,Math.min(1.7,(d-1)/dt),dt)
   if(f.timer<=0&&!f.swing&&d<1.46){
    f.swing={age:0,contact:.29};f.timer=1.72
    f.hand=-f.hand
    g.sound('swing')
   }
   if(f.swing&&!f.swing.done&&f.swing.age>=f.swing.contact){
    f.swing.done=true
    if(d>reach||!g.clearPath(p,a)||g.jumped>.32)return
    this.hero.recoil=.4
    this.hero.swing=null
    this.hero.push=bearing(a,p)
    g.sound('thud')
   }
  }
 }
 pursue(a,dt){
  const g=this.game,p=g.player,f=a.fight,d=dist(a,p)
  tickPose(f,dt,false)
  f.scan-=dt
  if(f.scan<=0){
   f.scan=.12
   f.seen=d<45&&this.sees(a,p)
   if(f.seen)f.last=point(p)
  }
  const seen=f.seen&&!g.passage
  const goal=seen?p:f.last
  this.range=Math.min(this.range,d)
  const inCar=g.ride&&(p.type==='car'||p.type==='van')
  if(f.reaction>0){
   f.reaction-=dt;face(a,goal,dt)
   if(seen)this.lost=0
   return
  }
  if(seen&&(!g.ride||inCar&&Math.abs(p.speed)<1.5)&&g.jumped<.45&&
     (inCar?g.vehicleGap(p,a)<.76:d<1.24)&&g.clearPath(a,p)){
   this.arrest=2.8
   this.hero={...fresh(),surrender:0}
   this.guardTime=0
   g.person.speed=g.person.pace=g.person.bank=g.jumped=g.vy=g.petTime=0
   if(inCar)p.speed=0
   face(a,p,dt)
   this.captor=a
   for(const witness of this.actors){
    const pose=witness.fight
    if(pose){pose.swing=null;pose.recoil=0}
   }
   f.hold=0
   g.sound('cuffs')
   return
  }
  const before=dist(a,goal)
  if(before>.45&&f.recoil<.22){
   this.move(a,bearing(a,goal),Math.min(5.55,before/dt),dt)
  }
  f.stuck=before-dist(a,goal)<dt*.22?f.stuck+dt:0
  if(seen&&f.stuck<2.5)this.lost=0
 }
 step(dt){
  if(this.arrest){
   this.arrest=Math.max(0,this.arrest-dt)
   this.hero.surrender=Math.min(1,this.hero.surrender+dt*3.4)
   const g=this.game,cop=this.captor
   if(!g.ride)face(g.person,cop,dt*.41)
   face(cop,g.player,dt)
   if(cop.fight)cop.fight.hold=this.hero.surrender
   for(const a of this.actors)if(a.fight)tickPose(a.fight,dt,false)
   if(!this.arrest){this.reset();this.returning=true}
   return
  }
  this.swing(dt)
  const g=this.game,h=this.hero
  if(h.recoil>.22&&this.free)g.slideFoot(g.person,walk(g.person,h.push,2.1*dt))
  if(this.wanted){this.lost+=dt;this.range=Infinity}
  for(const a of this.actors){
   if(!a.fight)continue
   if(!visible(a)){release(a);continue}
   a.fight.speed=0
   if(a.officer)this.pursue(a,dt)
   else this.respond(a,dt)
   if(this.arrest)break
  }
  if(this.wanted&&!Number.isFinite(this.range))this.lost=Math.max(.26,this.lost)
  if(this.wanted&&this.lost>=searchTime){
   this.reset()
   g.notify('escaped')
  }
 }
 get remaining(){return Math.ceil(searchTime-this.lost)}
}
