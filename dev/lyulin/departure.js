import {clamp,turn,walk} from './world.js'
import {TOP,H,DOOR,CAB,frontDoor} from './residence.js?v=real1'

const pi=Math.PI
const ease=n=>{const t=clamp(n,0,1);return t*t*(3-2*t)}
// The last camera follows the same stride through both render passes.
// Switch rigs only after even the lens has cleared the open door.
const threshold=16.22, pace=(CAB-.03)/(threshold-13.93)
const handoff=threshold+3.68/pace, run=1.28
export const duration=handoff+run
// Pick up at the exact point where the player crossed the threshold.
const corridor=[
 [.34,0,9.02],[.77,-.68,8.33],[1.48,-2.17,7.99],[1.86,-2.54,7.27],[3.1,-2.54,3.8],
 [4.4,-.48,1.26,pi],[7.38,-.48,1.26,pi],[7.86,-.48,1.26,0],
 [9.91,0,CAB,0],[10.61,0,CAB,0],[11.3,0,CAB,pi],
 [13.93,0,CAB,pi],[16.22,0,.03,pi]
]
function actor(p,t){
 const path=p.exitPath??=[[0,p.x,DOOR,p.yaw],...corridor]
 let i=1
 while(i<path.length-1&&t>path[i][0])i++
 const a=path[i-1],b=path[i],f=clamp((t-a[0])/(b[0]-a[0]),0,1)
 const bearing=(u,v)=>Math.atan2(v[1]-u[1],v[2]-u[2])
 const facing=j=>path[j][3]??bearing(path[j-1],path[j+1])
 const yaw=facing(i-1)
 p.yaw=yaw+turn(yaw,facing(i))*ease(f)
 p.x=a[1]+(b[1]-a[1])*f
 p.z=a[2]+(b[2]-a[2])*f
 p.speed=Math.hypot(b[1]-a[1],b[2]-a[2])/(b[0]-a[0])
}

export function departureShot(p,time,aspect){
 const narrow=aspect<.94
 actor(p,time)
 const l=p.lift
 l.y=TOP*(1-ease((time-10.61)/2.86))
 l.door=ease((time-7.86)/.66)-ease((time-10.02)/.59)+ease((time-13.47)/.46)
 p.y=l.y
 if(time>=threshold)p.z=.03-pace*(time-threshold)
 p.exitGait=time>=13.93?(CAB-p.z)/1.94:undefined
 const shot=(stage,eye,aim,fov)=>({stage,eye,aim,fov})
 if(time<4.4){
  const u=ease(time/1.76),v=ease((time-2.25)/2.15)
  return {...shot('landing',[-1.28-2.57*u+1.93*v,1.57,Math.min(6.99+2.06*u,p.z+3.04)],
   [p.x,1.15,p.z+.22-.59*u],narrow?81:59),outside:p.z<5.4}
 }
 if(time<7.86){
  const u=ease((time-4.4)/2.98)
  // Start just behind his shoulder, finish at the glass.
  return {...shot('window',[.38-.34*u,1.73,2.44-1.91*u],[.12,1.1,-3.22],narrow?76:57),outside:true}
 }
 if(time<9.91)return {...shot('board',[.23,1.65,6.22],[p.x,1.34,p.z],narrow?81:69),outside:true}
 if(time<13.93)return {...shot('lift',[-.7,1.73,4.71],[.22,1.42,5.75],narrow?76:69),floor:Math.round(l.y/H)}
 if(time<handoff){
  return {...shot('lobby',[.16,1.62,Math.min(p.z+3.42,6.21)],[p.x,1.24,p.z],narrow?76:61),outside:true}
 }
 return {stage:'street',exitProgress:clamp((time-handoff)/run,0,1)}

}

// Convert an interior view to the facade's coordinates. The wall in the
// street model is solid. Clip it at the lobby door, keeping one perspective.
export function windowView(home,shot){
 const door=frontDoor(home)
 const [x,y,z]=shot.eye,[a,b,c]=shot.aim
 const side=shot.stage==='mum'?-1:1
 const lobby=shot.stage==='lobby'
 const eye=walk(door,door.yaw,(lobby?z:0)-1.34,-x*side)
 const aim=walk(eye,door.yaw,(c-z)*side,(x-a)*side)
 const floor=shot.stage==='lobby'?0:TOP
 return {eye:[eye.x,y+floor,eye.z],aim:[aim.x,b+floor,aim.z],fov:shot.fov,
  // Leave the pavement visible through the portal even while inside the block.
  portal:lobby?Math.max(.06,(z-.46)*1.14):0}
}
export function leavingView(home,u,narrow){
 const d=frontDoor(home)
 // Integrate an eased stop, keeping the velocity at the join constant.
 const v=clamp((u-.35)/.65,0,1)
 const travelled=pace*run*(u-.65*(v**3-.5*v**4))
 const actor=walk(d,d.yaw,-1.34-3.65-travelled)
 const eye=walk(actor,d.yaw,3.42,-.16)
 return {actor:{...actor,yaw:d.yaw+pi,speed:pace*(1-ease(v)),gait:(CAB+3.65+travelled)/1.94},
  eye:[eye.x,1.62,eye.z],aim:[actor.x,1.24,actor.z],fov:narrow?76:61,blend:ease(u)}
}
