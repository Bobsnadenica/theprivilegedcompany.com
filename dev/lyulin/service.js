// Distances follow compact GTFS shapes fitted to playable roads at build time.
// Each direction has its own stops. The clock, vehicle allocation and dwell are simulated.
import {blockedTransit,reserveCorridors,priorityCorridor} from './transit-traffic.js'
import {dist,walk,clamp} from './world.js'

function route(r,poles){
 const lengths=[0],pts=r.path
 for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j],[u,v]=pts[j-1]
  lengths.push(lengths[j-1]+Math.hypot(x-u,z-v))
 }
 const length=lengths.at(-1)
 function sample(s){
  s=clamp(s,0,length)
  let a=0,b=pts.length-1
  while(b-a>1){
   const m=(a+b)>>1
   if(lengths[m]<s)a=m
   else b=m
  }
  const f=(s-lengths[a])/(lengths[b]-lengths[a])
  return {x:pts[a][0]+f*(pts[b][0]-pts[a][0]),z:pts[a][1]+f*(pts[b][1]-pts[a][1])}
 }
 const stops=r.stops.map(([code,i])=>({code,s:lengths[i],pole:poles.get(code)}))
 return {...r,sample,length,stops,label:r.mode+r.number}
}
export function position(bus,s){
 const {sample}=bus.route
 const a=sample(s-5),b=sample(s+5)
 Object.assign(bus,sample(s),{s,yaw:Math.atan2(b.x-a.x,b.z-a.z)})
}
export function connect(city,services){
 city.routesByStop=new Map()
 city.lines=[]
 city.buses=[]
 city.transitLane=null
 const poles=new Map((city.poles||[]).map(p=>[p.source?.ref,p]))
 const compatible=services&&services.map===city.data.timestamp.slice(0,10)
 for(const [code,p] of poles)p.lines=compatible?services.signs[code]||[]:[]
 if(!compatible)return
 for(const row of services.lines){
  const r=route(row,poles)
  if(r.stops.some(t=>!t.pole))continue
  city.lines.push(r)
  for(const [i,t] of r.stops.entries()){
   if(i===r.stops.length-1)continue
   if(!city.routesByStop.has(t.code))city.routesByStop.set(t.code,[])
   city.routesByStop.get(t.code).push({route:r,index:i})
  }
  // Stagger the vehicles across the corridor instead of stacking them at terminals.
  for(let i=0;i<4;i++){
   const s=r.length*(i+((city.lines.length*.383)%1))*.25
   const bus={type:'bus',route:r,next:r.stops.findIndex(t=>t.s>s),speed:7,dwell:0}
   position(bus,s)
   city.buses.push(bus)
  }
 }
 city.lines.sort((a,b)=>a.number-b.number)
 city.transitLane=reserveCorridors(city)
}

export function connections(city,p,radius=12){
 let nearest=null
 for(const pole of city.poles||[]){
  const choices=city.routesByStop?.get(pole.source?.ref)
  if(!choices)continue
  const gap=dist(pole,p)
  if(gap<radius){nearest={pole,choices};radius=gap}
 }
 return nearest
}

export function board(game,route,index){
 const stop=route.stops[index]
 if(!stop||index>=route.stops.length-1)return false
 const candidates=game.city.buses.filter(v=>v.route===route)
 const bus=candidates.find(v=>Math.abs(v.s-stop.s)<9)||candidates.reduce((a,b)=>Math.abs(a.s-stop.s)>Math.abs(b.s-stop.s)?a:b)
 if(game.ride&&game.ride.type!=='bus')game.ride.speed=0
 game.resetWalk()
 game.nav=null;game.ride=bus
 game.jumped=game.vy=game.petTime=0
 bus.dwell=3.6;bus.speed=0;bus.next=index+1;bus.exit=false
 position(bus,stop.s)
 game.sound('enter')
 return true
}
export function alight(game){
 const bus=game.ride
 if(!bus.dwell){bus.exit=true;return}
 const {pole}=bus.route.stops[bus.next-1]
 const p=game.landing(pole)
 if(!p){game.notify('blockedExit');return}
 game.ride=null;bus.exit=false
 game.visit({...p,door:[bus.x,bus.z]})
 game.sound('exit')
}

export function servicesStep(game,dt){
 const {city,player}=game
 game.crossingPriority=player.type==='bus'?priorityCorridor(player):null
 if(!city.buses?.length)return
 for(const bus of city.buses){
  const {route}=bus
  const near=dist(bus,player)<235
  if(bus.dwell>0){
   if(bus===game.ride&&(bus.exit||bus.next===route.stops.length&&bus.dwell<2)){
    alight(game)
    continue
   }
   bus.dwell=Math.max(0,bus.dwell-dt)
   if(!bus.dwell&&bus.next===route.stops.length){
    // A terminal is the end of our playable section. A bus waiting to
    // restart must clear the platform for the next arrival, even when
    // the opposite direction starts within sight of this same stop.
    if(near&&!game.passage&&player.type!=='bus'&&dist(bus,player)<35){bus.dwell=1;continue}
    const start=route.sample(0)
    if(dist(player,start)<211||city.buses.some(v=>v!==bus&&dist(v,start)<14)){
     bus.x=bus.z=-10000;bus.dwell=1
     continue
    }
    position(bus,0);bus.next=1
   }
   continue
  }
  const target=route.stops[bus.next],gap=target.s-bus.s
  let speed=Math.min(11.9,Math.sqrt(Math.max(0,gap)*5.8))
  if(near){
   if(game.crossingPriority?.(bus))speed=0
   const nose=walk(bus,bus.yaw,4.2)
   if(city.redAhead({...nose,yaw:bus.yaw,speed:bus.speed},game.trafficTime))speed=0
   const ahead=v=>{
    const dx=v.x-bus.x,dz=v.z-bus.z
    if(Math.abs(dx)>25||Math.abs(dz)>25)return false
    const a=dx*Math.sin(bus.yaw)+dz*Math.cos(bus.yaw)
    return a>0&&a<(v.type==='bus'?13:8.6)+bus.speed*.75&&Math.abs(dx*Math.cos(bus.yaw)-dz*Math.sin(bus.yaw))<2.1
   }
   if(!game.passage&&bus!==player&&ahead(player)||city.buses.some(v=>v!==bus&&ahead(v)))speed=0
   // Follow the car in front at its pace, with room to brake. Stop
   // behind parked or crashed cars even if they are no longer occupied.
   const follow=v=>{
    if(!ahead(v))return
    const along=(v.x-bus.x)*Math.sin(bus.yaw)+(v.z-bus.z)*Math.cos(bus.yaw)
    const gap=Math.max(0,along-(v.type==='van'?9.4:9.1))
    const pace=Math.max(0,v.speed*Math.cos(v.yaw-bus.yaw))
    speed=Math.min(speed,Math.sqrt(pace*pace+gap*12))
   }
   for(const v of game.traffic)follow(v)
   for(const v of game.nearCars(bus,26))follow(v)
   const bend=route.sample(bus.s+13)
   if(Math.abs((bend.x-bus.x)*Math.cos(bus.yaw)-(bend.z-bus.z)*Math.sin(bus.yaw))>2.7)speed=Math.min(speed,5.1)
  }
  bus.braking=speed<bus.speed-.12
  bus.speed+=clamp(speed-bus.speed,-dt*8,dt*2.35)
  const arrive=gap<=Math.max(.06,dt*bus.speed)
  const end=arrive?target.s:bus.s+dt*bus.speed
  if(end>bus.s){
   if(near){
    const next={route,type:'bus'}
    while(bus.s<end){
     position(next,Math.min(end,bus.s+.32))
     if(blockedTransit(game,bus,next)){
      bus.speed=0;bus.braking=true
      break
     }
     bus.x=next.x;bus.z=next.z;bus.yaw=next.yaw;bus.s=next.s
    }
   }else position(bus,end)
  }
  if(arrive&&bus.s>=target.s){
   bus.speed=0;bus.next++;bus.dwell=4.8
   if(game.ride===bus)game.sound('bell')
  }
 }
}
