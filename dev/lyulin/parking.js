import {dist,walk,project,rand,missions,spawn} from './world.js'

function inside(x,z,polygon){
 let within=false
 for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
  const a=polygon[i],b=polygon[i+1],c=polygon[j],d=polygon[j+1]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))within=!within
 }
 return within
}

// Call once after streets, shops and fences have registered their colliders.
// Parking areas are mapped polygons. Individual spaces are simulated.
export function parked(city,existing=[]){
 const random=rand(7081),poses=[],lots=[],data=city.data
 const clear=[...missions(city),...city.stops,spawn,...(data.entrances||[]).map(([x,z])=>({x,z})),...(data.metro||[]).map(([x,z])=>({x,z}))]
 const shops=data.shops||[],exclusions=[]
 // Also protect mapped trunks that may be culled or omitted at low detail.
 for(const [x,z] of data.trees||[]){
  exclusions.push({a:x,b:z,c:x,d:z,r:2.9,left:x-2.9,right:x+2.9,top:z-2.9,bottom:z+2.9})
 }
 for(const [w,,, ...xy] of data.roads){
  for(let i=2;i<xy.length;i+=2){
   const a=xy[i-2],b=xy[i-1],c=xy[i],d=xy[i+1],r=w*.5+2.55
   exclusions.push({a,b,c,d,r,left:Math.min(a,c)-r,right:Math.max(a,c)+r,top:Math.min(b,d)-r,bottom:Math.max(b,d)+r})
  }
 }
 for(const [type,...polygon] of data.ground){
  if(type!==7)continue
  const edges=[]
  let nearest=Infinity
  for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
   const x=polygon[j],z=polygon[j+1],u=polygon[i],v=polygon[i+1],len=Math.hypot(u-x,v-z)
   if(len<9)continue
   const yaw=Math.atan2(u-x,v-z),test=walk({x,z},yaw,len*.5,1.5)
   edges.push({x,z,len,yaw,side:inside(test.x,test.z,polygon)?1:-1})
   for(const shop of shops)nearest=Math.min(nearest,project(shop.x,shop.z,x,z,u,v).d)
  }
  if(edges.length)lots.push({edges:edges.sort((a,b)=>b.len-a.len),polygon,shop:nearest<56,order:random()+(nearest<56?0:1)})
 }
 lots.sort((a,b)=>a.order-b.order)
 function bodyFree(p){
  return !city.obstacle(p.x,p.z,1.29)&&!city.blocks(p.x,p.z,1.29)
 }
 function allowed(p,yaw,polygon,nearby){
  if(city.nearShop(p.x,p.z,3.8)||!city.inside(p,6)||clear.some(q=>dist(p,q)<12))return false
  if(existing.some(q=>dist(p,q)<5.5)||city.track.closest(p.x,p.z).d<6)return false
  for(const s of shops)if(project(p.x,p.z,s.x,s.z,...s.door).d<9.6)return false
  for(const r of nearby){
   if(p.x<r.left||p.x>r.right||p.z<r.top||p.z>r.bottom)continue
   if(project(p.x,p.z,r.a,r.b,r.c,r.d).d<r.r)return false
  }
  for(const d of [-2.16,2.16])for(const side of [-.99,.99]){
   const q=walk(p,yaw,d,side)
   if(!inside(q.x,q.z,polygon))return false
  }
  for(const q of poses){
   if(dist(p,q)>5.2)continue
   // Leave room between neighbouring doors while allowing side-by-side cars.
   if(Math.abs(Math.sin(q.yaw-yaw))>.05||dist(p,q)<3.54)return false
   if(Math.abs((p.x-q.x)*Math.cos(yaw)-(p.z-q.z)*Math.sin(yaw))<3.45)return false
  }
  for(const d of [-1.4,0,1.4])if(!bodyFree(walk(p,yaw,d)))return false
  const exit=walk(p,yaw,0,2.1)
  if(city.obstacle(exit.x,exit.z,.65)||city.blocks(exit.x,exit.z,.65))return false
  return [-1,1].some(s=>bodyFree(walk(p,yaw,s*3.25))&&bodyFree(walk(p,yaw,s*5.2)))
 }
 for(const {edges,polygon,shop} of lots){
  const target=Math.min(160,poses.length+(shop?5:2)+Math.floor(random()*3))
  for(const edge of edges){
   if(poses.length>=target)break
   const end=walk(edge,edge.yaw,edge.len)
   const nearby=exclusions.filter(r=>r.left<Math.max(edge.x,end.x)+7&&r.right>Math.min(edge.x,end.x)-7&&r.top<Math.max(edge.z,end.z)+7&&r.bottom>Math.min(edge.z,end.z)-7)
   const parallel=!shop&&random()<.24,step=parallel?6.6:3.74
   const base=edge.yaw+(parallel?0:Math.PI*.5)
   for(let j=step*.55;j<edge.len-step*.35&&poses.length<target;j+=step){
    if(random()<.15)continue
    const yaw=base+(random()<.45?Math.PI:0)+(random()-.5)*.032
    const p=walk(edge,edge.yaw,j,edge.side*((parallel?1.84:3.18)+random()*.29))
    if(allowed(p,yaw,polygon,nearby))poses.push({...p,yaw})
   }
  }
  if(poses.length>=160)break
 }
 return poses
}
