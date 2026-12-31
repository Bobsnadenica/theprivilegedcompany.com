// Optional street comedy. None of these invented characters or lines are
// attached to the city's registers, owners, addresses or financial records.
import {walk,dist,turn,clamp} from './world.js'

const owner='Собственикът',neighbour='Съседката',grandpa='Дядо Гошо'
const complaints=[
 [[.38,owner,'НЯМАШ ПРАВО ДА МИ ПИПАШ КОЛАТА УЕ!'],
  [3.1,owner,'ТОВА Е ПОСЕГАТЕЛСТВО НАД ЛИЧНА СОБСТВЕНОСТ!'],
  [6.45,owner,'ЩЕ ТЕ ОСЪДЯ! ИСКАШ ЛИ ДА ВИДИШ?'],
  [9.18,neighbour,'А тротоара на лизинг ли го взе?']],
 [[.38,owner,'Аз съм за пет минути, бе!'],[2.62,neighbour,'От коя година?']],
 [[.38,owner,'Тук си паркирах още преди да има тротоар!'],
  [3.95,neighbour,'То и сега няма. От тебе.']]
]
const snapshots=[
 [[.78,neighbour,'Кво снимаш бе, папарак?!'],[2.5,grandpa,'Я дай да ти пусна самолетен режим!'],
  [5.36,neighbour,'Браво, Гошо. Сега си и на забавен каданс.']],
 [[.78,neighbour,'Кво снимаш бе, папарак?!'],[2.68,neighbour,'Поне ми прати тая, дето съм слаба.']],
 [[.78,neighbour,'Я снимай и дупката до блока!'],[3.12,neighbour,'Вече е пълнолетна. Има право на лична карта.']]
]
export const impactAt=3.92
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function ease(t){const u=clamp(t,0,1);return u*u*(3-2*u)}
const freeCar=v=>v.type==='car'&&!v.claimed&&v.initial&&Math.abs(v.speed)<.08
const busy=a=>a.dead||a.hit||a.fight

// Choose a straight, walkable approach to a speaking position. Test the
// whole path, including parked vehicles, rather than passing through a wall.
function stage(g,scene,name,side,arrive){
 const h=scene.origin,angle=scene.yaw,c=g.city
 const kicks=name===grandpa
 const role=kicks?'grandpa':name===owner?'owner':'witness'
 // The actor may still be recovering from a previous street incident.
 if(g.encounter.actors.some(a=>a.resident===role&&busy(a)))return
 const occupied=[...g.nearCars(h),...g.traffic,g.tram,...(c.buses||[])].filter(v=>dist(v,h)<14)
 function free(p){
  if(!c.inside(p,1)||c.obstacle(p.x,p.z,.37)||c.blocks(p.x,p.z,.37))return false
  if(scene.cast.some(a=>dist(a.end,p)<.77)||occupied.some(v=>g.vehicleGap(v,p)<.41))return false
  const road=c.street(p.x,p.z)
  return road.d>road.w/2-.65
 }
 for(const offset of kicks?[0,.14,-.14]:[.78*side,1.3*side,-.86*side,.22,-1.48*side,1.82*side]){
  const end=kicks?walk(h,angle,1.44,-.08+offset):walk(h,angle+offset,name===owner?1.85:2.33)
  if(!free(end))continue
  for(const bend of [1.32,1.92,.76,2.42,.19,-.88,-1.68,-2.14]){
   const yaw=angle+side*bend
   let length=0
   for(let j=1;j<=16;j++){
    const p=walk(end,yaw,j*.29)
    if(dist(p,h)<1||!free(p))break
    length=j*.29
   }
   if(length<1.73)continue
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
  this.firstCar=true;this.firstPicture=true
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
 nearby(reach){
  const g=this.game,p=g.person
  let best
  for(const car of g.nearCars(p)){
   if(Math.abs(p.x-car.x)>reach+3||Math.abs(p.z-car.z)>reach+3||!freeCar(car))continue
   const gap=g.vehicleGap(car,p)
   if(gap>reach||!g.clearPath(p,car))continue
   reach=gap;best=car
  }
  return best
 }
 get liftable(){
  // An owner who recently yelled won't repeat the joke, but the car can
  // still be reached once the conversation ends.
  if(!this.available||this.active)return
  const car=this.nearby(1.05)
  if(car&&!car.wipers&&!this.game.loose.has(car))return car
 }
 touch(car,manual=false){
  const g=this.game
  if(!this.available||this.active||g.time<this.nextCar||!freeCar(car)||
    g.time<(this.last.get(car)||0)||g.vehicleGap(car,g.person)>1.06||!g.clearPath(g.person,car))return
  const react=this.firstCar||this.random()<(manual?.8:.46)
  this.last.set(car,g.time+(react?30:6))
  this.nextCar=g.time+(react?10:1.6)
  const p=g.person
  // Choreograph the exchange along the car, not straight into its door.
  const along=Math.cos(p.yaw-car.yaw)<0?car.yaw+Math.PI:car.yaw
  const side=Math.sin(turn(along,face(p,car)))>0?-1:1
  const s=this.start('car',along)
  s.car=car;s.reach=face(p,car)
  s.lifted=manual
  if(!manual)g.sound('tap')
  if(!react){s.end=.72;return}
  const index=this.firstCar?0:Math.floor(this.random()*complaints.length)
  this.firstCar=false
  s.lines=complaints[index]
  stage(g,s,owner,side,1.83)
  stage(g,s,neighbour,-side,3.8)
  s.end=s.lines.at(-1)[0]+2.85
  g.sound('alarm')
 }
 start(kind,yaw){
  return this.active={kind,age:0,yaw,origin:{...this.game.person},cast:[],lines:[],end:1.6}
 }
 picture(yaw){
  if(!this.available||this.active)return
  const g=this.game,p=g.person
  p.yaw=yaw
  const s=this.start('photo',yaw)
  if(g.time<this.nextPicture)return
  const car=this.nearby(8)
  const people=g.encounter.actors.some(a=>a.model.visible&&!a.officer&&!busy(a)&&dist(a,p)<12)
  if(!car&&!people)return
  const debut=this.firstPicture&&car
  if(!debut&&this.random()>(car?.57:.33))return
  const grand=debut||this.random()<.42
  if(grand)s.kicker=stage(g,s,grandpa,1,3.22)
  const witness=stage(g,s,neighbour,-1,2.31)
  if(!s.kicker&&!witness)return
  s.lines=snapshots[s.kicker?0:1+Math.floor(this.random()*2)]
  s.end=s.lines.at(-1)[0]+3.15
  this.nextPicture=g.time+19
  if(s.kicker)this.firstPicture=false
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
   }
  }
  const elapsed=t-impactAt
  if(s.kicked&&!s.clacked&&elapsed>=.94){s.clacked=true;g.sound('clack')}
  const cue=s.lines.findLast(row=>row[0]<=t)
  this.line=cue||null
  for(const a of s.cast){
   // Arrive with a gentle deceleration. The same pose drives the foot
   // contact and releases the phone on the exact same simulation tick.
   const fraction=clamp((t-a.from)/(a.arrive-a.from),0,1)
   const u=fraction<.8?fraction/.9:1-(1-fraction)**2/.36
   const x=a.start.x+(a.end.x-a.start.x)*u,z=a.start.z+(a.end.z-a.start.z)*u
   a.speed=dt>0?Math.hypot(x-a.x,z-a.z)/dt:0
   a.x=x;a.z=z
   const target=face(a,fraction<.86?a.end:p)
   a.yaw+=turn(a.yaw,target)*(1-Math.exp(-dt*12))
   a.talk=cue?.[1]===a.name
   a.point=ease((t-a.arrive+.3)*3)*ease((s.end-t)*2)*(a.talk?1:.27)
   a.kick=a===s.kicker?elapsed:a===s.miss?s.lowerAt-impactAt-(t-s.lowerAt):null
  }
  s.tap=photo||s.lifted?0:Math.sin(Math.PI*clamp(t/.7,0,1))
  s.hold=photo?ease(t/.45)*(1-ease((t-(s.kicker?impactAt:s.lowerAt??.94))/.44)):0
  s.flinch=s.kicked?Math.sin(Math.PI*clamp(elapsed/.6,0,1)):0
  s.scoop=s.kicked&&d<.62?ease((elapsed-1.24)/.54)*(1-ease((elapsed-1.86)/.52)):0
  s.focus=s.cast.length?ease((t-(photo?.72:.16))/.8)*ease((s.end-t)/.8)*(1-ease((d-.45)/1.5)):0
 }
}
