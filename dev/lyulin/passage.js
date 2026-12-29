import {clamp,dist,turn,walk} from './world.js'

// Pairs of mapped OSM nodes on opposite sides. The connections, street-level
// bearings and underground geometry are an interpretation for the game only.
// The third column chooses the pavement direction in which the stairs descend.
export const pairs=[
 [6270885719,474389484,1],[474388286,474389487,-1],
 [474390910,178105038,-1],[474390912,2292116144,1],
 [1976182856,1976182855,1],[290873250,290873253,-1],
 [290873252,290876112,-1],[772644480,355537080,-1],[3170811256,290873251,1],
 [2083597719,2083589135,-1],[10064113084,1069090673,-1],[1069090685,1069090666,1]
]
const node=p=>Number(p?.url?.split('/').pop())
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function stairAxes(entries){
 const map=new Map(entries.map(([x,z,,source])=>[node(source),{x,z}]))
 const directions=new Map()
 for(const [a,b,side] of pairs){
  if(!map.has(a)||!map.has(b))continue
  const yaw=bearing(map.get(a),map.get(b))+side*Math.PI/2
  directions.set(a,yaw);directions.set(b,yaw)
 }
 return source=>directions.get(node(source))
}

// Distances in metres along the walkable centreline, including both flights.
export const lip=.64,tread=.32,riser=.176,steps=26,flight=lip+tread*steps,depth=steps*riser
export const floorY=along=>-clamp((along-lip)/tread,0,steps)*riser
export function crossing(a,b){
 const lead=flight+1.25
 const start=walk(a,a.yaw,lead),end=walk(b,b.yaw,lead)
 const reach=Math.min(19,dist(start,end)*.41)
 const c=walk(start,a.yaw,reach),d=walk(end,b.yaw,reach)
 const path=[{...start,s:lead,yaw:a.yaw}]
 for(let i=1;i<=100;i++){
  const t=i/100,v=1-t,at=k=>v**3*start[k]+3*v*v*t*c[k]+3*v*t*t*d[k]+t**3*end[k]
  const tangent=k=>v*v*(c[k]-start[k])+2*v*t*(d[k]-c[k])+t*t*(end[k]-d[k])
  const p={x:at('x'),z:at('z'),yaw:Math.atan2(tangent('x'),tangent('z'))}
  p.s=path.at(-1).s+dist(p,path.at(-1))
  path.push(p)
 }
 const length=path.at(-1).s+lead
 function sample(s,side=0){
  let p,yaw
  if(s<lead){yaw=a.yaw;p=walk(a,yaw,s)}
  else if(length-s<=lead){yaw=b.yaw+Math.PI;p=walk(b,b.yaw,length-s)}
  else{
   let lo=0,hi=path.length-1
   while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(path[mid].s<s)lo=mid
    else hi=mid
   }
   const u=path[lo],v=path[hi],k=(s-u.s)/(v.s-u.s)
   yaw=u.yaw+turn(u.yaw,v.yaw)*k
   p={x:u.x+(v.x-u.x)*k,z:u.z+(v.z-u.z)*k}
  }
  return {...walk(p,yaw,0,side),yaw,y:floorY(Math.min(s,length-s))}
 }
 return {a,b,length,sample}
}

export function linkPassages(line){
 const routes=[]
 for(const station of line){
  const byId=new Map(station.doors.map(d=>[node(d.source),d]))
  for(const [from,to] of pairs){
   const a=byId.get(from),b=byId.get(to)
   if(!Number.isFinite(a?.yaw)||!Number.isFinite(b?.yaw))continue
   const route=crossing(a,b)
   a.passage=b.passage=route
   routes.push(route)
  }
 }
 return routes
}

export function stairEntry(routes,p,next){
 for(const path of routes){
  for(const door of [path.a,path.b]){
   if(Math.abs(p.x-door.x)>2||Math.abs(p.z-door.z)>2)continue
   const x=next.x-door.x,z=next.z-door.z,c=Math.cos(door.yaw),s=Math.sin(door.yaw)
   const along=x*s+z*c,across=z*s-x*c
   if(along<.14||along>lip||Math.abs(across)>1.09||along<=(p.x-door.x)*s+(p.z-door.z)*c)continue
   return beginPassage(door,along,across)
  }
 }
}

export function beginPassage(door,along,across=0){
 const path=door.passage,forward=path.a===door
 return {path,s:forward?along:path.length-along,side:forward?across:-across,origin:door,forward}
}

export function advancePassage(trip,person,angle,distance){
 const {path}=trip
 const prev=path.sample(trip.s)
 const along=Math.cos(angle-prev.yaw)*distance,side=-Math.sin(angle-prev.yaw)*distance
 trip.side=clamp(trip.side+side,-1.035,1.035)
 trip.s+=along
 // The open concourse is on the right when walking from A. Enter only
 // with a deliberate turn so a slightly off-centre stick stays on course.
 trip.platform=Math.abs(trip.s-path.length/2)<1.17&&trip.side>=1.03&&side>Math.abs(along)*.8
 if(Math.abs(along)>.0005)trip.forward=along>0
 const point=path.sample(trip.s,trip.side)
 const delta=turn(prev.yaw,point.yaw)
 person.x=point.x;person.z=point.z
 person.yaw+=delta
 const exit=trip.s<0?path.a:trip.s>path.length?path.b:null
 return {delta,exit}
}
