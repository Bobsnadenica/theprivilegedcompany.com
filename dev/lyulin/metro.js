import {dist,walk,turn,clamp} from './world.js'
import {arrange,arrow,sideName,backToTrain} from './concourse.js'

// Mapped doors and game-only stairs keep separate sources. The hall is
// compressed for play, and its layout is not a survey of Sofia's tunnels.
export const bay=10.5
export function metroLine(city){
 const line=city.data.metro.map(([x,z,name])=>({x,z,name,doors:[]})).sort((a,b)=>a.z-b.z)
 for(const [x,z,ref,source] of city.data.stairways||city.data.entrances){
  const point={x,z}
  const station=line.find(s=>s.name===source?.station)||line.reduce((a,b)=>dist(point,a)<dist(point,b)?a:b)
  const street=source?.info?.split(' · ')[0]||city.street(x,z,true).name
  const sign=city.metroViews?.find(p=>dist(p,point)<.1)
  station.doors.push({x,z,ref,source,station,street,yaw:sign?.yaw})
 }
 for(const s of line){
  s.doors.sort((a,b)=>a.ref-b.ref||a.x-b.x||a.z-b.z)
  s.doors.forEach((door,i)=>{
   const twins=s.doors.filter(d=>d.ref===door.ref)
   const suffix=twins.length<2?'':door===twins[0]?' · запад':' · изток'
   door.label='Изход №'+door.ref+suffix
   door.at=((s.doors.length-1)/2-i)*bay
  })
  s.ends=arrange(s)
  s.end=bay*s.doors.length/2
  // Leave the transverse paths from the stairs to the train completely clear.
  s.furniture=[]
  for(const [i,d] of s.doors.slice(1).entries()){
   const z=d.at+bay/2
   s.furniture.push({kind:'bench',x:.1,z,w:1.04,d:2.86})
   if(s.name==='Люлин'){
    for(const side of [-1,1])s.furniture.push({kind:'pillar',x:.1,z:z+side*2.48,w:.68,d:.72})
   }else if(i%2===0)s.furniture.push({kind:'board',x:.1,z:z-2.33,w:1.75,d:.18})
  }
 }
 return line.filter(s=>s.doors.length)
}

export function nearEntrance(line,p){
 let best,range=11
 for(const s of line)for(const d of s.doors){
  const meters=dist(d,p)
  if(meters<range){best=d;range=meters}
 }
 return best
}

// Favour the unobstructed approach in front of the canopy. Never put the
// walker in a traffic lane or across the street instead of at the chosen exit.
export function exitPoint(game,door){
 const {yaw=0}=door
 let best,score=Infinity
 for(const a of [0,.45,-.45,.95,-.95,1.58,-1.58,2.4,-2.4,Math.PI]){
  const q=walk(door,yaw+a,-8.25)
  const p=game.landing(q)
  if(!p||dist(p,door)>10.5||dist(p,door)<1.6)continue
  const cost=dist(p,q)+Math.abs(a)+(dist(door,p)<7?6:0)
  if(cost<score){best=p;score=cost}
  if(!score)break
 }
 return best
}

export function enterMetro(door){
 const station=door.station
 // Face the longer stretch of platform when entering from either end.
 const yaw=door.at>=0?Math.PI:0
 return {station,origin:door,x:-1.55,z:door.at,yaw,look:yaw,speed:0,ride:null}
}
export function closestDoor(hall){
 return hall.station.doors.reduce((a,b)=>Math.abs(a.at-hall.z)<Math.abs(b.at-hall.z)?a:b)
}
export function boardMetro(hall,to,reduced=false){
 if(!to||to===hall.station||hall.ride)return false
 if(hall.lobby)backToTrain(hall)
 hall.ride={to,elapsed:0,duration:reduced?.35:3.8,dir:Math.sign(hall.station.z-to.z)}
 hall.speed=0
 return true
}
export function atStairs(hall){
 return Math.abs(closestDoor(hall).at-hall.z)<1.24
}
export function blockedPlatform(station,x,z,pad=.32){
 if(x< -4.46){
  const gap=Math.min(...station.doors.map(d=>Math.abs(d.at-z)))
  if(gap>1.55-pad&&gap<1.78+pad)return true
 }
 return station.furniture.some(f=>Math.abs(f.x-x)<f.w/2+pad&&Math.abs(f.z-z)<f.d/2+pad)
}
export function moveMetro(hall,key,dt){
 if(hall.ride){
  const ride=hall.ride
  ride.elapsed+=dt
  if(ride.elapsed>=ride.duration){
   const station=ride.to
   Object.assign(hall,{origin:null,ride:null,station,x:1.75,z:station.doors[Math.floor(station.doors.length/2)].at,
    look:Math.PI+.35,yaw:Math.PI+.35})
   return true
  }
  return false
 }
 const move=Math.min(1,Math.hypot(key.go,key.steer))
 const direction=hall.look+Math.atan2(key.steer,key.go)
 if(move>.01)hall.yaw+=turn(hall.yaw,direction)*Math.min(1,dt*15)
 const q=walk(hall,direction,move*(key.run?5.8:2.6)*dt)
 const end=hall.station.end-.52
 const valid=(x,z)=>!blockedPlatform(hall.station,x,z)
 const z=clamp(q.z,-end,end),x=clamp(q.x,-7.35,3.8)
 const oldX=hall.x,oldZ=hall.z
 // Short substeps keep a sprint from passing through a narrow handrail.
 const steps=Math.max(1,Math.ceil(Math.hypot(x-oldX,z-oldZ)/.16))
 for(let i=1;i<=steps;i++){
  const u=oldX+(x-oldX)*i/steps,v=oldZ+(z-oldZ)*i/steps
  if(valid(hall.x,v))hall.z=v
  if(valid(u,hall.z))hall.x=u
 }
 hall.speed=Math.hypot(hall.x-oldX,hall.z-oldZ)/dt
 return false
}

// In the passage, the alternatives to walking are usable with a thumb or
// keyboard. Repeated exit numbers retain their OSM node and own landing.
export function stationMenu(root,hall,line,page,leave,ride,showMoney){
 const append=(tag,label,css,parent=root)=>{
  const el=document.createElement(tag)
  el.textContent=label;el.className=css||'';parent.append(el)
  return el
 }
 root.replaceChildren()
 const list=append('div','','metro-list')
 if(page==='exits'){
  const near=hall.lobby?.door||closestDoor(hall)
  for(const end of hall.station.ends){
   const current=near.route.end===end
   const card=append('section','','metro-end'+(current?' nearby':''),list)
   append('h3','Към „'+end.toward+'“'+(current?'  ·  До теб':''),'',card)
   const wings=append('div','','metro-wings',card)
   for(const wing of end.wings){
    const col=append('div','','',wings)
    append('strong',arrow(wing.side)+' '+(wing.side>0?'Ляв тротоар':'Десен тротоар'),'',col)
    for(const d of [...wing.primary,...wing.links]){
     const b=append('button','','metro-option',col)
     append('b',d.label,'',b)
     append('span',arrow(d.route.branch)+' '+sideName(d.route.branch)+' · '+d.street,'',b)
     if(d.source?.model){
      b.dataset.model=d.source.model
      append('small','Добавен за играта','',b)
     }else if(!d.route.branch)append('small','Допълнителна връзка','',b)
     if(d===hall.origin)append('small','Откъдето влезе','',b)
     b.onclick=()=>leave(d)
    }
   }
  }
 }else{
  for(const station of line){
   const here=station===hall.station
   const b=append(here?'div':'button','','metro-option'+(here?' current':''),list)
   append('b',station.name,'',b)
   append('span',here?'Тук си':'Пътувай дотук →','',b)
   if(!here)b.onclick=()=>ride(station)
  }
 }
 if(showMoney)append('button','€  Терени за разширението от „Люлин“','pill metro-evidence').onclick=showMoney
 append('p','Във всеки край на перона има по два основни изхода на тротоар. Картата следва OpenStreetMap. Двата добавени изхода на „Сливница“, магазините и подземните връзки са част от играта.')
}
