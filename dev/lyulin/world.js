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
function grid(size){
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
// Project only mapped zebra crossings and signal nodes onto the carriageway.
// Two separately mapped carriageways keep their own crossing width.
function intersections(street,data){
 const points=[]
 const add=(x,z,signal,cross)=>{
  const r=street(x,z)
  if(!Number.isFinite(r.d)||r.d>r.w/2+1.5)return
  const p=points.find(p=>dist(p,r)<4.4)
  if(p){p.signal||=signal;return}
  points.push({...r,signal,cross,phase:Math.abs(Math.sin(r.yaw))>.7?1:0})
 }
 for(const [x,z,signal] of data.crossings||[])add(x,z,!!signal,true)
 for(const [x,z] of data.signals||[])add(x,z,true,false)
 return points
}
// 0 red, 1 amber, 2 green. Both the renderer and traffic use game time.
export function signalAt(seconds,phase){
 const t=(seconds+phase*12)%24
 return t<9?2:t<11?1:0
}

export function world(data){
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
 function addBarrier(a,b,c,d,radius,kind){
  barriers.add(a,b,c,d,radius+4,{a,b,c,d,radius,kind})
 }
 function obstacle(x,z,radius,skipLow=false){
  let nearest=null
  for(const segment of barriers.at(x,z)){
   const {a,b,c,d,kind}=segment,r=radius+segment.radius
   if(skipLow&&kind==='metal'||x<Math.min(a,c)-r||x>Math.max(a,c)+r||z<Math.min(b,d)-r||z>Math.max(b,d)+r)continue
   const pt=project(x,z,a,b,c,d),depth=r-pt.d
   if(depth>0&&(!nearest||depth>nearest.depth))nearest={...pt,depth,kind}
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
 const inside=(p,pad=0)=>p.x>x0+pad&&p.z>z0+pad&&p.x<x1-pad&&p.z<z1-pad
 for(const [id,block] of data.blocks.entries()){
  if(data.canopies?.has(id))continue
  const xs=[],zs=[]
  for(let i=3;i<block.length;i+=2){xs.push(block[i]);zs.push(block[i+1])}
  for(let i=3,j=block.length-2;i<block.length;j=i,i+=2){
   addBarrier(block[j],block[j+1],block[i],block[i+1],0,'wall')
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
     from.out.push(forward);edges.push(forward)
     if(!one){const back={from:to,to:from,w,one,yaw:e.yaw+Math.PI,len:len/n};to.out.push(back);edges.push(back)}
    }
    from=to
   }
  }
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
 function routes(goal){
  const root=network.reduce((best,p)=>dist(p,goal)<dist(best,goal)?p:best)
  const costs=new Map([[root,0]]),next=new Map(),q=[root]
  for(let i=0;i<q.length;i++){
   const p=q[i]
   for(const v of p.next){
    if(!inside(v,1))continue
    const cost=costs.get(p)+dist(p,v)
    if(cost+.01>=(costs.get(v)??Infinity))continue
    costs.set(v,cost);next.set(v,p);q.push(v)
   }
  }
  return player=>{
   let n,score=Infinity
   for(const [v,cost] of costs){
    const s=dist(v,player)+.08*cost
    if(s<score){n=v;score=s}
   }
   const path=[{x:player.x,z:player.z}]
   if(n&&dist(n,player)<140&&dist(player,goal)>25)for(;n;n=next.get(n))path.push(n)
   path.push(goal)
   return path
  }
 }
 const stops=[...data.stops.reduce((m,[name,x,z])=>{
  const p=track.closest(x,z)
  if(!m.has(name)||p.d<m.get(name).d)m.set(name,{...p,name})
  return m
 },new Map()).values()].sort((a,b)=>a.s-b.s)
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
   if(signalAt(time,j.phase)===2||Math.abs(Math.cos(j.yaw-car.yaw))<.8)return false
   const x=j.x-car.x,z=j.z-car.z,forward=x*s+z*c
   return forward>2.7&&forward<ahead&&Math.abs(x*c-z*s)<j.w/2+.5
  })
 }
 return {data,blocks,nearShop,addBarrier,obstacle,railContact,street,edges,track,stops,inside,routes,clear,junctions,redAhead}
}
export function missions(city){
 // Drop zones are fictional meeting points on public streets, not private addresses.
 const stops=[
  [-478,549,'Vitosha stop','Спирка „Витоша“','Warm bread','Топъл хляб'],
  [-690,842,'Dr. Petar Dertliev Blvd','Бул. „Д-р Петър Дертлиев“','A new tire','Нова гума'],
  [-1224,569,'Lyulin 5','Люлин 5','Toolbox','Инструменти'],
  [-379,34,'District hall','Районната община','Letters','Писма'],
  [265,-39,'Lyulin metro','Метростанция „Люлин“','A lost backpack','Забравена раница'],
  [939,495,'Louis Pasteur Blvd','Бул. „Луи Пастьор“','Flowers','Цветя'],
  [1173,632,'Zapaden Park','Западен парк','The last parcel','Последната пратка']
 ]
 return stops.map(([x,z,...title])=>{
  const r=city.street(x,z,true),p=city.clear(Number.isFinite(r.d)?{x:r.x,z:r.z}:{x,z},2)
  return {...p,title}
 })
}
