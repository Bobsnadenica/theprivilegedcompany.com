import {walk,dist,turn} from './world.js'

// The phone can request a meeting, but the speaker must have room to walk
// up to the player. Keep one resident at a time, outside the traffic lanes.
export const speakers=[
 ['Баба Недка','Ти от телевизията ли си?'],
 ['Съседът','Мястото е мое! Не видя ли тубата?'],
 ['Съседът','Това тук вече го разкопаваха.'],
 ['Контрольорът','Билетчето, моля.'],
 ['Домоуправителят','Събираме за асансьора.'],
 ['Шофьорът','Не съм спрял. Чакам човек.'],
 null,
 ['Стопанинът','Спокойно, това куче не хапе.'],
 ['Съседката','Парк или гаражи? Ти как мислиш?'],
 ['Шофьорът','Колата я взех вчера!']
]
function clear(game,p){
 const {city}=game
 if(city.blocks(p.x,p.z,.33)||city.obstacle(p.x,p.z,.33)||city.data.park?.wet?.(p.x,p.z))return false
 if(game.nearCars(p).some(c=>dist(c,p)<2.57)||game.traffic.some(c=>dist(c,p)<2.95))return false
 return dist(game.tram,p)>7&&!city.buses?.some(t=>dist(t,p)<6.8)
}
function sight(game,p){
 const h=game.person,d=dist(p,h),yaw=Math.atan2(p.x-h.x,p.z-h.z)
 for(let r=.5;r<d-.18;r+=.36){
  const q=walk(h,yaw,r)
  if(game.city.blocks(q.x,q.z,.1)||game.city.obstacle(q.x,q.z,.1))return false
 }
 return true
}
export function approachSpeaker(game,i,look){
 if(!speakers[i])return
 const p=game.person
 for(const distance of [4.9,3.55,2.7]){
  for(const a of [.46,-.46,.7,-.7,.28,-.28,.94,-.94,0]){
   const bearing=look+a,far=walk(p,bearing,distance)
   if(!sight(game,far))continue
   const target=walk(p,bearing,2.32)
   let safe=true
   for(let r=distance;r>2.05;r-=.32){
    const q=walk(p,bearing,r)
    if(!clear(game,q)){safe=false;break}
    const road=game.city.street(q.x,q.z)
    if(road.d<road.w*.5-.25){safe=false;break}
   }
   if(safe&&game.encounter.actors.some(a=>a.model?.visible&&dist(target,a)<.86))continue
   if(safe)return {...far,origin:far,target,yaw:bearing+Math.PI,speed:0,i,age:0,ready:false}
  }
 }
}
export function speakerStep(game,d,dt){
 const s=d.speaker
 if(!s)return
 const p=game.person,distance=dist(s,p)
 if(game.ride||game.bike||game.passage||game.carAction||game.stories.active||game.encounter.over||
    game.encounter.wanted||game.nav||s.life!==game.life||distance>10||!clear(game,s)){
  if(s.i===d.event)d.event=null
  d.speaker=null
  return
 }
 s.age+=dt
 if(s.age>35||distance>6.2||d.event!==s.i)s.leaving=true
 if(s.leaving&&d.event===s.i)d.event=null
 const goal=s.leaving?s.origin:s.target
 const remaining=dist(s,goal)
 const moving=remaining>.075&&(s.leaving||distance>1.92)
 const to=moving?goal:p
 s.yaw+=turn(s.yaw,Math.atan2(to.x-s.x,to.z-s.z))*Math.min(1,dt*7)
 const speed=moving?Math.min(s.i===0?.97:1.24,remaining*3.4):0
 s.speed+=(speed-s.speed)*Math.min(1,dt*10)
 if(moving){
  const k=Math.min(1,s.speed*dt/remaining)
  s.x+=(goal.x-s.x)*k;s.z+=(goal.z-s.z)*k
 }else if(s.leaving){d.speaker=null;return}
 s.ready=!s.leaving&&distance<3.45&&sight(game,s)
}
