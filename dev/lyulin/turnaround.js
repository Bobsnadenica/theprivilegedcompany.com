import {walk,dist,turn} from './world.js'
import {obstructed} from './transit-traffic.js?v=street1'

// Three circular arcs with a stop for each gear change. With equal lock
// left/right/left the final heading is reversed and the offset is exactly
// 2R(1 - 2cos(a)). The rear wheels follow the middle arc in reverse.
const radius=4.3
export function planTurn(edge,offset){
 const back=edge.to.out.find(a=>a.to===edge.from)
 if(!back||edge.one||edge.len<7.2)return null
 const across=offset+(back.laneOffset??1.55)
 if(across<=0||across>=2*radius)return null
 const angle=Math.acos((1-across/(2*radius))/2)
 const begin=edge.len-6.45
 return {back,begin,origin:walk(edge.from,edge.yaw,begin,offset),yaw:edge.yaw,angle,
  arc:0,u:0,pause:.32}
}
export function turnPose(plan,arc,u){
 const a=plan.angle,b=Math.PI-a,t=arc===0?a*u:arc===1?a+(b-a)*u:b+a*u
 const sin=Math.sin(a),cos=Math.cos(a)
 const forward=arc===0?Math.sin(t):arc===1?2*sin-Math.sin(t):Math.sin(t)
 const across=arc===0?1-Math.cos(t):arc===1?1-2*cos+Math.cos(t):1-4*cos-Math.cos(t)
 return {...walk(plan.origin,plan.yaw,radius*forward,-radius*across),yaw:plan.yaw+t,type:'car'}
}
function clear(game,car,pos){
 if(!game.space(pos,pos.yaw)||game.crossingPriority?.(pos))return false
 const conflict=v=>obstructed(car,pos,v)
 if(conflict(game.tram)||game.city.buses?.some(conflict)||game.nearCars(pos).some(conflict)||game.traffic.some(conflict))return false
 const gap=dist(pos,game.player)
 return game.passage||gap>(game.ride?5.3:3.1)||gap>dist(car,game.player)
}
export function turnStep(game,t,dt){
 const p=t.manoeuvre
 t.braking=true;t.speed=0
 if(!p||dt<=0)return
 const steering=p.arc===1?-.53:.53
 t.wheelAngle=(t.wheelAngle||0)+(steering-(t.wheelAngle||0))*Math.min(1,dt*9)
 if(p.pause>0){p.pause-=dt;return}
 const length=radius*(p.arc===1?Math.PI-2*p.angle:p.angle)
 const speed=Math.min(.57+Math.min(p.u,1-p.u)*length*1.72,p.arc===1?1.73:2.9)
 const u=Math.min(1,p.u+dt*speed/length)
 const next=turnPose(p,p.arc,u)
 next.speed=speed
 // Stay on the street if a bus, a pedestrian or a parked car obscures
 // the turn. Recheck, never relocate a vehicle that can still be seen.
 if(!clear(game,t,next)){p.pause=.38;return}
 const d=dist(t,next),k=d>0?Math.min(1,(speed+.22)*dt/d):1
 t.x+=(next.x-t.x)*k;t.z+=(next.z-t.z)*k
 t.yaw+=turn(t.yaw,next.yaw)*Math.min(1,dt*1.4/Math.max(.001,Math.abs(turn(t.yaw,next.yaw))))
 t.speed=(p.arc===1?-1:1)*d*k/dt
 t.braking=u>.77
 if(k<1)return
 p.u=u
 if(u<1)return
 t.speed=0;t.braking=true
 if(++p.arc===3){
  t.edge=p.back;t.offset=p.back.len-p.begin;t.manoeuvre=null;t.idle=t.wheelAngle=0;t.right=false
 }else{p.pause=.43;p.u=0}
}
