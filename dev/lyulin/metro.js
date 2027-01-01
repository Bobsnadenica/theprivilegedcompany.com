import {dist,walk,turn,clamp} from './world.js'
import {arrange} from './concourse.js?v=links51'

// Mapped doors and game-only stairs keep separate sources. The hall is
// compressed for play, and its layout is not a survey of Sofia's tunnels.
// Dimensions shared by geometry, movement and signs. z runs along the line.
// The two forecourts are above the tracks, beyond opposite ends of the island.
export const bay=10, axis=-2, run=10.4, rise=4.8, gate=15, booth=20, hallLength=24
export const beltSpeed=1.44
export const onIsland=h=>!h.ride&&Math.abs(h.z)<h.station.edge-.3
export function metroZone(h){
 const v=Math.abs(h.z)-h.station.edge
 return h.ride?'ride':v>gate?'tickets':v>=run?'barrier':v>0?Math.abs(h.x-axis)<1.17?'escalator':'stairs':'platform'
}
export function metroLine(city){
 const line=city.data.metro.map(([x,z,name])=>({x,z,name,doors:[]})).sort((a,b)=>a.z-b.z)
 for(const [x,z,ref,source] of city.data.stairways||city.data.entrances){
  const point={x,z}
  const station=line.find(s=>s.name===source?.station)||line.reduce((a,b)=>dist(point,a)<dist(point,b)?a:b)
  const street=source?.info?.split(' · ')[0]||city.street(x,z,true).name
  const sign=city.metroViews?.find(p=>dist(p,point)<.1)
  station.doors.push({x,z,ref,source,station,street,yaw:sign?.yaw})
 }
 for(const [index,s] of line.entries()){
  s.index=index
  s.line=line
  s.doors.sort((a,b)=>a.ref-b.ref||a.x-b.x||a.z-b.z)
  s.doors.forEach((door,i)=>{
   const twins=s.doors.filter(d=>d.ref===door.ref)
   const suffix=twins.length<2?'':door===twins[0]?' · запад':' · изток'
   door.label='Изход №'+door.ref+suffix
  })
  s.ends=arrange(s)
  s.edge=60
  s.end=s.edge+hallLength
  // The number of street exits does not determine train length or seat positions.
  s.bays=Array.from({length:12},(_,i)=>({at:(5.5-i)*bay,station:s}))
  s.furniture=[]
  for(let z=-50;z<=50;z+=10){
   if(s.name==='Люлин'){
    for(const side of [-1,1])s.furniture.push({kind:'pillar',x:axis+side*3.35,z,w:.68,d:.72})
   }
   if(z%20===0)s.furniture.push({kind:'bench',x:axis+1.57,z,w:1.04,d:3.34})
   else if(Math.abs(z)===30)s.furniture.push({kind:'board',x:axis+1.69,z,w:1.75,d:.18})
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

export function enterMetro(door,offset=0){
 const {station,end:{sign}}=door
 const yaw=sign>0?Math.PI:0
 return {station,x:axis-sign*clamp(offset,-.21,.21),z:sign*(station.end-.84),yaw,look:yaw,speed:0,
  ride:null,belt:0,ticket:'outside',gateTime:0}
}
export function platformEnd(hall){
 return hall.station.ends[hall.z>=0?0:1]
}
export function platformGuide(hall){
 const end=platformEnd(hall),h=Math.abs(hall.z)-hall.station.edge,u=Math.abs(hall.x-axis)
 if(h>0){
  if(h<run)return (u<1.17?'Ескалатор':'Стълби')+(hall.belt>0||!hall.belt&&hall.ticket==='inside'?' ↑ Изходи '+end.label:' ↓ Перон')
  if(hall.ticket==='outside')return 'Каса · вземи билет, като минеш покрай нея'
  if(hall.ticket==='issued')return 'Билет ✓ · продължи през турникета'
  if(hall.ticket==='out')return 'Към подлеза · № '+end.label
  return hall.gateTime>0?'Валидиран билет ✓ · надолу към влаковете':'↑ Изходи · № '+end.label
 }
 if(Math.abs(Math.cos(hall.look))<.6){
  const [a,b]=hall.station.ends
  return Math.sin(hall.look)>0?'← '+b.toward+'   ·   '+a.toward+' →':'← '+a.toward+'   ·   '+b.toward+' →'
 }
 const face=hall.station.ends[Math.cos(hall.look)>=0?0:1]
 return '↑ '+face.toward+' · изходи '+face.label+' · '+Math.ceil(hall.station.edge-hall.z*face.sign)+' м'
}
export function closestDoor(hall){
 return hall.station.bays.reduce((a,b)=>Math.abs(a.at-hall.z)<Math.abs(b.at-hall.z)?a:b)
}
// Station time is compressed. One clock drives the doors, the view out of
// the train, the platform the passenger stands on and the rider display.
const boardTime=1.92,runTime=4.4,dwellTime=1.94,exitTime=3.12
function route(from,to){
 if(!to||!from.line?.includes(to)||from===to)return []
 const step=Math.sign(to.index-from.index),stops=[]
 for(let i=from.index;i!==to.index;i+=step)stops.push(from.line[i+step])
 return stops
}
export function boardMetro(hall,to,reduced=false){
 if(!onIsland(hall)||hall.ticket!=='inside')return false
 const stops=route(hall.station,to)
 if(!stops.length)return false
 const duration=boardTime+runTime*stops.length+dwellTime*(stops.length-1)+exitTime
 hall.ride={from:hall.station,to,stops,elapsed:0,duration:reduced?.35:duration,
  reduced,dir:Math.sign(hall.station.index-to.index),door:closestDoor(hall).at}
 hall.speed=0
 return true
}
export function trainFrame(ride){
 const {from,to,stops,elapsed,dir,door,duration,reduced}=ride
 const count=stops.length
 if(reduced)return {stage:'travel',station:from,next:to,index:count,open:1,z:0,dim:0}
 const f=(t,d)=>clamp(t/d,0,1)
 const smooth=t=>t*t*(3-2*t)
 if(elapsed<boardTime)return {stage:'board',station:from,next:stops[0],index:1,
  walk:f(elapsed,1.26),open:1-smooth(f(elapsed-1.36,.53)),z:0,dim:0}
 if(elapsed>=duration-exitTime){
  const t=elapsed-(duration-exitTime)
  return {stage:'exit',station:to,next:to,index:count,
   walk:f(t-.53,exitTime-.53),open:smooth(f(t,.5)),z:0,dim:0}
 }
 const t=elapsed-boardTime,i=Math.min(count-1,Math.floor(t/(runTime+dwellTime)))
 const leg=t-i*(runTime+dwellTime),next=stops[i]
 if(leg>=runTime){
  const pause=leg-runTime
  return {stage:'stop',station:next,next,index:i+1,z:0,
   open:smooth(f(Math.min(pause,dwellTime-pause),.49)),dim:0}
 }
 // Switch the surrounding station in the dark stretch between the two
 // tunnel mouths. The camera, rider and chosen train door stay together.
 const fraction=leg/runTime,leaving=fraction<.5
 const station=leaving?(stops[i-1]||from):next
 const distance=(station.edge+34)*(leaving?dir:-dir)-door
 const z=distance*(2*Math.min(fraction,1-fraction))**2
 return {stage:'travel',station,next,index:i+1,z,open:0,dim:smooth(f(.084-Math.abs(fraction-.5),.084))}
}
export function stairRise(station,z){
 return clamp((Math.abs(z)-station.edge)/run,0,1)*rise
}
export function blockedPlatform(station,x,z,pad=.32){
 const v=Math.abs(z)-station.edge,u=Math.abs(x-axis)
 if(v>hallLength-2.5&&u>1.55-pad)return true
 if(v>run){
  if(u>5.52-pad)return true
  if(v>booth-1.6-pad&&u>2.32-pad)return true
  // Five usable lanes between six physical readers. No walk around the ends.
  if(Math.abs(v-gate)<.83+pad&&(u>3.75||Math.abs(u%1.5-.75)<.15+pad))return true
 }
 if(v>-.08&&v<run+.18&&(u>4.18-pad||Math.abs(u-1.39)<.13+pad))return true
 return station.furniture.some(f=>Math.abs(f.x-x)<f.w/2+pad&&Math.abs(f.z-z)<f.d/2+pad)
}
export function moveMetro(hall,key,dt){
 if(hall.ride){
  const ride=hall.ride
  ride.elapsed+=dt
  if(ride.elapsed>=ride.duration){
   const station=ride.to
   Object.assign(hall,{ride:null,station,x:axis,z:ride.reduced?0:ride.door,track:-ride.dir,
    look:0,yaw:0,ticket:'inside',belt:0,gateTime:0})
   return true
  }
  return false
 }
 hall.gateTime=Math.max(0,hall.gateTime-dt)
 const move=Math.min(1,Math.hypot(key.go,key.steer))
 const direction=hall.look+Math.atan2(key.steer,key.go)
 if(move>.01)hall.yaw+=turn(hall.yaw,direction)*Math.min(1,dt*15)
 const speed=move*(key.run?5.8:2.86)
 const steps=Math.max(1,Math.ceil(dt*(speed+beltSpeed)/.1)),sub=dt/steps
 const oldX=hall.x,oldZ=hall.z,{station}=hall
 for(let i=0;i<steps;i++){
  const q=walk(hall,direction,speed*sub)
  const v=Math.abs(hall.z)-station.edge
  if(v>0&&v<run&&Math.abs(hall.x-axis)<1.17){
   hall.belt||=v<run/2?1:-1
   q.z+=Math.sign(hall.z)*hall.belt*beltSpeed*sub
  }else hall.belt=0
  const z=clamp(q.z,.52-station.end,station.end-.52),x=clamp(q.x,-7.76,3.8)
  if(!blockedPlatform(station,hall.x,z))hall.z=z
  if(!blockedPlatform(station,x,hall.z))hall.x=x
  const after=Math.abs(hall.z)-station.edge
  if(v>booth-.7&&after<=booth-.7&&hall.ticket!=='inside')hall.ticket='issued'
  if((v>gate&&after<=gate)||(v<=gate&&after>gate)){
   hall.ticket=after<=gate?'inside':'out'
   hall.gateTime=1.6
  }
 }
 hall.speed=dt>0&&(!hall.belt||move>.01)?Math.hypot(hall.x-oldX,hall.z-oldZ)/dt:0
 return false
}
export function stationMenu(root,hall,line,ride,showMoney,bg=true){
 const append=(tag,label,css,parent=root)=>{
  const el=document.createElement(tag)
  el.textContent=label;el.className=css||'';parent.append(el)
  return el
 }
 root.replaceChildren()
 const header=append('div','','metro-route')
 append('b','M1','',header)
 append('b','M4','',header)
 append('span',bg?'Избери къде да слезеш':'Choose your stop','',header)
 const list=append('div','','metro-list')
 for(const station of line){
  const here=station===hall.station
  const b=append(here?'div':'button','','metro-option'+(here?' current':''),list)
  append('b',station.name,'',b)
  const count=route(hall.station,station).length
  const unit=bg?(count===1?'спирка':'спирки'):(count===1?'stop':'stops')
  append('span',here?'Тук си':count+' '+unit+' →','',b)
  if(!here)b.onclick=()=>ride(station)
 }
 if(showMoney)append('button','€  Терени за разширението от „Люлин“','pill metro-evidence').onclick=showMoney
 append('p','Касите, ескалаторите, тунелите и две от стълбищата на „Сливница“ са игрова възстановка. Билетът е виртуален и безплатен.')
}
