import {walk,turn,clamp} from './world.js'

// Find a clear square on the actual footprint. Reject the courtyard of a
// concave block and pitched roofs. The extra terrace is a fictional set.
function clearance(q,points){
 let inside=false,best=Infinity
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j]
  const x=b.x-a.x,z=b.y-a.y
  if((a.y>q.z)!==(b.y>q.z)&&q.x<a.x+(q.z-a.y)*x/z)inside=!inside
  const t=clamp(((q.x-a.x)*x+(q.z-a.y)*z)/(x*x+z*z||1),0,1)
  best=Math.min(best,Math.hypot(q.x-a.x-t*x,q.z-a.y-t*z))
 }
 return inside?best:0
}
export function terrace(shape,door){
 if(!shape||shape.rise||shape.top<6||!door)return
 const {points}=shape
 let best,score=-Infinity
 const xmin=Math.min(...points.map(p=>p.x)),xmax=Math.max(...points.map(p=>p.x))
 const zmin=Math.min(...points.map(p=>p.y)),zmax=Math.max(...points.map(p=>p.y))
 const step=Math.max(.85,Math.max(xmax-xmin,zmax-zmin)/90)
 for(let x=xmin+3;x<=xmax-3;x+=step)for(let z=zmin+3;z<=zmax-3;z+=step){
  const gap=clearance({x,z},points)
  if(gap<3.12)continue
  const rank=Math.min(gap,6)-.043*Math.hypot(x-door.x,z-door.z)
  if(rank>score){
   score=rank
   const yaw=Math.atan2(door.x-x,door.z-z)
   best={x,z,yaw,center:{x,z},size:Math.min(4.2,gap*.69),y:shape.top+2.42,heading:yaw,speed:0}
  }
 }
 return best
}
export function pace(deck,key,dt,look){
 const force=Math.min(1,Math.hypot(key.go,key.steer))
 const a=look+Math.atan2(key.steer,key.go)
 const speed=force*(key.run?3.9:2.25)
 if(force)deck.yaw+=turn(deck.yaw,a)*(1-Math.exp(-dt*12))
 const q=walk(deck,a,speed*dt),b=deck.size-.35,o=deck.center
 const dx=q.x-o.x,dz=q.z-o.z,c=Math.cos(deck.heading),s=Math.sin(deck.heading)
 const to=walk(o,deck.heading,clamp(s*dx+c*dz,-b,b),clamp(-c*dx+s*dz,-b,b))
 deck.speed=Math.hypot(to.x-deck.x,to.z-deck.z)/Math.max(.001,dt)
 deck.x=to.x;deck.z=to.z
 if(deck.prize&&Math.hypot(to.x-deck.prize.x,to.z-deck.prize.z)<.65){
  deck.prize=null
  return true
 }
}
