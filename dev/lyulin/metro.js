import {dist,walk,turn,clamp} from './world.js'

// The points and numbers are the atlas entrances. The hall is deliberately
// compressed for play, and its layout is not a survey of Sofia's tunnels.
export const bay=7
export function metroLine(city){
 const line=city.data.metro.map(([x,z,name])=>({x,z,name,doors:[]})).sort((a,b)=>a.z-b.z)
 for(const [x,z,ref,source] of city.data.entrances){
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
  s.end=bay*s.doors.length/2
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
 hall.ride={to,elapsed:0,duration:reduced?.35:3.8,dir:Math.sign(hall.station.z-to.z)}
 hall.speed=0
 return true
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
 // Only the openings in the tiled wall lead to the stairs.
 const valid=(x,z)=>x>=-4.43||Math.abs(closestDoor({...hall,z}).at-z)<1.23
 const z=clamp(q.z,-end,end),x=clamp(q.x,-7.35,3.8)
 const oldX=hall.x,oldZ=hall.z
 if(valid(hall.x,z))hall.z=z
 if(valid(x,hall.z))hall.x=x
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
  const near=closestDoor(hall)
  for(const d of hall.station.doors){
   const b=append('button','','metro-option',list)
   const context=d===hall.origin?'Откъдето влезе':d===near?'До теб':null
   append('b',d.label,'',b)
   append('span',[d.street,context].filter(Boolean).join(' · '),'',b)
   b.onclick=()=>leave(d)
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
 append('p','Входовете следват картата на OpenStreetMap. Подлезите, пероните и пътуването са игрова възстановка.')
}
