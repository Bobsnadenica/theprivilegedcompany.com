// Optional street comedy. None of these invented characters or lines are
// attached to the city's registers, owners, addresses or financial records.
import {walk,dist,turn,clamp} from './world.js'

const owner='Собственикът',grandpa='Дядо Гошо'
const complaints=[
 [[.38,owner,'НЯМАШ ПРАВО ДА МИ ПИПАШ КОЛАТА УЕ!'],
  [3.1,owner,'ТОВА Е ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ!'],
  [6.45,owner,'ЩЕ ТЕ ОСЪДЯ! ИСКАШ ЛИ ДА ВИДИШ?'],
  [9.18,owner,'Знам си правата! Тротоарът да си търси неговите!']],
 [[.38,owner,'Аз съм за пет минути, бе!'],[2.62,owner,'Снимам те! Нямаш право да ми пипаш колата!'],
  [5.74,owner,'Знам си правата! Тротоарът да си търси неговите!']],
 [[.38,owner,'Мястото е мое! Не видя ли тубата?'],
  [3.4,owner,'Снимам те! Нямаш право да ми пипаш колата!']],
 [[.38,owner,'Тук си паркирах още преди да има тротоар!'],
  [3.95,owner,'Снимам те! Нямаш право да ми пипаш колата!'],
  [7.05,owner,'Знам си правата! Тротоарът да си търси неговите!']]
]
const friendly=[
 [[.38,owner,'Не съм спрял. Чакам човек.'],[2.65,owner,'Добре де, местя я.']],
 [[.38,owner,'Извинявай, с количка не се минава, нали?'],[3.2,owner,'Ей сега освобождавам тротоара.']],
 [[.38,owner,'Колата я взех вчера!'],[2.7,owner,'Паркомясто още търся.']]
]
const snapshots=[[.78,grandpa,'Кво снимаш бе, папарак?!'],[2.5,grandpa,'Я дай да ти пусна самолетен режим!']]
export const impactAt=3.92
export const pedalSite='www.dalisipedal.com'
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function ease(t){const u=clamp(t,0,1);return u*u*(3-2*u)}
// The parked-car index also contains vehicles left by NPC drivers. They
// have a traffic body number, not an initial parking pose.
const parked=v=>v.type==='car'&&Math.abs(v.speed)<.08
const busy=a=>a.dead||a.hit||a.fight

// Choose a straight, walkable approach to a speaking position. Test the
// whole path, including parked vehicles, rather than passing through a wall.
function stage(g,scene,name,side,arrive){
 const h=scene.origin,angle=scene.yaw,c=g.city
 const kicks=name===grandpa
 const role=kicks?'grandpa':'owner'
 // The actor may still be recovering from a previous street incident.
 const residents=g.encounter.actors.filter(a=>a.resident===role)
 if(residents.some(busy)||residents.filter(a=>a.model.visible&&dist(h,a)<40).length>=3)return
 const occupied=[...g.nearCars(h),...g.traffic,g.tram,...(c.buses||[])].filter(v=>dist(v,h)<14)
 function free(p,parking=false){
  if(!c.inside(p,1)||c.obstacle(p.x,p.z,.37)||c.blocks(p.x,p.z,.37))return false
  if(scene.cast.some(a=>dist(a.end,p)<.77)||occupied.some(v=>g.vehicleGap(v,p)<.41))return false
  const road=c.street(p.x,p.z)
  return road.d>road.w/2-.65||parking
 }
 // Favour the pavement and a clear sightline along the car. A narrow
 // gap between parked cars can still take a short approach from either end.
 for(const parking of kicks?[false]:[false,true])for(const offset of kicks?[0,.14,-.14]:[.21*side,.55*side,.96*side,0,1.45*side,-.4*side,2.31*side,Math.PI]){
  const end=kicks?walk(h,angle,1.44,-.08+offset):walk(h,angle+offset,1.78)
  if(!free(end,parking))continue
  if(!kicks&&[.25,.5,.75].some(k=>!free(walk(h,angle+offset,1.78*k),true)))continue
  for(const bend of kicks?[1.32,1.92,.76,2.42,.19,-.88,-1.68,-2.14]:[.45,0,1.05,1.68,-.68,2.48,-1.5,Math.PI]){
   const yaw=angle+side*bend
   let length=0
   for(let j=1;j<=16;j++){
    const p=walk(end,yaw,j*.29)
    if(dist(p,h)<1||!free(p,parking))break
    length=j*.29
   }
   if(length<(parking?.85:1.73))continue
   const start=walk(end,yaw,length)
   const part={role,name,start,end,length,arrive,from:kicks?.58:0,...start,yaw:face(start,end)}
   if(kicks)part.offset=offset
   scene.cast.push(part)
   return part
  }
 }
}

// Timers count simulation seconds. Pausing the game freezes the performance.
// Walking away ducks the kick. Never take control away from the player.
export class StreetStories {
 constructor(game,random=Math.random){
  this.game=game;this.random=random
  this.newLife()
 }
 newLife(){
  this.photo=null
  this.last=new WeakMap()
  this.firstPicture=true
  this.nextCar=0;this.nextPicture=0
  this.reset()
 }
 reset(){
  this.active=null;this.line=null
 }
 get available(){
  const g=this.game,f=g.encounter
  return f.free&&!f.locked&&!f.wanted&&!f.guardTime&&!g.nav?.field&&!g.nav?.course
 }
 nearby(reach,adjust=false){
  const g=this.game,p=g.person
  let best,score=Infinity
  for(const car of g.nearCars(p)){
   if(Math.abs(p.x-car.x)>reach+3||Math.abs(p.z-car.z)>reach+3||!parked(car)||g.loose.has(car)||(!adjust&&car.claimed))continue
   const gap=g.vehicleGap(car,p)
   if(gap>reach)continue
   // In a narrow row favour the car in front. A raised pair to the
   // side shouldn't monopolise the prompt for an untouched neighbour.
   const rank=adjust?gap+.12*dist(p,car)-.51*Math.cos(face(p,car)-p.yaw)+(car.wipers?.32:0):gap
   if(rank>=score||!g.clearPath(p,car))continue
   score=rank;best=car
  }
  return best
 }
 get wiperTarget(){
  const g=this.game
  if(this.active||!g.encounter.free||g.encounter.locked||g.nav?.course)return
  return this.nearby(2.25,true)
 }
 get liftable(){
  const car=this.wiperTarget
  if(car&&!car.wipers)return car
 }
 wipersRaised(car){
  const g=this.game
  if(!car.wipers||car.claimed||!this.available||this.active||g.time<this.nextCar||!parked(car)||
    g.time<(this.last.get(car)||0)||g.vehicleGap(car,g.person)>1.06||!g.clearPath(g.person,car))return
  // A lift can go unnoticed, including the first one. No camera takeover in that case.
  const roll=this.random(),seen=roll>=.34,angry=roll>=.67
  this.last.set(car,g.time+(seen?30:6))
  this.nextCar=g.time+(seen?10:1.6)
  if(!seen)return
  const p=g.person
  // Choreograph the exchange along the car, not straight into its door.
  const along=Math.cos(p.yaw-car.yaw)<0?car.yaw+Math.PI:car.yaw
  const side=Math.sin(turn(along,face(p,car)))>0?-1:1
  const s=this.start('car',along)
  s.car=car;s.reach=face(p,car)
  s.reaction=angry?'angry':'calm'
  const scripts=angry?complaints:friendly
  const index=Math.min(scripts.length-1,Math.floor((1-this.random())*scripts.length))
  const speaker=stage(g,s,owner,side,1.83)
  if(!speaker){s.end=.72;return}
  s.owner=speaker
  s.yaw=face(p,speaker.end)
  s.side=side
  s.lines=scripts[index]
  s.end=s.lines.at(-1)[0]+3.85
  if(angry)g.sound('alarm')
 }
 start(kind,yaw){
  return this.active={kind,age:0,yaw,origin:{...this.game.person},cast:[],lines:[],end:1.6}
 }
 get parkingTarget(){
  if(this.available)return this.wiperTarget
 }
 picture(yaw,pedal){
  if(!this.available||this.active)return
  const g=this.game,p=g.person
  p.yaw=pedal?face(p,pedal):yaw
  const s=this.start('photo',p.yaw)
  // Keep the selected windscreen even if the player turns before exposure.
  s.pedal=pedal
  if(g.time<this.nextPicture)return
  const car=pedal||this.nearby(8)
  const people=g.encounter.actors.some(a=>a.model.visible&&!a.officer&&!busy(a)&&dist(a,p)<12)
  if(!car&&!people)return
  const debut=!pedal&&this.firstPicture&&car
  if(!debut&&this.random()>(car?.57:.33))return
  if(!debut&&this.random()>=.42)return
  // A parked car can block the usual approach. Let Grandpa walk in
  // along the kerb if there's room, using the same obstacle checks.
  for(const angle of pedal?[yaw,pedal.yaw,pedal.yaw+Math.PI]:[yaw]){
   s.yaw=angle
   s.kicker=stage(g,s,grandpa,1,3.22)
   if(s.kicker)break
  }
  if(!s.kicker){s.yaw=p.yaw;return}
  // Keep the phone aimed at the selected car until the first shout.
  // The staged approach fixes the kick position, not the photo angle.
  s.turnToSpeaker=turn(p.yaw,s.yaw)
  s.yaw=p.yaw
  s.lines=snapshots
  s.end=impactAt+2.6
  this.nextPicture=g.time+19
  this.firstPicture=false
 }
 step(dt){
  const s=this.active
  if(!s)return
  const g=this.game,p=g.person,t=s.age+=dt,d=dist(p,s.origin)
  if(!this.available||t>=s.end||d>8){this.reset();return}
  const photo=s.kind==='photo'
  if(photo&&!s.shot&&t>=.66){
   s.shot=true;s.capture=true;g.sound('shutter')
  }
  if(s.kicker&&!s.kicked){
   if(d>.32||Math.abs(turn(p.yaw,s.yaw))>.49||busy(s.kicker.actor||{})){
    // Let a late dodge unwind the pose and lower the phone without
    // teleporting the leg to idle or playing either impact sound.
    s.miss=s.kicker;s.lowerAt=t
    s.kicker=null
    s.lines=s.lines.slice(0,1)
    s.end=t+.84
   }else if(t>=impactAt){
    s.kicked=true;g.sound('punt')
   }else if(s.turnToSpeaker&&t>.78&&t-dt<1.58){
    const delta=s.turnToSpeaker*(ease((t-.78)/.8)-ease((t-dt-.78)/.8))
    s.yaw+=delta;p.yaw+=delta
   }
  }
  const elapsed=t-impactAt
  if(s.kicked&&!s.clacked&&elapsed>=.94){s.clacked=true;g.sound('clack')}
  if(s.owner&&busy(s.owner.actor||{})){this.reset();return}
  const cue=s.kicked&&elapsed>1.2?null:s.lines.findLast(row=>row[0]<=t)
  this.line=cue||null
  for(const a of s.cast){
   // Arrive with a gentle deceleration. The same pose drives the foot
   // contact and releases the phone on the exact same simulation tick.
   const fraction=clamp((t-a.from)/(a.arrive-a.from),0,1)
   const u=fraction<.8?fraction/.9:1-(1-fraction)**2/.36
   const x=a.start.x+(a.end.x-a.start.x)*u,z=a.start.z+(a.end.z-a.start.z)*u
   a.speed=dt>0?Math.hypot(x-a.x,z-a.z)/dt:0
   a.x=x;a.z=z
   if(a===s.owner){
    a.film=s.reaction==='calm'?0:ease((t-.18)/.77)*ease((s.end-t)/.55)
    if(d<.3&&p.speed<.1)p.yaw+=turn(p.yaw,s.yaw)*(1-Math.exp(-dt*7))
   }
   const target=face(a,fraction<(a===s.owner?.68:.86)?a.end:p)
   a.yaw+=turn(a.yaw,target)*(1-Math.exp(-dt*12))
   a.talk=cue?.[1]===a.name
   a.point=ease((t-a.arrive+.3)*3)*ease((s.end-t)*2)*(a.talk?1:.27)
   a.kick=a===s.kicker?elapsed:a===s.miss?s.lowerAt-impactAt-(t-s.lowerAt):null
  }
  s.hold=photo?ease(t/.45)*(1-ease((t-(s.kicker?impactAt:s.lowerAt??.94))/.44)):0
  s.flinch=s.kicked?Math.sin(Math.PI*clamp(elapsed/.6,0,1)):0
  s.scoop=s.kicked&&d<.62?ease((elapsed-1.24)/.54)*(1-ease((elapsed-1.86)/.52)):0
  s.focus=s.cast.length?ease((t-(photo?.72:.16))/.8)*ease((s.end-t)/.8)*(1-ease((d-.45)/1.5)):0
 }
}
