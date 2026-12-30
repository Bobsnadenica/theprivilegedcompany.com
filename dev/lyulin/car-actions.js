import {clamp,dist,turn,walk} from './world.js'
import {stop} from './physics.js'
import {ease} from './street-stories.js'

// Local +X is the left side of a car facing +Z. Approach the nearer front
// door, going round a bumper when starting in front of or behind the car.
export function approachCar(g,car,wipers=false){
 const p=g.person,c=g.city
 const along=(p.x-car.x)*Math.sin(car.yaw)+(p.z-car.z)*Math.cos(car.yaw)
 const side=(p.x-car.x)*Math.cos(car.yaw)-(p.z-car.z)*Math.sin(car.yaw)>=0?1:-1
 const others=[...g.nearCars(car),...g.traffic,g.tram,...(c.buses||[])].filter(v=>v!==car&&dist(v,car)<12)
 function clear(q){
  return c.inside(q,.3)&&!c.obstacle(q.x,q.z,.28)&&!c.blocks(q.x,q.z,.28)&&
    g.vehicleGap(car,q)>=.27&&others.every(v=>g.vehicleGap(v,q)>.24)
 }
 function route(points){
  let a=p,length=0
  for(const b of points){
   const d=dist(a,b),steps=Math.max(1,Math.ceil(d/.22))
   for(let j=1;j<=steps;j++)if(!clear({x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps}))return
   length+=d;a=b
  }
  return {points,length}
 }
 let best
 for(const sign of [side,-side]){
  if(car.brokenWindow&&car.brokenWindow!==sign)continue
  const at=(z,x)=>walk(car,car.yaw,z,-sign*x)
  const door=at(wipers?1.18:.09,wipers?1.26:1.47)
  // Prefer a little room to pull the door open, but still let a player
  // standing between two parked cars use the narrower gap.
  for(const end of [door,at(wipers?1:.04,1.22)]){
   let path=route([end])
   if(!path){
    const z=along>0?2.45:-2.45
    const corner=at(z,1.31)
    path=route([corner,end])||route([at(z,-1.31),corner,end])
   }
   if(!path)continue
   if(!best||path.length<best.length)best={...path,side:sign}
   break
  }
  if(best&&best.length<2.8)break
 }
 if(!best)return
 // Test the swinging edge of the door against parked neighbours and walls.
 let angle=.32
 if(!wipers)for(const theta of [.48,.64,.8,.96,1.12]){
  const edge=walk(car,car.yaw,.86-1.22*Math.cos(theta),-best.side*(.90+1.22*Math.sin(theta)))
  if(!clear(edge))break
  angle=theta
 }
 const traffic=g.traffic.includes(car)
 const exit=traffic?g.exitPoint(car,true,best.side):null
 if(traffic&&!exit)return
 stop(car)
 g.resetWalk()
 g.jumped=g.vy=0
 const strike=!wipers&&!car.brokenWindow
 g.carAction={points:best.points,side:best.side,car,exit,angle,kind:wipers?'wipers':'steal',age:0,t:-best.length/3.45,
  strike,hit:false,door:0,seat:0,slide:0,pull:0,load:0,blow:0,reach:0}
 return true
}

export function advanceCarAction(g,dt){
 const a=g.carAction,{car,side,kind}=a,p=g.person
 if(g.loose.has(car)||g.encounter.over||g.encounter.hero.recoil>.19){
  g.resetWalk()
  return
 }
 const wipers=kind==='wipers',t=a.t+=dt
 a.age+=dt
 if(a.points.length){
  let remaining=dt*3.45,moved=0
  while(a.points.length){
   const q=a.points[0],d=dist(p,q),step=Math.min(remaining,d)
   if(d>.0001){
    const heading=Math.atan2(q.x-p.x,q.z-p.z)
    p.yaw+=turn(p.yaw,heading)*clamp(dt*13,0,1)
    p.x+=(q.x-p.x)*step/d;p.z+=(q.z-p.z)*step/d
   }
   moved+=step;remaining-=step
   if(d>step)break
   a.points.shift()
  }
  p.gait+=moved/1.76
  p.speed=moved/dt;p.run=.42*clamp(p.speed/3.45,0,1)
  g.distanceWalked+=moved
  if(a.points.length)return
 }
 p.speed=p.run=0
 const face=car.yaw-side*(Math.PI/2+(wipers?.28:0))
 p.yaw+=turn(p.yaw,face)*clamp(dt*17,0,1)
 if(wipers){
  a.reach=ease(t/.31)*(1-ease((t-.75)/.32))
  if(t>=.32&&!car.wipers){
   car.wipers=true;g.sound('wiper')
  }
  if(t>=1.07){
   g.resetWalk()
   g.stories.touch(car,true)
  }
  return
 }
 // Reaching the glass, opening the door and taking the driver's seat are
 // separate events. All use simulation time, including on slow devices.
 const since=t-(a.strike?.48:.12)
 a.load=a.strike?ease(t/.26)*(1-ease((t-.27)/.17)):0
 a.blow=a.strike?ease((since+.19)/.19)*(1-ease((since-.035)/.24)):0
 if(since>=0&&!a.hit){
  a.hit=true
  if(a.strike){
   car.brokenWindow=side
   g.sound('thud');g.sound('shatter');g.sound('alarm')
   g.glass={time:g.time-since,car,side}
  }
  if(a.exit)g.releaseDriver(car,a.exit)
  a.spotted=g.encounter.theft()
 }
 const u=since-(a.strike?.18:0)
 a.pull=ease(u/.21)*(1-ease((u-.38)/.35))
 a.door=ease((u-.19)/.37)*(1-ease((u-1.11)/.34))
 a.seat=ease((u-.47)/.64)
 a.slide=ease((u-.46)/.72)
 if(u>=.19&&!a.open){
  a.open=true;g.sound('latch')
 }
 if(u>=1.45){
  car.claimed=true
  g.enter(car)
  g.notify(a.spotted?'spotted':'keys')
 }
}
