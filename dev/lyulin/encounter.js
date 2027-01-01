import {ease} from './street-stories.js?v=links51'
import {dist,walk,clamp,turn} from './world.js'

// Times are simulation seconds. A swing has a wind-up, one contact frame
// and a recovery. Both the rig and the hit test read this same clock.
const contact=.18, duration=.46, reach=1.16, sight=32, arrestTime=3
// One to five stars. The radio shares the last report, never a hidden
// player's current location. Keep the reserve pool bounded on phones.
const responses=[
 {speed:5.55,range:45,search:6,reserves:0},
 {speed:6.05,range:56,search:10,reserves:2},
 {speed:6.32,range:64,search:12,reserves:3},
 {speed:6.58,range:74,search:16,reserves:4},
 {speed:6.76,range:82,search:20,reserves:5}
]
export const maxReserves=responses.at(-1).reserves
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const visible=a=>a.model.visible&&!a.hit&&!a.dead
const collapse=hand=>({age:0,land:.47,rise:Infinity,lift:0,power:.19,side:hand,forward:-1})
const durationDown=3.2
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
  this.health=100
  this.recover=0
  this.reset()
 }
 // Stopping a pursuit or travelling does not heal injuries. Only a new
 // life, a city restart or time out of combat restores the player's health.
 reset(heal=false){
  if(heal){this.health=100;this.recover=0}
  this.death=this.impact=this.policeDelay=this.patrolScan=0
  this.lastTarget=null
  this.displayTime=0
  for(const a of this.actors)if(a.fight)release(a)
  this.hero=fresh()
  this.guardTime=this.arrest=this.lost=this.range=0
  this.level=this.pin=this.pursuers=0
  this.previous=this.where=this.suspect=null
  this.wanted=false
  this.returning=false;this.captor=null
 }
 get over(){return !!(this.arrest||this.death)}
 get free(){
  const g=this.game
  return !g.ride&&!g.bike&&!g.vault&&!g.carAction&&!g.passage&&!g.jumped&&!g.vy&&g.petTime<=0&&!this.over
 }
 get locked(){return !!(this.over||this.game.vault||this.game.carAction||this.hero.swing||this.hero.recoil>.19)}
 get response(){return responses[this.level]}
 get stars(){return this.wanted&&!this.death?this.level+1:0}
 get progress(){return this.pin/arrestTime}
 get countdown(){return Math.ceil((arrestTime-this.pin)*10)/10}
 target(){
  if(!this.free)return null
  const p=this.game.person
  let best=null,score=Infinity
  for(const a of this.actors){
   if(!visible(a)||a.fight?.down)continue
   const d=dist(p,a)
   if(d>1.68)continue
   const angle=Math.abs(turn(p.yaw,bearing(p,a)))
   // Let the player turn on the officer making a grab, even if approached
   // from behind. A civilian in front should not intercept that counter.
   const grabbing=a.officer&&a.fight?.grip>0
   const rank=d+.62*angle-(grabbing?4:0)
   if((!grabbing&&angle>1.35)||rank>=score||!this.game.clearPath(p,a))continue
   best=a;score=rank
  }
  return best
 }
 punch(){
  if(!this.free||this.locked)return false
  const h=this.hero
  h.hand=this.guardTime>0?-h.hand:1
  const target=this.target()
  // Pick a shoulder once per exchange, away from the car roof. Keep
  // the same camera side during a counter and a held combination.
  if(!h.engaged||!this.guardTime){
   const car=target?.fight?.driver,p=this.game.person
   const lateral=car&&dist(p,car)<5?(car.x-p.x)*Math.cos(p.yaw)-(car.z-p.z)*Math.sin(p.yaw):0
   h.flank=lateral<0?-1:1
  }
  h.swing={age:0,target,contact,breakHold:target?.officer&&target.fight?.grip>0}
  h.engaged=!!target
  h.dodge=0
  this.guardTime=1.75
  this.game.sound('swing')
  return true
 }
 involve(a){
  if(!a.fight){
   a.yaw=a.model.rotation.y
   a.fight={...fresh(),speed:0,hits:0,timer:0,grip:0,hold:0}
  }
  return a.fight
 }
 strike(a){
  const g=this.game
  g.sound('thud')
  const s=this.involve(a)
  a.health=Math.max(0,(a.health??100)-(a.officer?20:25))
  this.lastTarget=a;this.displayTime=1.65
  if(g.district){
   a.grudge=g.time+50
   if(g.district.push){s.timer=1.35;this.move(a,bearing(g.person,a),3,.14)}
   if(a.friend&&!a.friend.fight&&visible(a.friend)&&dist(a,a.friend)<3.2&&!a.friend.officer&&!a.friend.shopping){
    const mate=this.involve(a.friend)
    mate.timer=.88;mate.hits=0
   }
  }
  s.hits++;s.recoil=.39;s.swing=null;s.timer=.78
  if(!a.officer&&!s.driver){
   const nerve=.5+.5*Math.sin(a.noise||0)
   s.patience=4.2+nerve*2.6
   s.pursuit=2.3+nerve*1.35
   s.timer=s.hits===2?.41:.78
   // Witnesses need a sightline and a cooldown. A fight across a wall
   // or a passing car must not set the entire street in motion.
   for(const b of this.actors){
    if(b===a||b.officer||!visible(b)||b.fight||b.resident||b.waryUntil>g.time)continue
    if(dist(b,a)>7||!this.sees(b,a))continue
    b.startled=g.time+1.25+.8*nerve
    b.waryUntil=g.time+4
   }
  }
  if(a.officer){
   s.reaction=0
   s.counter=!!this.hero.swing?.breakHold||s.hits>1
   if(s.hits>=3){
    s.counter=false
    s.down={age:0,land:.43,rise:2.9,lift:0,power:.12,side:this.hero.hand,forward:-1}
    s.hits=0
   }
  }
  if(!a.health){
   a.dead=collapse(this.hero.hand)
   release(a)
  }
  this.report(a,!!s.down)
 }
 // The swept vehicle contact is emitted just once, before the tumble.
 // A slow brush knocks a walker aside without reporting a violent crime.
 vehicleHit(a,speed){
  if(this.over||a.dead||speed<3.6)return
  a.health=Math.max(0,(a.health??100)-Math.round((speed-2)*9))
  if(a.fight)release(a)
  if(!a.health){
   a.dead=a.hit
   a.hit.rise=Infinity
   a.yaw=a.hit.yaw
  }
  this.report(a,speed>=8)
 }
 theft(){
  const p=this.game.player
  let spotted=false
  for(const cop of this.actors){
   if(!cop.officer||!visible(cop)||cop.fight?.down||dist(cop,p)>sight||!this.sees(cop,p))continue
   this.alert(cop,p,.5);spotted=true
  }
  if(spotted){
   if(!this.wanted)this.game.sound('whistle')
   this.wanted=true;this.lost=0
  }
  return spotted
 }
 report(a,down){
  const g=this.game,p=g.player,previous=this.level
  const caller=g.district&&this.actors.find(b=>b!==a&&!b.officer&&b.noise>3.7&&visible(b)&&!b.fight&&dist(b,p)<15&&this.sees(b,p))
  if(caller){caller.filming=g.time+5;this.where=point(p)}
  const witness=caller||this.actors.some(b=>b.officer&&visible(b)&&dist(b,p)<=sight&&this.sees(b,p))
  if(a.officer){
   // A fallen officer's last radio report counts even if no patrol is
   // left standing. A second loss during the same chase adds a fifth star.
   if(a.dead)this.level=Math.min(4,Math.max(3,previous+1))
   else this.level=Math.max(previous,down?2:1)
  }else if(a.dead&&(this.wanted||witness))this.level=Math.max(previous,2)
  const call=this.level>previous
  if(caller&&!this.wanted&&!call)this.dispatch?.(p,1)
  if(call){
   this.dispatch?.(p,this.response.reserves)
   g.sound('radio')
   if(!a.dead)g.notify(this.level===1?'backup':'moreBackup')
  }
  if(a.dead)g.notify(a.officer?'officerLost':'residentLost')
  if(!a.officer&&!witness&&!call)return
  if(!this.wanted)g.sound('whistle')
  this.wanted=true;this.lost=0
  for(const cop of this.actors){
   if(!cop.officer||!visible(cop))continue
   const radio=(caller||call||a.officer)&&(cop.reserve||dist(cop,p)<this.response.range)
   if(cop!==a&&!radio&&(dist(cop,p)>sight||!this.sees(cop,p)))continue
   this.alert(cop,p,cop===a?0:radio ? .25 : .65)
  }
 }
 alert(cop,p,delay){
  const f=this.involve(cop)
  // Another punch must not keep restarting an officer's reaction.
  if(!f.last)f.reaction=delay
  f.last=point(p);f.scan=0;f.stuck=0;f.seen=true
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
 swing(dt,held){
  const g=this.game,p=g.person,h=this.hero
  this.guardTime=Math.max(0,this.guardTime-dt)
  if(h.dodge>0)h.dodge=Math.max(0,h.dodge-dt)
  if(!this.free){this.guardTime=0;h.swing=null}
  const previous=h.swing
  tickPose(h,dt,this.guardTime>0&&(p.speed<3||h.dodge>0))
  // Holding the control chains landed punches on the same opponent only.
  // A miss, a fall or a new person stepping in ends the combination.
  if(held&&!h.swing&&previous?.landed&&previous.target===this.target())this.punch()
  const hit=h.swing,a=hit?.target
  if(!a||!visible(a)||hit.done)return
  face(p,a,a.officer?dt*1.3:dt)
  const step=Math.min(3.9*dt,dist(p,a)-.85)
  if(step>0)g.slideFoot(p,walk(p,bearing(p,a),step))
  if(hit.age<contact)return
  hit.done=true
  if(dist(p,a)<=reach&&Math.abs(turn(p.yaw,bearing(p,a)))<.65&&g.clearPath(p,a)){
   hit.landed=true
   this.strike(a)
  }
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
   // Approaching officers fan out instead of occupying the same spot.
   if(a.officer&&this.actors.some(b=>b!==a&&b.officer&&b.fight&&
     dist(to,b)<.72&&dist(to,b)<dist(a,b)))continue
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
 // Resolve at the contact frame, never at the start of the animation.
 // Ducking out of reach, a barrier or stepping into a car cancels a hit.
 receive(a){
  const g=this.game,p=g.person,f=a.fight
  if(!f.swing||f.swing.done||f.swing.age<f.swing.contact)return
  f.swing.done=true
  if(this.over||g.ride||g.vault||g.passage||g.jumped>.32||this.impact>.18||dist(p,a)>reach||
     Math.abs(turn(a.yaw,bearing(a,p)))>.86||!g.clearPath(p,a))return
  if(g.district?.roll)return
  if(g.district?.block>0&&g.district.energy>=8&&Math.abs(turn(p.yaw,bearing(p,a)))<1.6){
   g.district.energy-=8
   f.recoil=.23;f.timer=.57
   g.sound('thud')
   return
  }
  this.health=Math.max(0,this.health-(a.officer?20:12))
  this.recover=10;this.impact=.5
  g.sound('thud')
  this.hero.recoil=.4;this.hero.swing=null
  this.hero.push=bearing(a,p)
  if(this.health>0)return
  this.death=durationDown
  g.nav=null
  this.hero={...fresh(),down:collapse(f.hand)}
  this.pin=this.guardTime=0
  g.person.speed=g.person.pace=g.person.bank=g.jumped=g.vy=g.petTime=0
  for(const b of this.actors)if(b.fight){
   b.fight.swing=null;b.fight.grip=b.fight.hold=b.fight.speed=0
  }
 }
 // The motorist is a regular, hittable resident once the extraction ends.
 // Reuse the same actor for the seat, the stumble and the pursuit.
 displaced(a,action){
  const f=this.involve(a)
  f.driver=action.car;f.extraction=action;f.patience=16
  f.timer=.86
  this.recoverCar(a,0)
 }
 recoverCar(a,dt){
  const g=this.game,f=a.fight,v=f.driver
  if(f.extraction){
   const b=f.extraction,u=g.carAction===b?b.drag:1
   const pull=ease(u/.66),stumble=ease((u-.38)/.62)
   const hip=walk(v,v.yaw,-.08-.23*pull,-(.42+(b.side*1.32-.42)*pull))
   a.x=hip.x+(b.exit.x-hip.x)*stumble
   a.z=hip.z+(b.exit.z-hip.z)*stumble
   a.yaw=v.yaw+b.side*(1.31*pull-1.6*stumble)
   if(u<1)return
   f.extraction=null
  }
  const car=g.ride
  if(g.passage||car&&car!==v||dist(g.player,a)>27||(f.patience-=dt)<=0){release(a);return}
  const out=g.carAction?.kind==='exit'?g.carAction.end:null
  const goal=out?walk(out,v.yaw,-1.23):car?walk(v,v.yaw,-.19,-(v.brokenWindow||1)*1.48):g.person
  const d=dist(a,goal)
  tickPose(f,dt,!car||d<1.6)
  f.timer=Math.max(0,f.timer-dt)
  face(a,out&&d<.23?out:goal,dt)
  if(f.recoil>.19){this.move(a,bearing(goal,a),1.33,dt);return}
  if(g.carAction?.car===v&&g.carAction.exit)return
  const reach=out ? .18 : car ? .54 : 1
  if(d>reach&&!f.swing)this.move(a,bearing(a,goal),Math.min(4.86,(d-reach)/dt),dt)
  if(car){
   f.swing=null
   // A stationary driver gets a warning and time to pull away. Contact is
   // with the door, never a punch through the bodywork.
   if(!out&&d<.87&&Math.abs(v.speed)<.35&&g.clearPath(a,goal)){
    if(!f.grip)g.notify('driverPull')
    f.grip+=dt
    if(f.grip>=2.6){g.leave();f.grip=0}
   }else f.grip=0
   f.timer=.32
  }else{
   if(!f.timer&&!f.swing&&d<1.28&&g.clearPath(a,goal)){
    f.swing={age:0,contact:.28};f.timer=1.38
    f.hand=-f.hand;g.sound('swing')
   }
   this.receive(a)
  }
 }
 respond(a,dt){
  const g=this.game,p=g.person,f=a.fight,d=dist(p,a)
  f.patience=(f.patience??4.6)-dt
  const flee=f.hits>=3||a.health<30
  if(g.ride||g.passage||g.petTime>0||d>(flee?4.5:8.5)||
     d>3.6&&p.speed>4&&Math.cos(p.yaw-bearing(a,p))>.5||
     f.patience<=0||f.lost>1.3){release(a);return}
  f.timer-=dt
  const clear=d<1.6?g.clearPath(a,p):this.sees(a,p)
  f.lost=clear?0:(f.lost||0)+dt
  tickPose(f,dt,!flee)
  if(f.recoil>.19){
   face(a,p,dt)
   this.move(a,bearing(p,a),1.25,dt)
  }else if(flee&&f.hits>=3&&f.timer>.24){
   // A heavy third impact briefly staggers a fleeing resident.
   face(a,p,dt)
  }else if(flee){
   this.move(a,bearing(p,a),3.7,dt)
  }else{
   face(a,p,dt)
   if(!clear)return
   if(!f.swing&&d>1.01)this.move(a,a.yaw,Math.min(d>2?f.pursuit||3:2,(d-.98)/dt),dt)
   if(f.timer<=0&&!f.swing&&d<1.24&&f.patience>.36){
    f.swing={age:0,contact:.29};f.timer=1.55+.22*Math.sin(a.noise||0)
    f.hand=-f.hand
    g.sound('swing')
   }
   this.receive(a)
  }
 }
 arrestPlayer(a){
  const g=this.game
  this.arrest=2.8
  this.hero={...fresh(),surrender:0}
  this.guardTime=0
  g.person.speed=g.person.pace=g.person.bank=g.jumped=g.vy=g.petTime=0
  if(g.ride)g.ride.speed=0
  this.captor=a
  for(const witness of this.actors){
   const pose=witness.fight
   if(pose){pose.swing=null;pose.recoil=0}
  }
  g.sound('cuffs')
 }
 pursue(a,dt,still){
  const g=this.game,p=g.player,f=a.fight,d=dist(a,p)
  tickPose(f,dt,!!f.swing)
  f.timer=Math.max(0,f.timer-dt)
  if(f.down){
   f.down.age+=dt
   if(f.down.age<f.down.rise+1.12)return
   f.down=null;f.scan=0
  }
  this.pursuers++
  f.scan-=dt
  if(f.scan<=0){
   f.scan=.12
   f.seen=d<this.response.range*(g.district?.low?.56:1)&&this.sees(a,p)
   if(f.seen){this.where=f.last=point(p);if(g.ride)this.suspect=g.ride}
  }
  const seen=f.seen&&!g.passage
  const goal=seen?p:f.last
  this.range=Math.min(this.range,d)
  const inCar=g.ride&&(p.type==='car'||p.type==='van')
  const near=seen&&(!g.ride||inCar)&&(inCar?g.vehicleGap(p,a)<.76:d<1.24)&&g.clearPath(a,p)
  // A stationary suspect can surrender. During resistance one officer at
  // a time winds up and steps in. A counter can interrupt this wind-up.
  if(!seen||g.ride||d>2.8)f.counter=false
  f.moving=seen&&d<2.8&&Math.abs(p.speed)>.08?(f.moving||0)+dt:0
  const resisting=f.counter||f.moving>.1||this.hero.swing?.target&&!this.hero.swing.done
  if(!g.ride&&seen&&resisting&&d<1.53&&!f.swing&&!f.recoil&&!f.timer&&
     f.reaction<=0&&!this.policeDelay&&!this.hero.recoil&&g.clearPath(a,p)){
   f.swing={age:0,contact:.31}
   f.hand=-f.hand;f.timer=1.55;f.counter=false
   this.policeDelay=1.12
   g.sound('swing')
  }
  if(f.swing){
   f.grip=0;f.hold=Math.max(0,f.hold-dt*7)
   if(seen){
    face(a,p,dt);this.lost=0
    if(!g.ride&&!f.swing.done&&d>1.02&&d<1.85)this.move(a,a.yaw,Math.min(1.95,(d-.99)/dt),dt)
   }
   this.receive(a)
   return
  }
  // Each officer needs a full, uninterrupted hold. Several officers cannot
  // combine their timers. Inputs remain live until the cuffs actually close.
  const holding=near&&still&&f.reaction<=0&&!f.recoil&&!f.counter
  f.grip=holding?f.grip+dt:0
  f.hold=clamp(f.hold+(holding?dt*3:-dt*6),0,1)
  this.pin=Math.max(this.pin,f.grip)
  if(f.grip>=arrestTime-1e-8){
   this.arrestPlayer(a)
   return
  }
  if(f.reaction>0||f.recoil>0||near){
   f.reaction=Math.max(0,f.reaction-dt)
   face(a,goal,dt)
   if(f.recoil>.19)this.move(a,bearing(p,a),1.25,dt)
   if(seen)this.lost=0
   return
  }
  const before=dist(a,goal)
  if(before>.45)this.move(a,bearing(a,goal),Math.min(this.response.speed,before/dt),dt)
  f.stuck=before-dist(a,goal)<dt*.22?f.stuck+dt:0
  if(seen&&f.stuck<2.5)this.lost=0
 }
 step(dt,held=false){
  this.impact=Math.max(0,this.impact-dt)
  this.policeDelay=Math.max(0,this.policeDelay-dt)
  this.displayTime=Math.max(0,this.displayTime-dt)
  if(this.death){
   this.hero.down.age+=dt
   this.death=Math.max(0,this.death-dt)
   if(!this.death){this.reset(true);this.returning='death'}
   return
  }
  if(this.arrest){
   this.arrest=Math.max(0,this.arrest-dt)
   this.hero.surrender=Math.min(1,this.hero.surrender+dt*3.4)
   const g=this.game,cop=this.captor
   if(!g.ride)face(g.person,cop,dt*.41)
   face(cop,g.player,dt)
   if(cop.fight)cop.fight.hold=1
   for(const a of this.actors)if(a.fight)tickPose(a.fight,dt,false)
   if(!this.arrest){this.reset(true);this.returning='arrest'}
   return
  }
  if(!this.wanted&&!this.guardTime&&this.health<100){
   this.recover=Math.max(0,this.recover-dt)
   if(!this.recover)this.health=Math.min(100,this.health+dt*6)
  }
  this.swing(dt,held)
  const g=this.game,h=this.hero
  if(h.recoil>.22&&this.free)g.slideFoot(g.person,walk(g.person,h.push,2.1*dt))
  const intervene=this.wanted&&this.range<2.5
  let still=false
  if(this.wanted){
   const p=g.player,prev=this.previous
   // Check displacement as well as speed: a knockback, jump or switching
   // vehicles must break custody even when the input stick reads zero.
   still=prev?.body===p&&dist(p,prev)<.0001&&Math.abs(p.speed)<.025&&
     !g.jumped&&!g.vy&&!h.swing?.target&&!h.recoil
   this.previous={...point(p),body:p}
   this.pin=this.pursuers=0
   this.lost+=dt;this.range=Infinity
   // A driver can outrun the original patrol. Newly encountered officers
   // and officers recovering from a fall must actually spot the player.
   this.patrolScan-=dt
   if(this.patrolScan<=0){
    this.patrolScan=.24
    for(const a of this.actors)if(a.officer&&!a.fight&&visible(a)&&
     dist(a,p)<=sight&&this.sees(a,p))this.alert(a,p,.4)
   }
  }
  for(const a of this.actors){
   if(!a.fight)continue
   if(!visible(a)){release(a);continue}
   a.fight.speed=0
   if(a.officer)this.pursue(a,dt,still)
   else if(a.fight.driver)this.recoverCar(a,dt)
   else if(intervene&&!a.fight.recoil)release(a)
   else this.respond(a,dt)
   if(this.over)return
  }
  if(this.wanted&&this.lost>=this.response.search){
   this.reset()
   g.notify('escaped')
  }
 }
 get remaining(){return Math.ceil(this.response.search-this.lost)}
}
