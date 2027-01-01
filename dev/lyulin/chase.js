import {clamp,turn} from './world.js?v=life22'

// Exact exponential follow for a heading moving at constant angular speed.
// Sampling only the final heading on a long frame makes a corner judder.
export function followRoad(look,from,to,speed,dt){
 if(dt<=0)return look
 const rate=6.1+4.4*clamp((Math.abs(speed)-5)/23,0,1)
 const step=dt*rate,ease=-Math.expm1(-step)
 const arc=turn(from,to)
 const correction=Math.abs(arc)<.5 ? arc*(1-ease-ease/step) : 0
 return look+turn(look,to)*ease+correction
}

// A wall is a hard limit on the way in. On the way out ease only the
// *missing* distance, so speed, manual zoom and framing stay responsive.
export function chaseArm(){
 let deficit=0,bank=0,last,heading=0
 return function follow(player,view,requested,allowed,dt,reset){
  if(!player){last=null;return null}
  if(reset||last!==player||Math.abs(turn(heading,view))>1.1){
   deficit=0
   bank=0
  }
  last=player
  heading=view
  deficit=Math.max(requested-allowed,deficit*Math.exp(-dt*6.4))
  if(deficit<.002)deficit=0
  const corner=clamp((player.wheelAngle||0)*(player.speed||0)**2/55,-1,1)
  bank+=(.013*corner-bank)*-Math.expm1(-dt*4.8)
  return {length:Math.max(Math.min(.4,allowed),requested-deficit),bank}
 }
}
