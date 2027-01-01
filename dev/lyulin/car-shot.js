import {walk,turn,dist,clamp} from './world.js'
import {ease} from './street-stories.js?v=links51'

// Move around the subject, never through it. Keep the impact in profile
// and ease back to the driving camera after the door has shut.
export function carShot(g){
 let last,until=0
 return (pos,target,portrait)=>{
  const action=g.carAction
  if(action){
   last=action
   until=g.time+(action.kind==='wipers'?.43:.64)
  }
  if(!last||g.time>=until)return
  const {car,side,kind,age,t,slide}=last
  if(dist(g.player,car)>6||g.ride&&g.ride!==car||g.encounter.over){last=null;return}
  const lift=kind==='wipers'
  const blend=action?ease(age/.48)*ease((t+.5)/.83):ease((until-g.time)/(lift?.43:.64))
  if(!blend)return
  const yaw=Math.atan2(target.x-pos.x,target.z-pos.z)
  const length=dist(target,pos)
  const drag=last.tug||0
  const angle=car.yaw-side*(lift?2.67:.77+.45*ease((t-.53)/.69)-.28*slide+.31*drag)
  const focus=walk(car,car.yaw,lift?1.06:.08-.63*drag,-side*(lift?.48:1.04-.62*slide))
  target.x+=(focus.x-target.x)*blend
  target.z+=(focus.z-target.z)*blend
  target.y+=((lift?1.12:1.08-.15*slide)-target.y)*blend
  // Follow the shorter arc around the car.
  const heading=yaw+turn(yaw,angle)*blend
  const radius=length+((portrait?2.92:2.26)+(lift?.24:.94*slide)+.89*drag-length)*blend
  const height=pos.y+((lift?1.95:1.76+.35*slide)-pos.y)*blend
  let d=radius
  for(let n=.46;n<radius;n+=.25){
   const q=walk(target,heading,-n)
   if(g.city.blocks(q.x,q.z,.23,height)){d=Math.max(.56,n-.24);break}
  }
  const eye=walk(target,heading,-d)
  pos.set(eye.x,height+clamp(2-d,0,1.35)*.82,eye.z)
 }
}
