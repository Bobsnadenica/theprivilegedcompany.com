import {connectWalkways,connectStation,junction} from './concourse.js?v=links51'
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
// Keep fictional game links outside the public mobility layer and OSM IDs.
const modelPair=['slivnitsa-1','slivnitsa-2',1]
const connections=[...pairs,modelPair]
const node=p=>p?.model||Number(p?.url?.split('/').pop())
export function gameStairs(entries){
 const [a,b]=[2083597719,2083589135].map(id=>entries.find(e=>node(e[3])===id))
 if(!a||!b||entries.filter(e=>e[3]?.station==='Сливница').length!==6)return entries
 const yaw=Math.atan2(b[0]-a[0],b[1]-a[1])-Math.PI/2
 // Reverse the facing pair, 27 m along each pavement. Reserve both sites
 // from parking without reporting them as surveyed transit entrances.
 return entries.concat([a,b].map(([x,z,ref,s],i)=>{
  const p=walk({x,z},yaw,-27)
  return [p.x,p.z,ref,{model:modelPair[i],station:s.station,info:s.info,ref}]
 }))
}
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function stairAxes(entries){
 const map=new Map(entries.map(([x,z,,source])=>[node(source),{x,z}]))
 const directions=new Map()
 for(const [a,b,side] of connections){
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
 // The transverse corridor is straight, with two quarter-circle bends.
 // Both stairs are perpendicular to the same pavement-to-pavement axis.
 const span=dist(start,end),radius=Math.min(5.6,span*.24)
 const across=bearing(start,end),delta=turn(a.yaw,across)
 const path=[]
 const add=(point,yaw)=>{
  const prior=path.at(-1)
  path.push({...point,yaw,s:prior?prior.s+dist(point,prior):lead})
 }
 for(const reverse of [false,true])for(let i=0;i<=36;i++){
  const t=(reverse?36-i:i)*Math.PI/72
  const p=walk(reverse?end:start,across,(reverse?-1:1)*radius*(1-Math.cos(t)))
  add(walk(p,a.yaw,radius*Math.sin(t)),a.yaw+delta*(reverse?2-2*t/Math.PI:2*t/Math.PI))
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
 // Both the counters and the interaction zones follow the tile grid.
 const panels=Math.ceil((length-12)/.51),width=(length-12)/panels
 const seed=Number(a.ref||0)+(a.station?.name.length||0)
 const stalls=[[-1,-12],[1,-6],[-1,6],[1,12]].map(([side,offset],i)=>{
  const start=Math.round(panels/2+offset/width-3.5)
  return {start,side,center:6+(start+3.5)*width,width:7*width,index:(seed+i)%4}
 })
 return {a,b,length,sample,stalls,panels}
}

export function linkPassages(line){
 const routes=[]
 for(const station of line){
  const byId=new Map(station.doors.map(d=>[node(d.source),d]))
  for(const [from,to] of connections){
   const a=byId.get(from),b=byId.get(to)
   if(!Number.isFinite(a?.yaw)||!Number.isFinite(b?.yaw))continue
   const route=crossing(a,b)
   a.passage=b.passage=route
   routes.push(route)
  }
  for(const end of station.ends)connectWalkways(end,routes)
  connectStation(station)
 }
 return routes
}

export function nearStall(trip){
 return trip.path.stalls.find(w=>w.side*trip.side>=-.14&&Math.abs(trip.s-w.center)<w.width*.43)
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
 let along=Math.cos(angle-prev.yaw)*distance
 const side=-Math.sin(angle-prev.yaw)*distance
 // At a turn, slide along the wall into the opening if the player is
 // pressing across the corridor just short of (or just past) the junction.
 // A straight walk across the boulevard must never turn into the station.
 if(!path.inner&&Math.abs(side)>Math.abs(along)*2&&trip.side*Math.sign(side)>.65){
  let offset=side>0||path.outward?path.length/2-trip.s:Infinity
  for(const gate of path.branches||[]){
   if(gate.side*side>0&&Math.abs(gate.at-trip.s)<Math.abs(offset))offset=gate.at-trip.s
  }
  if(Math.abs(offset)<2.35){
   along=clamp(offset,-distance*.9,distance*.9)
  }
 }
 trip.s+=along
 trip.side+=side
 if(Math.abs(along)>.0005)trip.forward=along>0
 const point=path.sample(trip.s)
 const delta=turn(prev.yaw,point.yaw)
 junction(trip,along,side)
 trip.side=clamp(trip.side,-1.035,1.035)
 const next=trip.path.sample(trip.s,trip.side)
 person.x=next.x;person.z=next.z
 person.yaw+=delta
 const exit=path.inner?null:trip.s<0?path.a:trip.s>trip.path.length?path.b:null
 return {delta,exit}
}

// The two stairs at the ends of the island open back into the very
// same junctions that lead down from the street.
export function fromPlatform(end,offset=0){
 const path=end.paths[0],trip=beginPassage(path.a,path.length/2+clamp(offset,-.95,.95),.94)
 const p=path.sample(trip.s,trip.side)
 return {trip,x:p.x,z:p.z,yaw:p.yaw+Math.PI/2}
}

export function passageGuide(trip,look){
 const {path,s,forward}=trip
 const arrow=direction=>{
  const angle=direction-look
  return Math.abs(Math.sin(angle))>.707?Math.sin(angle)>0?'←':'→':Math.cos(angle)>0?'↑':'↓'
 }
 if(path.inner){
  const next=forward?path.outer:path.inner,distance=forward?path.length-s:s
  return {task:'До разклона · '+Math.ceil(distance)+' м',
   hint:path.through?next.end.toward+' · '+next.label:next.label+(forward?'':' · М · Каси'),street:next.a.station.name,station:next.a.station}
 }
 const door=forward?path.b:path.a
 let task=door.label+' · '+Math.ceil(forward?path.length-s:s)+' м'
 const delta=s-path.length/2,yaw=path.sample(path.length/2).yaw
 let hint='Напред до отсрещния тротоар'
 // The stairs turn before the junction. Preview the turn relative to
 // the current corridor so a right turn isn't shown as straight ahead.
 if(forward?delta<0:delta>0)hint='М · Каси '+arrow(path.sample(s).yaw-Math.PI/2)+' след '+Math.ceil(Math.abs(delta))+' м'
 if(Math.abs(delta)<5){
  const signs=[]
  if(path.outward)signs.push(arrow(yaw+Math.PI/2)+' '+path.outward.outer.label)
  if(Math.abs(delta)<1.9&&Math.abs(Math.sin(yaw-look))>.7){
   const left=Math.sin(look-yaw)>0?path.a:path.b
   const right=left===path.a?path.b:path.a
   task='← №'+left.ref+'   ·   №'+right.ref+' →'
  }
  signs.push(arrow(yaw-Math.PI/2)+' М · Каси')
  hint=signs.join('   ·   ')
 }
 const nearby=path.branches?.filter(gate=>Math.abs(gate.at-s)<3.15)
 if(nearby?.length)hint=nearby.map(g=>arrow(yaw-g.side*Math.PI/2)+' '+(g.link.through?g.next.end.toward:g.next.label)).join('   ·   ')
 return {task,hint,street:door.street,station:door.station}
}
