import {dist,walk,project} from './world.js'
import {separation} from './transit-traffic.js?v=street1'
import {siteYaw,streetYaw,road46} from './tarnovo.js?v=street1'

// Parking pockets on Zlatoplast, along the short return lane, and on
// Tarnovo. Place these before the general kerb sampler reserves the rows.
export function schoolParking(city,vehicles){
 if(!city.data.tarnovo)return []
 const {pt,gates}=city.data.school,spots=[]
 const nearby=p=>dist(p,{x:610,z:-400})<214||dist(p,{x:517,z:-706})<59
 const local=vehicles.filter(nearby)
 const trees=city.data.trees.filter(([x,z])=>nearby({x,z}))
 const crossings=[...gates,...city.poles||[],...city.junctions,...city.data.tarnovo.visits,
  ...(city.data.bus||[]).map(([x,z])=>({x,z}))].filter(nearby)
 const paths=[]
 for(const [w,,, ...xy] of city.data.roads){
  if(w>3)continue
  for(let i=2;i<xy.length;i+=2){
   const [x,z,a,b]=xy.slice(i-2,i+2)
   if(nearby({x,z})||nearby({x:a,z:b}))paths.push([x,z,a,b,w/2])
  }
 }
 const safe=(p,r)=>!city.obstacle(p.x,p.z,r)&&!city.blocks(p.x,p.z,r)
 function bay([x,z],direction,n){
  const yaw=direction+(n%3===0?Math.PI:0)+Math.sin(n*36)*.034
  const p={x,z,type:'car',yaw}
  if(city.nearShop(x,z,4)||crossings.some(q=>dist(q,p)<4.4)||city.transitLane?.(p,yaw))return
  if(local.some(c=>dist(c,p)<9&&separation(p,c)<.72))return
  for(const d of [-1.52,0,1.52]){
   const q=walk(p,yaw,d),road=city.street(q.x,q.z)
   if(road.d<road.w*.5+1.12||!safe(q,1.19))return
   if(paths.some(([a,b,c,e,r])=>project(q.x,q.z,a,b,c,e).d<r+1.15))return
   if(trees.some(([a,b])=>Math.hypot(q.x-a,q.z-b)<1.55))return
  }
  if(![-1,1].some(k=>safe(walk(p,yaw,0,k*1.52),.47)&&safe(walk(p,yaw,.83,k*1.52),.47)))return
  if(![-1,1].some(k=>safe(walk(p,yaw,k*3.2),1)&&safe(walk(p,yaw,k*4.85),1)))return
  spots.push({x,z,yaw,batch:1+(spots.length*7+3)%22})
  local.push(p)
 }
 for(let n=0;n<23;n++){
  const u=-80+n*2.94,v=125.12-u*.026
  if(n!==10&&n!==19)bay(pt(u,v+6.46),siteYaw,n)
  if(n>2&&n!==12)bay(pt(u,v-6.49),siteYaw,n+4)
 }
 for(let i=0;i<19;i++)bay(pt(89.8+i*2.96,127.6-i*.087),siteYaw,i+11)
 for(let i=0;i<24;i++){
  const v=31+3.26*i
  for(const side of [-1,1])bay(pt(163.9+.08*v+side*5.68,v),siteYaw+Math.PI/2,i+side)
 }
 for(const v of [-10.2,-6.8,-3.3,6.1,9.3,12.9,19.5,23,26.4])bay(road46(-7.12,v),streetYaw+Math.PI*.52,Math.round(v)+12)
 return spots
}
