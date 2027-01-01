import {clamp,turn,walk} from './world.js'
import {TOP,H,DOOR,CAB,frontDoor} from './residence.js?v=real1'

const pi=Math.PI
const ease=n=>{const t=clamp(n,0,1);return t*t*(3-2*t)}
export const duration=17.82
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
 if(time<16.22)return {...shot('lobby',[.16,1.62,Math.min(p.z+3.42,6.21)],[p.x,1.24,p.z],narrow?76:61),outside:true}
 return {stage:'street',exitProgress:(time-16.22)/(duration-16.22)}
}

// Convert an interior view to the facade's coordinates. The wall in the
// street model is solid, so place the exterior lens just outside that wall.
export function windowView(home,shot){
 const door=frontDoor(home)
 const [x,y,z]=shot.eye,[a,b,c]=shot.aim
 const side=shot.stage==='mum'?-1:1
 const eye=walk(door,door.yaw,-1.34,-x*side)
 const aim=walk(eye,door.yaw,(c-z)*side,(x-a)*side)
 const floor=shot.stage==='lobby'?0:TOP
 return {eye:[eye.x,y+floor,eye.z],aim:[aim.x,b+floor,aim.z],fov:shot.fov}
}
export function leavingView(home,u,narrow){
 const d=frontDoor(home)
 const actor=walk(d,d.yaw,-1.34-u*4.4)
 // Keep the doorway and both edges of the path in portrait framing.
 const eye=walk(d,d.yaw,-6.8-2.41*u,narrow?.48:2.4)
 return {actor:{...actor,yaw:d.yaw+pi},eye:[eye.x,1.13+.61*u,eye.z],
  aim:[actor.x,1.14,actor.z],fov:narrow?61:49}
}
