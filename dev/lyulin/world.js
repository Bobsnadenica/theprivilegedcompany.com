import {Damage} from './damage.js?v=street1'
import {arcade96} from '../public-money/landmarks.js'

// Local metres. East is +x, south is +z. A positive yaw turns to the left.
export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
export const walk=(p,y,d,side=0)=>({x:p.x+d*Math.sin(y)-side*Math.cos(y),z:p.z+d*Math.cos(y)+side*Math.sin(y)})
export const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const start={x:-387.7,z:425.5,yaw:Math.atan2(-110.5,151)}
export const home={...walk(start,start.yaw,0,2.1),yaw:start.yaw}
export const spawn=walk(start,start.yaw,-1.7,5.25)
export function project(x,z,a,b,c,d){
 const u=c-a,v=d-b,k=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 const dx=a+k*u-x,dz=b+k*v-z
 return {x:x+dx,z:z+dz,d:Math.sqrt(dx*dx+dz*dz),yaw:Math.atan2(u,v),k}
}
export function line(points){
 let length=0
 const segments=[]
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],len=Math.hypot(c-a,d-b)
  if(!len)continue
  segments.push({a,b,c,d,at:length,len,yaw:Math.atan2(c-a,d-b)})
  length+=len
 }
 function sample(s){
  const seg=segments.find(t=>t.at+t.len>=s)||segments.at(-1),k=clamp((s-seg.at)/seg.len,0,1)
  return {x:seg.a+(seg.c-seg.a)*k,z:seg.b+(seg.d-seg.b)*k,yaw:seg.yaw}
 }
 function closest(x,z){
  let best={d:Infinity}
  for(const t of segments){
   const p=project(x,z,t.a,t.b,t.c,t.d)
   if(p.d<best.d)best={...p,s:t.at+p.k*t.len}
  }
  return best
 }
 return {segments,length,sample,closest}
}
export function grid(size){
 const cells=new Map(),empty=[]
 const cell=x=>Math.floor(x/size)
 return {
  add(x,z,u,v,pad,what){
   for(let i=cell(Math.min(x,u)-pad);i<=cell(Math.max(x,u)+pad);i++)
    for(let j=cell(Math.min(z,v)-pad);j<=cell(Math.max(z,v)+pad);j++){
     const id=i*10000+j
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(what)
    }
  },
  at:(x,z)=>cells.get(cell(x)*10000+cell(z))||empty
 }
}
// Keep each crossing on its own carriageway. A separate light can share
// hardware with a signalized crossing, but never changes the crossing tag.
function intersections(street,data){
 const points=[]
 const phase=r=>Math.abs(Math.sin(r.yaw))>.7?1:0
 for(const [x,z,signal,markings,onRoad] of data.crossings||[]){
  if(onRoad===false)continue
  const r=street(x,z)
  if(r.d!==0||!(r.k===0||r.k===1))continue
  points.push({...r,signal:!!signal,cross:true,markings,phase:phase(r)})
 }
 for(const [x,z] of data.signals||[]){
  const r=street(x,z)
  if(!Number.isFinite(r.d)||r.d>r.w/2+1.5)continue
  const shared=points.some(p=>p.signal&&dist(p,r)<4.4&&Math.abs(Math.cos(r.yaw-p.yaw))>.8&&
   Math.abs((p.x-r.x)*Math.cos(r.yaw)-(p.z-r.z)*Math.sin(r.yaw))<1)
  if(!shared)points.push({...r,signal:true,cross:false,phase:phase(r)})
 }
 return points
}
// 0 red, 1 amber, 2 green. Both the renderer and traffic use game time.
export function signalAt(seconds,phase){
 const t=(seconds+phase*12)%24
 return t<9?2:t<11?1:0
}

export function world(data){
 const damage=new Damage(data.fronts)
 const walls=grid(40),streets=grid(45),track=line(data.track),nodes=new Map(),edges=[]
 const [x0,z0,x1,z1]=data.bounds
 // Collision geometry shares the same world coordinates as the rendered meshes.
 const barriers=grid(15),tracks=grid(18),fronts=grid(30)
 for(const s of [...(data.shops||[]),...(data.businesses||[])]){
  if(s.indoor)continue
  const [x,z]=s.pinOnly?[s.x,s.z]:s.door
  fronts.add(x,z,s.x,s.z,6,{x,z,u:s.x,v:s.z})
 }
 function nearShop(x,z,pad){
  return fronts.at(x,z).some(s=>project(x,z,s.x,s.z,s.u,s.v).d<pad)
 }
 function addBarrier(a,b,c,d,radius,kind,surface){
  const segment={a,b,c,d,radius,kind,surface}
  barriers.add(a,b,c,d,radius+4,segment)
  if(surface==='post')damage.posts.push(segment)
  return segment
 }
 function obstacle(x,z,radius,skipLow=false,ignore=null){
  let nearest=data.park?.planting?.hit(x,z,radius,ignore)||null
  for(const segment of barriers.at(x,z)){
   if(segment.broken||ignore?.(segment))continue
   const {a,b,c,d,kind}=segment,r=radius+segment.radius
   if(skipLow&&kind==='metal'&&!segment.tall||x<Math.min(a,c)-r||x>Math.max(a,c)+r||z<Math.min(b,d)-r||z>Math.max(b,d)+r)continue
   const pt=project(x,z,a,b,c,d),depth=r-pt.d
   if(depth>0&&(!nearest||depth>nearest.depth))nearest={...pt,depth,kind,segment}
  }
  return nearest
 }
 for(const path of data.rails||[])for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i]
  tracks.add(a,b,c,d,3,{a,b,c,d})
 }
 function railContact(x,z){
  for(const {a,b,c,d} of tracks.at(x,z)){
   const p=project(x,z,a,b,c,d)
   if(Math.abs(p.d-.653)<.17)return p
  }
  return null
 }
 const inside=(p,pad=0)=>p.x>x0+pad&&p.z>z0+pad&&p.x<x1-pad&&p.z<z1-pad||!!data.park?.contains(p.x,p.z)
 for(const bank of data.park?.banks||[]){
  for(let i=2;i<bank.length;i+=2)addBarrier(bank[i-2],bank[i-1],bank[i],bank[i+1],.13,'bank')
 }
 for(const [id,block] of data.blocks.entries()){
  if(data.canopies?.has(id)||data.facts?.[id]?.underground)continue
  if(data.facts?.[id]?.look?.number==='96'){
   for(const u of arcade96.columns)for(const v of arcade96.depths){
    const [x,z]=arcade96.point(u,v)
    addBarrier(x,z,x,z,.27,'wall','facade')
   }
  }
  const xs=[],zs=[]
  for(let i=3;i<block.length;i+=2){xs.push(block[i]);zs.push(block[i+1])}
  for(let i=3,j=block.length-2;i<block.length;j=i,i+=2){
   addBarrier(block[j],block[j+1],block[i],block[i+1],0,'wall','facade')
  }
  walls.add(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),4,block)
 }
 const blocks=(x,z,r=0,h=0)=>{
  for(const p of walls.at(x,z)){
   if(p[1]*3.05<h)continue
   let inPoly=false
   for(let i=3,j=p.length-2;i<p.length;j=i,i+=2){
    const a=p[i],b=p[i+1],c=p[j],d=p[j+1]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inPoly=!inPoly
    if(r&&x>Math.min(a,c)-r&&x<Math.max(a,c)+r&&z>Math.min(b,d)-r&&z<Math.max(b,d)+r&&project(x,z,a,b,c,d).d<r)return true
   }
   if(inPoly)return true
  }
  return false
 }
 function node(x,z){
  const id=x+','+z
  if(!nodes.has(id))nodes.set(id,{x,z,next:[],out:[]})
  return nodes.get(id)
 }
 for(const [index,[w,one,id,...pts]] of data.roads.entries()){
  if(w<4)continue
  const layout=data.metroLanes?.get(data.roads[index])
  const offset=layout?.offset
  const mapped=data.roadInfo?.get(data.roads[index])
  const laneWidth=mapped?.lanes?w/mapped.lanes:0
  for(let i=2;i<pts.length;i+=2){
   const a=pts[i-2],b=pts[i-1],c=pts[i],d=pts[i+1],len=Math.hypot(c-a,d-b)
   if(len<.1)continue
   const e={a,b,c,d,len,w,one,name:data.streets[id],en:data.names?.[id],limit:data.limits?.[index],yaw:Math.atan2(c-a,d-b)}
   streets.add(a,b,c,d,30,e)
   const n=Math.ceil(len/24)
   let from=node(a,b)
   for(let j=1;j<=n;j++){
    const to=node(a+(c-a)*j/n,b+(d-b)*j/n)
    from.next.push(to);to.next.push(from)
    if(w>=6){
     const forward={from,to,w,one,yaw:e.yaw,len:len/n}
     if(layout?.sections.has(i))forward.hasBays=true
     if(offset!=null)forward.laneOffset=offset
     else if(one&&mapped?.lanes===1)forward.laneOffset=0
     else if(one&&mapped?.lanes>=3)forward.laneOffset=w/2-laneWidth*.5
     else if(mapped?.back)forward.laneOffset=(mapped.back+.5)*laneWidth-w/2
     from.out.push(forward);edges.push(forward)
     if(!one){
      const back={from:to,to:from,w,one,yaw:e.yaw+Math.PI,len:len/n}
      if(forward.hasBays)back.hasBays=true
      if(mapped?.back)back.laneOffset=w/2-(mapped.back-.5)*laneWidth
      to.out.push(back);edges.push(back)
     }
    }
    from=to
   }
  }
 }
 // The nearest centreline is often a narrow access road alongside a
 // much wider boulevard. Check the edges of every overlapping carriageway.
 function clearKerb(x,z,radius){
  for(const e of streets.at(x,z)){
   if(project(x,z,e.a,e.b,e.c,e.d).d<e.w*.5+radius+.24)return false
  }
  for(const e of tracks.at(x,z)){
   if(project(x,z,e.a,e.b,e.c,e.d).d<1.38+radius)return false
  }
  return true
 }
 function street(x,z,named=false){
  let nearest={d:Infinity,w:0,name:''}
  for(const e of streets.at(x,z)){
   if(named&&!e.name)continue
   const p=project(x,z,e.a,e.b,e.c,e.d)
   if(p.d<nearest.d)nearest={...e,...p}
  }
  return nearest
 }
 // A shortest-path tree per destination lets the player deviate freely without rerunning a search each frame.
 // Isolated parking aisles and clipped service roads must not strand the route.
 const network=[],seen=new Set()
 for(const start of nodes.values()){
  if(seen.has(start)||!inside(start,1))continue
  const queue=[start]
  seen.add(start)
  for(const n of queue)for(const p of n.next){
   if(!seen.has(p)&&inside(p,1)){queue.push(p);seen.add(p)}
  }
  if(queue.length>network.length){network.length=0;network.push(...queue)}
 }
 // Join the walking graph only for park trips. No car route or AI driver
 // can use the pedestrian links as a shortcut through the trees.
 const access=grid(40),links=new Map()
 for(const p of network)access.add(p.x,p.z,p.x,p.z,24,p)
 const onNetwork=(p,r)=>access.at(p.x,p.z).some(v=>(v.x-p.x)**2+(v.z-p.z)**2<=r*r)
 for(const p of data.park?.nodes||[]){
  if(!inside(p))continue
  let best,limit=22
  for(const n of access.at(p.x,p.z)){
   const d=dist(p,n)
   if(d>=limit)continue
   const x=(p.x+n.x)/2,z=(p.z+n.z)/2
   if(blocks(x,z,.4)||data.park.wet(x,z))continue
   best=n;limit=d
  }
  if(best){
   links.set(p,[best])
   if(!links.has(best))links.set(best,[])
   links.get(best).push(p)
  }
 }
 function routes(goal,from){
  const inPark=data.park?.contains(goal.x,goal.z)
  const walking=inPark||from&&data.park?.contains(from.x,from.z)
  const root=(inPark?data.park.nodes:network).reduce((best,p)=>dist(p,goal)<dist(best,goal)?p:best)
  const costs=new Map([[root,0]]),next=new Map(),q=[root]
  for(let i=0;i<q.length;i++){
   const p=q[i]
   const adjacent=walking&&links.has(p)?p.next.concat(links.get(p)):p.next
   for(const v of adjacent){
    if(!inside(v,1))continue
    const cost=costs.get(p)+dist(p,v)
    if(cost+.01>=(costs.get(v)??Infinity))continue
    costs.set(v,cost);next.set(v,p);q.push(v)
   }
  }
  return player=>{
   let n,score=Infinity
   for(const [v,cost] of costs){
    const s=dist(v,player)+(walking?.016:.08)*cost
    if(s<score){n=v;score=s}
   }
   const path=[{x:player.x,z:player.z}]
   if(n&&dist(n,player)<140&&dist(player,goal)>(walking?5:25))for(;n;n=next.get(n))path.push(n)
   path.push(goal)
   return path
  }
 }
 // The two directions can be over 100 m apart even with identical names.
 // Keep the rail position for the moving tram and a separate waiting point.
 const stops=data.stops.map(([name,x,z,source])=>{
  const p=track.closest(x,z)
  const opposite=p.d>1.5
  const side=opposite?p.d+2.55:-3.3
  const platform=walk(p,p.yaw,0,side)
  const sign=walk(platform,p.yaw,opposite?0:5)
  return {...p,name,source,platform,sign,opposite}
 }).sort((a,b)=>a.s-b.s)
 function clear(p,min=1){
  if(!blocks(p.x,p.z,min)&&!obstacle(p.x,p.z,min)&&inside(p,8))return p
  for(let r=1;r<70;r+=1.2)for(let y=0;y<6.28;y+=.4){
   const t=walk(p,y,r)
   if(!blocks(t.x,t.z,min)&&!obstacle(t.x,t.z,min)&&inside(t,8))return t
  }
  return p
 }
 const junctions=intersections(street,data)
 const lights=grid(36)
 for(const j of junctions)if(j.signal)lights.add(j.x,j.z,j.x,j.z,20,j)
 function redAhead(car,time){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw)
  const ahead=4.4+car.speed*car.speed/28
  return lights.at(car.x,car.z).some(j=>{
   const finishing=j.waitForWalker>time&&j.waitForWalker<=time+.41
   if((!finishing&&signalAt(time,j.phase)===2)||Math.abs(Math.cos(j.yaw-car.yaw))<.8)return false
   const x=j.x-car.x,z=j.z-car.z,forward=x*s+z*c
   return forward>2.7&&forward<ahead&&Math.abs(x*c-z*s)<j.w/2+.5
  })
 }
 return {data,damage,blocks,nearShop,addBarrier,obstacle,railContact,street,clearKerb,edges,track,stops,inside,routes,onNetwork,clear,junctions,redAhead}
}
