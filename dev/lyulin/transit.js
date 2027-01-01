// Use the very same OSM features as the thematic maps. A point on a rail
// or road is distinct from its boarding area, pole and safe walking approach.
import {walk,dist} from './world.js'
import {gameStairs} from './passage.js?v=links51'
import {mapping} from './coordinates.js'

export function transitData(data,mobility){
 if(!mobility||data.timestamp.slice(0,10)!==mobility.date)return data
 const result={...data,metro:[],entrances:[],bus:[],stops:[]}
 for(const layer of mobility.layers){
  if(!['metro','stops'].includes(layer.id))continue
  for(const p of layer.points){
   if(!p.mode)return data // preceding deployment cached during an update
   const {x,z}=mapping([p.lat,p.lon],data.origin)
   if(p.mode==='metro')result.metro.push([x,z,p.station,p])
   else if(p.mode==='entrance')result.entrances.push([x,z,p.ref,p])
   else if(p.mode==='tram')result.stops.push([p.name,x,z,p])
   else result.bus.push([x,z,p.name,p])
  }
 }
 result.stairways=gameStairs(result.entrances)
 return result
}
export function stopTitle(p){
 if(p.mode==='entrance')return p.name+' · '+p.station
 if(p.mode==='metro')return p.name
 const type={bus:'Автобус',both:'Автобус и тролей',trolley:'Тролейбус',tram:'Трамвай 8'}[p.mode]
 return type+(p.ref?' · '+p.ref:'')+' · '+p.name
}
export function placeTransit(city){
 const points=new Map()
 const add=(source,point,yaw,stop)=>{if(source)points.set(source.url,{source,point,yaw,stop,bg:stopTitle(source)})}
 for(const stop of city.stops)add(stop.source,stop.platform,stop.yaw,stop)
 city.poles=city.data.bus.map(([x,z,name,source])=>{
  const road=city.street(x,z)
  // Snap only a pole inside a simplified carriageway to its own curb.
  const side=Math.sign((z-road.z)*Math.sin(road.yaw)-(x-road.x)*Math.cos(road.yaw))||1
  const p=road.d<road.w/2+.51?walk(road,road.yaw,0,side*(road.w/2+.51)):{x,z}
  const yaw=road.yaw||0
  add(source,p,yaw)
  return {...p,yaw,name,side,source}
 })
 for(const [x,z,,source] of city.data.entrances)add(source,{x,z})
 for(const [x,z,name,source] of city.data.metro){
  const entrances=city.data.entrances.filter(e=>e[3]?.station===name).map(([x,z])=>({x,z}))
  // Keep the station centre on both maps. Arrive on the surface at an entrance.
  const entry=entrances.sort((a,b)=>dist(a,{x,z})-dist(b,{x,z}))[0]
  if(entry)add(source,entry)
 }
 city.transit=points
}

// The atlas, minimap and search choose the same physical stop. Face the
// landmark from the nearest clear pavement instead of standing inside a pole.
export function arrive(game,place){
 const {point,yaw,stop}=place
 const focus=stop?stop.sign:point
 const entry=place.source?.mode==='entrance'&&game.city.metroViews?.find(q=>dist(q,point)<.05)
 const a=entry?entry.yaw:Number.isFinite(yaw)?yaw:0
 let best=null,score=Infinity
 for(const sign of [-1,1])for(const offset of [0,.52,-.52,1.05,-1.05,1.57]){
  const q=walk(point,a+offset,sign*(stop?3.7:5))
  if(!game.city.inside(q,2))continue
  const p=game.landing(q)
  if(!p)continue
  const d=dist(p,point)
  const competing=stop&&game.dogs.some(dog=>dist(dog,p)<2.7)
  const across=stop&&(p.x-stop.x)*(point.x-stop.x)+(p.z-stop.z)*(point.z-stop.z)<0
  const viewAngle=Math.atan2(focus.x-p.x,focus.z-p.z)
  const edgeOn=Number.isFinite(yaw)?3*(1-Math.abs(Math.cos(viewAngle-yaw))):0
  const rank=edgeOn+(competing?45:0)+(across?7:0)+Math.abs(d-(stop?3.7:5))+.35*dist(p,q)+Math.abs(offset)+
   (game.clearPath(p,walk(focus,Math.atan2(p.x-focus.x,p.z-focus.z),.85))?0:5)
  if(rank<score&&(!stop||d<5.9)){best=p;score=rank}
 }
 best??=game.landing(point)
 if(!best)return false
 game.visit({...best,door:[focus.x,focus.z]})
 return true
}
